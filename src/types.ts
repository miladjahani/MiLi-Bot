export interface Env {
  BOT_TOKEN?: string;
  ADMIN_ID?: string;
  PANEL_REPO_RAW?: string;
  DB?: D1Database;
  KV?: KVNamespace;
}

export type DeployTarget = 'worker' | 'pages';

export interface DeployRequest {
  cfAccountId?: string;
  cfApiToken: string;
  target: DeployTarget;
  projectName?: string;
  enableD1?: boolean;
  seedRelayPool?: boolean;
  smartPlacement?: boolean;
  customPanelPath?: string;
  customSubPath?: string;
  panelSourceUrl?: string;
}

export interface UpdatePanelRequest {
  cfAccountId?: string;
  cfApiToken: string;
  target: DeployTarget;
  projectName: string;
  panelSourceUrl?: string;
}

export interface DeployStepLog {
  step: string;
  status: 'ok' | 'warn' | 'fail';
  detail: string;
}

export interface DeployResult {
  ok: boolean;
  target: DeployTarget;
  projectName: string;
  accountId?: string;
  url: string;
  panelUrl: string;
  healthUrl: string;
  panelPath: string;
  subPath: string;
  d1DatabaseId?: string;
  d1DatabaseName?: string;
  seededProxies?: number;
  bundleSizeKb?: number;
  gatewayUrl?: string;
  gatewayPanelUrl?: string;
  gatewayWorkerName?: string;
  steps: DeployStepLog[];
  error?: string;
}

export interface SavedPanel {
  id: string;
  tg_user_id: string;
  target: DeployTarget;
  project_name: string;
  url: string;
  gateway_url?: string;
  panel_path: string;
  sub_path: string;
  cf_account_id: string;
  d1_id: string;
  created_at: number;
}

export interface UserSession {
  tg_user_id: string;
  step: string;
  cf_account_id: string;
  cf_api_token: string;
  draft_target: DeployTarget;
  draft_name: string;
  updated_at: number;
}

export interface TgUser {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface TgMessage {
  message_id: number;
  from?: TgUser;
  chat: { id: number; type: string };
  text?: string;
}

export interface TgCallbackQuery {
  id: string;
  from: TgUser;
  message?: TgMessage;
  data?: string;
}

export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
}
