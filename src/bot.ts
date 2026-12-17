import { deployMiLiPanel, diagnosePanel1101, verifyCloudflareCredentials } from './cf-deployer';
import { deriveWebhookSecret, generateNeutralProjectName, generateUUID, randomHex } from './crypto';
import { CURATED_PROXY_POOL, PROXY_REGIONS } from './proxy-data';
import {
  ensureBotSchema,
  getBotStats,
  getSession,
  listUserPanels,
  savePanelRecord,
  saveSession,
  trackBotUser
} from './storage';
import type { Env, TgCallbackQuery, TgMessage, TgUpdate } from './types';

async function tgCall(
  botToken: string,
  method: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; result?: unknown; description?: string }> {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  try {
    return (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  } catch {
    return { ok: false, description: `HTTP ${res.status}` };
  }
}

export async function setupTelegramBot(
  env: Env,
  origin: string
): Promise<{
  ok: boolean;
  botUsername?: string;
  webhookUrl: string;
  miniAppUrl: string;
  storageMode: string;
  error?: string;
}> {
  const token = (env.BOT_TOKEN || '').trim();
  if (!token) {
    return {
      ok: false,
      webhookUrl: '',
      miniAppUrl: '',
      storageMode: 'none',
      error: 'متغیر BOT_TOKEN در تنظیمات کلودفلر تعریف نشده است.'
    };
  }

  const schema = await ensureBotSchema(env);
  const me = await tgCall(token, 'getMe', {});
  if (!me.ok) {
    return {
      ok: false,
      webhookUrl: '',
      miniAppUrl: '',
      storageMode: schema.mode,
      error: `توکن ربات نامعتبر است: ${me.description || 'Unauthorized'}`
    };
  }

  const secret = await deriveWebhookSecret(token);
  const webhookUrl = `${origin}/webhook/${secret}`;
  const miniAppUrl = `${origin}/webapp`;

  const wh = await tgCall(token, 'setWebhook', {
    url: webhookUrl,
    secret_token: secret,
    drop_pending_updates: true,
    allowed_updates: ['message', 'callback_query']
  });
  if (!wh.ok) {
    return {
      ok: false,
      webhookUrl,
      miniAppUrl,
      storageMode: schema.mode,
      error: `خطا در ثبت وب‌هوک: ${wh.description || 'Failed'}`
    };
  }

  await tgCall(token, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'منوی اصلی و باز کردن مینی‌اپ MiLi' },
      { command: 'deploy', description: 'استقرار خودکار پنل MiLi (ورکر یا پیج)' },
      { command: 'panels', description: 'لیست و مدیریت پنل‌های مستقرشده' },
      { command: 'proxies', description: 'مخزن پروکسی آی‌پی ۲۱ کشور' },
      { command: 'doctor', description: 'پزشک ضد خطای 1101 و تست سلامت' },
      { command: 'tools', description: 'ابزارهای UUID، فرگمنت و نام خنثی' },
      { command: 'help', description: 'راهنمای کامل ضدابیوس و استقرار' }
    ]
  });

  await tgCall(token, 'setChatMenuButton', {
    menu_button: {
      type: 'web_app',
      text: 'مینی‌اپ MiLi',
      web_app: { url: miniAppUrl }
    }
  });

  const meResult = me.result as { username?: string };
  return {
    ok: true,
    botUsername: meResult?.username || 'MiLiBot',
    webhookUrl,
    miniAppUrl,
    storageMode: schema.mode
  };
}

function mainKeyboard(origin: string) {
  return {
    inline_keyboard: [
      [
        {
          text: 'باز کردن مینی‌اپ MiLi (اندروید ۱۷/۱۸)',
          web_app: { url: `${origin}/webapp` }
        }
      ],
      [
        { text: 'استقرار روی Worker', callback_data: 'deploy:worker' },
        { text: 'استقرار روی Pages', callback_data: 'deploy:pages' }
      ],
      [
        { text: 'پنل‌های من', callback_data: 'menu:panels' },
        { text: 'پروکسی آی‌پی ۲۱ کشور', callback_data: 'menu:proxies' }
      ],
      [
        { text: 'پزشک خطای 1101', callback_data: 'menu:doctor' },
        { text: 'ابزارهای تخصصی', callback_data: 'menu:tools' }
      ]
    ]
  };
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function handleTelegramUpdate(env: Env, update: TgUpdate, origin: string): Promise<void> {
  const token = (env.BOT_TOKEN || '').trim();
  if (!token) return;
  await ensureBotSchema(env);

  if (update.callback_query) {
    await handleCallback(env, token, update.callback_query, origin);
    return;
  }
  if (update.message) {
    await handleMessage(env, token, update.message, origin);
  }
}

async function handleMessage(env: Env, token: string, msg: TgMessage, origin: string): Promise<void> {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id || chatId);
  const text = (msg.text || '').trim();

  await trackBotUser(env, userId, msg.from?.username || '', msg.from?.first_name || '');

  if (text.startsWith('/start')) {
    const sess = await getSession(env, userId);
    sess.step = 'idle';
    await saveSession(env, sess);

    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        '<b>سامانه هوشمند استقرار و مدیریت MiLi</b>',
        '',
        'پنل اختصاصی کلودفلر با معماری فشرده، پرکردن اتمیک دیتابیس D1 و لایه ضدابیوس؛ آماده استقرار همزمان روی <b>Cloudflare Workers</b> و <b>Cloudflare Pages</b> بدون خطای 1101.',
        '',
        'برای تجربه کامل با رابط کاربری اندروید ۱۷/۱۸، دکمه <b>باز کردن مینی‌اپ MiLi</b> را لمس کنید یا از گزینه‌های زیر استفاده نمایید.'
      ].join('\n'),
      reply_markup: mainKeyboard(origin)
    });
    return;
  }

  if (text.startsWith('/deploy')) {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '<b>استقرار خودکار پنل MiLi</b>\n\nبستر استقرار را انتخاب کنید. در هر دو حالت، ورکر فشرده و یکتا ساخته شده و دیتابیس D1 به صورت اتمیک با مخزن پروکسی ۲۱ کشور پر می‌شود:',
      reply_markup: {
        inline_keyboard: [
          [
            { text: 'Cloudflare Workers (پیشنهادی + Smart Placement)', callback_data: 'deploy:worker' }
          ],
          [
            { text: 'Cloudflare Pages (دامنه pages.dev)', callback_data: 'deploy:pages' }
          ],
          [
            { text: 'استقرار سریع در مینی‌اپ', web_app: { url: `${origin}/webapp` } }
          ]
        ]
      }
    });
    return;
  }

  if (text.startsWith('/panels')) {
    await sendPanelsList(env, token, chatId, userId, origin);
    return;
  }

  if (text.startsWith('/proxies')) {
    await sendProxyRegionsMenu(token, chatId);
    return;
  }

  if (text.startsWith('/doctor')) {
    const arg = text.replace(/^\/doctor\s*/i, '').trim();
    if (arg && /^https?:\/\//i.test(arg)) {
      await runDoctorReply(token, chatId, arg);
      return;
    }
    const sess = await getSession(env, userId);
    sess.step = 'await_doctor_url';
    await saveSession(env, sess);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'آدرس کامل پنل MiLi را ارسال کنید (مثال: <code>https://edge-docs-a1b2c3.account.workers.dev</code>) تا وضعیت خطای 1101 و سلامت D1 بررسی شود.'
    });
    return;
  }

  if (text.startsWith('/tools')) {
    await sendToolsMenu(token, chatId);
    return;
  }

  if (text.startsWith('/admin')) {
    if (env.ADMIN_ID && String(env.ADMIN_ID).trim() !== userId) {
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: 'دسترسی مدیریت فقط برای ادمین مجاز است.' });
      return;
    }
    const stats = await getBotStats(env);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        '<b>آمار سامانه MiLi-Bot</b>',
        `کاربران ثبت‌شده: <b>${stats.users}</b>`,
        `پنل‌های مستقرشده: <b>${stats.panels}</b>`,
        `لایه ذخیره‌سازی: <code>${stats.storage}</code>`,
        `وضعیت: <b>آنلاین روی Cloudflare Edge</b>`
      ].join('\n')
    });
    return;
  }

  if (text.startsWith('/help')) {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        '<b>راهنمای استقرار بدون خطای 1101 و ضدابیوس</b>',
        '',
        '۱. از بخش <b>My Profile → API Tokens</b> در کلودفلر، یک توکن با دسترسی <i>Workers Scripts: Edit</i>، <i>Cloudflare Pages: Edit</i>، <i>D1: Edit</i> و <i>Account Settings: Read</i> بسازید.',
        '۲. <b>Account ID</b> سی‌ودو کاراکتری را از داشبورد کلودفلر کپی کنید.',
        '۳. از دکمه استقرار در ربات یا مینی‌اپ استفاده کنید. ربات به صورت خودکار:',
        '• نسخه فشرده (حدود 110KB) پنل را با امضای یکتا و نام خنثی آماده می‌کند.',
        '• دیتابیس D1 را ساخته و جداول و ۳۴۴ پروکسی آی‌پی را به صورت اتمیک و دسته‌ای وارد می‌کند.',
        '• صفحه اصلی `/` را با استتار وضعیت سرویس (Status Page) محافظت می‌کند.'
      ].join('\n'),
      reply_markup: mainKeyboard(origin)
    });
    return;
  }

  // Handle interactive session steps
  const sess = await getSession(env, userId);

  if (sess.step === 'await_doctor_url') {
    sess.step = 'idle';
    await saveSession(env, sess);
    await runDoctorReply(token, chatId, text);
    return;
  }

  if (sess.step === 'await_cf_account') {
    const clean = text.trim();
    if (!/^[a-f0-9]{32}$/i.test(clean)) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: 'فرمت Account ID اشتباه است. باید دقیقاً ۳۲ کاراکتر حروف و اعداد هگز باشد. دوباره ارسال کنید یا /start بزنید.'
      });
      return;
    }
    sess.cf_account_id = clean;
    sess.step = 'await_cf_token';
    await saveSession(env, sess);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'مرحله ۲ از ۲: حالا <b>Cloudflare API Token</b> خود را ارسال کنید.\n<i>پس از استقرار، توکن شما فقط برای اجرای عملیات روی اکانت خودتان استفاده می‌شود.</i>'
    });
    return;
  }

  if (sess.step === 'await_cf_token') {
    const apiToken = text.trim();
    if (apiToken.length < 20) {
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: 'توکن واردشده کوتاه است. توکن کامل کلودفلر را ارسال کنید.' });
      return;
    }
    sess.cf_api_token = apiToken;
    sess.step = 'idle';
    await saveSession(env, sess);

    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `در حال بررسی توکن و استقرار اتمیک روی <b>${sess.draft_target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>...\nلطفاً چند ثانیه صبر کنید.`
    });

    const cred = await verifyCloudflareCredentials(sess.cf_account_id, apiToken);
    if (!cred.ok) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>تأیید توکن ناموفق بود:</b>\n${escapeHtml(cred.error || '')}`,
        reply_markup: mainKeyboard(origin)
      });
      return;
    }

    const result = await deployMiLiPanel(env, {
      cfAccountId: sess.cf_account_id,
      cfApiToken: apiToken,
      target: sess.draft_target,
      enableD1: true,
      seedProxyIps: true,
      smartPlacement: true
    });

    if (result.ok) {
      await savePanelRecord(env, {
        id: generateUUID(),
        tg_user_id: userId,
        target: result.target,
        project_name: result.projectName,
        url: result.url,
        panel_path: result.panelPath,
        sub_path: result.subPath,
        cf_account_id: sess.cf_account_id,
        d1_id: result.d1DatabaseId || '',
        created_at: Date.now()
      });

      const stepLines = result.steps
        .map((s) => `${s.status === 'ok' ? '✓' : s.status === 'warn' ? '!' : '×'} <b>${escapeHtml(s.step)}:</b> ${escapeHtml(s.detail)}`)
        .join('\n');

      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: [
          '<b>پنل MiLi با موفقیت مستقر شد</b>',
          '',
          `بستر: <code>${result.target}</code>`,
          `نام پروژه: <code>${escapeHtml(result.projectName)}</code>`,
          `آدرس ورود پنل: <a href="${escapeHtml(result.panelUrl)}">${escapeHtml(result.panelUrl)}</a>`,
          `آدرس استتار صفحه اصلی: <code>${escapeHtml(result.url)}</code>`,
          `مسیر سابسکریپشن: <code>${escapeHtml(result.subPath)}</code>`,
          '',
          '<b>گزارش مراحل:</b>',
          stepLines
        ].join('\n'),
        reply_markup: {
          inline_keyboard: [
            [{ text: 'ورود به پنل MiLi', url: result.panelUrl }],
            [{ text: 'باز کردن مینی‌اپ MiLi', web_app: { url: `${origin}/webapp` } }]
          ]
        }
      });
    } else {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>استقرار ناموفق بود:</b>\n${escapeHtml(result.error || 'خطای نامشخص')}`,
        reply_markup: mainKeyboard(origin)
      });
    }
    return;
  }

  // Fallback for unrecognized text
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: 'از منوی زیر یا مینی‌اپ MiLi برای مدیریت و استقرار استفاده کنید:',
    reply_markup: mainKeyboard(origin)
  });
}

async function handleCallback(
  env: Env,
  token: string,
  cb: TgCallbackQuery,
  origin: string
): Promise<void> {
  const chatId = cb.message?.chat.id || cb.from.id;
  const userId = String(cb.from.id);
  const data = cb.data || '';

  await tgCall(token, 'answerCallbackQuery', { callback_query_id: cb.id });

  if (data === 'deploy:worker' || data === 'deploy:pages') {
    const target = data === 'deploy:pages' ? 'pages' : 'worker';
    const sess = await getSession(env, userId);
    sess.draft_target = target;
    sess.step = 'await_cf_account';
    await saveSession(env, sess);

    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        `<b>استقرار روی ${target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>`,
        '',
        'مرحله ۱ از ۲: <b>Cloudflare Account ID</b> خود (۳۲ کاراکتر) را ارسال کنید.',
        'یا برای تجربه سریع‌تر با انتخاب گزینه‌های پیشرفته، از مینی‌اپ استفاده کنید.'
      ].join('\n'),
      reply_markup: {
        inline_keyboard: [[{ text: 'استقرار گرافیکی در مینی‌اپ', web_app: { url: `${origin}/webapp` } }]]
      }
    });
    return;
  }

  if (data === 'menu:panels') {
    await sendPanelsList(env, token, chatId, userId, origin);
    return;
  }

  if (data === 'menu:proxies') {
    await sendProxyRegionsMenu(token, chatId);
    return;
  }

  if (data.startsWith('proxy:')) {
    const cc = data.slice(6);
    const list = CURATED_PROXY_POOL.filter((p) => p.country === cc).slice(0, 15);
    const formatted = list.map((p) => `<code>${p.ip}:${p.port}</code>`).join('\n');
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `<b>پروکسی آی‌پی‌های منتخب منطقه ${escapeHtml(cc)} (${list.length} مورد)</b>\n\n${formatted}\n\n<i>برای کپی هر آی‌پی روی آن ضربه بزنید.</i>`,
      reply_markup: {
        inline_keyboard: [[{ text: 'بازگشت به لیست کشورها', callback_data: 'menu:proxies' }]]
      }
    });
    return;
  }

  if (data === 'menu:doctor') {
    const sess = await getSession(env, userId);
    sess.step = 'await_doctor_url';
    await saveSession(env, sess);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'آدرس پنل MiLi را ارسال کنید تا تست سلامت، بررسی خطای 1101 و تاخیر D1 انجام شود:'
    });
    return;
  }

  if (data === 'menu:tools') {
    await sendToolsMenu(token, chatId);
    return;
  }

  if (data === 'tool:uuid') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `<b>UUID v4 اختصاصی:</b>\n<code>${generateUUID()}</code>`
    });
    return;
  }

  if (data === 'tool:trojan') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `<b>رمز عبور امن Trojan:</b>\n<code>${randomHex(16)}</code>`
    });
    return;
  }

  if (data === 'tool:name') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `<b>نام پروژه خنثی ضدابیوس:</b>\n<code>${generateNeutralProjectName()}</code>`
    });
    return;
  }

  if (data === 'tool:fragment') {
    const frag = JSON.stringify({ packets: 'tlshello', length: '10-20', interval: '10-20' }, null, 2);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `<b>تنظیمات پیشنهادی Anti-DPI Fragment:</b>\n<pre>${escapeHtml(frag)}</pre>`
    });
  }
}

async function sendPanelsList(env: Env, token: string, chatId: number, userId: string, origin: string): Promise<void> {
  const panels = await listUserPanels(env, userId);
  if (panels.length === 0) {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'هنوز پنلی ثبت نکرده‌اید. از دکمه زیر اولین پنل MiLi خود را مستقر کنید:',
      reply_markup: mainKeyboard(origin)
    });
    return;
  }
  const lines = panels
    .slice(0, 10)
    .map(
      (p, i) =>
        `${i + 1}. <b>${escapeHtml(p.project_name)}</b> (<code>${p.target}</code>)\n<a href="${escapeHtml(p.url + p.panel_path)}">ورود به پنل</a> | <code>${escapeHtml(p.url)}</code>`
    )
    .join('\n\n');
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: `<b>پنل‌های مستقرشده شما (${panels.length})</b>\n\n${lines}`,
    reply_markup: {
      inline_keyboard: [[{ text: 'مدیریت کامل در مینی‌اپ MiLi', web_app: { url: `${origin}/webapp` } }]]
    }
  });
}

async function sendProxyRegionsMenu(token: string, chatId: number): Promise<void> {
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (let i = 0; i < PROXY_REGIONS.length; i += 3) {
    rows.push(
      PROXY_REGIONS.slice(i, i + 3).map((r) => ({
        text: `${r.code} (${r.count})`,
        callback_data: `proxy:${r.code}`
      }))
    );
  }
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: `<b>مخزن پروکسی آی‌پی MiLi (${CURATED_PROXY_POOL.length} آی‌پی منتخب در ${PROXY_REGIONS.length} منطقه)</b>\n\nکشور مورد نظر را انتخاب کنید:`,
    reply_markup: { inline_keyboard: rows }
  });
}

async function sendToolsMenu(token: string, chatId: number): Promise<void> {
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: '<b>ابزارهای تخصصی مهندسی MiLi</b>\nیکی از ابزارهای زیر را انتخاب کنید:',
    reply_markup: {
      inline_keyboard: [
        [
          { text: 'تولید UUID v4', callback_data: 'tool:uuid' },
          { text: 'تولید رمز Trojan', callback_data: 'tool:trojan' }
        ],
        [
          { text: 'نام خنثی ضدابیوس', callback_data: 'tool:name' },
          { text: 'پروفایل Fragment', callback_data: 'tool:fragment' }
        ]
      ]
    }
  });
}

async function runDoctorReply(token: string, chatId: number, url: string): Promise<void> {
  const report = await diagnosePanel1101(url);
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: [
      `<b>گزارش پزشک ۱۱۰۱ MiLi</b>`,
      `دامنه: <code>${escapeHtml(report.url)}</code>`,
      `وضعیت: <b>${report.ok ? 'سالم' : report.has1101 ? 'خطای 1101' : 'نیاز به بررسی'}</b>`,
      `جزئیات: ${escapeHtml(report.diagnosis)}`
    ].join('\n')
  });
}
