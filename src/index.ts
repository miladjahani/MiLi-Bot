import {
  broadcastBatchUsers,
  broadcastToAllUsers,
  checkUserMembership,
  diagnoseForceJoin,
  FORCE_CHANNEL_URL,
  FORCE_GROUP_URL,
  getEffectiveForceGroupId,
  handleTelegramUpdate,
  isAdminUser,
  normalizeForceChatId,
  handleTokenAbuseCheck,
  notifyAdminAlert,
  sendDirectMessageToUser,
  setupTelegramBot
} from './bot';
import {
  checkDailyDeployQuota,
  checkUserAccess,
  clearAdminErrorLogs,
  createAdminAlert,
  ensureAdminSchema,
  fetchCloudflareAccountUsage,
  getAdminSecuritySettings,
  getAdminUserDetail,
  getRequestMetrics,
  incrementMetric,
  listAdminAlerts,
  getAdminUserCounts,
  listAdminUsersPaginated,
  resolveAdminAlert,
  clearAdminAlerts,
  saveAdminSecuritySettings,
  updateAdminUser
} from './admin-engine';
import {
  buildAutoTokenUrl,
  deleteCloudflareDeployment,
  deployMiLiPanel,
  checkAccountBanStatus,
  diagnosePanel1101,
  listCloudflareDeployments,
  selfUpdateMiLiBot,
  updateExistingPanel,
  getPanelPlacementInfo,
  updateWorkerPlacement,
  scanCountryRelaysLive,
  applyPanelRelayToD1,
  verifyCloudflareCredentials
} from './cf-deployer';
import { deriveWebhookSecret, generateUUID, timingSafeEqual, verifyTelegramInitData } from './crypto';
import { renderMiniAppHtml } from './miniapp';
import { applyBotSecurityHeaders, buildBotBlockedResponse, buildStrictRobotsTxt, checkHoneypotTrap, isBlockedBotOrAiUa } from './security-shield';
import { CURATED_PROXY_POOL, PROXY_REGIONS } from './proxy-data';
import {
  deleteCfAccount,
  deletePanelRecord,
  getActiveCfAccount,
  listCfAccounts,
  maskCfToken,
  saveCfAccount,
  setDefaultCfAccount,
  ensureBotSchema,
  exportFullAdminDatabase,
  getActiveBotToken,
  importFullAdminDatabase,
  importUserBackup,
  getAdminAnalytics,
  getBotSetting,
  getSession,
  listUserPanels,
  logDeployEvent,
  logErrorEvent,
  savePanelRecord,
  setBotSetting,
  trackBotUser
} from './storage';
import type { DeployRequest, Env, TgUpdate, UpdatePanelRequest } from './types';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

async function resolveMiniAppUser(
  request: Request,
  env: Env
): Promise<{ id: string; username: string; firstName: string; verified: boolean; isAdmin: boolean }> {
  const initData = request.headers.get('X-Telegram-Init-Data') || '';
  if (initData) {
    const activeToken = await getActiveBotToken(env);
    const tokens = Array.from(new Set([activeToken, (env.BOT_TOKEN || '').trim()].filter(Boolean)));
    for (const tok of tokens) {
      const verified = await verifyTelegramInitData(initData, tok);
      if (verified?.user?.id) {
        const uid = String(verified.user.id);
        return {
          id: uid,
          username: verified.user.username || '',
          firstName: verified.user.first_name || '',
          verified: true,
          isAdmin: isAdminUser(env, uid)
        };
      }
    }
  }
  return { id: 'web-guest', username: '', firstName: '', verified: false, isAdmin: false };
}

function safeWaitUntil(ctx: ExecutionContext | undefined, p: Promise<unknown>): void {
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(Promise.resolve(p).catch(() => {}));
  } else {
    Promise.resolve(p).catch(() => {});
  }
}

let _cachedPanelVer = '';
let _cachedPanelVerAt = 0;

function compareSemver(a: string, b: string): number {
  const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da < db ? -1 : 1;
  }
  return 0;
}

async function getLatestPanelVersion(): Promise<string> {
  const now = Date.now();
  if (_cachedPanelVer && now - _cachedPanelVerAt < 10 * 60 * 1000) return _cachedPanelVer;
  const fallback = '7.9.4';
  try {
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), 2500);
    const res = await fetch('https://raw.githubusercontent.com/miladjahani/MiLi-Panel/main/package.json?t=' + Math.floor(now / 60000), {
      headers: { 'User-Agent': 'MiLi-Bot/5.9' },
      signal: ac.signal
    });
    clearTimeout(tm);
    if (res.ok) {
      const pj = (await res.json()) as { version?: string };
      if (pj.version && /^\d+\.\d+/.test(pj.version.trim())) {
        _cachedPanelVer = pj.version.trim();
        _cachedPanelVerAt = now;
        return _cachedPanelVer;
      }
    }
  } catch {}
  return _cachedPanelVer || fallback;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const origin = url.origin;
      const ua = request.headers.get('User-Agent') || '';

      // 0. AI & Scraper Honeypot Traps + Strict Anti-AI robots.txt
      const trapRes = checkHoneypotTrap(request, path);
      if (trapRes) return trapRes;
      if (path === '/robots.txt') {
        return new Response(buildStrictRobotsTxt(), {
          headers: applyBotSecurityHeaders({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' })
        });
      }
      if (path !== '/health' && path !== '/api/health') {
        safeWaitUntil(ctx, incrementMetric(env, 'total'));
      }

      // 1. Health endpoint
      if (path === '/health' || path === '/api/health') {
        const storage = await ensureBotSchema(env);
        const tok = await getActiveBotToken(env);
        return json({
          ok: true,
          service: 'mili-bot-edge',
          version: '5.9.11',
          bot_configured: Boolean(tok && tok.length > 10),
          storage: storage.mode,
          regions: PROXY_REGIONS.length,
          proxies: CURATED_PROXY_POOL.length,
          timestamp: Date.now()
        });
      }

      // 2. Zero-config one-click activation (`/setup`)
      if (path === '/setup') {
        const res = await setupTelegramBot(env, origin);
        return json(res, res.ok ? 200 : 400);
      }

      // 3. Dynamic Auto-Token redirect with unique random name per user
      if (path === '/auto-token') {
        return Response.redirect(buildAutoTokenUrl(), 302);
      }

      // 4. Telegram Webhook endpoint (supports hot-swapped bot token)
      if (request.method === 'POST' && path.startsWith('/webhook/')) {
        await ensureBotSchema(env);
        const token = await getActiveBotToken(env);
        if (!token) return json({ ok: false, error: 'BOT_TOKEN missing' }, 503);

        const expectedSecret = await deriveWebhookSecret(token);
        const pathSecret = path.slice('/webhook/'.length);
        const headerSecret = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';

        if (!timingSafeEqual(pathSecret, expectedSecret) && !timingSafeEqual(headerSecret, expectedSecret)) {
          return json({ ok: false, error: 'Forbidden' }, 403);
        }

        safeWaitUntil(ctx, incrementMetric(env, 'webhook'));
        const update = (await request.json()) as TgUpdate;
        safeWaitUntil(ctx, 
          handleTelegramUpdate(env, update, origin).catch(async (err) => {
            await logErrorEvent(env, {
              scope: 'webhook',
              message: err instanceof Error ? err.message : 'Webhook handler error'
            });
          })
        );
        return json({ ok: true });
      }

      // 4b. Same-origin Telegram WebApp JS proxy (prevents 30s hang when telegram.org is filtered)
      if (path === '/tg-webapp.js') {
        try {
          const upstream = await fetch('https://telegram.org/js/telegram-web-app.js', {
            cf: { cacheTtl: 86400, cacheEverything: true }
          } as RequestInit);
          if (upstream.ok) {
            return new Response(await upstream.text(), {
              status: 200,
              headers: {
                'Content-Type': 'application/javascript; charset=utf-8',
                'Cache-Control': 'public, max-age=86400'
              }
            });
          }
        } catch {}
        return new Response('window.Telegram=window.Telegram||{WebApp:{ready:function(){},expand:function(){}}};', {
          status: 200,
          headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }

      // 5. Native-App-Like MiLiOS Telegram Mini App v4.0
      if (path === '/webapp' || path === '/app') {
        if (isBlockedBotOrAiUa(ua)) return buildBotBlockedResponse(ua);
        return new Response(renderMiniAppHtml(), {
          status: 200,
          headers: applyBotSecurityHeaders(
            { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
            { isMiniApp: true }
          )
        });
      }
      if (path.startsWith('/api/') && path !== '/api/health' && isBlockedBotOrAiUa(ua)) {
        return buildBotBlockedResponse(ua);
      }

      // 6. Strictly Admin-Only Endpoints (Telegram Numeric ID 367885817 ONLY)
      if (path.startsWith('/api/admin/')) {
        await ensureBotSchema(env);
        await ensureAdminSchema(env);
        const tgUser = await resolveMiniAppUser(request, env);
        if (!tgUser.verified || !tgUser.isAdmin) {
          return json({ ok: false, error: 'Forbidden: Admin access only' }, 403);
        }

        if (path === '/api/admin/stats' && request.method === 'GET') {
          const [stats, groupChatId, metrics, security, alerts, userCounts] = await Promise.all([
            getAdminAnalytics(env),
            getEffectiveForceGroupId(env),
            getRequestMetrics(env),
            getAdminSecuritySettings(env),
            listAdminAlerts(env, 40),
            getAdminUserCounts(env)
          ]);
          const hasCustomToken = Boolean((await getBotSetting(env, 'active_bot_token')).trim());
          const unread_alerts_count = alerts.filter((a) => !a.resolved).length;
          const blocked_users_count = userCounts.blocked;
          const vip_users_count = userCounts.vip;
          return json({
            ok: true,
            ...stats,
            force_group_chat_id: groupChatId,
            has_custom_token: hasCustomToken,
            metrics,
            security,
            alerts,
            unread_alerts_count,
            blocked_users_count,
            vip_users_count
          });
        }

        if (path === '/api/admin/users' && request.method === 'GET') {
          const q = url.searchParams.get('q') || '';
          const filter = url.searchParams.get('filter') || 'all';
          const page = Math.max(1, Number(url.searchParams.get('page') || 1) || 1);
          const rawLimit = (url.searchParams.get('limit') || '').trim().toLowerCase();
          const limit = rawLimit === 'all' ? 2000 : Math.min(2000, Math.max(10, Number(rawLimit) || 60));
          const res = await listAdminUsersPaginated(env, { q, filter, page, limit });
          return json({
            ok: true,
            users: res.users,
            total: res.total,
            page: res.page,
            limit: res.limit,
            has_more: res.has_more
          });
        }

        if (path === '/api/admin/user' && request.method === 'GET') {
          const uid = (url.searchParams.get('id') || '').trim();
          if (!uid) return json({ ok: false, error: 'شناسه کاربر ارسال نشده است.' }, 400);
          const detail = await getAdminUserDetail(env, uid);
          return json({ ok: true, ...detail });
        }

        if (path === '/api/admin/user/update' && request.method === 'POST') {
          const body = (await request.json()) as {
            tg_user_id?: string;
            is_blocked?: boolean;
            block_reason?: string;
            is_vip?: boolean;
            custom_deploy_limit?: number;
            custom_token_limit?: number;
            notes?: string;
            reset_tokens?: boolean;
          };
          const uid = String(body.tg_user_id || '').trim();
          if (!uid) return json({ ok: false, error: 'شناسه کاربر ارسال نشده است.' }, 400);
          const ok = await updateAdminUser(env, uid, body);
          const detail = await getAdminUserDetail(env, uid);
          return json({ ok, ...detail });
        }

        if (path === '/api/admin/user/message' && request.method === 'POST') {
          const body = (await request.json()) as { tg_user_id?: string; text?: string };
          const uid = String(body.tg_user_id || '').trim();
          const msgText = (body.text || '').trim();
          if (!uid || !msgText) return json({ ok: false, error: 'شناسه کاربر و متن پیام الزامی است.' }, 400);
          const tok = await getActiveBotToken(env);
          const res = await sendDirectMessageToUser(tok, uid, msgText);
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/admin/alerts' && request.method === 'GET') {
          const alerts = await listAdminAlerts(env, 50);
          return json({ ok: true, alerts });
        }

        if (path === '/api/admin/alerts/resolve' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as { id?: string };
          await resolveAdminAlert(env, body.id || 'ALL');
          return json({ ok: true });
        }

        if (path === '/api/admin/alerts/clear' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as { mode?: string };
          const removed = await clearAdminAlerts(env, body.mode === 'all' ? 'all' : 'resolved');
          return json({ ok: true, removed });
        }

        if (path === '/api/admin/errors/clear' && request.method === 'POST') {
          await clearAdminErrorLogs(env);
          return json({ ok: true });
        }

        if (path === '/api/admin/cf-usage' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as { cfAccountRecordId?: string };
          const saved = await getActiveCfAccount(env, tgUser.id, body.cfAccountRecordId);
          if (!saved?.api_token) {
            return json({ ok: false, error: 'ابتدا یک حساب کلودفلر در تب استقرار ذخیره کنید تا آمار زنده کلودفلر خوانده شود.' }, 400);
          }
          const usage = await fetchCloudflareAccountUsage(saved.api_token, saved.cf_account_id);
          return json(usage, usage.ok ? 200 : 400);
        }

        if (path === '/api/admin/test-force-join' && request.method === 'GET') {
          const tok = await getActiveBotToken(env);
          if (!tok) return json({ ok: false, error: 'توکن ربات فعال نیست.' }, 400);
          const diag = await diagnoseForceJoin(env, tok, tgUser.id);
          return json(diag);
        }

        if (path === '/api/admin/self-update/check' && request.method === 'GET') {
          const savedTok = await getBotSetting(env, 'bot_cf_token');
          const savedProj = await getBotSetting(env, 'bot_cf_project');
          const savedTgt = (await getBotSetting(env, 'bot_cf_target')) || (url.hostname.endsWith('.pages.dev') ? 'pages' : 'worker');
          const guessedProj = savedProj || url.hostname.split('.')[0] || '';
          let latest = '5.9.11';
          try {
            const pr = await fetch(`https://raw.githubusercontent.com/miladjahani/MiLi-Bot/main/package.json?t=${Date.now()}`, {
              headers: { 'Cache-Control': 'no-cache' }
            });
            if (pr.ok) {
              const pj = (await pr.json()) as { version?: string };
              if (pj.version) latest = String(pj.version).trim();
            }
          } catch {}
          return json({
            ok: true,
            current: '5.9.11',
            latest,
            updateAvailable: latest !== '5.9.11',
            hasSavedToken: !!savedTok,
            projectName: guessedProj,
            deployTarget: savedTgt === 'worker' ? 'worker' : 'pages'
          });
        }

        if (path === '/api/admin/self-update/apply' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as { cfToken?: string; projectName?: string; deployTarget?: string };
          let cfTok = (body.cfToken || '').trim();
          if (!cfTok || cfTok.startsWith('••')) {
            cfTok = (await getBotSetting(env, 'bot_cf_token')).trim();
          } else {
            await setBotSetting(env, 'bot_cf_token', cfTok);
          }
          if (!cfTok) {
            return json({ ok: false, error: 'لطفاً توکن API کلودفلر مربوط به اکانت ربات را وارد کنید (یک‌بار ذخیره می‌شود).' }, 400);
          }
          const proj = (body.projectName || (await getBotSetting(env, 'bot_cf_project')) || url.hostname.split('.')[0] || '').trim();
          const tgt: 'pages' | 'worker' = (body.deployTarget || (await getBotSetting(env, 'bot_cf_target')) || (url.hostname.endsWith('.pages.dev') ? 'pages' : 'worker')) === 'worker' ? 'worker' : 'pages';
          await setBotSetting(env, 'bot_cf_project', proj);
          await setBotSetting(env, 'bot_cf_target', tgt);
          const res = await selfUpdateMiLiBot(cfTok, tgt, proj);
          if (res.ok) {
            await setupTelegramBot(env, origin).catch(() => {});
          }
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/admin/webhook/info' && request.method === 'GET') {
          const tok = await getActiveBotToken(env);
          if (!tok) return json({ ok: false, error: 'توکن ربات تنظیم نشده است.' }, 400);
          try {
            const wr = await fetch(`https://api.telegram.org/bot${tok}/getWebhookInfo`);
            const wj = (await wr.json()) as {
              ok?: boolean;
              result?: {
                url?: string;
                pending_update_count?: number;
                last_error_message?: string;
                last_error_date?: number;
              };
            };
            const whUrl = wj.result?.url || '';
            const isMatched = Boolean(whUrl && whUrl.startsWith(origin + '/webhook/'));
            return json({
              ok: true,
              webhook_url: whUrl,
              current_origin: origin,
              is_matched: isMatched,
              pending_update_count: wj.result?.pending_update_count || 0,
              last_error_message: wj.result?.last_error_message || ''
            });
          } catch (e) {
            return json({ ok: false, error: e instanceof Error ? e.message : 'خطا در بررسی وب‌هوک' }, 500);
          }
        }

        if (path === '/api/admin/webhook/relock' && request.method === 'POST') {
          const res = await setupTelegramBot(env, origin);
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/admin/broadcast' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as { text?: string; offset?: number; limit?: number };
          const msgText = (body.text || '').trim();
          if (!msgText) return json({ ok: false, error: 'متن پیام همگانی خالی است.' }, 400);
          const tok = await getActiveBotToken(env);
          if (!tok) return json({ ok: false, error: 'توکن ربات فعال نیست.' }, 400);
          const res = await broadcastBatchUsers(env, tok, msgText, body.offset ?? 0, body.limit ?? 24);
          return json({ ok: true, ...res });
        }

        if (path === '/api/admin/bot-token' && request.method === 'POST') {
          const body = (await request.json()) as { botToken?: string };
          const newTok = (body.botToken || '').trim();
          if (!newTok || !newTok.includes(':')) {
            return json({ ok: false, error: 'فرمت توکن ربات تلگرام نامعتبر است.' }, 400);
          }
          const res = await setupTelegramBot(env, origin, newTok);
          if (!res.ok) {
            await logErrorEvent(env, { tgUserId: tgUser.id, scope: 'admin:bot-token', message: res.error || 'Token swap failed' });
          }
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/admin/settings' && request.method === 'POST') {
          const body = (await request.json()) as {
            force_group_chat_id?: string;
            max_tokens_alert?: number;
            max_deploys_per_day?: number;
            auto_block_on_token_abuse?: boolean;
            maintenance_mode?: boolean;
          };
          if (typeof body.force_group_chat_id === 'string') {
            const norm = normalizeForceChatId(body.force_group_chat_id);
            await setBotSetting(env, 'force_group_chat_id', norm);
          }
          const security = await saveAdminSecuritySettings(env, body);
          const tok = await getActiveBotToken(env);
          const diag = typeof body.force_group_chat_id === 'string' && tok ? await diagnoseForceJoin(env, tok, tgUser.id) : null;
          return json({ ok: true, force_group_chat_id: await getEffectiveForceGroupId(env), security, diag });
        }

        if (path === '/api/admin/backup' && request.method === 'GET') {
          const dump = await exportFullAdminDatabase(env);
          return json({ ok: true, ...dump });
        }

        if (path === '/api/admin/restore' && request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
          if (!body || typeof body !== 'object') {
            return json({ ok: false, error: 'فرمت فایل بکاپ نامعتبر است.' }, 400);
          }
          const restored = await importFullAdminDatabase(env, body);
          return json({ ok: true, restored });
        }

        return json({ ok: false, error: 'Not Found' }, 404);
      }

      // 7. Mini App REST API
      if (path.startsWith('/api/miniapp/')) {
        await ensureBotSchema(env);
        await ensureAdminSchema(env);
        safeWaitUntil(ctx, incrementMetric(env, 'api'));
        const tgUser = await resolveMiniAppUser(request, env);
        const tgUserId = tgUser.id;
        if (tgUser.verified) {
          await trackBotUser(env, tgUser.id, tgUser.username, tgUser.firstName);
        }
        const userAccess = await checkUserAccess(env, tgUserId, tgUser.isAdmin);

        if (path === '/api/miniapp/me' && request.method === 'GET') {
          const tok = await getActiveBotToken(env);
          const membership = tgUser.verified
            ? await checkUserMembership(env, tok, tgUser.id)
            : {
                ok: true,
                isAdmin: false,
                channelOk: true,
                groupOk: true,
                groupChecked: false,
                channelUrl: FORCE_CHANNEL_URL,
                groupUrl: FORCE_GROUP_URL
              };
          const quota = await checkDailyDeployQuota(env, tgUserId, tgUser.isAdmin);
          return json({
            ok: true,
            version: '5.9.11',
            user_id: tgUser.id,
            verified: tgUser.verified,
            is_admin: tgUser.isAdmin,
            membership,
            access: userAccess,
            quota
          });
        }

        if (path === '/api/miniapp/proxies' && request.method === 'GET') {
          const cc = (url.searchParams.get('country') || 'DE').toUpperCase();
          const proxies = CURATED_PROXY_POOL.filter((p) => p.country === cc);
          return json({ ok: true, country: cc, count: proxies.length, regions: PROXY_REGIONS, proxies });
        }


        const sanitizeAccounts = (list: Awaited<ReturnType<typeof listCfAccounts>>) =>
          list.map((a) => ({
            id: a.id,
            label: a.label,
            cf_account_id: a.cf_account_id,
            cf_account_name: a.cf_account_name,
            subdomain: a.subdomain,
            token_masked: maskCfToken(a.api_token),
            is_default: a.is_default === 1,
            created_at: a.created_at
          }));

        const ensureLegacySessionMigrated = async () => {
          let accs = await listCfAccounts(env, tgUserId);
          if (accs.length === 0 && tgUserId !== 'web-guest') {
            const sess = await getSession(env, tgUserId);
            const legacyTok = (sess.cf_api_token || '').trim();
            if (legacyTok.length >= 20) {
              const cid = (sess.cf_account_id || '').trim() || 'auto';
              await saveCfAccount(env, {
                tg_user_id: tgUserId,
                label: cid !== 'auto' ? `Cloudflare (${cid.slice(0, 6)})` : 'حساب کلودفلر',
                cf_account_id: cid,
                cf_account_name: '',
                subdomain: '',
                api_token: legacyTok,
                makeDefault: true
              });
              accs = await listCfAccounts(env, tgUserId);
            }
          }
          return accs;
        };

        const resolveTokenFromBody = async (body: { cfApiToken?: string; cfAccountId?: string; cfAccountRecordId?: string }) => {
          const direct = (body.cfApiToken || '').trim();
          if (direct) return { token: direct, accountId: (body.cfAccountId || '').trim(), fromSaved: false };
          await ensureLegacySessionMigrated();
          const saved = await getActiveCfAccount(env, tgUserId, body.cfAccountRecordId);
          if (saved) return { token: saved.api_token, accountId: saved.cf_account_id, fromSaved: true };
          return { token: '', accountId: '', fromSaved: false };
        };

        if (path === '/api/miniapp/accounts' && request.method === 'GET') {
          const accs = await ensureLegacySessionMigrated();
          return json({ ok: true, accounts: sanitizeAccounts(accs) });
        }

        if (path === '/api/miniapp/accounts' && request.method === 'POST') {
          if (!userAccess.allowed) {
            safeWaitUntil(ctx, incrementMetric(env, 'blocked'));
            return json({ ok: false, error: userAccess.reason }, 403);
          }
          const body = (await request.json()) as { cfApiToken?: string; label?: string };
          const rawTok = (body.cfApiToken || '').trim();
          if (rawTok.length < 20) return json({ ok: false, error: 'توکن کلودفلر معتبر نیست.' }, 400);
          safeWaitUntil(ctx, incrementMetric(env, 'cf_api'));
          const cred = await verifyCloudflareCredentials('', rawTok);
          const botTok = await getActiveBotToken(env);
          const abuse = await handleTokenAbuseCheck(env, botTok, tgUser, rawTok, cred.accountId || '');
          if (abuse.blockedNow) {
            safeWaitUntil(ctx, incrementMetric(env, 'blocked'));
            return json({ ok: false, error: 'دسترسی شما به‌دلیل ثبت توکن‌های متعدد به‌صورت خودکار محدود شد.' }, 403);
          }
          if (!cred.ok || !cred.accountId) {
            return json({ ok: false, error: cred.error || 'احراز هویت کلودفلر ناموفق بود.' }, 400);
          }
          const saved = await saveCfAccount(env, {
            tg_user_id: tgUserId,
            label: (body.label || '').trim() || cred.accountName || `Cloudflare (${cred.accountId.slice(0, 6)})`,
            cf_account_id: cred.accountId,
            cf_account_name: cred.accountName || '',
            subdomain: cred.subdomain || '',
            api_token: rawTok,
            makeDefault: true
          });
          const accs = await listCfAccounts(env, tgUserId);
          return json({ ok: true, account: sanitizeAccounts([saved])[0], accounts: sanitizeAccounts(accs) });
        }

        if (path === '/api/miniapp/accounts/default' && request.method === 'POST') {
          const body = (await request.json()) as { id?: string };
          if (!body.id) return json({ ok: false, error: 'شناسه حساب ارسال نشده است.' }, 400);
          const sw = await setDefaultCfAccount(env, tgUserId, body.id);
          if (!sw) return json({ ok: false, error: 'حساب مورد نظر یافت نشد.' }, 404);
          const accs = await listCfAccounts(env, tgUserId);
          return json({ ok: true, accounts: sanitizeAccounts(accs) });
        }

        if (path === '/api/miniapp/accounts/delete' && request.method === 'POST') {
          const body = (await request.json()) as { id?: string };
          if (!body.id) return json({ ok: false, error: 'شناسه حساب ارسال نشده است.' }, 400);
          await deleteCfAccount(env, tgUserId, body.id);
          const accs = await listCfAccounts(env, tgUserId);
          return json({ ok: true, accounts: sanitizeAccounts(accs) });
        }

        if (path === '/api/miniapp/panels' && request.method === 'GET') {
          const panels = await listUserPanels(env, tgUserId);
          return json({ ok: true, panels });
        }

        if (path === '/api/miniapp/panels/versions' && request.method === 'GET') {
          const [panels, latestVersion] = await Promise.all([
            listUserPanels(env, tgUserId),
            getLatestPanelVersion()
          ]);
          const statuses = await Promise.all(
            panels.slice(0, 12).map(async (p) => {
              const base = (p.url || '').replace(/\/+$/, '');
              let currentVersion = '';
              let reachable = false;
              if (base.startsWith('http')) {
                const ac = new AbortController();
                const tm = setTimeout(() => ac.abort(), 2800);
                try {
                  const r = await fetch(base + '/api/health', {
                    headers: { 'User-Agent': 'MiLi-Bot/5.9' },
                    signal: ac.signal
                  });
                  clearTimeout(tm);
                  if (r.ok) {
                    reachable = true;
                    const hj = (await r.json()) as { version?: string };
                    if (hj.version) currentVersion = String(hj.version).replace(/^v/i, '').trim();
                  }
                } catch {
                  clearTimeout(tm);
                }
              }
              const needsUpdate = Boolean(currentVersion && compareSemver(currentVersion, latestVersion) < 0);
              return {
                url: p.url,
                project_name: p.project_name,
                target: p.target || 'worker',
                cf_account_id: p.cf_account_id || '',
                currentVersion: currentVersion || '',
                latestVersion,
                needsUpdate,
                reachable
              };
            })
          );
          const outdatedCount = statuses.filter((s) => s.needsUpdate).length;
          return json({ ok: true, latestVersion, outdatedCount, statuses });
        }

        if (path === '/api/miniapp/backup' && request.method === 'GET') {
          const [panels, accounts] = await Promise.all([
            listUserPanels(env, tgUserId),
            ensureLegacySessionMigrated()
          ]);
          return json({
            ok: true,
            exported_at: new Date().toISOString(),
            service: 'MiLiOS-MiniApp',
            version: '5.9.11',
            scope: 'user',
            user_id: tgUserId,
            panels,
            accounts
          });
        }

        if (path === '/api/miniapp/restore' && request.method === 'POST') {
          const body = (await request.json().catch(() => null)) as { panels?: unknown[]; accounts?: unknown[] } | null;
          if (!body || typeof body !== 'object') {
            return json({ ok: false, error: 'فرمت فایل بکاپ نامعتبر است.' }, 400);
          }
          const res = await importUserBackup(env, tgUserId, body as { panels?: []; accounts?: [] });
          return json({ ok: true, ...res });
        }

        if (path === '/api/miniapp/speed-down' && request.method === 'GET') {
          const reqBytes = Number(url.searchParams.get('bytes') || 524288);
          const size = Math.max(65536, Math.min(1048576, Number.isFinite(reqBytes) ? Math.floor(reqBytes) : 524288));
          const buf = new Uint8Array(size);
          for (let i = 0; i < size; i += 4096) buf[i] = (i >> 8) & 255;
          return new Response(buf, {
            status: 200,
            headers: {
              'Content-Type': 'application/octet-stream',
              'Cache-Control': 'no-store, no-cache, must-revalidate',
              'X-Edge-Bytes': String(size),
              'Access-Control-Allow-Origin': '*'
            }
          });
        }

        if (path === '/api/miniapp/speed-up' && request.method === 'POST') {
          const t0 = Date.now();
          const buf = await request.arrayBuffer();
          const cfMeta = (request as Request & { cf?: { colo?: string; country?: string } }).cf;
          return json({
            ok: true,
            bytes: buf.byteLength,
            serverMs: Math.max(1, Date.now() - t0),
            colo: cfMeta?.colo || 'EDGE',
            country: cfMeta?.country || ''
          });
        }

        if (path === '/api/miniapp/ping' && request.method === 'POST') {
          const body = (await request.json()) as { url?: string };
          if (!body.url) return json({ ok: false, error: 'آدرس پنل وارد نشده است.' }, 400);
          const cleanBase = body.url.trim().replace(/\/+$/, '');
          const cfReq = (request as Request & { cf?: { colo?: string; country?: string; city?: string } }).cf;

          const probeService = async (id: string, name: string, targetUrl: string, kind: 'gen204' | 'ai' | 'social') => {
            const st = Date.now();
            const ac = new AbortController();
            const timer = setTimeout(() => ac.abort(), 3200);
            try {
              const res = await fetch(targetUrl, {
                method: kind === 'gen204' ? 'GET' : 'HEAD',
                redirect: 'manual',
                signal: ac.signal,
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MiLiEdgeCheck/5.9)' }
              });
              clearTimeout(timer);
              const ms = Math.max(1, Date.now() - st);
              const code = res.status;
              if (kind === 'gen204') {
                const open = code === 204 || (code >= 200 && code < 400);
                return { id, name, ok: open, status: code, ms, state: open ? 'open' : 'blocked' };
              }
              if (kind === 'ai') {
                if (code >= 200 && code < 400) return { id, name, ok: true, status: code, ms, state: 'open' };
                if (code === 401 || code === 405) return { id, name, ok: true, status: code, ms, state: 'open' };
                if (code === 403 || code === 429) return { id, name, ok: false, status: code, ms, state: 'limited' };
                return { id, name, ok: false, status: code, ms, state: 'blocked' };
              }
              const open = (code >= 200 && code < 400) || code === 404 || code === 405;
              const limited = code === 403 || code === 429;
              return { id, name, ok: open, status: code, ms, state: open ? 'open' : (limited ? 'limited' : 'blocked') };
            } catch {
              clearTimeout(timer);
              return { id, name, ok: false, status: 0, ms: Date.now() - st, state: 'blocked' };
            }
          };

          const [r1, r2, r3, services] = await Promise.all([
            diagnosePanel1101(cleanBase),
            diagnosePanel1101(cleanBase),
            diagnosePanel1101(cleanBase),
            Promise.all([
              probeService('youtube', 'YouTube', 'https://www.youtube.com/generate_204', 'gen204'),
              probeService('gemini', 'Gemini', 'https://gemini.google.com/', 'ai'),
              probeService('chatgpt', 'ChatGPT', 'https://chatgpt.com/', 'ai'),
              probeService('claude', 'Claude', 'https://claude.ai/', 'ai'),
              probeService('instagram', 'Instagram', 'https://www.instagram.com/', 'social'),
              probeService('telegram', 'Telegram', 'https://api.telegram.org/', 'social'),
              probeService('google', 'Google', 'https://www.google.com/generate_204', 'gen204'),
              probeService('spotify', 'Spotify', 'https://open.spotify.com/', 'social')
            ])
          ]);
          const probes = [r1.latencyMs, r2.latencyMs, r3.latencyMs];
          const minMs = Math.min(...probes);
          const maxMs = Math.max(...probes);
          const avgMs = Math.round(probes.reduce((a, b) => a + b, 0) / probes.length);
          const jitterMs = Math.max(0, maxMs - minMs);

          // Deep /api/health inspection
          let panelVersion = '';
          let storageMode = r2.storage || 'unknown';
          let dbOk = r2.ok && !r2.has1101;
          let colo = r2.colo || cfReq?.colo || 'EDGE';
          let dbLatencyMs: number | null = null;
          let placementMode = 'Smart Placement · خودکار';
          let httpsOk = cleanBase.startsWith('https://');
          try {
            const hRes = await fetch(cleanBase + '/api/health', { headers: { 'User-Agent': 'MiLi-Bot/5.0' } });
            if (hRes.ok) {
              const hj = (await hRes.json()) as {
                version?: string;
                storage?: string;
                db_ok?: boolean;
                colo?: string;
                db_latency_ms?: number;
                placement?: string;
                smart_placement?: boolean;
              };
              if (hj.version) panelVersion = String(hj.version);
              if (hj.storage) storageMode = String(hj.storage);
              if (typeof hj.db_ok === 'boolean') dbOk = hj.db_ok;
              if (hj.colo) colo = String(hj.colo);
              if (typeof hj.db_latency_ms === 'number') dbLatencyMs = hj.db_latency_ms;
              if (hj.placement) placementMode = String(hj.placement);
              else if (hj.smart_placement === false) placementMode = 'Standard Edge';
            }
          } catch {}

          const coloNames: Record<string, string> = {
            FRA: 'Frankfurt · DE', AMS: 'Amsterdam · NL', LHR: 'London · GB', CDG: 'Paris · FR',
            ARN: 'Stockholm · SE', HEL: 'Helsinki · FI', ZRH: 'Zurich · CH', VIE: 'Vienna · AT',
            WAW: 'Warsaw · PL', IST: 'Istanbul · TR', DXB: 'Dubai · AE', SIN: 'Singapore · SG',
            NRT: 'Tokyo · JP', ICN: 'Seoul · KR', HKG: 'Hong Kong · HK', SYD: 'Sydney · AU',
            IAD: 'Virginia · US', EWR: 'Newark · US', LAX: 'Los Angeles · US', SJC: 'San Jose · US',
            YYZ: 'Toronto · CA', GRU: 'Sao Paulo · BR', MAD: 'Madrid · ES', MXP: 'Milan · IT'
          };
          const coloUpper = String(colo || 'EDGE').toUpperCase();
          const coloCity = coloNames[coloUpper] || (cfReq?.city ? `${cfReq.city}${cfReq.country ? ' · ' + cfReq.country : ''}` : 'Cloudflare Edge');

          // Compute 0-100 Health Score
          let score = 0;
          if (r2.ok && !r2.has1101) {
            score += 40;
            if (dbOk) score += 20;
            if (httpsOk) score += 10;
            score += avgMs < 150 ? 20 : avgMs < 350 ? 15 : avgMs < 700 ? 10 : 5;
            score += jitterMs < 40 ? 10 : jitterMs < 120 ? 6 : 2;
          }
          score = Math.max(0, Math.min(100, score));
          const grade = score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 55 ? 'B' : score >= 30 ? 'C' : 'F';
          const latestPanelVersion = await getLatestPanelVersion();
          const needsUpdate = Boolean(panelVersion && compareSemver(panelVersion, latestPanelVersion) < 0);

          return json({
            ...r2,
            avgLatencyMs: avgMs,
            minLatencyMs: minMs,
            maxLatencyMs: maxMs,
            jitterMs,
            probes,
            colo: coloUpper,
            coloCity,
            placement: placementMode,
            edgeColo: cfReq?.colo || coloUpper,
            services,
            storage: storageMode,
            dbOk,
            dbLatencyMs,
            httpsOk,
            panelVersion: panelVersion || 'unknown',
            latestPanelVersion,
            needsUpdate,
            score,
            grade
          });
        }

        if (path === '/api/miniapp/verify-cf' && request.method === 'POST') {
          const body = (await request.json()) as { cfAccountId?: string; cfApiToken?: string };
          if (!body.cfApiToken) return json({ ok: false, error: 'توکن کلودفلر الزامی است.' }, 400);
          const check = await verifyCloudflareCredentials(body.cfAccountId || '', body.cfApiToken);
          if (!check.ok) await logErrorEvent(env, { tgUserId, scope: 'miniapp:verify-cf', message: check.error || 'Verify failed' });
          return json(check, check.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/list-cf' && request.method === 'POST') {
          const body = (await request.json()) as { cfApiToken?: string; cfAccountRecordId?: string };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token) return json({ ok: false, error: 'ابتدا یک حساب کلودفلر اضافه کنید یا توکن وارد نمایید.' }, 400);
          const list = await listCloudflareDeployments(resolved.token);
          return json(list, list.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/deploy' && request.method === 'POST') {
          if (!userAccess.allowed) {
            safeWaitUntil(ctx, incrementMetric(env, 'blocked'));
            return json({ ok: false, error: userAccess.reason }, 403);
          }
          const quota = await checkDailyDeployQuota(env, tgUserId, tgUser.isAdmin);
          if (!quota.allowed) {
            safeWaitUntil(ctx, incrementMetric(env, 'blocked'));
            const botTok = await getActiveBotToken(env);
            safeWaitUntil(ctx, 
              createAdminAlert(env, {
                tgUserId,
                alertType: 'quota_exceeded',
                severity: 'warn',
                message: `کاربر ${tgUser.firstName || tgUserId} (${tgUserId}) به سقف استقرار روزانه (${quota.usedToday}/${quota.limit}) رسید.`
              })
            );
            safeWaitUntil(ctx, 
              notifyAdminAlert(
                env,
                botTok,
                'هشدار رسیدن به سقف نصب روزانه',
                `کاربر: <b>${tgUser.firstName || 'User'}</b> (<code>${tgUserId}</code>)\nنصب امروز: <b>${quota.usedToday} / ${quota.limit}</b>`
              )
            );
            return json({ ok: false, error: `به سقف مجاز نصب روزانه (${quota.limit} نصب در روز) رسیده‌اید.` }, 429);
          }
          safeWaitUntil(ctx, incrementMetric(env, 'deploy'));
          safeWaitUntil(ctx, incrementMetric(env, 'cf_api'));
          if (tgUser.verified && !tgUser.isAdmin) {
            const tok = await getActiveBotToken(env);
            const mem = await checkUserMembership(env, tok, tgUser.id);
            if (!mem.ok) {
              const reason = !mem.channelOk && mem.groupChecked && !mem.groupOk
                ? 'لطفاً ابتدا عضو کانال @miliconfig و گروه پشتیبانی شوید.'
                : !mem.channelOk
                ? 'لطفاً ابتدا عضو کانال @miliconfig شوید.'
                : 'لطفاً ابتدا عضو گروه پشتیبانی MiLi شوید.';
              return json({ ok: false, error: reason, membership: mem }, 403);
            }
          }
          const body = (await request.json()) as DeployRequest & { cfAccountRecordId?: string };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token) return json({ ok: false, error: 'ابتدا یک حساب کلودفلر اضافه کنید یا توکن وارد نمایید.' }, 400);
          body.cfApiToken = resolved.token;
          if (!body.cfAccountId && resolved.accountId) body.cfAccountId = resolved.accountId;
          const result = await deployMiLiPanel(env, body);
          if (result.ok && !resolved.fromSaved && result.accountId) {
            await saveCfAccount(env, {
              tg_user_id: tgUserId,
              label: `Cloudflare (${result.accountId.slice(0, 6)})`,
              cf_account_id: result.accountId,
              cf_account_name: '',
              subdomain: '',
              api_token: resolved.token,
              makeDefault: true
            });
          }
          await logDeployEvent(env, {
            tgUserId,
            target: result.target,
            projectName: result.projectName,
            ok: result.ok,
            error: result.error
          });
          if (result.ok) {
            await savePanelRecord(env, {
              id: generateUUID(),
              tg_user_id: tgUserId,
              target: result.target,
              project_name: result.projectName,
              url: result.url,
              gateway_url: result.gatewayUrl || '',
              panel_path: result.panelPath,
              sub_path: result.subPath,
              cf_account_id: result.accountId || body.cfAccountId || '',
              d1_id: result.d1DatabaseId || '',
              created_at: Date.now()
            });
          }
          return json(result, result.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/update' && request.method === 'POST') {
          const body = (await request.json()) as UpdatePanelRequest & { cfAccountRecordId?: string };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token || !body.projectName) {
            return json({ ok: false, error: 'حساب کلودفلر فعال و نام پروژه الزامی است.' }, 400);
          }
          body.cfApiToken = resolved.token;
          const res = await updateExistingPanel(env, body);
          if (!res.ok) {
            await logErrorEvent(env, { tgUserId, scope: 'miniapp:update', message: res.error || 'Update failed' });
            if (/8000007|project not found|does not match any/i.test(res.error || '')) {
              return json({ ok: false, error: 'این پروژه دیگر در کلودفلر وجود ندارد (حذف شده است). دکمه «حذف» را بزنید تا از لیست شما پاک شود.' }, 400);
            }
          }
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/check-account-ban' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as { cfAccountRecordId?: string; cfApiToken?: string };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token) {
            return json({ ok: false, status: 'token_error', summary: 'حساب کلودفلر فعال انتخاب نشده است', detail: 'ابتدا یک حساب کلودفلر اضافه کنید.' }, 400);
          }
          const res = await checkAccountBanStatus(resolved.token);
          return json(res, 200);
        }

        if (path === '/api/miniapp/doctor' && request.method === 'POST') {
          const body = (await request.json()) as { url?: string };
          if (!body.url) return json({ ok: false, error: 'آدرس پنل وارد نشده است.' }, 400);
          const report = await diagnosePanel1101(body.url);
          return json(report);
        }

        if (path === '/api/miniapp/proxies/scan' && request.method === 'POST') {
          const body = (await request.json()) as { country?: string; maxTest?: number };
          const cc = (body.country || 'DE').toUpperCase();
          const staticPool = CURATED_PROXY_POOL.filter((p) => p.country === cc).map((p) => `${p.ip}:${p.port}`);
          const scan = await scanCountryRelaysLive(cc, staticPool, body.maxTest || 12);
          return json(scan);
        }

        if (path === '/api/miniapp/panel-relay' && request.method === 'POST') {
          const body = (await request.json()) as {
            cfAccountRecordId?: string;
            cfAccountId?: string;
            cfApiToken?: string;
            projectName?: string;
            d1Id?: string;
            country?: string;
            bestAddress?: string;
            poolItems?: Array<{ address: string; country?: string; latencyMs?: number; alive?: boolean }>;
          };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token || !body.bestAddress) {
            return json({ ok: false, error: 'حساب کلودفلر یا آدرس انتخابی مشخص نشده است.' }, 400);
          }
          const res = await applyPanelRelayToD1(
            body.cfAccountId || resolved.accountId || '',
            resolved.token,
            body.d1Id || '',
            body.projectName || '',
            body.country || 'DE',
            body.bestAddress,
            body.poolItems || []
          );
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/placement/info' && request.method === 'POST') {
          const body = (await request.json()) as {
            cfAccountRecordId?: string;
            cfAccountId?: string;
            cfApiToken?: string;
            projectName?: string;
            target?: 'worker' | 'pages';
            panelUrl?: string;
          };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token || !body.projectName) return json({ ok: false, error: 'اطلاعات ناقص است.' }, 400);
          const scriptName = body.target === 'pages'
            ? `${body.projectName.trim().slice(0, 54)}-edge`
            : body.projectName.trim();
          const info = await getPanelPlacementInfo(
            body.cfAccountId || resolved.accountId || '',
            resolved.token,
            scriptName,
            body.panelUrl || ''
          );
          return json(info, info.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/placement' && request.method === 'POST') {
          const body = (await request.json()) as {
            cfAccountRecordId?: string;
            cfAccountId?: string;
            cfApiToken?: string;
            projectName?: string;
            target?: 'worker' | 'pages';
            mode?: 'smart' | 'targeted' | 'off';
            region?: string;
          };
          const resolved = await resolveTokenFromBody(body);
          if (!resolved.token || !body.projectName) return json({ ok: false, error: 'اطلاعات ناقص است.' }, 400);
          const scriptName = body.target === 'pages'
            ? `${body.projectName.trim().slice(0, 54)}-edge`
            : body.projectName.trim();
          const mode: 'smart' | 'targeted' | 'off' =
            body.mode === 'off' ? 'off' : body.mode === 'targeted' ? 'targeted' : 'smart';
          const res = await updateWorkerPlacement(
            body.cfAccountId || resolved.accountId || '',
            resolved.token,
            scriptName,
            mode,
            body.region || ''
          );
          return json({ ...res, scriptName, mode, region: body.region || '' }, res.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/delete' && request.method === 'POST') {
          const body = (await request.json()) as {
            cfAccountRecordId?: string;
            cfAccountId?: string;
            cfApiToken?: string;
            target?: 'worker' | 'pages';
            projectName?: string;
            forceLocal?: boolean;
          };
          if (!body.projectName) return json({ ok: false, error: 'نام پروژه مشخص نشده است.' }, 400);
          const resolved = await resolveTokenFromBody(body as { cfApiToken?: string; cfAccountId?: string; cfAccountRecordId?: string });
          let res: { ok: boolean; error?: string; localCleaned?: boolean } = { ok: false, error: 'توکن کلودفلر یافت نشد.' };
          if (resolved.token) {
            res = await deleteCloudflareDeployment(
              body.cfAccountId || resolved.accountId || '',
              resolved.token,
              body.target === 'pages' ? 'pages' : 'worker',
              body.projectName
            );
          }
          const isGone = !res.ok && /not found|404|does not exist|یافت نشد|10007|8000007/i.test(res.error || '');
          if (res.ok || isGone || body.forceLocal) {
            await deletePanelRecord(env, tgUserId, body.projectName);
            return json({ ok: true, localCleaned: !res.ok });
          }
          return json(res, 400);
        }

        return json({ ok: false, error: 'Not Found' }, 404);
      }

      // 8. Clean neutral landing page on `/`
      return new Response(
        `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MiLiOS Edge Service</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0d12;color:#f1f5f9;font-family:system-ui,sans-serif}.card{max-width:420px;padding:28px;border-radius:22px;background:#12151d;border:0.5px solid rgba(255,255,255,.12);text-align:center}a{display:inline-block;margin:8px 6px 0;padding:10px 18px;border-radius:999px;background:#10b981;color:#042f2e;text-decoration:none;font-weight:700;font-size:14px}a.sec{background:#181c26;color:#f1f5f9;border:0.5px solid rgba(255,255,255,.18)}</style></head><body><div class="card"><h2>MiLiOS Cloud Deployer v5.9.11</h2><p style="color:#8492a6;font-size:14px">Serverless Telegram Bot &amp; Native Mini App.</p><a href="/webapp">Open Mini App</a><a class="sec" href="/setup">Activate (/setup)</a></div></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow, noarchive' } }
      );
    } catch (err) {
      await logErrorEvent(env, { scope: 'fetch', message: err instanceof Error ? err.message : 'Unhandled error' });
      return json({ ok: false, error: 'Edge bot gateway recovered from transient fault' }, 500);
    }
  }
};
