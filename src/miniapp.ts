import { MILI_LOGO_DATA_URI } from './logo';
import { PROXY_REGIONS } from './proxy-data';

/**
 * Android 17 / 18 Material 3 Expressive Telegram Mini App for MiLi-Bot.
 * Follows strict RTL Persian typography (Vazirmatn + JetBrains Mono), 4px scale,
 * 6 dynamic themes, zero emoji-as-icons (clean 18px Lucide SVGs), and Telegram WebApp Haptics.
 */
export function renderMiniAppHtml(): string {
  const regionOptions = PROXY_REGIONS.map(
    (r) => `<option value="${r.code}">${r.code} (${r.count})</option>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl" data-theme="crimson">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1" />
  <title>MiLi — سامانه استقرار کلودفلر</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Vazirmatn:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #0c0c0f;
      --surface: #141419;
      --surface-2: #1c1c24;
      --surface-3: #242430;
      --border: rgba(255, 255, 255, 0.08);
      --border-strong: rgba(255, 255, 255, 0.16);
      --text: #f5f5f7;
      --text-muted: #9b9ba8;
      --accent: #e11d48;
      --accent-soft: rgba(225, 29, 72, 0.16);
      --accent-fg: #ffffff;
      --ok: #22c55e;
      --warn: #f59e0b;
      --danger: #ef4444;
      --radius-sm: 12px;
      --radius-md: 18px;
      --radius-lg: 24px;
      --radius-pill: 999px;
      --ease: cubic-bezier(0.22, 1, 0.36, 1);
    }
    [data-theme="graphite"] { --bg:#0d0e11; --surface:#16181d; --surface-2:#1f222a; --surface-3:#282c36; --accent:#7c8cff; --accent-soft:rgba(124,140,255,0.16); }
    [data-theme="emerald"] { --bg:#090f0d; --surface:#111b17; --surface-2:#182621; --surface-3:#20332c; --accent:#10b981; --accent-soft:rgba(16,185,129,0.16); }
    [data-theme="cobalt"] { --bg:#090d16; --surface:#111827; --surface-2:#1a2438; --surface-3:#23304a; --accent:#3b82f6; --accent-soft:rgba(59,130,246,0.16); }
    [data-theme="warm-light"] {
      --bg:#f5f3ef; --surface:#ffffff; --surface-2:#edeae4; --surface-3:#e3dfd6;
      --border:rgba(15,15,20,0.08); --border-strong:rgba(15,15,20,0.16);
      --text:#16161a; --text-muted:#5f606c; --accent:#be123c; --accent-soft:rgba(190,18,60,0.12);
    }
    [data-theme="pure-light"] {
      --bg:#f7f8fa; --surface:#ffffff; --surface-2:#eef0f4; --surface-3:#e2e6ee;
      --border:rgba(15,23,42,0.08); --border-strong:rgba(15,23,42,0.16);
      --text:#0f172a; --text-muted:#526074; --accent:#2563eb; --accent-soft:rgba(37,99,235,0.12);
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0; padding: 0; background: var(--bg); color: var(--text);
      font-family: 'Vazirmatn', system-ui, sans-serif;
      font-size: 14px; line-height: 1.65; letter-spacing: 0;
      min-height: 100dvh; overflow-x: hidden;
    }
    .mono { font-family: 'JetBrains Mono', monospace; direction: ltr; unicode-bidi: isolate; }
    .app-shell { max-width: 680px; margin: 0 auto; padding: 12px 14px 96px; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 10px 14px; margin-bottom: 14px;
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
      position: sticky; top: 8px; z-index: 20;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand img { width: 36px; height: 36px; border-radius: 11px; object-fit: cover; border: 1px solid var(--border-strong); }
    .brand-title { font-size: 16px; font-weight: 700; line-height: 1.25; }
    .brand-sub { font-size: 11px; color: var(--text-muted); }
    .theme-pills { display: flex; gap: 6px; }
    .swatch {
      width: 18px; height: 18px; border-radius: 50%; border: 2px solid transparent; cursor: pointer;
      transition: transform 0.2s var(--ease), border-color 0.2s var(--ease);
    }
    .swatch.active { border-color: var(--text); transform: scale(1.12); }

    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius-lg); padding: 16px; margin-bottom: 12px;
    }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
    .card-title { font-size: 15px; font-weight: 700; margin: 0; }
    .muted { color: var(--text-muted); font-size: 12px; }

    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
    .kpi {
      background: var(--surface-2); border: 1px solid var(--border);
      border-radius: var(--radius-md); padding: 12px;
    }
    .kpi-val { font-size: 18px; font-weight: 700; line-height: 1.2; }
    .kpi-lbl { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

    .action-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .action-btn {
      display: flex; align-items: center; gap: 10px; padding: 13px 14px;
      background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius-md);
      color: var(--text); font-family: inherit; font-size: 13px; font-weight: 600;
      cursor: pointer; text-align: start; transition: background 0.18s var(--ease), transform 0.15s var(--ease);
    }
    .action-btn:active { transform: scale(0.98); }
    .action-btn.primary { background: var(--accent); color: var(--accent-fg); border-color: transparent; }
    .icon-box {
      width: 32px; height: 32px; border-radius: 10px; flex-shrink: 0;
      display: grid; place-items: center; background: var(--accent-soft); color: var(--accent);
    }
    .action-btn.primary .icon-box { background: rgba(255,255,255,0.18); color: #fff; }

    .segmented {
      display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
      background: var(--surface-2); padding: 4px; border-radius: var(--radius-pill); margin-bottom: 14px;
    }
    .seg-btn {
      border: 0; background: transparent; color: var(--text-muted); font-family: inherit;
      font-size: 13px; font-weight: 600; padding: 9px 12px; border-radius: var(--radius-pill); cursor: pointer;
      transition: background 0.2s var(--ease), color 0.2s var(--ease);
    }
    .seg-btn.active { background: var(--accent); color: var(--accent-fg); }

    .field { margin-bottom: 12px; }
    .field label { display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 6px; }
    .input, select {
      width: 100%; padding: 11px 13px; border-radius: var(--radius-sm);
      border: 1px solid var(--border-strong); background: var(--surface-2); color: var(--text);
      font-family: inherit; font-size: 13px; outline: none;
    }
    .input:focus, select:focus { border-color: var(--accent); }

    .toggle-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 12px; background: var(--surface-2); border-radius: var(--radius-sm); margin-bottom: 8px;
    }
    .toggle-row span { font-size: 13px; font-weight: 500; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      border: 1px solid var(--border-strong); background: var(--surface-2); color: var(--text);
      font-family: inherit; font-size: 13px; font-weight: 600; padding: 11px 16px;
      border-radius: var(--radius-pill); cursor: pointer; transition: transform 0.15s var(--ease), opacity 0.2s;
    }
    .btn:active { transform: scale(0.98); }
    .btn.primary { background: var(--accent); color: var(--accent-fg); border-color: transparent; width: 100%; }
    .btn.sm { padding: 7px 12px; font-size: 12px; }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }

    .step-item {
      display: flex; align-items: flex-start; gap: 10px; padding: 9px 11px;
      background: var(--surface-2); border-radius: var(--radius-sm); margin-bottom: 6px; font-size: 12px;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; }
    .dot.ok { background: var(--ok); }
    .dot.warn { background: var(--warn); }
    .dot.fail { background: var(--danger); }

    .list-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 11px 12px; background: var(--surface-2); border: 1px solid var(--border);
      border-radius: var(--radius-md); margin-bottom: 8px;
    }
    .badge {
      display: inline-block; padding: 2px 8px; border-radius: var(--radius-pill);
      font-size: 11px; font-weight: 600; background: var(--accent-soft); color: var(--accent);
    }

    .tab-pane { display: none; animation: fadeIn 0.22s var(--ease); }
    .tab-pane.active { display: block; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

    .bottom-nav {
      position: fixed; inset-inline: 0; bottom: 0; z-index: 30;
      padding: 8px 12px calc(10px + env(safe-area-inset-bottom));
      background: var(--surface); border-top: 1px solid var(--border);
    }
    .bottom-nav-inner {
      max-width: 680px; margin: 0 auto; display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px;
    }
    .nav-item {
      border: 0; background: transparent; color: var(--text-muted); font-family: inherit;
      display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 4px;
      border-radius: var(--radius-md); cursor: pointer; font-size: 11px; font-weight: 600;
    }
    .nav-pill {
      width: 44px; height: 28px; border-radius: var(--radius-pill);
      display: grid; place-items: center; transition: background 0.2s var(--ease), color 0.2s var(--ease);
    }
    .nav-item.active { color: var(--text); }
    .nav-item.active .nav-pill { background: var(--accent-soft); color: var(--accent); }

    .toast {
      position: fixed; inset-inline: 16px; top: 72px; max-width: 500px; margin: 0 auto; z-index: 50;
      background: var(--surface-3); color: var(--text); border: 1px solid var(--border-strong);
      border-radius: var(--radius-pill); padding: 10px 16px; text-align: center; font-size: 13px; font-weight: 600;
      opacity: 0; pointer-events: none; transform: translateY(-8px); transition: all 0.22s var(--ease);
    }
    .toast.show { opacity: 1; transform: translateY(0); }
    pre.code-box {
      background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius-sm);
      padding: 10px 12px; font-size: 12px; overflow-x: auto; margin: 8px 0 0;
    }
  </style>
</head>
<body>
  <div id="toast" class="toast"></div>

  <div class="app-shell">
    <header class="topbar">
      <div class="brand">
        <img src="${MILI_LOGO_DATA_URI}" alt="MiLi" />
        <div>
          <div class="brand-title">MiLi Cloud Deployer</div>
          <div class="brand-sub">استقرار اتمیک Workers و Pages</div>
        </div>
      </div>
      <div class="theme-pills" aria-label="انتخاب تم">
        <button class="swatch active" style="background:#e11d48" data-set-theme="crimson" title="قرمز MiLi"></button>
        <button class="swatch" style="background:#7c8cff" data-set-theme="graphite" title="گرافیت"></button>
        <button class="swatch" style="background:#10b981" data-set-theme="emerald" title="زمردی"></button>
        <button class="swatch" style="background:#3b82f6" data-set-theme="cobalt" title="کبالت"></button>
        <button class="swatch" style="background:#e3dfd6" data-set-theme="warm-light" title="روشن گرم"></button>
        <button class="swatch" style="background:#ffffff" data-set-theme="pure-light" title="روشن خالص"></button>
      </div>
    </header>

    <!-- TAB 1: DASHBOARD -->
    <section id="tab-home" class="tab-pane active">
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-val" id="kpi-panels">0</div>
          <div class="kpi-lbl">پنل‌های مستقر</div>
        </div>
        <div class="kpi">
          <div class="kpi-val">21</div>
          <div class="kpi-lbl">مناطق پروکسی</div>
        </div>
        <div class="kpi">
          <div class="kpi-val">110 KB</div>
          <div class="kpi-lbl">هسته فشرده</div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">عملیات سریع استقرار</h2>
          <span class="badge">ضد ۱۱۰۱ و ضدابیوس</span>
        </div>
        <div class="action-grid">
          <button class="action-btn primary" onclick="openDeploy('worker')">
            <span class="icon-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </span>
            <span>استقرار روی Worker</span>
          </button>
          <button class="action-btn" onclick="openDeploy('pages')">
            <span class="icon-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/></svg>
            </span>
            <span>استقرار روی Pages</span>
          </button>
          <button class="action-btn" onclick="switchTab('doctor')">
            <span class="icon-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
            </span>
            <span>پزشک خطای 1101</span>
          </button>
          <button class="action-btn" onclick="switchTab('proxies')">
            <span class="icon-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </span>
            <span>مخزن پروکسی آی‌پی</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">آخرین پنل‌های شما</h2>
          <button class="btn sm" onclick="loadPanels()">بروزرسانی</button>
        </div>
        <div id="home-panels-list" class="muted">در حال بارگذاری...</div>
      </div>
    </section>

    <!-- TAB 2: DEPLOY -->
    <section id="tab-deploy" class="tab-pane">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">استقرار خودکار MiLi-Panel</h2>
          <button class="btn sm" onclick="fillRandomName()">نام خنثی جدید</button>
        </div>

        <div class="segmented">
          <button class="seg-btn active" id="seg-worker" onclick="setDeployTarget('worker')">Cloudflare Workers</button>
          <button class="seg-btn" id="seg-pages" onclick="setDeployTarget('pages')">Cloudflare Pages</button>
        </div>

        <div class="field">
          <label>Cloudflare Account ID (۳۲ کاراکتر)</label>
          <input id="cf-account" class="input mono" placeholder="a1b2c3d4e5f6..." autocomplete="off" />
        </div>
        <div class="field">
          <label>Cloudflare API Token</label>
          <input id="cf-token" type="password" class="input mono" placeholder="توکن با دسترسی Workers, Pages, D1" autocomplete="off" />
        </div>
        <div class="field">
          <label>نام پروژه (خنثی و ضدابیوس — خالی بگذارید تا خودکار ساخته شود)</label>
          <input id="cf-name" class="input mono" placeholder="edge-docs-a4f9c2" autocomplete="off" />
        </div>

        <div class="toggle-row">
          <span>ساخت و پرکردن اتمیک دیتابیس D1</span>
          <input type="checkbox" id="opt-d1" checked />
        </div>
        <div class="toggle-row">
          <span>تزریق خودکار ۳۴۴ پروکسی آی‌پی (۲۱ کشور)</span>
          <input type="checkbox" id="opt-seed" checked />
        </div>
        <div class="toggle-row">
          <span>فعال‌سازی Smart Placement (مخصوص Workers)</span>
          <input type="checkbox" id="opt-placement" checked />
        </div>

        <div style="display:flex; gap:8px; margin-top:12px;">
          <button class="btn" style="flex:1" id="btn-verify" onclick="verifyCreds()">تست توکن</button>
          <button class="btn primary" style="flex:2" id="btn-deploy" onclick="runDeploy()">شروع استقرار اتمیک</button>
        </div>
      </div>

      <div id="deploy-result" class="card" style="display:none"></div>
    </section>

    <!-- TAB 3: DOCTOR & PANELS -->
    <section id="tab-doctor" class="tab-pane">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">پزشک خطای 1101 و سلامت D1</h2>
        </div>
        <div class="field">
          <label>آدرس دامنه یا ورکر MiLi</label>
          <input id="doc-url" class="input mono" placeholder="https://edge-docs-xxxx.account.workers.dev" />
        </div>
        <button class="btn primary" id="btn-doctor" onclick="runDoctor()">بررسی سلامت و تشخیص 1101</button>
        <div id="doctor-output" style="margin-top:12px"></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">مدیریت پنل‌های ذخیره‌شده</h2>
          <button class="btn sm" onclick="loadPanels()">تازه‌سازی</button>
        </div>
        <div id="doctor-panels-list" class="muted">در حال بارگذاری...</div>
      </div>
    </section>

    <!-- TAB 4: PROXIES -->
    <section id="tab-proxies" class="tab-pane">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">مخزن پروکسی آی‌پی ۲۱ کشور</h2>
          <button class="btn sm" onclick="copyAllProxies()">کپی لیست منطقه</button>
        </div>
        <div class="field">
          <label>انتخاب منطقه / کشور</label>
          <select id="proxy-country" onchange="loadProxies()">
            ${regionOptions}
          </select>
        </div>
        <div id="proxy-list"></div>
      </div>
    </section>

    <!-- TAB 5: TOOLS -->
    <section id="tab-tools" class="tab-pane">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">ابزارهای تخصصی کلودفلر و ضد فیلترینگ</h2>
        </div>
        <div class="action-grid" style="margin-bottom:12px">
          <button class="action-btn" onclick="genTool('uuid')">
            <span class="icon-box">ID</span><span>تولید UUID v4</span>
          </button>
          <button class="action-btn" onclick="genTool('trojan')">
            <span class="icon-box">KEY</span><span>رمز عبور Trojan</span>
          </button>
          <button class="action-btn" onclick="genTool('name')">
            <span class="icon-box">CF</span><span>نام خنثی ورکر</span>
          </button>
          <button class="action-btn" onclick="genTool('fragment')">
            <span class="icon-box">DPI</span><span>پروفایل Fragment</span>
          </button>
        </div>
        <div class="field">
          <label>خروجی آماده کپی</label>
          <pre id="tool-output" class="code-box mono">روی یکی از دکمه‌های بالا بزنید</pre>
        </div>
        <button class="btn primary" onclick="copyText(document.getElementById('tool-output').textContent)">کپی خروجی</button>
      </div>
    </section>
  </div>

  <nav class="bottom-nav">
    <div class="bottom-nav-inner">
      <button class="nav-item active" data-tab="home" onclick="switchTab('home')">
        <span class="nav-pill"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>
        <span>داشبورد</span>
      </button>
      <button class="nav-item" data-tab="deploy" onclick="switchTab('deploy')">
        <span class="nav-pill"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></span>
        <span>استقرار</span>
      </button>
      <button class="nav-item" data-tab="doctor" onclick="switchTab('doctor')">
        <span class="nav-pill"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></span>
        <span>پزشک ۱۱۰۱</span>
      </button>
      <button class="nav-item" data-tab="proxies" onclick="switchTab('proxies')">
        <span class="nav-pill"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/></svg></span>
        <span>پروکسی</span>
      </button>
      <button class="nav-item" data-tab="tools" onclick="switchTab('tools')">
        <span class="nav-pill"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></span>
        <span>ابزارها</span>
      </button>
    </div>
  </nav>

  <script>
    const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
    if (tg) { tg.ready(); tg.expand(); }

    let currentTarget = 'worker';
    let currentProxies = [];

    function haptic(type = 'light') {
      try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(type); } catch {}
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    function copyText(txt) {
      navigator.clipboard.writeText(txt).then(() => { haptic('light'); showToast('کپی شد'); });
    }

    // Theme switching
    const savedTheme = localStorage.getItem('mili_bot_theme') || 'crimson';
    applyTheme(savedTheme);
    document.querySelectorAll('[data-set-theme]').forEach(btn => {
      btn.addEventListener('click', () => {
        haptic('light');
        applyTheme(btn.getAttribute('data-set-theme'));
      });
    });
    function applyTheme(t) {
      document.documentElement.setAttribute('data-theme', t);
      localStorage.setItem('mili_bot_theme', t);
      document.querySelectorAll('[data-set-theme]').forEach(b => b.classList.toggle('active', b.getAttribute('data-set-theme') === t));
    }

    // Tabs
    function switchTab(id) {
      haptic('light');
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      document.getElementById('tab-' + id).classList.add('active');
      document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.getAttribute('data-tab') === id));
      if (id === 'proxies' && currentProxies.length === 0) loadProxies();
    }

    function openDeploy(target) {
      setDeployTarget(target);
      switchTab('deploy');
    }

    function setDeployTarget(target) {
      currentTarget = target;
      document.getElementById('seg-worker').classList.toggle('active', target === 'worker');
      document.getElementById('seg-pages').classList.toggle('active', target === 'pages');
    }

    function apiHeaders() {
      return {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': tg ? (tg.initData || '') : ''
      };
    }

    // Restore local CF Account ID (never store token unless user opts in browser storage)
    const savedAcc = localStorage.getItem('mili_cf_account') || '';
    if (savedAcc) document.getElementById('cf-account').value = savedAcc;

    function fillRandomName() {
      const prefixes = ['edge-docs', 'static-cdn', 'cloud-assets', 'media-cache', 'api-mirror', 'status-hub'];
      const p = prefixes[Math.floor(Math.random() * prefixes.length)];
      const hex = Math.random().toString(16).slice(2, 8);
      document.getElementById('cf-name').value = p + '-' + hex;
    }

    async function verifyCreds() {
      const cfAccountId = document.getElementById('cf-account').value.trim();
      const cfApiToken = document.getElementById('cf-token').value.trim();
      if (!cfAccountId || !cfApiToken) return showToast('Account ID و API Token را وارد کنید');
      localStorage.setItem('mili_cf_account', cfAccountId);
      const btn = document.getElementById('btn-verify');
      btn.disabled = true; btn.textContent = 'در حال بررسی...';
      try {
        const res = await fetch('/api/miniapp/verify-cf', {
          method: 'POST', headers: apiHeaders(), body: JSON.stringify({ cfAccountId, cfApiToken })
        });
        const j = await res.json();
        showToast(j.ok ? ('تأیید شد: ' + (j.accountName || 'Cloudflare')) : (j.error || 'نامعتبر'));
      } finally {
        btn.disabled = false; btn.textContent = 'تست توکن';
      }
    }

    async function runDeploy() {
      const cfAccountId = document.getElementById('cf-account').value.trim();
      const cfApiToken = document.getElementById('cf-token').value.trim();
      const projectName = document.getElementById('cf-name').value.trim();
      if (!cfAccountId || !cfApiToken) return showToast('Account ID و API Token الزامی است');
      localStorage.setItem('mili_cf_account', cfAccountId);

      const btn = document.getElementById('btn-deploy');
      const box = document.getElementById('deploy-result');
      btn.disabled = true; btn.textContent = 'در حال استقرار اتمیک...';
      box.style.display = 'block';
      box.innerHTML = '<div class="muted">در حال دریافت هسته فشرده، ساخت D1 اتمیک و استقرار روی کلودفلر...</div>';

      try {
        const res = await fetch('/api/miniapp/deploy', {
          method: 'POST',
          headers: apiHeaders(),
          body: JSON.stringify({
            cfAccountId,
            cfApiToken,
            target: currentTarget,
            projectName: projectName || undefined,
            enableD1: document.getElementById('opt-d1').checked,
            seedProxyIps: document.getElementById('opt-seed').checked,
            smartPlacement: document.getElementById('opt-placement').checked
          })
        });
        const j = await res.json();
        haptic(j.ok ? 'medium' : 'heavy');
        const stepsHtml = (j.steps || []).map(s =>
          '<div class="step-item"><span class="dot ' + s.status + '"></span><div><strong>' + s.step + ':</strong> ' + s.detail + '</div></div>'
        ).join('');

        if (j.ok) {
          box.innerHTML =
            '<div class="card-head"><h3 class="card-title">استقرار با موفقیت انجام شد</h3><span class="badge">' + j.target + '</span></div>' +
            '<div class="field"><label>آدرس ورود پنل MiLi</label><div class="list-row"><span class="mono" style="font-size:12px;overflow:hidden;text-overflow:ellipsis">' + j.panelUrl + '</span><button class="btn sm" onclick="copyText(\\'' + j.panelUrl + '\\')">کپی</button></div></div>' +
            '<div style="display:flex;gap:8px;margin-bottom:12px"><a class="btn primary" style="text-decoration:none" href="' + j.panelUrl + '" target="_blank">باز کردن پنل MiLi</a></div>' +
            stepsHtml;
          loadPanels();
        } else {
          box.innerHTML = '<div class="card-head"><h3 class="card-title">خطا در استقرار</h3></div><div style="color:var(--danger);margin-bottom:10px">' + (j.error || 'نامشخص') + '</div>' + stepsHtml;
        }
      } catch (e) {
        box.innerHTML = '<div style="color:var(--danger)">خطای ارتباط با سرور ربات</div>';
      } finally {
        btn.disabled = false; btn.textContent = 'شروع استقرار اتمیک';
      }
    }

    async function loadPanels() {
      try {
        const res = await fetch('/api/miniapp/panels', { headers: apiHeaders() });
        const j = await res.json();
        const list = j.panels || [];
        document.getElementById('kpi-panels').textContent = String(list.length);
        const html = list.length === 0
          ? '<div class="muted">هنوز پنلی ثبت نشده است.</div>'
          : list.map(p =>
              '<div class="list-row"><div><div style="font-weight:600">' + p.project_name + ' <span class="badge">' + p.target + '</span></div>' +
              '<div class="muted mono" style="font-size:11px">' + p.url + p.panel_path + '</div></div>' +
              '<div style="display:flex;gap:6px"><a class="btn sm" style="text-decoration:none" href="' + p.url + p.panel_path + '" target="_blank">ورود</a>' +
              '<button class="btn sm" onclick="checkSavedPanel(\\'' + p.url + '\\')">تست</button></div></div>'
            ).join('');
        document.getElementById('home-panels-list').innerHTML = html;
        document.getElementById('doctor-panels-list').innerHTML = html;
      } catch {}
    }

    function checkSavedPanel(url) {
      document.getElementById('doc-url').value = url;
      switchTab('doctor');
      runDoctor();
    }

    async function runDoctor() {
      const url = document.getElementById('doc-url').value.trim();
      if (!url) return showToast('آدرس پنل را وارد کنید');
      const btn = document.getElementById('btn-doctor');
      btn.disabled = true; btn.textContent = 'در حال آنالیز...';
      try {
        const res = await fetch('/api/miniapp/doctor', {
          method: 'POST', headers: apiHeaders(), body: JSON.stringify({ url })
        });
        const j = await res.json();
        const cls = j.ok ? 'ok' : (j.has1101 ? 'fail' : 'warn');
        document.getElementById('doctor-output').innerHTML =
          '<div class="step-item"><span class="dot ' + cls + '"></span><div><strong>' + (j.ok ? 'سالم و آنلاین' : 'نیاز به بررسی') + '</strong><div class="muted">' + j.diagnosis + '</div></div></div>';
      } finally {
        btn.disabled = false; btn.textContent = 'بررسی سلامت و تشخیص 1101';
      }
    }

    async function loadProxies() {
      const cc = document.getElementById('proxy-country').value;
      const res = await fetch('/api/miniapp/proxies?country=' + encodeURIComponent(cc));
      const j = await res.json();
      currentProxies = j.proxies || [];
      document.getElementById('proxy-list').innerHTML = currentProxies.map(p =>
        '<div class="list-row"><span class="mono">' + p.ip + ':' + p.port + '</span><button class="btn sm" onclick="copyText(\\'' + p.ip + ':' + p.port + '\\')">کپی</button></div>'
      ).join('');
    }

    function copyAllProxies() {
      if (!currentProxies.length) return showToast('ابتدا لیست را بارگذاری کنید');
      copyText(currentProxies.map(p => p.ip + ':' + p.port).join('\\n'));
    }

    function genTool(kind) {
      haptic('light');
      const out = document.getElementById('tool-output');
      if (kind === 'uuid') {
        out.textContent = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==='x'?r:(r&0x3|0x8)).toString(16); });
      } else if (kind === 'trojan') {
        const b = new Uint8Array(16); crypto.getRandomValues(b);
        out.textContent = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
      } else if (kind === 'name') {
        const prefixes = ['edge-docs', 'static-cdn', 'cloud-assets', 'media-cache', 'api-mirror', 'status-hub'];
        out.textContent = prefixes[Math.floor(Math.random() * prefixes.length)] + '-' + Math.random().toString(16).slice(2, 8);
      } else if (kind === 'fragment') {
        out.textContent = JSON.stringify({ packets: 'tlshello', length: '10-20', interval: '10-20' }, null, 2);
      }
    }

    loadPanels();
  </script>
</body>
</html>`;
}
