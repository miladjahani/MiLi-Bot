const encoder = new TextEncoder();

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function randomHex(bytesLen = 16): string {
  const bytes = new Uint8Array(bytesLen);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = toHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function hmacSha256(keyData: Uint8Array | string, message: string): Promise<ArrayBuffer> {
  const rawKey = typeof keyData === 'string' ? encoder.encode(keyData) : keyData;
  const key = await crypto.subtle.importKey(
    'raw',
    rawKey as unknown as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', key, encoder.encode(message));
}

export async function deriveWebhookSecret(botToken: string): Promise<string> {
  const sig = await hmacSha256(botToken, 'mili-bot-webhook-secret-v1');
  return toHex(sig).slice(0, 32);
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Telegram Mini App `initData` signature per Telegram official WebApp spec.
 */
export async function verifyTelegramInitData(
  initData: string,
  botToken: string
): Promise<{ user?: { id: number; first_name?: string; username?: string } } | null> {
  if (!initData || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');

    const entries: Array<[string, string]> = [];
    params.forEach((v, k) => entries.push([k, v]));
    entries.sort((a, b) => a[0].localeCompare(b[0]));
    const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

    const secretKey = await hmacSha256('WebAppData', botToken);
    const computed = toHex(await hmacSha256(new Uint8Array(secretKey), dataCheckString));
    if (!timingSafeEqual(computed, hash)) return null;

    const userStr = params.get('user');
    return {
      user: userStr ? JSON.parse(userStr) : undefined
    };
  } catch {
    return null;
  }
}

const NEUTRAL_PREFIXES = [
  'edge-docs', 'static-cdn', 'cloud-assets', 'media-cache', 'api-mirror',
  'web-portal', 'status-hub', 'dev-preview', 'fast-pages', 'core-static',
  'build-relay', 'site-mirror', 'cdn-gateway', 'app-router'
];

export function generateNeutralProjectName(): string {
  const prefix = NEUTRAL_PREFIXES[Math.floor(Math.random() * NEUTRAL_PREFIXES.length)];
  const suffix = randomHex(3);
  return `${prefix}-${suffix}`;
}

export function generateSafePath(prefix = 'p'): string {
  return `/${prefix}-${randomHex(4)}`;
}
