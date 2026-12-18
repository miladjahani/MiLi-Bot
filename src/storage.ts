import type { Env, SavedPanel, UserSession } from './types';

export const ADMIN_NUMERIC_ID = '367885817';

export interface DeployLogEntry {
  id: string;
  tg_user_id: string;
  target: string;
  project_name: string;
  ok: number;
  error: string;
  created_at: number;
}

export interface ErrorLogEntry {
  id: string;
  tg_user_id: string;
  scope: string;
  message: string;
  created_at: number;
}

export interface BotUserRow {
  tg_user_id: string;
  username: string;
  first_name: string;
  joined_at: number;
  last_seen: number;
}

export interface AdminAnalytics {
  total_users: number;
  active_today: number;
  new_today: number;
  total_installs: number;
  installs_today: number;
  workers_count: number;
  pages_count: number;
  failed_installs: number;
  errors_today: number;
  total_errors: number;
  storage: 'd1' | 'kv' | 'memory';
  recent_errors: ErrorLogEntry[];
  recent_users: BotUserRow[];
}

// In-memory fallback so the bot NEVER throws Error 1101 even without D1
const memSessions = new Map<string, UserSession>();
const memPanels = new Map<string, SavedPanel[]>();
const memUsers = new Map<string, BotUserRow>();
const memDeployLogs: DeployLogEntry[] = [];
const memErrorLogs: ErrorLogEntry[] = [];
const memSettings = new Map<string, string>();
let schemaReady = false;

export async function ensureBotSchema(env: Env): Promise<{ mode: 'd1' | 'kv' | 'memory'; ok: boolean }> {
  if (env.DB) {
    if (schemaReady) return { mode: 'd1', ok: true };
    try {
      await env.DB.batch([
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS bot_users (
          tg_user_id TEXT PRIMARY KEY,
          username TEXT DEFAULT '',
          first_name TEXT DEFAULT '',
          joined_at INTEGER NOT NULL,
          last_seen INTEGER DEFAULT 0
        )`),
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS bot_sessions (
          tg_user_id TEXT PRIMARY KEY,
          step TEXT DEFAULT 'idle',
          cf_account_id TEXT DEFAULT '',
          cf_api_token TEXT DEFAULT '',
          draft_target TEXT DEFAULT 'worker',
          draft_name TEXT DEFAULT '',
          updated_at INTEGER NOT NULL
        )`),
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS deployed_panels (
          id TEXT PRIMARY KEY,
          tg_user_id TEXT NOT NULL,
          target TEXT NOT NULL,
          project_name TEXT NOT NULL,
          url TEXT NOT NULL,
          panel_path TEXT NOT NULL,
          sub_path TEXT NOT NULL,
          cf_account_id TEXT DEFAULT '',
          d1_id TEXT DEFAULT '',
          created_at INTEGER NOT NULL
        )`),
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS deploy_logs (
          id TEXT PRIMARY KEY,
          tg_user_id TEXT NOT NULL,
          target TEXT NOT NULL,
          project_name TEXT DEFAULT '',
          ok INTEGER DEFAULT 1,
          error TEXT DEFAULT '',
          created_at INTEGER NOT NULL
        )`),
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS error_logs (
          id TEXT PRIMARY KEY,
          tg_user_id TEXT DEFAULT '',
          scope TEXT NOT NULL,
          message TEXT NOT NULL,
          created_at INTEGER NOT NULL
        )`),
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS bot_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )`),
        env.DB.prepare(`CREATE TABLE IF NOT EXISTS cf_accounts (
          id TEXT PRIMARY KEY,
          tg_user_id TEXT NOT NULL,
          label TEXT NOT NULL,
          cf_account_id TEXT NOT NULL,
          cf_account_name TEXT DEFAULT '',
          subdomain TEXT DEFAULT '',
          api_token TEXT NOT NULL,
          is_default INTEGER DEFAULT 0,
          created_at INTEGER NOT NULL
        )`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_cf_acc_user ON cf_accounts(tg_user_id)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_panels_user ON deployed_panels(tg_user_id)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_deploy_time ON deploy_logs(created_at)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_error_time ON error_logs(created_at)`)
      ]);
      // Self-healing migration for existing bot_users table
      try {
        await env.DB.prepare(`ALTER TABLE bot_users ADD COLUMN last_seen INTEGER DEFAULT 0`).run();
      } catch {}
      schemaReady = true;
      return { mode: 'd1', ok: true };
    } catch {
      return { mode: env.KV ? 'kv' : 'memory', ok: true };
    }
  }
  return { mode: env.KV ? 'kv' : 'memory', ok: true };
}

export async function getBotSetting(env: Env, key: string): Promise<string> {
  if (env.DB) {
    try {
      const row = await env.DB.prepare(`SELECT value FROM bot_settings WHERE key = ?`).bind(key).first<{ value: string }>();
      if (row?.value !== undefined) return row.value;
    } catch {}
  } else if (env.KV) {
    try {
      const val = await env.KV.get(`set:${key}`);
      if (val !== null) return val;
    } catch {}
  }
  return memSettings.get(key) || '';
}

export async function setBotSetting(env: Env, key: string, value: string): Promise<void> {
  memSettings.set(key, value);
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO bot_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`
      )
        .bind(key, value)
        .run();
      return;
    } catch {}
  }
  if (env.KV) {
    try {
      await env.KV.put(`set:${key}`, value);
    } catch {}
  }
}

export async function getActiveBotToken(env: Env): Promise<string> {
  const override = (await getBotSetting(env, 'active_bot_token')).trim();
  if (override && override.includes(':')) return override;
  return (env.BOT_TOKEN || '').trim();
}

export async function trackBotUser(env: Env, tgUserId: string, username = '', firstName = ''): Promise<void> {
  if (!tgUserId || tgUserId === 'web-guest') return;
  const now = Date.now();
  const prev = memUsers.get(tgUserId);
  memUsers.set(tgUserId, {
    tg_user_id: tgUserId,
    username: username || prev?.username || '',
    first_name: firstName || prev?.first_name || '',
    joined_at: prev?.joined_at || now,
    last_seen: now
  });
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO bot_users (tg_user_id, username, first_name, joined_at, last_seen)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(tg_user_id) DO UPDATE SET
           username = CASE WHEN excluded.username != '' THEN excluded.username ELSE bot_users.username END,
           first_name = CASE WHEN excluded.first_name != '' THEN excluded.first_name ELSE bot_users.first_name END,
           last_seen = excluded.last_seen`
      )
        .bind(tgUserId, username, firstName, now, now)
        .run();
    } catch {}
  }
}

export async function listAllBotUserIds(env: Env): Promise<string[]> {
  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(`SELECT tg_user_id FROM bot_users ORDER BY joined_at DESC LIMIT 5000`).all<{ tg_user_id: string }>();
      return (results || []).map((r) => r.tg_user_id).filter((id) => /^\d+$/.test(id));
    } catch {}
  }
  return Array.from(memUsers.keys()).filter((id) => /^\d+$/.test(id));
}

export async function logDeployEvent(
  env: Env,
  entry: { tgUserId: string; target: string; projectName: string; ok: boolean; error?: string }
): Promise<void> {
  const row: DeployLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tg_user_id: entry.tgUserId || 'web-guest',
    target: entry.target || 'worker',
    project_name: entry.projectName || '',
    ok: entry.ok ? 1 : 0,
    error: (entry.error || '').slice(0, 300),
    created_at: Date.now()
  };
  memDeployLogs.unshift(row);
  if (memDeployLogs.length > 200) memDeployLogs.pop();

  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO deploy_logs (id, tg_user_id, target, project_name, ok, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(row.id, row.tg_user_id, row.target, row.project_name, row.ok, row.error, row.created_at)
        .run();
    } catch {}
  }
  if (!entry.ok && entry.error) {
    await logErrorEvent(env, { tgUserId: entry.tgUserId, scope: `deploy:${entry.target}`, message: entry.error });
  }
}

export async function logErrorEvent(
  env: Env,
  entry: { tgUserId?: string; scope: string; message: string }
): Promise<void> {
  const row: ErrorLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tg_user_id: entry.tgUserId || '',
    scope: entry.scope || 'system',
    message: (entry.message || 'Unknown error').slice(0, 400),
    created_at: Date.now()
  };
  memErrorLogs.unshift(row);
  if (memErrorLogs.length > 200) memErrorLogs.pop();

  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO error_logs (id, tg_user_id, scope, message, created_at) VALUES (?, ?, ?, ?, ?)`
      )
        .bind(row.id, row.tg_user_id, row.scope, row.message, row.created_at)
        .run();
    } catch {}
  }
}

export async function getSession(env: Env, tgUserId: string): Promise<UserSession> {
  const empty: UserSession = {
    tg_user_id: tgUserId,
    step: 'idle',
    cf_account_id: '',
    cf_api_token: '',
    draft_target: 'worker',
    draft_name: '',
    updated_at: Date.now()
  };
  if (env.DB) {
    try {
      const row = await env.DB.prepare(`SELECT * FROM bot_sessions WHERE tg_user_id = ?`).bind(tgUserId).first<UserSession>();
      if (row) return row;
    } catch {}
  } else if (env.KV) {
    try {
      const raw = await env.KV.get(`sess:${tgUserId}`);
      if (raw) return JSON.parse(raw) as UserSession;
    } catch {}
  }
  return memSessions.get(tgUserId) || empty;
}

export async function saveSession(env: Env, session: UserSession): Promise<void> {
  session.updated_at = Date.now();
  memSessions.set(session.tg_user_id, session);
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO bot_sessions (tg_user_id, step, cf_account_id, cf_api_token, draft_target, draft_name, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(tg_user_id) DO UPDATE SET
           step=excluded.step,
           cf_account_id=excluded.cf_account_id,
           cf_api_token=excluded.cf_api_token,
           draft_target=excluded.draft_target,
           draft_name=excluded.draft_name,
           updated_at=excluded.updated_at`
      )
        .bind(
          session.tg_user_id,
          session.step,
          session.cf_account_id,
          session.cf_api_token,
          session.draft_target,
          session.draft_name,
          session.updated_at
        )
        .run();
      return;
    } catch {}
  }
  if (env.KV) {
    try {
      await env.KV.put(`sess:${session.tg_user_id}`, JSON.stringify(session), { expirationTtl: 86400 * 14 });
    } catch {}
  }
}

export async function savePanelRecord(env: Env, panel: SavedPanel): Promise<void> {
  const list = memPanels.get(panel.tg_user_id) || [];
  memPanels.set(panel.tg_user_id, [panel, ...list.filter((p) => p.project_name !== panel.project_name)]);
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT OR REPLACE INTO deployed_panels
         (id, tg_user_id, target, project_name, url, panel_path, sub_path, cf_account_id, d1_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          panel.id,
          panel.tg_user_id,
          panel.target,
          panel.project_name,
          panel.url,
          panel.panel_path,
          panel.sub_path,
          panel.cf_account_id,
          panel.d1_id,
          panel.created_at
        )
        .run();
      return;
    } catch {}
  }
  if (env.KV) {
    try {
      const existing = await listUserPanels(env, panel.tg_user_id);
      const updated = [panel, ...existing.filter((p) => p.project_name !== panel.project_name)].slice(0, 50);
      await env.KV.put(`panels:${panel.tg_user_id}`, JSON.stringify(updated));
    } catch {}
  }
}

export async function listUserPanels(env: Env, tgUserId: string): Promise<SavedPanel[]> {
  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(
        `SELECT * FROM deployed_panels WHERE tg_user_id = ? ORDER BY created_at DESC LIMIT 50`
      )
        .bind(tgUserId)
        .all<SavedPanel>();
      return results || [];
    } catch {}
  }
  if (env.KV) {
    try {
      const raw = await env.KV.get(`panels:${tgUserId}`);
      if (raw) return JSON.parse(raw) as SavedPanel[];
    } catch {}
  }
  return memPanels.get(tgUserId) || [];
}

export async function deletePanelRecord(env: Env, tgUserId: string, projectName: string): Promise<void> {
  const list = memPanels.get(tgUserId) || [];
  memPanels.set(tgUserId, list.filter((p) => p.project_name !== projectName));
  if (env.DB) {
    try {
      await env.DB.prepare(`DELETE FROM deployed_panels WHERE tg_user_id = ? AND project_name = ?`)
        .bind(tgUserId, projectName)
        .run();
    } catch {}
  } else if (env.KV) {
    try {
      const updated = (await listUserPanels(env, tgUserId)).filter((p) => p.project_name !== projectName);
      await env.KV.put(`panels:${tgUserId}`, JSON.stringify(updated));
    } catch {}
  }
}

export async function getBotStats(env: Env): Promise<{ users: number; panels: number; storage: 'd1' | 'kv' | 'memory' }> {
  if (env.DB) {
    try {
      const u = await env.DB.prepare(`SELECT COUNT(*) AS c FROM bot_users`).first<{ c: number }>();
      const p = await env.DB.prepare(`SELECT COUNT(*) AS c FROM deployed_panels`).first<{ c: number }>();
      return { users: u?.c || 0, panels: p?.c || 0, storage: 'd1' };
    } catch {}
  }
  let totalPanels = 0;
  for (const list of memPanels.values()) totalPanels += list.length;
  return { users: memUsers.size, panels: totalPanels, storage: env.KV ? 'kv' : 'memory' };
}

export async function getAdminAnalytics(env: Env): Promise<AdminAnalytics> {
  const dayStart = Date.now() - 86400 * 1000;
  if (env.DB) {
    try {
      const [
        totalU,
        activeToday,
        newToday,
        totalInst,
        instToday,
        wCount,
        pCount,
        failInst,
        errToday,
        errTotal,
        recErr,
        recUsers
      ] = await Promise.all([
        env.DB.prepare(`SELECT COUNT(*) AS c FROM bot_users`).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM bot_users WHERE last_seen >= ? OR joined_at >= ?`).bind(dayStart, dayStart).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM bot_users WHERE joined_at >= ?`).bind(dayStart).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM deploy_logs WHERE ok = 1`).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM deploy_logs WHERE ok = 1 AND created_at >= ?`).bind(dayStart).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM deployed_panels WHERE target = 'worker'`).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM deployed_panels WHERE target = 'pages'`).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM deploy_logs WHERE ok = 0`).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM error_logs WHERE created_at >= ?`).bind(dayStart).first<{ c: number }>(),
        env.DB.prepare(`SELECT COUNT(*) AS c FROM error_logs`).first<{ c: number }>(),
        env.DB.prepare(`SELECT * FROM error_logs ORDER BY created_at DESC LIMIT 25`).all<ErrorLogEntry>(),
        env.DB.prepare(`SELECT * FROM bot_users ORDER BY COALESCE(last_seen, joined_at) DESC LIMIT 50`).all<BotUserRow>()
      ]);

      const panelsTotal = (wCount?.c || 0) + (pCount?.c || 0);
      return {
        total_users: totalU?.c || 0,
        active_today: activeToday?.c || 0,
        new_today: newToday?.c || 0,
        total_installs: Math.max(totalInst?.c || 0, panelsTotal),
        installs_today: instToday?.c || 0,
        workers_count: wCount?.c || 0,
        pages_count: pCount?.c || 0,
        failed_installs: failInst?.c || 0,
        errors_today: errToday?.c || 0,
        total_errors: errTotal?.c || 0,
        storage: 'd1',
        recent_errors: recErr.results || [],
        recent_users: recUsers.results || []
      };
    } catch {}
  }

  const usersArr = Array.from(memUsers.values());
  let wCnt = 0;
  let pCnt = 0;
  for (const list of memPanels.values()) {
    for (const p of list) {
      if (p.target === 'pages') pCnt++;
      else wCnt++;
    }
  }
  return {
    total_users: usersArr.length,
    active_today: usersArr.filter((u) => Math.max(u.last_seen, u.joined_at) >= dayStart).length,
    new_today: usersArr.filter((u) => u.joined_at >= dayStart).length,
    total_installs: Math.max(memDeployLogs.filter((d) => d.ok === 1).length, wCnt + pCnt),
    installs_today: memDeployLogs.filter((d) => d.ok === 1 && d.created_at >= dayStart).length,
    workers_count: wCnt,
    pages_count: pCnt,
    failed_installs: memDeployLogs.filter((d) => d.ok === 0).length,
    errors_today: memErrorLogs.filter((e) => e.created_at >= dayStart).length,
    total_errors: memErrorLogs.length,
    storage: env.KV ? 'kv' : 'memory',
    recent_errors: memErrorLogs.slice(0, 25),
    recent_users: usersArr.slice(0, 50)
  };
}


export interface CfAccountRecord {
  id: string;
  tg_user_id: string;
  label: string;
  cf_account_id: string;
  cf_account_name: string;
  subdomain: string;
  api_token: string;
  is_default: number;
  created_at: number;
}

const memCfAccounts = new Map<string, CfAccountRecord[]>();

export function maskCfToken(tok: string): string {
  const t = (tok || '').trim();
  if (t.length <= 10) return '••••••';
  return `${t.slice(0, 6)}••••${t.slice(-4)}`;
}

export async function listCfAccounts(env: Env, tgUserId: string): Promise<CfAccountRecord[]> {
  if (env.DB) {
    try {
      const res = await env.DB.prepare(
        `SELECT * FROM cf_accounts WHERE tg_user_id = ? ORDER BY is_default DESC, created_at DESC`
      )
        .bind(tgUserId)
        .all<CfAccountRecord>();
      return res.results || [];
    } catch {}
  }
  const arr = memCfAccounts.get(tgUserId) || [];
  return arr.slice().sort((a, b) => b.is_default - a.is_default || b.created_at - a.created_at);
}

export async function saveCfAccount(
  env: Env,
  rec: Omit<CfAccountRecord, 'id' | 'created_at' | 'is_default'> & { id?: string; makeDefault?: boolean }
): Promise<CfAccountRecord> {
  const now = Date.now();
  const makeDef = rec.makeDefault !== false ? 1 : 0;
  const existing = await listCfAccounts(env, rec.tg_user_id);
  const dup = existing.find((a) => a.cf_account_id === rec.cf_account_id);
  const id = dup?.id || rec.id || `cfa-${Math.random().toString(36).slice(2, 10)}`;
  const finalLabel = (rec.label || '').trim() || rec.cf_account_name || `Cloudflare (${rec.cf_account_id.slice(0, 6)})`;

  const row: CfAccountRecord = {
    id,
    tg_user_id: rec.tg_user_id,
    label: finalLabel,
    cf_account_id: rec.cf_account_id,
    cf_account_name: rec.cf_account_name || '',
    subdomain: rec.subdomain || '',
    api_token: rec.api_token.trim(),
    is_default: makeDef || existing.length === 0 ? 1 : (dup?.is_default || 0),
    created_at: dup?.created_at || now
  };

  if (env.DB) {
    try {
      if (row.is_default === 1) {
        await env.DB.prepare(`UPDATE cf_accounts SET is_default = 0 WHERE tg_user_id = ?`).bind(rec.tg_user_id).run();
      }
      await env.DB.prepare(
        `INSERT OR REPLACE INTO cf_accounts (id, tg_user_id, label, cf_account_id, cf_account_name, subdomain, api_token, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          row.id,
          row.tg_user_id,
          row.label,
          row.cf_account_id,
          row.cf_account_name,
          row.subdomain,
          row.api_token,
          row.is_default,
          row.created_at
        )
        .run();
      return row;
    } catch {}
  }

  const list = (memCfAccounts.get(rec.tg_user_id) || []).filter((a) => a.id !== row.id);
  if (row.is_default === 1) list.forEach((a) => (a.is_default = 0));
  list.unshift(row);
  memCfAccounts.set(rec.tg_user_id, list);
  return row;
}

export async function setDefaultCfAccount(env: Env, tgUserId: string, accountRecordId: string): Promise<CfAccountRecord | null> {
  const list = await listCfAccounts(env, tgUserId);
  const target = list.find((a) => a.id === accountRecordId);
  if (!target) return null;
  if (env.DB) {
    try {
      await env.DB.batch([
        env.DB.prepare(`UPDATE cf_accounts SET is_default = 0 WHERE tg_user_id = ?`).bind(tgUserId),
        env.DB.prepare(`UPDATE cf_accounts SET is_default = 1 WHERE tg_user_id = ? AND id = ?`).bind(tgUserId, accountRecordId)
      ]);
      return { ...target, is_default: 1 };
    } catch {}
  }
  const mem = memCfAccounts.get(tgUserId) || [];
  for (const a of mem) a.is_default = a.id === accountRecordId ? 1 : 0;
  return { ...target, is_default: 1 };
}

export async function deleteCfAccount(env: Env, tgUserId: string, accountRecordId: string): Promise<void> {
  if (env.DB) {
    try {
      await env.DB.prepare(`DELETE FROM cf_accounts WHERE tg_user_id = ? AND id = ?`).bind(tgUserId, accountRecordId).run();
      const rem = await listCfAccounts(env, tgUserId);
      if (rem.length > 0 && !rem.some((a) => a.is_default === 1)) {
        await env.DB.prepare(`UPDATE cf_accounts SET is_default = 1 WHERE tg_user_id = ? AND id = ?`).bind(tgUserId, rem[0].id).run();
      }
      return;
    } catch {}
  }
  const rem = (memCfAccounts.get(tgUserId) || []).filter((a) => a.id !== accountRecordId);
  if (rem.length > 0 && !rem.some((a) => a.is_default === 1)) rem[0].is_default = 1;
  memCfAccounts.set(tgUserId, rem);
}

export async function getActiveCfAccount(env: Env, tgUserId: string, recordId?: string): Promise<CfAccountRecord | null> {
  const list = await listCfAccounts(env, tgUserId);
  if (!list.length) return null;
  if (recordId) {
    const exact = list.find((a) => a.id === recordId);
    if (exact) return exact;
  }
  return list.find((a) => a.is_default === 1) || list[0];
}
