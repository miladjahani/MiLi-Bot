import { CF_AUTO_TOKEN_BASE } from './cf-deployer';
import { MILI_LOGO_DATA_URI } from './logo';

/**
 * MiLiOS v2.0 — Single-Page (تک‌صفحه) SVG-First Telegram Mini App
 * 100% Free | Auto-Token Generator (unique random name) | Token-Only Deploy (Workers & Pages) | In-Place Panel Updater | 1101 Doctor
 */
export function renderMiniAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>MiLiOS Cloud Deployer</title>
<link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" rel="stylesheet">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
  --bg:#060c0b;--surface:#0c1715;--surface2:#11221f;--border:rgba(45,212,191,.18);
  --text:#e6f4f0;--muted:#7fa098;--accent:#2dd4bf;--accent2:#818cf8;
  --grad:linear-gradient(135deg,#2dd4bf,#818cf8);--danger:#f43f5e;--ok:#10b981;--warn:#f59e0b;
  --r:20px;--mono:ui-monospace,SFMono-Regular,Menlo,monospace
}
[data-theme="light"]{
  --bg:#eef5f3;--surface:#ffffff;--surface2:#f3faf8;--border:rgba(15,118,110,.16);
  --text:#0b1f1c;--muted:#52716a
}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
body{
  font-family:'Vazirmatn',system-ui,sans-serif;background:var(--bg);color:var(--text);
  min-height:100vh;padding:12px 12px 28px;overflow-x:hidden;position:relative
}
#bgCanvas{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.55}
.wrap{position:relative;z-index:2;max-width:460px;margin:0 auto;display:grid;gap:12px}

/* OS Window Frame */
.win{
  background:color-mix(in srgb,var(--surface) 88%,transparent);
  backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
  border:1px solid var(--border);border-radius:var(--r);overflow:hidden;
  box-shadow:0 14px 36px rgba(0,0,0,.35)
}
.win-bar{
  display:flex;align-items:center;justify-content:space-between;
  padding:11px 14px;border-bottom:1px solid var(--border);
  background:rgba(45,212,191,.04)
}
.dots{display:flex;gap:6px}
.dots i{width:9px;height:9px;border-radius:50%;display:block}
.dots i:nth-child(1){background:#ff5f57}.dots i:nth-child(2){background:#febc2e}.dots i:nth-child(3){background:#28c840}
.brand{display:flex;align-items:center;gap:9px}
.brand img{width:30px;height:30px;border-radius:10px;border:1px solid var(--border);object-fit:cover}
.brand b{font-size:14px;letter-spacing:.3px}
.badge{
  font-size:10px;font-weight:700;padding:3px 9px;border-radius:999px;
  background:rgba(16,185,129,.14);color:#34d399;border:1px solid rgba(16,185,129,.3)
}
.top-acts{display:flex;gap:6px}
.ico-btn{
  width:34px;height:34px;border-radius:50%;border:1px solid var(--border);
  background:var(--surface2);color:var(--text);display:grid;place-items:center;cursor:pointer
}
.ico-btn svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

.body{padding:14px;display:grid;gap:12px}
.step-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.step-title{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;color:var(--accent)}
.step-title svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2}

/* Auto-Token Hero Button */
.btn-token{
  display:flex;align-items:center;justify-content:center;gap:9px;width:100%;
  padding:13px 14px;border-radius:14px;border:1px solid rgba(45,212,191,.4);
  background:linear-gradient(135deg,rgba(45,212,191,.16),rgba(129,140,248,.16));
  color:var(--text);font-family:inherit;font-size:13px;font-weight:700;
  text-decoration:none;cursor:pointer;transition:.2s
}
.btn-token:active{transform:scale(.98)}
.btn-token svg{width:18px;height:18px;stroke:var(--accent);fill:none;stroke-width:2}

.inp-wrap{position:relative;display:flex;gap:6px}
input,select{
  width:100%;padding:11px 13px;border-radius:13px;border:1px solid var(--border);
  background:var(--surface2);color:var(--text);font-family:var(--mono);font-size:12px;outline:none
}
input:focus,select:focus{border-color:var(--accent)}
select{font-family:'Vazirmatn',sans-serif}

/* Segmented Target Switch */
.seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:4px;border-radius:14px;background:var(--surface2);border:1px solid var(--border)}
.seg button{
  display:flex;align-items:center;justify-content:center;gap:7px;padding:10px;border-radius:11px;
  border:none;background:transparent;color:var(--muted);font-family:inherit;font-size:12px;font-weight:700;cursor:pointer
}
.seg button.active{background:var(--grad);color:#041210;box-shadow:0 4px 14px rgba(45,212,191,.3)}
.seg button svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2}

/* Toggle Pills */
.pills{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.pill{
  display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 6px;border-radius:11px;
  border:1px solid var(--border);background:var(--surface2);color:var(--muted);font-size:11px;font-weight:700;cursor:pointer
}
.pill.on{border-color:var(--accent);color:var(--accent);background:rgba(45,212,191,.1)}
.pill svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2}

/* Primary & Secondary Action Buttons */
.btn-main{
  width:100%;padding:13px;border-radius:14px;border:none;background:var(--grad);
  color:#041210;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:8px;
  box-shadow:0 8px 22px rgba(45,212,191,.28)
}
.btn-main:disabled{opacity:.5;cursor:not-allowed}
.btn-main svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2.2}

.row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.btn-sec{
  padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface2);
  color:var(--text);font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:6px
}
.btn-sec svg{width:15px;height:15px;stroke:var(--accent);fill:none;stroke-width:2}

/* Live Log & Result Card */
.log{
  display:none;background:var(--surface2);border:1px solid var(--border);border-radius:13px;
  padding:11px;font-size:12px;line-height:1.7
}
.log.show{display:block}
.st-ok{color:var(--ok)}.st-warn{color:var(--warn)}.st-fail{color:var(--danger)}
.res-link{
  display:block;margin-top:8px;padding:10px 12px;border-radius:11px;background:rgba(16,185,129,.12);
  border:1px solid rgba(16,185,129,.35);color:#34d399;text-decoration:none;font-weight:700;
  font-family:var(--mono);font-size:12px;word-break:break-all;text-align:center
}
.hint{font-size:11px;color:var(--muted);text-align:center}
.acc-pill{
  display:none;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:11px;
  background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.3);font-size:11px;color:#34d399
}
.acc-pill.show{display:flex}
.divider{height:1px;background:var(--border);margin:2px 0}
</style>
</head>
<body>
<canvas id="bgCanvas"></canvas>

<div class="wrap">
  <!-- Single-Page MiLiOS Window -->
  <div class="win">
    <div class="win-bar">
      <div class="brand">
        <img src="${MILI_LOGO_DATA_URI}" alt="MiLi">
        <div>
          <b>MiLiOS Deployer</b>
          <div style="font-size:10px;color:var(--muted)">Workers &amp; Pages • 100% Free</div>
        </div>
      </div>
      <div class="top-acts">
        <span class="badge">FREE</span>
        <button class="ico-btn" id="btnBg" title="پس‌زمینه متحرک"><svg viewBox="0 0 24 24"><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4z"/></svg></button>
        <button class="ico-btn" id="btnTheme" title="تم روشن/تاریک"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4"/></svg></button>
      </div>
    </div>

    <div class="body">
      <!-- 1. Auto-Token Generator -->
      <div class="step-row">
        <span class="step-title">
          <svg viewBox="0 0 24 24"><path d="M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
          ۱. توکن کلودفلر (فقط همین توکن!)
        </span>
        <span class="hint" id="randTag"></span>
      </div>

      <a class="btn-token" id="autoTokenLink" href="#" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24"><path d="M12 2v4m0 12v4M4.9 4.9l2.8 2.8m8.6 8.6l2.8 2.8M2 12h4m12 0h4"/></svg>
        ساخت خودکار توکن کلودفلر (با نام رندوم)
      </a>

      <div class="inp-wrap">
        <input id="cfToken" type="password" dir="ltr" placeholder="Cloudflare API Token (cfat_... / User Token)" autocomplete="off">
        <button class="ico-btn" id="btnVerify" title="بررسی توکن" style="width:42px;height:42px;border-radius:12px">
          <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
      </div>
      <div class="acc-pill" id="accPill">
        <span id="accName">اکانت تأیید شد</span>
        <span id="accSub" style="font-family:var(--mono)"></span>
      </div>

      <!-- 2. Target & Options -->
      <div class="seg">
        <button id="tWorker" class="active" type="button">
          <svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          Cloudflare Workers
        </button>
        <button id="tPages" type="button">
          <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/></svg>
          Cloudflare Pages
        </button>
      </div>

      <div class="pills">
        <button class="pill on" id="pD1" type="button"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/></svg>D1 اتمیک</button>
        <button class="pill on" id="pProxy" type="button"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/></svg>ProxyIP</button>
        <button class="pill on" id="pSmart" type="button"><svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>ضد ۱۱۰۱</button>
      </div>

      <button class="btn-main" id="btnDeploy" type="button">
        <svg viewBox="0 0 24 24"><path d="M12 19V5m0 0l-6 6m6-6l6 6"/></svg>
        استقرار آنی پنل جدید MiLiOS
      </button>

      <div class="log" id="deployLog"></div>

      <div class="divider"></div>

      <!-- 3. Update Existing Panel (Same Page) -->
      <div class="step-row">
        <span class="step-title">
          <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><polyline points="21 3 21 8 16 8"/></svg>
          ۲. آپدیت پنل موجود (حفظ D1 و کاربران)
        </span>
      </div>

      <div class="row2">
        <select id="projSelect"><option value="">ابتدا لیست پنل‌ها را بگیرید</option></select>
        <button class="btn-sec" id="btnLoadProjs" type="button">
          <svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/></svg>
          دریافت پنل‌ها
        </button>
      </div>

      <div class="row2">
        <button class="btn-sec" id="btnUpdate" type="button">
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          آپدیت پنل انتخابی
        </button>
        <button class="btn-sec" id="btnDoctor" type="button">
          <svg viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          تست سلامت ۱۱۰۱
        </button>
      </div>

      <div class="log" id="updateLog"></div>
    </div>
  </div>
</div>

<script>
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }

const TOKEN_BASE = ${JSON.stringify(CF_AUTO_TOKEN_BASE)};
function genTokenUrl() {
  const p = ['edge','cloud','node','mili','core','mesh','sync'][Math.floor(Math.random()*7)];
  const r = Math.random().toString(36).slice(2,8);
  const name = p + '-' + r;
  document.getElementById('randTag').textContent = name;
  document.getElementById('autoTokenLink').href = TOKEN_BASE + encodeURIComponent(name);
}
genTokenUrl();
document.getElementById('autoTokenLink').addEventListener('click', () => setTimeout(genTokenUrl, 600));

let target = 'worker', optD1 = true, optProxy = true, optSmart = true, bgOn = true;
const headers = () => ({ 'Content-Type': 'application/json', 'X-Telegram-Init-Data': tg?.initData || '' });

// Theme & Animated Orbital Canvas
document.getElementById('btnTheme').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
};
document.getElementById('btnBg').onclick = () => {
  bgOn = !bgOn;
  document.getElementById('bgCanvas').style.display = bgOn ? 'block' : 'none';
};

// Target & Pills
const setTarget = (t) => {
  target = t;
  document.getElementById('tWorker').classList.toggle('active', t === 'worker');
  document.getElementById('tPages').classList.toggle('active', t === 'pages');
};
document.getElementById('tWorker').onclick = () => setTarget('worker');
document.getElementById('tPages').onclick = () => setTarget('pages');

const bindPill = (id, get, set) => {
  const el = document.getElementById(id);
  el.onclick = () => { const v = !get(); set(v); el.classList.toggle('on', v); };
};
bindPill('pD1', () => optD1, (v) => optD1 = v);
bindPill('pProxy', () => optProxy, (v) => optProxy = v);
bindPill('pSmart', () => optSmart, (v) => optSmart = v);

// Persist token locally in sessionStorage for convenience
const tokenInput = document.getElementById('cfToken');
tokenInput.value = sessionStorage.getItem('mili_cf_token') || '';
tokenInput.addEventListener('input', () => sessionStorage.setItem('mili_cf_token', tokenInput.value.trim()));

async function verifyToken() {
  const cfApiToken = tokenInput.value.trim();
  if (!cfApiToken) return alert('ابتدا توکن کلودفلر را وارد کنید.');
  const res = await fetch('/api/miniapp/verify-cf', { method: 'POST', headers: headers(), body: JSON.stringify({ cfApiToken }) });
  const j = await res.json();
  const pill = document.getElementById('accPill');
  if (j.ok) {
    document.getElementById('accName').textContent = '✓ ' + (j.accountName || 'تأیید شد');
    document.getElementById('accSub').textContent = j.subdomain ? j.subdomain + '.workers.dev' : j.accountId.slice(0,8);
    pill.classList.add('show');
    loadProjects(true);
  } else {
    pill.classList.remove('show');
    alert(j.error || 'توکن نامعتبر است');
  }
}
document.getElementById('btnVerify').onclick = verifyToken;

async function loadProjects(silent) {
  const cfApiToken = tokenInput.value.trim();
  if (!cfApiToken) { if (!silent) alert('ابتدا توکن کلودفلر را وارد کنید.'); return; }
  const sel = document.getElementById('projSelect');
  sel.innerHTML = '<option value="">در حال دریافت...</option>';
  const res = await fetch('/api/miniapp/list-cf', { method: 'POST', headers: headers(), body: JSON.stringify({ cfApiToken }) });
  const j = await res.json();
  if (!j.ok) {
    sel.innerHTML = '<option value="">خطا در دریافت لیست</option>';
    if (!silent) alert(j.error || 'خطا');
    return;
  }
  const all = [...(j.workers || []), ...(j.pages || [])];
  if (!all.length) {
    sel.innerHTML = '<option value="">پروژه‌ای یافت نشد</option>';
    return;
  }
  sel.innerHTML = all.map(p => '<option value="' + p.target + '|' + p.name + '|' + p.url + '">' + (p.target === 'pages' ? '[Pages] ' : '[Worker] ') + p.name + '</option>').join('');
}
document.getElementById('btnLoadProjs').onclick = () => loadProjects(false);

document.getElementById('btnDeploy').onclick = async () => {
  const cfApiToken = tokenInput.value.trim();
  if (!cfApiToken) return alert('لطفاً توکن کلودفلر را وارد کنید یا از دکمه ساخت خودکار بسازید.');
  const btn = document.getElementById('btnDeploy');
  const log = document.getElementById('deployLog');
  btn.disabled = true;
  log.className = 'log show';
  log.innerHTML = 'در حال شناسایی اکانت، ساخت D1 اتمیک و استقرار پنل MiLiOS...';
  try {
    const res = await fetch('/api/miniapp/deploy', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ cfApiToken, target, enableD1: optD1, seedProxyIps: optProxy, smartPlacement: optSmart })
    });
    const j = await res.json();
    const lines = (j.steps || []).map(s => '<div class="st-' + s.status + '">' + (s.status==='ok'?'✓ ':s.status==='warn'?'! ':'× ') + s.step + ': ' + s.detail + '</div>').join('');
    if (j.ok) {
      log.innerHTML = lines + '<a class="res-link" href="' + j.panelUrl + '" target="_blank">ورود به پنل MiLiOS ↗<br>' + j.panelUrl + '</a>';
      loadProjects(true);
    } else {
      log.innerHTML = lines + '<div class="st-fail">خطا: ' + (j.error || 'ناموفق') + '</div>';
    }
  } catch (e) {
    log.innerHTML = '<div class="st-fail">خطای ارتباط با سرور</div>';
  } finally {
    btn.disabled = false;
  }
};

document.getElementById('btnUpdate').onclick = async () => {
  const cfApiToken = tokenInput.value.trim();
  const val = document.getElementById('projSelect').value;
  if (!cfApiToken || !val) return alert('توکن را وارد کرده و یک پروژه از لیست انتخاب کنید.');
  const [t, name] = val.split('|');
  const log = document.getElementById('updateLog');
  log.className = 'log show';
  log.innerHTML = 'در حال آپدیت ' + name + ' به آخرین نسخه MiLiOS...';
  const res = await fetch('/api/miniapp/update', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ cfApiToken, target: t, projectName: name })
  });
  const j = await res.json();
  const lines = (j.steps || []).map(s => '<div class="st-' + s.status + '">' + (s.status==='ok'?'✓ ':'× ') + s.step + ': ' + s.detail + '</div>').join('');
  log.innerHTML = j.ok
    ? lines + '<div class="st-ok" style="margin-top:6px;font-weight:700">✓ آپدیت انجام شد (' + j.sizeKb + ' KB)</div>'
    : lines + '<div class="st-fail">خطا: ' + (j.error || 'ناموفق') + '</div>';
};

document.getElementById('btnDoctor').onclick = async () => {
  const val = document.getElementById('projSelect').value;
  const defaultUrl = val ? val.split('|')[2] : '';
  const url = defaultUrl || prompt('آدرس پنل MiLi را وارد کنید:');
  if (!url) return;
  const log = document.getElementById('updateLog');
  log.className = 'log show';
  log.innerHTML = 'در حال تست سلامت ۱۱۰۱...';
  const res = await fetch('/api/miniapp/doctor', { method: 'POST', headers: headers(), body: JSON.stringify({ url }) });
  const j = await res.json();
  log.innerHTML = '<div class="' + (j.ok ? 'st-ok' : 'st-fail') + '">' + (j.ok ? '✓ ' : '× ') + j.diagnosis + '</div>';
};

// Lightweight Orbital Canvas Animation
(function(){
  const c = document.getElementById('bgCanvas'), ctx = c.getContext('2d');
  let w, h, t = 0;
  function resize(){ w = c.width = innerWidth; h = c.height = innerHeight; }
  resize(); addEventListener('resize', resize);
  const pts = Array.from({length: 26}, () => ({ r: 60 + Math.random()*220, a: Math.random()*6.28, s: (Math.random()-.5)*.005, z: 1 + Math.random()*1.8 }));
  function draw(){
    if (bgOn) {
      ctx.clearRect(0,0,w,h); t += .004;
      const cx = w/2, cy = h*.35;
      ctx.strokeStyle = 'rgba(45,212,191,0.08)';
      [90,165,240].forEach(r => { ctx.beginPath(); ctx.ellipse(cx,cy,r,r*.45,t*.2,0,Math.PI*2); ctx.stroke(); });
      pts.forEach(p => {
        p.a += p.s;
        const x = cx + Math.cos(p.a)*p.r, y = cy + Math.sin(p.a)*p.r*.45;
        ctx.fillStyle = 'rgba(129,140,248,0.45)';
        ctx.beginPath(); ctx.arc(x,y,p.z,0,Math.PI*2); ctx.fill();
      });
    }
    requestAnimationFrame(draw);
  }
  draw();
})();
</script>
</body>
</html>`;
}
