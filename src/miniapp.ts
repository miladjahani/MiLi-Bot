import { CF_AUTO_TOKEN_BASE } from './cf-deployer';
import { MILI_LOGO_DATA_URI } from './logo';

/**
 * MiLiOS v3.0 — Single-Page AMOLED Neon Telegram Mini App
 * Zero Emojis | Bilingual FA/EN | Pulsing Neon Buttons | Physics Cursor & Touch Ripples | Synced Browser & Telegram Chrome
 */
export function renderMiniAppHtml(): string {
  return `<!doctype html>
<html lang="fa" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#000000" id="themeMeta">
<title>MiLiOS Cloud Deployer</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap" rel="stylesheet">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
  color-scheme:dark;
  --bg:#000000;--bg2:#040c07;--surface:rgba(6,17,10,.90);--surface2:rgba(10,25,16,.94);
  --border:rgba(0,255,102,.18);--border-hi:rgba(0,255,102,.46);
  --text:#eef7f1;--text2:#b8cfc0;--muted:#789482;
  --neon:#00ff66;--cyan:#38bdf8;--danger:#ff4d6d;--warn:#f59e0b;
  --r:18px;--r-sm:12px;--mono:ui-monospace,SFMono-Regular,Menlo,monospace
}
[data-theme="light"]{
  color-scheme:light;
  --bg:#f2f7f4;--bg2:#e5efe9;--surface:rgba(255,255,255,.94);--surface2:rgba(243,249,245,.98);
  --border:rgba(5,150,105,.18);--border-hi:rgba(5,150,105,.46);
  --text:#0a1f13;--text2:#2e4d3a;--muted:#587563;
  --neon:#059669;--cyan:#0284c7
}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{
  min-height:100%;background:var(--bg);color:var(--text);
  font-family:'Vazirmatn',system-ui,sans-serif;font-size:13.5px;line-height:1.6;
  overflow-x:hidden;scrollbar-color:rgba(0,255,102,.32) transparent;scrollbar-width:thin
}
::selection{background:rgba(0,255,102,.28);color:#fff}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-thumb{background:rgba(0,255,102,.32);border-radius:99px}

#bgCanvas{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.75;transition:opacity .3s}
html.gfx-off #bgCanvas,html.gfx-off .cursor-fx{display:none!important}

.cursor-dot{
  position:fixed;width:7px;height:7px;border-radius:50%;background:var(--neon);
  box-shadow:0 0 12px var(--neon);pointer-events:none;z-index:9999;transform:translate(-50%,-50%);opacity:0
}
.cursor-ring{
  position:fixed;width:30px;height:30px;border-radius:50%;border:1.5px solid rgba(0,255,102,.45);
  pointer-events:none;z-index:9998;transform:translate(-50%,-50%);opacity:0
}
@media(pointer:coarse){.cursor-dot,.cursor-ring{display:none!important}}
.ripple{
  position:fixed;width:14px;height:14px;border-radius:50%;border:1.5px solid var(--neon);
  pointer-events:none;z-index:9997;transform:translate(-50%,-50%) scale(.4);opacity:.9;
  animation:rip .52s cubic-bezier(.16,1,.3,1) forwards
}
@keyframes rip{to{transform:translate(-50%,-50%) scale(4.6);opacity:0}}

.wrap{position:relative;z-index:2;max-width:480px;margin:0 auto;padding:12px 12px 32px;display:flex;flex-direction:column;gap:14px}

/* Glass AMOLED Header — Zero Borders on Icon Buttons */
.topbar{
  position:sticky;top:8px;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:10px 14px;border-radius:var(--r);background:rgba(2,10,5,.86);
  backdrop-filter:blur(18px);border:1px solid var(--border)
}
[data-theme="light"] .topbar{background:rgba(255,255,255,.90)}
.brand{display:flex;align-items:center;gap:10px}
.brand img{width:34px;height:34px;border-radius:10px;object-fit:cover;box-shadow:0 0 14px rgba(0,255,102,.28)}
.brand-t{display:flex;flex-direction:column;line-height:1.2}
.brand-t b{font-size:14.5px;font-weight:700}
.brand-t span{font-size:11px;color:var(--neon);font-family:var(--mono)}
.hdr-acts{display:flex;align-items:center;gap:2px}
.hdr-ico{
  width:34px;height:34px;border:none!important;background:transparent!important;box-shadow:none!important;
  color:var(--text2);border-radius:10px;display:inline-flex;align-items:center;justify-content:center;
  cursor:pointer;text-decoration:none;transition:color .18s,transform .18s,filter .18s
}
.hdr-ico svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8}
.hdr-ico:hover{color:var(--neon);transform:translateY(-1px);filter:drop-shadow(0 0 8px rgba(0,255,102,.55))}
.hdr-ico:active{transform:scale(.9)}
.lang-txt{font-size:11px;font-weight:700;font-family:var(--mono);color:var(--neon)}

/* Interactive Tilt Cards */
.card{
  background:var(--surface);border:1px solid var(--border);border-radius:var(--r);
  padding:16px;display:flex;flex-direction:column;gap:12px;
  backdrop-filter:blur(18px);transition:border-color .22s,transform .22s ease;
  will-change:transform
}
.card:hover{border-color:var(--border-hi)}
.sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sec-title{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:var(--text)}
.sec-title svg{width:17px;height:17px;stroke:var(--neon);fill:none;stroke-width:1.8}
.badge{
  padding:3px 9px;border-radius:99px;font-size:11px;font-weight:700;font-family:var(--mono);
  background:rgba(0,255,102,.12);border:1px solid rgba(0,255,102,.32);color:var(--neon)
}

@keyframes neonPulse{
  0%,100%{box-shadow:0 0 10px rgba(0,255,102,.34),inset 0 0 0 1px rgba(0,255,102,.55)}
  50%{box-shadow:0 0 22px rgba(0,255,102,.72),inset 0 0 0 1px rgba(0,255,102,.92)}
}
@keyframes cyanPulse{
  0%,100%{box-shadow:0 0 10px rgba(56,189,248,.32),inset 0 0 0 1px rgba(56,189,248,.55)}
  50%{box-shadow:0 0 22px rgba(56,189,248,.70),inset 0 0 0 1px rgba(56,189,248,.92)}
}

.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;
  height:42px;padding:0 14px;border-radius:var(--r-sm);
  border:1px solid var(--border);background:var(--surface2);color:var(--text);
  font-family:inherit;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer;
  transition:transform .16s,border-color .18s,background .18s
}
.btn svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;flex-shrink:0}
.btn:active{transform:scale(.96)}
.btn:disabled{opacity:.55;pointer-events:none}
.btn-prim{
  background:linear-gradient(135deg,rgba(0,255,102,.22),rgba(16,185,129,.18));
  border-color:rgba(0,255,102,.65);color:var(--text);animation:neonPulse 2.4s ease-in-out infinite
}
[data-theme="light"] .btn-prim{background:#059669;color:#fff;border-color:#059669}
.btn-cyan{
  background:linear-gradient(135deg,rgba(56,189,248,.22),rgba(2,132,199,.18));
  border-color:rgba(56,189,248,.65);color:var(--text);animation:cyanPulse 2.4s ease-in-out infinite
}
.btn-sm{height:36px;font-size:12px;width:auto;padding:0 12px}

.row{display:flex;gap:8px;align-items:center}
input,select{
  width:100%;height:42px;padding:0 12px;border-radius:var(--r-sm);
  border:1px solid var(--border);background:var(--bg2);color:var(--text);
  font-family:var(--mono);font-size:12.5px;outline:none;transition:border-color .18s,box-shadow .18s
}
select{font-family:'Vazirmatn',system-ui,sans-serif}
input:focus,select:focus{border-color:var(--neon);box-shadow:0 0 0 3px rgba(0,255,102,.14)}

.seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:4px;border-radius:14px;background:var(--bg2);border:1px solid var(--border)}
.seg button{
  height:36px;border:none;border-radius:10px;background:transparent;color:var(--muted);
  font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;transition:.2s
}
.seg button.on{background:rgba(0,255,102,.18);color:var(--neon);box-shadow:inset 0 0 0 1px rgba(0,255,102,.45)}

.pills{display:flex;flex-wrap:wrap;gap:8px}
.pill-t{
  padding:6px 11px;border-radius:99px;border:1px solid var(--border);background:var(--bg2);
  color:var(--muted);font-size:12px;font-weight:600;cursor:pointer;transition:.18s
}
.pill-t.on{border-color:var(--neon);color:var(--neon);background:rgba(0,255,102,.12)}

.acc-box{
  display:none;align-items:center;justify-content:space-between;gap:8px;
  padding:9px 12px;border-radius:var(--r-sm);background:rgba(0,255,102,.08);
  border:1px solid rgba(0,255,102,.32);font-size:12px
}
.acc-box.show{display:flex}

.log{
  display:none;flex-direction:column;gap:6px;padding:12px;border-radius:var(--r-sm);
  background:var(--bg2);border:1px solid var(--border);font-size:12px;font-family:var(--mono);direction:ltr;text-align:left
}
.log.show{display:flex}
.st-ok{color:var(--neon)}.st-warn{color:var(--warn)}.st-fail{color:var(--danger)}
.res-link{
  display:block;margin-top:8px;padding:10px 12px;border-radius:10px;text-align:center;
  background:rgba(0,255,102,.14);border:1px solid var(--neon);color:var(--text);
  text-decoration:none;font-family:'Vazirmatn',sans-serif;font-weight:700;word-break:break-all
}

/* Fluid Liquid-Morph Modal */
.modal-bg{
  position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;
  background:rgba(0,0,0,.76);backdrop-filter:blur(10px);opacity:0;pointer-events:none;transition:opacity .25s
}
.modal-bg.open{opacity:1;pointer-events:auto}
.modal-card{
  width:min(440px,100%);background:#000000;border:1px solid var(--border-hi);border-radius:22px;
  padding:18px;display:flex;flex-direction:column;gap:12px;
  transform:translate(var(--ox,0px),var(--oy,0px)) scale(.18);opacity:0;
  transition:transform .42s cubic-bezier(.22,1.24,.36,1),opacity .26s
}
.modal-bg.open .modal-card{transform:translate(0,0) scale(1);opacity:1}

.toast{
  position:fixed;bottom:20px;left:50%;transform:translateX(-50%) translateY(18px);z-index:200;
  padding:9px 16px;border-radius:99px;background:#031209;border:1px solid var(--neon);color:#eef7f1;
  font-size:12px;font-weight:600;opacity:0;pointer-events:none;transition:.24s
}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}

/* Material 3 Expressive (M3E) Tokens, Shape Morphing & Connected Segments */
:root{
  --shape-sm:8px;--shape-md:12px;--shape-xl:26px;--shape-full:999px;
  --m3e-spring-fast:340ms cubic-bezier(.34,1.56,.64,1);
  --m3e-spring:430ms cubic-bezier(.34,1.4,.64,1);
}
.topbar,.card,.modal-card{border-radius:var(--shape-xl)}
.btn{
  border-radius:var(--shape-full);
  transition:transform var(--m3e-spring-fast),border-radius var(--m3e-spring-fast),border-color .16s,background .16s,box-shadow .16s
}
.btn:active{transform:scale(.96);border-radius:var(--shape-md)}
.seg{gap:3px;border-radius:var(--shape-full)}
.seg button{
  border-radius:var(--shape-sm);
  transition:border-radius var(--m3e-spring-fast),background .18s,color .18s,transform var(--m3e-spring-fast)
}
.seg button:first-child{border-start-start-radius:var(--shape-full);border-end-start-radius:var(--shape-full)}
.seg button:last-child{border-start-end-radius:var(--shape-full);border-end-end-radius:var(--shape-full)}
.seg button.on{border-radius:var(--shape-full)}
.seg button:active{border-radius:var(--shape-md);transform:scale(.96)}
.pill-t{border-radius:var(--shape-md);transition:border-radius var(--m3e-spring-fast),border-color .16s,background .16s,color .16s,transform var(--m3e-spring-fast)}
.pill-t.on{border-radius:var(--shape-full)}
.pill-t:active{border-radius:var(--shape-sm);transform:scale(.95)}
.modal-card{transition:transform var(--m3e-spring),opacity .24s cubic-bezier(.2,0,0,1)}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}#bgCanvas{display:none!important}}

</style>
</head>
<body>
<canvas id="bgCanvas"></canvas>
<div class="cursor-dot cursor-fx" id="cursorDot"></div>
<div class="cursor-ring cursor-fx" id="cursorRing"></div>

<div class="wrap">
  <header class="topbar">
    <div class="brand">
      <img src="${MILI_LOGO_DATA_URI}" alt="MiLi">
      <div class="brand-t">
        <b>MiLiOS Deployer</b>
        <span>v3.0 · 100% FREE</span>
      </div>
    </div>
    <div class="hdr-acts">
      <button class="hdr-ico lang-txt" type="button" id="langBtn" onclick="toggleLang()">EN</button>
      <a class="hdr-ico" href="https://t.me/miliconfig" target="_blank" rel="noopener" title="@miliconfig">
        <svg viewBox="0 0 24 24"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
      </a>
      <button class="hdr-ico" type="button" onclick="toggleGfx()" title="Motion FX">
        <svg viewBox="0 0 24 24"><path d="M12 3v18"/><path d="M3 12h18"/><path d="M5.6 5.6l12.8 12.8"/><path d="M18.4 5.6L5.6 18.4"/></svg>
      </button>
      <button class="hdr-ico" type="button" onclick="toggleTheme()" title="Theme">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M2 12h2"/><path d="M20 12h2"/></svg>
      </button>
      <button class="hdr-ico" type="button" onclick="openGuide(event)" title="Guide">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><circle cx="12" cy="8" r="1" fill="currentColor"/></svg>
      </button>
    </div>
  </header>

  <!-- STEP 1: AUTO-TOKEN & VERIFY -->
  <section class="card tilt">
    <div class="sec-head">
      <div class="sec-title">
        <svg viewBox="0 0 24 24"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
        <span data-i18n="s1_title">۱. ساخت خودکار توکن کلودفلر</span>
      </div>
      <span class="badge">7 PERMS</span>
    </div>
    <a class="btn btn-cyan" id="btnAutoToken" href="#" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>
      <span data-i18n="s1_btn">ساخت خودکار توکن کم‌دسترسی کلودفلر</span>
    </a>
    <div class="row">
      <input type="password" id="cfToken" placeholder="Cloudflare API Token..." autocomplete="off">
      <button class="btn btn-sm btn-prim" type="button" id="btnVerify" data-i18n="verify">تأیید</button>
    </div>
    <div class="acc-box" id="accPill">
      <b id="accName">—</b>
      <span id="accSub" style="font-family:var(--mono);color:var(--neon)">—</span>
    </div>
  </section>

  <!-- STEP 2: TOKEN-ONLY DEPLOY -->
  <section class="card tilt">
    <div class="sec-head">
      <div class="sec-title">
        <svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/></svg>
        <span data-i18n="s2_title">۲. استقرار تک‌کلیکه پنل MiLiOS</span>
      </div>
      <span class="badge">TOKEN ONLY</span>
    </div>
    <div class="seg">
      <button type="button" id="tWorker" class="on">Cloudflare Workers</button>
      <button type="button" id="tPages">Cloudflare Pages</button>
    </div>
    <div class="pills">
      <button type="button" class="pill-t on" id="pD1">D1 Database</button>
      <button type="button" class="pill-t on" id="pProxy">ProxyIP Pool</button>
      <button type="button" class="pill-t on" id="pSmart">Smart Placement</button>
    </div>
    <button class="btn btn-prim" type="button" id="btnDeploy">
      <svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>
      <span data-i18n="s2_btn">استقرار خودکار پنل MiLiOS v4.0</span>
    </button>
    <div class="log" id="deployLog"></div>
  </section>

  <!-- STEP 3: IN-PLACE PANEL UPDATER & DOCTOR -->
  <section class="card tilt">
    <div class="sec-head">
      <div class="sec-title">
        <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
        <span data-i18n="s3_title">۳. آپدیت پنل و تست سلامت</span>
      </div>
      <button class="btn btn-sm" type="button" id="btnLoadProjs" data-i18n="load_list">لیست پروژه‌ها</button>
    </div>
    <select id="projSelect"><option value="">—</option></select>
    <div class="row">
      <button class="btn btn-prim" type="button" id="btnUpdate" data-i18n="s3_upd">آپدیت هسته پنل</button>
      <button class="btn" type="button" id="btnDoctor" data-i18n="s3_doc">تست سلامت ۱۱۰۱</button>
    </div>
    <div class="log" id="updateLog"></div>
  </section>
</div>

<!-- FLUID LIQUID GUIDE MODAL -->
<div class="modal-bg" id="guideModal" onclick="if(event.target.id==='guideModal')closeGuide()">
  <div class="modal-card">
    <div class="sec-head">
      <div class="sec-title">
        <svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3z"/></svg>
        <span data-i18n="g_title">راهنمای سریع MiLiOS</span>
      </div>
      <button class="hdr-ico" type="button" onclick="closeGuide()">
        <svg viewBox="0 0 24 24"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
      </button>
    </div>
    <p style="font-size:12.5px;color:var(--text2)" data-i18n="g_body">۱. روی دکمه ساخت خودکار توکن بزنید و در صفحه کلودفلر Continue to summary و Create Token را بزنید. ۲. توکن را اینجا وارد و تأیید کنید. ۳. بدون نیاز به Account ID، پنل خود را با یک کلیک مستقر یا آپدیت کنید.</p>
    <a class="btn btn-cyan" href="https://t.me/miliconfig" target="_blank" rel="noopener">@miliconfig</a>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready(); tg.expand();
  try { tg.setHeaderColor('#000000'); tg.setBackgroundColor('#000000'); } catch {}
}
function haptic(){ try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); } catch {} }

const CF_BASE = ${JSON.stringify(CF_AUTO_TOKEN_BASE)};
document.getElementById('btnAutoToken').href = CF_BASE + '&name=' + encodeURIComponent('MiLiOS-' + Math.random().toString(36).slice(2, 7).toUpperCase());

const I18N = {
  fa: {
    s1_title:'۱. ساخت خودکار توکن کلودفلر', s1_btn:'ساخت خودکار توکن کم‌دسترسی کلودفلر', verify:'تأیید',
    s2_title:'۲. استقرار تک‌کلیکه پنل MiLiOS', s2_btn:'استقرار خودکار پنل MiLiOS v4.0',
    s3_title:'۳. آپدیت پنل و تست سلامت', load_list:'لیست پروژه‌ها', s3_upd:'آپدیت هسته پنل', s3_doc:'تست سلامت ۱۱۰۱',
    g_title:'راهنمای سریع MiLiOS',
    g_body:'۱. روی دکمه ساخت خودکار توکن بزنید و در کلودفلر Create Token را بزنید. ۲. توکن را اینجا وارد و تأیید کنید. ۳. بدون نیاز به Account ID پنل خود را مستقر یا آپدیت کنید.'
  },
  en: {
    s1_title:'1. Auto-Generate Cloudflare Token', s1_btn:'Generate Minimal-Scope CF Token', verify:'Verify',
    s2_title:'2. One-Click MiLiOS Deploy', s2_btn:'Deploy MiLiOS v4.0 Panel',
    s3_title:'3. Panel Updater & Health Doctor', load_list:'Load Projects', s3_upd:'Update Panel Core', s3_doc:'Run 1101 Doctor',
    g_title:'MiLiOS Quick Guide',
    g_body:'1. Tap Generate Token and click Create Token in Cloudflare. 2. Paste and verify your token here. 3. Deploy or update your panel in one tap with zero manual Account ID.'
  }
};
let LANG = localStorage.getItem('mili_mini_lang') || 'fa';
function applyLang(){
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'fa' ? 'rtl' : 'ltr';
  document.getElementById('langBtn').textContent = LANG === 'fa' ? 'EN' : 'FA';
  document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.getAttribute('data-i18n'); if (I18N[LANG][k]) el.textContent = I18N[LANG][k]; });
}
function toggleLang(){ haptic(); LANG = LANG === 'fa' ? 'en' : 'fa'; localStorage.setItem('mili_mini_lang', LANG); applyLang(); }
applyLang();

function toast(m){
  const el = document.getElementById('toast'); el.textContent = m; el.classList.add('show');
  clearTimeout(window.__t); window.__t = setTimeout(() => el.classList.remove('show'), 2300);
}
function toggleTheme(){
  haptic();
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  const bg = next === 'dark' ? '#000000' : '#f2f7f4';
  document.getElementById('themeMeta').setAttribute('content', bg);
  try { tg && tg.setHeaderColor(bg); tg && tg.setBackgroundColor(bg); } catch {}
}
function toggleGfx(){ haptic(); document.documentElement.classList.toggle('gfx-off'); }

function openGuide(ev){
  haptic();
  const bg = document.getElementById('guideModal');
  const card = bg.querySelector('.modal-card');
  if (ev && ev.currentTarget) {
    const r = ev.currentTarget.getBoundingClientRect();
    card.style.setProperty('--ox', Math.round(r.left + r.width/2 - innerWidth/2) + 'px');
    card.style.setProperty('--oy', Math.round(r.top + r.height/2 - innerHeight/2) + 'px');
  }
  requestAnimationFrame(() => bg.classList.add('open'));
}
function closeGuide(){ document.getElementById('guideModal').classList.remove('open'); }

const headers = () => ({ 'Content-Type': 'application/json', 'X-Telegram-Init-Data': (tg && tg.initData) || '' });
let target = 'worker', optD1 = true, optProxy = true, optSmart = true;
document.getElementById('tWorker').onclick = () => { haptic(); target = 'worker'; document.getElementById('tWorker').classList.add('on'); document.getElementById('tPages').classList.remove('on'); };
document.getElementById('tPages').onclick = () => { haptic(); target = 'pages'; document.getElementById('tPages').classList.add('on'); document.getElementById('tWorker').classList.remove('on'); };
function bindPill(id, get, set){ const el = document.getElementById(id); el.onclick = () => { haptic(); set(!get()); el.classList.toggle('on', get()); }; }
bindPill('pD1', () => optD1, v => optD1 = v);
bindPill('pProxy', () => optProxy, v => optProxy = v);
bindPill('pSmart', () => optSmart, v => optSmart = v);

const tokenInput = document.getElementById('cfToken');
tokenInput.value = sessionStorage.getItem('mili_cf_token') || '';
tokenInput.addEventListener('input', () => sessionStorage.setItem('mili_cf_token', tokenInput.value.trim()));

async function verifyToken(){
  haptic();
  const cfApiToken = tokenInput.value.trim();
  if (!cfApiToken) return toast(LANG === 'fa' ? 'ابتدا توکن را وارد کنید' : 'Enter token first');
  const res = await fetch('/api/miniapp/verify-cf', { method: 'POST', headers: headers(), body: JSON.stringify({ cfApiToken }) });
  const j = await res.json();
  const pill = document.getElementById('accPill');
  if (j.ok) {
    document.getElementById('accName').textContent = j.accountName || 'Verified';
    document.getElementById('accSub').textContent = j.subdomain ? j.subdomain + '.workers.dev' : (j.accountId || '').slice(0, 8);
    pill.classList.add('show');
    loadProjects(true);
    toast(LANG === 'fa' ? 'توکن تأیید شد' : 'Token verified');
  } else {
    pill.classList.remove('show');
    toast(j.error || 'Invalid token');
  }
}
document.getElementById('btnVerify').onclick = verifyToken;

async function loadProjects(silent){
  const cfApiToken = tokenInput.value.trim();
  if (!cfApiToken) { if (!silent) toast('Enter token first'); return; }
  const sel = document.getElementById('projSelect');
  sel.innerHTML = '<option value="">Loading...</option>';
  const res = await fetch('/api/miniapp/list-cf', { method: 'POST', headers: headers(), body: JSON.stringify({ cfApiToken }) });
  const j = await res.json();
  if (!j.ok) { sel.innerHTML = '<option value="">Error</option>'; return; }
  const all = [...(j.workers || []), ...(j.pages || [])];
  sel.innerHTML = all.length
    ? all.map(p => '<option value="' + p.target + '|' + p.name + '|' + p.url + '">[' + p.target.toUpperCase() + '] ' + p.name + '</option>').join('')
    : '<option value="">No projects found</option>';
}
document.getElementById('btnLoadProjs').onclick = () => { haptic(); loadProjects(false); };

document.getElementById('btnDeploy').onclick = async () => {
  haptic();
  const cfApiToken = tokenInput.value.trim();
  if (!cfApiToken) return toast('Enter Cloudflare API token');
  const btn = document.getElementById('btnDeploy');
  const log = document.getElementById('deployLog');
  btn.disabled = true; log.className = 'log show';
  log.innerHTML = 'Deploying MiLiOS v4.0 to Cloudflare Edge...';
  try {
    const res = await fetch('/api/miniapp/deploy', {
      method: 'POST', headers: headers(),
      body: JSON.stringify({ cfApiToken, target, enableD1: optD1, seedProxyIps: optProxy, smartPlacement: optSmart })
    });
    const j = await res.json();
    const lines = (j.steps || []).map(s => '<div class="st-' + s.status + '">[' + s.status.toUpperCase() + '] ' + s.step + ': ' + s.detail + '</div>').join('');
    if (j.ok) {
      log.innerHTML = lines + '<a class="res-link" href="' + j.panelUrl + '" target="_blank">Open MiLiOS Panel<br>' + j.panelUrl + '</a>';
      loadProjects(true);
    } else {
      log.innerHTML = lines + '<div class="st-fail">Error: ' + (j.error || 'Failed') + '</div>';
    }
  } catch { log.innerHTML = '<div class="st-fail">Network error</div>'; }
  finally { btn.disabled = false; }
};

document.getElementById('btnUpdate').onclick = async () => {
  haptic();
  const cfApiToken = tokenInput.value.trim();
  const val = document.getElementById('projSelect').value;
  if (!cfApiToken || !val) return toast('Select a project first');
  const [t, name] = val.split('|');
  const log = document.getElementById('updateLog');
  log.className = 'log show'; log.innerHTML = 'Updating ' + name + '...';
  const res = await fetch('/api/miniapp/update', {
    method: 'POST', headers: headers(),
    body: JSON.stringify({ cfApiToken, target: t, projectName: name })
  });
  const j = await res.json();
  const lines = (j.steps || []).map(s => '<div class="st-' + s.status + '">[' + s.status.toUpperCase() + '] ' + s.step + ': ' + s.detail + '</div>').join('');
  log.innerHTML = j.ok
    ? lines + '<div class="st-ok" style="margin-top:4px;font-weight:700">Updated (' + j.sizeKb + ' KB)</div>'
    : lines + '<div class="st-fail">Error: ' + (j.error || 'Failed') + '</div>';
};

document.getElementById('btnDoctor').onclick = async () => {
  haptic();
  const val = document.getElementById('projSelect').value;
  const url = (val && val.split('|')[2]) || prompt('Panel URL:');
  if (!url) return;
  const log = document.getElementById('updateLog');
  log.className = 'log show'; log.innerHTML = 'Running 1101 health check...';
  const res = await fetch('/api/miniapp/doctor', { method: 'POST', headers: headers(), body: JSON.stringify({ url }) });
  const j = await res.json();
  log.innerHTML = '<div class="' + (j.ok ? 'st-ok' : 'st-fail') + '">' + j.diagnosis + '</div>';
};

/* Neon Wave Canvas + Physics Cursor + Touch Ripple + Subtle 3D Card Tilt */
(function(){
  const c = document.getElementById('bgCanvas'), ctx = c.getContext('2d');
  let w = 0, h = 0, t = 0;
  function resize(){ w = c.width = innerWidth; h = c.height = innerHeight; }
  resize(); addEventListener('resize', resize);
  const pts = Array.from({length: 22}, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random()-.5)*.0006, vy: (Math.random()-.5)*.0006 }));
  function draw(){
    if (!document.documentElement.classList.contains('gfx-off')) {
      ctx.clearRect(0, 0, w, h); t += 0.015;
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      ctx.strokeStyle = isLight ? 'rgba(5,150,105,0.14)' : 'rgba(0,255,102,0.15)';
      ctx.lineWidth = 1;
      for (let r = 0; r < 7; r++) {
        ctx.beginPath();
        const by = h * 0.22 + (r / 7) * h * 0.72;
        for (let x = 0; x <= w; x += 26) {
          const y = by + Math.sin(x * 0.01 + t + r * 0.7) * 16;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = isLight ? 'rgba(2,132,199,0.35)' : 'rgba(56,189,248,0.45)';
      pts.forEach(p => {
        p.x = (p.x + p.vx + 1) % 1; p.y = (p.y + p.vy + 1) % 1;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 1.8, 0, Math.PI * 2); ctx.fill();
      });
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  const dot = document.getElementById('cursorDot'), ring = document.getElementById('cursorRing');
  if (dot && ring && matchMedia('(pointer:fine)').matches) {
    let mx = -99, my = -99, rx = -99, ry = -99;
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.opacity = '1'; ring.style.opacity = '1';
      dot.style.left = mx + 'px'; dot.style.top = my + 'px';
    });
    (function loop(){ rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; requestAnimationFrame(loop); })();
  }
  addEventListener('pointerdown', e => {
    if (document.documentElement.classList.contains('gfx-off')) return;
    const r = document.createElement('span'); r.className = 'ripple';
    r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 540);
  });
  document.querySelectorAll('.tilt').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (document.documentElement.classList.contains('gfx-off')) return;
      const b = card.getBoundingClientRect();
      const dx = (e.clientX - b.left) / b.width - 0.5;
      const dy = (e.clientY - b.top) / b.height - 0.5;
      card.style.transform = 'perspective(700px) rotateX(' + (-dy * 4).toFixed(2) + 'deg) rotateY(' + (dx * 4).toFixed(2) + 'deg)';
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
})();
</script>
</body></html>`;
}
