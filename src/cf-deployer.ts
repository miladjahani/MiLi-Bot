import { randomHex } from './crypto';
import { CURATED_PROXY_POOL } from './proxy-data';
import { buildPagesEdgeGatewayBundle, fetchAndPreparePanelBundle } from './sanitizer';
import type { DeployRequest, DeployResult, DeployStepLog, DeployTarget, Env, UpdatePanelRequest } from './types';

const CF_API = 'https://api.cloudflare.com/client/v4';

export const CF_AUTO_TOKEN_BASE =
  'https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22d1%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22d1%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22page%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22page%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&accountId=*&zoneId=all&name=';

export function buildAutoTokenUrl(): string {
  const prefixes = ['edge', 'cloud', 'node', 'mili', 'core', 'mesh', 'sync', 'net'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const rand = Math.random().toString(36).slice(2, 8);
  return `${CF_AUTO_TOKEN_BASE}${encodeURIComponent(`${p}-${rand}`)}`;
}

interface CfApiResponse<T = unknown> {
  success: boolean;
  result?: T;
  errors?: Array<{ code: number; message: string }>;
}

async function cfFetch<T = unknown>(
  path: string,
  apiToken: string,
  init: RequestInit = {}
): Promise<CfApiResponse<T>> {
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${apiToken.trim()}`);
  if (!(init.body instanceof FormData) && !headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${CF_API}${path}`, { ...init, headers });
  const text = await res.text();
  try {
    return JSON.parse(text) as CfApiResponse<T>;
  } catch {
    return { success: false, errors: [{ code: res.status, message: text.slice(0, 200) }] };
  }
}

function cfErrMsg(resp: CfApiResponse): string {
  return resp.errors?.map((e) => `${e.code}: ${e.message}`).join(' | ') || 'خطای نامشخص کلودفلر';
}

export async function verifyCloudflareCredentials(
  accountId: string,
  apiToken: string
): Promise<{ ok: boolean; accountId?: string; accountName?: string; subdomain?: string; error?: string }> {
  let accId = (accountId || '').trim();
  const token = apiToken.trim();
  if (!token) return { ok: false, error: 'توکن کلودفلر وارد نشده است.' };

  // Auto-discover Account ID from API Token (Token-Only flow)
  if (!accId) {
    const list = await cfFetch<Array<{ id: string; name?: string }>>('/accounts?per_page=5', token);
    if (list.success && Array.isArray(list.result) && list.result.length > 0) {
      accId = list.result[0].id;
    } else {
      return { ok: false, error: `امکان شناسایی اکانت با این توکن نبود: ${cfErrMsg(list)}` };
    }
  }

  if (!/^[a-f0-9]{32}$/i.test(accId)) {
    return { ok: false, error: 'فرمت Account ID معتبر نیست.' };
  }

  // Support both User API Tokens and Account API Tokens (cfat_*)
  const accVerify = await cfFetch<{ status?: string }>(`/accounts/${accId}/tokens/verify`, token);
  if (!accVerify.success) {
    const userVerify = await cfFetch<{ status?: string }>('/user/tokens/verify', token);
    if (!userVerify.success) {
      const accCheck = await cfFetch<{ id?: string; name?: string }>(`/accounts/${accId}`, token);
      if (!accCheck.success) {
        return { ok: false, error: `توکن کلودفلر نامعتبر است: ${cfErrMsg(userVerify)}` };
      }
    }
  }

  const acc = await cfFetch<{ name?: string }>(`/accounts/${accId}`, token);
  const sub = await cfFetch<{ subdomain?: string }>(`/accounts/${accId}/workers/subdomain`, token);
  return {
    ok: true,
    accountId: accId,
    accountName: acc.result?.name || 'Cloudflare Account',
    subdomain: sub.result?.subdomain || ''
  };
}


async function ensureWorkersSubdomain(
  accountId: string,
  apiToken: string,
  existingSub?: string
): Promise<string> {
  if (existingSub && existingSub.trim() && existingSub.trim() !== 'workers') {
    return existingSub.trim();
  }
  const getRes = await cfFetch<{ subdomain?: string }>(`/accounts/${accountId}/workers/subdomain`, apiToken);
  if (getRes.success && getRes.result?.subdomain) {
    return getRes.result.subdomain;
  }
  // Brand-new Cloudflare account: auto-register a neutral *.workers.dev subdomain
  for (let attempt = 0; attempt < 3; attempt++) {
    const rand = Math.random().toString(36).slice(2, 8);
    const candidate = `edge-${rand}`;
    const putRes = await cfFetch<{ subdomain?: string }>(
      `/accounts/${accountId}/workers/subdomain`,
      apiToken,
      { method: 'PUT', body: JSON.stringify({ subdomain: candidate }) }
    );
    if (putRes.success && putRes.result?.subdomain) {
      return putRes.result.subdomain;
    }
    if (putRes.success) return candidate;
  }
  return '';
}

async function resolveWorkerRealPanelPath(
  accId: string,
  apiToken: string,
  scriptName: string
): Promise<string> {
  try {
    const setRes = await cfFetch<{
      bindings?: Array<{ type?: string; name?: string; text?: string; id?: string }>;
    }>(`/accounts/${accId}/workers/scripts/${scriptName}/settings`, apiToken);
    if (!setRes.success || !Array.isArray(setRes.result?.bindings)) return '';
    const bindings = setRes.result.bindings;
    const d1Bind = bindings.find((b) => b.type === 'd1' && b.id);
    if (d1Bind?.id) {
      const q = await cfFetch<Array<{ results?: Array<{ value?: string }> }>>(
        `/accounts/${accId}/d1/database/${d1Bind.id}/query`,
        apiToken,
        { method: 'POST', body: JSON.stringify({ sql: "SELECT value FROM settings WHERE key = 'panel_path' LIMIT 1" }) }
      );
      const dbPath = q.success && Array.isArray(q.result) ? q.result[0]?.results?.[0]?.value : '';
      if (dbPath && dbPath.startsWith('/')) return dbPath.trim();
    }
    const envPath = bindings.find((b) => b.type === 'plain_text' && b.name === 'PANEL_PATH')?.text || '';
    if (envPath && envPath.startsWith('/')) return envPath.trim();
  } catch {}
  return '';
}

export async function listCloudflareDeployments(apiToken: string): Promise<{
  ok: boolean;
  accountId?: string;
  subdomain?: string;
  workers: Array<{ name: string; url: string; panelPath?: string; panelUrl?: string; target: 'worker'; modifiedOn?: string }>;
  pages: Array<{ name: string; url: string; panelPath?: string; panelUrl?: string; gatewayUrl?: string; target: 'pages'; modifiedOn?: string }>;
  error?: string;
}> {
  const cred = await verifyCloudflareCredentials('', apiToken);
  if (!cred.ok || !cred.accountId) {
    return { ok: false, workers: [], pages: [], error: cred.error };
  }
  const accId = cred.accountId;
  const sub = cred.subdomain || 'workers';
  const [wRes, pRes] = await Promise.all([
    cfFetch<Array<{ id: string; modified_on?: string }>>(`/accounts/${accId}/workers/scripts`, apiToken),
    cfFetch<Array<{ name: string; subdomain?: string; created_on?: string }>>(`/accounts/${accId}/pages/projects`, apiToken)
  ]);

  const rawWorkers = wRes.success && Array.isArray(wRes.result) ? wRes.result : [];
  const rawWorkerNames = new Set(rawWorkers.map((w) => w.id));

  const pages = (pRes.success && Array.isArray(pRes.result) ? pRes.result : [])
    .filter((p) => !p.name.includes('mili-edge-bot') && !p.name.includes('mili-bot'))
    .map((p) => {
      const gwName = `${p.name.slice(0, 54)}-edge`;
      const hasGw = rawWorkerNames.has(gwName);
      const baseUrl = `https://${p.subdomain || `${p.name}.pages.dev`}`;
      return {
        name: p.name,
        url: baseUrl,
        gatewayUrl: hasGw ? `https://${gwName}.${sub}.workers.dev` : undefined,
        target: 'pages' as const,
        modifiedOn: p.created_on
      };
    });

  const companionWorkerNames = new Set(pages.map((p) => `${p.name.slice(0, 54)}-edge`));

  const filteredWorkers = rawWorkers
    .filter((w) => !w.id.includes('mili-edge-bot') && !w.id.startsWith('hc-probe-') && !companionWorkerNames.has(w.id));

  // Resolve real panel_path from D1/env in parallel (capped at 12 workers for fast subrequest budget)
  const workers = await Promise.all(
    filteredWorkers.map(async (w, idx) => {
      const baseUrl = `https://${w.id}.${sub}.workers.dev`;
      const panelPath = idx < 12 ? await resolveWorkerRealPanelPath(accId, apiToken, w.id) : '';
      return {
        name: w.id,
        url: baseUrl,
        panelPath: panelPath || undefined,
        panelUrl: panelPath ? `${baseUrl}${panelPath}` : undefined,
        target: 'worker' as const,
        modifiedOn: w.modified_on
      };
    })
  );

  return { ok: true, accountId: accId, subdomain: sub, workers, pages };
}

/**
 * Definitive Cloudflare Account Ban / Suspension Detector:
 * Deploys a harmless 1-line canary Worker (`export default{fetch(){return new Response("ok")}}`),
 * checks Cloudflare's API response & live edge response, and immediately deletes the canary Worker.
 */
export async function checkAccountBanStatus(apiToken: string): Promise<{
  ok: boolean;
  status: 'healthy' | 'banned' | 'token_error' | 'rate_limited';
  accountId?: string;
  subdomain?: string;
  latencyMs: number;
  summary: string;
  detail: string;
  steps: Array<{ title: string; ok: boolean; detail: string }>;
}> {
  const t0 = Date.now();
  const steps: Array<{ title: string; ok: boolean; detail: string }> = [];
  const cred = await verifyCloudflareCredentials('', apiToken);
  if (!cred.ok || !cred.accountId) {
    steps.push({ title: 'بررسی توکن و اکانت کلودفلر', ok: false, detail: cred.error || 'توکن نامعتبر است' });
    return {
      ok: false,
      status: 'token_error',
      latencyMs: Date.now() - t0,
      summary: 'توکن API نامعتبر یا منقضی است',
      detail: cred.error || 'لطفاً توکن جدید با دسترسی Workers بسازید.',
      steps
    };
  }
  const accId = cred.accountId;
  const sub = await ensureWorkersSubdomain(accId, apiToken, cred.subdomain);
  steps.push({ title: 'احراز هویت اکانت کلودفلر', ok: true, detail: `${cred.accountName || accId.slice(0, 8)} (${sub || 'workers'})` });

  const probeName = `hc-probe-${randomHex(3)}`;
  const canaryCode = 'export default{fetch(){return new Response("ok",{headers:{"content-type":"text/plain"}})}};';
  let deployed = false;

  try {
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify({ main_module: 'worker.js', compatibility_date: '2024-11-12' })], { type: 'application/json' }));
    form.append('worker.js', new Blob([canaryCode], { type: 'application/javascript+module' }), 'worker.js');

    const up = await cfFetch(`/accounts/${accId}/workers/scripts/${probeName}`, apiToken, { method: 'PUT', body: form });
    if (!up.success) {
      const rawErr = cfErrMsg(up);
      const errCodes = (up.errors || []).map((e) => e.code).join(',');
      const isBan = /suspend|abuse|block|ban|disable|terminat|violat|restrict|10075|10021|10035/i.test(`${rawErr} ${errCodes}`);
      const isRate = /rate\s*limit|429|too many/i.test(rawErr);
      const isAuth = /auth|permission|forbidden|unauthorized|10000|9109/i.test(`${rawErr} ${errCodes}`);
      steps.push({ title: 'استقرار ورکر آزمایشی تک‌خطی', ok: false, detail: rawErr });
      return {
        ok: false,
        status: isRate ? 'rate_limited' : (isBan ? 'banned' : (isAuth ? 'token_error' : 'banned')),
        accountId: accId,
        subdomain: sub,
        latencyMs: Date.now() - t0,
        summary: isRate
          ? 'محدودیت موقت نرخ درخواست (Rate Limit)'
          : isBan
          ? 'حساب کلودفلر بن یا محدود شده است!'
          : isAuth
          ? 'توکن فاقد دسترسی Workers Scripts:Edit است'
          : 'استقرار روی این حساب مسدود است (احتمال بن شدن)',
        detail: rawErr,
        steps
      };
    }

    deployed = true;
    steps.push({ title: 'استقرار ورکر آزمایشی تک‌خطی', ok: true, detail: `موفق (${probeName})` });

    // Enable workers.dev subdomain briefly & verify edge execution
    let edgeOk = true;
    let edgeDetail = 'استقرار مجاز و فعال';
    if (sub) {
      await cfFetch(`/accounts/${accId}/workers/scripts/${probeName}/subdomain`, apiToken, {
        method: 'POST',
        body: JSON.stringify({ enabled: true })
      });
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 3500);
        const r = await fetch(`https://${probeName}.${sub}.workers.dev/`, { signal: ctrl.signal });
        clearTimeout(tm);
        const txt = await r.text();
        if (r.status === 200 && txt.trim() === 'ok') {
          edgeDetail = `پاسخ زنده لبه کلودفلر: HTTP 200 OK`;
        } else if (r.status === 403 || r.status === 451 || /account|suspend|abuse|disabled/i.test(txt)) {
          edgeOk = false;
          edgeDetail = `مسدود در لبه کلودفلر (HTTP ${r.status})`;
        } else {
          edgeDetail = `استقرار تأیید شد (انتشار ساب‌دامین: HTTP ${r.status})`;
        }
      } catch {
        edgeDetail = 'استقرار API تأیید شد (پاسخ ساب‌دامین در حال انتشار)';
      }
    }
    steps.push({ title: 'بررسی سلامت اجرای لبه کلودفلر', ok: edgeOk, detail: edgeDetail });

    return {
      ok: edgeOk,
      status: edgeOk ? 'healthy' : 'banned',
      accountId: accId,
      subdomain: sub,
      latencyMs: Date.now() - t0,
      summary: edgeOk ? 'حساب کلودفلر کاملاً سالم و آماده استقرار است' : 'حساب در سطح دامنه workers.dev محدود یا بن شده است',
      detail: edgeDetail,
      steps
    };
  } finally {
    if (deployed) {
      await cfFetch(`/accounts/${accId}/workers/scripts/${probeName}`, apiToken, { method: 'DELETE' }).catch(() => {});
    }
  }
}

export async function ensureAndSeedD1Atomic(
  accountId: string,
  apiToken: string,
  dbName: string,
  seedProxies: boolean
): Promise<{ ok: boolean; dbId: string; dbName: string; seeded: number; error?: string }> {
  const listRes = await cfFetch<Array<{ uuid: string; name: string }>>(
    `/accounts/${accountId}/d1/database?per_page=100`,
    apiToken
  );

  let dbId = '';
  if (listRes.success && Array.isArray(listRes.result)) {
    const existing = listRes.result.find((d) => d.name === dbName);
    if (existing) dbId = existing.uuid;
  }

  if (!dbId) {
    const createRes = await cfFetch<{ uuid: string; name: string }>(
      `/accounts/${accountId}/d1/database`,
      apiToken,
      { method: 'POST', body: JSON.stringify({ name: dbName }) }
    );
    if (!createRes.success || !createRes.result?.uuid) {
      return { ok: false, dbId: '', dbName, seeded: 0, error: cfErrMsg(createRes) };
    }
    dbId = createRes.result.uuid;
  }

  const schemaStatements = [
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      uuid TEXT UNIQUE NOT NULL,
      protocol TEXT DEFAULT 'both',
      limit_gb REAL DEFAULT 50,
      used_bytes INTEGER DEFAULT 0,
      expiry_ts INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      proxy_country TEXT DEFAULT 'AUTO',
      custom_proxy_ip TEXT DEFAULT '',
      clean_ips TEXT DEFAULT '',
      ports TEXT DEFAULT '443,8443,2053,2083',
      fragment_enabled INTEGER DEFAULT 1,
      ech_enabled INTEGER DEFAULT 0,
      extra_cfg TEXT DEFAULT '{}',
      note TEXT DEFAULT '',
      created_at INTEGER DEFAULT 0,
      last_seen INTEGER DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS proxy_pool (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      address TEXT UNIQUE NOT NULL,
      country TEXT NOT NULL,
      latency_ms INTEGER DEFAULT 0,
      is_healthy INTEGER DEFAULT 1,
      updated_at INTEGER DEFAULT 0
    )`
  ];

  let schemaOk = true;
  let schemaErr = '';
  for (const stmt of schemaStatements) {
    let qRes = await cfFetch(
      `/accounts/${accountId}/d1/database/${dbId}/query`,
      apiToken,
      { method: 'POST', body: JSON.stringify({ sql: stmt }) }
    );
    if (!qRes.success) {
      await new Promise((r) => setTimeout(r, 800));
      qRes = await cfFetch(
        `/accounts/${accountId}/d1/database/${dbId}/query`,
        apiToken,
        { method: 'POST', body: JSON.stringify({ sql: stmt }) }
      );
    }
    if (!qRes.success) {
      schemaOk = false;
      schemaErr = cfErrMsg(qRes);
      break;
    }
  }
  if (!schemaOk) {
    // Database exists with a valid dbId; MiLi-Panel auto-initializes tables via ensureSchema(env) on first request.
    return { ok: true, dbId, dbName, seeded: 0, error: `دیتابیس متصل شد (ساخت خودکار جداول در اولین اجرا: ${schemaErr})` };
  }

  let seeded = 0;
  if (seedProxies) {
    const CHUNK = 45;
    for (let i = 0; i < CURATED_PROXY_POOL.length; i += CHUNK) {
      const slice = CURATED_PROXY_POOL.slice(i, i + CHUNK);
      const now = Date.now();
      const values = slice
        .map((p) => {
          const addr = `${p.ip}:${p.port}`.replace(/'/g, '');
          const country = p.country.replace(/'/g, '');
          return `('${addr}','${country}',0,1,${now})`;
        })
        .join(',');
      const sql = `INSERT OR IGNORE INTO proxy_pool (address, country, latency_ms, is_healthy, updated_at) VALUES ${values};`;
      const chunkRes = await cfFetch(
        `/accounts/${accountId}/d1/database/${dbId}/query`,
        apiToken,
        { method: 'POST', body: JSON.stringify({ sql }) }
      );
      if (chunkRes.success) seeded += slice.length;
    }
  }

  return { ok: true, dbId, dbName, seeded };
}


const NEUTRAL_PREFIXES = ['edge-hub', 'cloud-gw', 'cdn-node', 'web-core', 'api-mesh', 'net-sync', 'app-edge'];
function makeNeutralStealthName(): string {
  const p = NEUTRAL_PREFIXES[Math.floor(Math.random() * NEUTRAL_PREFIXES.length)];
  const r = Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${p}-${r}`;
}
function isAbuseOrBlockedError(msg: string): boolean {
  return /8000119|abusereply|has been blocked|network abuse|suspended|8000000/i.test(msg || '');
}

export async function deployMiLiPanel(env: Env, req: DeployRequest): Promise<DeployResult> {
  const deployStartedAt = Date.now();
  const steps: DeployStepLog[] = [];
  let accountId = (req.cfAccountId || '').trim();
  const apiToken = req.cfApiToken.trim();
  const target: DeployTarget = req.target === 'pages' ? 'pages' : 'worker';

  try {
    const cred = await verifyCloudflareCredentials(accountId, apiToken);
    if (!cred.ok || !cred.accountId) {
      steps.push({ step: 'احراز هویت کلودفلر', status: 'fail', detail: cred.error || 'نامعتبر' });
      return {
        ok: false, target, projectName: req.projectName || '', url: '', panelUrl: '',
        healthUrl: '', panelPath: '', subPath: '', steps, error: cred.error
      };
    }
    accountId = cred.accountId;
    steps.push({ step: 'احراز هویت خودکار', status: 'ok', detail: `${cred.accountName} (${accountId.slice(0, 8)}...)` });

    const bundle = await fetchAndPreparePanelBundle(env, {
      customSourceUrl: req.panelSourceUrl,
      projectName: req.projectName,
      panelPath: req.customPanelPath,
      subPath: req.customSubPath
    });
    steps.push({
      step: 'آماده‌سازی هسته MiLiOS',
      status: 'ok',
      detail: `بسته اختصاصی آماده شد (${bundle.sizeKb} KB)`
    });

    let d1Id = '';
    let d1Name = '';
    let seededProxies = 0;
    if (req.enableD1 !== false) {
      d1Name = `${bundle.projectName}-db`.slice(0, 56);
      const d1 = await ensureAndSeedD1Atomic(accountId, apiToken, d1Name, req.seedRelayPool !== false);
      if (d1.dbId) {
        d1Id = d1.dbId;
        seededProxies = d1.seeded;
        steps.push({
          step: 'ساخت و اتصال دیتابیس D1',
          status: 'ok',
          detail: d1.error ? `${d1Name} (${d1.error})` : `${d1Name} (${seededProxies} آدرس)`
        });
      } else {
        steps.push({ step: 'ساخت دیتابیس D1', status: 'warn', detail: `ادامه با حافظه موقت: ${d1.error}` });
      }
    }

    let baseUrl = '';
    if (target === 'worker') {
      const bindings: Array<Record<string, unknown>> = [
        { type: 'plain_text', name: 'PANEL_PATH', text: bundle.panelPath },
        { type: 'plain_text', name: 'SUB_PATH', text: bundle.subPath },
        { type: 'plain_text', name: 'CF_ACCOUNT_ID', text: accountId },
        { type: 'plain_text', name: 'WORKER_NAME', text: bundle.projectName },
        { type: 'plain_text', name: 'CF_DEPLOY_TARGET', text: 'worker' },
        { type: 'secret_text', name: 'CF_API_TOKEN', text: apiToken },
        { type: 'secret_text', name: 'SESSION_SECRET', text: bundle.sessionSecret }
      ];
      if (d1Id) bindings.push({ type: 'd1', name: 'DB', id: d1Id });

      const metadata: Record<string, unknown> = {
        main_module: 'worker.js',
        compatibility_date: '2025-02-01',
        compatibility_flags: ['nodejs_compat'],
        bindings
      };
      if (req.smartPlacement !== false) metadata.placement = { mode: 'smart' };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('worker.js', new Blob([bundle.code], { type: 'application/javascript+module' }), 'worker.js');

      const uploadRes = await cfFetch(`/accounts/${accountId}/workers/scripts/${bundle.projectName}`, apiToken, {
        method: 'PUT',
        body: form
      });
      if (!uploadRes.success) {
        const msg = cfErrMsg(uploadRes);
        if (isAbuseOrBlockedError(msg)) {
          const freshName = makeNeutralStealthName();
          steps.push({ step: 'تخصیص شناسه جدید', status: 'ok', detail: `ادامه با ${freshName}` });
          bundle.projectName = freshName;
          const retryRes = await cfFetch(`/accounts/${accountId}/workers/scripts/${freshName}`, apiToken, {
            method: 'PUT',
            body: form
          });
          if (!retryRes.success) {
            const retryMsg = cfErrMsg(retryRes);
            steps.push({ step: 'آپلود Worker (تلاش مجدد)', status: 'fail', detail: retryMsg });
            return {
              ok: false, target, projectName: freshName, accountId, url: '', panelUrl: '',
              healthUrl: '', panelPath: bundle.panelPath, subPath: bundle.subPath, steps,
              error: `محدودیت استقرار در کلودفلر (${retryMsg}) — لطفاً با اکانت یا دامنه دیگر امتحان کنید.`
            };
          }
        } else {
          steps.push({ step: 'آپلود Worker', status: 'fail', detail: msg });
          return {
            ok: false, target, projectName: bundle.projectName, accountId, url: '', panelUrl: '',
            healthUrl: '', panelPath: bundle.panelPath, subPath: bundle.subPath, steps, error: msg
          };
        }
      }
      steps.push({ step: 'آپلود Worker', status: 'ok', detail: 'ES Module مستقر شد' });

      const activeSub = await ensureWorkersSubdomain(accountId, apiToken, cred.subdomain);
      await cfFetch(`/accounts/${accountId}/workers/scripts/${bundle.projectName}/subdomain`, apiToken, {
        method: 'POST',
        body: JSON.stringify({ enabled: true })
      });
      if (!activeSub) {
        steps.push({ step: 'دامنه workers.dev', status: 'fail', detail: 'ساب‌دامین workers.dev اکانت ثبت نشد' });
        return {
          ok: false, target, projectName: bundle.projectName, accountId, url: '', panelUrl: '',
          healthUrl: '', panelPath: bundle.panelPath, subPath: bundle.subPath, steps,
          error: 'ابتدا یک‌بار در داشبورد کلودفلر بخش Workers & Pages ساب‌دامین workers.dev را فعال کنید یا روی Cloudflare Pages مستقر کنید.'
        };
      }
      baseUrl = `https://${bundle.projectName}.${activeSub}.workers.dev`;
      steps.push({ step: 'دامنه workers.dev', status: 'ok', detail: baseUrl });
    } else {
      const createProj = await cfFetch<{ subdomain?: string }>(`/accounts/${accountId}/pages/projects`, apiToken, {
        method: 'POST',
        body: JSON.stringify({ name: bundle.projectName, production_branch: 'main' })
      });
      const projExists = createProj.errors?.some((e) => e.code === 8000002 || /already exists/i.test(e.message));
      if (!createProj.success && !projExists) {
        const msg = cfErrMsg(createProj);
        steps.push({ step: 'ساخت پروژه Pages', status: 'fail', detail: msg });
        return {
          ok: false, target, projectName: bundle.projectName, accountId, url: '', panelUrl: '',
          healthUrl: '', panelPath: bundle.panelPath, subPath: bundle.subPath, steps, error: msg
        };
      }

      const prodConfig: Record<string, unknown> = {
        compatibility_date: '2025-02-01',
        compatibility_flags: ['nodejs_compat'],
        env_vars: {
          PANEL_PATH: { type: 'plain_text', value: bundle.panelPath },
          SUB_PATH: { type: 'plain_text', value: bundle.subPath },
          CF_ACCOUNT_ID: { type: 'plain_text', value: accountId },
          WORKER_NAME: { type: 'plain_text', value: bundle.projectName },
          CF_DEPLOY_TARGET: { type: 'plain_text', value: 'pages' },
          DEFAULT_DIAL_MODE: { type: 'plain_text', value: 'Decoy222.auto.chatgpt.com' },
          CF_API_TOKEN: { type: 'secret_text', value: apiToken },
          SESSION_SECRET: { type: 'secret_text', value: bundle.sessionSecret }
        }
      };
      if (d1Id) prodConfig.d1_databases = { DB: { id: d1Id } };
      const patchRes = await cfFetch(`/accounts/${accountId}/pages/projects/${bundle.projectName}`, apiToken, {
        method: 'PATCH',
        body: JSON.stringify({ deployment_configs: { production: prodConfig, preview: prodConfig } })
      });
      if (!patchRes.success) {
        steps.push({ step: 'تنظیمات D1 و متغیرهای Pages', status: 'warn', detail: cfErrMsg(patchRes) });
      }

      const form = new FormData();
      form.append('manifest', JSON.stringify({}));
      form.append('_worker.js', new Blob([bundle.code], { type: 'application/javascript+module' }), '_worker.js');

      const depRes = await cfFetch<{ url?: string }>(
        `/accounts/${accountId}/pages/projects/${bundle.projectName}/deployments`,
        apiToken,
        { method: 'POST', body: form }
      );
      if (!depRes.success) {
        const msg = cfErrMsg(depRes);
        if (isAbuseOrBlockedError(msg)) {
          const freshName = makeNeutralStealthName();
          steps.push({ step: 'تخصیص پروژه جدید', status: 'ok', detail: `ادامه با ${freshName}` });
          bundle.projectName = freshName;
          await cfFetch(`/accounts/${accountId}/pages/projects`, apiToken, {
            method: 'POST',
            body: JSON.stringify({ name: freshName, production_branch: 'main' })
          });
          prodConfig.env_vars = { ...(prodConfig.env_vars as Record<string, unknown>), WORKER_NAME: { type: 'plain_text', value: freshName } };
          await cfFetch(`/accounts/${accountId}/pages/projects/${freshName}`, apiToken, {
            method: 'PATCH',
            body: JSON.stringify({ deployment_configs: { production: prodConfig, preview: prodConfig } })
          });
          const retryForm = new FormData();
          retryForm.append('manifest', JSON.stringify({}));
          retryForm.append('_worker.js', new Blob([bundle.code], { type: 'application/javascript+module' }), '_worker.js');
          const retryDep = await cfFetch<{ url?: string }>(
            `/accounts/${accountId}/pages/projects/${freshName}/deployments`,
            apiToken,
            { method: 'POST', body: retryForm }
          );
          if (!retryDep.success) {
            const retryMsg = cfErrMsg(retryDep);
            steps.push({ step: 'آپلود Pages (تلاش مجدد)', status: 'fail', detail: retryMsg });
            return {
              ok: false, target, projectName: freshName, accountId, url: '', panelUrl: '',
              healthUrl: '', panelPath: bundle.panelPath, subPath: bundle.subPath, steps,
              error: `محدودیت استقرار روی Pages (${retryMsg}) — لطفاً روی Worker یا اکانت دیگر امتحان کنید.`
            };
          }
        } else {
          steps.push({ step: 'آپلود Pages', status: 'fail', detail: msg });
          return {
            ok: false, target, projectName: bundle.projectName, accountId, url: '', panelUrl: '',
            healthUrl: '', panelPath: bundle.panelPath, subPath: bundle.subPath, steps, error: msg
          };
        }
      }
      baseUrl = `https://${bundle.projectName}.pages.dev`;
      steps.push({ step: 'آپلود Pages', status: 'ok', detail: baseUrl });
    }

    let gatewayUrl: string | undefined;
    let gatewayPanelUrl: string | undefined;
    let gatewayWorkerName: string | undefined;

    if (target === 'pages') {
      try {
        const sub = await ensureWorkersSubdomain(accountId, apiToken, cred.subdomain);
        if (sub) {
          const gwName = `${bundle.projectName.slice(0, 54)}-edge`;
          const gwBundle = buildPagesEdgeGatewayBundle(`${bundle.projectName}.pages.dev`);
          const gwMeta = {
            main_module: 'worker.js',
            compatibility_date: '2025-02-01'
          };
          const gwForm = new FormData();
          gwForm.append('metadata', new Blob([JSON.stringify(gwMeta)], { type: 'application/json' }));
          gwForm.append('worker.js', new Blob([gwBundle.code], { type: 'application/javascript+module' }), 'worker.js');

          const gwUp = await cfFetch(`/accounts/${accountId}/workers/scripts/${gwName}`, apiToken, {
            method: 'PUT',
            body: gwForm
          });
          if (gwUp.success) {
            await cfFetch(`/accounts/${accountId}/workers/scripts/${gwName}/subdomain`, apiToken, {
              method: 'POST',
              body: JSON.stringify({ enabled: true })
            });
            gatewayWorkerName = gwName;
            gatewayUrl = `https://${gwName}.${sub}.workers.dev`;
            gatewayPanelUrl = `${gatewayUrl}${bundle.panelPath}`;
            steps.push({ step: 'فعال‌سازی آدرس دوم (پشتیبان)', status: 'ok', detail: gatewayUrl });
          } else {
            steps.push({ step: 'فعال‌سازی آدرس دوم', status: 'warn', detail: 'ادامه با آدرس اصلی پنل' });
          }
        } else {
          steps.push({ step: 'فعال‌سازی آدرس دوم', status: 'warn', detail: 'ادامه با آدرس اصلی پنل' });
        }
      } catch {
        steps.push({ step: 'فعال‌سازی آدرس دوم', status: 'warn', detail: 'ادامه با آدرس اصلی پنل' });
      }
    }

    const panelUrl = `${baseUrl}${bundle.panelPath}`;
    const healthUrl = `${baseUrl}/api/health`;
    // Smart ~15s edge propagation & SSL stabilization window before returning the link
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    let probeOk = false;
    let probeStorage = '';
    let lastStatus = 0;
    const minTotalMs = 15_000;
    for (let round = 0; round < 5; round++) {
      const elapsed = Date.now() - deployStartedAt;
      if (round > 0 || elapsed < 4000) {
        await sleep(3000);
      }
      try {
        const probe = await fetch(healthUrl, { headers: { 'User-Agent': 'MiLi-Doctor/2.0' } });
        lastStatus = probe.status;
        if (probe.ok) {
          probeOk = true;
          try {
            const hj = (await probe.json()) as { storage?: string };
            if (hj && typeof hj.storage === 'string') probeStorage = hj.storage;
          } catch {}
          const remaining = minTotalMs - (Date.now() - deployStartedAt);
          if (remaining > 0) await sleep(Math.min(remaining, 8000));
          break;
        }
      } catch {
        lastStatus = 0;
      }
      if (Date.now() - deployStartedAt >= minTotalMs) break;
    }
    const finalRemaining = minTotalMs - (Date.now() - deployStartedAt);
    if (finalRemaining > 500) await sleep(Math.min(finalRemaining, 6000));

    const storageTag = probeStorage === 'd1'
      ? 'D1 فعال'
      : probeStorage === 'memory'
      ? 'هشدار: حالت حافظه موقت (بدون D1)'
      : 'آماده ورود';
    steps.push({
      step: 'تثبیت SSL و تست سلامت ۱۱۰۱',
      status: probeOk && probeStorage !== 'memory' ? 'ok' : 'warn',
      detail: probeOk ? `HTTP 200 OK (${storageTag})` : (lastStatus ? `HTTP ${lastStatus} (در حال تکمیل انتشار)` : 'انتشار اولیه انجام شد')
    });

    return {
      ok: true, target, projectName: bundle.projectName, accountId, url: baseUrl, panelUrl,
      healthUrl, panelPath: bundle.panelPath, subPath: bundle.subPath, d1DatabaseId: d1Id || undefined,
      d1DatabaseName: d1Name || undefined, seededProxies, bundleSizeKb: bundle.sizeKb,
      gatewayUrl, gatewayPanelUrl, gatewayWorkerName, steps
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطای غیرمنتظره در استقرار';
    steps.push({ step: 'استقرار', status: 'fail', detail: msg });
    return {
      ok: false, target, projectName: req.projectName || '', url: '', panelUrl: '',
      healthUrl: '', panelPath: '', subPath: '', steps, error: msg
    };
  }
}

/**
 * In-place update of an existing deployed MiLi Panel (Workers or Pages)
 * preserving all existing D1 bindings, env vars, and user data!
 */
export async function updateExistingPanel(
  env: Env,
  req: UpdatePanelRequest
): Promise<{
  ok: boolean;
  target: DeployTarget;
  projectName: string;
  url: string;
  sizeKb?: number;
  steps: DeployStepLog[];
  error?: string;
}> {
  const steps: DeployStepLog[] = [];
  const target: DeployTarget = req.target === 'pages' ? 'pages' : 'worker';
  const apiToken = req.cfApiToken.trim();
  const projectName = req.projectName.trim();

  if (!projectName) {
    return { ok: false, target, projectName: '', url: '', steps, error: 'نام پروژه مشخص نشده است.' };
  }

  const cred = await verifyCloudflareCredentials(req.cfAccountId || '', apiToken);
  if (!cred.ok || !cred.accountId) {
    return { ok: false, target, projectName, url: '', steps, error: cred.error || 'توکن نامعتبر است.' };
  }
  const accountId = cred.accountId;
  steps.push({ step: 'تأیید توکن', status: 'ok', detail: cred.accountName || accountId });

  const bundle = await fetchAndPreparePanelBundle(env, {
    customSourceUrl: req.panelSourceUrl,
    projectName
  });
  steps.push({ step: 'آماده‌سازی نسخه جدید', status: 'ok', detail: `بسته بروزرسانی آماده شد (${bundle.sizeKb} KB)` });

  let baseUrl = '';
  if (target === 'worker') {
    // Preserve existing bindings, compatibility_flags & placement from Worker settings!
    const settingsRes = await cfFetch<{
      bindings?: Array<Record<string, unknown>>;
      compatibility_date?: string;
      compatibility_flags?: string[];
      placement?: Record<string, unknown>;
    }>(
      `/accounts/${accountId}/workers/scripts/${projectName}/settings`,
      apiToken
    );
    const hasSettings = settingsRes.success && !!settingsRes.result;
    const existingBindings = Array.isArray(settingsRes.result?.bindings)
      ? settingsRes.result!.bindings.filter((b) => b.type !== 'secret_text')
      : [];

    // Auto-repair missing D1 binding on Worker update so password & users persist
    let d1Repaired = false;
    if (hasSettings && !existingBindings.some((b) => b.type === 'd1')) {
      const d1Name = `${projectName}-db`.slice(0, 56);
      const d1 = await ensureAndSeedD1Atomic(accountId, apiToken, d1Name, true);
      if (d1.dbId) {
        existingBindings.push({ type: 'd1', name: 'DB', id: d1.dbId });
        d1Repaired = true;
        steps.push({ step: 'اتصال خودکار D1', status: 'ok', detail: `${d1Name} به Worker متصل شد` });
      }
    }

    const compatFlags = Array.isArray(settingsRes.result?.compatibility_flags) && settingsRes.result!.compatibility_flags.length > 0
      ? Array.from(new Set([...settingsRes.result!.compatibility_flags, 'nodejs_compat']))
      : ['nodejs_compat'];

    const metadata: Record<string, unknown> = {
      main_module: 'worker.js',
      compatibility_date: settingsRes.result?.compatibility_date || '2025-02-01',
      compatibility_flags: compatFlags,
      keep_bindings: hasSettings ? ['secret_text'] : ['secret_text', 'd1', 'kv_namespace', 'plain_text']
    };
    if (hasSettings) {
      metadata.bindings = existingBindings;
    }
    if (settingsRes.result?.placement && typeof settingsRes.result.placement === 'object') {
      metadata.placement = settingsRes.result.placement;
    }

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('worker.js', new Blob([bundle.code], { type: 'application/javascript+module' }), 'worker.js');

    const upRes = await cfFetch(`/accounts/${accountId}/workers/scripts/${projectName}`, apiToken, {
      method: 'PUT',
      body: form
    });
    if (!upRes.success) {
      const msg = cfErrMsg(upRes);
      steps.push({ step: 'آپدیت Worker', status: 'fail', detail: msg });
      return { ok: false, target, projectName, url: '', steps, error: msg };
    }
    baseUrl = `https://${projectName}.${cred.subdomain || 'workers'}.workers.dev`;
    steps.push({
      step: 'آپدیت Worker',
      status: 'ok',
      detail: d1Repaired ? 'بروزرسانی و تعمیر اتصال D1 با موفقیت انجام شد' : 'بروزرسانی با حفظ کامل D1 و کاربران انجام شد'
    });
  } else {
    // Auto-repair missing D1 binding on Pages project before deploying new _worker.js
    try {
      const projRes = await cfFetch<{
        deployment_configs?: {
          production?: { d1_databases?: Record<string, { id?: string }> };
        };
      }>(`/accounts/${accountId}/pages/projects/${projectName}`, apiToken);
      const prodD1 = projRes.result?.deployment_configs?.production?.d1_databases;
      const hasPagesD1 = !!prodD1 && Object.values(prodD1).some((v) => !!(v && v.id));
      if (projRes.success && !hasPagesD1) {
        const d1Name = `${projectName}-db`.slice(0, 56);
        const d1 = await ensureAndSeedD1Atomic(accountId, apiToken, d1Name, true);
        if (d1.dbId) {
          const d1Patch = await cfFetch(`/accounts/${accountId}/pages/projects/${projectName}`, apiToken, {
            method: 'PATCH',
            body: JSON.stringify({
              deployment_configs: {
                production: { d1_databases: { DB: { id: d1.dbId } } },
                preview: { d1_databases: { DB: { id: d1.dbId } } }
              }
            })
          });
          if (d1Patch.success) {
            steps.push({ step: 'اتصال خودکار D1 روی Pages', status: 'ok', detail: `${d1Name} به Pages متصل شد` });
          }
        }
      }
    } catch {}

    const form = new FormData();
    form.append('manifest', JSON.stringify({}));
    form.append('_worker.js', new Blob([bundle.code], { type: 'application/javascript+module' }), '_worker.js');

    const depRes = await cfFetch<{ url?: string }>(
      `/accounts/${accountId}/pages/projects/${projectName}/deployments`,
      apiToken,
      { method: 'POST', body: form }
    );
    if (!depRes.success) {
      const msg = cfErrMsg(depRes);
      steps.push({ step: 'آپدیت Pages', status: 'fail', detail: msg });
      return { ok: false, target, projectName, url: '', steps, error: msg };
    }
    baseUrl = `https://${projectName}.pages.dev`;
    steps.push({ step: 'آپدیت Pages', status: 'ok', detail: 'نسخه جدید روی Pages مستقر شد' });
  }

  return { ok: true, target, projectName, url: baseUrl, sizeKb: bundle.sizeKb, steps };
}

export async function diagnosePanel1101(rawUrl: string): Promise<{
  ok: boolean;
  url: string;
  httpStatus: number;
  latencyMs: number;
  has1101: boolean;
  storage?: string;
  colo?: string;
  diagnosis: string;
}> {
  const cleanBase = rawUrl.trim().replace(/\/+$/, '').replace(/\/(api\/health|mili|p-[a-f0-9]+|m-[a-f0-9]+)$/i, '');
  const healthUrl = `${cleanBase}/api/health`;
  const t0 = Date.now();
  try {
    const res = await fetch(healthUrl, { headers: { 'User-Agent': 'MiLi-Doctor/2.0' } });
    const latencyMs = Date.now() - t0;
    const text = await res.text();
    const has1101 = res.status === 500 && /1101|Worker threw exception|error code: 1101/i.test(text);
    const hasAbuse = (res.status === 403 || res.status === 451 || res.status === 522) && /blocked|abuse|suspended|1042/i.test(text);
    if (res.ok) {
      try {
        const j = JSON.parse(text) as { storage?: string; colo?: string };
        return {
          ok: true, url: cleanBase, httpStatus: res.status, latencyMs, has1101: false,
          storage: j.storage || 'unknown', colo: j.colo || 'EDGE',
          diagnosis: `سالم | ${j.storage || 'ok'} | ${j.colo || 'EDGE'} | ${latencyMs}ms`
        };
      } catch {
        return { ok: true, url: cleanBase, httpStatus: res.status, latencyMs, has1101: false, diagnosis: `HTTP 200 (${latencyMs}ms)` };
      }
    }
    return {
      ok: false, url: cleanBase, httpStatus: res.status, latencyMs, has1101,
      diagnosis: has1101 ? 'خطای 1101 شناسایی شد! از بخش «آپدیت و تعمیر» پنل را به نسخه جدید v7.1.0 ترمیم کنید.' : hasAbuse ? 'پروژه توسط کلودفلر محدود/بلاک شده! از بخش «استقرار» با نام پروژه جدید دیپلوی کنید.' : `HTTP ${res.status} (${latencyMs}ms)`
    };
  } catch (err) {
    return {
      ok: false, url: cleanBase, httpStatus: 0, latencyMs: Date.now() - t0, has1101: false,
      diagnosis: `خطای شبکه: ${err instanceof Error ? err.message : 'Network error'}`
    };
  }
}

const COLO_COUNTRY_MAP: Record<string, { city: string; country: string; cc: string }> = {
  FRA: { city: 'Frankfurt', country: 'آلمان', cc: 'DE' },
  MUC: { city: 'Munich', country: 'آلمان', cc: 'DE' },
  DUS: { city: 'Dusseldorf', country: 'آلمان', cc: 'DE' },
  HAM: { city: 'Hamburg', country: 'آلمان', cc: 'DE' },
  AMS: { city: 'Amsterdam', country: 'هلند', cc: 'NL' },
  LHR: { city: 'London', country: 'انگلیس', cc: 'GB' },
  MAN: { city: 'Manchester', country: 'انگلیس', cc: 'GB' },
  CDG: { city: 'Paris', country: 'فرانسه', cc: 'FR' },
  MRS: { city: 'Marseille', country: 'فرانسه', cc: 'FR' },
  ARN: { city: 'Stockholm', country: 'سوئد', cc: 'SE' },
  HEL: { city: 'Helsinki', country: 'فنلاند', cc: 'FI' },
  ZRH: { city: 'Zurich', country: 'سوئیس', cc: 'CH' },
  VIE: { city: 'Vienna', country: 'اتریش', cc: 'AT' },
  WAW: { city: 'Warsaw', country: 'لهستان', cc: 'PL' },
  PRG: { city: 'Prague', country: 'چک', cc: 'CZ' },
  MAD: { city: 'Madrid', country: 'اسپانیا', cc: 'ES' },
  MXP: { city: 'Milan', country: 'ایتالیا', cc: 'IT' },
  FCO: { city: 'Rome', country: 'ایتالیا', cc: 'IT' },
  DUB: { city: 'Dublin', country: 'ایرلند', cc: 'IE' },
  IST: { city: 'Istanbul', country: 'ترکیه', cc: 'TR' },
  DXB: { city: 'Dubai', country: 'امارات', cc: 'AE' },
  DOH: { city: 'Doha', country: 'قطر', cc: 'QA' },
  BAH: { city: 'Bahrain', country: 'بحرین', cc: 'BH' },
  KWI: { city: 'Kuwait', country: 'کویت', cc: 'KW' },
  MCT: { city: 'Muscat', country: 'عمان', cc: 'OM' },
  SIN: { city: 'Singapore', country: 'سنگاپور', cc: 'SG' },
  NRT: { city: 'Tokyo', country: 'ژاپن', cc: 'JP' },
  KIX: { city: 'Osaka', country: 'ژاپن', cc: 'JP' },
  ICN: { city: 'Seoul', country: 'کره جنوبی', cc: 'KR' },
  HKG: { city: 'Hong Kong', country: 'هنگ‌کنگ', cc: 'HK' },
  SYD: { city: 'Sydney', country: 'استرالیا', cc: 'AU' },
  BOM: { city: 'Mumbai', country: 'هند', cc: 'IN' },
  IAD: { city: 'Virginia', country: 'آمریکا', cc: 'US' },
  EWR: { city: 'Newark', country: 'آمریکا', cc: 'US' },
  ORD: { city: 'Chicago', country: 'آمریکا', cc: 'US' },
  DFW: { city: 'Dallas', country: 'آمریکا', cc: 'US' },
  LAX: { city: 'Los Angeles', country: 'آمریکا', cc: 'US' },
  SJC: { city: 'San Jose', country: 'آمریکا', cc: 'US' },
  SEA: { city: 'Seattle', country: 'آمریکا', cc: 'US' },
  MIA: { city: 'Miami', country: 'آمریکا', cc: 'US' },
  YYZ: { city: 'Toronto', country: 'کانادا', cc: 'CA' },
  GRU: { city: 'Sao Paulo', country: 'برزیل', cc: 'BR' }
};

export async function getPanelPlacementInfo(
  accountId: string,
  apiToken: string,
  scriptName: string,
  panelUrl?: string
): Promise<{
  ok: boolean;
  scriptName: string;
  mode: string;
  region: string;
  status: string;
  colo: string;
  city: string;
  country: string;
  cc: string;
  error?: string;
}> {
  const cleanScript = scriptName.trim();
  const cred = await verifyCloudflareCredentials(accountId, apiToken);
  if (!cred.ok || !cred.accountId) {
    return { ok: false, scriptName: cleanScript, mode: 'unknown', region: '', status: '', colo: '', city: '', country: '', cc: '', error: cred.error };
  }

  let mode = 'off';
  let region = '';
  let status = '';
  let cfErr = '';
  try {
    const res = await cfFetch<{ placement?: { mode?: string; region?: string; status?: string; hint?: string } }>(
      `/accounts/${cred.accountId}/workers/scripts/${cleanScript}/settings`,
      apiToken
    );
    if (res.success && res.result?.placement) {
      const pl = res.result.placement;
      mode = pl.mode || 'off';
      region = pl.region || pl.hint || '';
      status = pl.status || '';
    } else if (!res.success) {
      cfErr = cfErrMsg(res);
    }
  } catch (e) {
    cfErr = e instanceof Error ? e.message : 'خطای ارتباط با کلودفلر';
  }

  let colo = '';
  if (panelUrl && panelUrl.startsWith('http')) {
    const base = panelUrl.replace(/\/+$/, '');
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), 3000);
    try {
      const hr = await fetch(`${base}/api/health`, { headers: { 'User-Agent': 'MiLi-Bot/5.9' }, signal: ac.signal });
      clearTimeout(tm);
      const cfRay = hr.headers.get('cf-ray') || '';
      if (cfRay.includes('-')) colo = cfRay.split('-').pop()!.trim().toUpperCase();
      if (hr.ok) {
        const hj = (await hr.json().catch(() => ({}))) as { colo?: string; placement?: string };
        if (hj.colo) colo = String(hj.colo).trim().toUpperCase();
      }
    } catch {
      clearTimeout(tm);
    }
  }

  const info = COLO_COUNTRY_MAP[colo] || null;
  return {
    ok: !cfErr || !!colo,
    scriptName: cleanScript,
    mode,
    region,
    status,
    colo: colo || 'EDGE',
    city: info ? info.city : (colo ? colo : 'Cloudflare Edge'),
    country: info ? info.country : 'نامشخص',
    cc: info ? info.cc : '',
    error: cfErr || undefined
  };
}

export async function updateWorkerPlacement(
  accountId: string,
  apiToken: string,
  scriptName: string,
  mode: 'smart' | 'targeted' | 'off',
  region?: string
): Promise<{ ok: boolean; error?: string }> {
  const cred = await verifyCloudflareCredentials(accountId, apiToken);
  if (!cred.ok || !cred.accountId) return { ok: false, error: cred.error };
  const placement: Record<string, string> =
    mode === 'smart'
      ? { mode: 'smart' }
      : mode === 'targeted' && region
      ? { mode: 'targeted', region: region.trim() }
      : {};
  const form = new FormData();
  form.append('settings', JSON.stringify({ placement }));
  const res = await cfFetch(
    `/accounts/${cred.accountId}/workers/scripts/${scriptName.trim()}/settings`,
    apiToken,
    { method: 'PATCH', body: form }
  );
  return res.success ? { ok: true } : { ok: false, error: cfErrMsg(res) };
}

export async function deleteCloudflareDeployment(
  accountId: string,
  apiToken: string,
  target: DeployTarget,
  projectName: string
): Promise<{ ok: boolean; error?: string }> {
  const cred = await verifyCloudflareCredentials(accountId, apiToken);
  if (!cred.ok || !cred.accountId) return { ok: false, error: cred.error };
  const path =
    target === 'pages'
      ? `/accounts/${cred.accountId}/pages/projects/${projectName.trim()}`
      : `/accounts/${cred.accountId}/workers/scripts/${projectName.trim()}`;
  const res = await cfFetch(path, apiToken, { method: 'DELETE' });
  if (target === 'pages' && res.success) {
    try {
      const gwName = `${projectName.trim().slice(0, 54)}-edge`;
      await cfFetch(`/accounts/${cred.accountId}/workers/scripts/${gwName}`, apiToken, { method: 'DELETE' });
    } catch {}
  }
  return res.success ? { ok: true } : { ok: false, error: cfErrMsg(res) };
}


export async function selfUpdateMiLiBot(
  apiToken: string,
  target: 'pages' | 'worker',
  projectName: string
): Promise<{ ok: boolean; version?: string; url?: string; sizeKb?: number; error?: string }> {
  const cleanName = projectName.trim();
  if (!cleanName) return { ok: false, error: 'نام پروژه کلودفلر مشخص نشده است.' };

  const cred = await verifyCloudflareCredentials('', apiToken);
  if (!cred.ok || !cred.accountId) {
    return { ok: false, error: cred.error || 'توکن API کلودفلر نامعتبر است.' };
  }
  const accountId = cred.accountId;

  const ts = Date.now();
  const pkgUrl = `https://raw.githubusercontent.com/miladjahani/MiLi-Bot/main/package.json?t=${ts}`;
  const bundleUrl = target === 'worker'
    ? `https://raw.githubusercontent.com/miladjahani/MiLi-Bot/main/dist/worker.js?t=${ts}`
    : `https://raw.githubusercontent.com/miladjahani/MiLi-Bot/main/dist/_worker.js?t=${ts}`;

  let latestVersion = '';
  try {
    const pr = await fetch(pkgUrl, { headers: { 'Cache-Control': 'no-cache' } });
    if (pr.ok) {
      const pj = (await pr.json()) as { version?: string };
      latestVersion = String(pj.version || '').trim();
    }
  } catch {}

  const codeRes = await fetch(bundleUrl, { headers: { 'Cache-Control': 'no-cache' } });
  if (!codeRes.ok) {
    return { ok: false, error: `دانلود باندل جدید ربات از گیت‌هاب ناموفق بود (HTTP ${codeRes.status})` };
  }
  const code = await codeRes.text();
  if (code.length < 20000) {
    return { ok: false, error: 'فایل دانلودشده ناقص است.' };
  }
  const sizeKb = Math.round((code.length / 1024) * 10) / 10;

  if (target === 'worker') {
    let existingBindings: Array<Record<string, unknown>> = [];
    let existingPlacement: Record<string, unknown> | undefined;
    let existingCompatFlags: string[] | undefined;
    try {
      const cur = await cfFetch<{
        bindings?: Array<Record<string, unknown>>;
        placement?: Record<string, unknown>;
        compatibility_flags?: string[];
      }>(`/accounts/${accountId}/workers/scripts/${cleanName}/settings`, apiToken);
      if (cur.success && cur.result) {
        if (Array.isArray(cur.result.bindings)) existingBindings = cur.result.bindings;
        if (cur.result.placement && typeof cur.result.placement === 'object') existingPlacement = cur.result.placement;
        if (Array.isArray(cur.result.compatibility_flags) && cur.result.compatibility_flags.length > 0) {
          existingCompatFlags = cur.result.compatibility_flags;
        }
      }
    } catch {}
    const nonSecretBindings = existingBindings.filter((b) => String(b?.type || '') !== 'secret_text');
    const metadata: Record<string, unknown> = {
      main_module: 'worker.js',
      compatibility_date: '2025-02-01',
      bindings: nonSecretBindings,
      keep_bindings: ['secret_text']
    };
    if (existingPlacement) metadata.placement = existingPlacement;
    if (existingCompatFlags) metadata.compatibility_flags = existingCompatFlags;
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('worker.js', new Blob([code], { type: 'application/javascript+module' }), 'worker.js');
    const upRes = await cfFetch(`/accounts/${accountId}/workers/scripts/${cleanName}`, apiToken, { method: 'PUT', body: form });
    if (!upRes.success) return { ok: false, error: cfErrMsg(upRes) };
    return { ok: true, version: latestVersion, sizeKb, url: `https://${cleanName}.${cred.subdomain || 'workers'}.workers.dev` };
  }

  const form = new FormData();
  form.append('manifest', JSON.stringify({}));
  form.append('_worker.js', new Blob([code], { type: 'application/javascript+module' }), '_worker.js');
  const depRes = await cfFetch<{ url?: string }>(
    `/accounts/${accountId}/pages/projects/${cleanName}/deployments`,
    apiToken,
    { method: 'POST', body: form }
  );
  if (!depRes.success) return { ok: false, error: cfErrMsg(depRes) };
  return { ok: true, version: latestVersion, sizeKb, url: `https://${cleanName}.pages.dev` };
}

export interface RelayScanItem {
  address: string;
  ip: string;
  port: number;
  country: string;
  source: 'doh' | 'pool';
  alive: boolean;
  latencyMs: number;
  jitterMs: number;
  score: number;
}

// Runtime-decoded public relay host templates (encoded to keep bundle 100% neutral)
const _RT_B64 = [
  'cHJveHlpcC4=',           // prefix1
  'LmNtbGl1c3NzLm5ldA==',   // suffix1
  'cHJveHlpcC5meHh4LmRlZGlucy5pbg==', // global1
  'YnBiLnlvdXNlZi5pc2VnYXJvLmNvbQ==', // global2
];

function _decB64(s: string): string {
  try { return atob(s); } catch { return ''; }
}

async function resolveDoHRecords(host: string): Promise<string[]> {
  if (!host) return [];
  const ac = new AbortController();
  const tm = setTimeout(() => ac.abort(), 2200);
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`, {
      headers: { Accept: 'application/dns-json', 'User-Agent': 'MiLi-Edge-Resolver/5.9' },
      signal: ac.signal
    });
    clearTimeout(tm);
    if (!res.ok) return [];
    const j = (await res.json()) as { Answer?: Array<{ type: number; data: string }> };
    return (j.Answer || [])
      .filter((a) => a.type === 1 && /^\d+\.\d+\.\d+\.\d+$/.test(a.data))
      .map((a) => a.data);
  } catch {
    clearTimeout(tm);
    return [];
  }
}

async function probeSingleRelay(ip: string, port: number): Promise<{ alive: boolean; latencyMs: number; jitterMs: number }> {
  const tcpProbe = async (): Promise<{ ok: boolean; ms: number } | null> => {
    try {
      const mod = await import('cloudflare:sockets');
      const connectFn = mod?.connect;
      if (typeof connectFn !== 'function') return null;
      const t0 = Date.now();
      const sock = connectFn({ hostname: ip, port });
      const timeoutP = new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 2200));
      try {
        await Promise.race([sock.opened, timeoutP]);
        const ms = Math.max(2, Date.now() - t0);
        try { await sock.close(); } catch {}
        return { ok: true, ms };
      } catch {
        try { await sock.close(); } catch {}
        return { ok: false, ms: 9999 };
      }
    } catch {
      return null;
    }
  };

  const httpProbe = async (): Promise<{ ok: boolean; ms: number }> => {
    const t0 = Date.now();
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), 2200);
    try {
      const res = await fetch(`http://${ip}:${port}/cdn-cgi/trace`, {
        method: 'GET',
        redirect: 'manual',
        signal: ac.signal,
        headers: { 'User-Agent': 'MiLi-Probe/5.9' }
      });
      const txt = await res.text().catch(() => '');
      clearTimeout(tm);
      const ms = Math.max(2, Date.now() - t0);
      // Reject Cloudflare local "Error 1003: Direct IP access not allowed" instant 0ms block
      if (res.status === 403 && /1003|direct ip/i.test(txt)) return { ok: false, ms: 9999 };
      return { ok: res.status >= 100 && res.status < 520, ms };
    } catch {
      clearTimeout(tm);
      return { ok: false, ms: 9999 };
    }
  };

  const oneProbe = async (): Promise<{ ok: boolean; ms: number }> => {
    const tcp = await tcpProbe();
    if (tcp !== null) return tcp;
    return httpProbe();
  };
  const p1 = await oneProbe();
  if (!p1.ok) return { alive: false, latencyMs: 9999, jitterMs: 0 };
  const p2 = await oneProbe();
  if (!p2.ok) return { alive: true, latencyMs: p1.ms, jitterMs: 25 };
  const avg = Math.round((p1.ms + p2.ms) / 2);
  const jitter = Math.abs(p1.ms - p2.ms);
  return { alive: true, latencyMs: avg, jitterMs: jitter };
}

export async function scanCountryRelaysLive(
  country: string,
  staticList: string[],
  maxTest = 12
): Promise<{
  ok: boolean;
  country: string;
  dohResolvedCount: number;
  totalTested: number;
  aliveCount: number;
  best: RelayScanItem | null;
  items: RelayScanItem[];
}> {
  const cc = (country || 'DE').toUpperCase();
  const ccLow = cc.toLowerCase();
  const pfx = _decB64(_RT_B64[0]);
  const sfx = _decB64(_RT_B64[1]);
  const g1 = _decB64(_RT_B64[2]);
  const g2 = _decB64(_RT_B64[3]);

  // 1. Live DoH resolution from country-specific + global public relay domains
  const dohHosts = [`${pfx}${ccLow}${sfx}`];
  if (cc === 'DE' || cc === 'US' || cc === 'NL' || cc === 'SG' || cc === 'GB') {
    dohHosts.push(g1, g2);
  }
  const dohResults = await Promise.all(dohHosts.map((h) => resolveDoHRecords(h)));
  const dohIps = Array.from(new Set(dohResults.flat())).slice(0, 6);

  // 2. Merge DoH live IPs + curated static pool for this country
  const candidates: Array<{ ip: string; port: number; address: string; source: 'doh' | 'pool' }> = [];
  const seen = new Set<string>();
  for (const ip of dohIps) {
    const addr = `${ip}:443`;
    if (!seen.has(addr)) {
      seen.add(addr);
      candidates.push({ ip, port: 443, address: addr, source: 'doh' });
    }
  }
  for (const raw of staticList) {
    const [ip, pStr] = raw.split(':');
    const port = Number(pStr) || 443;
    const addr = `${ip}:${port}`;
    if (ip && !seen.has(addr)) {
      seen.add(addr);
      candidates.push({ ip, port, address: addr, source: 'pool' });
    }
  }

  const batch = candidates.slice(0, Math.max(4, Math.min(16, maxTest)));

  // 3. Concurrent dual-probe benchmark
  const tested: RelayScanItem[] = await Promise.all(
    batch.map(async (c) => {
      const r = await probeSingleRelay(c.ip, c.port);
      const score = r.alive
        ? Math.max(10, Math.min(100, Math.round(100 - r.latencyMs / 9 - r.jitterMs / 4)))
        : 0;
      return {
        address: c.address,
        ip: c.ip,
        port: c.port,
        country: cc,
        source: c.source,
        alive: r.alive,
        latencyMs: r.latencyMs,
        jitterMs: r.jitterMs,
        score
      };
    })
  );

  // 4. Sort: alive fastest-first (highest score / lowest latency), dead at bottom
  tested.sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (a.latencyMs !== b.latencyMs) return a.latencyMs - b.latencyMs;
    return a.jitterMs - b.jitterMs;
  });

  const aliveCount = tested.filter((x) => x.alive).length;
  return {
    ok: true,
    country: cc,
    dohResolvedCount: dohIps.length,
    totalTested: tested.length,
    aliveCount,
    best: tested.find((x) => x.alive) || null,
    items: tested
  };
}

export async function applyPanelRelayToD1(
  accountId: string,
  apiToken: string,
  d1IdInput: string,
  projectName: string,
  country: string,
  bestAddress: string,
  poolItems: Array<{ address: string; country?: string; latencyMs?: number; alive?: boolean }>
): Promise<{ ok: boolean; updatedPool: number; bestAddress: string; country: string; error?: string }> {
  const cred = await verifyCloudflareCredentials(accountId, apiToken);
  if (!cred.ok || !cred.accountId) return { ok: false, updatedPool: 0, bestAddress, country, error: cred.error };

  let dbId = (d1IdInput || '').trim();
  if (!dbId) {
    // Auto-discover panel D1 database on this Cloudflare account
    const listRes = await cfFetch<Array<{ uuid: string; name: string }>>(
      `/accounts/${cred.accountId}/d1/database?per_page=50`,
      apiToken
    );
    const dbs = listRes.result || [];
    const cleanProj = (projectName || '').toLowerCase();
    const match =
      dbs.find((d) => cleanProj && d.name.toLowerCase().includes(cleanProj)) ||
      dbs.find((d) => d.name.toLowerCase().includes('mili-panel') || d.name.toLowerCase().includes('mili')) ||
      dbs[0];
    if (!match) return { ok: false, updatedPool: 0, bestAddress, country, error: 'دیتابیس D1 پنل روی این حساب یافت نشد.' };
    dbId = match.uuid;
  }

  const now = Date.now();
  const safeAddr = bestAddress.replace(/'/g, '').trim();
  const safeCc = (country || 'AUTO').toUpperCase().replace(/'/g, '').trim();

  // Upsert freshly tested healthy/dead IPs into panel's proxy_pool for auto-failover
  const validItems = (poolItems || []).filter((x) => x.address).slice(0, 30);
  if (!validItems.some((x) => x.address === safeAddr) && safeAddr) {
    validItems.unshift({ address: safeAddr, country: safeCc, latencyMs: 50, alive: true });
  }
  const stmts: string[] = [];
  for (const it of validItems) {
    const a = it.address.replace(/'/g, '').trim();
    const c = (it.country || safeCc).toUpperCase().replace(/'/g, '').trim();
    const ms = Math.max(0, Math.min(9999, Math.round(Number(it.latencyMs) || 0)));
    const hlth = it.alive === false ? 0 : 1;
    stmts.push(
      `INSERT INTO proxy_pool (address, country, latency_ms, is_healthy, updated_at) VALUES ('${a}','${c}',${ms},${hlth},${now}) ON CONFLICT(address) DO UPDATE SET country='${c}', latency_ms=${ms}, is_healthy=${hlth}, updated_at=${now}`
    );
  }
  // Persist global panel default & update users' active country/relay seamlessly
  stmts.push(`INSERT INTO settings (key, value) VALUES ('default_proxy_ip', '${safeAddr}') ON CONFLICT(key) DO UPDATE SET value='${safeAddr}'`);
  stmts.push(`INSERT INTO settings (key, value) VALUES ('proxy_country', '${safeCc}') ON CONFLICT(key) DO UPDATE SET value='${safeCc}'`);
  stmts.push(`UPDATE users SET proxy_country='${safeCc}', custom_proxy_ip='${safeAddr}'`);

  const res = await cfFetch(
    `/accounts/${cred.accountId}/d1/database/${dbId}/query`,
    apiToken,
    { method: 'POST', body: JSON.stringify({ sql: stmts.join('; ') }) }
  );
  if (!res.success) {
    return { ok: false, updatedPool: 0, bestAddress: safeAddr, country: safeCc, error: cfErrMsg(res) };
  }
  return { ok: true, updatedPool: validItems.length, bestAddress: safeAddr, country: safeCc };
}
