import { handleTelegramUpdate, setupTelegramBot } from './bot';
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
import { deriveWebhookSecret, generateUUID, timingSafeEqual, verifyTelegramInitData } from './crypto';
import { renderMiniAppHtml } from './miniapp';
import { CURATED_PROXY_POOL, PROXY_REGIONS } from './proxy-data';
import { deletePanelRecord, ensureBotSchema, listUserPanels, savePanelRecord } from './storage';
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

async function resolveMiniAppUserId(request: Request, env: Env): Promise<string> {
  const initData = request.headers.get('X-Telegram-Init-Data') || '';
  if (initData && env.BOT_TOKEN) {
    const verified = await verifyTelegramInitData(initData, env.BOT_TOKEN.trim());
    if (verified?.user?.id) return String(verified.user.id);
  }
  return 'web-guest';
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const origin = url.origin;

      // 1. Health endpoint
      if (path === '/health' || path === '/api/health') {
        const storage = await ensureBotSchema(env);
        return json({
          ok: true,
          service: 'mili-bot-edge',
          version: '2.0.0',
          bot_configured: Boolean(env.BOT_TOKEN && env.BOT_TOKEN.trim().length > 10),
          storage: storage.mode,
          regions: PROXY_REGIONS.length,
          proxies: CURATED_PROXY_POOL.length,
          timestamp: Date.now()
        });
      }

      // 2. Zero-config one-click activation (`/setup` with only BOT_TOKEN)
      if (path === '/setup') {
        const res = await setupTelegramBot(env, origin);
        return json(res, res.ok ? 200 : 400);
      }

      // 3. Dynamic Auto-Token redirect with unique random name per user
      if (path === '/auto-token') {
        return Response.redirect(buildAutoTokenUrl(), 302);
      }

      // 4. Telegram Webhook endpoint
      if (request.method === 'POST' && path.startsWith('/webhook/')) {
        const token = (env.BOT_TOKEN || '').trim();
        if (!token) return json({ ok: false, error: 'BOT_TOKEN missing' }, 503);

        const expectedSecret = await deriveWebhookSecret(token);
        const pathSecret = path.slice('/webhook/'.length);
        const headerSecret = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';

        if (!timingSafeEqual(pathSecret, expectedSecret) && !timingSafeEqual(headerSecret, expectedSecret)) {
          return json({ ok: false, error: 'Forbidden' }, 403);
        }

        const update = (await request.json()) as TgUpdate;
        ctx.waitUntil(
          handleTelegramUpdate(env, update, origin).catch(() => {
            // Never allow unhandled rejection to cause Error 1101
          })
        );
        return json({ ok: true });
      }

      // 5. Single-Page MiLiOS Telegram Mini App
      if (path === '/webapp' || path === '/app') {
        return new Response(renderMiniAppHtml(), {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store'
          }
        });
      }

      // 6. Mini App REST API (Token-Only!)
      if (path.startsWith('/api/miniapp/')) {
        await ensureBotSchema(env);
        const tgUserId = await resolveMiniAppUserId(request, env);

        if (path === '/api/miniapp/proxies' && request.method === 'GET') {
          const cc = (url.searchParams.get('country') || 'DE').toUpperCase();
          const proxies = CURATED_PROXY_POOL.filter((p) => p.country === cc);
          return json({ ok: true, country: cc, count: proxies.length, regions: PROXY_REGIONS, proxies });
        }

        if (path === '/api/miniapp/panels' && request.method === 'GET') {
          const panels = await listUserPanels(env, tgUserId);
          return json({ ok: true, panels });
        }

        if (path === '/api/miniapp/verify-cf' && request.method === 'POST') {
          const body = (await request.json()) as { cfAccountId?: string; cfApiToken?: string };
          if (!body.cfApiToken) {
            return json({ ok: false, error: 'توکن کلودفلر الزامی است.' }, 400);
          }
          const check = await verifyCloudflareCredentials(body.cfAccountId || '', body.cfApiToken);
          return json(check, check.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/list-cf' && request.method === 'POST') {
          const body = (await request.json()) as { cfApiToken?: string };
          if (!body.cfApiToken) return json({ ok: false, error: 'توکن کلودفلر الزامی است.' }, 400);
          const list = await listCloudflareDeployments(body.cfApiToken);
          return json(list, list.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/deploy' && request.method === 'POST') {
          const body = (await request.json()) as DeployRequest;
          if (!body.cfApiToken) {
            return json({ ok: false, error: 'توکن کلودفلر الزامی است.' }, 400);
          }
          const result = await deployMiLiPanel(env, body);
          if (result.ok) {
            await savePanelRecord(env, {
              id: generateUUID(),
              tg_user_id: tgUserId,
              target: result.target,
              project_name: result.projectName,
              url: result.url,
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
          const body = (await request.json()) as UpdatePanelRequest;
          if (!body.cfApiToken || !body.projectName) {
            return json({ ok: false, error: 'توکن کلودفلر و نام پروژه الزامی است.' }, 400);
          }
          const res = await updateExistingPanel(env, body);
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/doctor' && request.method === 'POST') {
          const body = (await request.json()) as { url?: string };
          if (!body.url) return json({ ok: false, error: 'آدرس پنل وارد نشده است.' }, 400);
          const report = await diagnosePanel1101(body.url);
          return json(report);
        }

        if (path === '/api/miniapp/placement' && request.method === 'POST') {
          const body = (await request.json()) as {
            cfAccountId?: string;
            cfApiToken?: string;
            projectName?: string;
            mode?: 'smart' | 'off';
          };
          if (!body.cfApiToken || !body.projectName) {
            return json({ ok: false, error: 'اطلاعات ناقص است.' }, 400);
          }
          const res = await updateWorkerPlacement(
            body.cfAccountId || '',
            body.cfApiToken,
            body.projectName,
            body.mode === 'off' ? 'off' : 'smart'
          );
          return json(res, res.ok ? 200 : 400);
        }

        if (path === '/api/miniapp/delete' && request.method === 'POST') {
          const body = (await request.json()) as {
            cfAccountId?: string;
            cfApiToken?: string;
            target?: 'worker' | 'pages';
            projectName?: string;
          };
          if (!body.cfApiToken || !body.projectName) {
            return json({ ok: false, error: 'اطلاعات حذف ناقص است.' }, 400);
          }
          const res = await deleteCloudflareDeployment(
            body.cfAccountId || '',
            body.cfApiToken,
            body.target === 'pages' ? 'pages' : 'worker',
            body.projectName
          );
          if (res.ok) await deletePanelRecord(env, tgUserId, body.projectName);
          return json(res, res.ok ? 200 : 400);
        }

        return json({ ok: false, error: 'Not Found' }, 404);
      }

      // 7. Clean neutral landing page on `/`
      return new Response(
        `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MiLiOS Edge Service</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070d0c;color:#e8f5f0;font-family:system-ui,sans-serif}.card{max-width:420px;padding:28px;border-radius:20px;background:#0d1a18;border:1px solid rgba(52,211,153,.2);text-align:center}a{display:inline-block;margin:8px 6px 0;padding:10px 18px;border-radius:999px;background:linear-gradient(135deg,#2dd4bf,#818cf8);color:#04100e;text-decoration:none;font-weight:700;font-size:14px}a.sec{background:#122422;color:#e8f5f0;border:1px solid rgba(52,211,153,.25)}</style></head><body><div class="card"><h2>MiLiOS Cloud Deployer</h2><p style="color:#8ea9a1;font-size:14px">100% Free Serverless Telegram Bot &amp; Single-Page Mini App.</p><a href="/webapp">Open Mini App</a><a class="sec" href="/setup">Activate (/setup)</a></div></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    } catch {
      return json({ ok: false, error: 'Edge bot gateway recovered from transient fault' }, 500);
    }
  }
};
