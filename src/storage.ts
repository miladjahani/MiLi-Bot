import type { Env, SavedPanel, UserSession } from './types';

// In-memory fallback so the bot NEVER throws Error 1101 even when only BOT_TOKEN is set
const memSessions = new Map<string, UserSession>();
const memPanels = new Map<string, SavedPanel[]>();
const memUsers = new Set<string>();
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
          joined_at INTEGER NOT NULL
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
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_panels_user ON deployed_panels(tg_user_id)`)
      ]);
      schemaReady = true;
      return { mode: 'd1', ok: true };
    } catch {
      return { mode: env.KV ? 'kv' : 'memory', ok: true };
    }
  }
  return { mode: env.KV ? 'kv' : 'memory', ok: true };
}

export async function trackBotUser(env: Env, tgUserId: string, username = '', firstName = ''): Promise<void> {
  memUsers.add(tgUserId);
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO bot_users (tg_user_id, username, first_name, joined_at) VALUES (?, ?, ?, ?)`
      )
        .bind(tgUserId, username, firstName, Date.now())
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
