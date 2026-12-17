import {
  buildAutoTokenUrl,
  deployMiLiPanel,
  diagnosePanel1101,
  listCloudflareDeployments,
  updateExistingPanel,
  verifyCloudflareCredentials
} from './cf-deployer';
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
      ok: false, webhookUrl: '', miniAppUrl: '', storageMode: 'none',
      error: 'متغیر BOT_TOKEN در تنظیمات کلودفلر تعریف نشده است.'
    };
  }

  const schema = await ensureBotSchema(env);
  const me = await tgCall(token, 'getMe', {});
  if (!me.ok) {
    return {
      ok: false, webhookUrl: '', miniAppUrl: '', storageMode: schema.mode,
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
      ok: false, webhookUrl, miniAppUrl, storageMode: schema.mode,
      error: `خطا در ثبت وب‌هوک: ${wh.description || 'Failed'}`
    };
  }

  await tgCall(token, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'منوی اصلی و باز کردن مینی‌اپ MiLiOS' },
      { command: 'token', description: 'ساخت خودکار توکن کلودفلر (نام رندوم)' },
      { command: 'deploy', description: 'استقرار رایگان پنل MiLi فقط با توکن' },
      { command: 'update', description: 'آپدیت پنل‌های مستقرشده به آخرین نسخه' },
      { command: 'panels', description: 'لیست پنل‌های من' },
      { command: 'proxies', description: 'مخزن پروکسی آی‌پی ۲۱ کشور' },
      { command: 'doctor', description: 'تست سلامت ضد خطای 1101' },
      { command: 'tools', description: 'ابزارهای UUID و Fragment' }
    ]
  });

  await tgCall(token, 'setChatMenuButton', {
    menu_button: {
      type: 'web_app',
      text: 'MiLiOS',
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
          text: 'باز کردن مینی‌اپ تک‌صفحه MiLiOS',
          web_app: { url: `${origin}/webapp` }
        }
      ],
      [
        {
          text: 'ساخت خودکار توکن کلودفلر (۱ کلیک)',
          url: buildAutoTokenUrl()
        }
      ],
      [
        { text: 'استقرار روی Worker', callback_data: 'deploy:worker' },
        { text: 'استقرار روی Pages', callback_data: 'deploy:pages' }
      ],
      [
        { text: 'آپدیت پنل موجود', callback_data: 'menu:update' },
        { text: 'پنل‌های من', callback_data: 'menu:panels' }
      ],
      [
        { text: 'پروکسی آی‌پی ۲۱ کشور', callback_data: 'menu:proxies' },
        { text: 'پزشک ۱۱۰۱', callback_data: 'menu:doctor' }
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
        '<b>MiLiOS Cloud Deployer — کاملاً رایگان</b>',
        '',
        '• ساخت خودکار توکن کلودفلر با دسترسی کامل و نام رندوم',
        '• استقرار فقط با <b>یک توکن</b> (بدون نیاز به Account ID)',
        '• پشتیبانی همزمان از <b>Workers</b> و <b>Pages</b> + D1 اتمیک ضد ۱۱۰۱',
        '• آپدیت ۱ کلیکی پنل با حفظ کاربران و دیتابیس'
      ].join('\n'),
      reply_markup: mainKeyboard(origin)
    });
    return;
  }

  if (text.startsWith('/token')) {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'روی دکمه زیر بزنید؛ تمام دسترسی‌های لازم به صورت خودکار انتخاب شده و یک نام رندوم اختصاصی برای شما ساخته می‌شود. سپس فقط دکمه <b>Create Token</b> را بزنید و توکن را کپی کنید:',
      reply_markup: {
        inline_keyboard: [
          [{ text: 'ساخت خودکار توکن کلودفلر', url: buildAutoTokenUrl() }],
          [{ text: 'باز کردن مینی‌اپ تک‌صفحه', web_app: { url: `${origin}/webapp` } }]
        ]
      }
    });
    return;
  }

  if (text.startsWith('/deploy')) {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '<b>استقرار رایگان پنل MiLiOS (فقط با توکن)</b>\nبستر استقرار را انتخاب کنید:',
      reply_markup: {
        inline_keyboard: [
          [{ text: 'ساخت خودکار توکن کلودفلر', url: buildAutoTokenUrl() }],
          [
            { text: 'Cloudflare Workers', callback_data: 'deploy:worker' },
            { text: 'Cloudflare Pages', callback_data: 'deploy:pages' }
          ],
          [{ text: 'استقرار در مینی‌اپ تک‌صفحه', web_app: { url: `${origin}/webapp` } }]
        ]
      }
    });
    return;
  }

  if (text.startsWith('/update')) {
    const sess = await getSession(env, userId);
    sess.step = 'await_update_token';
    await saveSession(env, sess);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: '<b>آپدیت پنل MiLi به آخرین نسخه</b>\n\nتوکن کلودفلر خود را ارسال کنید تا لیست پنل‌های Worker و Pages شما نمایش داده شود و با یک کلیک آپدیت کنید:',
      reply_markup: {
        inline_keyboard: [[{ text: 'آپدیت گرافیکی در مینی‌اپ', web_app: { url: `${origin}/webapp` } }]]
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
      text: 'آدرس پنل MiLi را ارسال کنید تا سلامت D1 و خطای 1101 بررسی شود:'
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
      text: `<b>آمار MiLi-Bot v2.0</b>\nکاربران: <b>${stats.users}</b>\nپنل‌ها: <b>${stats.panels}</b>\nدیتابیس: <code>${stats.storage}</code>`
    });
    return;
  }

  // Interactive session steps
  const sess = await getSession(env, userId);

  if (sess.step === 'await_doctor_url') {
    sess.step = 'idle';
    await saveSession(env, sess);
    await runDoctorReply(token, chatId, text);
    return;
  }

  if (sess.step === 'await_update_token') {
    const apiToken = text.trim();
    if (apiToken.length < 20) {
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: 'توکن کوتاه است. توکن کامل کلودفلر را ارسال کنید.' });
      return;
    }
    sess.cf_api_token = apiToken;
    sess.step = 'idle';
    await saveSession(env, sess);

    const list = await listCloudflareDeployments(apiToken);
    if (!list.ok) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>خطا در بررسی توکن:</b> ${escapeHtml(list.error || '')}`
      });
      return;
    }
    const all = [...list.workers, ...list.pages].slice(0, 12);
    if (!all.length) {
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: 'هیچ پروژه Worker یا Pages روی این اکانت یافت نشد.' });
      return;
    }
    const rows = all.map((p) => [
      { text: `${p.target === 'pages' ? 'Pages' : 'Worker'}: ${p.name}`, callback_data: `upd:${p.target}:${p.name}` }
    ]);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'پروژه مورد نظر برای آپدیت به آخرین نسخه <b>MiLiOS</b> را انتخاب کنید (دیتابیس و کاربران حفظ می‌شوند):',
      reply_markup: { inline_keyboard: rows }
    });
    return;
  }

  // Token-Only Deploy (NO Account ID step!)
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
      text: `در حال شناسایی خودکار اکانت و استقرار اتمیک روی <b>${sess.draft_target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>...`
    });

    const cred = await verifyCloudflareCredentials('', apiToken);
    if (!cred.ok || !cred.accountId) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>تأیید توکن ناموفق بود:</b>\n${escapeHtml(cred.error || '')}`,
        reply_markup: mainKeyboard(origin)
      });
      return;
    }
    sess.cf_account_id = cred.accountId;
    await saveSession(env, sess);

    const result = await deployMiLiPanel(env, {
      cfAccountId: cred.accountId,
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
        cf_account_id: cred.accountId,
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
          '<b>پنل MiLiOS با موفقیت مستقر شد</b>',
          '',
          `بستر: <code>${result.target}</code>`,
          `پروژه: <code>${escapeHtml(result.projectName)}</code>`,
          `ورود پنل: <a href="${escapeHtml(result.panelUrl)}">${escapeHtml(result.panelUrl)}</a>`,
          `مسیر ساب: <code>${escapeHtml(result.subPath)}</code>`,
          '',
          stepLines
        ].join('\n'),
        reply_markup: {
          inline_keyboard: [
            [{ text: 'ورود به پنل MiLiOS', url: result.panelUrl }],
            [{ text: 'مینی‌اپ تک‌صفحه MiLiOS', web_app: { url: `${origin}/webapp` } }]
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

  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: 'از منوی زیر یا مینی‌اپ تک‌صفحه MiLiOS استفاده کنید:',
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
    sess.step = 'await_cf_token';
    await saveSession(env, sess);

    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        `<b>استقرار تک‌مرحله‌ای روی ${target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>`,
        '',
        'فقط <b>Cloudflare API Token</b> خود را ارسال کنید (Account ID به صورت خودکار شناسایی می‌شود).',
        'اگر توکن ندارید، دکمه <b>ساخت خودکار توکن</b> زیر را بزنید:'
      ].join('\n'),
      reply_markup: {
        inline_keyboard: [
          [{ text: 'ساخت خودکار توکن کلودفلر', url: buildAutoTokenUrl() }],
          [{ text: 'استقرار در مینی‌اپ تک‌صفحه', web_app: { url: `${origin}/webapp` } }]
        ]
      }
    });
    return;
  }

  if (data === 'menu:update') {
    const sess = await getSession(env, userId);
    sess.step = 'await_update_token';
    await saveSession(env, sess);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'توکن کلودفلر خود را ارسال کنید تا لیست پنل‌ها برای آپدیت نمایش داده شود:',
      reply_markup: {
        inline_keyboard: [[{ text: 'آپدیت در مینی‌اپ', web_app: { url: `${origin}/webapp` } }]]
      }
    });
    return;
  }

  if (data.startsWith('upd:')) {
    const [, targetRaw, projectName] = data.split(':');
    const target = targetRaw === 'pages' ? 'pages' : 'worker';
    const sess = await getSession(env, userId);
    if (!sess.cf_api_token) {
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: 'ابتدا /update را بزنید و توکن کلودفلر را ارسال کنید.' });
      return;
    }
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: `در حال آپدیت <code>${escapeHtml(projectName)}</code> به آخرین نسخه MiLiOS...`
    });
    const res = await updateExistingPanel(env, {
      cfApiToken: sess.cf_api_token,
      target,
      projectName
    });
    if (res.ok) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>آپدیت با موفقیت انجام شد!</b>\nپروژه: <code>${escapeHtml(res.projectName)}</code>\nآدرس: <code>${escapeHtml(res.url)}</code>\nحجم: ${res.sizeKb} KB`
      });
    } else {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `<b>خطا در آپدیت:</b> ${escapeHtml(res.error || '')}`
      });
    }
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
      text: `<b>پروکسی آی‌پی ${escapeHtml(cc)} (${list.length})</b>\n\n${formatted}`,
      reply_markup: { inline_keyboard: [[{ text: 'بازگشت', callback_data: 'menu:proxies' }]] }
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
      text: 'آدرس پنل MiLi را ارسال کنید تا سلامت D1 و خطای 1101 بررسی شود:'
    });
    return;
  }

  if (data === 'menu:tools') {
    await sendToolsMenu(token, chatId);
    return;
  }

  if (data === 'tool:uuid') {
    await tgCall(token, 'sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: `<code>${generateUUID()}</code>` });
  } else if (data === 'tool:trojan') {
    await tgCall(token, 'sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: `<code>${randomHex(16)}</code>` });
  } else if (data === 'tool:name') {
    await tgCall(token, 'sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: `<code>${generateNeutralProjectName()}</code>` });
  } else if (data === 'tool:fragment') {
    const frag = JSON.stringify({ packets: 'tlshello', length: '10-20', interval: '10-20' }, null, 2);
    await tgCall(token, 'sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: `<pre>${escapeHtml(frag)}</pre>` });
  }
}

async function sendPanelsList(env: Env, token: string, chatId: number, userId: string, origin: string): Promise<void> {
  const panels = await listUserPanels(env, userId);
  if (panels.length === 0) {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: 'هنوز پنلی ثبت نکرده‌اید.',
      reply_markup: mainKeyboard(origin)
    });
    return;
  }
  const lines = panels
    .slice(0, 10)
    .map((p, i) => `${i + 1}. <b>${escapeHtml(p.project_name)}</b> (<code>${p.target}</code>)\n<a href="${escapeHtml(p.url + p.panel_path)}">ورود به پنل</a>`)
    .join('\n\n');
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: `<b>پنل‌های شما (${panels.length})</b>\n\n${lines}`,
    reply_markup: { inline_keyboard: [[{ text: 'مینی‌اپ MiLiOS', web_app: { url: `${origin}/webapp` } }]] }
  });
}

async function sendProxyRegionsMenu(token: string, chatId: number): Promise<void> {
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (let i = 0; i < PROXY_REGIONS.length; i += 3) {
    rows.push(PROXY_REGIONS.slice(i, i + 3).map((r) => ({ text: `${r.code} (${r.count})`, callback_data: `proxy:${r.code}` })));
  }
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: `<b>مخزن ProxyIP (${CURATED_PROXY_POOL.length})</b>`,
    reply_markup: { inline_keyboard: rows }
  });
}

async function sendToolsMenu(token: string, chatId: number): Promise<void> {
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: '<b>ابزارهای MiLiOS</b>',
    reply_markup: {
      inline_keyboard: [
        [{ text: 'UUID v4', callback_data: 'tool:uuid' }, { text: 'Trojan Pass', callback_data: 'tool:trojan' }],
        [{ text: 'نام خنثی', callback_data: 'tool:name' }, { text: 'Fragment', callback_data: 'tool:fragment' }]
      ]
    }
  });
}

async function runDoctorReply(token: string, chatId: number, url: string): Promise<void> {
  const report = await diagnosePanel1101(url);
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: `<b>پزشک ۱۱۰۱</b>\n<code>${escapeHtml(report.url)}</code>\nوضعیت: <b>${report.ok ? 'سالم' : 'خطا'}</b>\n${escapeHtml(report.diagnosis)}`
  });
}
