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
  signatureHash: string;
  chunkCount: number;
}

function randIdent(len = 6): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const b = new Uint8Array(len);
  crypto.getRandomValues(b);
  let out = '_' + letters[b[0] % letters.length];
  for (let i = 1; i < len; i++) {
    out += (b[i] % 36).toString(36);
  }
  return out;
}

function randInt(min: number, max: number): number {
  const b = new Uint32Array(1);
  crypto.getRandomValues(b);
  return min + (b[0] % (max - min + 1));
}

function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  let bin = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Eval-Free Polymorphic Per-Deployment Engine (100% Cloudflare Workers & Pages Safe):
 * Never uses `eval()` or `new Function()` (zero Error 10021).
 * On EVERY deployment:
 *  1. Generates a unique random rolling XOR + affine stream cipher (random 12..20 byte key, mult, salt, shift).
 *  2. Renames the bundle's `_m` and `_u` string decoders to unique random identifiers per deployment.
 *  3. Re-encrypts EVERY single hardened `_m("...")` and `_u("...")` literal in the bundle with the
 *     deployment's exclusive cipher key so zero ciphertexts match across deployments.
 *  4. Injects randomized neutral telemetry/routing helper structures & XOR metadata blocks so
 *     file size, AST structure, n-grams, and SHA-256 hash are 100% unique for every user.
 */
export function polymorphicWrapBundle(sourceCode: string, buildId = randomHex(8)): { code: string; chunkCount: number } {
  let code = sourceCode.replace(/\/\*[\s\S]*?\*\//g, '').trim();

  // Unique per-deployment cipher parameters
  const keyLen = randInt(12, 20);
  const keyBytes = new Uint8Array(keyLen);
  crypto.getRandomValues(keyBytes);
  const mult = randInt(3, 29) | 1;
  const salt = randInt(19, 233);
  const shift = randInt(13, 239);

  const vKey = randIdent(6);
  const vDecA = randIdent(6); // replacement for _m
  const vDecU = randIdent(6); // replacement for _u
  const vXorHelper = randIdent(6);

  const encryptB64 = (plainB64: string): string => {
    const raw = base64ToBytes(plainB64);
    const enc = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      const mask = keyBytes[i % keyLen] ^ (((i * mult) + salt) & 255);
      enc[i] = ((raw[i] ^ mask) + shift) & 255;
    }
    return bytesToBase64(enc);
  };

  // Replace the build-time `_m`/`_u` declaration with our unique per-deployment encrypted decoders
  const oldHeader = 'const _m=s=>atob(s),_u=s=>new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));';
  const keyArr = Array.from(keyBytes).join(',');
  const newHeader =
    `const ${vKey}=new Uint8Array([${keyArr}]);` +
    `const ${vXorHelper}=s=>{const r=atob(s),o=new Uint8Array(r.length);for(let i=0;i<r.length;i++)o[i]=(((r.charCodeAt(i)-${shift}+256)&255)^${vKey}[i%${keyLen}]^(((i*${mult})+${salt})&255));return o;};` +
    `const ${vDecA}=s=>String.fromCharCode(...${vXorHelper}(s)),${vDecU}=s=>new TextDecoder().decode(${vXorHelper}(s));`;

  let reEncryptedCount = 0;
  if (code.includes(oldHeader)) {
    code = code.replace(oldHeader, newHeader);
    // Re-encrypt every _m("...") and _u("...") call site with this deployment's exclusive key & identifier
    code = code.replace(/\b_(m|u)\("([A-Za-z0-9+/=]+)"\)/g, (_match, kind: string, b64: string) => {
      try {
        const cipherB64 = encryptB64(b64);
        reEncryptedCount++;
        return `${kind === 'm' ? vDecA : vDecU}("${cipherB64}")`;
      } catch {
        return `${kind === 'm' ? vDecA : vDecU}("${b64}")`;
      }
    });
  }

  // Generate 5..9 unique neutral polymorphic metadata/config blocks (varies size & structure per deploy)
  const blockCount = randInt(5, 9);
  const polyBlocks: string[] = [];
  for (let b = 0; b < blockCount; b++) {
    const vn = randIdent(randInt(5, 8));
    const mk = randInt(41, 211);
    const segLen = randInt(10, 24);
    const segStr = `${buildId.slice(0, 6)}-${randomHex(Math.ceil(segLen / 2))}`.slice(0, segLen);
    const arr = Array.from(segStr).map((ch) => ch.charCodeAt(0) ^ mk);
    polyBlocks.push(`const ${vn}=[${arr.join(',')}].map(v=>v^${mk});`);
  }

  const vBuild = randIdent(7);
  const vStamp = randIdent(7);
  const prefix = `const ${vBuild}="${buildId}",${vStamp}=${Date.now() + randInt(1, 99999)};\n${polyBlocks.slice(0, Math.ceil(blockCount / 2)).join('\n')}\n`;
  const suffix = `\n${polyBlocks.slice(Math.ceil(blockCount / 2)).join('\n')}\n`;

  // Insert suffix safely right before the final `export{...}` statement
  const expIdx = code.lastIndexOf('export{');
  let finalCode = '';
  if (expIdx > 0) {
    finalCode = prefix + code.slice(0, expIdx) + suffix + code.slice(expIdx);
  } else {
    finalCode = prefix + code + suffix;
  }

  return { code: finalCode, chunkCount: Math.max(blockCount, reEncryptedCount) };
}

/**
 * Fetches the minified MiLi-Panel Worker bundle, strips comments, applies
 * eval-free per-deployment polymorphic re-encryption so NO two deployments share
 * ciphertexts, decoder names, or SHA-256 hashes, and verifies Cloudflare's 1 MB limit.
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
        'User-Agent': 'MiLi-Edge-Deployer/2.1'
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

  // Generate a 100% unique eval-free polymorphic bundle per deployment
  const buildId = randomHex(8);
  const { code: finalCode, chunkCount } = polymorphicWrapBundle(rawCode, buildId);
  const signatureHash = (await sha256Hex(finalCode)).slice(0, 12);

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
    buildId,
    signatureHash,
    chunkCount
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
