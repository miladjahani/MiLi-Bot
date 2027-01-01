import {
 buildAutoTokenUrl,
 checkAccountBanStatus,
 deleteCloudflareDeployment,
 deployMiLiPanel,
 diagnosePanel1101,
 listCloudflareDeployments,
 updateExistingPanel,
 applyPanelRelayToD1,
 getPanelPlacementInfo,
 scanCountryRelaysLive,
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
import {
 checkUserAccess,
 createAdminAlert,
 ensureAdminSchema,
 getAdminSecuritySettings,
 getRequestMetrics,
 listAdminAlerts,
 getAdminUserCounts,
 listAdminUsersDetailed,
 listAdminUsersPaginated,
 recordUserTokenUsage,
 resolveAdminAlert,
 markUserBotBlocked,
 saveAdminSecuritySettings,
 updateAdminUser
} from './admin-engine';

export const FORCE_CHANNEL = '@miliconfig';
export const FORCE_CHANNEL_URL = 'https://t.me/miliconfig';
export const FORCE_GROUP_URL = 'https://t.me/+OEOVd3KcJtxmYTE0';
export const DEFAULT_FORCE_GROUP_ID = '';

/** Normalizes a Telegram chat_id (converts Persian/Arabic digits, strips invisible chars).
 * Returns 'off' when explicitly disabled ('off', 'none', '0', 'disable'). */
export function normalizeForceChatId(raw: string): string {
 const cleaned = String(raw || '')
  .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s‌‍‎‏﻿]/g, '')
  .trim();
 if (!cleaned) return '';
 if (/^(off|none|disable|disabled|0|false)$/i.test(cleaned)) return 'off';
 if (/^-?\d+$/.test(cleaned)) return cleaned;
 if (cleaned.startsWith('@')) return cleaned;
 return cleaned;
}

export async function getEffectiveForceGroupId(env: Env): Promise<string> {
 const saved = normalizeForceChatId(await getBotSetting(env, 'force_group_chat_id'));
 if (saved === 'off') return '';
 if (saved) return saved;
 return DEFAULT_FORCE_GROUP_ID;
}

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
): Promise<{ ok: boolean; result?: unknown; description?: string; error_code?: number }> {
 try {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify(body)
  });
  try {
   return (await res.json()) as { ok: boolean; result?: unknown; description?: string; error_code?: number };
  } catch {
   return { ok: false, error_code: res.status, description: `HTTP ${res.status}` };
  }
 } catch (e: any) {
  return { ok: false, description: String(e?.message || 'Network error') };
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
 channelSkipped?: boolean;
 groupSkipped?: boolean;
 channelError?: string;
 groupError?: string;
 channelUrl: string;
 groupUrl: string;
}

interface SingleChatResult {
 joined: boolean;
 skippedByBotError: boolean;
 status: string;
 error?: string;
}

/** Checks a single channel or supergroup via Telegram getChatMember with:
 * - Exact handling of `restricted` (`is_member !== false`)
 * - One quick retry on transient network/5xx/429 errors
 * - Smart Fail-Open when the BOT itself lacks admin rights / cannot inspect
 *  the member list (`member list is inaccessible`, `chat not found`,
 *  `bot is not a member`, `not enough rights`, etc.) so genuine members are
 *  NEVER falsely locked out while the exact error is logged for Admin.
 */
async function checkSingleChatMembership(
 env: Env,
 token: string,
 chatId: string,
 userId: string,
 scopeLabel: 'channel' | 'group'
): Promise<SingleChatResult> {
 const uid = Number(userId);
 const cid: string | number = /^-?\d+$/.test(chatId) ? Number(chatId) : chatId;

 let res: { ok: boolean; result?: unknown; description?: string } = { ok: false, description: 'Network error' };
 for (let attempt = 0; attempt < 2; attempt++) {
  try {
   res = await tgCall(token, 'getChatMember', { chat_id: cid, user_id: uid });
   if (res.ok) break;
   const desc = (res.description || '').toLowerCase();
   const transient = desc.includes('too many requests') || desc.includes('http 5') || desc.includes('timeout');
   if (!transient || attempt === 1) break;
   await new Promise((r) => setTimeout(r, 250));
  } catch (e) {
   res = { ok: false, description: e instanceof Error ? e.message : 'Fetch error' };
   if (attempt === 0) await new Promise((r) => setTimeout(r, 250));
  }
 }

 if (res.ok && res.result && typeof res.result === 'object') {
  const member = res.result as { status?: string; is_member?: boolean };
  const status = String(member.status || '').toLowerCase();
  if (status === 'creator' || status === 'administrator' || status === 'member') {
   return { joined: true, skippedByBotError: false, status };
  }
  if (status === 'restricted') {
   return { joined: member.is_member !== false, skippedByBotError: false, status };
  }
  // Definitely not a member (`left`, `kicked`, etc.)
  return { joined: false, skippedByBotError: false, status };
 }

 const desc = String(res.description || 'Unknown Telegram error');
 const lower = desc.toLowerCase();

 // Explicit user-not-in-chat errors -> user is NOT a member
 if (lower.includes('user not found') || lower.includes('participant_id_invalid') || lower.includes('user_id_invalid')) {
  return { joined: false, skippedByBotError: false, status: 'not_found', error: desc };
 }

 // Bot permission / misconfiguration / transient Telegram API error:
 // Log for admin diagnostics and fail-open so real members aren't wrongly blocked.
 await logErrorEvent(env, {
  tgUserId: userId,
  scope: `force-join:${scopeLabel}`,
  message: `chat_id=${chatId} -> ${desc}`
 }).catch(() => {});

 return { joined: true, skippedByBotError: true, status: 'bot_access_error', error: desc };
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

 const groupChatId = await getEffectiveForceGroupId(env);
 const [chRes, grRes] = await Promise.all([
  checkSingleChatMembership(env, token, FORCE_CHANNEL, tgUserId, 'channel'),
  groupChatId
   ? checkSingleChatMembership(env, token, groupChatId, tgUserId, 'group')
   : Promise.resolve<SingleChatResult>({ joined: true, skippedByBotError: false, status: 'disabled' })
 ]);

 return {
  ok: chRes.joined && grRes.joined,
  isAdmin: false,
  channelOk: chRes.joined,
  groupOk: grRes.joined,
  groupChecked: Boolean(groupChatId),
  channelSkipped: chRes.skippedByBotError || undefined,
  groupSkipped: grRes.skippedByBotError || undefined,
  channelError: chRes.error,
  groupError: grRes.error,
  channelUrl: FORCE_CHANNEL_URL,
  groupUrl: FORCE_GROUP_URL
 };
}

/** Live admin diagnostic verifying whether the active bot can inspect members in
 * the required channel and configured group chat_id. */
export async function diagnoseForceJoin(
 env: Env,
 token: string,
 adminUserId: string
): Promise<{
 ok: boolean;
 botUsername: string;
 channel: { chatId: string; accessible: boolean; botStatus: string; title?: string; error?: string };
 group: { chatId: string; enabled: boolean; accessible: boolean; botStatus: string; title?: string; error?: string };
}> {
 const me = await tgCall(token, 'getMe', {});
 const botObj = (me.result as { id?: number; username?: string } | undefined) || {};
 const botId = botObj.id || 0;
 const botUsername = botObj.username || '';

 const inspectChat = async (chatId: string) => {
  const cid: string | number = /^-?\d+$/.test(chatId) ? Number(chatId) : chatId;
  const chatRes = await tgCall(token, 'getChat', { chat_id: cid });
  const title = (chatRes.result as { title?: string } | undefined)?.title;
  if (!chatRes.ok) {
   return { accessible: false, botStatus: 'unreachable', title, error: chatRes.description || 'Chat not found' };
  }
  if (!botId) {
   return { accessible: false, botStatus: 'unknown', title, error: 'getMe failed' };
  }
  const botMem = await tgCall(token, 'getChatMember', { chat_id: cid, user_id: botId });
  const botStatus = String((botMem.result as { status?: string } | undefined)?.status || 'unknown');
  const probe = await tgCall(token, 'getChatMember', { chat_id: cid, user_id: Number(adminUserId) });
  if (!probe.ok) {
   return { accessible: false, botStatus, title, error: probe.description || 'Cannot inspect members' };
  }
  const isAdmin = botStatus === 'administrator' || botStatus === 'creator';
  return {
   accessible: true,
   botStatus,
   title,
   error: isAdmin ? undefined : 'ربات ادمین نیست (برای بررسی پایدار اعضا، ربات را ادمین کنید)'
  };
 };

 const groupChatId = await getEffectiveForceGroupId(env);
 const [ch, gr] = await Promise.all([
  inspectChat(FORCE_CHANNEL),
  groupChatId
   ? inspectChat(groupChatId)
   : Promise.resolve({ accessible: true, botStatus: 'disabled', title: undefined, error: undefined })
 ]);

 return {
  ok: ch.accessible && (!groupChatId || gr.accessible),
  botUsername,
  channel: { chatId: FORCE_CHANNEL, ...ch },
  group: { chatId: groupChatId || 'off', enabled: Boolean(groupChatId), ...gr }
 };
}

function forceJoinText(mem?: MembershipStatus): string {
 const chLine = mem ? (mem.channelOk ? 'کانال <b>@miliconfig</b> (تأیید شد)' : 'کانال <b>@miliconfig</b> (هنوز عضو نشده‌اید)') : '• کانال <b>@miliconfig</b>';
 const grLine = mem
  ? (mem.groupChecked ? (mem.groupOk ? '<b>گروه پشتیبانی MiLi</b> (تأیید شد)' : '<b>گروه پشتیبانی MiLi</b> (هنوز عضو نشده‌اید)') : '')
  : '• <b>گروه پشتیبانی MiLi</b>';
 return [
  '<b>عضویت اجباری برای استفاده از ربات MiLiOS</b>',
  '',
  'لطفاً وضعیت عضویت زیر را تکمیل کرده و سپس دکمه بررسی را بزنید:',
  chLine,
  grLine
 ].filter(Boolean).join('\n');
}

function forceJoinMissingAlert(mem: MembershipStatus): string {
 if (!mem.channelOk && mem.groupChecked && !mem.groupOk) {
  return 'هنوز در کانال @miliconfig و گروه پشتیبانی عضو نشده‌اید!';
 }
 if (!mem.channelOk) {
  return mem.groupChecked
   ? 'عضویت گروه تأیید شد، اما هنوز در کانال @miliconfig عضو نشده‌اید!'
   : 'هنوز در کانال @miliconfig عضو نشده‌اید!';
 }
 if (mem.groupChecked && !mem.groupOk) {
  return 'عضویت کانال تأیید شد، اما هنوز در گروه پشتیبانی MiLi عضو نشده‌اید!';
 }
 return 'هنوز عضویت شما تکمیل نشده است!';
}

function forceJoinKeyboard(mem?: MembershipStatus) {
 const chText = mem?.channelOk ? 'کانال @miliconfig (عضو هستید)' : 'عضویت در کانال @miliconfig';
 const grText = mem && !mem.groupChecked
  ? 'عضویت در گروه پشتیبانی MiLi (اختیاری)'
  : mem?.groupOk && mem?.groupChecked
  ? 'گروه پشتیبانی MiLi (عضو هستید)'
  : 'عضویت در گروه پشتیبانی MiLi';
 const rows: Array<Array<Record<string, unknown>>> = [
  [{ text: chText, url: FORCE_CHANNEL_URL, style: mem?.channelOk ? 'success' : 'primary' }],
  [{ text: grText, url: FORCE_GROUP_URL, style: mem?.groupChecked && mem?.groupOk ? 'success' : 'primary' }]
 ];
 rows.push([{ text: 'عضو شدم — بررسی و ورود', callback_data: 'check_join', style: 'success' }]);
 return { inline_keyboard: rows };
}

export async function notifyAdminAlert(
 env: Env,
 token: string,
 title: string,
 details: string
): Promise<void> {
 if (!token) return;
 const targets = new Set<string>([ADMIN_NUMERIC_ID]);
 if (env.ADMIN_ID && /^\d+$/.test(String(env.ADMIN_ID).trim())) {
  targets.add(String(env.ADMIN_ID).trim());
 }
 const text = `<b>${escapeHtml(title)}</b>\n\n${details}`;
 for (const adminId of targets) {
  await tgCall(token, 'sendMessage', {
   chat_id: Number(adminId),
   parse_mode: 'HTML',
   text
  }).catch(() => {});
 }
}

export async function sendDirectMessageToUser(
 token: string,
 targetUserId: string,
 text: string
): Promise<{ ok: boolean; error?: string }> {
 if (!token) return { ok: false, error: 'توکن ربات فعال نیست.' };
 const uid = String(targetUserId || '').trim();
 if (!/^\d+$/.test(uid)) return { ok: false, error: 'شناسه عددی کاربر معتبر نیست.' };
 const res = await tgCall(token, 'sendMessage', {
  chat_id: Number(uid),
  parse_mode: 'HTML',
  text: text.trim()
 });
 return res.ok ? { ok: true } : { ok: false, error: res.description || 'ارسال پیام ناموفق بود.' };
}

export async function handleTokenAbuseCheck(
 env: Env,
 token: string,
 user: { id: string; username?: string; firstName?: string; isAdmin?: boolean },
 rawCfToken: string,
 cfAccountId = ''
): Promise<{ blockedNow: boolean; distinctTokens: number; limit: number }> {
 if (user.isAdmin || !user.id || user.id === 'web-guest') {
  return { blockedNow: false, distinctTokens: 0, limit: 10 };
 }
 const usage = await recordUserTokenUsage(env, user.id, rawCfToken, cfAccountId);
 if (!usage.exceeded || !usage.newlyAdded) {
  return { blockedNow: false, distinctTokens: usage.distinctTokens, limit: usage.limit };
 }
 const sec = await getAdminSecuritySettings(env);
 const label = `${user.firstName || 'کاربر'} (${user.username ? '@' + user.username : user.id})`;
 const msg = `کاربر ${label} تاکنون ${usage.distinctTokens} توکن کلودفلر مختلف ثبت کرده است (آستانه مجاز: ${usage.limit}).`;
 await createAdminAlert(env, {
  tgUserId: user.id,
  alertType: 'token_abuse',
  severity: 'critical',
  message: msg
 });
 let blockedNow = false;
 if (sec.auto_block_on_token_abuse) {
  await updateAdminUser(env, user.id, {
   is_blocked: true,
   block_reason: `مسدودسازی خودکار: استفاده بیش از حد (${usage.distinctTokens} توکن مختلف کلودفلر)`
  });
  blockedNow = true;
 }
 await notifyAdminAlert(
  env,
  token,
  'هشدار استفاده بیش از حد از توکن کلودفلر',
  [
   `کاربر: <b>${escapeHtml(user.firstName || 'User')}</b> ${user.username ? `(@${escapeHtml(user.username)})` : ''}`,
   `🆔 آیدی: <code>${escapeHtml(user.id)}</code>`,
   `تعداد توکن‌های مختلف: <b>${usage.distinctTokens}</b> (سقف هشدار: ${usage.limit})`,
   blockedNow ? '<b>مسدودسازی خودکار اعمال شد.</b>' : 'برای مدیریت یا مسدودسازی، تب «مدیریت → هشدارها» در مینی‌اپ را باز کنید.'
  ].join('\n')
 );
 return { blockedNow, distinctTokens: usage.distinctTokens, limit: usage.limit };
}

export interface BroadcastBatchResult {
 total: number;
 offset: number;
 processed: number;
 sent: number;
 failed: number;
 blocked: number;
 nextOffset: number;
 done: boolean;
 elapsedMs: number;
}

export async function broadcastBatchUsers(
 env: Env,
 token: string,
 text: string,
 offset = 0,
 limit = 24
): Promise<BroadcastBatchResult> {
 const t0 = Date.now();
 const ids = await listAllBotUserIds(env);
 const total = ids.length;
 const safeOffset = Math.max(0, Math.min(total, Math.floor(Number(offset) || 0)));
 const safeLimit = Math.max(1, Math.min(24, Math.floor(Number(limit) || 24)));
 const slice = ids.slice(safeOffset, safeOffset + safeLimit);
 let sent = 0;
 let failed = 0;
 let blocked = 0;
 const WAVE = 8;

 for (let i = 0; i < slice.length; i += WAVE) {
  const chunk = slice.slice(i, i + WAVE);
  const results = await Promise.all(
   chunk.map(async (cid) => {
    let r = await tgCall(token, 'sendMessage', {
     chat_id: Number(cid),
     parse_mode: 'HTML',
     text
    });
    if (!r.ok && /parse entities|can't find end|unsupported start tag/i.test(r.description || '')) {
     r = await tgCall(token, 'sendMessage', {
      chat_id: Number(cid),
      text
     });
    }
    return { cid, r };
   })
  );
  for (const item of results) {
   const { cid, r } = item;
   if (r.ok) {
    sent++;
   } else if (/blocked|chat not found|deactivated|kicked/i.test(r.description || '') || r.error_code === 403) {
    blocked++;
    failed++;
    await markUserBotBlocked(env, cid, true).catch(() => {});
   } else {
    failed++;
   }
  }
 }

 const nextOffset = safeOffset + slice.length;
 return {
  total,
  offset: safeOffset,
  processed: slice.length,
  sent,
  failed,
  blocked,
  nextOffset,
  done: nextOffset >= total,
  elapsedMs: Date.now() - t0
 };
}

export async function broadcastToAllUsers(
 env: Env,
 token: string,
 text: string
): Promise<{ total: number; sent: number; failed: number }> {
 const res = await broadcastBatchUsers(env, token, text, 0, 24);
 return { total: res.total, sent: res.sent, failed: res.failed };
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
  ? `حساب فعال: <b>${escapeHtml(activeAcc.label)}</b> (<code>${escapeHtml(maskCfToken(activeAcc.token))}</code>)`
  : 'وضعیت حساب کلودفلر: <b>تنظیم نشده</b>';
 const nextStep = activeAcc
  ? '<b>مرحله بعدی:</b> روی <b>نصب Worker</b> یا <b>نصب Pages</b> بزنید، یا پنل‌ها را در <b>پنل‌های من</b> مدیریت کنید.'
  : '<b>مرحله بعدی:</b> روی <b>حساب‌های CF</b> بزنید و توکن کلودفلر خود را ثبت کنید.';
 return [
  '<b>MiLiOS Cloud Deployer v5.9.11</b>',
  '',
  statusLine,
  nextStep
 ].join('\n');
}

function mainKeyboard(origin: string, admin = false) {
 const rows: Array<Array<Record<string, unknown>>> = [
  [{ text: 'باز کردن مینی‌اپ MiLiOS', web_app: { url: `${origin}/webapp` }, style: 'primary' }],
  [
   { text: 'نصب Worker', callback_data: 'deploy:worker', style: 'success' },
   { text: 'نصب Pages', callback_data: 'deploy:pages', style: 'primary' }
  ],
  [
   { text: 'پنل‌های من', callback_data: 'menu:panels', style: 'success' },
   { text: 'آپدیت و تعمیر', callback_data: 'menu:cf_list', style: 'success' }
  ],
  [
   { text: 'حساب‌های CF', callback_data: 'menu:token' },
   { text: 'پزشک و پینگ', callback_data: 'menu:doctor' }
  ],
  [
   { text: 'پروکسی ۲۱ کشور', callback_data: 'menu:proxies' },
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

 // Ignore group/supergroup/channel chatter so the bot stays clean in private chats
 if (update.message && update.message.chat.type !== 'private') {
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

 await ensureAdminSchema(env);
 await trackBotUser(env, userId, msg.from?.username || '', msg.from?.first_name || '');

 if (!admin) {
  const access = await checkUserAccess(env, userId, false);
  if (!access.allowed) {
   await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    parse_mode: 'HTML',
    text: access.maintenance
     ? `<b>حالت تعمیرات فعال است</b>\n\n${escapeHtml(access.reason)}`
     : `<b>دسترسی شما محدود شده است</b>\n\nدلیل: ${escapeHtml(access.reason)}`
   });
   return;
  }
  const mem = await checkUserMembership(env, token, userId);
  if (!mem.ok) {
   await renderView(
    env, token, chatId, userId,
    forceJoinText(mem),
    forceJoinKeyboard(mem)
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
    `<b>استقرار روی Cloudflare Workers (پیش‌فرض)</b>\n\nحساب فعال: <b>${escapeHtml(activeAcc.label)}</b> (<code>${escapeHtml(maskCfToken(activeAcc.token))}</code>)\nبا یک کلیک استقرار خودکار را شروع کنید:`,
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
  const cleaned = normalizeForceChatId(text);
  await setBotSetting(env, 'force_group_chat_id', !cleaned || cleaned === 'off' ? 'off' : cleaned);
  const diag = await diagnoseForceJoin(env, token, userId);
  const chLine = diag.channel.accessible
   ? `کانال <code>${escapeHtml(diag.channel.chatId)}</code>: دسترسی ربات اوکی (${escapeHtml(diag.channel.botStatus || 'ok')})`
   : `کانال <code>${escapeHtml(diag.channel.chatId)}</code>: ${escapeHtml(diag.channel.error || 'خطای دسترسی — ربات را ادمین کنید')}`;
  const grLine = !diag.group.enabled
   ? 'بررسی گروه غیرفعال شد (off)'
   : diag.group.accessible
   ? `گروه <code>${escapeHtml(diag.group.chatId)}</code>: دسترسی ربات اوکی (${escapeHtml(diag.group.botStatus || 'ok')})`
   : `گروه <code>${escapeHtml(diag.group.chatId)}</code>: ${escapeHtml(diag.group.error || 'خطای دسترسی — ربات را ادمین کنید')}`;
  await renderView(
   env,
   token,
   chatId,
   userId,
   `<b>تنظیم گروه اجباری ذخیره شد:</b> <code>${escapeHtml(!cleaned || cleaned === 'off' ? 'غیرفعال (فقط کانال)' : cleaned)}</code>

${chLine}
${grLine}`,
   { inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]] }
  );
  return;
 }

 if (sess.step === 'await_dm_user' && admin) {
  sess.step = 'idle';
  await saveSession(env, sess);
  const m = text.match(/^(\d+)\s+([\s\S]+)$/);
  if (!m) {
   await renderView(env, token, chatId, userId, '<b>فرمت نامعتبر است.</b>\nلطفاً به شکل زیر بفرستید:\n<code>7184081656 سلام وقت بخیر</code>', {
    inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
   });
   return;
  }
  const res = await sendDirectMessageToUser(token, m[1], m[2]);
  await renderView(
   env, token, chatId, userId,
   res.ok ? `<b>پیام مستقیم با موفقیت به <code>${m[1]}</code> ارسال شد.</b>` : `<b>خطا در ارسال:</b> ${escapeHtml(res.error || '')}`,
   { inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]] }
  );
  return;
 }

 if (sess.step === 'await_vip_user' && admin) {
  sess.step = 'idle';
  await saveSession(env, sess);
  const unvip = text.match(/^(?:unvip|off|remove)\s+(\d+)$/i);
  if (unvip) {
   await updateAdminUser(env, unvip[1], { is_vip: false });
   await renderView(env, token, chatId, userId, `<b>وضعیت VIP کاربر <code>${unvip[1]}</code> حذف شد.</b>`, {
    inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
   });
   return;
  }
  const vipMatch = text.match(/^(?:vip\s+)?(\d+)$/i);
  if (!vipMatch) {
   await renderView(env, token, chatId, userId, '<b>فرمت نامعتبر!</b>\nمثال برای فعال‌سازی VIP:\n<code>7184081656</code>\nبرای حذف VIP:\n<code>unvip 7184081656</code>', {
    inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
   });
   return;
  }
  await updateAdminUser(env, vipMatch[1], { is_vip: true });
  await renderView(env, token, chatId, userId, `<b>کاربر <code>${vipMatch[1]}</code> با موفقیت VIP شد.</b>`, {
   inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
  });
  return;
 }

 if (sess.step === 'await_block_user' && admin) {
  sess.step = 'idle';
  await saveSession(env, sess);
  const unb = text.match(/^unblock\s+(\d+)$/i);
  if (unb) {
   await updateAdminUser(env, unb[1], { is_blocked: false, block_reason: '' });
   await renderView(env, token, chatId, userId, `<b>مسدودیت کاربر <code>${unb[1]}</code> برداشته شد.</b>`, {
    inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
   });
   return;
  }
  const blk = text.match(/^(\d+)(?:\s+([\s\S]+))?$/);
  if (!blk) {
   await renderView(env, token, chatId, userId, '<b>فرمت نامعتبر است.</b>\nبرای مسدودسازی: <code>7184081656 دلیل</code>\nبرای رفع مسدودیت: <code>unblock 7184081656</code>', {
    inline_keyboard: [[{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]]
   });
   return;
  }
  const reason = (blk[2] || '').trim() || 'نقض قوانین استفاده از ربات';
  await updateAdminUser(env, blk[1], { is_blocked: true, block_reason: reason });
  await renderView(env, token, chatId, userId, `<b>کاربر <code>${blk[1]}</code> مسدود شد.</b>\nدلیل: ${escapeHtml(reason)}`, {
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
 await ensureAdminSchema(env);
 if (!admin) {
  const access = await checkUserAccess(env, userId, false);
  if (!access.allowed) {
   await tgCall(token, 'answerCallbackQuery', {
    callback_query_id: cb.id,
    text: access.reason.slice(0, 180),
    show_alert: true
   });
   return;
  }
 }

 if (msgId) {
  await setBotSetting(env, `ui_msg:${userId}`, String(msgId));
 }
 await trackBotUser(env, userId, cb.from.username || '', cb.from.first_name || '');

 if (data === 'check_join') {
  const mem = await checkUserMembership(env, token, userId);
  if (!mem.ok) {
   await tgCall(token, 'answerCallbackQuery', {
    callback_query_id: cb.id,
    text: forceJoinMissingAlert(mem),
    show_alert: true
   });
   await renderView(env, token, chatId, userId, forceJoinText(mem), forceJoinKeyboard(mem), msgId);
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
    forceJoinText(mem),
    forceJoinKeyboard(mem),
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
    `<b>استقرار روی ${target === 'pages' ? 'Cloudflare Pages' : 'Cloudflare Workers'}</b>\n\nحساب فعال: <b>${escapeHtml(activeAcc.label)}</b> (<code>${escapeHtml(maskCfToken(activeAcc.token))}</code>)\nبا یک کلیک استقرار خودکار را شروع کنید:`,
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
  const accounts = await listCfAccounts(env, userId);
  const targetAcc = accounts.find((a) => a.id === accRecId);
  if (!targetAcc) {
   await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id, msgId);
   return;
  }
  await renderView(
   env,
   token,
   chatId,
   userId,
   [
    '<b>تأیید حذف حساب کلودفلر</b>',
    '',
    `حساب: <b>${escapeHtml(targetAcc.label)}</b> (<code>${escapeHtml(maskCfToken(targetAcc.api_token))}</code>)`,
    'آیا از حذف این حساب از ربات مطمئن هستید؟ (پنل‌های مستقرشده روی کلودفلر حذف نمی‌شوند.)'
   ].join('\n'),
   {
    inline_keyboard: [
     [
      { text: 'بله، حذف شود', callback_data: `cfacc:delok:${accRecId}`, style: 'danger' },
      { text: 'انصراف', callback_data: 'menu:token' }
     ]
    ]
   },
   msgId
  );
  return;
 }
 if (data.startsWith('cfacc:delok:')) {
  const accRecId = data.slice('cfacc:delok:'.length);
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

 if (data === 'token:checkban' || data === 'tool:checkban') {
  const activeAcc = await resolveBotCfAccount(env, userId, sess);
  if (!activeAcc) {
   await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id, msgId);
   return;
  }
  await runAccountBanCheckView(env, token, chatId, userId, activeAcc.token, activeAcc.label || 'حساب فعال', msgId);
  return;
 }

 if (data.startsWith('cfacc:ban:')) {
  const accRecId = data.slice('cfacc:ban:'.length);
  const accounts = await listCfAccounts(env, userId);
  const targetAcc = accounts.find((a) => a.id === accRecId);
  if (!targetAcc) {
   await showTokenView(env, token, chatId, userId, sess.cf_api_token, sess.cf_account_id, msgId);
   return;
  }
  await runAccountBanCheckView(env, token, chatId, userId, targetAcc.api_token, targetAcc.label, msgId);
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
 if (data === 'menu:panels' || data.startsWith('menu:panels:')) {
  const pPage = data.startsWith('menu:panels:') ? Math.max(1, Number(data.slice('menu:panels:'.length)) || 1) : 1;
  await showPanelsView(env, token, chatId, userId, origin, admin, msgId, pPage);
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
  const testUrl = (p.gateway_url && p.gateway_url.startsWith('http')) ? p.gateway_url : p.url;
  const ping = await pingEndpoint(testUrl);
  const diag = await diagnosePanel1101(testUrl);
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
  const scriptName = p.target === 'pages' ? `${p.project_name.slice(0, 54)}-edge` : p.project_name;
  const r = await updateWorkerPlacement(panelAcc.accountId || p.cf_account_id || '', panelAcc.token, scriptName, mode === 'smart' ? 'smart' : 'off');
  await renderView(
   env, token, chatId, userId,
   r.ok ? `<b>Placement سرویس <code>${escapeHtml(scriptName)}</code> روی ${escapeHtml(mode.toUpperCase())} تنظیم شد.</b>` : `<b>خطا در تنظیم Placement:</b>\n${escapeHtml(r.error || '')}`,
   { inline_keyboard: [[{ text: 'تشخیص دیتاسنتر و کشور', callback_data: `plinfo:${idx}`, style: 'primary' }], [{ text: 'بازگشت به پنل', callback_data: `panel:view:${idx}` }]] },
   msgId
  );
  return;
 }
 if (data.startsWith('plinfo:')) {
  const idx = Number(data.slice('plinfo:'.length));
  const panels = await listUserPanels(env, userId);
  const p = panels[idx];
  const panelAcc = p ? await resolveBotCfAccountForPanel(env, userId, sess, p.cf_account_id) : null;
  if (!p || !panelAcc) {
   await renderView(env, token, chatId, userId, 'ابتدا یک حساب کلودفلر ثبت کنید.', { inline_keyboard: [backHomeRow()] }, msgId);
   return;
  }
  await renderView(env, token, chatId, userId, `<b>در حال تشخیص دیتاسنتر و Placement پنل ${escapeHtml(p.project_name)}...</b>`, undefined, msgId);
  const scriptName = p.target === 'pages' ? `${p.project_name.slice(0, 54)}-edge` : p.project_name;
  const info = await getPanelPlacementInfo(panelAcc.accountId || p.cf_account_id || '', panelAcc.token, scriptName, p.url);
  await renderView(
   env, token, chatId, userId,
   info.ok
    ? [
       `<b>وضعیت Placement پنل ${escapeHtml(p.project_name)}</b>`,
       '',
       `سرویس: <code>${escapeHtml(info.scriptName)}</code>`,
       `حالت فعلی: <b>${escapeHtml(info.mode.toUpperCase())}</b>`,
       `دیتاسنتر و کشور: <b>${escapeHtml(info.colo)} · ${escapeHtml(info.city)} (${escapeHtml(info.country)})</b>`,
       info.region ? `منطقه هدف: <code>${escapeHtml(info.region)}</code>` : ''
      ].filter(Boolean).join('\n')
    : `<b>خطا در تشخیص Placement:</b>\n${escapeHtml(info.error || '')}`,
   {
    inline_keyboard: [
     [{ text: 'فعال‌سازی Smart', callback_data: `setplace:${idx}:smart`, style: 'success' }, { text: 'خاموش (نزدیک کاربر)', callback_data: `setplace:${idx}:off` }],
     [{ text: 'بازگشت به پنل', callback_data: `panel:view:${idx}` }]
    ]
   },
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
   `<b>پروکسی آی‌پی ${escapeHtml(cc)} (${list.length} مورد)</b>\nبرای کپی روی هر خط لمس کنید یا اسکن زنده بگیرید:\n\n${formatted}`,
   {
    inline_keyboard: [
     [{ text: 'اسکن زنده و مرتب‌سازی بهترین‌ها', callback_data: `pxlive:${cc}`, style: 'success' }],
     [{ text: 'بازگشت به کشورها', callback_data: 'menu:proxies' }],
     backHomeRow()
    ]
   },
   msgId
  );
  return;
 }
 if (data.startsWith('pxlive:')) {
  const cc = data.slice('pxlive:'.length).toUpperCase();
  await renderView(env, token, chatId, userId, `<b>لطفاً تا پایان مراحل صبر کنید...</b>\nدر حال استخراج DoH و تست TCP زنده آی‌پی‌های کشور <b>${escapeHtml(cc)}</b>...`, undefined, msgId);
  const staticPool = CURATED_PROXY_POOL.filter((p) => p.country === cc).map((p) => `${p.ip}:${p.port}`);
  const scan = await scanCountryRelaysLive(cc, staticPool, 10);
  const lines = scan.items.slice(0, 10).map((it, idx) =>
   it.alive
    ? `${idx === 0 ? 'بهترین #1' : `#${idx + 1}`} · <code>${escapeHtml(it.address)}</code> · <b>${it.latencyMs}ms</b> (±${it.jitterMs}ms) [${it.source === 'doh' ? 'DoH' : 'مخزن'}]`
    : `#${idx + 1} · <code>${escapeHtml(it.address)}</code> · قطع`
  );
  const kb: Array<Array<{ text: string; callback_data?: string; style?: 'primary' | 'success' | 'danger' }>> = [];
  if (scan.best) {
   kb.push([{ text: `اعمال بهترین (${scan.best.latencyMs}ms) روی پنل`, callback_data: `pxapply:${cc}:${scan.best.address}`, style: 'primary' }]);
  }
  kb.push([{ text: 'اسکن مجدد', callback_data: `pxlive:${cc}` }, { text: 'بازگشت به کشورها', callback_data: 'menu:proxies' }]);
  kb.push(backHomeRow());
  await renderView(
   env, token, chatId, userId,
   `<b>نتیجه اسکن زنده ${escapeHtml(cc)}</b> (${scan.aliveCount} سالم از ${scan.totalTested} | ${scan.dohResolvedCount} تازه DoH)\n\n${lines.join('\n') || 'مورد سالمی یافت نشد.'}`,
   { inline_keyboard: kb },
   msgId
  );
  return;
 }
 if (data.startsWith('pxapply:')) {
  const rest = data.slice('pxapply:'.length);
  const sep = rest.indexOf(':');
  const cc = rest.slice(0, sep).toUpperCase();
  const bestAddr = rest.slice(sep + 1);
  const panels = await listUserPanels(env, userId);
  const p = panels[0];
  const acc = p ? await resolveBotCfAccountForPanel(env, userId, sess, p.cf_account_id) : null;
  if (!p || !acc) {
   await renderView(env, token, chatId, userId, 'پنل یا حساب کلودفلر فعالی برای اعمال یافت نشد. برای انتخاب پنل دقیق از مینی‌اپ استفاده کنید.', { inline_keyboard: [backHomeRow()] }, msgId);
   return;
  }
  await renderView(env, token, chatId, userId, `<b>در حال اعمال ${escapeHtml(bestAddr)} روی پنل ${escapeHtml(p.project_name)}...</b>`, undefined, msgId);
  const res = await applyPanelRelayToD1(acc.accountId || p.cf_account_id || '', acc.token, '', p.project_name, cc, bestAddr, [{ address: bestAddr, country: cc, latencyMs: 50, alive: true }]);
  await renderView(
   env, token, chatId, userId,
   res.ok
    ? `<b>پروکسی آی‌پی جدید روی کل پنل اعمال شد ✓</b>\nپنل: <code>${escapeHtml(p.project_name)}</code>\nآدرس: <code>${escapeHtml(bestAddr)}</code> (${escapeHtml(cc)})`
    : `<b>خطا در اعمال پروکسی آی‌پی:</b>\n${escapeHtml(res.error || '')}`,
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
  if (data === 'admin:users' || data.startsWith('admin:users:')) {
   const page = data.startsWith('admin:users:') ? Math.max(1, Number(data.slice('admin:users:'.length)) || 1) : 1;
   const perPage = 15;
   const res = await listAdminUsersPaginated(env, { page, limit: perPage });
   const totalPages = Math.max(1, Math.ceil(res.total / perPage));
   const offset = (res.page - 1) * perPage;
   const uLines = res.users.map((u, i) => {
    const badge = u.is_blocked ? '[مسدود]' : u.is_vip ? '[VIP]' : '•';
    return `${offset + i + 1}. ${badge} <code>${escapeHtml(u.tg_user_id)}</code> ${escapeHtml(u.first_name || 'User')} ${u.username ? '@' + escapeHtml(u.username) : ''} | نصب: ${u.deploy_count} | توکن: ${u.distinct_tokens}`;
   }).join('\n') || 'کاربری ثبت نشده است.';
   const navRow: Array<Record<string, unknown>> = [];
   if (res.page > 1) navRow.push({ text: 'صفحه قبل', callback_data: `admin:users:${res.page - 1}` });
   if (res.has_more) navRow.push({ text: 'صفحه بعد', callback_data: `admin:users:${res.page + 1}`, style: 'primary' });
   const kb: Array<Array<Record<string, unknown>>> = [];
   if (navRow.length) kb.push(navRow);
   kb.push([
    { text: 'پیام مستقیم', callback_data: 'admin:dm_user', style: 'primary' },
    { text: 'تنظیم VIP', callback_data: 'admin:vip_user' }
   ]);
   kb.push([
    { text: 'مسدود/رفع مسدودیت', callback_data: 'admin:block_user', style: 'danger' },
    { text: 'بازگشت به ادمین', callback_data: 'admin:home' }
   ]);
   await renderView(
    env, token, chatId, userId,
    `<b>مدیریت کاربران ربات — صفحه ${res.page} از ${totalPages} (کل: ${res.total})</b>\n\n${uLines}`,
    { inline_keyboard: kb },
    msgId
   );
   return;
  }
  if (data === 'admin:vip_user') {
   sess.step = 'await_vip_user';
   await saveSession(env, sess);
   await renderView(
    env, token, chatId, userId,
    '<b>تنظیم یا حذف وضعیت VIP کاربر</b>\n\nبرای VIP کردن آیدی عددی را بفرستید:\n<code>7184081656</code>\n\nبرای حذف VIP:\n<code>unvip 7184081656</code>',
    { inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]] },
    msgId
   );
   return;
  }
  if (data === 'admin:self_update') {
   await renderView(env, token, chatId, userId, '<b>در حال بررسی آخرین نسخه MiLi-Bot از گیت‌هاب...</b>', undefined, msgId);
   let latest = '5.9.11';
   try {
    const gh = await fetch(`https://raw.githubusercontent.com/miladjahani/MiLi-Bot/main/package.json?t=${Date.now()}`, {
     headers: { 'User-Agent': 'MiLi-Bot/5.9', 'Cache-Control': 'no-cache' }
    });
    if (gh.ok) {
     const pkg = (await gh.json()) as { version?: string };
     if (pkg?.version) latest = pkg.version;
    }
   } catch {}
   const hasUpd = latest !== '5.9.11';
   await renderView(
    env, token, chatId, userId,
    [
     '<b>وضعیت بروزرسانی خودکار MiLi-Bot</b>',
     '',
     `نسخه فعلی: <code>v5.9.11</code>`,
     `آخرین نسخه گیت‌هاب: <code>v${escapeHtml(latest)}</code>`,
     hasUpd ? 'نسخه جدید موجود است؛ برای نصب ۱ کلیک وارد بخش مدیریت در مینی‌اپ شوید.' : 'ربات شما روی آخرین نسخه رسمی قرار دارد.'
    ].join('\n'),
    {
     inline_keyboard: [
      [{ text: 'باز کردن مینی‌اپ برای بروزرسانی', web_app: { url: `${origin}/webapp` }, style: 'primary' }],
      [{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]
     ]
    },
    msgId
   );
   return;
  }
  if (data === 'admin:alerts') {
   const alerts = await listAdminAlerts(env, 10);
   const lines = alerts.map((a, i) => `${i + 1}. ${a.resolved ? 'تأیید' : ''} [<code>${escapeHtml(a.alert_type)}</code>] ${escapeHtml(a.message)}`).join('\n\n') || 'هیچ هشدار تخلفی ثبت نشده است.';
   await renderView(
    env, token, chatId, userId,
    `<b>هشدارهای امنیتی و مصرف بالا</b>\n\n${lines}`,
    {
     inline_keyboard: [
      [{ text: 'تأیید و بستن همه هشدارها', callback_data: 'admin:alerts_resolve', style: 'success' }],
      [{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]
     ]
    },
    msgId
   );
   return;
  }
  if (data === 'admin:alerts_resolve') {
   await resolveAdminAlert(env, 'ALL');
   await showAdminHomeView(env, token, chatId, userId, origin, msgId);
   return;
  }
  if (data === 'admin:webhook') {
   try {
    const wr = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
    const wj = (await wr.json()) as { result?: { url?: string; pending_update_count?: number; last_error_message?: string } };
    const whUrl = wj.result?.url || 'تنظیم نشده';
    const matched = whUrl.startsWith(origin + '/webhook/');
    await renderView(
     env, token, chatId, userId,
     [
      '<b>وضعیت وب‌هوک تلگرام</b>',
      '',
      `آدرس فعلی وب‌هوک: <code>${escapeHtml(whUrl)}</code>`,
      `آدرس همین نسخه: <code>${escapeHtml(origin)}</code>`,
      `وضعیت تطابق: <b>${matched ? 'قفل روی همین نسخه ✓' : 'هشدار: متصل به آدرس دیگر!'}</b>`,
      `پیام‌های در صف: <b>${wj.result?.pending_update_count || 0}</b>`,
      wj.result?.last_error_message ? `آخرین خطا: <code>${escapeHtml(wj.result.last_error_message)}</code>` : ''
     ].filter(Boolean).join('\n'),
     {
      inline_keyboard: [
       [{ text: 'قفل مجدد وب‌هوک روی همین نسخه', callback_data: 'admin:webhook_relock', style: 'success' }],
       [{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]
      ]
     },
     msgId
    );
   } catch (e) {
    await renderView(env, token, chatId, userId, `خطا در بررسی وب‌هوک: ${escapeHtml(e instanceof Error ? e.message : '')}`, { inline_keyboard: [[{ text: 'بازگشت', callback_data: 'admin:home' }]] }, msgId);
   }
   return;
  }
  if (data === 'admin:webhook_relock') {
   const r = await setupTelegramBot(env, origin);
   await renderView(
    env, token, chatId, userId,
    r.ok ? `<b>وب‌هوک تلگرام با موفقیت روی همین نسخه قفل شد ✓</b>\n<code>${escapeHtml(origin)}</code>` : `<b>خطا در قفل وب‌هوک:</b>\n${escapeHtml(r.error || '')}`,
    { inline_keyboard: [[{ text: 'بررسی مجدد وب‌هوک', callback_data: 'admin:webhook' }], [{ text: 'بازگشت به ادمین', callback_data: 'admin:home' }]] },
    msgId
   );
   return;
  }
  if (data === 'admin:dm_user') {
   sess.step = 'await_dm_user';
   await saveSession(env, sess);
   await renderView(
    env, token, chatId, userId,
    '<b>ارسال پیام مستقیم به کاربر دلخواه</b>\n\nآیدی عددی کاربر و متن پیام را با یک فاصله ارسال کنید:\n<code>7184081656 سلام، پیام ادمین...</code>',
    { inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]] },
    msgId
   );
   return;
  }
  if (data === 'admin:block_user') {
   sess.step = 'await_block_user';
   await saveSession(env, sess);
   await renderView(
    env, token, chatId, userId,
    '<b>مسدودسازی یا رفع مسدودیت کاربر</b>\n\nبرای مسدود کردن:\n<code>7184081656 دلیل مسدودسازی</code>\n\nبرای رفع مسدودیت:\n<code>unblock 7184081656</code>',
    { inline_keyboard: [[{ text: 'انصراف', callback_data: 'admin:home' }]] },
    msgId
   );
   return;
  }
  if (data === 'admin:toggle_maint') {
   const sec = await getAdminSecuritySettings(env);
   await saveAdminSecuritySettings(env, { maintenance_mode: !sec.maintenance_mode });
   await showAdminHomeView(env, token, chatId, userId, origin, msgId);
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
   const cur = (await getEffectiveForceGroupId(env)) || 'غیرفعال (off)';
   await renderView(
    env, token, chatId, userId,
    `<b>تنظیم آیدی عددی گروه عضویت اجباری</b>\nمقدار فعلی: <code>${escapeHtml(cur)}</code>\n\nآیدی جدید گروه (مثلاً <code>-1001234567890</code>) یا <code>off</code> برای خاموش کردن چک گروه ارسال کنید:`,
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
  seedRelayPool: true,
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
   gateway_url: result.gatewayUrl || '',
   panel_path: result.panelPath,
   sub_path: result.subPath,
   cf_account_id: cred.accountId,
   d1_id: result.d1DatabaseId || '',
   created_at: Date.now()
  });
  const stepLines = result.steps
   .map((s) => `${s.status === 'ok' ? '[OK]' : s.status === 'warn' ? '[!]' : '[X]'} <b>${escapeHtml(s.step)}:</b> ${escapeHtml(s.detail)}`)
   .join('\n');

  const linkLines = result.gatewayPanelUrl
   ? [
     `آدرس ۱ (بدون فیلتر):`,
     `<a href="${escapeHtml(result.gatewayPanelUrl)}">${escapeHtml(result.gatewayPanelUrl)}</a>`,
     `آدرس ۲ (آدرس اصلی پنل):`,
     `<a href="${escapeHtml(result.panelUrl)}">${escapeHtml(result.panelUrl)}</a>`
    ]
   : [`لینک پنل: <a href="${escapeHtml(result.panelUrl)}">${escapeHtml(result.panelUrl)}</a>`];

  const kbRows: Array<Array<Record<string, unknown>>> = result.gatewayPanelUrl
   ? [
     [{ text: 'ورود سریع (آدرس ۱)', url: result.gatewayPanelUrl, style: 'success' }],
     [{ text: 'ورود مستقیم (آدرس ۲)', url: result.panelUrl, style: 'primary' }],
     [{ text: 'پنل‌های من', callback_data: 'menu:panels' }, { text: 'منوی اصلی', callback_data: 'menu:home' }]
    ]
   : [
     [{ text: 'ورود به پنل MiLiOS', url: result.panelUrl, style: 'success' }],
     [{ text: 'پنل‌های من', callback_data: 'menu:panels', style: 'primary' }, { text: 'منوی اصلی', callback_data: 'menu:home' }]
    ];

  await renderView(
   env, token, chatId, userId,
   [
    '<b>[■■■■■] ۱۰۰٪ — پنل MiLiOS با موفقیت مستقر شد!</b>',
    '',
    `بستر: <code>${result.target}</code> | پروژه: <code>${escapeHtml(result.projectName)}</code>`,
    ...linkLines,
    `مسیر ساب: <code>${escapeHtml(result.subPath)}</code>`,
    '',
    stepLines
   ].join('\n'),
   { inline_keyboard: kbRows },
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
  rows.push([
   { text: 'تست بن/سلامت اکانت', callback_data: 'token:checkban', style: 'primary' },
   { text: 'پروژه‌های حساب فعال', callback_data: 'menu:cf_list' }
  ]);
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

async function runAccountBanCheckView(
 env: Env,
 token: string,
 chatId: number,
 userId: string,
 apiToken: string,
 label: string,
 msgId?: number
): Promise<void> {
 const activeId = await renderView(
  env,
  token,
  chatId,
  userId,
  `<b>[■■■□□] در حال تست ۱ خطی سلامت و بن کلودفلر برای ${escapeHtml(label)}...</b>`,
  undefined,
  msgId
 );
 const res = await checkAccountBanStatus(apiToken);
 const statusLabel =
  res.status === 'banned'
   ? 'مسدود / محدودشده (Account Ban)'
   : res.status === 'healthy'
    ? 'کاملاً سالم و فعال'
    : res.status === 'rate_limited'
     ? 'محدودیت نرخ درخواست (Rate Limited)'
     : 'خطای توکن یا دسترسی';
 const lines = [
  `<b>گزارش تست بن / سلامت اکانت کلودفلر</b>`,
  '',
  `حساب: <b>${escapeHtml(label)}</b>`,
  `وضعیت: <b>${statusLabel}</b> (${res.latencyMs} ms)`,
  res.summary ? `خلاصه: ${escapeHtml(res.summary)}` : '',
  res.detail ? `جزئیات: <code>${escapeHtml(res.detail.slice(0, 260))}</code>` : ''
 ].filter(Boolean);
 await renderView(
  env,
  token,
  chatId,
  userId,
  lines.join('\n'),
  {
   inline_keyboard: [
    [{ text: 'تست مجدد', callback_data: 'token:checkban', style: 'primary' }, { text: 'حساب‌های کلودفلر', callback_data: 'menu:token' }],
    backHomeRow()
   ]
  },
  activeId
 );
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

async function showPanelsView(env: Env, token: string, chatId: number, userId: string, origin: string, admin: boolean, msgId?: number, page = 1): Promise<void> {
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
 const perPage = 8;
 const totalPages = Math.max(1, Math.ceil(panels.length / perPage));
 const curPage = Math.min(totalPages, Math.max(1, page));
 const start = (curPage - 1) * perPage;
 const slice = panels.slice(start, start + perPage);
 const rows: Array<Array<Record<string, unknown>>> = slice.map((p, i) => {
  const absIdx = start + i;
  return [{ text: `${absIdx + 1}. ${p.project_name} (${p.target})`, callback_data: `panel:view:${absIdx}`, style: 'primary' }];
 });
 const nav: Array<Record<string, unknown>> = [];
 if (curPage > 1) nav.push({ text: 'صفحه قبل', callback_data: `menu:panels:${curPage - 1}` });
 if (curPage < totalPages) nav.push({ text: 'صفحه بعد', callback_data: `menu:panels:${curPage + 1}` });
 if (nav.length) rows.push(nav);
 rows.push([{ text: 'بکاپ JSON پنل‌ها', callback_data: 'tool:backup' }, { text: 'منوی اصلی', callback_data: 'menu:home' }]);
 const pageNote = totalPages > 1 ? ` — صفحه ${curPage} از ${totalPages}` : '';
 await renderView(
  env, token, chatId, userId,
  `<b>پنل‌های ثبت‌شده شما (${panels.length})${pageNote}</b>\nبرای تست پینگ، آپدیت، تعمیر، Placement یا حذف، روی نام پنل بزنید:`,
  { inline_keyboard: rows },
  msgId
 );
}

async function showPanelDetailView(env: Env, token: string, chatId: number, userId: string, p: SavedPanel, idx: number, msgId?: number): Promise<void> {
 const fullUrl = `${p.url.replace(/\/+$/, '')}${p.panel_path}`;
 const gwFullUrl = p.gateway_url ? `${p.gateway_url.replace(/\/+$/, '')}${p.panel_path}` : '';
 const rows: Array<Array<Record<string, unknown>>> = gwFullUrl
  ? [
    [{ text: 'ورود سریع (آدرس ۱)', url: gwFullUrl, style: 'success' }],
    [{ text: 'ورود مستقیم (آدرس ۲)', url: fullUrl, style: 'primary' }],
    [
     { text: 'تست پینگ و پزشک ۱۱۰۱', callback_data: `panel:ping:${idx}`, style: 'primary' },
     { text: 'آپدیت و تعمیر هسته', callback_data: `upd:${p.target}:${p.project_name}`, style: 'success' }
    ]
   ]
  : [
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

 const primaryBase = (p.gateway_url || p.url).replace(/\/+$/, '');
 const fullSubUrl = `${primaryBase}${p.sub_path}`;
 const detailLinks = gwFullUrl
  ? [
    `آدرس ۱ (بدون فیلتر — ضربه برای کپی):\n<code>${escapeHtml(gwFullUrl)}</code>`,
    `آدرس ۲ (مستقیم):\n<code>${escapeHtml(fullUrl)}</code>`,
    `لینک اشتراک (ضربه برای کپی):\n<code>${escapeHtml(fullSubUrl)}</code>`
   ]
  : [
    `آدرس پنل (ضربه برای کپی):\n<code>${escapeHtml(fullUrl)}</code>`,
    `لینک اشتراک (ضربه برای کپی):\n<code>${escapeHtml(fullSubUrl)}</code>`
   ];

 await renderView(
  env, token, chatId, userId,
  [
   `<b>مدیریت پنل: ${escapeHtml(p.project_name)}</b>`,
   '',
   `بستر: <code>${p.target}</code>`,
   ...detailLinks,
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
    [{ text: 'تست بن اکانت کلودفلر', callback_data: 'tool:checkban', style: 'success' }, { text: 'خروجی بکاپ JSON', callback_data: 'tool:backup', style: 'primary' }],
    backHomeRow()
   ]
  },
  msgId
 );
}

async function runDoctorFlow(env: Env, token: string, chatId: number, userId: string, url: string): Promise<void> {
 const activeId = await renderView(env, token, chatId, userId, `<b>[■■■□□] در حال اسکن ۳ مرحله‌ای سرعت، D1 و خطای ۱۱۰۱...</b>`);
 const [p1, p2, report] = await Promise.all([pingEndpoint(url), pingEndpoint(url), diagnosePanel1101(url)]);
 const avgMs = Math.round((p1.ms + p2.ms) / 2);
 const jitter = Math.abs(p1.ms - p2.ms);
 let score = 0;
 if (report.ok && !report.has1101) {
  score = 60 + (avgMs < 200 ? 25 : avgMs < 500 ? 15 : 8) + (jitter < 60 ? 15 : 6);
 }
 const grade = score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 55 ? 'B' : score >= 30 ? 'C' : 'F';
 await renderView(
  env, token, chatId, userId,
  [
   `<b>پزشک هوشمند MiLiOS — امتیاز ${score}/100 (Grade ${grade})</b>`,
   '',
   `آدرس: <code>${escapeHtml(report.url)}</code>`,
   `وضعیت: <b>${report.ok ? 'سالم و آنلاین' : 'دارای خطا'}</b> (HTTP ${p1.status})`,
   `پینگ: <b>${avgMs} ms</b> (±${jitter}ms) | دیتاسنتر: <code>${escapeHtml(p1.colo)}</code>`,
   `دیتابیس: <code>${escapeHtml(p1.storage)}</code> | ضد ۱۱۰۱: <b>${report.has1101 ? 'خطا' : 'سالم'}</b>`,
   `تشخیص: ${escapeHtml(report.diagnosis)}`
  ].join('\n'),
  { inline_keyboard: [[{ text: 'تست آدرس دیگر', callback_data: 'menu:doctor', style: 'primary' }], backHomeRow()] },
  activeId
 );
}

async function showAdminHomeView(env: Env, token: string, chatId: number, userId: string, origin: string, msgId?: number): Promise<void> {
 const [st, metrics, sec, alerts, userCounts] = await Promise.all([
  getAdminAnalytics(env),
  getRequestMetrics(env),
  getAdminSecuritySettings(env),
  listAdminAlerts(env, 25),
  getAdminUserCounts(env)
 ]);
 const unreadAlerts = alerts.filter((a) => !a.resolved).length;
 const blockedCnt = userCounts.blocked;
 const vipCnt = userCounts.vip;
 await renderView(
  env, token, chatId, userId,
  [
   '<b>داشبورد مدیریت پیشرفته MiLi-Bot v5.9.11</b>',
   '',
   `کاربران: <b>${st.total_users}</b> (فعال امروز: ${st.active_today} | VIP: ${vipCnt} | مسدود: ${blockedCnt})`,
   `نصب‌ها: <b>${st.total_installs}</b> (امروز: ${st.installs_today}) | Workers: <b>${st.workers_count}</b> / Pages: <b>${st.pages_count}</b>`,
   `ریکوئست امروز: <b>${metrics.today_total}</b> (CF API: ${metrics.today_cf_api} | وب‌هوک: ${metrics.today_webhook})`,
   `هشدارهای باز: <b>${unreadAlerts}</b> | خطای امروز: <b>${st.errors_today}</b> | تعمیرات: <b>${sec.maintenance_mode ? 'روشن' : 'خاموش'}</b>`
  ].join('\n'),
  {
   inline_keyboard: [
    [{ text: `هشدارها (${unreadAlerts})`, callback_data: 'admin:alerts', style: unreadAlerts > 0 ? 'danger' : 'primary' }, { text: 'کاربران', callback_data: 'admin:users' }],
    [{ text: 'پیام مستقیم', callback_data: 'admin:dm_user', style: 'primary' }, { text: 'مسدود/رفع مسدودیت', callback_data: 'admin:block_user', style: 'danger' }],
    [{ text: 'پیام همگانی', callback_data: 'admin:broadcast', style: 'primary' }, { text: sec.maintenance_mode ? 'خروج از تعمیرات' : 'حالت تعمیرات', callback_data: 'admin:toggle_maint' }],
    [{ text: 'گزارش خطاها', callback_data: 'admin:errors', style: 'danger' }, { text: 'تعویض توکن ربات', callback_data: 'admin:swap_token' }],
    [{ text: 'تنظیم VIP', callback_data: 'admin:vip_user' }, { text: 'بررسی آپدیت ربات', callback_data: 'admin:self_update' }],
    [{ text: 'بررسی و قفل وب‌هوک', callback_data: 'admin:webhook', style: 'primary' }, { text: 'گروه اجباری', callback_data: 'admin:group_id' }],
    [{ text: 'بروزرسانی آمار', callback_data: 'admin:home', style: 'success' }],
    [{ text: 'باز کردن پنل کامل مدیریت در مینی‌اپ', web_app: { url: `${origin}/webapp` }, style: 'primary' }],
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
