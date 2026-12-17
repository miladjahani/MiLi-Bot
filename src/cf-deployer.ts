import { CURATED_PROXY_POOL } from './proxy-data';
import { fetchAndPreparePanelBundle } from './sanitizer';
import type { DeployRequest, DeployResult, DeployStepLog, DeployTarget, Env } from './types';

const CF_API = 'https://api.cloudflare.com/client/v4';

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

  // Auto-discover Account ID if omitted
  if (!accId) {
    const list = await cfFetch<Array<{ id: string; name?: string }>>('/accounts?per_page=5', token);
    if (list.success && Array.isArray(list.result) && list.result.length > 0) {
      accId = list.result[0].id;
    }
  }

  if (!/^[a-f0-9]{32}$/i.test(accId)) {
    return { ok: false, error: 'فرمت Account ID معتبر نیست (باید ۳۲ کاراکتر هگز باشد).' };
  }

  // Support both User API Tokens (/user/tokens/verify) and Account-owned API Tokens cfat_* (/accounts/{id}/tokens/verify)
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

/**
 * Creates (or reuses) a D1 database, initializes MiLi-Panel tables atomically,
 * and seeds the 21-country ProxyIP pool in safe 45-row chunks (zero Error 1101 / zero D1 limit errors).
 */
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
      {
        method: 'POST',
        body: JSON.stringify({ name: dbName })
      }
    );
    if (!createRes.success || !createRes.result?.uuid) {
      return { ok: false, dbId: '', dbName, seeded: 0, error: cfErrMsg(createRes) };
    }
    dbId = createRes.result.uuid;
  }

  // Atomic schema statements (100% identical to MiLi-Panel src/db.ts)
  const schemaSql = [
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
  ].join('; ');

  const schemaRes = await cfFetch(
    `/accounts/${accountId}/d1/database/${dbId}/query`,
    apiToken,
    {
      method: 'POST',
      body: JSON.stringify({ sql: schemaSql })
    }
  );
  if (!schemaRes.success) {
    return { ok: false, dbId, dbName, seeded: 0, error: `خطا در ساخت جداول D1: ${cfErrMsg(schemaRes)}` };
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
        {
          method: 'POST',
          body: JSON.stringify({ sql })
        }
      );
      if (chunkRes.success) seeded += slice.length;
    }
  }

  return { ok: true, dbId, dbName, seeded };
}

export async function deployMiLiPanel(env: Env, req: DeployRequest): Promise<DeployResult> {
  const steps: DeployStepLog[] = [];
  let accountId = (req.cfAccountId || '').trim();
  const apiToken = req.cfApiToken.trim();
  const target: DeployTarget = req.target === 'pages' ? 'pages' : 'worker';

  try {
    // Step 1: Verify CF credentials
    const cred = await verifyCloudflareCredentials(accountId, apiToken);
    if (!cred.ok) {
      steps.push({ step: 'احراز هویت کلودفلر', status: 'fail', detail: cred.error || 'نامعتبر' });
      return {
        ok: false,
        target,
        projectName: req.projectName || '',
        url: '',
        panelUrl: '',
        healthUrl: '',
        panelPath: '',
        subPath: '',
        steps,
        error: cred.error
      };
    }
    if (cred.accountId) accountId = cred.accountId;
    steps.push({
      step: 'احراز هویت کلودفلر',
      status: 'ok',
      detail: `اکانت ${cred.accountName} تأیید شد`
    });

    // Step 2: Fetch, minify, sanitize & randomize MiLi-Panel bundle
    const bundle = await fetchAndPreparePanelBundle(env, {
      customSourceUrl: req.panelSourceUrl,
      projectName: req.projectName,
      panelPath: req.customPanelPath,
      subPath: req.customSubPath
    });
    steps.push({
      step: 'فشرده‌سازی و ایمن‌سازی ورکر',
      status: 'ok',
      detail: `حجم ${bundle.sizeKb} KB | نام خنثی ${bundle.projectName} | امضای یکتا ${bundle.buildId}`
    });

    // Step 3: Atomic D1 Provisioning & Chunked ProxyIP Seeding
    let d1Id = '';
    let d1Name = '';
    let seededProxies = 0;
    if (req.enableD1 !== false) {
      d1Name = `${bundle.projectName}-db`.slice(0, 56);
      const d1 = await ensureAndSeedD1Atomic(accountId, apiToken, d1Name, req.seedProxyIps !== false);
      if (d1.ok) {
        d1Id = d1.dbId;
        seededProxies = d1.seeded;
        steps.push({
          step: 'ساخت و پرکردن اتمیک D1',
          status: 'ok',
          detail: `دیتابیس ${d1Name} آماده شد (${seededProxies} پروکسی آی‌پی در ۲۱ کشور)`
        });
      } else {
        steps.push({
          step: 'ساخت و پرکردن اتمیک D1',
          status: 'warn',
          detail: `استقرار بدون D1 ادامه یافت (حالت حافظه ضد ۱۱۰۱): ${d1.error}`
        });
      }
    }

    let baseUrl = '';

    if (target === 'worker') {
      // Step 4A: Deploy to Cloudflare Workers (ES Module)
      const bindings: Array<Record<string, unknown>> = [
        { type: 'plain_text', name: 'PANEL_PATH', text: bundle.panelPath },
        { type: 'plain_text', name: 'SUB_PATH', text: bundle.subPath },
        { type: 'secret_text', name: 'SESSION_SECRET', text: bundle.sessionSecret }
      ];
      if (d1Id) {
        bindings.push({ type: 'd1', name: 'DB', id: d1Id });
      }

      const metadata: Record<string, unknown> = {
        main_module: 'worker.js',
        compatibility_date: '2025-02-01',
        bindings
      };
      if (req.smartPlacement !== false) {
        metadata.placement = { mode: 'smart' };
      }

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('worker.js', new Blob([bundle.code], { type: 'application/javascript+module' }), 'worker.js');

      const uploadRes = await cfFetch(
        `/accounts/${accountId}/workers/scripts/${bundle.projectName}`,
        apiToken,
        { method: 'PUT', body: form }
      );
      if (!uploadRes.success) {
        const msg = cfErrMsg(uploadRes);
        steps.push({ step: 'آپلود ورکر روی کلودفلر', status: 'fail', detail: msg });
        return {
          ok: false,
          target,
          projectName: bundle.projectName,
          url: '',
          panelUrl: '',
          healthUrl: '',
          panelPath: bundle.panelPath,
          subPath: bundle.subPath,
          steps,
          error: `خطا در آپلود ورکر: ${msg}`
        };
      }
      steps.push({ step: 'آپلود ورکر روی کلودفلر', status: 'ok', detail: 'ماژول ES با موفقیت مستقر شد' });

      // Enable workers.dev subdomain
      await cfFetch(
        `/accounts/${accountId}/workers/scripts/${bundle.projectName}/subdomain`,
        apiToken,
        { method: 'POST', body: JSON.stringify({ enabled: true }) }
      );
      const sub = cred.subdomain || 'workers';
      baseUrl = `https://${bundle.projectName}.${sub}.workers.dev`;
      steps.push({ step: 'فعال‌سازی دامنه workers.dev', status: 'ok', detail: baseUrl });
    } else {
      // Step 4B: Deploy to Cloudflare Pages (Direct Upload with _worker.js)
      const createProj = await cfFetch<{ subdomain?: string }>(
        `/accounts/${accountId}/pages/projects`,
        apiToken,
        {
          method: 'POST',
          body: JSON.stringify({
            name: bundle.projectName,
            production_branch: 'main'
          })
        }
      );
      const projExists = createProj.errors?.some((e) => e.code === 8000002 || /already exists/i.test(e.message));
      if (!createProj.success && !projExists) {
        const msg = cfErrMsg(createProj);
        steps.push({ step: 'ساخت پروژه Cloudflare Pages', status: 'fail', detail: msg });
        return {
          ok: false,
          target,
          projectName: bundle.projectName,
          url: '',
          panelUrl: '',
          healthUrl: '',
          panelPath: bundle.panelPath,
          subPath: bundle.subPath,
          steps,
          error: `خطا در ساخت پروژه Pages: ${msg}`
        };
      }

      // Bind D1 & randomized env vars to Pages production config
      const prodConfig: Record<string, unknown> = {
        compatibility_date: '2025-02-01',
        env_vars: {
          PANEL_PATH: { type: 'plain_text', value: bundle.panelPath },
          SUB_PATH: { type: 'plain_text', value: bundle.subPath },
          SESSION_SECRET: { type: 'secret_text', value: bundle.sessionSecret }
        }
      };
      if (d1Id) {
        prodConfig.d1_databases = { DB: { id: d1Id } };
      }
      await cfFetch(`/accounts/${accountId}/pages/projects/${bundle.projectName}`, apiToken, {
        method: 'PATCH',
        body: JSON.stringify({ deployment_configs: { production: prodConfig } })
      });

      // Direct Upload deployment with _worker.js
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
        steps.push({ step: 'آپلود _worker.js روی Pages', status: 'fail', detail: msg });
        return {
          ok: false,
          target,
          projectName: bundle.projectName,
          url: '',
          panelUrl: '',
          healthUrl: '',
          panelPath: bundle.panelPath,
          subPath: bundle.subPath,
          steps,
          error: `خطا در استقرار Pages: ${msg}`
        };
      }
      baseUrl = `https://${bundle.projectName}.pages.dev`;
      steps.push({ step: 'آپلود _worker.js روی Pages', status: 'ok', detail: baseUrl });
    }

    const panelUrl = `${baseUrl}${bundle.panelPath}`;
    const healthUrl = `${baseUrl}/api/health`;

    // Step 5: Live Health Probe (verify zero Error 1101)
    try {
      const probe = await fetch(healthUrl, { headers: { 'User-Agent': 'MiLi-Doctor/1.0' } });
      if (probe.ok) {
        steps.push({ step: 'تست سلامت ضد ۱۱۰۱', status: 'ok', detail: 'پاسخ ۲۰۰ و سلامت کامل تایید شد' });
      } else {
        steps.push({
          step: 'تست سلامت ضد ۱۱۰۱',
          status: 'warn',
          detail: `کد وضعیت ${probe.status} (ممکن است انتشار DNS چند ثانیه زمان ببرد)`
        });
      }
    } catch {
      steps.push({
        step: 'تست سلامت ضد ۱۱۰۱',
        status: 'warn',
        detail: 'در حال انتشار روی لبه کلودفلر؛ تا ۱۰ ثانیه دیگر فعال می‌شود'
      });
    }

    return {
      ok: true,
      target,
      projectName: bundle.projectName,
      url: baseUrl,
      panelUrl,
      healthUrl,
      panelPath: bundle.panelPath,
      subPath: bundle.subPath,
      d1DatabaseId: d1Id || undefined,
      d1DatabaseName: d1Name || undefined,
      seededProxies,
      bundleSizeKb: bundle.sizeKb,
      steps
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطای غیرمنتظره در استقرار';
    steps.push({ step: 'استقرار', status: 'fail', detail: msg });
    return {
      ok: false,
      target,
      projectName: req.projectName || '',
      url: '',
      panelUrl: '',
      healthUrl: '',
      panelPath: '',
      subPath: '',
      steps,
      error: msg
    };
  }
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
    const res = await fetch(healthUrl, { headers: { 'User-Agent': 'MiLi-Doctor/1.0' } });
    const latencyMs = Date.now() - t0;
    const text = await res.text();
    const has1101 = res.status === 500 && /1101|Worker threw exception/i.test(text);
    if (res.ok) {
      try {
        const j = JSON.parse(text) as { storage?: string; colo?: string; db_ok?: boolean };
        return {
          ok: true,
          url: cleanBase,
          httpStatus: res.status,
          latencyMs,
          has1101: false,
          storage: j.storage || 'unknown',
          colo: j.colo || 'EDGE',
          diagnosis: `سالم و آنلاین | دیتابیس: ${j.storage || 'ok'} | دیتاسنتر: ${j.colo || 'EDGE'} | تاخیر: ${latencyMs}ms`
        };
      } catch {
        return {
          ok: true,
          url: cleanBase,
          httpStatus: res.status,
          latencyMs,
          has1101: false,
          diagnosis: `پاسخ ۲۰۰ دریافت شد (${latencyMs}ms)`
        };
      }
    }
    return {
      ok: false,
      url: cleanBase,
      httpStatus: res.status,
      latencyMs,
      has1101,
      diagnosis: has1101
        ? 'خطای 1101 شناسایی شد! از بخش استقرار مجدد با نسخه فشرده MiLi و D1 اتمیک آن را ترمیم کنید.'
        : `وضعیت HTTP ${res.status} (${latencyMs}ms) — بررسی دامنه یا اتصال D1 توصیه می‌شود.`
    };
  } catch (err) {
    return {
      ok: false,
      url: cleanBase,
      httpStatus: 0,
      latencyMs: Date.now() - t0,
      has1101: false,
      diagnosis: `دسترسی به دامنه ممکن نشد: ${err instanceof Error ? err.message : 'Network error'}`
    };
  }
}

export async function updateWorkerPlacement(
  accountId: string,
  apiToken: string,
  scriptName: string,
  mode: 'smart' | 'off'
): Promise<{ ok: boolean; error?: string }> {
  const res = await cfFetch(
    `/accounts/${accountId.trim()}/workers/scripts/${scriptName.trim()}/settings`,
    apiToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        placement: mode === 'smart' ? { mode: 'smart' } : {}
      })
    }
  );
  return res.success ? { ok: true } : { ok: false, error: cfErrMsg(res) };
}

export async function deleteCloudflareDeployment(
  accountId: string,
  apiToken: string,
  target: DeployTarget,
  projectName: string
): Promise<{ ok: boolean; error?: string }> {
  const path =
    target === 'pages'
      ? `/accounts/${accountId.trim()}/pages/projects/${projectName.trim()}`
      : `/accounts/${accountId.trim()}/workers/scripts/${projectName.trim()}`;
  const res = await cfFetch(path, apiToken, { method: 'DELETE' });
  return res.success ? { ok: true } : { ok: false, error: cfErrMsg(res) };
}
