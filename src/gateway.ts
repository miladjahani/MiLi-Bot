import type { Env } from './types';
import { getBotSetting } from './storage';

/**
 * Parses a comma/newline/space-separated list of gateway base URLs.
 * Supports Netlify Edge Functions, Vercel Edge, or custom domains.
 */
export function parseGatewayPool(raw?: string | null): string[] {
  if (!raw) return [];
  const parts = raw
    .split(/[\r\n,\s]+/)
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of parts) {
    try {
      const u = new URL(item.startsWith('http') ? item : `https://${item}`);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') continue;
      const clean = `${u.origin}${u.pathname === '/' ? '' : u.pathname.replace(/\/+$/, '')}`;
      if (!seen.has(clean)) {
        seen.add(clean);
        out.push(clean);
      }
    } catch {
      // skip invalid URL entries
    }
  }
  return out;
}

/**
 * Resolves the active Multi-Gateway pool:
 * 1) Admin D1/KV setting `gateway_urls` (editable live from Mini App)
 * 2) Environment variable `env.GATEWAY_URL`
 */
export async function getEffectiveGatewayPool(env: Env): Promise<string[]> {
  try {
    const saved = (await getBotSetting(env, 'gateway_urls')).trim();
    if (saved === 'off' || saved === 'none') return [];
    if (saved) {
      const parsed = parseGatewayPool(saved);
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage read errors and fall back to env
  }
  return parseGatewayPool(env.GATEWAY_URL);
}

/**
 * Deterministic FNV-1a hash so the same user panel always maps to the same
 * gateway in the pool, spreading thousands of users evenly across gateways.
 */
function pickGateway(hostKey: string, pool: string[]): string {
  if (pool.length === 1) return pool[0];
  let hash = 2166136261;
  for (let i = 0; i < hostKey.length; i++) {
    hash ^= hostKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return pool[(hash >>> 0) % pool.length];
}

/**
 * Converts a Cloudflare Pages or Workers URL into an unfiltered MiLi-Gateway URL:
 *   https://my-app.pages.dev/path         -> https://<gw>/p/my-app/path
 *   https://my-app.acc.workers.dev/path   -> https://<gw>/w/my-app.acc/path
 * Falls back cleanly to rawUrl when no gateway is configured or for custom domains.
 */
export function toGatewayUrl(rawUrl: string, gateways: string[] | string): string {
  if (!rawUrl) return rawUrl;
  const pool = Array.isArray(gateways) ? gateways : parseGatewayPool(gateways);
  if (pool.length === 0) return rawUrl;

  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.startsWith('/') ? parsed.pathname : `/${parsed.pathname}`;

    if (host.endsWith('.pages.dev')) {
      const sub = host.slice(0, -'.pages.dev'.length);
      if (!sub || sub.includes('.')) return rawUrl;
      const gw = pickGateway(host, pool);
      return `${gw}/p/${sub}${path}${parsed.search}${parsed.hash}`;
    }

    if (host.endsWith('.workers.dev')) {
      const slug = host.slice(0, -'.workers.dev'.length);
      if (!slug || slug.split('.').length !== 2) return rawUrl;
      const gw = pickGateway(host, pool);
      return `${gw}/w/${slug}${path}${parsed.search}${parsed.hash}`;
    }

    return rawUrl;
  } catch {
    return rawUrl;
  }
}
