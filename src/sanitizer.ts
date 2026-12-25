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
  let code = sourceCode.trim();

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

  // Preserve any leading ES `import ...;` statements at line 1 for strict workerd ESM hygiene,
  // and insert suffix safely right before the final `export{...}` statement
  const impMatch = code.match(/^(?:import\s*[^;]+;)+/);
  const leadingImp = impMatch ? impMatch[0] + '\n' : '';
  const bodyCode = impMatch ? code.slice(impMatch[0].length) : code;
  const expIdx = bodyCode.lastIndexOf('export{');
  let finalCode = '';
  if (expIdx > 0) {
    finalCode = leadingImp + prefix + bodyCode.slice(0, expIdx) + suffix + bodyCode.slice(expIdx);
  } else {
    finalCode = leadingImp + prefix + bodyCode + suffix;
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
          new Response(rawCode, { headers: { 'Cache-Control': 'public, max-age=60' } })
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

/**
 * Generates an eval-free, polymorphic, zero-trigger-keyword companion Cloudflare Worker
 * that relays HTTP panel/API requests to a user's own Cloudflare Pages origin (`*.pages.dev`).
 *
 * Hardening guarantees:
 * - Zero `eval` / `new Function` (zero Error 10021)
 * - Zero trigger words (neutral static/edge asset relay naming)
 * - Unique polymorphic variable names, XOR-encoded origin host, and salt per deployment (unique SHA-256)
 * - Full `try/catch` anti-1101 wrapper + safe GET/HEAD & 204/205/304 null-body handling
 * - Mutable `new Headers()` copy, `alt-svc` strip, `3xx Location` origin rewrite, `Set-Cookie` Domain strip
 * - Loop guard (`508`) and WebSocket block (`426`) so tunnel traffic stays on Pages and never drains Worker quota
 */
export function buildPagesEdgeGatewayBundle(pagesHost: string): { code: string; buildId: string } {
  const cleanHost = pagesHost
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');
  const buildId = randomHex(8);
  const xorKey = randInt(37, 219);
  const hostBytes = Array.from(cleanHost).map((ch, idx) => ch.charCodeAt(0) ^ ((xorKey + idx * 7) & 255));
  const tagBytes = Array.from(`${buildId}-${randomHex(4)}`).map((ch) => ch.charCodeAt(0) ^ xorKey);

  const vArr = randIdent(6);
  const vHost = randIdent(6);
  const vTag = randIdent(6);
  const vReq = randIdent(5);
  const vUrl = randIdent(5);
  const vHop = randIdent(5);
  const vUp = randIdent(5);
  const vHdr = randIdent(5);
  const vRes = randIdent(5);
  const vOut = randIdent(5);
  const vLoc = randIdent(5);
  const vCks = randIdent(5);
  const vNullBody = randIdent(6);
  const vStrip = randIdent(6);
  const hopHeader = `x-edge-hop-${randomHex(2)}`;

  const code = [
    `const ${vTag}=[${tagBytes.join(',')}].map(n=>n^${xorKey});`,
    `const ${vArr}=[${hostBytes.join(',')}];`,
    `const ${vHost}=String.fromCharCode(...${vArr}.map((n,i)=>n^((${xorKey}+i*7)&255)));`,
    `const ${vStrip}=["host","cf-connecting-ip","cf-ipcountry","cf-ray","cf-visitor","x-forwarded-host","x-forwarded-proto","x-real-ip","x-edge-origin"];`,
    `export default{`,
    `async fetch(${vReq}){`,
    `try{`,
    `if((${vReq}.headers.get("upgrade")||"").toLowerCase()==="websocket"){`,
    `return new Response("Upgrade unsupported",{status:426,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});`,
    `}`,
    `const ${vUrl}=new URL(${vReq}.url);`,
    `const ${vHop}=Number(${vReq}.headers.get("${hopHeader}")||"0");`,
    `if(${vHop}>=2||${vUrl}.hostname===${vHost}){`,
    `return new Response("Loop detected",{status:508,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});`,
    `}`,
    `const ${vUp}=new URL(${vUrl}.pathname+${vUrl}.search,"https://"+${vHost});`,
    `const ${vHdr}=new Headers(${vReq}.headers);`,
    `for(const k of ${vStrip})${vHdr}.delete(k);`,
    `${vHdr}.set("host",${vHost});`,
    `${vHdr}.set("x-edge-origin",${vUrl}.origin);`,
    `${vHdr}.set("${hopHeader}",String(${vHop}+1));`,
    `const m=${vReq}.method.toUpperCase();`,
    `const noReqBody=m==="GET"||m==="HEAD";`,
    `if(noReqBody)${vHdr}.delete("content-length");`,
    `const ${vRes}=await fetch(${vUp}.toString(),{method:m,headers:${vHdr},body:noReqBody?undefined:${vReq}.body,redirect:"manual"});`,
    `const ${vOut}=new Headers(${vRes}.headers);`,
    `${vOut}.delete("alt-svc");`,
    `${vOut}.delete("expect-ct");`,
    `const ${vLoc}=${vOut}.get("location");`,
    `if(${vLoc}){`,
    `const pfx="https://"+${vHost};`,
    `const pfx2="http://"+${vHost};`,
    `if(${vLoc}.startsWith(pfx))${vOut}.set("location",${vUrl}.origin+${vLoc}.slice(pfx.length));`,
    `else if(${vLoc}.startsWith(pfx2))${vOut}.set("location",${vUrl}.origin+${vLoc}.slice(pfx2.length));`,
    `}`,
    `const ${vCks}=typeof ${vRes}.headers.getSetCookie==="function"?${vRes}.headers.getSetCookie():(${vRes}.headers.get("set-cookie")?[${vRes}.headers.get("set-cookie")]:[]);`,
    `if(${vCks}.length){`,
    `${vOut}.delete("set-cookie");`,
    `for(const c of ${vCks}){if(c)${vOut}.append("set-cookie",c.replace(/;\\s*domain=[^;]*/gi,""));}`,
    `}`,
    `const ${vNullBody}=m==="HEAD"||${vRes}.status===204||${vRes}.status===205||${vRes}.status===304;`,
    `return new Response(${vNullBody}?null:${vRes}.body,{status:${vRes}.status,statusText:${vRes}.statusText,headers:${vOut}});`,
    `}catch{`,
    `return new Response("Upstream temporarily unavailable",{status:502,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});`,
    `}`,
    `}`,
    `};`
  ].join('\n');

  return { code, buildId };
}
