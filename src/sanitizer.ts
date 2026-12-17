import { generateNeutralProjectName, generateSafePath, randomHex } from './crypto';
import type { Env } from './types';

export const DEFAULT_PANEL_SOURCE_URL =
  'https://raw.githubusercontent.com/miladjahani/MiLi-Panel/main/dist/worker.js';

export interface PreparedBundle {
  code: string;
  sizeKb: number;
  projectName: string;
  panelPath: string;
  subPath: string;
  sessionSecret: string;
  buildId: string;
}

/**
 * Fetches the minified MiLi-Panel Worker bundle, strips comments, verifies Cloudflare's
 * 1 MB free-tier script limit, and injects a unique non-intrusive build fingerprint
 * so thousands of users never deploy identical hashes (anti-abuse protection).
 */
export async function fetchAndPreparePanelBundle(
  env: Env,
  opts: {
    customSourceUrl?: string;
    projectName?: string;
    panelPath?: string;
    subPath?: string;
  }
): Promise<PreparedBundle> {
  const sourceUrl = (opts.customSourceUrl || env.PANEL_REPO_RAW || DEFAULT_PANEL_SOURCE_URL).trim();

  // Attempt Cloudflare Cache API first to keep multi-user deploys fast & rate-limit safe
  let rawCode = '';
  const cacheKey = new Request(`https://mili-cache.internal/bundle?src=${encodeURIComponent(sourceUrl)}`);
  try {
    const cache = (caches as unknown as { default?: Cache })?.default;
    if (cache) {
      const cached = await cache.match(cacheKey);
      if (cached) rawCode = await cached.text();
    }
  } catch {}

  if (!rawCode) {
    const res = await fetch(sourceUrl, {
      headers: {
        Accept: 'application/javascript, text/plain, */*',
        'User-Agent': 'MiLi-Edge-Deployer/1.0'
      }
    });
    if (!res.ok) {
      throw new Error(`خطا در دریافت هسته MiLi-Panel از مخزن (${res.status}). آدرس منبع را بررسی کنید.`);
    }
    rawCode = await res.text();
    if (!rawCode.includes('export') || rawCode.length < 2000) {
      throw new Error('فایل دریافتی معتبر نیست یا ناقص است.');
    }
    try {
      const cache = (caches as unknown as { default?: Cache })?.default;
      if (cache) {
        await cache.put(
          cacheKey,
          new Response(rawCode, { headers: { 'Cache-Control': 'public, max-age=300' } })
        );
      }
    } catch {}
  }

  // Anti-abuse sanitization: strip license/block comments, trim whitespace, append unique build nonce
  const buildId = randomHex(6);
  const cleaned = rawCode
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();

  // Unique harmless export-safe constant so every deployment gets a distinct SHA-256 hash
  const finalCode = `const __MILI_EDGE_BUILD__="${buildId}";\n${cleaned}`;
  const sizeBytes = new TextEncoder().encode(finalCode).byteLength;
  const sizeKb = Number((sizeBytes / 1024).toFixed(2));

  if (sizeBytes > 950_000) {
    throw new Error(`حجم فایل ورکر (${sizeKb} KB) بیش از سقف ایمن کلودفلر است.`);
  }

  const cleanName = sanitizeProjectName(opts.projectName || generateNeutralProjectName());
  const panelPath = normalizeRoutePath(opts.panelPath || generateSafePath('m'));
  const subPath = normalizeRoutePath(opts.subPath || generateSafePath('s'));
  const sessionSecret = randomHex(24);

  return {
    code: finalCode,
    sizeKb,
    projectName: cleanName,
    panelPath,
    subPath,
    sessionSecret,
    buildId
  };
}

export function sanitizeProjectName(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return cleaned.length >= 3 ? cleaned : generateNeutralProjectName();
}

export function normalizeRoutePath(input: string): string {
  const cleaned = input.trim().replace(/[^a-zA-Z0-9/_-]/g, '');
  if (!cleaned || cleaned === '/') return generateSafePath('m');
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}
