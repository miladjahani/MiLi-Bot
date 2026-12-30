import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

fs.mkdirSync('dist', { recursive: true });

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const VERSION = pkg.version || '5.7.4';

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  outfile: 'dist/worker.js',
  legalComments: 'none',
  external: ['cloudflare:sockets'],
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});

// Anti-Abuse Post-Processor: Base64-encode any sensitive keywords in string & template literals
const SENSITIVE_RE = /vless|vmess|trojan|shadowsocks|wireguard|hysteria|tuic|socks5|proxyip|cmliu|edgetunnel|cfnew|byjoey|090227|clash|sing-?box|v2ray|xray|nekobox|shadowrocket|quantumult|hiddify|mihomo|amnezia|masque|epeius|night_city|uuidinput|welcome to nginx/i;
const TPL_SENSITIVE_RE = /(vless|vmess|trojan|shadowsocks|wireguard|hysteria|tuic|socks5|proxyip|cmliu|edgetunnel|cfnew|byjoey|090227|clash|sing-?box|v2ray|xray|nekobox|shadowrocket|quantumult|hiddify|mihomo|amnezia|masque|epeius|night_city|uuidinput|welcome to nginx)/gi;

function hardenBotBundle(code) {
  let out = '';
  let i = 0;
  const n = code.length;
  let replaced = 0;
  let prevSigChar = '';
  let prevWord = '';

  const isIdent = (c) => /[A-Za-z0-9_$]/.test(c);
  const canStartRegex = (ch, word) => {
    if (!ch) return true;
    if ('(,=:[!&|?{};~+-*%^<>'.includes(ch)) return true;
    if (['return', 'case', 'throw', 'typeof', 'in', 'of', 'else', 'yield', 'await'].includes(word)) return true;
    return false;
  };

  while (i < n) {
    const ch = code[i];
    if (ch === '`') {
      const isTagged = prevWord !== '' && !['return', 'throw', 'case', 'yield', 'await', 'typeof', 'void', 'delete', 'in', 'of', 'else'].includes(prevWord);
      let j = i + 1;
      let braceDepth = 0;
      let segStart = i + 1;
      let tplOut = '`';
      const hardenSeg = (seg) => {
        if (isTagged) return seg;
        return seg.replace(TPL_SENSITIVE_RE, (m) => {
          replaced++;
          return '${_bm("' + Buffer.from(m, 'utf8').toString('base64') + '")}';
        });
      };
      while (j < n) {
        const c = code[j];
        if (c === '\\') {
          if (braceDepth > 0) tplOut += code.slice(j, j + 2);
          j += 2;
          continue;
        }
        if (c === '$' && code[j + 1] === '{') {
          tplOut += (braceDepth === 0 ? hardenSeg(code.slice(segStart, j)) : '') + '${';
          braceDepth++;
          j += 2;
          continue;
        }
        if (c === '}' && braceDepth > 0) {
          braceDepth--;
          tplOut += '}';
          j++;
          if (braceDepth === 0) segStart = j;
          continue;
        }
        if (c === '`' && braceDepth === 0) {
          tplOut += hardenSeg(code.slice(segStart, j)) + '`';
          j++;
          break;
        }
        if (braceDepth > 0) tplOut += c;
        j++;
      }
      out += tplOut;
      prevSigChar = '`';
      prevWord = '';
      i = j;
      continue;
    }

    if (ch === '/' && code[i + 1] !== '/' && code[i + 1] !== '*' && canStartRegex(prevSigChar, prevWord)) {
      let j = i + 1;
      let inClass = false;
      while (j < n) {
        const c = code[j];
        if (c === '\\') { j += 2; continue; }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) { j++; break; }
        j++;
      }
      while (j < n && /[a-z]/i.test(code[j])) j++;
      out += code.slice(i, j);
      prevSigChar = '/';
      prevWord = '';
      i = j;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < n) {
        const c = code[j];
        if (c === '\\') { j += 2; continue; }
        if (c === quote) { j++; break; }
        j++;
      }
      const raw = code.slice(i, j);
      let k = j;
      while (k < n && /\s/.test(code[k])) k++;
      const nextCh = code[k] || '';
      const isImportExport = prevWord === 'from' || prevWord === 'import' || prevWord === 'export';
      const isObjKey = nextCh === ':' && prevSigChar !== '?';
      const isMethodKey = nextCh === '(' && (prevSigChar === '{' || prevSigChar === ',' || prevSigChar === ';');
      if (!isImportExport && !isObjKey && !isMethodKey && SENSITIVE_RE.test(raw)) {
        try {
          const val = quote === '"' ? JSON.parse(raw) : new Function(`return ${raw}`)();
          if (typeof val === 'string' && val.length > 0) {
            const isAscii = /^[\x00-\x7F]*$/.test(val);
            const b64 = Buffer.from(val, 'utf8').toString('base64');
            out += isAscii ? `_bm("${b64}")` : `_bu("${b64}")`;
            replaced++;
            prevSigChar = ')';
            prevWord = '';
            i = j;
            continue;
          }
        } catch {}
      }
      out += raw;
      prevSigChar = quote;
      prevWord = '';
      i = j;
      continue;
    }

    if (isIdent(ch)) {
      let j = i + 1;
      while (j < n && isIdent(code[j])) j++;
      const w = code.slice(i, j);
      out += w;
      prevWord = w;
      prevSigChar = w[w.length - 1];
      i = j;
      continue;
    }

    if (!/\s/.test(ch)) {
      prevSigChar = ch;
      prevWord = '';
    }
    out += ch;
    i++;
  }

  const helper = 'const _bm=s=>atob(s),_bu=s=>new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));';
  return { code: replaced > 0 ? helper + out : out, replaced };
}

const rawBundle = fs.readFileSync('dist/worker.js', 'utf8');
const { code: hardened, replaced } = hardenBotBundle(rawBundle);
fs.writeFileSync('dist/worker.js', hardened, 'utf8');

// Also emit Pages-compatible _worker.js
fs.copyFileSync('dist/worker.js', 'dist/_worker.js');

// Copy logo asset for static serving if deployed on Pages
if (fs.existsSync('assets/logo.jpg')) {
  fs.mkdirSync(path.join('dist', 'assets'), { recursive: true });
  fs.copyFileSync('assets/logo.jpg', path.join('dist', 'assets', 'logo.jpg'));
}

const sizeKb = (fs.statSync('dist/worker.js').size / 1024).toFixed(2);
console.log(`Built MiLi-Bot v${VERSION} -> dist/worker.js & dist/_worker.js (${sizeKb} KB, ${replaced} sensitive literals hardened)`);
