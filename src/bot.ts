import {
  buildAutoTokenUrl,
  deleteCloudflareDeployment,
  deployMiLiPanel,
  diagnosePanel1101,
  listCloudflareDeployments,
  updateExistingPanel,
  updateWorkerPlacement,
  verifyCloudflareCredentials
} from './cf-deployer';
import { deriveWebhookSecret, generateNeutralProjectName, generateUUID, randomHex } from './crypto';
import { CURATED_PROXY_POOL, PROXY_REGIONS } from './proxy-data';
import {
  ADMIN_NUMERIC_ID,
  deleteCfAccount,
  deletePanelRecord,
  getActiveCfAccount,
  listCfAccounts,
  maskCfToken,
  saveCfAccount,
  setDefaultCfAccount,
  ensureBotSchema,
  getActiveBotToken,
  getAdminAnalytics,
  getBotSetting,
  getSession,
  listAllBotUserIds,
  listUserPanels,
  logDeployEvent,
  logErrorEvent,
  savePanelRecord,
  saveSession,
  setBotSetting,
  trackBotUser
} from './storage';
import type { Env, SavedPanel, TgCallbackQuery, TgMessage, TgUpdate } from './types';

export const FORCE_CHANNEL = '@miliconfig';
export const FORCE_CHANNEL_URL = 'https://t.me/miliconfig';
export const FORCE_GROUP_URL = 'https://t.me/+OEOVd3KcJtxmYTE0';

export function isAdminUser(env: Env, userId: string): boolean {
  const uid = String(userId || '').trim();
  if (uid === ADMIN_NUMERIC_ID) return true;
  if (env.ADMIN_ID && String(env.ADMIN_ID).trim() === uid) return true;
  return false;
}

export async function tgCall(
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

function escapeHtml(text: string): string {
  return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Single-message UI renderer: edits active message in place (ZERO chat spam!)
async function renderView(
  env: Env,
  token: string,
  chatId: number,
  userId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
  messageId?: number
): Promise<number | undefined> {
  const targetMsgId = messageId || Number((await getBotSetting(env, `ui_msg:${userId}`)) || '0') || 0;
  if (targetMsgId > 0) {
    const ed = await tgCall(token, 'editMessageText', {
      chat_id: chatId,
      message_id: targetMsgId,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {})
    });
    if (ed.ok || (ed.description && ed.description.toLowerCase().includes('message is not modified'))) {
      return targetMsgId;
    }
  }
  const sent = await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {})
  });
  const newId = (sent.result as { message_id?: number } | undefined)?.message_id;
  if (newId) {
    await setBotSetting(env, `ui_msg:${userId}`, String(newId));
  }
  return newId;
}

async function tryDeleteMsg(token: string, chatId: number, messageId?: number): Promise<void> {
  if (!messageId) return;
  try {
    await tgCall(token, 'deleteMessage', { chat_id: chatId, message_id: messageId });
  } catch {}
}

export interface MembershipStatus {
  ok: boolean;
  isAdmin: boolean;
  channelOk: boolean;
  groupOk: boolean;
  groupChecked: boolean;
  channelUrl: string;
  groupUrl: string;
}

export async function checkUserMembership(
  env: Env,
  token: string,
  tgUserId: string
): Promise<MembershipStatus> {
  if (isAdminUser(env, tgUserId)) {
    return {
      ok: true,
      isAdmin: true,
      channelOk: true,
      groupOk: true,
      groupChecked: true,
      channelUrl: FORCE_CHANNEL_URL,
      groupUrl: FORCE_GROUP_URL
    };
  }
  if (!token || !/^\d+$/.test(tgUserId)) {
    return {
      ok: false,
      isAdmin: false,
      channelOk: false,
      groupOk: false,
      groupChecked: false,
      channelUrl: FORCE_CHANNEL_URL,
      groupUrl: FORCE_GROUP_URL
    };
  }

  const validStatuses = new Set(['member', 'administrator', 'creator', 'restricted']);
  let channelOk = false;
  try {
    const ch = await tgCall(token, 'getChatMember', { chat_id: FORCE_CHANNEL, user_id: Number(tgUserId) });
    const st = (ch.result as { status?: string } | undefined)?.status || '';
    channelOk = Boolean(ch.ok && validStatuses.has(st));
  } catch {
    channelOk = false;
  }

  let groupOk = true;
  let groupChecked = false;
  const groupChatId = (await getBotSetting(env, 'force_group_chat_id')).trim();
  if (groupChatId) {
    groupChecked = true;
    try {
      const gr = await tgCall(token, 'getChatMember', { chat_id: groupChatId, user_id: Number(tgUserId) });
      const st = (gr.result as { status?: string } | undefined)?.status || '';
      groupOk = Boolean(gr.ok && validStatuses.has(st));
    } catch {
      groupOk = false;
    }
  }

  return {
    ok: channelOk && groupOk,
    isAdmin: false,
    channelOk,
    groupOk,
    groupChecked,
    channelUrl: FORCE_CHANNEL_URL,
    groupUrl: FORCE_GROUP_URL
  };
}

function forceJoinKeyboard() {
  return {
    inline_keyboard: [
      [{ text: 'عضویت در کانال @miliconfig', url: FORCE_CHANNEL_URL, style: 'primary' }],
      [{ text: 'عضویت در گروه پشتیبانی MiLi', url: FORCE_GROUP_URL, style: 'primary' }],
      [{ text: 'عضو شدم — بررسی و ورود', callback_data: 'check_join', style: 'success' }]
    ]
  };
}

export async function broadcastToAllUsers(
  env: Env,
  token: string,
  text: string
): Promise<{ total: number; sent: number; failed: number }> {
  const ids = await listAllBotUserIds(env);
  let sent = 0;
  let failed = 0;
  const BATCH = 15;
  for (let i = 0; i < ids.length; i += BATCH) {
    const slice = ids.slice(i, i + BATCH);
    const results = await Promise.all(
      slice.map((cid) =>
        tgCall(token, 'sendMessage', {
          chat_id: Number(cid),
          parse_mode: 'HTML',
          text
        })
      )
    );
    for (const r of results) {
      if (r.ok) sent++;
      else failed++;
    }
  }
  return { total: ids.length, sent, failed };
}

export async function setupTelegramBot(
  env: Env,
  origin: string,
  explicitToken?: string
): Promise<{
  ok: boolean;
  botUsername?: string;
  webhookUrl: string;
  miniAppUrl: string;
  storageMode: string;
  error?: string;
}> {
  const schema = await ensureBotSchema(env);
  const token = (explicitToken || (await getActiveBotToken(env))).trim();
  if (!token) {
    return {
      ok: false, webhookUrl: '', miniAppUrl: '', storageMode: schema.mode,
      error: 'توکن ربات تنظیم نشده است.'
    };
  }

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

  if (explicitToken) {
    await setBotSetting(env, 'active_bot_token', token);
  }

  await tgCall(token, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'منوی اصلی و اپلیکیشن MiLiOS' },
      { command: 'deploy', description: 'استقرار ۱ کلیکی Worker و Pages' },
      { command: 'panels', description: 'مدیریت پنل‌ها (پینگ، آپدیت، تعمیر، حذف)' },
      { command: 'token', description: 'مدیریت و ساخت خودکار توکن کلودفلر' },
      { command: 'proxies', description: 'مخزن پروکسی آی‌پی ۲۱ کشور' },
      { command: 'tools', description: 'ابزارهای UUID، Trojan، Fragment و بکاپ' }
    ]
  });

  await tgCall(token, 'setChatMenuButton', {
    menu_button: {
      type: 'web_app',
      text: 'MiLiOS App',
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

interface ResolvedBotAccount {
  token: string;
  accountId: string;
  label: string;
  recordId: string;
}

async function resolveBotCfAccount(
  env: Env,
  userId: string,
  sess: { cf_api_token?: string; cf_account_id?: string }
): Promise<ResolvedBotAccount | null> {
  const saved = await getActiveCfAccount(env, userId);
  if (saved && saved.api_token) {
    return {
      token: saved.api_token,
      accountId: saved.cf_account_id,
      label: saved.label,
      recordId: saved.id
    };
  }
  const legacyTok = (sess.cf_api_token || '').trim();
  if (legacyTok.length >= 20) {
    const cid = (sess.cf_account_id || '').trim() || 'auto';
    const migrated = await saveCfAccount(env, {
      tg_user_id: userId,
      label: cid !== 'auto' ? `Cloudflare (${cid.slice(0, 6)})` : 'حساب کلودفلر',
      cf_account_id: cid,
      cf_account_name: '',
      subdomain: '',
      api_token: legacyTok,
      makeDefault: true
    });
    return {
      token: migrated.api_token,
      accountId: migrated.cf_account_id,
      label: migrated.label,
      recordId: migrated.id
    };
  }
  return null;
}

async function resolveBotCfAccountForPanel(
  env: Env,
  userId: string,
  sess: { cf_api_token?: string; cf_account_id?: string },
  panelAccountId?: string
): Promise<ResolvedBotAccount | null> {
  if (panelAccountId) {
    const list = await listCfAccounts(env, userId);
    const match = list.find((a) => a.cf_account_id === panelAccountId);
    if (match && match.api_token) {
      return {
        token: match.api_token,
        accountId: match.cf_account_id,
        label: match.label,
        recordId: match.id
      };
    }
  }
  return resolveBotCfAccount(env, userId, sess);
}

function mainText(activeAcc: ResolvedBotAccount | null): string {
  const statusLine = activeAcc
    ? `حساب کلودفلر فعال: <b>${escapeHtml(activeAcc.label)}</b> (<code>${escapeHtml(maskCfToken(activeAcc.token))}</code>)`
    : 'وضعیت حساب کلودفلر: <b>تنظیم نشده</b>';
  return [
    '<b>MiLiOS Cloud Deployer v4.5</b>',
    '',
    statusLine,
    'تمامی قابلیت‌های مینی‌اپ (نصب، آپدیت، تعمیر، تست پینگ، Placement، بکاپ و حذف) با حساب‌های یکپارچه همین‌جا در دسترس است:'
  ].join('\n');
}

function mainKeyboard(origin: string, admin = false) {
  const rows: Array<Array<Record<string, unknown>>> = [
    [{ text: 'باز کردن مینی‌اپ MiLiOS', web_app: { url: `${origin}/webapp` }, style: 'primary' }],
    [
      { text: 'نصب روی Worker (پیش‌فرض)', callback_data: 'deploy:worker', style: 'success' },
      { text: 'نصب روی Pages', callback_data: 'deploy:pages', style: 'primary' }
    ],
    [
      { text: 'پنل‌های من (مدیریت کامل)', callback_data: 'menu:panels', style: 'success' },
      { text: 'آپدیت و تعمیر کلودفلر', callback_data: 'menu:cf_list', style: 'success' }
    ],
    [
      { text: 'حساب‌های کلودفلر', callback_data: 'menu:token' },
      { text: 'پزشک ۱۱۰۱ و پینگ', callback_data: 'menu:doctor' }
    ],
    [
      { text: 'پروکسی آی‌پی ۲۱ کشور', callback_data: 'menu:proxies' },
      { text: 'ابزارها و بکاپ', callback_data: 'menu:tools' }
    ]
  ];
  if (admin) {
    rows.push([{ text: 'داشبورد مدیریت ادمین', callback_data: 'admin:home', style: 'danger' }]);
  }
  return { inline_keyboard: rows };
}

function backHomeRow() {
  return [{ text: 'بازگشت به منوی اصلی', callback_data: 'menu:home' }];
}

async function pingEndpoint(rawUrl: string): Promise<{ ok: boolean; status: number; ms: number; storage: string; colo: string }> {
  const base = rawUrl.replace(/\/+$/, '');
  const t0 = Date.now();
  try {
    const res = await fetch(`${base}/api/health`, { headers: { 'User-Agent': 'MiLi-Bot/4.1' } });
    const ms = Math.max(1, Date.now() - t0);
    let storage = 'unknown';
    let colo = 'EDGE';
    try {
      const j = (await res.json()) as { storage?: string; colo?: string };
      if (j.storage) storage = j.storage;
      if (j.colo) colo = j.colo;
    } catch {}
    return { ok: res.ok, status: res.status, ms, storage, colo };
  } catch {
    return { ok: false, status: 0, ms: Date.now() - t0, storage: '-', colo: '-' };
  }
}

export async function handleTelegramUpdate(env: Env, update: TgUpdate, origin: string): Promise<void> {
  await ensureBotSchema(env);
  const token = await getActiveBotToken(env);
  if (!token) return;

  if (update.message && (update.message.chat.type === 'group' || update.message.chat.type === 'supergroup')) {
    const existing = await getBotSetting(env, 'force_group_chat_id');
    if (!existing) {
      await setBotSetting(env, 'force_group_chat_id', String(update.message.chat.id));
    }
    return;
  }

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
  const admin = isAdminUser(env, userId);

  await trackBotUser(env, userId, msg.from?.username || '', msg.from?.first_name || '');

  if (!admin) {
    const mem = await checkUserMembership(env, token, userId);
    if (!mem.ok) {
      await renderView(
        env, token, chatId, userId,
        '<b>عضویت اجباری برای استفاده از ربات MiLiOS</b>\n\nلطفاً ابتدا در کانال <b>@miliconfig</b> و <b>گروه پشتیبانی</b> عضو شوید و سپس دکمه بررسی را بزنید:',
        forceJoinKeyboard()
      );
      return;
    }
  }

  const sess = await getSession(env, userId);

  // Slash commands
  if (text.startsWith('/start')) {
    sess.step = 'idle';
    await saveSession(env, sess);
    // Reset stored message id on /start so a fresh single dashboard message is anchored cleanly
    await setBotSetting(env, `ui_msg:${userId}`, '');
    await renderView(env, token, chatId, userId, mainText(await resolveBotCfAccount(env, userId, sess)), mainKeyboard(origin, admin));
    return;
  }
  if (text.startsWith('/panels')) {
    await tryDeleteMsg(token, chatId, msg.message_id);
    await showPanelsView(env, token, chatId, userId, origin, admin);
    return;
  }
  if (text.startsWith('/token')) {
    await tryDeleteMsg(token, chatId, msg.message_id);
    await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id);
    return;
  }
  if (text.startsWith('/proxies')) {
    await tryDeleteMsg(token, chatId, msg.message_id);
    await showProxyRegionsView(env, token, chatId, userId);
    return;
  }
  if (text.startsWith('/tools')) {
    await tryDeleteMsg(token, chatId, msg.message_id);
    await showToolsView(env, token, chatId, userId);
    return;
  }
  if (text.startsWith('/deploy')) {
    await tryDeleteMsg(token, chatId, msg.message_id);
    const activeAcc = await resolveBotCfAccount(env, userId, sess);
    sess.draft_target = 'worker';
    if (activeAcc) {
      sess.step = 'idle';
      await saveSession(env, sess);
      await renderView(
        env, token, chatId, userId,
        `<b>استقرار روی Cloudflare Workers (پیش‌فرض)</b>\n\nحساب فعال: <b>${escapeHtml(activeAcc.label)}</b> (<code>${escapeHtml(maskCfToken(activeAcc.token))}</code>)\nبا یک کلیک استقرار اتمیک را شروع کنید:`,
        {
          inline_keyboard: [
            [{ text: 'شروع استقرار فوری (Worker)', callback_data: 'deploy_now:worker', style: 'success' }],
            [{ text: 'استقرار روی Pages', callback_data: 'deploy:pages', style: 'primary' }, { text: 'تغییر حساب کلودفلر', callback_data: 'menu:token' }],
            backHomeRow()
          ]
        }
      );
      return;
    }
    sess.step = 'await_cf_token';
    await saveSession(env, sess);
    await renderView(
      env, token, chatId, userId,
      '<b>استقرار ۱ کلیکی روی Cloudflare Workers (پیش‌فرض)</b>\n\nفقط <b>Cloudflare API Token</b> خود را همین‌جا ارسال کنید تا ذخیره و استقرار شروع شود (پیام شما بلافاصله حذف می‌شود):',
      {
        inline_keyboard: [
          [{ text: 'ساخت خودکار توکن کلودفلر', url: buildAutoTokenUrl(), style: 'success' }],
          backHomeRow()
        ]
      }
    );
    return;
  }
  if (text.startsWith('/admin') && admin) {
    await tryDeleteMsg(token, chatId, msg.message_id);
    await showAdminHomeView(env, token, chatId, userId, origin);
    return;
  }
  if (text.startsWith('/broadcast') && admin) {
    const payload = text.replace(/^\/broadcast\s*/i, '').trim();
    await tryDeleteMsg(token, chatId, msg.message_id);
    if (!payload) {
      sess.step = 'await_broadcast';
      await saveSession(env, sess);
      await renderView(env, token, chatId, userId, '<b>ارسال پیام همگانی</b>\n\nمتن پیام مورد نظر برای ارسال به همه کاربران را همین‌جا بفرستید:', {
        inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]]
      });
      return;
    }
    await runBroadcastFlow(env, token, chatId, userId, payload, origin);
    return;
  }

  // Delete user's interactive text input to keep chat spotless & hide sensitive tokens!
  if (sess.step !== 'idle') {
    await tryDeleteMsg(token, chatId, msg.message_id);
  }

  // Interactive steps (ALL edit the single active message in place!)
  if (sess.step === 'await_broadcast' && admin) {
    sess.step = 'idle';
    await saveSession(env, sess);
    await runBroadcastFlow(env, token, chatId, userId, text, origin);
    return;
  }

  if (sess.step === 'await_bot_token' && admin) {
    sess.step = 'idle';
    await saveSession(env, sess);
    if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(text)) {
      await renderView(env, token, chatId, userId, '<b>فرمت توکن ربات نامعتبر است.</b>\nتوکن صحیح را از @BotFather دریافت و ارسال کنید.', {
        inline_keyboard: [[{ text: 'تلاش مجدد', callback_data: 'admin:swap_token' }], [{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
      });
      return;
    }
    await renderView(env, token, chatId, userId, '<b>در حال اعتبارسنجی و انتقال ربات به توکن جدید...</b>');
    const res = await setupTelegramBot(env, origin, text);
    if (res.ok) {
      await renderView(
        env, token, chatId, userId,
        `<b>ربات با موفقیت به @${escapeHtml(res.botUsername || '')} منتقل شد!</b>\nوب‌هوک، دستورات و مینی‌اپ روی ربات جدید فعال شدند.`,
        { inline_keyboard: [[{ text: 'بازگشت به داشبورد ادمین', callback_data: 'admin:home' }]] }
      );
    } else {
      await renderView(
        env, token, chatId, userId,
        `<b>خطا در تعویض ربات:</b>\n${escapeHtml(res.error || '')}`,
        { inline_keyboard: [[{ text: 'بازگشت به داشبورد ادمین', callback_data: 'admin:home' }]] }
      );
    }
    return;
  }

  if (sess.step === 'await_group_id' && admin) {
    sess.step = 'idle';
    await saveSession(env, sess);
    await setBotSetting(env, 'force_group_chat_id', text);
    await renderView(env, token, chatId, userId, `<b>آیدی گروه اجباری ذخیره شد:</b> <code>${escapeHtml(text)}</code>`, {
      inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
    });
    return;
  }

  if (sess.step === 'await_doctor_url') {
    sess.step = 'idle';
    await saveSession(env, sess);
    await runDoctorFlow(env, token, chatId, userId, text);
    return;
  }

  if (sess.step === 'await_save_token') {
    if (text.length < 20) {
      await renderView(env, token, chatId, userId, '<b>توکن کوتاه است.</b> توکن کامل کلودفلر را ارسال کنید:', {
        inline_keyboard: [[{ text: 'ساخت خودکار توکن', url: buildAutoTokenUrl(), style: 'success' }], backHomeRow()]
      });
      return;
    }
    await renderView(env, token, chatId, userId, '<b>[■■□□□] در حال بررسی توکن کلودفلر...</b>');
    const cred = await verifyCloudflareCredentials('', text);
    if (!cred.ok || !cred.accountId) {
      await logErrorEvent(env, { tgUserId: userId, scope: 'bot:verify-cf', message: cred.error || 'Verify failed' });
      await renderView(env, token, chatId, userId, `<b>توکن نامعتبر بود:</b>\n${escapeHtml(cred.error || '')}`, {
        inline_keyboard: [[{ text: 'ارسال مجدد توکن', callback_data: 'token:set', style: 'primary' }], backHomeRow()]
      });
      return;
    }
    await saveCfAccount(env, {
      tg_user_id: userId,
      label: cred.accountName || `Cloudflare (${cred.accountId.slice(0, 6)})`,
      cf_account_id: cred.accountId,
      cf_account_name: cred.accountName || '',
      subdomain: cred.subdomain || '',
      api_token: text,
      makeDefault: true
    });
    sess.cf_api_token = text;
    sess.cf_account_id = cred.accountId;
    sess.step = 'idle';
    await saveSession(env, sess);
    await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id);
    return;
  }

  if (sess.step === 'await_cf_token') {
    if (text.length < 20) {
      await renderView(env, token, chatId, userId, '<b>توکن کوتاه است.</b> توکن کامل کلودفلر را ارسال کنید:', {
        inline_keyboard: [[{ text: 'ساخت خودکار توکن', url: buildAutoTokenUrl(), style: 'success' }], backHomeRow()]
      });
      return;
    }
    sess.cf_api_token = text;
    sess.step = 'idle';
    await saveSession(env, sess);
    await runDeployFlow(env, token, chatId, userId, sess.draft_target || 'worker', text, origin, admin);
    return;
  }

  if (sess.step === 'await_update_token') {
    if (text.length < 20) {
      await renderView(env, token, chatId, userId, '<b>توکن کوتاه است.</b> توکن کامل کلودفلر را ارسال کنید:', {
        inline_keyboard: [backHomeRow()]
      });
      return;
    }
    const cred = await verifyCloudflareCredentials('', text);
    if (cred.ok && cred.accountId) {
      await saveCfAccount(env, {
        tg_user_id: userId,
        label: cred.accountName || `Cloudflare (${cred.accountId.slice(0, 6)})`,
        cf_account_id: cred.accountId,
        cf_account_name: cred.accountName || '',
        subdomain: cred.subdomain || '',
        api_token: text,
        makeDefault: true
      });
      sess.cf_account_id = cred.accountId;
    }
    sess.cf_api_token = text;
    sess.step = 'idle';
    await saveSession(env, sess);
    await showCloudflareListView(env, token, chatId, userId, text);
    return;
  }

  // Fallback for random text: delete message and refresh single dashboard in place
  await tryDeleteMsg(token, chatId, msg.message_id);
  await renderView(env, token, chatId, userId, mainText(await resolveBotCfAccount(env, userId, sess)), mainKeyboard(origin, admin));
}

async function handleCallback(
  env: Env,
  token: string,
  cb: TgCallbackQuery,
  origin: string
): Promise<void> {
  const chatId = cb.message?.chat.id || cb.from.id;
  const msgId = cb.message?.message_id;
  const userId = String(cb.from.id);
  const data = cb.data || '';
  const admin = isAdminUser(env, userId);

  if (msgId) {
    await setBotSetting(env, `ui_msg:${userId}`, String(msgId));
  }
  await trackBotUser(env, userId, cb.from.username || '', cb.from.first_name || '');

  if (data === 'check_join') {
    const mem = await checkUserMembership(env, token, userId);
    if (!mem.ok) {
      await tgCall(token, 'answerCallbackQuery', {
        callback_query_id: cb.id,
        text: 'هنوز در کانال @miliconfig و گروه عضو نشده‌اید!',
        show_alert: true
      });
      return;
    }
    await tgCall(token, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'عضویت تأیید شد!' });
    const sess = await getSession(env, userId);
    await renderView(env, token, chatId, userId, mainText(await resolveBotCfAccount(env, userId, sess)), mainKeyboard(origin, admin), msgId);
    return;
  }

  await tgCall(token, 'answerCallbackQuery', { callback_query_id: cb.id });

  if (!admin) {
    const mem = await checkUserMembership(env, token, userId);
    if (!mem.ok) {
      await renderView(
        env, token, chatId, userId,
        'برای استفاده از ربات ابتدا در کانال <b>@miliconfig</b> و <b>گروه پشتیبانی</b> عضو شوید:',
        forceJoinKeyboard(),
        msgId
      );
      return;
    }
  }

  const sess = await getSession(env, userId);

  if (data === 'menu:home') {
    sess.step = 'idle';
    await saveSession(env, sess);
    await renderView(env, token, chatId, userId, mainText(await resolveBotCfAccount(env, userId, sess)), mainKeyboard(origin, admin), msgId);
    return;
  }

  // Deploy flows (Worker / Pages)
  if (data === 'deploy:worker' || data === 'deploy:pages') {
    const target = data === 'deploy:pages' ? 'pages' : 'worker';
    sess.draft_target = target;
    const activeAcc = await resolveBotCfAccount(env, userId, sess);
    if (activeAcc) {
      sess.step = 'idle';
      await saveSession(env, sess);
      await renderView(
        env, token, chatId, userId,
        `<b>استقرار روی ${target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>\n\nحساب فعال: <b>${escapeHtml(activeAcc.label)}</b> (<code>${escapeHtml(maskCfToken(activeAcc.token))}</code>)\nبا یک کلیک استقرار اتمیک را شروع کنید:`,
        {
          inline_keyboard: [
            [{ text: `شروع استقرار فوری (${target === 'pages' ? 'Pages' : 'Worker'})`, callback_data: `deploy_now:${target}`, style: 'success' }],
            [{ text: 'تغییر یا افزودن حساب کلودفلر', callback_data: 'menu:token' }],
            backHomeRow()
          ]
        },
        msgId
      );
      return;
    }
    sess.step = 'await_cf_token';
    await saveSession(env, sess);
    await renderView(
      env, token, chatId, userId,
      `<b>استقرار ۱ کلیکی روی ${target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>\n\nفقط <b>Cloudflare API Token</b> خود را همین‌جا ارسال کنید (ذخیره شده و پیام شما بلافاصله حذف می‌شود):`,
      {
        inline_keyboard: [
          [{ text: 'ساخت خودکار توکن کلودفلر', url: buildAutoTokenUrl(), style: 'success' }],
          backHomeRow()
        ]
      },
      msgId
    );
    return;
  }

  if (data === 'deploy_newtok:worker' || data === 'deploy_newtok:pages') {
    const target = data.endsWith('pages') ? 'pages' : 'worker';
    sess.draft_target = target;
    sess.step = 'await_cf_token';
    await saveSession(env, sess);
    await renderView(
      env, token, chatId, userId,
      `توکن جدید کلودفلر را برای استقرار روی <b>${target === 'pages' ? 'Pages' : 'Worker'}</b> ارسال کنید:`,
      { inline_keyboard: [[{ text: 'ساخت خودکار توکن', url: buildAutoTokenUrl(), style: 'success' }], backHomeRow()] },
      msgId
    );
    return;
  }

  if (data === 'deploy_now:worker' || data === 'deploy_now:pages') {
    const target = data.endsWith('pages') ? 'pages' : 'worker';
    const activeAcc = await resolveBotCfAccount(env, userId, sess);
    if (!activeAcc) {
      sess.draft_target = target;
      sess.step = 'await_cf_token';
      await saveSession(env, sess);
      await renderView(env, token, chatId, userId, 'ابتدا توکن کلودفلر را ارسال کنید:', { inline_keyboard: [backHomeRow()] }, msgId);
      return;
    }
    await runDeployFlow(env, token, chatId, userId, target, activeAcc.token, origin, admin, msgId);
    return;
  }

  // Token Management
  if (data === 'menu:token') {
    await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id, msgId);
    return;
  }
  if (data === 'token:set') {
    sess.step = 'await_save_token';
    await saveSession(env, sess);
    await renderView(
      env, token, chatId, userId,
      '<b>ثبت یا تغییر توکن کلودفلر</b>\n\nتوکن API کلودفلر خود را ارسال کنید تا ذخیره و بررسی شود (پیام شما بلافاصله حذف می‌شود):',
      { inline_keyboard: [[{ text: 'ساخت خودکار توکن کلودفلر', url: buildAutoTokenUrl(), style: 'success' }], [{ text: 'بازگشت', callback_data: 'menu:token' }]] },
      msgId
    );
    return;
  }
  if (data.startsWith('cfacc:use:')) {
    const accRecId = data.slice('cfacc:use:'.length);
    const sw = await setDefaultCfAccount(env, userId, accRecId);
    if (sw) {
      sess.cf_api_token = sw.api_token;
      sess.cf_account_id = sw.cf_account_id;
      await saveSession(env, sess);
    }
    await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id, msgId);
    return;
  }
  if (data.startsWith('cfacc:del:')) {
    const accRecId = data.slice('cfacc:del:'.length);
    await deleteCfAccount(env, userId, accRecId);
    const active = await getActiveCfAccount(env, userId);
    sess.cf_api_token = active ? active.api_token : '';
    sess.cf_account_id = active ? active.cf_account_id : '';
    await saveSession(env, sess);
    await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id, msgId);
    return;
  }

  if (data === 'token:clear') {
    sess.cf_api_token = '';
    sess.cf_account_id = '';
    await saveSession(env, sess);
    await showTokenView(env, token, chatId, userId, '', '', msgId);
    return;
  }

  // Switch account directly from Cloudflare Update/Repair list
  if (data.startsWith('cfacc:list:')) {
    const accRecId = data.slice('cfacc:list:'.length);
    const sw = await setDefaultCfAccount(env, userId, accRecId);
    if (sw) {
      sess.cf_api_token = sw.api_token;
      sess.cf_account_id = sw.cf_account_id;
      await saveSession(env, sess);
      await showCloudflareListView(env, token, chatId, userId, sw.api_token, msgId);
      return;
    }
  }

  // Cloudflare Live List (Update & Repair)
  if (data === 'menu:cf_list' || data === 'menu:update') {
    const activeAcc = await resolveBotCfAccount(env, userId, sess);
    if (activeAcc) {
      await showCloudflareListView(env, token, chatId, userId, activeAcc.token, msgId);
      return;
    }
    sess.step = 'await_update_token';
    await saveSession(env, sess);
    await renderView(
      env, token, chatId, userId,
      '<b>لیست پروژه‌های کلودفلر برای آپدیت و تعمیر</b>\n\nابتدا توکن کلودفلر خود را ارسال کنید:',
      { inline_keyboard: [[{ text: 'ساخت خودکار توکن', url: buildAutoTokenUrl(), style: 'success' }], backHomeRow()] },
      msgId
    );
    return;
  }

  // My Saved Panels + Individual Panel Control Card
  if (data === 'menu:panels') {
    await showPanelsView(env, token, chatId, userId, origin, admin, msgId);
    return;
  }
  if (data.startsWith('panel:view:')) {
    const idx = Number(data.slice('panel:view:'.length));
    const panels = await listUserPanels(env, userId);
    const p = panels[idx];
    if (!p) {
      await showPanelsView(env, token, chatId, userId, origin, admin, msgId);
      return;
    }
    await showPanelDetailView(env, token, chatId, userId, p, idx, msgId);
    return;
  }
  if (data.startsWith('panel:ping:')) {
    const idx = Number(data.slice('panel:ping:'.length));
    const panels = await listUserPanels(env, userId);
    const p = panels[idx];
    if (!p) return;
    await renderView(env, token, chatId, userId, `<b>[■■■□□] در حال تست پینگ زنده ${escapeHtml(p.project_name)}...</b>`, undefined, msgId);
    const ping = await pingEndpoint(p.url);
    const diag = await diagnosePanel1101(p.url);
    await renderView(
      env, token, chatId, userId,
      [
        `<b>گزارش سلامت و پینگ: ${escapeHtml(p.project_name)}</b>`,
        '',
        `وضعیت: <b>${ping.ok ? 'آنلاین و سالم' : 'خطا / آفلاین'}</b> (HTTP ${ping.status})`,
        `پینگ لبه: <b>${ping.ms} ms</b> | دیتاسنتر: <code>${escapeHtml(ping.colo)}</code>`,
        `دیتابیس: <code>${escapeHtml(ping.storage)}</code>`,
        `تشخیص ۱۱۰۱: ${escapeHtml(diag.diagnosis)}`
      ].join('\n'),
      {
        inline_keyboard: [
          [{ text: 'تست مجدد', callback_data: `panel:ping:${idx}`, style: 'primary' }],
          [{ text: 'بازگشت به پنل', callback_data: `panel:view:${idx}` }]
        ]
      },
      msgId
    );
    return;
  }
  if (data.startsWith('panel:place:')) {
    const idx = Number(data.slice('panel:place:'.length));
    const panels = await listUserPanels(env, userId);
    const p = panels[idx];
    if (!p) return;
    await renderView(
      env, token, chatId, userId,
      `<b>تنظیم Smart Placement برای ${escapeHtml(p.project_name)}</b>\nحالت مورد نظر را انتخاب کنید:`,
      {
        inline_keyboard: [
          [{ text: 'Smart (هوشمند خودکار)', callback_data: `setplace:${idx}:smart`, style: 'success' }],
          [{ text: 'خاموش (Default / Off)', callback_data: `setplace:${idx}:off` }],
          [{ text: 'بازگشت به پنل', callback_data: `panel:view:${idx}` }]
        ]
      },
      msgId
    );
    return;
  }
  if (data.startsWith('setplace:')) {
    const [, idxStr, mode] = data.split(':');
    const idx = Number(idxStr);
    const panels = await listUserPanels(env, userId);
    const p = panels[idx];
    const panelAcc = p ? await resolveBotCfAccountForPanel(env, userId, sess, p.cf_account_id) : null;
    if (!p || !panelAcc) {
      await renderView(env, token, chatId, userId, 'ابتدا یک حساب کلودفلر در بخش «حساب‌های کلودفلر» ثبت کنید.', {
        inline_keyboard: [[{ text: 'افزودن حساب', callback_data: 'token:set', style: 'primary' }], backHomeRow()]
      }, msgId);
      return;
    }
    const r = await updateWorkerPlacement(panelAcc.accountId || p.cf_account_id || '', panelAcc.token, p.project_name, mode === 'smart' ? 'smart' : 'off');
    await renderView(
      env, token, chatId, userId,
      r.ok ? `<b>Placement با موفقیت روی ${escapeHtml(mode.toUpperCase())} تنظیم شد.</b>` : `<b>خطا در تنظیم Placement:</b>\n${escapeHtml(r.error || '')}`,
      { inline_keyboard: [[{ text: 'بازگشت به پنل', callback_data: `panel:view:${idx}` }]] },
      msgId
    );
    return;
  }
  if (data.startsWith('panel:delask:')) {
    const idx = Number(data.slice('panel:delask:'.length));
    const panels = await listUserPanels(env, userId);
    const p = panels[idx];
    if (!p) return;
    await renderView(
      env, token, chatId, userId,
      `<b>تأیید حذف پنل ${escapeHtml(p.project_name)}</b>\nآیا از حذف این پروژه از لیست و کلودفلر مطمئن هستید؟`,
      {
        inline_keyboard: [
          [{ text: 'بله، حذف شود', callback_data: `panel:delok:${idx}`, style: 'danger' }],
          [{ text: 'انصراف', callback_data: `panel:view:${idx}` }]
        ]
      },
      msgId
    );
    return;
  }
  if (data.startsWith('panel:delok:')) {
    const idx = Number(data.slice('panel:delok:'.length));
    const panels = await listUserPanels(env, userId);
    const p = panels[idx];
    if (!p) return;
    await renderView(env, token, chatId, userId, `<b>در حال حذف ${escapeHtml(p.project_name)}...</b>`, undefined, msgId);
    const delAcc = await resolveBotCfAccountForPanel(env, userId, sess, p.cf_account_id);
    if (delAcc) {
      await deleteCloudflareDeployment(delAcc.accountId || p.cf_account_id || '', delAcc.token, p.target, p.project_name).catch(() => {});
    }
    await deletePanelRecord(env, userId, p.project_name);
    await showPanelsView(env, token, chatId, userId, origin, admin, msgId);
    return;
  }

  // Update / Repair existing panel from either CF list or Panel Detail
  if (data.startsWith('upd:')) {
    const [, targetRaw, projectName] = data.split(':');
    const target = targetRaw === 'pages' ? 'pages' : 'worker';
    const panels = await listUserPanels(env, userId);
    const matchedPanel = panels.find((x) => x.project_name === projectName);
    const updAcc = await resolveBotCfAccountForPanel(env, userId, sess, matchedPanel?.cf_account_id);
    if (!updAcc) {
      sess.step = 'await_update_token';
      await saveSession(env, sess);
      await renderView(env, token, chatId, userId, 'ابتدا یک حساب کلودفلر اضافه کنید یا توکن خود را ارسال کنید:', { inline_keyboard: [backHomeRow()] }, msgId);
      return;
    }
    await renderView(env, token, chatId, userId, `<b>[■■■□□] در حال آپدیت و تعمیر ${escapeHtml(projectName)} به آخرین نسخه MiLiOS...</b>`, undefined, msgId);
    const res = await updateExistingPanel(env, { cfApiToken: updAcc.token, target, projectName });
    if (res.ok) {
      await renderView(
        env, token, chatId, userId,
        [
          '<b>آپدیت و تعمیر با موفقیت انجام شد!</b>',
          '',
          `پروژه: <code>${escapeHtml(res.projectName)}</code> (${res.target})`,
          `آدرس: <code>${escapeHtml(res.url)}</code>`,
          `حجم باندل: <b>${res.sizeKb} KB</b> (دیتابیس و کاربران حفظ شدند)`
        ].join('\n'),
        { inline_keyboard: [[{ text: 'بازگشت به لیست پروژه‌ها', callback_data: 'menu:cf_list' }], backHomeRow()] },
        msgId
      );
    } else {
      await logErrorEvent(env, { tgUserId: userId, scope: 'bot:update', message: res.error || 'Update failed' });
      await renderView(
        env, token, chatId, userId,
        `<b>خطا در آپدیت ${escapeHtml(projectName)}:</b>\n${escapeHtml(res.error || '')}`,
        { inline_keyboard: [[{ text: 'بازگشت', callback_data: 'menu:cf_list' }], backHomeRow()] },
        msgId
      );
    }
    return;
  }

  // ProxyIP 21 Countries
  if (data === 'menu:proxies') {
    await showProxyRegionsView(env, token, chatId, userId, msgId);
    return;
  }
  if (data.startsWith('proxy:')) {
    const cc = data.slice(6);
    const list = CURATED_PROXY_POOL.filter((p) => p.country === cc).slice(0, 15);
    const formatted = list.map((p) => `<code>${p.ip}:${p.port}</code>`).join('\n');
    await renderView(
      env, token, chatId, userId,
      `<b>پروکسی آی‌پی ${escapeHtml(cc)} (${list.length} مورد)</b>\nبرای کپی روی هر خط لمس کنید:\n\n${formatted}`,
      { inline_keyboard: [[{ text: 'بازگشت به کشورها', callback_data: 'menu:proxies' }], backHomeRow()] },
      msgId
    );
    return;
  }

  // Doctor 1101
  if (data === 'menu:doctor') {
    sess.step = 'await_doctor_url';
    await saveSession(env, sess);
    await renderView(
      env, token, chatId, userId,
      '<b>پزشک ۱۱۰۱ و تست پینگ زنده</b>\n\nآدرس کامل پنل (https://...) را ارسال کنید تا سلامت D1، خطای 1101 و پینگ بررسی شود:',
      { inline_keyboard: [backHomeRow()] },
      msgId
    );
    return;
  }

  // Tools + Backup
  if (data === 'menu:tools') {
    await showToolsView(env, token, chatId, userId, msgId);
    return;
  }
  if (data === 'tool:uuid') {
    await renderView(env, token, chatId, userId, `<b>UUID v4 جدید:</b>\n<code>${generateUUID()}</code>`, {
      inline_keyboard: [[{ text: 'تولید مجدد', callback_data: 'tool:uuid', style: 'primary' }, { text: 'بازگشت', callback_data: 'menu:tools' }]]
    }, msgId);
    return;
  }
  if (data === 'tool:trojan') {
    await renderView(env, token, chatId, userId, `<b>رمز Trojan جدید:</b>\n<code>${randomHex(16)}</code>`, {
      inline_keyboard: [[{ text: 'تولید مجدد', callback_data: 'tool:trojan', style: 'primary' }, { text: 'بازگشت', callback_data: 'menu:tools' }]]
    }, msgId);
    return;
  }
  if (data === 'tool:name') {
    await renderView(env, token, chatId, userId, `<b>نام پروژه خنثی (ضد ابیوس):</b>\n<code>${generateNeutralProjectName()}</code>`, {
      inline_keyboard: [[{ text: 'تولید مجدد', callback_data: 'tool:name', style: 'primary' }, { text: 'بازگشت', callback_data: 'menu:tools' }]]
    }, msgId);
    return;
  }
  if (data === 'tool:fragment') {
    const frag = JSON.stringify({ packets: 'tlshello', length: '10-20', interval: '10-20' }, null, 2);
    await renderView(env, token, chatId, userId, `<b>تنظیمات پیشنهادی Fragment:</b>\n<pre>${escapeHtml(frag)}</pre>`, {
      inline_keyboard: [[{ text: 'بازگشت به ابزارها', callback_data: 'menu:tools' }], backHomeRow()]
    }, msgId);
    return;
  }
  if (data === 'tool:backup') {
    const panels = await listUserPanels(env, userId);
    const payload = JSON.stringify({ exported_at: new Date().toISOString(), panels }, null, 2);
    const preview = payload.length > 3500 ? payload.slice(0, 3500) + '\n...' : payload;
    await renderView(
      env, token, chatId, userId,
      `<b>بکاپ پنل‌های شما (${panels.length} پنل):</b>\n<pre>${escapeHtml(preview)}</pre>`,
      { inline_keyboard: [[{ text: 'بازگشت به ابزارها', callback_data: 'menu:tools' }], backHomeRow()] },
      msgId
    );
    return;
  }

  // Admin Dashboard (367885817 ONLY)
  if (data.startsWith('admin:')) {
    if (!admin) return;
    if (data === 'admin:home' || data === 'admin:stats') {
      await showAdminHomeView(env, token, chatId, userId, origin, msgId);
      return;
    }
    if (data === 'admin:errors') {
      const st = await getAdminAnalytics(env);
      const errLines = st.recent_errors.slice(0, 8).map((e, i) => `${i + 1}. <code>${escapeHtml(e.scope)}</code> — ${escapeHtml(e.message.slice(0, 90))}`).join('\n') || 'خطایی ثبت نشده است.';
      await renderView(
        env, token, chatId, userId,
        `<b>آخرین خطاهای ثبت‌شده (${st.total_errors})</b>\n\n${errLines}`,
        { inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]] },
        msgId
      );
      return;
    }
    if (data === 'admin:users') {
      const st = await getAdminAnalytics(env);
      const uLines = st.recent_users.slice(0, 12).map((u, i) => `${i + 1}. <code>${escapeHtml(u.tg_user_id)}</code> ${escapeHtml(u.first_name || '')} ${u.username ? '@' + escapeHtml(u.username) : ''}`).join('\n') || 'کاربری ثبت نشده است.';
      await renderView(
        env, token, chatId, userId,
        `<b>آخرین کاربران ربات (${st.total_users})</b>\n\n${uLines}`,
        { inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]] },
        msgId
      );
      return;
    }
    if (data === 'admin:broadcast') {
      sess.step = 'await_broadcast';
      await saveSession(env, sess);
      await renderView(
        env, token, chatId, userId,
        '<b>ارسال پیام همگانی به تمام کاربران ربات</b>\n\nمتن پیام (پشتیبانی از HTML) را همین‌جا ارسال کنید:',
        { inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]] },
        msgId
      );
      return;
    }
    if (data === 'admin:swap_token') {
      sess.step = 'await_bot_token';
      await saveSession(env, sess);
      await renderView(
        env, token, chatId, userId,
        '<b>تعویض ربات با توکن جدید</b>\n\nتوکن ربات جدید را از @BotFather ارسال کنید تا وب‌هوک و مینی‌اپ فوراً منتقل شوند:',
        { inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]] },
        msgId
      );
      return;
    }
    if (data === 'admin:group_id') {
      sess.step = 'await_group_id';
      await saveSession(env, sess);
      const cur = (await getBotSetting(env, 'force_group_chat_id')) || 'تنظیم نشده';
      await renderView(
        env, token, chatId, userId,
        `<b>تنظیم آیدی عددی گروه عضویت اجباری</b>\nمقدار فعلی: <code>${escapeHtml(cur)}</code>\n\nآیدی جدید گروه (مثلاً <code>-1001234567890</code>) را ارسال کنید:`,
        { inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]] },
        msgId
      );
      return;
    }
  }
}

async function runDeployFlow(
  env: Env,
  token: string,
  chatId: number,
  userId: string,
  target: 'worker' | 'pages',
  apiToken: string,
  origin: string,
  admin: boolean,
  msgId?: number
): Promise<void> {
  const activeId = await renderView(
    env, token, chatId, userId,
    `<b>[■□□□□] ۲۰٪ — در حال بررسی توکن کلودفلر...</b>\nبستر انتخابی: <code>${target}</code>`,
    undefined,
    msgId
  );

  const cred = await verifyCloudflareCredentials('', apiToken);
  if (!cred.ok || !cred.accountId) {
    await logErrorEvent(env, { tgUserId: userId, scope: 'bot:verify-cf', message: cred.error || 'Verify failed' });
    await renderView(
      env, token, chatId, userId,
      `<b>تأیید توکن ناموفق بود:</b>\n${escapeHtml(cred.error || '')}`,
      { inline_keyboard: [[{ text: 'تلاش با توکن دیگر', callback_data: `deploy_newtok:${target}`, style: 'primary' }], backHomeRow()] },
      activeId
    );
    return;
  }

  await saveCfAccount(env, {
    tg_user_id: userId,
    label: cred.accountName || `Cloudflare (${cred.accountId.slice(0, 6)})`,
    cf_account_id: cred.accountId,
    cf_account_name: cred.accountName || '',
    subdomain: cred.subdomain || '',
    api_token: apiToken,
    makeDefault: true
  });
  const sess = await getSession(env, userId);
  sess.cf_api_token = apiToken;
  sess.cf_account_id = cred.accountId;
  await saveSession(env, sess);

  await renderView(
    env, token, chatId, userId,
    `<b>[■■■□□] ۶۰٪ — در حال ساخت دیتابیس D1 و استقرار هسته MiLiOS روی ${target === 'pages' ? 'Pages' : 'Worker'}...</b>`,
    undefined,
    activeId
  );

  const result = await deployMiLiPanel(env, {
    cfAccountId: cred.accountId,
    cfApiToken: apiToken,
    target,
    enableD1: true,
    seedProxyIps: true,
    smartPlacement: true
  });

  await logDeployEvent(env, {
    tgUserId: userId,
    target: result.target,
    projectName: result.projectName,
    ok: result.ok,
    error: result.error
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
      .map((s) => `${s.status === 'ok' ? '[OK]' : s.status === 'warn' ? '[!]' : '[X]'} <b>${escapeHtml(s.step)}:</b> ${escapeHtml(s.detail)}`)
      .join('\n');

    await renderView(
      env, token, chatId, userId,
      [
        '<b>[■■■■■] ۱۰۰٪ — پنل MiLiOS با موفقیت مستقر شد!</b>',
        '',
        `بستر: <code>${result.target}</code> | پروژه: <code>${escapeHtml(result.projectName)}</code>`,
        `لینک پنل: <a href="${escapeHtml(result.panelUrl)}">${escapeHtml(result.panelUrl)}</a>`,
        `مسیر ساب: <code>${escapeHtml(result.subPath)}</code>`,
        '',
        stepLines
      ].join('\n'),
      {
        inline_keyboard: [
          [{ text: 'ورود به پنل MiLiOS', url: result.panelUrl, style: 'success' }],
          [{ text: 'پنل‌های من', callback_data: 'menu:panels', style: 'primary' }, { text: 'منوی اصلی', callback_data: 'menu:home' }]
        ]
      },
      activeId
    );
  } else {
    await renderView(
      env, token, chatId, userId,
      `<b>استقرار ناموفق بود:</b>\n${escapeHtml(result.error || 'خطای نامشخص')}`,
      { inline_keyboard: [backHomeRow()] },
      activeId
    );
  }
}

async function showTokenView(env: Env, token: string, chatId: number, userId: string, cfToken: string, accId: string, msgId?: number): Promise<void> {
  const accounts = await listCfAccounts(env, userId);
  const active = accounts.find((a) => a.is_default === 1) || accounts[0];
  const rows: Array<Array<Record<string, unknown>>> = [
    [{ text: 'افزودن حساب کلودفلر جدید', callback_data: 'token:set', style: 'primary' }],
    [{ text: 'ساخت خودکار توکن کلودفلر (۱ کلیک)', url: buildAutoTokenUrl(), style: 'success' }]
  ];

  for (const a of accounts.slice(0, 8)) {
    const mark = a.is_default === 1 ? '✓ ' : '';
    const shortName = a.label.length > 20 ? a.label.slice(0, 20) + '…' : a.label;
    rows.push([
      { text: `${mark}${shortName} (${maskCfToken(a.api_token)})`, callback_data: `cfacc:use:${a.id}`, style: a.is_default === 1 ? 'success' : undefined },
      { text: 'حذف', callback_data: `cfacc:del:${a.id}`, style: 'danger' }
    ]);
  }

  if (active || cfToken) {
    rows.push([{ text: 'مشاهده پروژه‌های حساب فعال', callback_data: 'menu:cf_list' }]);
  }
  rows.push(backHomeRow());

  const lines = [
    '<b>مدیریت حساب‌های کلودفلر</b>',
    '',
    `تعداد حساب‌های ذخیره‌شده: <b>${accounts.length}</b>`,
    active
      ? `حساب فعال فعلی: <b>${escapeHtml(active.label)}</b>\nتوکن: <code>${escapeHtml(maskCfToken(active.api_token))}</code>`
      : (cfToken ? `حساب فعال: <code>${escapeHtml(accId || 'متصل')}</code>` : 'هنوز حسابی ثبت نشده است. با دکمه زیر اولین حساب کلودفلر خود را اضافه کنید.')
  ];
  if (accounts.length > 1) {
    lines.push('', 'برای جابه‌جایی سریع بین حساب‌ها، روی نام هر حساب کلیک کنید:');
  }

  await renderView(env, token, chatId, userId, lines.join('\n'), { inline_keyboard: rows }, msgId);
}

async function showCloudflareListView(env: Env, token: string, chatId: number, userId: string, apiToken: string, msgId?: number): Promise<void> {
  const activeId = await renderView(env, token, chatId, userId, '<b>[■■□□□] در حال دریافت لیست پروژه‌های کلودفلر...</b>', undefined, msgId);
  const accounts = await listCfAccounts(env, userId);
  const activeAcc = accounts.find((a) => a.is_default === 1) || accounts[0];
  const accSwitcherRows: Array<Array<Record<string, unknown>>> = [];
  if (accounts.length > 1) {
    for (let i = 0; i < Math.min(accounts.length, 6); i += 2) {
      accSwitcherRows.push(
        accounts.slice(i, i + 2).map((a) => ({
          text: `${a.is_default === 1 ? '✓ ' : ''}${a.label.slice(0, 16)}`,
          callback_data: `cfacc:list:${a.id}`,
          style: a.is_default === 1 ? 'primary' : undefined
        }))
      );
    }
  }
  const list = await listCloudflareDeployments(apiToken);
  if (!list.ok) {
    await logErrorEvent(env, { tgUserId: userId, scope: 'bot:list-cf', message: list.error || 'Token check failed' });
    await renderView(env, token, chatId, userId, `<b>خطا در ارتباط با کلودفلر:</b>\n${escapeHtml(list.error || '')}`, {
      inline_keyboard: [...accSwitcherRows, [{ text: 'مدیریت حساب‌ها', callback_data: 'menu:token', style: 'primary' }], backHomeRow()]
    }, activeId);
    return;
  }
  const all = [...list.workers, ...list.pages].slice(0, 12);
  const accHeader = activeAcc ? `حساب فعال: <b>${escapeHtml(activeAcc.label)}</b>\n` : '';
  if (!all.length) {
    await renderView(
      env, token, chatId, userId,
      `${accHeader}هیچ پروژه Worker یا Pages روی این حساب یافت نشد.`,
      { inline_keyboard: [...accSwitcherRows, backHomeRow()] },
      activeId
    );
    return;
  }
  const rows: Array<Array<Record<string, unknown>>> = [
    ...accSwitcherRows,
    ...all.map((p) => [
      { text: `آپدیت ${p.target === 'pages' ? 'Pages' : 'Worker'}: ${p.name}`, callback_data: `upd:${p.target}:${p.name}`, style: 'success' }
    ]),
    backHomeRow()
  ];
  await renderView(
    env, token, chatId, userId,
    `<b>پروژه‌های فعال کلودفلر (${all.length})</b>\n${accHeader}روی هر پروژه بزنید تا به آخرین نسخه <b>MiLiOS</b> آپدیت و تعمیر شود:`,
    { inline_keyboard: rows },
    activeId
  );
}

async function showPanelsView(env: Env, token: string, chatId: number, userId: string, origin: string, admin: boolean, msgId?: number): Promise<void> {
  const panels = await listUserPanels(env, userId);
  if (panels.length === 0) {
    await renderView(
      env, token, chatId, userId,
      '<b>پنل‌های من</b>\n\nهنوز پنلی نصب نکرده‌اید. از منوی زیر با ۱ کلیک نصب کنید:',
      {
        inline_keyboard: [
          [{ text: 'نصب روی Worker', callback_data: 'deploy:worker', style: 'primary' }, { text: 'نصب روی Pages', callback_data: 'deploy:pages', style: 'primary' }],
          backHomeRow()
        ]
      },
      msgId
    );
    return;
  }
  const rows: Array<Array<Record<string, unknown>>> = panels.slice(0, 10).map((p, i) => [
    { text: `${i + 1}. ${p.project_name} (${p.target})`, callback_data: `panel:view:${i}`, style: 'primary' }
  ]);
  rows.push([{ text: 'بکاپ JSON پنل‌ها', callback_data: 'tool:backup' }, { text: 'منوی اصلی', callback_data: 'menu:home' }]);
  await renderView(
    env, token, chatId, userId,
    `<b>پنل‌های ثبت‌شده شما (${panels.length})</b>\nبرای تست پینگ، آپدیت، تعمیر، Placement یا حذف، روی نام پنل بزنید:`,
    { inline_keyboard: rows },
    msgId
  );
}

async function showPanelDetailView(env: Env, token: string, chatId: number, userId: string, p: SavedPanel, idx: number, msgId?: number): Promise<void> {
  const fullUrl = `${p.url.replace(/\/+$/, '')}${p.panel_path}`;
  const rows: Array<Array<Record<string, unknown>>> = [
    [{ text: 'ورود به پنل', url: fullUrl, style: 'success' }],
    [
      { text: 'تست پینگ و پزشک ۱۱۰۱', callback_data: `panel:ping:${idx}`, style: 'primary' },
      { text: 'آپدیت و تعمیر هسته', callback_data: `upd:${p.target}:${p.project_name}`, style: 'success' }
    ]
  ];
  if (p.target === 'worker') {
    rows.push([{ text: 'تنظیم Smart Placement', callback_data: `panel:place:${idx}` }, { text: 'حذف پنل', callback_data: `panel:delask:${idx}`, style: 'danger' }]);
  } else {
    rows.push([{ text: 'حذف پنل', callback_data: `panel:delask:${idx}`, style: 'danger' }]);
  }
  rows.push([{ text: 'بازگشت به پنل‌های من', callback_data: 'menu:panels' }, { text: 'منوی اصلی', callback_data: 'menu:home' }]);

  await renderView(
    env, token, chatId, userId,
    [
      `<b>مدیریت پنل: ${escapeHtml(p.project_name)}</b>`,
      '',
      `بستر: <code>${p.target}</code>`,
      `آدرس پنل: <a href="${escapeHtml(fullUrl)}">${escapeHtml(fullUrl)}</a>`,
      `مسیر اشتراک: <code>${escapeHtml(p.sub_path)}</code>`
    ].join('\n'),
    { inline_keyboard: rows },
    msgId
  );
}

async function showProxyRegionsView(env: Env, token: string, chatId: number, userId: string, msgId?: number): Promise<void> {
  const rows: Array<Array<Record<string, unknown>>> = [];
  for (let i = 0; i < PROXY_REGIONS.length; i += 3) {
    rows.push(PROXY_REGIONS.slice(i, i + 3).map((r) => ({ text: `${r.code} (${r.count})`, callback_data: `proxy:${r.code}` })));
  }
  rows.push(backHomeRow());
  await renderView(env, token, chatId, userId, `<b>مخزن پروکسی آی‌پی ۲۱ کشور (${CURATED_PROXY_POOL.length} آدرس)</b>\nکشور مورد نظر را انتخاب کنید:`, { inline_keyboard: rows }, msgId);
}

async function showToolsView(env: Env, token: string, chatId: number, userId: string, msgId?: number): Promise<void> {
  await renderView(
    env, token, chatId, userId,
    '<b>ابزارهای کاربردی و بکاپ MiLiOS</b>\nابزار مورد نظر را انتخاب کنید:',
    {
      inline_keyboard: [
        [{ text: 'تولید UUID v4', callback_data: 'tool:uuid' }, { text: 'رمز Trojan', callback_data: 'tool:trojan' }],
        [{ text: 'نام پروژه خنثی', callback_data: 'tool:name' }, { text: 'تنظیم Fragment', callback_data: 'tool:fragment' }],
        [{ text: 'خروجی بکاپ JSON پنل‌ها', callback_data: 'tool:backup', style: 'primary' }],
        backHomeRow()
      ]
    },
    msgId
  );
}

async function runDoctorFlow(env: Env, token: string, chatId: number, userId: string, url: string): Promise<void> {
  const activeId = await renderView(env, token, chatId, userId, `<b>[■■■□□] در حال تست پینگ و بررسی ۱۱۰۱...</b>`);
  const [ping, report] = await Promise.all([pingEndpoint(url), diagnosePanel1101(url)]);
  await renderView(
    env, token, chatId, userId,
    [
      '<b>نتیجه پزشک ۱۱۰۱ و تست پینگ</b>',
      '',
      `آدرس: <code>${escapeHtml(report.url)}</code>`,
      `وضعیت: <b>${report.ok ? 'سالم و آنلاین' : 'دارای خطا'}</b> (HTTP ${ping.status})`,
      `پینگ: <b>${ping.ms} ms</b> | دیتابیس: <code>${escapeHtml(ping.storage)}</code>`,
      `تشخیص: ${escapeHtml(report.diagnosis)}`
    ].join('\n'),
    { inline_keyboard: [[{ text: 'تست آدرس دیگر', callback_data: 'menu:doctor', style: 'primary' }], backHomeRow()] },
    activeId
  );
}

async function showAdminHomeView(env: Env, token: string, chatId: number, userId: string, origin: string, msgId?: number): Promise<void> {
  const st = await getAdminAnalytics(env);
  await renderView(
    env, token, chatId, userId,
    [
      '<b>داشبورد مدیریت MiLi-Bot v4.5</b>',
      '',
      `کل کاربران: <b>${st.total_users}</b> (فعال امروز: ${st.active_today} | جدید امروز: ${st.new_today})`,
      `کل نصب‌ها: <b>${st.total_installs}</b> (امروز: ${st.installs_today})`,
      `Workers: <b>${st.workers_count}</b> | Pages: <b>${st.pages_count}</b>`,
      `خطاهای امروز: <b>${st.errors_today}</b> (کل: ${st.total_errors}) | دیتابیس: <code>${st.storage}</code>`
    ].join('\n'),
    {
      inline_keyboard: [
        [{ text: 'ارسال پیام همگانی', callback_data: 'admin:broadcast', style: 'primary' }, { text: 'لیست کاربران', callback_data: 'admin:users' }],
        [{ text: 'گزارش خطاها', callback_data: 'admin:errors', style: 'danger' }, { text: 'تعویض ربات (توکن)', callback_data: 'admin:swap_token', style: 'danger' }],
        [{ text: 'تنظیم آیدی گروه اجباری', callback_data: 'admin:group_id' }, { text: 'بروزرسانی آمار', callback_data: 'admin:home', style: 'success' }],
        [{ text: 'پنل مدیریت در مینی‌اپ', web_app: { url: `${origin}/webapp` }, style: 'primary' }],
        backHomeRow()
      ]
    },
    msgId
  );
}

async function runBroadcastFlow(env: Env, token: string, chatId: number, userId: string, payload: string, origin: string): Promise<void> {
  const activeId = await renderView(env, token, chatId, userId, '<b>در حال ارسال پیام همگانی به تمام کاربران...</b>');
  const res = await broadcastToAllUsers(env, token, payload);
  await renderView(
    env, token, chatId, userId,
    `<b>ارسال همگانی تکمیل شد!</b>\nکل کاربران: <b>${res.total}</b>\nموفق: <b>${res.sent}</b> | ناموفق: <b>${res.failed}</b>`,
    { inline_keyboard: [[{ text: 'بازگشت به داشبورد ادمین', callback_data: 'admin:home' }], [{ text: 'اپلیکیشن MiLiOS', web_app: { url: `${origin}/webapp` } }]] },
    activeId
  );
}
