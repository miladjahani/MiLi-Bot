import type { Env, SavedPanel } from './types';
import { ensureBotSchema, getBotSetting, listMemoryBotUsers, resolveBotD1, setBotSetting } from './storage';

export type MetricKind = 'total' | 'api' | 'webhook' | 'cf_api' | 'deploy' | 'blocked' | 'error';

export interface AdminSecuritySettings {
  max_tokens_alert: number;
  max_deploys_per_day: number;
  auto_block_on_token_abuse: boolean;
  maintenance_mode: boolean;
}

export interface AdminAlertRow {
  id: string;
  tg_user_id: string;
  alert_type: string;
  severity: 'info' | 'warn' | 'critical';
  message: string;
  resolved: number;
  created_at: number;
}

export interface AdminUserDetailed {
  tg_user_id: string;
  username: string;
  first_name: string;
  joined_at: number;
  last_seen: number;
  is_blocked: number;
  bot_blocked?: number;
  alerts_count?: number;
  block_reason: string;
  is_vip: number;
  custom_deploy_limit: number;
  custom_token_limit: number;
  warnings_count: number;
  notes: string;
  deploy_count: number;
  deploys_today: number;
  panels_count: number;
  distinct_tokens: number;
  cf_accounts_count: number;
}

export interface RequestMetricsSummary {
  today_total: number;
  today_api: number;
  today_webhook: number;
  today_cf_api: number;
  today_deploy: number;
  today_blocked: number;
  today_errors: number;
  last_24h: Array<{ hour: string; total: number; cf_api: number; errors: number }>;
}

const memAlerts: AdminAlertRow[] = [];
const memMetrics = new Map<
  string,
  { total: number; api: number; webhook: number; cf_api: number; deploy: number; blocked: number; error: number }
>();
const memUserTokens = new Map<string, Set<string>>();
const memUserFlags = new Map<
  string,
  {
    is_blocked: number;
    bot_blocked?: number;
    block_reason: string;
    is_vip: number;
    custom_deploy_limit: number;
    custom_token_limit: number;
    warnings_count: number;
    notes: string;
  }
>();

let adminSchemaReady = false;

export async function ensureAdminSchema(env: Env): Promise<void> {
  resolveBotD1(env);
  if (!env.DB || adminSchemaReady) return;
  try {
    await env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin_alerts (
        id TEXT PRIMARY KEY,
        tg_user_id TEXT DEFAULT '',
        alert_type TEXT NOT NULL,
        severity TEXT DEFAULT 'warn',
        message TEXT NOT NULL,
        resolved INTEGER DEFAULT 0,
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS request_metrics (
        bucket TEXT PRIMARY KEY,
        total_reqs INTEGER DEFAULT 0,
        api_reqs INTEGER DEFAULT 0,
        webhook_reqs INTEGER DEFAULT 0,
        cf_api_calls INTEGER DEFAULT 0,
        deploy_reqs INTEGER DEFAULT 0,
        blocked_reqs INTEGER DEFAULT 0,
        error_reqs INTEGER DEFAULT 0,
        updated_at INTEGER NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_token_history (
        id TEXT PRIMARY KEY,
        tg_user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        cf_account_id TEXT DEFAULT '',
        created_at INTEGER NOT NULL,
        UNIQUE(tg_user_id, token_hash)
      )`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_alerts_time ON admin_alerts(created_at)`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_tok_hist_user ON user_token_history(tg_user_id)`)
    ]);
    const alterCols = [
      `ALTER TABLE bot_users ADD COLUMN is_blocked INTEGER DEFAULT 0`,
      `ALTER TABLE bot_users ADD COLUMN block_reason TEXT DEFAULT ''`,
      `ALTER TABLE bot_users ADD COLUMN is_vip INTEGER DEFAULT 0`,
      `ALTER TABLE bot_users ADD COLUMN custom_deploy_limit INTEGER DEFAULT 0`,
      `ALTER TABLE bot_users ADD COLUMN custom_token_limit INTEGER DEFAULT 0`,
      `ALTER TABLE bot_users ADD COLUMN warnings_count INTEGER DEFAULT 0`,
      `ALTER TABLE bot_users ADD COLUMN notes TEXT DEFAULT ''`,
      `ALTER TABLE bot_users ADD COLUMN bot_blocked INTEGER DEFAULT 0`
    ];
    for (const sql of alterCols) {
      try {
        await env.DB.prepare(sql).run();
      } catch {}
    }
    adminSchemaReady = true;
  } catch {}
}

function currentHourBucket(ts = Date.now()): string {
  return new Date(ts).toISOString().slice(0, 13); // YYYY-MM-DDTHH
}

export async function incrementMetric(env: Env, kind: MetricKind): Promise<void> {
  const bucket = currentHourBucket();
  const cur = memMetrics.get(bucket) || { total: 0, api: 0, webhook: 0, cf_api: 0, deploy: 0, blocked: 0, error: 0 };
  cur[kind] = (cur[kind] || 0) + 1;
  memMetrics.set(bucket, cur);

  if (!env.DB) return;
  const colMap: Record<MetricKind, string> = {
    total: 'total_reqs',
    api: 'api_reqs',
    webhook: 'webhook_reqs',
    cf_api: 'cf_api_calls',
    deploy: 'deploy_reqs',
    blocked: 'blocked_reqs',
    error: 'error_reqs'
  };
  const col = colMap[kind];
  try {
    await ensureAdminSchema(env);
    await env.DB.prepare(
      `INSERT INTO request_metrics (bucket, ${col}, updated_at) VALUES (?, 1, ?)
       ON CONFLICT(bucket) DO UPDATE SET ${col} = request_metrics.${col} + 1, updated_at = excluded.updated_at`
    )
      .bind(bucket, Date.now())
      .run();
  } catch {}
}

export async function getRequestMetrics(env: Env): Promise<RequestMetricsSummary> {
  const now = Date.now();
  const hours: string[] = [];
  for (let i = 23; i >= 0; i--) {
    hours.push(currentHourBucket(now - i * 3600_000));
  }
  const todayPrefix = new Date(now).toISOString().slice(0, 10);
  const map = new Map<string, { total: number; api: number; webhook: number; cf_api: number; deploy: number; blocked: number; error: number }>();

  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      const { results } = await env.DB.prepare(
        `SELECT bucket, total_reqs, api_reqs, webhook_reqs, cf_api_calls, deploy_reqs, blocked_reqs, error_reqs
         FROM request_metrics WHERE bucket >= ? ORDER BY bucket ASC`
      )
        .bind(hours[0])
        .all<{
          bucket: string;
          total_reqs: number;
          api_reqs: number;
          webhook_reqs: number;
          cf_api_calls: number;
          deploy_reqs: number;
          blocked_reqs: number;
          error_reqs: number;
        }>();
      for (const r of results || []) {
        map.set(r.bucket, {
          total: r.total_reqs || 0,
          api: r.api_reqs || 0,
          webhook: r.webhook_reqs || 0,
          cf_api: r.cf_api_calls || 0,
          deploy: r.deploy_reqs || 0,
          blocked: r.blocked_reqs || 0,
          error: r.error_reqs || 0
        });
      }
    } catch {}
  } else {
    for (const [b, v] of memMetrics.entries()) {
      map.set(b, v);
    }
  }

  let today_total = 0;
  let today_api = 0;
  let today_webhook = 0;
  let today_cf_api = 0;
  let today_deploy = 0;
  let today_blocked = 0;
  let today_errors = 0;

  const last_24h = hours.map((h) => {
    const v = map.get(h) || { total: 0, api: 0, webhook: 0, cf_api: 0, deploy: 0, blocked: 0, error: 0 };
    if (h.startsWith(todayPrefix)) {
      today_total += v.total;
      today_api += v.api;
      today_webhook += v.webhook;
      today_cf_api += v.cf_api;
      today_deploy += v.deploy;
      today_blocked += v.blocked;
      today_errors += v.error;
    }
    return { hour: h.slice(11) + ':00', total: v.total, cf_api: v.cf_api, errors: v.error };
  });

  return { today_total, today_api, today_webhook, today_cf_api, today_deploy, today_blocked, today_errors, last_24h };
}

export async function getAdminSecuritySettings(env: Env): Promise<AdminSecuritySettings> {
  const [tokLim, depLim, autoBlk, maint] = await Promise.all([
    getBotSetting(env, 'max_tokens_alert'),
    getBotSetting(env, 'max_deploys_per_day'),
    getBotSetting(env, 'auto_block_on_token_abuse'),
    getBotSetting(env, 'maintenance_mode')
  ]);
  const maxTok = Number(tokLim);
  const maxDep = Number(depLim);
  return {
    max_tokens_alert: Number.isFinite(maxTok) && maxTok >= 2 ? Math.min(100, Math.round(maxTok)) : 10,
    max_deploys_per_day: Number.isFinite(maxDep) && maxDep >= 1 ? Math.min(200, Math.round(maxDep)) : 10,
    auto_block_on_token_abuse: autoBlk === '1' || autoBlk === 'true',
    maintenance_mode: maint === '1' || maint === 'true'
  };
}

export async function saveAdminSecuritySettings(
  env: Env,
  patch: Partial<AdminSecuritySettings>
): Promise<AdminSecuritySettings> {
  if (typeof patch.max_tokens_alert === 'number' && Number.isFinite(patch.max_tokens_alert)) {
    const v = Math.max(2, Math.min(100, Math.round(patch.max_tokens_alert)));
    await setBotSetting(env, 'max_tokens_alert', String(v));
  }
  if (typeof patch.max_deploys_per_day === 'number' && Number.isFinite(patch.max_deploys_per_day)) {
    const v = Math.max(1, Math.min(200, Math.round(patch.max_deploys_per_day)));
    await setBotSetting(env, 'max_deploys_per_day', String(v));
  }
  if (typeof patch.auto_block_on_token_abuse === 'boolean') {
    await setBotSetting(env, 'auto_block_on_token_abuse', patch.auto_block_on_token_abuse ? '1' : '0');
  }
  if (typeof patch.maintenance_mode === 'boolean') {
    await setBotSetting(env, 'maintenance_mode', patch.maintenance_mode ? '1' : '0');
  }
  return getAdminSecuritySettings(env);
}

export async function checkUserAccess(
  env: Env,
  tgUserId: string,
  isAdmin: boolean
): Promise<{
  allowed: boolean;
  blocked: boolean;
  maintenance: boolean;
  reason: string;
  isVip: boolean;
  customDeployLimit: number;
  customTokenLimit: number;
}> {
  if (isAdmin) {
    return { allowed: true, blocked: false, maintenance: false, reason: '', isVip: true, customDeployLimit: 0, customTokenLimit: 0 };
  }
  const sec = await getAdminSecuritySettings(env);
  if (sec.maintenance_mode) {
    return {
      allowed: false,
      blocked: false,
      maintenance: true,
      reason: 'ربات و مینی‌اپ موقتاً در حالت به‌روزرسانی و تعمیرات هستند. لطفاً کمی بعد مجدداً تلاش کنید.',
      isVip: false,
      customDeployLimit: 0,
      customTokenLimit: 0
    };
  }
  if (!tgUserId || tgUserId === 'web-guest') {
    return { allowed: true, blocked: false, maintenance: false, reason: '', isVip: false, customDeployLimit: 0, customTokenLimit: 0 };
  }

  let flags = memUserFlags.get(tgUserId);
  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      const row = await env.DB.prepare(
        `SELECT is_blocked, block_reason, is_vip, custom_deploy_limit, custom_token_limit, warnings_count, notes
         FROM bot_users WHERE tg_user_id = ?`
      )
        .bind(tgUserId)
        .first<{
          is_blocked: number;
          block_reason: string;
          is_vip: number;
          custom_deploy_limit: number;
          custom_token_limit: number;
          warnings_count: number;
          notes: string;
        }>();
      if (row) flags = row;
    } catch {}
  }

  if (flags && flags.is_blocked === 1) {
    return {
      allowed: false,
      blocked: true,
      maintenance: false,
      reason: flags.block_reason || 'دسترسی حساب کاربری شما توسط مدیریت محدود شده است.',
      isVip: false,
      customDeployLimit: flags.custom_deploy_limit || 0,
      customTokenLimit: flags.custom_token_limit || 0
    };
  }

  return {
    allowed: true,
    blocked: false,
    maintenance: false,
    reason: '',
    isVip: Boolean(flags && flags.is_vip === 1),
    customDeployLimit: flags?.custom_deploy_limit || 0,
    customTokenLimit: flags?.custom_token_limit || 0
  };
}

export async function checkDailyDeployQuota(
  env: Env,
  tgUserId: string,
  isAdmin: boolean
): Promise<{ allowed: boolean; usedToday: number; limit: number }> {
  if (isAdmin) return { allowed: true, usedToday: 0, limit: 9999 };
  const access = await checkUserAccess(env, tgUserId, false);
  if (access.isVip) return { allowed: true, usedToday: 0, limit: 9999 };
  const sec = await getAdminSecuritySettings(env);
  const limit = access.customDeployLimit > 0 ? access.customDeployLimit : sec.max_deploys_per_day;

  let usedToday = 0;
  if (env.DB && tgUserId && tgUserId !== 'web-guest') {
    try {
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      const r = await env.DB.prepare(
        `SELECT COUNT(*) AS c FROM deploy_logs WHERE tg_user_id = ? AND created_at >= ?`
      )
        .bind(tgUserId, startOfDay.getTime())
        .first<{ c: number }>();
      usedToday = r?.c || 0;
    } catch {}
  }
  return { allowed: usedToday < limit, usedToday, limit };
}

async function hashTokenShort(raw: string): Promise<string> {
  const bytes = new TextEncoder().encode(raw.trim());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function recordUserTokenUsage(
  env: Env,
  tgUserId: string,
  rawToken: string,
  cfAccountId = ''
): Promise<{ distinctTokens: number; distinctAccounts: number; limit: number; exceeded: boolean; newlyAdded: boolean }> {
  const sec = await getAdminSecuritySettings(env);
  const access = await checkUserAccess(env, tgUserId, false);
  const limit = access.customTokenLimit > 0 ? access.customTokenLimit : sec.max_tokens_alert;
  if (!tgUserId || tgUserId === 'web-guest' || !rawToken.trim()) {
    return { distinctTokens: 0, distinctAccounts: 0, limit, exceeded: false, newlyAdded: false };
  }

  const hash = await hashTokenShort(rawToken);
  let newlyAdded = false;
  const set = memUserTokens.get(tgUserId) || new Set<string>();
  if (!set.has(hash)) {
    set.add(hash);
    newlyAdded = true;
  }
  memUserTokens.set(tgUserId, set);

  let distinctTokens = set.size;
  let distinctAccounts = cfAccountId ? 1 : 0;

  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      const res = await env.DB.prepare(
        `INSERT OR IGNORE INTO user_token_history (id, tg_user_id, token_hash, cf_account_id, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
        .bind(`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, tgUserId, hash, cfAccountId || '', Date.now())
        .run();
      if ((res as unknown as { meta?: { changes?: number } })?.meta?.changes) {
        newlyAdded = true;
      }
      const counts = await env.DB.prepare(
        `SELECT COUNT(DISTINCT token_hash) AS tok_cnt, COUNT(DISTINCT NULLIF(cf_account_id, '')) AS acc_cnt
         FROM user_token_history WHERE tg_user_id = ?`
      )
        .bind(tgUserId)
        .first<{ tok_cnt: number; acc_cnt: number }>();
      distinctTokens = counts?.tok_cnt || distinctTokens;
      distinctAccounts = counts?.acc_cnt || distinctAccounts;
    } catch {}
  }

  const exceeded = !access.isVip && distinctTokens >= limit;
  return { distinctTokens, distinctAccounts, limit, exceeded, newlyAdded };
}

export async function createAdminAlert(
  env: Env,
  entry: { tgUserId: string; alertType: string; severity?: 'info' | 'warn' | 'critical'; message: string }
): Promise<AdminAlertRow> {
  const row: AdminAlertRow = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tg_user_id: entry.tgUserId || '',
    alert_type: entry.alertType,
    severity: entry.severity || 'warn',
    message: entry.message.slice(0, 400),
    resolved: 0,
    created_at: Date.now()
  };
  memAlerts.unshift(row);
  if (memAlerts.length > 100) memAlerts.pop();

  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      await env.DB.prepare(
        `INSERT INTO admin_alerts (id, tg_user_id, alert_type, severity, message, resolved, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`
      )
        .bind(row.id, row.tg_user_id, row.alert_type, row.severity, row.message, row.created_at)
        .run();
      if (entry.tgUserId) {
        await env.DB.prepare(
          `UPDATE bot_users SET warnings_count = COALESCE(warnings_count, 0) + 1 WHERE tg_user_id = ?`
        )
          .bind(entry.tgUserId)
          .run();
      }
    } catch {}
  }
  return row;
}

export async function listAdminAlerts(env: Env, limit = 40): Promise<AdminAlertRow[]> {
  resolveBotD1(env);
  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      const { results } = await env.DB.prepare(
        `SELECT id, tg_user_id, alert_type, severity, message, resolved, created_at
         FROM admin_alerts ORDER BY resolved ASC, created_at DESC LIMIT ?`
      )
        .bind(limit)
        .all<AdminAlertRow>();
      return results || [];
    } catch {}
  }
  return memAlerts.slice(0, limit);
}

export async function resolveAdminAlert(env: Env, id: string): Promise<void> {
  resolveBotD1(env);
  for (const a of memAlerts) {
    if (id === 'ALL' || a.id === id) a.resolved = 1;
  }
  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      if (id === 'ALL') {
        await env.DB.prepare(`UPDATE admin_alerts SET resolved = 1 WHERE resolved = 0`).run();
      } else {
        await env.DB.prepare(`UPDATE admin_alerts SET resolved = 1 WHERE id = ?`).bind(id).run();
      }
    } catch {}
  }
}

export async function clearAdminAlerts(env: Env, mode: 'resolved' | 'all' = 'resolved'): Promise<number> {
  resolveBotD1(env);
  let removed = 0;
  for (let i = memAlerts.length - 1; i >= 0; i--) {
    if (mode === 'all' || memAlerts[i].resolved === 1) {
      memAlerts.splice(i, 1);
      removed++;
    }
  }
  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      const res = mode === 'all'
        ? await env.DB.prepare(`DELETE FROM admin_alerts`).run()
        : await env.DB.prepare(`DELETE FROM admin_alerts WHERE resolved = 1`).run();
      const ch = (res as unknown as { meta?: { changes?: number } })?.meta?.changes;
      if (typeof ch === 'number') removed = ch;
    } catch {}
  }
  return removed;
}

export async function markUserBotBlocked(env: Env, tgUserId: string, blocked: boolean): Promise<void> {
  if (!tgUserId) return;
  resolveBotD1(env);
  const prev = memUserFlags.get(tgUserId) || {
    is_blocked: 0,
    bot_blocked: 0,
    block_reason: '',
    is_vip: 0,
    custom_deploy_limit: 0,
    custom_token_limit: 0,
    warnings_count: 0,
    notes: ''
  };
  prev.bot_blocked = blocked ? 1 : 0;
  memUserFlags.set(tgUserId, prev);
  resolveBotD1(env);
  if (env.DB) {
    try {
      await ensureBotSchema(env);
      await ensureAdminSchema(env);
      await env.DB.prepare(`UPDATE bot_users SET bot_blocked = ? WHERE tg_user_id = ?`)
        .bind(blocked ? 1 : 0, tgUserId)
        .run();
    } catch {}
  }
}

export async function clearAdminErrorLogs(env: Env): Promise<void> {
  resolveBotD1(env);
  if (env.DB) {
    try {
      await env.DB.prepare(`DELETE FROM error_logs`).run();
    } catch {}
  }
}

export interface AdminUsersPageResult {
  users: AdminUserDetailed[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

export async function getAdminUserCounts(
  env: Env
): Promise<{ total: number; blocked: number; vip: number }> {
  resolveBotD1(env);
  resolveBotD1(env);
  if (env.DB) {
    try {
      await ensureBotSchema(env);
      await ensureAdminSchema(env);
      const row = await env.DB.prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN COALESCE(is_blocked, 0) = 1 OR COALESCE(bot_blocked, 0) = 1 THEN 1 ELSE 0 END) AS blocked,
           SUM(CASE WHEN COALESCE(is_vip, 0) = 1 THEN 1 ELSE 0 END) AS vip
         FROM bot_users`
      ).first<{ total: number; blocked: number; vip: number }>();
      return {
        total: Number(row?.total || 0),
        blocked: Number(row?.blocked || 0),
        vip: Number(row?.vip || 0)
      };
    } catch {}
  }
  const mem = listMemoryBotUsers();
  let blocked = 0;
  let vip = 0;
  for (const u of mem) {
    const f = memUserFlags.get(u.tg_user_id);
    if (f?.is_blocked === 1 || f?.bot_blocked === 1) blocked++;
    if (f?.is_vip === 1) vip++;
  }
  return { total: mem.length, blocked, vip };
}

export async function listAdminUsersPaginated(
  env: Env,
  opts: { q?: string; filter?: string; page?: number; limit?: number } = {}
): Promise<AdminUsersPageResult> {
  const limit = Math.min(2000, Math.max(10, Number(opts.limit) || 60));
  const page = Math.max(1, Math.floor(Number(opts.page) || 1));
  const offset = (page - 1) * limit;
  const q = (opts.q || '').trim().toLowerCase();
  const filter = (opts.filter || 'all').toLowerCase();
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  resolveBotD1(env);
  if (env.DB) {
    try {
      await ensureBotSchema(env);
      await ensureAdminSchema(env);

      const whereParts: string[] = [];
      const whereBinds: unknown[] = [];

      if (q) {
        const like = `%${q}%`;
        whereParts.push(
          `(LOWER(u.tg_user_id) LIKE ? OR LOWER(COALESCE(u.username, '')) LIKE ? OR LOWER(COALESCE(u.first_name, '')) LIKE ? OR LOWER(COALESCE(u.notes, '')) LIKE ?)`
        );
        whereBinds.push(like, like, like, like);
      }

      if (filter === 'blocked') {
        whereParts.push(`(COALESCE(u.is_blocked, 0) = 1 OR COALESCE(u.bot_blocked, 0) = 1)`);
      } else if (filter === 'vip') {
        whereParts.push(`COALESCE(u.is_vip, 0) = 1`);
      } else if (filter === 'warned') {
        whereParts.push(
          `(COALESCE(u.warnings_count, 0) > 0 OR EXISTS (SELECT 1 FROM admin_alerts aa WHERE aa.tg_user_id = u.tg_user_id) OR (SELECT COUNT(DISTINCT th.token_hash) FROM user_token_history th WHERE th.tg_user_id = u.tg_user_id) >= 5)`
        );
      }

      const whereSql = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
      const orderSql =
        filter === 'heavy'
          ? `ORDER BY ((SELECT COUNT(DISTINCT th.token_hash) FROM user_token_history th WHERE th.tg_user_id = u.tg_user_id) + (SELECT COUNT(*) FROM deploy_logs d WHERE d.tg_user_id = u.tg_user_id)) DESC, COALESCE(u.last_seen, u.joined_at) DESC`
          : `ORDER BY COALESCE(u.last_seen, u.joined_at) DESC, u.joined_at DESC`;

      const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM bot_users u ${whereSql}`)
        .bind(...whereBinds)
        .first<{ total: number }>();
      const total = Number(countRow?.total || 0);

      const { results } = await env.DB.prepare(
        `SELECT
           u.tg_user_id,
           COALESCE(u.username, '') AS username,
           COALESCE(u.first_name, '') AS first_name,
           u.joined_at,
           COALESCE(u.last_seen, u.joined_at) AS last_seen,
           COALESCE(u.is_blocked, 0) AS is_blocked,
           COALESCE(u.bot_blocked, 0) AS bot_blocked,
           (SELECT COUNT(*) FROM admin_alerts aa WHERE aa.tg_user_id = u.tg_user_id) AS alerts_count,
           COALESCE(u.block_reason, '') AS block_reason,
           COALESCE(u.is_vip, 0) AS is_vip,
           COALESCE(u.custom_deploy_limit, 0) AS custom_deploy_limit,
           COALESCE(u.custom_token_limit, 0) AS custom_token_limit,
           COALESCE(u.warnings_count, 0) AS warnings_count,
           COALESCE(u.notes, '') AS notes,
           (SELECT COUNT(*) FROM deploy_logs d WHERE d.tg_user_id = u.tg_user_id) AS deploy_count,
           (SELECT COUNT(*) FROM deploy_logs d WHERE d.tg_user_id = u.tg_user_id AND d.created_at >= ?) AS deploys_today,
           (SELECT COUNT(*) FROM deployed_panels p WHERE p.tg_user_id = u.tg_user_id) AS panels_count,
           (SELECT COUNT(DISTINCT th.token_hash) FROM user_token_history th WHERE th.tg_user_id = u.tg_user_id) AS distinct_tokens,
           (SELECT COUNT(*) FROM cf_accounts ca WHERE ca.tg_user_id = u.tg_user_id) AS cf_accounts_count
         FROM bot_users u
         ${whereSql}
         ${orderSql}
         LIMIT ? OFFSET ?`
      )
        .bind(startOfDay.getTime(), ...whereBinds, limit, offset)
        .all<AdminUserDetailed>();

      const users = results || [];
      return {
        users,
        total,
        page,
        limit,
        has_more: offset + users.length < total
      };
    } catch {}
  }

  // Memory fallback (no D1 bound)
  let rows: AdminUserDetailed[] = listMemoryBotUsers().map((u) => {
    const f = memUserFlags.get(u.tg_user_id);
    return {
      tg_user_id: u.tg_user_id,
      username: u.username || '',
      first_name: u.first_name || '',
      joined_at: u.joined_at,
      last_seen: u.last_seen || u.joined_at,
      is_blocked: f?.is_blocked || 0,
      bot_blocked: f?.bot_blocked || 0,
      alerts_count: memAlerts.filter((a) => a.tg_user_id === u.tg_user_id).length,
      block_reason: f?.block_reason || '',
      is_vip: f?.is_vip || 0,
      custom_deploy_limit: f?.custom_deploy_limit || 0,
      custom_token_limit: f?.custom_token_limit || 0,
      warnings_count: f?.warnings_count || 0,
      notes: f?.notes || '',
      deploy_count: 0,
      deploys_today: 0,
      panels_count: 0,
      distinct_tokens: memUserTokens.get(u.tg_user_id)?.size || 0,
      cf_accounts_count: 0
    };
  });
  if (q) {
    rows = rows.filter(
      (r) =>
        r.tg_user_id.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        r.first_name.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
    );
  }
  if (filter === 'blocked') rows = rows.filter((r) => r.is_blocked === 1 || r.bot_blocked === 1);
  else if (filter === 'vip') rows = rows.filter((r) => r.is_vip === 1);
  else if (filter === 'warned') rows = rows.filter((r) => r.warnings_count > 0 || (r.alerts_count || 0) > 0 || r.distinct_tokens >= 5);
  else if (filter === 'heavy') rows.sort((a, b) => (b.distinct_tokens + b.deploy_count) - (a.distinct_tokens + a.deploy_count));
  else rows.sort((a, b) => b.last_seen - a.last_seen);

  const total = rows.length;
  const users = rows.slice(offset, offset + limit);
  return { users, total, page, limit, has_more: offset + users.length < total };
}

export async function listAdminUsersDetailed(
  env: Env,
  opts: { q?: string; filter?: string; limit?: number; page?: number } = {}
): Promise<AdminUserDetailed[]> {
  const res = await listAdminUsersPaginated(env, opts);
  return res.users;
}

export async function getAdminUserDetail(
  env: Env,
  tgUserId: string
): Promise<{ user: AdminUserDetailed | null; panels: SavedPanel[]; alerts: AdminAlertRow[] }> {
  let user: AdminUserDetailed | null = null;
  let panels: SavedPanel[] = [];
  let alerts: AdminAlertRow[] = [];
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  resolveBotD1(env);
  if (env.DB) {
    try {
      await ensureBotSchema(env);
      await ensureAdminSchema(env);
      const [uRow, pRes, aRes] = await Promise.all([
        env.DB.prepare(
          `SELECT
             u.tg_user_id,
             COALESCE(u.username, '') AS username,
             COALESCE(u.first_name, '') AS first_name,
             u.joined_at,
             COALESCE(u.last_seen, u.joined_at) AS last_seen,
             COALESCE(u.is_blocked, 0) AS is_blocked,
           COALESCE(u.bot_blocked, 0) AS bot_blocked,
           (SELECT COUNT(*) FROM admin_alerts aa WHERE aa.tg_user_id = u.tg_user_id) AS alerts_count,
             COALESCE(u.block_reason, '') AS block_reason,
             COALESCE(u.is_vip, 0) AS is_vip,
             COALESCE(u.custom_deploy_limit, 0) AS custom_deploy_limit,
             COALESCE(u.custom_token_limit, 0) AS custom_token_limit,
             COALESCE(u.warnings_count, 0) AS warnings_count,
             COALESCE(u.notes, '') AS notes,
             (SELECT COUNT(*) FROM deploy_logs d WHERE d.tg_user_id = u.tg_user_id) AS deploy_count,
             (SELECT COUNT(*) FROM deploy_logs d WHERE d.tg_user_id = u.tg_user_id AND d.created_at >= ?) AS deploys_today,
             (SELECT COUNT(*) FROM deployed_panels p WHERE p.tg_user_id = u.tg_user_id) AS panels_count,
             (SELECT COUNT(DISTINCT th.token_hash) FROM user_token_history th WHERE th.tg_user_id = u.tg_user_id) AS distinct_tokens,
             (SELECT COUNT(*) FROM cf_accounts ca WHERE ca.tg_user_id = u.tg_user_id) AS cf_accounts_count
           FROM bot_users u
           WHERE u.tg_user_id = ?
           LIMIT 1`
        )
          .bind(startOfDay.getTime(), tgUserId)
          .first<AdminUserDetailed>(),
        env.DB.prepare(`SELECT * FROM deployed_panels WHERE tg_user_id = ? ORDER BY created_at DESC LIMIT 30`)
          .bind(tgUserId)
          .all<SavedPanel>(),
        env.DB.prepare(`SELECT * FROM admin_alerts WHERE tg_user_id = ? ORDER BY created_at DESC LIMIT 15`)
          .bind(tgUserId)
          .all<AdminAlertRow>()
      ]);
      user = uRow || null;
      panels = pRes.results || [];
      alerts = aRes.results || [];
    } catch {}
  } else {
    const res = await listAdminUsersPaginated(env, { q: tgUserId, limit: 50 });
    user = res.users.find((u) => u.tg_user_id === tgUserId) || null;
  }
  return { user, panels, alerts };
}

export async function updateAdminUser(
  env: Env,
  tgUserId: string,
  patch: {
    is_blocked?: boolean;
    block_reason?: string;
    is_vip?: boolean;
    custom_deploy_limit?: number;
    custom_token_limit?: number;
    warnings_count?: number;
    notes?: string;
    reset_tokens?: boolean;
  }
): Promise<boolean> {
  if (!tgUserId) return false;
  const cur = memUserFlags.get(tgUserId) || {
    is_blocked: 0,
    block_reason: '',
    is_vip: 0,
    custom_deploy_limit: 0,
    custom_token_limit: 0,
    warnings_count: 0,
    notes: ''
  };
  if (typeof patch.is_blocked === 'boolean') cur.is_blocked = patch.is_blocked ? 1 : 0;
  if (typeof patch.block_reason === 'string') cur.block_reason = patch.block_reason.slice(0, 240);
  if (typeof patch.is_vip === 'boolean') cur.is_vip = patch.is_vip ? 1 : 0;
  if (typeof patch.custom_deploy_limit === 'number') cur.custom_deploy_limit = Math.max(0, Math.round(patch.custom_deploy_limit));
  if (typeof patch.custom_token_limit === 'number') cur.custom_token_limit = Math.max(0, Math.round(patch.custom_token_limit));
  if (typeof patch.warnings_count === 'number') cur.warnings_count = Math.max(0, Math.round(patch.warnings_count));
  if (typeof patch.notes === 'string') cur.notes = patch.notes.slice(0, 300);
  memUserFlags.set(tgUserId, cur);

  if (patch.reset_tokens) {
    memUserTokens.delete(tgUserId);
  }

  if (env.DB) {
    try {
      await ensureAdminSchema(env);
      const sets: string[] = [];
      const binds: unknown[] = [];
      if (typeof patch.is_blocked === 'boolean') {
        sets.push('is_blocked = ?');
        binds.push(patch.is_blocked ? 1 : 0);
      }
      if (typeof patch.block_reason === 'string') {
        sets.push('block_reason = ?');
        binds.push(patch.block_reason.slice(0, 240));
      }
      if (typeof patch.is_vip === 'boolean') {
        sets.push('is_vip = ?');
        binds.push(patch.is_vip ? 1 : 0);
      }
      if (typeof patch.custom_deploy_limit === 'number') {
        sets.push('custom_deploy_limit = ?');
        binds.push(Math.max(0, Math.round(patch.custom_deploy_limit)));
      }
      if (typeof patch.custom_token_limit === 'number') {
        sets.push('custom_token_limit = ?');
        binds.push(Math.max(0, Math.round(patch.custom_token_limit)));
      }
      if (typeof patch.warnings_count === 'number') {
        sets.push('warnings_count = ?');
        binds.push(Math.max(0, Math.round(patch.warnings_count)));
      }
      if (typeof patch.notes === 'string') {
        sets.push('notes = ?');
        binds.push(patch.notes.slice(0, 300));
      }
      if (sets.length > 0) {
        binds.push(tgUserId);
        await env.DB.prepare(`UPDATE bot_users SET ${sets.join(', ')} WHERE tg_user_id = ?`).bind(...binds).run();
      }
      if (patch.reset_tokens) {
        await env.DB.prepare(`DELETE FROM user_token_history WHERE tg_user_id = ?`).bind(tgUserId).run();
        await env.DB.prepare(`UPDATE bot_users SET warnings_count = 0 WHERE tg_user_id = ?`).bind(tgUserId).run();
      }
      return true;
    } catch {
      return false;
    }
  }
  return true;
}

export async function fetchCloudflareAccountUsage(
  apiToken: string,
  accountIdHint = ''
): Promise<{
  ok: boolean;
  accountId?: string;
  workersCount?: number;
  pagesCount?: number;
  d1Count?: number;
  requests24h?: number;
  errors24h?: number;
  subrequests24h?: number;
  dailyQuotaLimit?: number;
  error?: string;
}> {
  if (!apiToken) return { ok: false, error: 'توکن کلودفلر برای گزارش زنده ثبت نشده است.' };
  const headers = {
    Authorization: `Bearer ${apiToken}`,
    'Content-Type': 'application/json'
  };
  try {
    let accountId = accountIdHint;
    if (!accountId || accountId === 'auto') {
      const aRes = await fetch('https://api.cloudflare.com/client/v4/accounts?per_page=5', { headers }).then(
        (r) => r.json() as Promise<{ success: boolean; result?: Array<{ id: string }> }>
      );
      if (!aRes.success || !aRes.result?.[0]?.id) {
        return { ok: false, error: 'شناسه اکانت کلودفلر یافت نشد.' };
      }
      accountId = aRes.result[0].id;
    }

    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const gqlQuery = {
      query: `query($acc: String!, $since: Time!) {
        viewer {
          accounts(filter: { accountTag: $acc }) {
            workersInvocationsAdaptive(limit: 500, filter: { datetime_geq: $since }) {
              sum { requests errors subrequests }
            }
          }
        }
      }`,
      variables: { acc: accountId, since }
    };

    const [wRes, pRes, dRes, gRes] = await Promise.all([
      fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts`, { headers })
        .then((r) => r.json() as Promise<{ success: boolean; result?: unknown[] }>)
        .catch(() => ({ success: false, result: [] })),
      fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects`, { headers })
        .then((r) => r.json() as Promise<{ success: boolean; result?: unknown[] }>)
        .catch(() => ({ success: false, result: [] })),
      fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database?per_page=100`, { headers })
        .then((r) => r.json() as Promise<{ success: boolean; result?: unknown[] }>)
        .catch(() => ({ success: false, result: [] })),
      fetch('https://api.cloudflare.com/client/v4/graphql', {
        method: 'POST',
        headers,
        body: JSON.stringify(gqlQuery)
      })
        .then(
          (r) =>
            r.json() as Promise<{
              data?: {
                viewer?: {
                  accounts?: Array<{
                    workersInvocationsAdaptive?: Array<{ sum?: { requests?: number; errors?: number; subrequests?: number } }>;
                  }>;
                };
              };
            }>
        )
        .catch(() => ({ data: undefined }))
    ]);

    const groups = gRes?.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive || [];
    let requests24h = 0;
    let errors24h = 0;
    let subrequests24h = 0;
    for (const g of groups) {
      requests24h += Number(g.sum?.requests || 0);
      errors24h += Number(g.sum?.errors || 0);
      subrequests24h += Number(g.sum?.subrequests || 0);
    }

    return {
      ok: true,
      accountId,
      workersCount: Array.isArray(wRes.result) ? wRes.result.length : 0,
      pagesCount: Array.isArray(pRes.result) ? pRes.result.length : 0,
      d1Count: Array.isArray(dRes.result) ? dRes.result.length : 0,
      requests24h,
      errors24h,
      subrequests24h,
      dailyQuotaLimit: 100000
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'خطا در اتصال به کلودفلر' };
  }
}
