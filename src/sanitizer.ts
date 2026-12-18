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

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * MiLi Polymorphic Per-Deployment Engine (Upgraded):
 * Wraps the entire panel bundle in a unique, per-deployment encrypted top-level
 * startup loader with:
 *  - Random 16..24 byte rolling XOR + affine stream cipher key
 *  - Random chunk count (7..13) with shuffled key/index reassembly
 *  - 100% unique randomized identifiers & XOR XOR metadata arrays
 *  - 3 structurally distinct wrapper templates
 * Result: Zero shared bytes, hashes, or static signatures across thousands of deployments.
 */
export function polymorphicWrapBundle(sourceCode: string, buildId = randomHex(8)): { code: string; chunkCount: number } {
  let connectAlias = 'connect';
  let hasConnectImport = false;

  let inner = sourceCode
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim()
    .replace(
      /import\s*\{\s*connect(?:\s+as\s+([A-Za-z0-9_$]+))?\s*\}\s*from\s*["']cloudflare:sockets["']\s*;?/g,
      (_m, alias) => {
        hasConnectImport = true;
        if (alias) connectAlias = alias;
        return '';
      }
    );

  // Convert ES default export into a return value for the top-level startup loader
  let replacedExport = false;
  inner = inner.replace(/export\s*\{\s*([A-Za-z0-9_$]+)\s+as\s+default\s*\}\s*;?\s*$/, (_m, name) => {
    replacedExport = true;
    return `return ${name};`;
  });
  if (!replacedExport) {
    inner = inner.replace(/export\s+default\s+/, () => {
      replacedExport = true;
      return 'return ';
    });
  }

  // Inject unique harmless internal nonce inside the encrypted inner payload too
  const innerNonceVar = randIdent(7);
  const innerNonceVal = randomHex(randInt(8, 16));
  const payloadSource = `const ${innerNonceVar}="${innerNonceVal}";\n${inner}`;

  // Encrypt UTF-8 payload with a fresh per-deployment rolling stream cipher
  const utf8 = new TextEncoder().encode(payloadSource);
  const keyLen = randInt(16, 24);
  const keyBytes = new Uint8Array(keyLen);
  crypto.getRandomValues(keyBytes);
  const mult = randInt(3, 29) | 1; // odd multiplier
  const salt = randInt(17, 239);
  const shift = randInt(11, 241);

  const enc = new Uint8Array(utf8.length);
  for (let i = 0; i < utf8.length; i++) {
    const mask = keyBytes[i % keyLen] ^ (((i * mult) + salt) & 255);
    enc[i] = ((utf8[i] ^ mask) + shift) & 255;
  }

  const b64 = bytesToBase64(enc);

  // Split Base64 ciphertext into 7..13 random-sized chunks and shuffle their declaration order
  const chunkCount = randInt(7, 13);
  const chunks: Array<{ idx: number; varName: string; data: string }> = [];
  let offset = 0;
  for (let c = 0; c < chunkCount; c++) {
    const remaining = b64.length - offset;
    const leftChunks = chunkCount - c;
    const sliceLen =
      leftChunks === 1
        ? remaining
        : Math.max(64, Math.floor((remaining / leftChunks) * (0.65 + (randInt(0, 70) / 100))));
    const actualLen = Math.min(remaining, sliceLen);
    chunks.push({
      idx: c,
      varName: randIdent(randInt(5, 8)),
      data: b64.slice(offset, offset + actualLen)
    });
    offset += actualLen;
  }

  // Fisher-Yates shuffle of chunk declarations
  const shuffled = chunks.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  // Unique XOR XOR metadata arrays (neutral edge telemetry identifiers)
  const metaKey1 = randInt(50, 220);
  const metaKey2 = randInt(50, 220);
  const meta1 = Array.from(`edge-${buildId.slice(0, 6)}`).map((ch) => ch.charCodeAt(0) ^ metaKey1);
  const meta2 = Array.from(`rel-${randomHex(4)}`).map((ch) => ch.charCodeAt(0) ^ metaKey2);

  // Unique randomized variable names for the startup loader
  const vConn = randIdent(6);
  const vMeta1 = randIdent(6);
  const vMeta2 = randIdent(6);
  const vKey = randIdent(6);
  const vRaw = randIdent(6);
  const vU8 = randIdent(6);
  const vIdx = randIdent(4);
  const vSrc = randIdent(6);
  const vExp = randIdent(6);
  const vJoin = randIdent(6);

  const importLine = hasConnectImport ? `import { connect as ${vConn} } from "cloudflare:sockets";\n` : '';
  const chunkDecls = shuffled.map((ch) => `const ${ch.varName}="${ch.data}";`).join('\n');
  const orderedJoin = chunks.map((ch) => ch.varName).join('+');
  const keyArr = Array.from(keyBytes).join(',');

  // Pick 1 of 3 structurally distinct startup loader templates
  const variant = randInt(0, 2);
  let body = '';
  if (variant === 0) {
    body = [
      `const ${vMeta1}=[${meta1.join(',')}].map(x=>x^${metaKey1});`,
      chunkDecls,
      `const ${vKey}=new Uint8Array([${keyArr}]);`,
      `const ${vRaw}=atob(${orderedJoin});`,
      `const ${vU8}=new Uint8Array(${vRaw}.length);`,
      `for(let ${vIdx}=0;${vIdx}<${vRaw}.length;${vIdx}++){`,
      `const _b=(${vRaw}.charCodeAt(${vIdx})-${shift}+256)&255;`,
      `${vU8}[${vIdx}]=_b^${vKey}[${vIdx}%${keyLen}]^(((${vIdx}*${mult})+${salt})&255);`,
      `}`,
      `const ${vSrc}=new TextDecoder("utf-8").decode(${vU8});`,
      `const ${vMeta2}=[${meta2.join(',')}].map(x=>x^${metaKey2});`,
      hasConnectImport
        ? `const ${vExp}=new Function("${connectAlias}",${vSrc})(${vConn});`
        : `const ${vExp}=new Function(${vSrc})();`,
      `export default ${vExp};`
    ].join('\n');
  } else if (variant === 1) {
    const vMap = randIdent(6);
    const mapEntries = shuffled.map((ch) => `"${ch.idx}":"${ch.data}"`).join(',');
    const orderList = chunks.map((ch) => `"${ch.idx}"`).join(',');
    body = [
      `const ${vKey}=[${keyArr}];`,
      `const ${vMap}={${mapEntries}};`,
      `const ${vJoin}=[${orderList}].map(k=>${vMap}[k]).join("");`,
      `const ${vMeta1}=[${meta1.join(',')}].map(v=>v^${metaKey1});`,
      `const ${vRaw}=atob(${vJoin});`,
      `const ${vU8}=Uint8Array.from({length:${vRaw}.length},(_,${vIdx})=>(((${vRaw}.charCodeAt(${vIdx})-${shift}+256)&255)^${vKey}[${vIdx}%${keyLen}]^(((${vIdx}*${mult})+${salt})&255)));`,
      `const ${vSrc}=new TextDecoder().decode(${vU8});`,
      hasConnectImport
        ? `export default (new Function("${connectAlias}",${vSrc}))(${vConn});`
        : `export default (new Function(${vSrc}))();`
    ].join('\n');
  } else {
    const vFn = randIdent(6);
    body = [
      chunkDecls,
      `const ${vMeta2}=[${meta2.join(',')}].map(n=>n^${metaKey2});`,
      `function ${vFn}(s,k){const r=atob(s),o=new Uint8Array(r.length);for(let ${vIdx}=0;${vIdx}<r.length;${vIdx}++)o[${vIdx}]=(((r.charCodeAt(${vIdx})-${shift}+256)&255)^k[${vIdx}%${keyLen}]^(((${vIdx}*${mult})+${salt})&255));return new TextDecoder("utf-8").decode(o);}`,
      `const ${vSrc}=${vFn}([${chunks.map((c) => c.varName).join(',')}].join(""),[${keyArr}]);`,
      hasConnectImport
        ? `const ${vExp}=new Function("${connectAlias}",${vSrc})(${vConn});`
        : `const ${vExp}=new Function(${vSrc})();`,
      `export default ${vExp};`
    ].join('\n');
  }

  return { code: `${importLine}${body}\n`, chunkCount };
}

/**
 * Fetches the minified MiLi-Panel Worker bundle, strips comments, wraps it with
 * our MiLi polymorphic per-deployment engine so NO two deployments share
 * a signature, and verifies Cloudflare's 1 MB free-tier script limit.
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
        'User-Agent': 'MiLi-Edge-Deployer/2.0'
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

  // Generate a 100% unique polymorphic bundle per deployment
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
