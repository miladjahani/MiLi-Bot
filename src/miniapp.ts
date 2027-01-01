import { MILI_LOGO_PNG_B64 } from './logo';
import { MINIAPP_AI_TRAP_HEAD, MINIAPP_AI_TRAP_BODY, MINIAPP_ANTI_CLONE_SCRIPT } from './security-shield';

export function renderMiniAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl" data-theme="obsidian">
<head>
<meta charset="utf-8">
${MINIAPP_AI_TRAP_HEAD}
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="theme-color" content="#0b0d12">
<title>MiLiOS Mini App v5.9.11</title>
<script src="/tg-webapp.js"></script>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<style>
:root{
  --bg:#0b0d12;--s1:#12151d;--s2:#181c26;--s3:#202634;
  --bd:rgba(255,255,255,0.08);--bd-hi:rgba(255,255,255,0.18);
  --tx:#f1f5f9;--tx2:#cbd5e1;--mu:#8492a6;
  --em:#10b981;--em-s:rgba(16,185,129,0.14);--em-on:#042f2e;
  --sky:#38bdf8;--sky-s:rgba(56,189,248,0.14);
  --amb:#f59e0b;--amb-s:rgba(245,158,11,0.15);
  --vio:#a78bfa;--vio-s:rgba(167,139,250,0.15);
  --rose:#fb7185;--rose-s:rgba(251,113,133,0.14);
  --r:20px;--r-in:12px;--font:'Vazirmatn',system-ui,-apple-system,sans-serif;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  --sp:260ms cubic-bezier(0.34,1.45,0.64,1);
  --m3-spring-fast:340ms cubic-bezier(0.34,1.48,0.64,1);
  --m3-spring-def:430ms cubic-bezier(0.22,1.18,0.36,1);
  --m3-effects-fast:150ms cubic-bezier(0.2,0,0,1);
  --m3-effects-def:240ms cubic-bezier(0.2,0,0,1);
  --glow:rgba(16,185,129,0.12);
  --pulse-rgb:16,185,129;
}
[data-theme="copper"]{
  --bg:#0d0907;--s1:#17110e;--s2:#201813;--s3:#2b201a;
  --em:#fb923c;--em-s:rgba(251,146,60,0.16);--em-on:#2a1102;
  --sky:#f59e0b;--sky-s:rgba(245,158,11,0.15);
  --glow:rgba(251,146,60,0.13);
  --pulse-rgb:251,146,60;
}
[data-theme="indigo"]{
  --bg:#080a14;--s1:#101424;--s2:#171c31;--s3:#202742;
  --em:#818cf8;--em-s:rgba(129,140,248,0.17);--em-on:#0f1035;
  --sky:#38bdf8;--sky-s:rgba(56,189,248,0.15);
  --glow:rgba(129,140,248,0.14);
  --pulse-rgb:129,140,248;
}
[data-theme="cyan"]{
  --bg:#060d12;--s1:#0d1720;--s2:#13212d;--s3:#1a2d3d;
  --em:#22d3ee;--em-s:rgba(34,211,238,0.15);--em-on:#04242b;
  --sky:#34d399;--sky-s:rgba(52,211,153,0.15);
  --glow:rgba(34,211,238,0.13);
  --pulse-rgb:34,211,238;
}
[data-theme="rose"]{
  --bg:#0e080d;--s1:#191018;--s2:#231622;--s3:#2f1e2e;
  --em:#f472b6;--em-s:rgba(244,114,182,0.16);--em-on:#31061c;
  --sky:#c084fc;--sky-s:rgba(192,132,252,0.15);
  --glow:rgba(244,114,182,0.13);
  --pulse-rgb:244,114,182;
}
body{background-image:radial-gradient(ellipse 85% 42% at 50% -8%,var(--glow),transparent 70%)}
.top{backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 8px 26px rgba(0,0,0,0.28)}
.card{box-shadow:0 6px 22px rgba(0,0,0,0.22);transition:border-color .2s}
.sub-card{transition:border-color .2s,transform .18s}
.sub-card:hover{border-color:var(--bd-hi)}
.url-chip{display:flex;align-items:center;gap:6px;padding:6px 9px;border-radius:10px;background:var(--bg);border:0.5px solid var(--bd);font-family:var(--mono);font-size:10.8px;color:var(--sky);direction:ltr;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.url-chip.em{color:var(--em);border-color:rgba(16,185,129,0.28)}
.theme-btn{width:32px;height:32px;border-radius:50%;border:0.5px solid var(--bd-hi);background:var(--s2);color:var(--em);display:grid;place-items:center;cursor:pointer;transition:transform var(--sp)}
.theme-btn:active{transform:scale(0.92)}
.theme-btn svg{width:16px;height:16px}
.theme-bar{display:none;gap:7px;padding:9px 11px;border-radius:16px;background:var(--s1);border:0.5px solid var(--bd-hi);flex-wrap:wrap;justify-content:center}
.theme-bar.open{display:flex;animation:fadeUp .18s ease}
.th-dot{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:99px;border:0.5px solid var(--bd-hi);background:var(--s2);color:var(--tx2);font-family:var(--font);font-size:11px;font-weight:600;cursor:pointer}
.th-dot.on{border-color:var(--em);background:var(--em-s);color:var(--em)}
.th-sw{width:11px;height:11px;border-radius:50%;display:inline-block}
.ban-box{display:none;flex-direction:column;gap:7px;padding:10px 12px;border-radius:14px;border:0.5px solid var(--bd-hi);background:var(--s2);font-size:11.8px}
.ban-box.ok{border-color:rgba(16,185,129,0.45);background:var(--em-s)}
.ban-box.bad{border-color:rgba(251,113,133,0.5);background:var(--rose-s)}
.ban-box.warn{border-color:rgba(245,158,11,0.45);background:var(--amb-s)}
.ban-step{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--tx2)}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0;min-height:100%;background:var(--bg);color:var(--tx);font-family:var(--font);font-size:13.5px;line-height:1.55;overflow-x:hidden}
.app{max-width:520px;margin:0 auto;padding:10px 10px 84px;display:flex;flex-direction:column;gap:11px}

/* Top Bar */
.top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:var(--r);background:var(--s1);border:0.5px solid var(--bd)}
.brand{display:flex;align-items:center;gap:9px}
.logo{width:34px;height:34px;border-radius:11px;overflow:hidden;display:grid;place-items:center;background:var(--s2);border:0.5px solid var(--bd)}
.logo svg{width:28px;height:28px}
.b-name{font-size:14px;font-weight:700;display:block;line-height:1.15}
.b-sub{font-size:10.5px;color:var(--mu);font-family:var(--mono)}
.pill{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:600;font-family:var(--mono);background:var(--em-s);color:var(--em)}
.pill.sky{background:var(--sky-s);color:var(--sky)}
.pill.amb{background:var(--amb-s);color:var(--amb)}
.pill.rose{background:var(--rose-s);color:var(--rose)}
.pill.vio{background:var(--vio-s);color:var(--vio)}

/* Cards */
.card{background:var(--s1);border:0.5px solid var(--bd);border-radius:var(--r);padding:14px;display:flex;flex-direction:column;gap:11px}
.c-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.c-title{display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700}
.c-title svg{width:17px;height:17px;stroke-width:1.9;color:var(--em)}
.sub-card{background:var(--s2);border:0.5px solid var(--bd);border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:8px}

/* Colorful Semantic Buttons */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:7px;
  height:39px;padding:0 14px;border-radius:999px;border:0.5px solid var(--bd-hi);
  background:var(--s2);color:var(--tx);font-family:var(--font);font-size:12.5px;font-weight:600;
  cursor:pointer;text-decoration:none;white-space:nowrap;
  transition:transform var(--sp),border-radius var(--sp),opacity .15s;
}
.btn svg{width:16px;height:16px;stroke-width:1.9;flex-shrink:0}
.btn:active{transform:scale(0.95);border-radius:12px}
.btn.sm{height:32px;padding:0 11px;font-size:11.5px}
.btn.full{width:100%}
.btn-em{background:var(--em);color:var(--em-on);border-color:transparent}
.btn-sky{background:var(--sky);color:#062030;border-color:transparent}
.btn-amb{background:var(--amb);color:#2b1502;border-color:transparent}
.btn-vio{background:var(--vio);color:#1b0b38;border-color:transparent}
.btn-rose{background:var(--rose-s);color:var(--rose);border-color:rgba(251,113,133,0.35)}
.btn-tonal{background:var(--em-s);color:var(--em);border-color:rgba(16,185,129,0.28)}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.row3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}

/* Inputs */
.field{display:flex;flex-direction:column;gap:5px}
.field label{font-size:11.5px;font-weight:600;color:var(--mu)}
input,textarea,select{
  width:100%;padding:10px 12px;border-radius:var(--r-in);border:0.5px solid var(--bd-hi);
  background:var(--bg);color:var(--tx);font-family:var(--font);font-size:16px;outline:none;
  -webkit-user-select:text;user-select:text;touch-action:manipulation;pointer-events:auto;
  -webkit-appearance:none;appearance:none;
}
body.kb-open .bnav{display:none!important}
body.kb-open .app{padding-bottom:24px}

/* Premium Add Account CTA */
.btn-add-acc{
  display:inline-flex;align-items:center;gap:6px;height:33px;padding:0 13px;border-radius:999px;
  border:0.5px solid rgba(56,189,248,0.45);
  background:linear-gradient(135deg,rgba(16,185,129,0.22),rgba(56,189,248,0.22));
  color:#e0f2fe;font-family:var(--font);font-size:11.5px;font-weight:700;cursor:pointer;
  box-shadow:0 4px 14px rgba(16,185,129,0.16),inset 0 1px 0 rgba(255,255,255,0.12);
  transition:transform var(--sp),box-shadow .2s,border-color .2s;
}
.btn-add-acc:active{transform:scale(0.94)}
.btn-add-acc .plus-ic{
  width:18px;height:18px;border-radius:50%;display:grid;place-items:center;
  background:linear-gradient(135deg,var(--em),var(--sky));color:#042f2e;font-size:13px;font-weight:800;line-height:1;
}

/* Supercharged Health Score Ring & Tiles */
.h-ring-wrap{position:relative;width:116px;height:116px;display:grid;place-items:center}
.h-ring-wrap svg{width:116px;height:116px;transform:rotate(-90deg)}
.h-ring-bg{fill:none;stroke:var(--s3);stroke-width:8}
.h-ring-fg{fill:none;stroke:var(--em);stroke-width:8;stroke-linecap:round;transition:stroke-dashoffset .7s cubic-bezier(0.22,1,0.36,1),stroke .3s}
.h-ring-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.h-tiles{display:grid;grid-template-columns:1fr 1fr;gap:7px;width:100%}
.h-tile{background:var(--s2);border:0.5px solid var(--bd);border-radius:13px;padding:9px 10px;display:flex;flex-direction:column;gap:2px}
.h-tile-k{font-size:10.5px;color:var(--mu)}
.h-tile-v{font-size:13px;font-weight:700;font-family:var(--mono);color:var(--tx)}
.chip-row{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:600;background:var(--s2);border:0.5px solid var(--bd-hi);color:var(--tx2);cursor:pointer}
.chip.on{background:var(--em-s);border-color:rgba(16,185,129,0.45);color:var(--em)}
.chip.rose{background:var(--rose-s);border-color:rgba(251,113,133,0.4);color:var(--rose)}

/* Admin Sub-tabs, Bar Chart, Switches & Bottom-Sheet Modal */
.ad-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;border-radius:15px;background:var(--s1);border:0.5px solid var(--bd)}
.ad-tab{border:none;background:transparent;color:var(--mu);padding:8px 4px;border-radius:11px;font-family:var(--font);font-size:11px;font-weight:700;cursor:pointer;position:relative;transition:background .15s,color .15s}
.ad-tab.on{background:var(--rose-s);color:var(--rose)}
.ad-badge{position:absolute;top:3px;left:5px;min-width:15px;height:15px;padding:0 4px;border-radius:99px;background:var(--rose);color:#fff;font-size:9.5px;font-family:var(--mono);display:none;align-items:center;justify-content:center}
.ad-badge.show{display:inline-flex}
.ad-pane{display:none;flex-direction:column;gap:11px}
.ad-pane.on{display:flex;animation:fadeUp .18s ease}
.bars{display:flex;align-items:flex-end;gap:3px;height:66px;padding:6px 4px 2px;border-radius:12px;background:var(--bg);border:0.5px solid var(--bd)}
.bar-col{flex:1;height:100%;display:flex;align-items:flex-end;position:relative}
.bar-fill{width:100%;min-height:3px;border-radius:4px 4px 1px 1px;background:linear-gradient(180deg,var(--sky),var(--em));transition:height .35s ease}
.bar-fill.err{background:var(--rose)}
.sw-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:12px;background:var(--s2);border:0.5px solid var(--bd)}
.sw{position:relative;width:42px;height:24px;border-radius:99px;background:var(--s3);border:0.5px solid var(--bd-hi);cursor:pointer;flex-shrink:0;transition:background .2s}
.sw::after{content:'';position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}
.sw.on{background:var(--em);border-color:transparent}
.sw.on::after{transform:translateX(-18px)}
.sw.danger.on{background:var(--rose)}

/* Bottom Sheet Modal */
.sheet-bg{position:fixed;inset:0;z-index:160;background:rgba(4,6,10,0.72);display:none;align-items:flex-end;justify-content:center;padding:0}
.sheet-bg.show{display:flex;animation:fadeUp .18s ease}
.sheet{width:min(520px,100%);max-height:86vh;overflow-y:auto;background:var(--s1);border-top:0.5px solid var(--bd-hi);border-radius:24px 24px 0 0;padding:16px 14px 26px;display:flex;flex-direction:column;gap:11px}
.sheet-bar{width:40px;height:4px;border-radius:99px;background:var(--bd-hi);margin:0 auto 2px}
input:focus,textarea:focus{border-color:var(--em)}
.mono{font-family:var(--mono)!important;direction:ltr;text-align:left}

/* Segmented Target Toggle */
.seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:var(--bg);border:0.5px solid var(--bd)}
.seg-b{border:none;background:transparent;color:var(--mu);padding:8px;border-radius:999px;font-family:var(--font);font-size:12px;font-weight:700;cursor:pointer;transition:background .15s,color .15s}
.seg-b.on{background:var(--em-s);color:var(--em)}

/* Animated Install Progress Stepper */
.prog-box{display:none;flex-direction:column;gap:9px;padding:12px;border-radius:15px;background:var(--bg);border:0.5px solid var(--em)}
.prog-box.show{display:flex;animation:fadeUp .22s ease}
.prog-track{height:6px;border-radius:99px;background:var(--s3);overflow:hidden}
.prog-fill{height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,var(--em),var(--sky));transition:width .45s cubic-bezier(0.22,1,0.36,1)}
.step-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;padding:4px 2px}
.step-dot{width:8px;height:8px;border-radius:50%;background:var(--s3);flex-shrink:0;transition:background .2s,transform .2s}
.step-row.run .step-dot{background:var(--sky);animation:pulseDot 1s infinite}
.step-row.ok .step-dot{background:var(--em)}
.step-row.fail .step-dot{background:var(--rose)}
@keyframes pulseDot{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.5);opacity:.45}}
@keyframes fadeUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}

/* Animated Live Ping Radar */
.radar-wrap{display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 8px}
.radar{position:relative;width:104px;height:104px;border-radius:50%;background:var(--bg);border:0.5px solid var(--bd-hi);display:grid;place-items:center}
.radar.active::before,.radar.active::after{content:'';position:absolute;inset:-6px;border-radius:50%;border:1px solid var(--em);opacity:0;animation:radarWave 1.5s cubic-bezier(0,0,.2,1) infinite}
.radar.active::after{animation-delay:.75s}
@keyframes radarWave{0%{transform:scale(.82);opacity:.75}100%{transform:scale(1.38);opacity:0}}
.radar-ms{font-family:var(--mono);font-size:20px;font-weight:700;color:var(--em)}
.radar-sub{font-size:10.5px;color:var(--mu);font-family:var(--mono)}

/* Custom In-UI Dropdown (ZERO native select) */
.row2 > *,.field{min-width:0}
.m3-dd{position:relative;width:100%;min-width:0;max-width:100%}
.m3-dd-btn{width:100%;min-width:0;max-width:100%;min-height:37px;padding:7px 10px;border-radius:var(--r-in);border:0.5px solid var(--bd-hi);background:var(--bg);color:var(--tx);font-family:var(--font);font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;overflow:hidden;box-sizing:border-box}
.m3-dd-btn svg{flex-shrink:0}
.m3-dd.open .m3-dd-btn{border-color:var(--em)}
.m3-dd-val{display:flex;align-items:center;gap:6px;min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m3-dd-panel{position:absolute;top:calc(100% + 5px);inset-inline:0;z-index:80;max-width:100%;max-height:220px;overflow-y:auto;overflow-x:hidden;background:var(--s1);border:0.5px solid var(--bd-hi);border-radius:14px;padding:4px;display:none;flex-direction:column;gap:2px;box-shadow:0 12px 26px rgba(0,0,0,0.45);box-sizing:border-box}
.m3-dd.open .m3-dd-panel{display:flex}
.m3-dd-opt{width:100%;min-width:0;max-width:100%;border:none;background:transparent;color:var(--tx2);padding:8px 10px;border-radius:9px;cursor:pointer;font-family:var(--font);font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:start;overflow:hidden;box-sizing:border-box}
.nb{position:relative}
.nb-badge{position:absolute;top:4px;inset-inline-start:12px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:var(--amb);color:#111;font-size:9.5px;font-weight:800;display:none;align-items:center;justify-content:center;box-shadow:0 0 0 2px var(--s1)}
.nb-badge.show{display:inline-flex}
.upd-banner{display:none;flex-direction:column;gap:8px;padding:12px 13px;border-radius:16px;background:linear-gradient(145deg,rgba(245,158,11,.15),rgba(15,23,42,.72));border:1px solid rgba(245,158,11,.45)}
.upd-banner.show{display:flex}
.upd-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:10px;background:rgba(0,0,0,.22);border:0.5px solid rgba(245,158,11,.24)}
.p-card.outdated{border-color:rgba(245,158,11,.55);box-shadow:0 0 0 1px rgba(245,158,11,.16)}
.m3-dd-opt.on{background:var(--em-s);color:var(--em);font-weight:700}
.svg-flag{width:20px;height:14px;border-radius:3px;flex-shrink:0;box-shadow:0 0 0 0.5px rgba(255,255,255,0.16)}

/* Lists & KPIs */
.list{display:flex;flex-direction:column;gap:4px;max-height:240px;overflow-y:auto}
.item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:12px;background:var(--s2);border:0.5px solid var(--bd);font-size:12px}
.kpi-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.kpi{background:var(--s2);border:0.5px solid var(--bd);border-radius:15px;padding:11px 12px;display:flex;flex-direction:column;gap:4px}
.kpi-k{font-size:11px;color:var(--mu);font-weight:600}
.kpi-v{font-size:20px;font-weight:700;font-family:var(--mono);color:var(--tx)}
.kpi-s{font-size:10.5px;color:var(--mu)}

/* Tabs, Expressive M3E Motion & Fixed Native Bottom Navigation */
.pane{display:none;flex-direction:column;gap:11px;will-change:transform,opacity}
.pane.on{display:flex;animation:paneSpringIn var(--m3-spring-def) both}
.pane.on.dir-next{animation:paneSpringNext var(--m3-spring-def) both}
.pane.on.dir-prev{animation:paneSpringPrev var(--m3-spring-def) both}
.pane.on > .card,.ad-pane.on > .card{animation:cardStagger var(--m3-spring-def) both}
.pane.on > .card:nth-child(2),.ad-pane.on > .card:nth-child(2){animation-delay:48ms}
.pane.on > .card:nth-child(3),.ad-pane.on > .card:nth-child(3){animation-delay:96ms}
.pane.on > .card:nth-child(4),.ad-pane.on > .card:nth-child(4){animation-delay:144ms}
.ad-pane.on{display:flex;animation:paneSpringIn var(--m3-spring-fast) both}
.ad-pane.on.dir-next{animation:paneSpringNext var(--m3-spring-fast) both}
.ad-pane.on.dir-prev{animation:paneSpringPrev var(--m3-spring-fast) both}
@keyframes paneSpringIn{from{opacity:0;transform:translateY(12px) scale(0.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes paneSpringNext{from{opacity:0;transform:translateX(-24px) scale(0.985)}to{opacity:1;transform:translateX(0) scale(1)}}
@keyframes paneSpringPrev{from{opacity:0;transform:translateX(24px) scale(0.985)}to{opacity:1;transform:translateX(0) scale(1)}}
@keyframes cardStagger{from{opacity:0;transform:translateY(14px) scale(0.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes navIconPop{0%{transform:scale(0.84) translateY(2px)}55%{transform:scale(1.14) translateY(-1.5px)}100%{transform:scale(1) translateY(0)}}
@keyframes sheetBgIn{from{opacity:0}to{opacity:1}}
@keyframes sheetRise{from{opacity:0;transform:translateY(34px) scale(0.98)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes ddPop{from{opacity:0;transform:translateY(-6px) scale(0.97)}to{opacity:1;transform:translateY(0) scale(1)}}

/* M3E Tactile Shape-Morph & Surface Micro-Motion */
.btn:active,.btn-add-acc:active{transform:scale(0.94);border-radius:11px}
.chip{transition:transform var(--m3-spring-fast),border-radius var(--m3-spring-fast),background var(--m3-effects-fast),border-color var(--m3-effects-fast)}
.chip:active{transform:scale(0.93);border-radius:9px}
.seg-b,.ad-tab{transition:transform var(--m3-spring-fast),border-radius var(--m3-spring-fast),background var(--m3-effects-def),color var(--m3-effects-def)}
.seg-b:active,.ad-tab:active{transform:scale(0.94);border-radius:10px}
.sub-card,.item,.kpi{transition:transform var(--m3-effects-fast),border-color var(--m3-effects-def),background var(--m3-effects-def)}
.item:active{transform:scale(0.985)}
.sheet-bg.show{display:flex;animation:sheetBgIn .2s ease both;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.sheet-bg.show .sheet{animation:sheetRise var(--m3-spring-def) both}
.m3-dd.open .m3-dd-panel{display:flex;animation:ddPop .22s cubic-bezier(0.22,1.2,0.36,1) both;transform-origin:top center}

/* Next-Step Guided Pulsing Glow Halo (Strictly 1 active per visible screen) */
.next-step-pulse{
  position:relative;z-index:2;
  animation:m3NextGlow 2.15s cubic-bezier(0.4,0,0.2,1) infinite;
}
.next-step-pulse::after{
  content:'';position:absolute;inset:-3px;border-radius:inherit;pointer-events:none;
  border:2px solid rgba(var(--pulse-rgb),0.78);
  animation:m3NextRing 2.15s cubic-bezier(0.2,0.8,0.2,1) infinite;
}
.next-step-pulse.pulse-sky{--pulse-rgb:56,189,248}
.next-step-pulse.pulse-vio{--pulse-rgb:167,139,250}
.next-step-pulse.pulse-amb{--pulse-rgb:245,158,11}
.next-step-pulse:active{animation-play-state:paused}
.next-step-pulse:active::after{opacity:0}
@keyframes m3NextGlow{
  0%,100%{box-shadow:0 0 0 0 rgba(var(--pulse-rgb),0.48),0 6px 18px rgba(var(--pulse-rgb),0.26);transform:scale(1)}
  50%{box-shadow:0 0 0 7px rgba(var(--pulse-rgb),0.16),0 10px 28px rgba(var(--pulse-rgb),0.46);transform:scale(1.014)}
}
@keyframes m3NextRing{
  0%{transform:scale(1);opacity:0.82}
  75%{transform:scale(1.055,1.24);opacity:0}
  100%{transform:scale(1.055,1.24);opacity:0}
}

.bnav{
  position:fixed;bottom:0;left:0;right:0;z-index:60;
  background:rgba(18,21,29,0.92);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  border-top:0.5px solid var(--bd-hi);
  padding:6px 8px calc(8px + env(safe-area-inset-bottom,0px));
}
.bnav-in{max-width:520px;margin:0 auto;display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
.bnav-in.has-admin{grid-template-columns:repeat(4,1fr)}
.nb{
  border:none;background:transparent;color:var(--mu);padding:6px 4px;border-radius:999px;
  display:flex;flex-direction:column;align-items:center;gap:3px;
  font-family:var(--font);font-size:10.5px;font-weight:600;cursor:pointer;
  transition:background var(--m3-effects-def),color var(--m3-effects-def),transform var(--m3-spring-fast),border-radius var(--m3-spring-fast);
}
.nb svg{width:19px;height:19px;stroke-width:1.85;transition:transform var(--m3-spring-fast)}
.nb:active{transform:scale(0.9);border-radius:16px}
.nb.on{background:var(--em-s);color:var(--em)}
.nb.on svg{animation:navIconPop var(--m3-spring-fast) both}
.nb.admin-nb.on{background:var(--rose-s);color:var(--rose)}

/* Unified Calm Panel Card & Account Filter (v5.9.11) */
.step-badge{
  display:inline-flex;align-items:center;justify-content:center;
  width:21px;height:21px;border-radius:7px;background:var(--em-s);color:var(--em);
  font-family:var(--mono);font-size:11px;font-weight:800;flex-shrink:0;
}
.acc-strip{display:flex;flex-wrap:wrap;gap:6px}
.acc-pill{
  display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;
  border:0.5px solid var(--bd-hi);background:var(--s2);color:var(--tx2);
  font-family:var(--font);font-size:11.5px;font-weight:600;cursor:pointer;
  transition:transform var(--m3-spring-fast),border-radius var(--m3-spring-fast),background var(--m3-effects-def),border-color var(--m3-effects-def),color var(--m3-effects-def);
}
.acc-pill:active{transform:scale(0.94);border-radius:11px}
.acc-pill.on{background:var(--em-s);border-color:rgba(var(--pulse-rgb),0.55);color:var(--em)}
.acc-cnt{
  padding:1px 6px;border-radius:99px;font-family:var(--mono);font-size:10px;font-weight:700;
  background:rgba(255,255,255,0.08);color:inherit;
}
.p-card{
  background:var(--s2);border:0.5px solid var(--bd);border-radius:16px;padding:12px;
  display:flex;flex-direction:column;gap:9px;
  transition:border-color var(--m3-effects-def),transform var(--m3-effects-fast);
}
.p-card:hover{border-color:var(--bd-hi)}
.p-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.p-name{font-family:var(--mono);font-size:12.8px;font-weight:700;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.p-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:10.5px;color:var(--mu)}
.url-row{
  display:flex;align-items:center;gap:6px;padding:5px 6px 5px 9px;border-radius:11px;
  background:var(--bg);border:0.5px solid var(--bd);
}
.url-row.em{border-color:rgba(var(--pulse-rgb),0.3)}
.url-txt{
  flex:1;min-width:0;font-family:var(--mono);font-size:10.8px;color:var(--tx2);
  direction:ltr;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.url-row.em .url-txt{color:var(--em)}
.url-cp{
  border:none;background:var(--s2);color:var(--tx2);border-radius:8px;padding:4px 8px;
  font-family:var(--font);font-size:10.5px;font-weight:600;cursor:pointer;flex-shrink:0;
  transition:transform var(--m3-spring-fast),background var(--m3-effects-fast),color var(--m3-effects-fast);
}
.url-cp:active{transform:scale(0.92);background:var(--em-s);color:var(--em)}
.p-act-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.p-act-main{flex:1;min-width:110px}
.btn-calm{
  background:var(--s3);color:var(--tx2);border:0.5px solid var(--bd);
  height:32px;padding:0 10px;font-size:11px;border-radius:10px;
}
.btn-calm:active{background:var(--em-s);color:var(--em)}
.btn-calm.danger{color:var(--rose);border-color:rgba(251,113,133,0.22);background:rgba(251,113,133,0.08)}

/* Rich Diagnostic Telemetry Suite (v5.9.11) */
.diag-hero{display:flex;align-items:center;gap:12px;width:100%}
.place-card{
  flex:1;min-width:0;background:var(--s2);border:0.5px solid var(--bd);border-radius:15px;
  padding:10px 11px;display:flex;flex-direction:column;gap:6px;
}
.place-row{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px}
.place-k{color:var(--mu)}
.place-v{font-family:var(--mono);font-weight:700;color:var(--tx);font-size:11.5px;text-align:left;direction:ltr}
.speed-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;width:100%}
.speed-card{
  background:var(--s2);border:0.5px solid var(--bd);border-radius:14px;padding:9px 8px;
  display:flex;flex-direction:column;gap:4px;text-align:center;
}
.speed-k{font-size:10px;color:var(--mu);font-weight:600}
.speed-v{font-family:var(--mono);font-size:14px;font-weight:700;color:var(--tx);line-height:1.15}
.speed-s{font-family:var(--mono);font-size:9.5px;color:var(--mu)}
.speed-bar{height:4px;border-radius:99px;background:var(--s3);overflow:hidden;margin-top:2px}
.speed-bar-fill{height:100%;width:0%;border-radius:99px;background:var(--em);transition:width .65s cubic-bezier(0.22,1,0.36,1)}
.speed-bar-fill.sky{background:var(--sky)}
.speed-bar-fill.vio{background:var(--vio)}
.svc-head{display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:2px}
.svc-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%}
.svc-item{
  display:flex;align-items:center;justify-content:space-between;gap:7px;
  padding:7px 9px;border-radius:12px;background:var(--s2);border:0.5px solid var(--bd);
  animation:cardStagger var(--m3-spring-fast) both;
}
.svc-item.open{border-color:rgba(16,185,129,0.28)}
.svc-item.limited{border-color:rgba(245,158,11,0.3)}
.svc-item.blocked{border-color:rgba(251,113,133,0.3)}
.svc-l{display:flex;align-items:center;gap:7px;min-width:0}
.svc-ic{
  width:26px;height:26px;border-radius:8px;display:grid;place-items:center;flex-shrink:0;color:#fff;
}
.svc-ic svg{width:15px;height:15px;display:block}
.svc-item.scanning{border-color:rgba(56,189,248,0.32);background:linear-gradient(90deg,var(--s2),var(--s3),var(--s2));background-size:200% 100%;animation:svcScan 1.1s linear infinite}
.svc-st.scanning{background:var(--sky-s);color:var(--sky)}
@keyframes svcScan{0%{background-position:200% 0}100%{background-position:-200% 0}}
.speed-card.testing{border-color:rgba(56,189,248,0.45);box-shadow:0 0 0 2px rgba(56,189,248,0.12)}
.svc-name{font-size:11.5px;font-weight:700;color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svc-ms{font-family:var(--mono);font-size:9.5px;color:var(--mu)}
.svc-st{font-size:10px;font-weight:700;padding:2px 6px;border-radius:99px;flex-shrink:0}
.svc-st.open{background:var(--em-s);color:var(--em)}
.svc-st.limited{background:var(--amb-s);color:var(--amb)}
.svc-st.blocked{background:var(--rose-s);color:var(--rose)}


/* Adaptive Responsive Layout: Tablet (768px+) & Desktop / Wide Monitor (1080px+) */
@media (min-width:768px){
  html,body{font-size:14px}
  .app{max-width:980px;padding:18px 22px 96px;gap:14px}
  .top{padding:11px 16px}
  .card{padding:16px 18px;gap:13px;min-width:0}
  .pane.on > .card,.ad-pane.on > .card{min-width:0;height:100%}
  #pane-deploy.on{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:14px}
  #pane-deploy.on > .card > .btn.full:last-child{margin-top:auto}
  #myPanelsList,#cfProjectsList{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:10px!important}
  #myPanelsList > .p-card,#cfProjectsList > .p-card{height:100%;min-width:0}
  .p-card .p-act-row{margin-top:auto}
  .svc-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .kpi-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  #adUserList{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:8px!important}
  #adUserList > *{height:100%;min-width:0}
  #ad-tools.on{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;grid-auto-flow:dense;gap:14px}
  #ad-tools.on > .card > .btn.full:last-child{margin-top:auto}
  #ad-alerts.on{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:14px}
  .bnav{
    left:50%;right:auto;bottom:14px;transform:translateX(-50%);
    width:min(540px,calc(100% - 32px));border-radius:999px;
    border:0.5px solid var(--bd-hi);box-shadow:0 12px 34px rgba(0,0,0,0.45);
    padding:6px 10px;
  }
  .sheet-bg{align-items:center;padding:24px}
  .sheet{width:min(560px,100%);border-radius:24px;border:0.5px solid var(--bd-hi);max-height:84vh}
}
@media (min-width:1080px){
  .app{max-width:1280px;padding:22px 28px 34px;padding-inline-start:118px;gap:16px}
  #myPanelsList,#cfProjectsList{grid-template-columns:repeat(auto-fit,minmax(320px,1fr));align-items:stretch}
  #adUserList{grid-template-columns:repeat(auto-fit,minmax(290px,1fr));align-items:stretch}
  #pane-tools.on{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;grid-auto-flow:dense;gap:16px}
  #pane-tools.on > .card > .btn.full:last-child{margin-top:auto}
  #ad-overview.on{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:16px}
  #ad-overview.on > .card:first-child{grid-column:1 / -1}
  /* M3E Right-Side Navigation Rail for Wide Screens (RTL) */
  .bnav{
    left:auto;right:18px;top:50%;bottom:auto;transform:translateY(-50%);
    width:84px;border-radius:26px;padding:12px 8px;
  }
  .bnav-in,.bnav-in.has-admin{grid-template-columns:1fr;gap:8px}
  .nb{padding:11px 4px;border-radius:18px;gap:5px;font-size:11px}
  .nb svg{width:21px;height:21px}
}

/* Live Relay Scanner & Dedicated Smart Placement (v5.9.11) */
.scan-notice{display:none;flex-direction:column;gap:8px;padding:11px 12px;border-radius:14px;background:linear-gradient(155deg,rgba(14,165,233,.13),rgba(16,185,129,.08));border:1px solid rgba(56,189,248,.34);animation:bcPop .28s cubic-bezier(.22,1,.36,1)}
.scan-notice.show{display:flex}
.scan-notice.done{border-color:rgba(16,185,129,.45);background:linear-gradient(155deg,rgba(16,185,129,.14),rgba(15,23,42,.55))}
.scan-notice-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
.scan-notice-title{font-size:12px;font-weight:700;color:var(--tx)}
.scan-notice-sub{font-size:11px;color:var(--tx2);line-height:1.45}
.scan-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.scan-st{font-size:10px;text-align:center;padding:4px 6px;border-radius:8px;background:rgba(255,255,255,.04);color:var(--mu);border:0.5px solid var(--bd);transition:all .2s}
.scan-st.active{color:#38bdf8;border-color:rgba(56,189,248,.45);background:rgba(56,189,248,.12);font-weight:700}
.scan-st.done{color:var(--em);border-color:rgba(16,185,129,.4);background:rgba(16,185,129,.11);font-weight:700}
.relay-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border-radius:12px;background:var(--s2);border:0.5px solid var(--bd);transition:border-color .2s,transform .2s}
.relay-row.best{border-color:rgba(16,185,129,.55);background:linear-gradient(135deg,rgba(16,185,129,.12),var(--s2))}
.relay-row.dead{opacity:.52}
.relay-meta{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
.relay-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.relay-rank{font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;background:var(--s3);color:var(--tx2)}
.relay-row.best .relay-rank{background:rgba(16,185,129,.22);color:var(--em)}
.relay-addr{font-size:11.5px;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;text-align:left}
.relay-sub{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--mu)}
.relay-ms{font-weight:700;direction:ltr}
.relay-ms.ok{color:var(--em)}
.relay-ms.warn{color:var(--amb)}
.relay-ms.bad{color:var(--rose)}
.relay-acts{display:flex;align-items:center;gap:5px;flex-shrink:0}
.pl-status{display:none;padding:9px 11px;border-radius:12px;font-size:11.5px;line-height:1.5;border:0.5px solid var(--bd);background:var(--s2);color:var(--tx2)}
.pl-status.show{display:block}
.pl-status.ok{border-color:rgba(16,185,129,.45);color:var(--em);background:rgba(16,185,129,.09)}
.pl-status.err{border-color:rgba(244,63,94,.45);color:var(--rose);background:rgba(244,63,94,.09)}

@media (prefers-reduced-motion:reduce){
  .pane.on,.pane.on.dir-next,.pane.on.dir-prev,.pane.on > .card,.ad-pane.on,.ad-pane.on.dir-next,.ad-pane.on.dir-prev,.ad-pane.on > .card,.nb.on svg,.sheet-bg.show,.sheet-bg.show .sheet,.m3-dd.open .m3-dd-panel,.next-step-pulse,.next-step-pulse::after{
    animation:none!important;transition:none!important;
  }
}

/* Force-Join Gate Overlay */
.gate{position:fixed;inset:0;z-index:150;background:var(--bg);display:none;place-items:center;padding:18px}
.gate.show{display:grid}
.gate-card{width:min(400px,100%);background:var(--s1);border:0.5px solid var(--bd-hi);border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:13px;text-align:center}

/* Toast */
.toast{position:fixed;top:14px;left:50%;transform:translateX(-50%) translateY(-16px);z-index:200;padding:8px 16px;border-radius:99px;background:var(--s3);border:0.5px solid var(--bd-hi);color:var(--tx);font-size:12px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}

/* Atomic Live Broadcast Monitor & Completion Animation */
.bc-live{margin-top:12px;padding:12px;border-radius:16px;background:rgba(15,23,42,.72);border:1px solid rgba(56,189,248,.28);display:none;flex-direction:column;gap:10px;position:relative;overflow:hidden}
.bc-live.show{display:flex;animation:bcPop .35s cubic-bezier(.22,1,.36,1)}
.bc-live.done{border-color:rgba(16,185,129,.55);background:linear-gradient(160deg,rgba(6,78,59,.28),rgba(15,23,42,.82))}
.bc-live.err{border-color:rgba(244,63,94,.45)}
@keyframes bcPop{0%{opacity:0;transform:translateY(8px) scale(.97)}100%{opacity:1;transform:translateY(0) scale(1)}}
.bc-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.bc-status-wrap{display:flex;align-items:center;gap:10px;min-width:0}
.bc-orb{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;position:relative;background:rgba(56,189,248,.16);color:#38bdf8}
.bc-orb::before{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid rgba(56,189,248,.45);animation:bcPulse 1.4s ease-out infinite}
.bc-live.done .bc-orb{background:rgba(16,185,129,.22);color:#10b981}
.bc-live.done .bc-orb::before{border-color:rgba(16,185,129,.65);animation:bcBurst .8s ease-out 1 forwards}
@keyframes bcPulse{0%{transform:scale(.85);opacity:.9}100%{transform:scale(1.45);opacity:0}}
@keyframes bcBurst{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.65);opacity:0}}
.bc-orb svg{width:17px;height:17px}
.bc-live:not(.done) .bc-orb svg{animation:bcFly 1.2s ease-in-out infinite}
@keyframes bcFly{0%,100%{transform:translate(0,0)}50%{transform:translate(-2px,-2px) scale(1.08)}}
.bc-headline{font-size:12.5px;font-weight:700;color:#f8fafc;line-height:1.35}
.bc-subline{font-size:11px;color:#94a3b8;margin-top:2px}
.bc-pct{font-family:ui-monospace,monospace;font-size:13px;font-weight:800;color:#38bdf8;flex-shrink:0}
.bc-live.done .bc-pct{color:#10b981}
.bc-bar{height:9px;border-radius:999px;background:rgba(148,163,184,.16);overflow:hidden;position:relative}
.bc-bar-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#0ea5e9,#38bdf8,#10b981);background-size:200% 100%;transition:width .32s cubic-bezier(.22,1,.36,1);animation:bcShimmer 1.6s linear infinite}
.bc-live.done .bc-bar-fill{background:linear-gradient(90deg,#059669,#10b981,#34d399);animation:none}
@keyframes bcShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
.bc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.bc-stat{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:11px;padding:7px 4px;text-align:center}
.bc-stat-v{font-family:ui-monospace,monospace;font-size:13px;font-weight:800;color:#f8fafc;direction:ltr}
.bc-stat-v.ok{color:#34d399}
.bc-stat-v.sky{color:#38bdf8}
.bc-stat-v.err{color:#fb7185}
.bc-stat-v.amb{color:#fbbf24}
.bc-stat-l{font-size:10px;color:#94a3b8;margin-top:2px}
.bc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:#94a3b8}
</style>
</head>
<body>

<!-- Force-Join Gate -->
<div class="gate" id="joinGate">
  <div class="gate-card">
    <div style="display:flex;justify-content:center"><div class="logo" style="width:52px;height:52px;border-radius:16px"><img src="data:image/png;base64,${MILI_LOGO_PNG_B64}" alt="MiLi" style="width:100%;height:100%;object-fit:cover;display:block"></div></div>
    <div style="font-size:16px;font-weight:700">عضویت اجباری MiLiOS</div>
    <div style="font-size:12.5px;color:var(--mu)">برای استفاده رایگان از اپلیکیشن و استقرار پنل، لطفاً در کانال <b>@miliconfig</b> و گروه پشتیبانی عضو شوید:</div>
    <a class="btn btn-sky full" id="gateChBtn" href="https://t.me/miliconfig" target="_blank" rel="noopener">عضویت در کانال @miliconfig</a>
    <a class="btn btn-vio full" id="gateGrBtn" href="https://t.me/+OEOVd3KcJtxmYTE0" target="_blank" rel="noopener">عضویت در گروه پشتیبانی MiLi</a>
    <button class="btn btn-em full" id="gateCheckBtn" type="button" onclick="checkMembership(true)">عضو شدم — بررسی و ورود</button>
  </div>
</div>

<!-- Blocked / Maintenance Gate -->
<div class="gate" id="blockGate">
  <div class="gate-card">
    <div style="display:flex;justify-content:center;color:var(--rose)"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3z"/></svg></div>
    <div style="font-size:16px;font-weight:700;color:var(--rose)" id="blockTitle">دسترسی محدود شده است</div>
    <div style="font-size:12.5px;color:var(--tx2);line-height:1.6" id="blockReason"></div>
    <a class="btn btn-sky full" href="https://t.me/miliconfig" target="_blank" rel="noopener">ارتباط با پشتیبانی (@miliconfig)</a>
  </div>
</div>

<div class="app">
  <header class="top">
    <div class="brand">
      <div class="logo"><img src="data:image/png;base64,${MILI_LOGO_PNG_B64}" alt="MiLi" style="width:100%;height:100%;object-fit:cover;display:block"></div>
      <div>
        <span class="b-name">MiLiOS Deployer</span>
        <span class="b-sub">v5.9.11 · EDGE DEPLOYER</span>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:7px">
      <button type="button" class="theme-btn" title="تغییر تم" onclick="toggleThemeBar()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3c2.1 0 3.7-1.6 3.7-3.7C21 6.7 17 3 12 3z"/></svg></button>
      <span class="pill" id="rolePill">FREE</span>
    </div>
  </header>
  <div class="theme-bar" id="themeBar">
    <button type="button" class="th-dot" data-th="obsidian" onclick="setMiniTheme('obsidian')"><span class="th-sw" style="background:#10b981"></span>زمردی</button>
    <button type="button" class="th-dot" data-th="copper" onclick="setMiniTheme('copper')"><span class="th-sw" style="background:#fb923c"></span>مسی</button>
    <button type="button" class="th-dot" data-th="indigo" onclick="setMiniTheme('indigo')"><span class="th-sw" style="background:#818cf8"></span>نیلی</button>
    <button type="button" class="th-dot" data-th="cyan" onclick="setMiniTheme('cyan')"><span class="th-sw" style="background:#22d3ee"></span>فیروزه‌ای</button>
    <button type="button" class="th-dot" data-th="rose" onclick="setMiniTheme('rose')"><span class="th-sw" style="background:#f472b6"></span>رز بنفش</button>
  </div>

  <!-- TAB 1: DEPLOY (CLEAN 2-STEP GUIDED FLOW) -->
  <section class="pane on" id="pane-deploy">
    <!-- Step 1: Cloudflare Multi-Account Manager -->
    <div class="card">
      <div class="c-head">
        <div class="c-title">
          <span class="step-badge">۱</span>
          <span>حساب‌های کلودفلر من</span>
        </div>
        <button type="button" class="btn-add-acc" id="addAccToggleBtn" onclick="toggleAddAccForm()"><span class="plus-ic">+</span><span>افزودن حساب</span></button>
      </div>
      <div id="cfAccountsList" style="display:flex;flex-direction:column;gap:8px">
        <div style="font-size:11.5px;color:var(--mu);text-align:center;padding:6px">در حال بارگذاری حساب‌ها...</div>
      </div>
      <div id="addAccForm" style="display:none;flex-direction:column;gap:10px;margin-top:4px;padding-top:10px;border-top:.5px solid var(--bd)">
        <div class="field">
          <label>نام دلخواه حساب (اختیاری)</label>
          <input type="text" id="newAccLabel" placeholder="مثلاً اکانت اصلی یا اکانت ۲">
        </div>
        <div class="field">
          <label>توکن API کلودفلر</label>
          <input type="password" id="newAccToken" class="mono" placeholder="cfat_..." oninput="updateNextStepHighlight()">
        </div>
        <div class="row2">
          <button type="button" class="btn sm btn-em" id="saveAccBtn" onclick="addCfAccount()">تأیید و ذخیره حساب</button>
          <a class="btn sm btn-tonal" id="autoTokenBtn" href="/auto-token" target="_blank" rel="noopener">ساخت توکن ۱ کلیک</a>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:.5px solid var(--bd)">
        <button type="button" class="btn sm btn-calm full" id="banCheckBtn" onclick="runAccountBanCheck()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          <span>تست سلامت و تشخیص بن حساب کلودفلر</span>
        </button>
        <div class="ban-box" id="banCheckResult"></div>
      </div>
    </div>

    <!-- Step 2: One-Click Deploy -->
    <div class="card">
      <div class="c-head">
        <div class="c-title">
          <span class="step-badge">۲</span>
          <span>استقرار تک‌کلیکی پنل MiLiOS</span>
        </div>
        <span class="pill" id="deployAccPill">در حال بررسی...</span>
      </div>

      <div class="sub-card" id="deployActiveAccBar" style="padding:8px 11px;font-size:11.5px;color:var(--mu)">
        در حال بارگذاری حساب فعال کلودفلر...
      </div>

      <div class="field">
        <label>بستر استقرار رایگان</label>
        <div class="seg">
          <button type="button" class="seg-b on" id="tgt-worker" onclick="setTarget('worker')">Cloudflare Workers</button>
          <button type="button" class="seg-b" id="tgt-pages" onclick="setTarget('pages')">Cloudflare Pages</button>
        </div>
        <div id="targetHint" style="font-size:11px;color:var(--mu);margin-top:4px;line-height:1.5">Workers: نصب سریع و مستقیم با Smart Placement خودکار روی لبه کلودفلر.</div>
      </div>

      <div class="field">
        <label>نام پروژه (اختیاری — خالی = نام خودکار)</label>
        <input type="text" id="projName" class="mono" placeholder="auto project name">
      </div>

      <button class="btn btn-em full" type="button" id="deployBtn" onclick="startAnimatedDeploy()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12h14"/><path d="M13 5l7 7-7 7"/></svg>
        <span>نصب و راه‌اندازی خودکار پنل</span>
      </button>

      <!-- Animated 5-Step Progress -->
      <div class="prog-box" id="deployProg">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700">
          <span id="progLabel">در حال شروع...</span>
          <span class="mono" id="progPct">0%</span>
        </div>
        <div class="prog-track"><div class="prog-fill" id="progFill"></div></div>
        <div id="progSteps"></div>
      </div>

      <!-- Deploy Result -->
      <div class="sub-card" id="deployRes" style="display:none"></div>
    </div>
  </section>

  <!-- TAB 2: UNIFIED ACCOUNT-AWARE PANEL MANAGER -->
  <section class="pane" id="pane-manage">
    <div class="upd-banner" id="outdatedPanelsBanner">
      <div class="c-head" style="margin:0">
        <div class="c-title" style="color:var(--amb)">
          <svg style="color:var(--amb)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
          <span id="outdatedBannerTitle">پنل‌های نیازمند آپدیت</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="pill amb" id="outdatedLatestPill">آخرین نسخه</span>
          <button class="btn sm btn-calm" type="button" onclick="dismissOutdatedBanner()">بعداً</button>
        </div>
      </div>
      <div style="font-size:11.5px;color:var(--tx2);line-height:1.45">نسخه پنل‌های زیر از آخرین نسخه MiLi-Panel عقب‌تر است. برای دریافت آخرین اصلاحات و پایداری بیشتر، روی آپدیت بزنید:</div>
      <div id="outdatedPanelsList" style="display:flex;flex-direction:column;gap:6px"></div>
    </div>
    <div class="card">
      <div class="c-head">
        <div class="c-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style="color:var(--sky)"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
          <span>فیلتر بر اساس حساب کلودفلر</span>
        </div>
        <span class="pill" id="manageAccCount">۰ حساب</span>
      </div>
      <div id="cfAccountsManage" class="acc-strip">
        <div style="font-size:11.5px;color:var(--mu)">در حال بارگذاری...</div>
      </div>
      <div id="manageAccSummary" style="font-size:11px;color:var(--mu)">برای دیدن پنل‌های هر حساب، روی نام آن بزنید.</div>
    </div>

    <div class="card">
      <div class="c-head">
        <div class="c-title">
          <svg style="color:var(--em)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/></svg>
          <span>مدیریت، آپدیت و تعمیر پنل‌ها</span>
        </div>
        <button class="btn sm btn-calm" id="manageFetchCfBtn" type="button" onclick="refreshActiveManageView()">↻ همگام‌سازی</button>
      </div>
      <div class="seg">
        <button type="button" class="seg-b on" id="mview-saved" onclick="setManageView('saved')">پنل‌های این حساب <span class="mono" id="mvSavedCnt">(0)</span></button>
        <button type="button" class="seg-b" id="mview-cf" onclick="setManageView('cf')">کل پروژه‌های کلودفلر <span class="mono" id="mvCfCnt"></span></button>
      </div>
      <div id="manageSavedWrap">
        <div class="list" id="myPanelsList" style="max-height:none;overflow:visible;gap:8px">
          <div style="text-align:center;color:var(--mu);padding:12px;font-size:12px">در حال بارگذاری پنل‌ها...</div>
        </div>
      </div>
      <div id="manageCfWrap" style="display:none">
        <div style="font-size:11px;color:var(--mu);margin-bottom:8px">پروژه‌های زنده Worker و Pages روی حساب انتخاب‌شده — بدون حذف کاربران آپدیت یا تعمیر می‌شوند.</div>
        <div class="list" id="cfProjectsList" style="max-height:none;overflow:visible;gap:8px">
          <div style="text-align:center;color:var(--mu);padding:14px;font-size:12px">دکمه همگام‌سازی را بزنید</div>
        </div>
      </div>
    </div>
  </section>

  <!-- TAB 3: LIVE TEST, BACKUP & PROXIES -->
  <section class="pane" id="pane-tools">
    <div class="card">
      <div class="c-head">
        <div class="c-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l5-5"/></svg>
          <span>پزشک هوشمند و تست سلامت پنل</span>
        </div>
        <span class="pill" id="pingBadge">READY</span>
      </div>
      <div class="row2" id="healthPickerWrap" style="display:none">
        <div class="field">
          <label>۱. حساب کلودفلر</label>
          <div class="m3-dd" id="dd-diagAcc"></div>
        </div>
        <div class="field">
          <label>۲. انتخاب پنل</label>
          <div class="m3-dd" id="dd-diagPanel"></div>
        </div>
      </div>
      <div class="field">
        <label>آدرس پنل برای تست (خودکار یا دلخواه)</label>
        <input type="url" id="testUrl" class="mono" placeholder="https://your-panel.workers.dev" autocomplete="off" oninput="updateNextStepHighlight()">
      </div>
      <button class="btn btn-em full" type="button" id="pingBtn" onclick="runAnimatedPing()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        <span>شروع اسکن کامل سلامت، سرعت و خطای ۱۱۰۱</span>
      </button>
      <div class="radar-wrap" style="padding:6px 0 2px;gap:11px">
        <div class="diag-hero">
          <div class="h-ring-wrap" style="width:102px;height:102px;flex-shrink:0">
            <svg viewBox="0 0 116 116" style="width:102px;height:102px">
              <circle class="h-ring-bg" cx="58" cy="58" r="50"/>
              <circle class="h-ring-fg" id="healthRingFg" cx="58" cy="58" r="50" stroke-dasharray="314" stroke-dashoffset="314"/>
            </svg>
            <div class="h-ring-center" id="pingRadar">
              <div class="radar-ms" id="radarMs">--</div>
              <div class="radar-sub" id="radarSub">SCORE</div>
            </div>
          </div>
          <div class="place-card">
            <div class="place-row"><span class="place-k">Smart Placement</span><span class="pill" id="htPlacement">آماده اسکن</span></div>
            <div class="place-row"><span class="place-k">دیتاسنتر لبه</span><span class="place-v" id="htColo">--</span></div>
            <div class="place-row"><span class="place-k">دیتابیس / نسخه</span><span class="place-v" id="htDbVer">--</span></div>
          </div>
        </div>

        <div class="speed-grid" id="speedGrid" style="display:none">
          <div class="speed-card">
            <span class="speed-k">پینگ و جیتر</span>
            <span class="speed-v" id="spPing">--</span>
            <span class="speed-s" id="spJitter">jitter --</span>
            <div class="speed-bar"><div class="speed-bar-fill" id="spPingBar"></div></div>
          </div>
          <div class="speed-card">
            <span class="speed-k">سرعت دانلود</span>
            <span class="speed-v" style="color:var(--sky)" id="spDown">--</span>
            <span class="speed-s">Mbps · Edge</span>
            <div class="speed-bar"><div class="speed-bar-fill sky" id="spDownBar"></div></div>
          </div>
          <div class="speed-card">
            <span class="speed-k">سرعت آپلود</span>
            <span class="speed-v" style="color:var(--vio)" id="spUp">--</span>
            <span class="speed-s">Mbps · Edge</span>
            <div class="speed-bar"><div class="speed-bar-fill vio" id="spUpBar"></div></div>
          </div>
        </div>

        <div id="healthChecks" class="chip-row" style="justify-content:center;display:none"></div>

        <div class="svc-head" id="svcHead" style="display:none">
          <span style="font-size:12px;font-weight:700">دسترسی سرویس‌های محبوب</span>
          <span class="pill" id="svcSummary">--</span>
        </div>
        <div class="svc-grid" id="svcGrid" style="display:none"></div>

        <div id="pingReport" style="font-size:11.5px;color:var(--tx2);text-align:center;line-height:1.55"></div>
        <button class="btn sm btn-amb full" id="healthRepairBtn" type="button" style="display:none" onclick="repairTestedPanelInPlace()">آپدیت و تعمیر همین پنل (درجا)</button>
      </div>
    </div>

    <div class="card">
      <div class="c-head">
        <div class="c-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/></svg>
          <span>بکاپ و بازیابی پنل‌ها و حساب‌ها</span>
        </div>
      </div>
      <div style="font-size:11.5px;color:var(--mu)">خروجی کامل JSON شامل تمام پنل‌ها و حساب‌های کلودفلر شماست.</div>
      <div class="row2">
        <button class="btn btn-tonal" type="button" onclick="downloadMiniBackup()">دانلود بکاپ JSON</button>
        <button class="btn" type="button" onclick="document.getElementById('userBackupFile').click()">انتخاب فایل بکاپ</button>
      </div>
      <input type="file" id="userBackupFile" accept=".json,application/json" style="display:none" onchange="handleBackupFile(this, 'userRestoreJson', restoreUserBackup)">
      <div class="field">
        <label>یا محتوای فایل بکاپ JSON را اینجا جای‌گذاری کنید</label>
        <textarea id="userRestoreJson" class="mono" rows="2" placeholder='{"panels":[...],"accounts":[...]}'></textarea>
      </div>
      <button class="btn btn-em full" type="button" onclick="restoreUserBackup()">وارد کردن و بازیابی بکاپ</button>
    </div>

    <div class="card" id="relayScannerCard">
      <div class="c-head">
        <div class="c-title">
          <svg style="color:var(--em)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>
          <span>اسکن زنده پروکسی آی‌پی و اعمال روی پنل</span>
        </div>
        <span class="pill em" id="relayScanBadge">۲۱ کشور</span>
      </div>
      <div style="font-size:11.5px;color:var(--mu);line-height:1.55">استخر پیش‌فرض پنل هنگام نصب خودکار پر می‌شود. اینجا می‌توانید آی‌پی‌های تازه (DoH + مخزن) هر کشور را زنده تست و از سریع‌ترین تا کندترین مرتب کنید و با یک لمس روی کل پنل اعمال نمایید.</div>
      <div class="row2" id="relayPickerWrap" style="display:none">
        <div class="field" style="margin:0"><label>حساب کلودفلر</label><div class="m3-dd" id="dd-relAcc"></div></div>
        <div class="field" style="margin:0"><label>پنل مقصد</label><div class="m3-dd" id="dd-relPanel"></div></div>
      </div>
      <div class="m3-dd" id="dd-proxyCc"></div>
      <div class="row2">
        <button class="btn btn-em" type="button" id="btnScanRelays" onclick="runLiveProxyScan()">اسکن زنده و مرتب‌سازی</button>
        <button class="btn btn-tonal" type="button" id="btnApplyBestRelay" onclick="applyBestRelayToPanel()">اعمال بهترین روی پنل</button>
      </div>
      <div class="scan-notice" id="proxyScanBanner">
        <div class="scan-notice-hd">
          <span class="scan-notice-title" id="proxyScanTitle">لطفاً تا پایان مراحل صبر کنید...</span>
          <span class="mono" style="font-size:11px;color:var(--sky);font-weight:700" id="proxyScanPct">0%</span>
        </div>
        <div class="scan-notice-sub" id="proxyScanSub">در حال آماده‌سازی هسته اسکن هم‌زمان...</div>
        <div class="bc-bar"><div class="bc-bar-fill" id="proxyScanBarFill" style="width:0%"></div></div>
        <div class="scan-steps">
          <div class="scan-st" id="pSt1">۱. استخراج DoH</div>
          <div class="scan-st" id="pSt2">۲. تست و مرتب‌سازی</div>
          <div class="scan-st" id="pSt3">۳. سرعت دانلود/آپلود</div>
        </div>
      </div>
      <div class="h-tiles" id="relaySpeedVerify" style="display:none;grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="h-tile"><span class="h-tile-k">بهترین پینگ</span><span class="h-tile-v" style="color:var(--em)" id="relBestMs">--</span></div>
        <div class="h-tile"><span class="h-tile-k">دانلود مسیر</span><span class="h-tile-v" style="color:var(--sky)" id="relDownMbps">--</span></div>
        <div class="h-tile"><span class="h-tile-k">آپلود مسیر</span><span class="h-tile-v" style="color:var(--vio)" id="relUpMbps">--</span></div>
      </div>
      <div class="list" id="proxyList" style="max-height:360px;overflow-y:auto;padding-bottom:4px"></div>
    </div>

    <div class="card" id="placementControlCard">
      <div class="c-head">
        <div class="c-title">
          <svg style="color:var(--sky)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          <span>تنظیم و تشخیص Smart Placement کل پنل</span>
        </div>
        <button class="btn sm btn-calm" type="button" id="btnDetectPl" onclick="detectPanelPlacement()">تشخیص دیتاسنتر</button>
      </div>
      <div style="font-size:11.5px;color:var(--mu);line-height:1.55">دیتاسنتر و کشور فعلی اجرای پنل را تشخیص دهید و حالت Placement را روی هوشمند (Smart)، کشور/دیتاسنتر دلخواه یا نزدیک‌ترین لبه تنظیم کنید.</div>
      <div class="row2" id="plPickerWrap" style="display:none">
        <div class="field" style="margin:0"><label>حساب کلودفلر</label><div class="m3-dd" id="dd-plAcc"></div></div>
        <div class="field" style="margin:0"><label>پنل مقصد</label><div class="m3-dd" id="dd-plPanel"></div></div>
      </div>
      <div class="h-tiles" id="plDetectBox" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="h-tile"><span class="h-tile-k">حالت فعلی</span><span class="h-tile-v" style="color:var(--sky);font-size:11.5px" id="plCurMode">--</span></div>
        <div class="h-tile"><span class="h-tile-k">دیتاسنتر و کشور</span><span class="h-tile-v" style="color:var(--em);font-size:11px" id="plCurColo">--</span></div>
        <div class="h-tile"><span class="h-tile-k">منطقه هدف</span><span class="h-tile-v" style="color:var(--vio);font-size:10.5px" id="plCurReg">--</span></div>
      </div>
      <div class="seg" id="plModeSeg" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <button type="button" class="seg-b on" data-pl="smart" onclick="setPlacementMode('smart')">هوشمند (Smart)</button>
        <button type="button" class="seg-b" data-pl="targeted" onclick="setPlacementMode('targeted')">کشور / دیتاسنتر</button>
        <button type="button" class="seg-b" data-pl="off" onclick="setPlacementMode('off')">نزدیک کاربر</button>
      </div>
      <div class="field" id="plRegionWrap" style="display:none;margin:0">
        <label>انتخاب کشور و دیتاسنتر کلود</label>
        <div class="m3-dd" id="dd-plRegion"></div>
      </div>
      <button class="btn btn-sky full" type="button" id="btnApplyPlacement" onclick="applyPanelPlacement()">اعمال Placement روی پنل انتخابی</button>
      <div class="pl-status" id="plStatusBox"></div>
    </div>
  </section>

  <!-- TAB 4: PRO ADMIN CENTER (STRICTLY VISIBLE ONLY FOR ADMIN) -->
  <section class="pane" id="pane-admin">
    <div class="ad-tabs">
      <button type="button" class="ad-tab on" data-ad="overview" onclick="goAdminSub('overview')">آمار و کلودفلر</button>
      <button type="button" class="ad-tab" data-ad="users" onclick="goAdminSub('users')">کاربران</button>
      <button type="button" class="ad-tab" data-ad="alerts" onclick="goAdminSub('alerts')">هشدارها<span class="ad-badge" id="adAlertBadge">0</span></button>
      <button type="button" class="ad-tab" data-ad="tools" onclick="goAdminSub('tools')">ابزارها</button>
    </div>

    <!-- SUB-TAB 1: OVERVIEW, CLOUDFLARE REQUESTS & SECURITY RULES -->
    <div class="ad-pane on" id="ad-overview">
      <div class="card">
        <div class="c-head">
          <div class="c-title">
            <svg style="color:var(--rose)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3z"/></svg>
            <span>نمای کلی اکوسیستم</span>
          </div>
          <button class="btn sm btn-calm" type="button" onclick="loadAdminStats()">↻ بروزرسانی</button>
        </div>
        <div class="kpi-grid">
          <div class="kpi"><span class="kpi-k">کل کاربران</span><span class="kpi-v" id="adUsers">0</span><span class="kpi-s" id="adUsersSub">فعال: 0 | VIP: 0</span></div>
          <div class="kpi"><span class="kpi-k">کل نصب‌ها</span><span class="kpi-v" id="adInst">0</span><span class="kpi-s" id="adInstSub">امروز: 0</span></div>
          <div class="kpi"><span class="kpi-k">ریکوئست امروز ربات</span><span class="kpi-v" style="color:var(--sky)" id="adReqs">0</span><span class="kpi-s" id="adReqsSub">CF API: 0</span></div>
          <div class="kpi"><span class="kpi-k">مسدود / هشدار</span><span class="kpi-v" style="color:var(--rose)" id="adSecStat">0 / 0</span><span class="kpi-s" id="adErrSub">خطای امروز: 0</span></div>
        </div>
      </div>

      <div class="card">
        <div class="c-head">
          <div class="c-title">
            <svg style="color:var(--sky)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
            <span>نمودار ۲۴ ساعته و ریکوئست کلودفلر</span>
          </div>
          <button class="btn sm btn-tonal" type="button" id="cfUsageBtn" onclick="loadCfLiveUsage()">آمار زنده CF</button>
        </div>
        <div class="bars" id="adReqBars"></div>
        <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--mu)" class="mono">
          <span>24h ago</span><span id="adReqLegend">Workers / Pages: 0 / 0</span><span>Now</span>
        </div>
        <div class="h-tiles" id="cfUsageBox" style="display:none">
          <div class="h-tile"><span class="h-tile-k">ریکوئست ۲۴h کلودفلر</span><span class="h-tile-v" style="color:var(--em)" id="cfReq24">--</span></div>
          <div class="h-tile"><span class="h-tile-k">خطاهای ۲۴h کلودفلر</span><span class="h-tile-v" style="color:var(--rose)" id="cfErr24">--</span></div>
          <div class="h-tile"><span class="h-tile-k">Workers / Pages</span><span class="h-tile-v" id="cfWPCount">--</span></div>
          <div class="h-tile"><span class="h-tile-k">دیتابیس‌های D1</span><span class="h-tile-v" id="cfD1Count">--</span></div>
        </div>
      </div>

      <div class="card">
        <div class="c-title">
          <svg style="color:var(--amb)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>قوانین ضدتخلف، محدودیت و عضویت</span>
        </div>
        <div class="row2">
          <div class="field">
            <label>هشدار ادمین بعد از N توکن</label>
            <input type="number" id="secMaxTok" class="mono" min="2" max="100" value="10">
          </div>
          <div class="field">
            <label>سقف نصب روزانه هر کاربر</label>
            <input type="number" id="secMaxDep" class="mono" min="1" max="200" value="10">
          </div>
        </div>
        <div class="sw-row">
          <div><div style="font-size:12px;font-weight:700">مسدودسازی خودکار در تخلف توکن</div><div style="font-size:10.5px;color:var(--mu)">در صورت عبور از آستانه توکن، کاربر خودکار بلاک شود</div></div>
          <button type="button" class="sw danger" id="swAutoBlk" onclick="this.classList.toggle('on')"></button>
        </div>
        <div class="sw-row">
          <div><div style="font-size:12px;font-weight:700">حالت تعمیرات (Maintenance)</div><div style="font-size:10.5px;color:var(--mu)">محدودکردن موقت ربات و مینی‌اپ فقط برای ادمین</div></div>
          <button type="button" class="sw danger" id="swMaint" onclick="this.classList.toggle('on')"></button>
        </div>
        <button class="btn sm btn-em full" type="button" onclick="saveSecurityRules()">ذخیره قوانین امنیتی و محدودیت‌ها</button>

        <div style="border-top:0.5px solid var(--bd);padding-top:10px;display:flex;flex-direction:column;gap:7px">
          <div style="font-size:11.5px;font-weight:700">شناسه عددی گروه عضویت اجباری (اختیاری)</div>
          <div style="display:flex;gap:7px">
            <input type="text" id="grpChatId" class="mono" placeholder="خالی = خاموش (فقط کانال)">
            <button class="btn sm btn-tonal" type="button" onclick="saveGroupId()">ذخیره و تست</button>
          </div>
          <button class="btn sm btn-calm danger full" type="button" onclick="disableGroupCheck()">خاموش کردن چک گروه (فقط کانال @miliconfig)</button>
          <div id="forceJoinDiag" style="font-size:11px;color:var(--mu);line-height:1.6"></div>
        </div>
      </div>
    </div>

    <!-- SUB-TAB 2: ADVANCED USER MANAGEMENT -->
    <div class="ad-pane" id="ad-users">
      <div class="card">
        <div class="c-head">
          <div class="c-title">
            <svg style="color:var(--em)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span>مدیریت پیشرفته کاربران</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="pill sky" id="adUserCountPill">0 کاربر</span>
            <button type="button" class="btn sm btn-tonal" style="padding:4px 9px;min-height:28px" onclick="loadAdminUsers()" title="بروزرسانی">↻</button>
          </div>
        </div>
        <input type="search" id="adUserSearch" placeholder="جستجو با نام، @یوزرنیم یا آیدی عددی..." oninput="debouncedLoadUsers()">
        <div class="chip-row" id="adUserFilters">
          <button type="button" class="chip on" data-f="all" onclick="setUserFilter('all')">همه</button>
          <button type="button" class="chip" data-f="heavy" onclick="setUserFilter('heavy')">پرمصرف</button>
          <button type="button" class="chip" data-f="warned" onclick="setUserFilter('warned')">هشداردار</button>
          <button type="button" class="chip" data-f="vip" onclick="setUserFilter('vip')">VIP</button>
          <button type="button" class="chip" data-f="blocked" onclick="setUserFilter('blocked')">مسدود</button>
        </div>
        <div class="list" id="adUserList" style="max-height:none;overflow:visible;gap:6px"></div>
        <div id="adUserPager" style="display:none;gap:8px;margin-top:6px">
          <button type="button" class="btn sm btn-calm" style="flex:1" id="adUserMoreBtn" onclick="loadMoreAdminUsers()">بارگذاری بیشتر</button>
          <button type="button" class="btn sm btn-tonal" style="flex:1" id="adUserAllBtn" onclick="loadAllAdminUsers()">نمایش همه کاربران</button>
        </div>
      </div>
    </div>

    <!-- SUB-TAB 3: SECURITY ALERTS & ERROR LOGS -->
    <div class="ad-pane" id="ad-alerts">
      <div class="card">
        <div class="c-head">
          <div class="c-title">
            <svg style="color:var(--amb)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span>هشدارهای تخلف و مصرف بالا</span>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn sm btn-tonal" type="button" onclick="resolveAlert('ALL', this)">تأیید همه</button>
            <button class="btn sm btn-rose" type="button" onclick="clearResolvedAlerts(this)">پاک‌سازی</button>
          </div>
        </div>
        <div class="chip-row" id="adAlertFilters">
          <button type="button" class="chip on" data-af="unread" onclick="setAlertFilter('unread')">بررسی‌نشده</button>
          <button type="button" class="chip" data-af="resolved" onclick="setAlertFilter('resolved')">بررسی‌شده</button>
          <button type="button" class="chip" data-af="all" onclick="setAlertFilter('all')">همه</button>
        </div>
        <div class="list" id="adAlertsList" style="max-height:none;overflow:visible;gap:8px"></div>
      </div>

      <div class="card">
        <div class="c-head">
          <div class="c-title">
            <svg style="color:var(--rose)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
            <span>گزارش خطاهای اخیر سیستم</span>
          </div>
          <button class="btn sm btn-rose" type="button" onclick="clearAdminErrors()">پاک کردن</button>
        </div>
        <div class="list" id="adErrList" style="max-height:none;overflow:visible;gap:6px"></div>
      </div>
    </div>

    <!-- SUB-TAB 4: ADMIN TOOLS (DIRECT MSG, BROADCAST, BOT SWAP, FULL BACKUP) -->
    <div class="ad-pane" id="ad-tools">
      <div class="card">
        <div class="c-title"><svg style="color:var(--em)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>ارسال پیام مستقیم به کاربر</span></div>
        <div class="field">
          <label>شناسه عددی تلگرام کاربر</label>
          <input type="text" id="dmUserId" class="mono" placeholder="مثلاً 7184081656">
        </div>
        <div class="field">
          <label>متن پیام (پشتیبانی از HTML)</label>
          <textarea id="dmText" rows="2" placeholder="متن پیام خود را بنویسید..."></textarea>
        </div>
        <button class="btn btn-em full" type="button" onclick="sendDirectMsg()">ارسال پیام مستقیم</button>
      </div>

      <div class="card" id="botOtaCard">
        <div class="c-head">
          <div class="c-title"><svg style="color:var(--em)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg><span>آپدیت خودکار هسته ربات</span></div>
          <span class="pill" id="botOtaBadge">v5.9.11</span>
        </div>
        <div class="h-tiles">
          <div class="h-tile"><span class="h-tile-k">نسخه فعلی</span><span class="h-tile-v" id="botCurVer">v5.9.11</span></div>
          <div class="h-tile"><span class="h-tile-k">آخرین نسخه گیت‌هاب</span><span class="h-tile-v" style="color:var(--em)" id="botLatVer">--</span></div>
        </div>
        <div class="row2">
          <div class="field">
            <label>نام پروژه کلودفلر</label>
            <input type="text" id="botOtaProj" class="mono" dir="ltr" placeholder="auto">
          </div>
          <div class="field">
            <label>نوع استقرار</label>
            <select id="botOtaTarget" style="font-size:13px">
              <option value="pages">Pages</option>
              <option value="worker">Worker</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label>توکن کلودفلر ربات (فقط یک‌بار برای ذخیره دائمی)</label>
          <input type="password" id="botOtaTok" class="mono" dir="ltr" placeholder="cfat_...">
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-tonal" type="button" style="min-width:105px" onclick="checkBotSelfUpdate()">بررسی نسخه</button>
          <button class="btn btn-em full" id="botOtaApplyBtn" type="button" onclick="applyBotSelfUpdate()">اعمال آپدیت خودکار</button>
        </div>
        <div id="botOtaStatus" style="font-size:11.5px;color:var(--mu)"></div>
      </div>

      <div class="card" id="botWebhookCard">
        <div class="c-head">
          <div class="c-title"><svg style="color:var(--sky)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>بررسی و قفل وب‌هوک تلگرام</span></div>
          <span class="pill" id="whMatchBadge">آماده</span>
        </div>
        <div style="font-size:11.5px;color:var(--mu);line-height:1.5">بررسی کنید ربات تلگرام دقیقاً به کدام آدرس کلودفلر متصل است و در صورت تداخل با نسخه‌های قدیمی، با یک لمس روی همین نسخه قفلش کنید.</div>
        <div class="url-row" id="whUrlBox" style="display:none"><span class="url-txt" id="whUrlTxt">--</span></div>
        <div id="whMetaTxt" style="font-size:11px;color:var(--tx2)"></div>
        <div class="row2">
          <button class="btn btn-tonal" type="button" id="btnCheckWh" onclick="checkAdminWebhook()">بررسی وب‌هوک</button>
          <button class="btn btn-em" type="button" id="btnRelockWh" onclick="relockAdminWebhook()">قفل روی همین نسخه</button>
        </div>
      </div>

      <div class="card">
        <div class="c-title"><svg style="color:var(--sky)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg><span>ارسال پیام همگانی اتمیک</span></div>
        <div class="field">
          <label>متن پیام برای تمامی کاربران (پشتیبانی از HTML)</label>
          <textarea id="bcText" rows="3" placeholder="متن پیام همگانی را بنویسید..."></textarea>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-em full" id="bcSendBtn" type="button" onclick="sendBroadcast()">ارسال به تمامی کاربران ربات</button>
          <button class="btn" id="bcStopBtn" type="button" style="display:none;min-width:74px;background:rgba(244,63,94,.18);color:#fb7185;border:1px solid rgba(244,63,94,.35)" onclick="stopBroadcast()">توقف</button>
        </div>
        <div class="bc-live" id="bcLiveBox">
          <div class="bc-head">
            <div class="bc-status-wrap">
              <div class="bc-orb" id="bcOrb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></div>
              <div>
                <div class="bc-headline" id="bcHeadline">در حال آماده‌سازی ارسال اتمیک...</div>
                <div class="bc-subline" id="bcSubline">به‌صورت دسته‌ای بدون محدودیت کلودفلر</div>
              </div>
            </div>
            <div class="bc-pct" id="bcPct">0%</div>
          </div>
          <div class="bc-bar"><div class="bc-bar-fill" id="bcBarFill"></div></div>
          <div class="bc-stats">
            <div class="bc-stat"><div class="bc-stat-v ok" id="bcSent">0</div><div class="bc-stat-l">ارسال موفق</div></div>
            <div class="bc-stat"><div class="bc-stat-v sky" id="bcTotal">0</div><div class="bc-stat-l">کل کاربران</div></div>
            <div class="bc-stat"><div class="bc-stat-v err" id="bcFail">0</div><div class="bc-stat-l">بلاک/ناموفق</div></div>
            <div class="bc-stat"><div class="bc-stat-v amb" id="bcTime">0.0s</div><div class="bc-stat-l">زمان</div></div>
          </div>
          <div class="bc-foot">
            <span id="bcMetaLeft">دسته ۰</span>
            <span id="bcMetaRight">--</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="c-title"><svg style="color:var(--amb)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span>تعویض ربات (تغییر توکن)</span></div>
        <div class="field">
          <label>توکن جدید BotFather</label>
          <input type="text" id="newBotTok" class="mono" placeholder="123456789:AA...">
        </div>
        <button class="btn btn-tonal full" type="button" onclick="swapBotToken()">تأیید و تعویض ربات فعال</button>
      </div>

      <div class="card">
        <div class="c-head">
          <div class="c-title"><svg style="color:var(--amb)" viewBox="0 0 24 24" fill="none" stroke="currentColor"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/></svg><span>بکاپ و بازیابی کل دیتابیس</span></div>
          <span class="pill amb">FULL DB</span>
        </div>
        <div class="row2">
          <button class="btn btn-tonal" type="button" onclick="downloadAdminBackup()">دانلود بکاپ کل ربات</button>
          <button class="btn" type="button" onclick="document.getElementById('adminBackupFile').click()">انتخاب فایل بکاپ</button>
        </div>
        <input type="file" id="adminBackupFile" accept=".json,application/json" style="display:none" onchange="handleBackupFile(this, 'adminRestoreJson', restoreAdminBackup)">
        <div class="field">
          <label>محتوای JSON بکاپ کامل ادمین</label>
          <textarea id="adminRestoreJson" class="mono" rows="2" placeholder='{"scope":"admin_full",...}'></textarea>
        </div>
        <button class="btn btn-em full" type="button" onclick="restoreAdminBackup()">بازیابی کامل دیتابیس</button>
      </div>
    </div>
  </section>
</div>

<!-- Native App Bottom Navigation -->
<nav class="bnav">
  <div class="bnav-in" id="bnavIn">
    <button type="button" class="nb on" data-t="deploy" onclick="goTab('deploy')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>
      <span>استقرار</span>
    </button>
    <button type="button" class="nb" data-t="manage" onclick="goTab('manage')">
      <span class="nb-badge" id="navManageBadge">0</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
      <span>پنل‌های من</span>
    </button>
    <button type="button" class="nb" data-t="tools" onclick="goTab('tools')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>
      <span>تست و بکاپ</span>
    </button>
    <button type="button" class="nb admin-nb" id="navAdmin" data-t="admin" onclick="goTab('admin')" style="display:none">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3z"/></svg>
      <span>مدیریت</span>
    </button>
  </div>
</nav>

<!-- Delete Cloudflare Account Confirmation Modal -->
<div class="sheet-bg" id="delAccModal" onclick="if(event.target===this)closeDelAccModal()">
  <div class="sheet">
    <div class="sheet-bar"></div>
    <div class="c-head">
      <div class="c-title" style="color:var(--rose)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
        <span>تأیید حذف حساب کلودفلر</span>
      </div>
      <button class="btn sm" style="width:auto;padding:5px 10px" type="button" onclick="closeDelAccModal()">بستن</button>
    </div>
    <div class="sub-card" style="border-color:rgba(244,63,94,.35);background:rgba(244,63,94,.06);padding:10px 12px">
      <div style="font-size:13px;font-weight:700" id="delAccName">--</div>
      <div class="mono" style="font-size:11px;color:var(--mu);margin-top:3px" id="delAccMeta">--</div>
    </div>
    <div style="font-size:12px;color:var(--tx2);line-height:1.7">
      آیا از حذف این حساب کلودفلر مطمئن هستید؟ پنل‌های مستقرشده روی کلودفلر حذف نمی‌شوند، اما توکن این حساب از ربات پاک خواهد شد.
    </div>
    <div class="row2">
      <button class="btn btn-rose" id="confirmDelAccBtn" type="button" onclick="confirmRemoveCfAccount()">بله، حذف شود</button>
      <button class="btn" type="button" onclick="closeDelAccModal()">انصراف</button>
    </div>
  </div>
</div>

<!-- Admin User Detail Bottom Sheet -->
<div class="sheet-bg" id="userModal" onclick="if(event.target===this)closeUserModal()">
  <div class="sheet">
    <div class="sheet-bar"></div>
    <div class="c-head">
      <div>
        <div style="font-size:15px;font-weight:700" id="umName">کاربر</div>
        <div class="mono" style="font-size:11px;color:var(--mu)" id="umMeta">--</div>
      </div>
      <button type="button" class="btn sm" onclick="closeUserModal()">بستن</button>
    </div>
    <div class="h-tiles" id="umStats"></div>
    <div class="sub-card">
      <div style="font-size:12px;font-weight:700">ارسال پیام مستقیم به این کاربر</div>
      <textarea id="umDmText" rows="2" placeholder="پیام دلخواه برای ارسال مستقیم از ربات..."></textarea>
      <button type="button" class="btn sm btn-sky full" onclick="sendModalDm()">ارسال پیام</button>
    </div>
    <div class="sub-card">
      <div style="font-size:12px;font-weight:700">محدودیت، VIP و مسدودسازی</div>
      <div class="row2">
        <div class="field"><label>سقف نصب/روز (0=پیش‌فرض)</label><input type="number" id="umDepLim" class="mono" min="0" max="200"></div>
        <div class="field"><label>سقف توکن (0=پیش‌فرض)</label><input type="number" id="umTokLim" class="mono" min="0" max="100"></div>
      </div>
      <input type="text" id="umBlockReason" placeholder="دلیل مسدودسازی یا یادداشت ادمین...">
      <div class="row3">
        <button type="button" class="btn sm btn-em" onclick="saveModalLimits()">ذخیره سقف</button>
        <button type="button" class="btn sm btn-amb" id="umVipBtn" onclick="toggleModalVip()">VIP</button>
        <button type="button" class="btn sm btn-rose" id="umBlockBtn" onclick="toggleModalBlock()">مسدود</button>
      </div>
      <button type="button" class="btn sm full" onclick="resetModalTokens()">ریست شمارنده توکن‌ها و هشدارهای کاربر</button>
    </div>
    <div class="sub-card">
      <div style="font-size:12px;font-weight:700">پنل‌های ثبت‌شده این کاربر</div>
      <div class="list" id="umPanels" style="max-height:140px"></div>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  try {
    const plat = String(tg.platform || '').toLowerCase();
    const isDesktopLike = ['tdesktop','macos','web','weba','webk'].includes(plat);
    if (isDesktopLike) {
      if (tg.isFullscreen && typeof tg.exitFullscreen === 'function') tg.exitFullscreen();
    } else {
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
    }
  } catch {}
}
/* Fix Telegram WebView first-tap keyboard focus bug */
document.addEventListener('focusin', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) {
    document.body.classList.add('kb-open');
    setTimeout(() => { try { t.scrollIntoView({ behavior:'smooth', block:'center' }); } catch {} }, 220);
  }
});
document.addEventListener('focusout', () => {
  setTimeout(() => {
    const a = document.activeElement;
    if (!a || (a.tagName !== 'INPUT' && a.tagName !== 'TEXTAREA')) {
      document.body.classList.remove('kb-open');
    }
  }, 120);
});
const INIT_DATA = (tg && tg.initData) || '';
let TARGET = 'worker';

let CF_ACCOUNTS = [];
let ACTIVE_ACC_ID = '';
let LOADED_PROJ_ACC_ID = '';

function esc(s){
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function toggleAddAccForm(forceOpen){
  const f = document.getElementById('addAccForm');
  if (!f) return;
  f.style.display = (forceOpen === true || f.style.display === 'none') ? 'flex' : 'none';
  if (f.style.display === 'flex') {
    const inp = document.getElementById('newAccToken');
    if (inp && forceOpen === true) inp.focus();
  }
  updateNextStepHighlight();
}

function renderCfAccounts(){
  const box = document.getElementById('cfAccountsList');
  const mBox = document.getElementById('cfAccountsManage');
  const mCnt = document.getElementById('manageAccCount');
  const depBar = document.getElementById('deployActiveAccBar');
  const depPill = document.getElementById('deployAccPill');
  const active = CF_ACCOUNTS.find(a => a.is_default) || CF_ACCOUNTS[0] || null;
  ACTIVE_ACC_ID = active ? active.id : '';

  if (box) {
    if (!CF_ACCOUNTS.length) {
      box.innerHTML = '<div style="font-size:11.5px;color:var(--mu);text-align:center;padding:6px">هنوز حساب کلودفلری اضافه نشده است. توکن خود را در فرم زیر ثبت کنید تا در همه بخش‌ها به‌صورت خودکار استفاده شود.</div>';
      const f = document.getElementById('addAccForm');
      if (f) f.style.display = 'flex';
    } else {
      box.innerHTML = CF_ACCOUNTS.map(a => {
        const pCnt = SAVED_PANELS.filter(p => p.cf_account_id === a.cf_account_id).length;
        return \`
        <div class="sub-card" style="padding:9px 10px;\${a.is_default ? 'border-color:rgba(var(--pulse-rgb),.45);background:var(--em-s)' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <div style="min-width:0">
              <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">\${esc(a.label)}</div>
              <div style="display:flex;align-items:center;gap:6px;margin-top:2px">
                <span class="mono" style="font-size:10.5px;color:var(--mu)">\${esc(a.token_masked)}</span>
                <button type="button" class="acc-cnt" style="border:none;cursor:pointer;color:var(--sky);background:var(--sky-s)" onclick="jumpAccountPanels('\${esc(a.id)}')">\${pCnt} پنل ←</button>
              </div>
            </div>
            <div style="display:flex;gap:5px;flex-shrink:0">
              \${a.is_default
                ? '<span class="pill">فعال</span>'
                : \`<button type="button" class="btn sm btn-tonal" style="width:auto;padding:4px 9px" onclick="selectCfAccount('\${esc(a.id)}')">انتخاب</button>\`}
              <button type="button" class="btn sm btn-calm danger" style="width:auto;padding:4px 8px" onclick="removeCfAccount('\${esc(a.id)}')">حذف</button>
            </div>
          </div>
        </div>\`;
      }).join('');
    }
  }

  if (depBar && depPill) {
    if (active) {
      depPill.textContent = 'متصل';
      depPill.className = 'pill';
      depBar.style.borderColor = 'rgba(16,185,129,.35)';
      depBar.style.background = 'rgba(16,185,129,.06)';
      depBar.innerHTML = \`
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span style="color:var(--tx);font-weight:600">حساب فعال: \${esc(active.label)}</span>
          <span class="mono" style="font-size:10.5px;color:var(--em)">\${esc(active.token_masked)}</span>
        </div>
      \`;
    } else {
      depPill.textContent = 'بدون حساب';
      depPill.className = 'pill amb';
      depBar.style.borderColor = 'rgba(245,158,11,.35)';
      depBar.style.background = 'rgba(245,158,11,.06)';
      depBar.innerHTML = \`
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span style="color:var(--amb)">برای استقرار ابتدا یک حساب کلودفلر اضافه کنید.</span>
          <button type="button" class="btn sm btn-sky" style="width:auto;padding:4px 10px" onclick="toggleAddAccForm(true)">+ افزودن</button>
        </div>
      \`;
    }
  }

  if (mCnt) mCnt.textContent = CF_ACCOUNTS.length + ' حساب';
  if (mBox) {
    if (!CF_ACCOUNTS.length) {
      mBox.innerHTML = '<div style="font-size:11.5px;color:var(--mu)">حسابی ذخیره نشده است؛ از تب استقرار یک حساب اضافه کنید.</div>';
    } else {
      const allBtn = CF_ACCOUNTS.length > 1
        ? \`<button type="button" class="acc-pill \${MANAGE_ACC_FILTER === 'ALL' ? 'on' : ''}" onclick="setManageAccFilter('ALL')"><span>همه حساب‌ها</span><span class="acc-cnt">\${SAVED_PANELS.length}</span></button>\`
        : '';
      mBox.innerHTML = allBtn + CF_ACCOUNTS.map(a => {
        const cnt = SAVED_PANELS.filter(p => p.cf_account_id === a.cf_account_id).length;
        const isSel = MANAGE_ACC_FILTER === 'ALL' ? false : (a.is_default);
        return \`<button type="button" class="acc-pill \${isSel ? 'on' : ''}" onclick="pickManageAccount('\${esc(a.id)}')">
          <span>\${isSel ? '✓ ' : ''}\${esc(a.label)}</span>
          <span class="acc-cnt">\${cnt} پنل</span>
        </button>\`;
      }).join('');
    }
  }
  const sumEl = document.getElementById('manageAccSummary');
  if (sumEl) {
    if (MANAGE_ACC_FILTER === 'ALL' && CF_ACCOUNTS.length > 1) {
      sumEl.textContent = 'نمایش تمام ' + SAVED_PANELS.length + ' پنل در همه حساب‌های کلودفلر شما.';
    } else if (active) {
      const cnt = SAVED_PANELS.filter(p => p.cf_account_id === active.cf_account_id).length;
      sumEl.textContent = 'حساب فعال: ' + active.label + ' — ' + cnt + ' پنل مستقرشده روی این حساب.';
    } else {
      sumEl.textContent = 'هنوز حسابی متصل نیست.';
    }
  }
  renderDiagPickers();
  updateNextStepHighlight();
}

async function loadCfAccounts(){
  const r = await api('/api/miniapp/accounts');
  if (r.ok) {
    CF_ACCOUNTS = r.accounts || [];
    renderCfAccounts();
  }
}

async function addCfAccount(){
  const tok = document.getElementById('newAccToken').value.trim();
  const lbl = document.getElementById('newAccLabel').value.trim();
  if (tok.length < 20) return toast('توکن معتبر کلودفلر وارد کنید');
  const btn = document.getElementById('saveAccBtn');
  btn.disabled = true; btn.textContent = 'در حال بررسی...';
  const r = await api('/api/miniapp/accounts', { method:'POST', body:JSON.stringify({ cfApiToken: tok, label: lbl }) });
  btn.disabled = false; btn.textContent = 'تأیید و ذخیره حساب';
  if (!r.ok) return toast(r.error || 'توکن نامعتبر بود');
  CF_ACCOUNTS = r.accounts || [];
  renderCfAccounts();
  document.getElementById('newAccToken').value = '';
  document.getElementById('newAccLabel').value = '';
  document.getElementById('addAccForm').style.display = 'none';
  toast('حساب کلودفلر ذخیره و فعال شد');
  haptic('medium');
}

async function selectCfAccount(id, reloadProjects){
  const r = await api('/api/miniapp/accounts/default', { method:'POST', body:JSON.stringify({ id }) });
  if (!r.ok) return toast(r.error || 'خطا در تغییر حساب');
  CF_ACCOUNTS = r.accounts || [];
  renderCfAccounts();
  toast('حساب فعال کلودفلر تغییر کرد');
  haptic('light');
  if (reloadProjects) loadCfProjects();
}

let PENDING_DEL_ACC_ID = '';
function removeCfAccount(id){
  const acc = CF_ACCOUNTS.find(a => a.id === id);
  PENDING_DEL_ACC_ID = id;
  const nameEl = document.getElementById('delAccName');
  const metaEl = document.getElementById('delAccMeta');
  if (nameEl) nameEl.textContent = acc ? acc.label : 'حساب کلودفلر';
  if (metaEl) metaEl.textContent = acc ? ((acc.token_masked || '') + (acc.cf_account_id ? ' · ' + acc.cf_account_id.slice(0, 8) : '')) : id;
  const m = document.getElementById('delAccModal');
  if (m) m.classList.add('show');
  haptic('light');
}
function closeDelAccModal(){
  PENDING_DEL_ACC_ID = '';
  const m = document.getElementById('delAccModal');
  if (m) m.classList.remove('show');
}
async function confirmRemoveCfAccount(){
  const id = PENDING_DEL_ACC_ID;
  if (!id) return closeDelAccModal();
  const btn = document.getElementById('confirmDelAccBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'در حال حذف...'; }
  const r = await api('/api/miniapp/accounts/delete', { method:'POST', body:JSON.stringify({ id }) });
  if (btn) { btn.disabled = false; btn.textContent = 'بله، حذف شود'; }
  closeDelAccModal();
  if (!r.ok) return toast(r.error || 'خطا در حذف حساب');
  CF_ACCOUNTS = r.accounts || [];
  renderCfAccounts();
  toast('حساب حذف شد');
  haptic('medium');
}

let IS_ADMIN = false;

const REGIONS = [
  ['DE','Germany'],['NL','Netherlands'],['FI','Finland'],['GB','UK'],['US','USA'],
  ['FR','France'],['SG','Singapore'],['JP','Japan'],['TR','Turkey'],['SE','Sweden'],
  ['CH','Switzerland'],['PL','Poland'],['CA','Canada'],['AU','Australia'],['HK','Hong Kong'],
  ['KR','Korea'],['AE','UAE'],['IT','Italy'],['ES','Spain'],['AT','Austria'],['BR','Brazil']
];

function svgFlag(cc){
  cc = String(cc || 'DE').toUpperCase();
  const w = i => '<svg class="svg-flag" viewBox="0 0 21 15">' + i + '</svg>';
  const h3 = (a,b,c) => w('<rect width="21" height="5" fill="'+a+'"/><rect y="5" width="21" height="5" fill="'+b+'"/><rect y="10" width="21" height="5" fill="'+c+'"/>');
  const v3 = (a,b,c) => w('<rect width="7" height="15" fill="'+a+'"/><rect x="7" width="7" height="15" fill="'+b+'"/><rect x="14" width="7" height="15" fill="'+c+'"/>');
  const m = {
    DE:h3('#111','#dd0000','#ffce00'), NL:h3('#ae1c28','#fff','#21468b'),
    FI:w('<rect width="21" height="15" fill="#fff"/><rect x="6" width="3.5" height="15" fill="#003580"/><rect y="5.7" width="21" height="3.5" fill="#003580"/>'),
    GB:w('<rect width="21" height="15" fill="#012169"/><path d="M10.5 0V15M0 7.5H21" stroke="#fff" stroke-width="4"/><path d="M10.5 0V15M0 7.5H21" stroke="#c8102e" stroke-width="2.2"/>'),
    US:w('<rect width="21" height="15" fill="#b22234"/><rect y="3" width="21" height="2" fill="#fff"/><rect y="7" width="21" height="2" fill="#fff"/><rect y="11" width="21" height="2" fill="#fff"/><rect width="9" height="8" fill="#3c3b6e"/>'),
    FR:v3('#002395','#fff','#ed2939'),
    SG:w('<rect width="21" height="7.5" fill="#ef3340"/><rect y="7.5" width="21" height="7.5" fill="#fff"/>'),
    JP:w('<rect width="21" height="15" fill="#fff"/><circle cx="10.5" cy="7.5" r="4" fill="#bc002d"/>'),
    TR:w('<rect width="21" height="15" fill="#e30a17"/><circle cx="9" cy="7.5" r="3.5" fill="#fff"/><circle cx="10" cy="7.5" r="2.8" fill="#e30a17"/>'),
    SE:w('<rect width="21" height="15" fill="#006aa7"/><rect x="6" width="3" height="15" fill="#fecc00"/><rect y="6" width="21" height="3" fill="#fecc00"/>'),
    CH:w('<rect width="21" height="15" fill="#d52b1e"/><rect x="9" y="3" width="3" height="9" fill="#fff"/><rect x="6" y="6" width="9" height="3" fill="#fff"/>'),
    PL:w('<rect width="21" height="7.5" fill="#fff"/><rect y="7.5" width="21" height="7.5" fill="#dc143c"/>'),
    CA:v3('#d80621','#fff','#d80621'),
    AU:w('<rect width="21" height="15" fill="#012169"/><circle cx="15" cy="7.5" r="2" fill="#fff"/>'),
    HK:w('<rect width="21" height="15" fill="#de2910"/><circle cx="10.5" cy="7.5" r="3" fill="none" stroke="#fff" stroke-width="1.5"/>'),
    KR:w('<rect width="21" height="15" fill="#fff"/><circle cx="10.5" cy="7.5" r="3.5" fill="#cd2e3a"/>'),
    AE:w('<rect x="5" width="16" height="5" fill="#00732f"/><rect x="5" y="5" width="16" height="5" fill="#fff"/><rect x="5" y="10" width="16" height="5" fill="#111"/><rect width="5" height="15" fill="#f00"/>'),
    IT:v3('#009246','#fff','#ce2b37'), ES:h3('#aa151b','#f1bf00','#aa151b'), AT:h3('#ed2939','#fff','#ed2939'),
    BR:w('<rect width="21" height="15" fill="#009c3b"/><polygon points="10.5,2 18.5,7.5 10.5,13 2.5,7.5" fill="#ffdf00"/><circle cx="10.5" cy="7.5" r="2.5" fill="#002776"/>')
  };
  return m[cc] || m.DE;
}

function haptic(type){ try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(type || 'light'); } catch {} }
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(window.__t); window.__t = setTimeout(() => el.classList.remove('show'), 2500);
}
let SAVED_PANELS = [];
function cp(txt){ navigator.clipboard.writeText(txt).then(() => { haptic('light'); toast('کپی شد'); }); }
function openExternalUrl(url){
  if (!url) return;
  haptic('light');
  try {
    if (tg && typeof tg.openLink === 'function') { tg.openLink(url); return; }
  } catch {}
  window.open(url, '_blank', 'noopener');
}

async function api(path, opts = {}){
  const r = await fetch(path, {
    headers: { 'Content-Type':'application/json', 'X-Telegram-Init-Data': INIT_DATA, ...(opts.headers || {}) },
    ...opts
  });
  return r.json().catch(() => ({ ok: false, error: 'HTTP ' + r.status }));
}

let CUR_TAB = 'deploy';
const TAB_ORDER = { deploy: 0, manage: 1, tools: 2, admin: 3 };
let GATE_STATUS = { channelOk: true, groupOk: true, groupChecked: false };

function updateNextStepHighlight(){
  document.querySelectorAll('.next-step-pulse').forEach(el => {
    el.classList.remove('next-step-pulse','pulse-sky','pulse-vio','pulse-amb');
  });
  const pulse = (el, variant) => {
    if (!el || el.disabled) return;
    el.classList.add('next-step-pulse');
    if (variant) el.classList.add(variant);
  };

  const gate = document.getElementById('joinGate');
  if (gate && gate.classList.contains('show')) {
    if (!GATE_STATUS.channelOk) return pulse(document.getElementById('gateChBtn'), 'pulse-sky');
    if (GATE_STATUS.groupChecked && !GATE_STATUS.groupOk) return pulse(document.getElementById('gateGrBtn'), 'pulse-vio');
    return pulse(document.getElementById('gateCheckBtn'));
  }

  if (CUR_TAB === 'deploy') {
    const resBox = document.getElementById('deployRes');
    const openPrimary = document.getElementById('deployOpenPrimaryBtn');
    if (resBox && resBox.style.display !== 'none' && openPrimary) {
      return pulse(openPrimary);
    }
    const form = document.getElementById('addAccForm');
    const formOpen = form && form.style.display !== 'none';
    const tokLen = ((document.getElementById('newAccToken') && document.getElementById('newAccToken').value) || '').trim().length;
    if (!ACTIVE_ACC_ID) {
      if (formOpen) {
        return tokLen >= 20
          ? pulse(document.getElementById('saveAccBtn'))
          : pulse(document.getElementById('autoTokenBtn'), 'pulse-sky');
      }
      return pulse(document.getElementById('addAccToggleBtn'), 'pulse-sky');
    }
    if (formOpen && tokLen >= 20) return pulse(document.getElementById('saveAccBtn'));
    return pulse(document.getElementById('deployBtn'));
  }

  if (CUR_TAB === 'manage') {
    if (ACTIVE_ACC_ID && LOADED_PROJ_ACC_ID !== ACTIVE_ACC_ID) {
      return pulse(document.getElementById('manageFetchCfBtn'), 'pulse-sky');
    }
    if (!SAVED_PANELS.length) {
      return pulse(document.getElementById('manageFetchCfBtn'), 'pulse-sky');
    }
    return;
  }

  if (CUR_TAB === 'tools') {
    const repBtn = document.getElementById('healthRepairBtn');
    if (repBtn && repBtn.style.display !== 'none') return pulse(repBtn, 'pulse-amb');
    const urlVal = ((document.getElementById('testUrl') && document.getElementById('testUrl').value) || '').trim();
    if (urlVal) return pulse(document.getElementById('pingBtn'));
  }
}

function goTab(tab){
  const prevIdx = TAB_ORDER[CUR_TAB] ?? 0;
  const nextIdx = TAB_ORDER[tab] ?? 0;
  const dirCls = nextIdx === prevIdx ? '' : (nextIdx > prevIdx ? 'dir-next' : 'dir-prev');
  CUR_TAB = tab;
  haptic('light');
  document.querySelectorAll('.nb').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  document.querySelectorAll('.pane').forEach(p => {
    const active = p.id === 'pane-' + tab;
    p.classList.remove('on','dir-next','dir-prev');
    if (active) {
      void p.offsetWidth;
      p.classList.add('on');
      if (dirCls) p.classList.add(dirCls);
    }
  });
  if (tab === 'manage') {
    loadSavedPanels();
    if (ACTIVE_ACC_ID && LOADED_PROJ_ACC_ID !== ACTIVE_ACC_ID) loadCfProjects();
  }
  if (tab === 'tools') loadSavedPanels();
  if (tab === 'admin' && IS_ADMIN) loadAdminStats();
  updateNextStepHighlight();
}
function setTarget(t){
  TARGET = t;
  haptic('light');
  document.getElementById('tgt-worker').classList.toggle('on', t === 'worker');
  document.getElementById('tgt-pages').classList.toggle('on', t === 'pages');
  const h = document.getElementById('targetHint');
  if (h) {
    h.textContent = t === 'pages'
      ? 'Pages: ساخت خودکار ۲ آدرس مجزا (آدرس بدون فیلتر + آدرس اصلی پنل).'
      : 'Workers: نصب سریع و مستقیم با Smart Placement خودکار روی لبه کلودفلر.';
  }
}

/* Force-Join & Role Check */
async function checkMembership(showToast){
  const r = await api('/api/miniapp/me');
  if (!r.ok) return;
  IS_ADMIN = Boolean(r.is_admin);
  if (IS_ADMIN) {
    document.getElementById('navAdmin').style.display = 'flex';
    document.getElementById('bnavIn').classList.add('has-admin');
    const pill = document.getElementById('rolePill');
    pill.textContent = 'ADMIN'; pill.className = 'pill rose';
  }
  const gate = document.getElementById('joinGate');
  const m = r.membership || {};
  GATE_STATUS = { channelOk: Boolean(m.channelOk), groupOk: Boolean(m.groupOk), groupChecked: m.groupChecked !== false };
  const chBtn = document.getElementById('gateChBtn');
  const grBtn = document.getElementById('gateGrBtn');
  if (chBtn) {
    chBtn.textContent = m.channelOk ? '✓ کانال @miliconfig (تأیید شد)' : 'عضویت در کانال @miliconfig';
    chBtn.className = m.channelOk ? 'btn btn-em full' : 'btn btn-sky full';
  }
  if (grBtn) {
    grBtn.style.display = 'flex';
    if (m.groupChecked === false) {
      grBtn.textContent = 'عضویت در گروه پشتیبانی MiLi (اختیاری)';
      grBtn.className = 'btn btn-vio full';
    } else {
      grBtn.textContent = m.groupOk ? '✓ گروه پشتیبانی MiLi (تأیید شد)' : 'عضویت در گروه پشتیبانی MiLi';
      grBtn.className = m.groupOk ? 'btn btn-em full' : 'btn btn-vio full';
    }
  }
  const bGate = document.getElementById('blockGate');
  if (bGate && r.access && !r.access.allowed && !IS_ADMIN) {
    document.getElementById('blockTitle').textContent = r.access.maintenance ? 'حالت تعمیرات فعال است' : 'دسترسی حساب شما محدود شده است';
    document.getElementById('blockReason').textContent = r.access.reason || '';
    bGate.classList.add('show');
    return;
  } else if (bGate) {
    bGate.classList.remove('show');
  }
  if (r.verified && !IS_ADMIN && r.membership && !r.membership.ok) {
    gate.classList.add('show');
    if (showToast) {
      const msg = !m.channelOk && m.groupChecked && !m.groupOk
        ? 'هنوز در کانال @miliconfig و گروه عضو نشده‌اید'
        : !m.channelOk
        ? (m.groupChecked ? 'گروه تأیید شد؛ لطفاً در کانال @miliconfig عضو شوید' : 'هنوز در کانال @miliconfig عضو نشده‌اید')
        : 'کانال تأیید شد؛ لطفاً در گروه پشتیبانی عضو شوید';
      toast(msg);
    }
  } else {
    gate.classList.remove('show');
    if (showToast) toast('عضویت تأیید شد');
  }
  updateNextStepHighlight();
}

/* Animated 5-Step Deploy */
const STEP_NAMES = ['بررسی حساب کلودفلر','آماده‌سازی فایل‌های پنل','ساخت دیتابیس و تنظیمات','انتشار روی کلودفلر','بررسی نهایی و آماده‌سازی'];
function renderProgSteps(activeIdx, failed){
  document.getElementById('progSteps').innerHTML = STEP_NAMES.map((name, i) => {
    const cls = i < activeIdx ? 'ok' : (i === activeIdx ? (failed ? 'fail' : 'run') : '');
    return '<div class="step-row '+cls+'"><span>'+name+'</span><span class="step-dot"></span></div>';
  }).join('');
}

async function startAnimatedDeploy(){
  if (!ACTIVE_ACC_ID) {
    toggleAddAccForm(true);
    return toast('ابتدا یک حساب کلودفلر اضافه کنید');
  }
  haptic('medium');
  const btn = document.getElementById('deployBtn');
  btn.disabled = true; btn.style.opacity = '0.6';
  const box = document.getElementById('deployProg');
  const resBox = document.getElementById('deployRes');
  document.getElementById('progFill').style.background = 'linear-gradient(90deg,var(--em),var(--sky))';
  resBox.style.display = 'none';
  box.classList.add('show');

  let stepIdx = 0;
  const setStep = (idx, pct, lbl) => {
    stepIdx = idx;
    document.getElementById('progFill').style.width = pct + '%';
    document.getElementById('progPct').textContent = pct + '%';
    document.getElementById('progLabel').textContent = lbl;
    renderProgSteps(idx, false);
  };
  setStep(0, 14, 'در حال تأیید توکن کلودفلر...');
  const timer = setInterval(() => {
    if (stepIdx < 4) {
      stepIdx++;
      const pct = stepIdx === 4 ? 90 : 18 + stepIdx * 18;
      const lbl = stepIdx === 4 ? 'تثبیت SSL و انتشار روی لبه کلودفلر (~۱۵ ثانیه)...' : STEP_NAMES[stepIdx] + '...';
      setStep(stepIdx, pct, lbl);
    }
  }, 2900);

  const r = await api('/api/miniapp/deploy', {
    method: 'POST',
    body: JSON.stringify({
      cfAccountRecordId: ACTIVE_ACC_ID,
      target: TARGET,
      projectName: document.getElementById('projName').value.trim() || undefined,
      enableD1: true,
      seedRelayPool: true,
      smartPlacement: true
    })
  });
  clearInterval(timer);
  btn.disabled = false; btn.style.opacity = '1';

  if (r.ok) {
    setStep(5, 100, 'استقرار با موفقیت کامل شد!');
    haptic('heavy');
    document.getElementById('testUrl').value = r.url;
    LOADED_PROJ_ACC_ID = '';
    loadSavedPanels();
    resBox.style.display = 'flex';
    if (r.gatewayPanelUrl) {
      resBox.innerHTML = \`
        <div style="display:flex;justify-content:space-between;align-items:center">
          <b>پنل آماده است! (۲ آدرس فعال)</b><span class="pill vio">PAGES · ۲ آدرس</span>
        </div>
        <div style="padding:8px 10px;border-radius:12px;background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.25);display:flex;flex-direction:column;gap:6px">
          <div style="font-size:11px;color:var(--em);font-weight:700">آدرس ۱ — آدرس بدون فیلتر</div>
          <div class="mono" style="font-size:11px;word-break:break-all;color:var(--em);direction:ltr;text-align:left">\${r.gatewayPanelUrl}</div>
          <div class="row2">
            <button class="btn sm btn-em" id="deployOpenPrimaryBtn" type="button" onclick="openExternalUrl('\${r.gatewayPanelUrl}')">ورود (آدرس ۱)</button>
            <button class="btn sm" type="button" onclick="cp('\${r.gatewayPanelUrl}')">کپی آدرس ۱</button>
          </div>
        </div>
        <div style="padding:8px 10px;border-radius:12px;background:rgba(56,189,248,.06);border:1px solid rgba(56,189,248,.22);display:flex;flex-direction:column;gap:6px">
          <div style="font-size:11px;color:var(--sky);font-weight:700">آدرس ۲ — آدرس اصلی پنل</div>
          <div class="mono" style="font-size:11px;word-break:break-all;color:var(--sky);direction:ltr;text-align:left">\${r.panelUrl}</div>
          <div class="row2">
            <button class="btn sm btn-sky" type="button" onclick="openExternalUrl('\${r.panelUrl}')">ورود (آدرس ۲)</button>
            <button class="btn sm" type="button" onclick="cp('\${r.panelUrl}')">کپی آدرس ۲</button>
          </div>
        </div>
      \`;
    } else {
      resBox.innerHTML = \`
        <div style="display:flex;justify-content:space-between;align-items:center">
          <b>پنل آماده است!</b><span class="pill">\${r.target.toUpperCase()}</span>
        </div>
        <div class="mono" style="font-size:11.5px;word-break:break-all;color:var(--sky);direction:ltr;text-align:left">\${r.panelUrl}</div>
        <div class="row2">
          <button class="btn sm btn-em" id="deployOpenPrimaryBtn" type="button" onclick="openExternalUrl('\${r.panelUrl}')">ورود به پنل</button>
          <button class="btn sm" type="button" onclick="cp('\${r.panelUrl}')">کپی لینک</button>
        </div>
      \`;
    }
  } else {
    document.getElementById('progFill').style.background = 'var(--rose)';
    document.getElementById('progLabel').textContent = 'خطا در استقرار';
    renderProgSteps(stepIdx, true);
    resBox.style.display = 'flex';
    resBox.innerHTML = '<div style="color:var(--rose);font-size:12px">' + (r.error || 'خطای نامشخص') + '</div>';
  }
  updateNextStepHighlight();
}

/* Update, Repair & Manage CF Projects */
async function loadCfProjects(){
  if (!ACTIVE_ACC_ID) {
    const box = document.getElementById('cfProjectsList');
    if (box) box.innerHTML = '<div style="text-align:center;color:var(--mu);padding:12px">ابتدا از تب استقرار یک حساب کلودفلر اضافه کنید</div>';
    return toast('ابتدا یک حساب کلودفلر اضافه کنید');
  }
  const box = document.getElementById('cfProjectsList');
  box.innerHTML = '<div style="text-align:center;color:var(--mu);padding:14px">در حال دریافت از کلودفلر...</div>';
  const r = await api('/api/miniapp/list-cf', { method:'POST', body:JSON.stringify({ cfAccountRecordId: ACTIVE_ACC_ID }) });
  if (!r.ok) { box.innerHTML = '<div style="color:var(--rose);padding:10px">' + esc(r.error || 'خطا') + '</div>'; return; }
  LOADED_PROJ_ACC_ID = ACTIVE_ACC_ID;
  const all = [...(r.workers || []), ...(r.pages || [])];
  updateNextStepHighlight();
  if (!all.length) { box.innerHTML = '<div style="text-align:center;color:var(--mu);padding:12px">هیچ پروژه‌ای روی این حساب یافت نشد</div>'; return; }
  const cfCntEl = document.getElementById('mvCfCnt');
  if (cfCntEl) cfCntEl.textContent = '(' + all.length + ')';
  box.innerHTML = all.map(p => {
    const saved = SAVED_PANELS.find(x => x.project_name === p.name);
    const realPath = p.panelPath || (saved && saved.panel_path) || '';
    const baseClean = (p.url || '').replace(/\\/+$/, '');
    const panelHref = p.panelUrl || (realPath ? (baseClean + realPath) : baseClean);
    const gwHref = p.gatewayUrl && realPath ? (p.gatewayUrl.replace(/\\/+$/, '') + realPath) : (saved && saved.gateway_url && realPath ? (saved.gateway_url.replace(/\\/+$/, '') + realPath) : '');
    const primaryHref = gwHref || panelHref;
    const pathBadge = realPath ? '<span class="pill" style="font-size:9.5px">' + esc(realPath) + '</span>' : '<span class="pill amb" style="font-size:9.5px">بدون مسیر</span>';
    return \`
    <div class="p-card">
      <div class="p-head">
        <span class="p-name">\${esc(p.name)}</span>
        <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">\${pathBadge}<span class="pill \${p.target === 'pages' ? 'vio' : 'sky'}">\${p.target.toUpperCase()}</span></div>
      </div>
      <div class="url-row \${gwHref ? 'em' : ''}">
        <span class="url-txt">\${esc(primaryHref)}</span>
        <button class="url-cp" type="button" onclick="cp('\${esc(primaryHref)}')">کپی</button>
      </div>
      <div class="p-act-row">
        <button class="btn sm btn-em p-act-main" type="button" onclick="openExternalUrl('\${esc(primaryHref)}')">باز کردن پنل</button>
        <button class="btn sm btn-calm" type="button" onclick="quickPingPanel('\${esc(baseClean)}')">تست</button>
        <button class="btn sm btn-calm" type="button" onclick="updateProj('\${p.target}','\${esc(p.name)}',this)">آپدیت</button>
        <button class="btn sm btn-calm" type="button" onclick="repairProj('\${p.target}','\${esc(p.name)}','\${esc(baseClean)}',this)">۱۱۰۱</button>
        <button class="btn sm btn-calm danger" type="button" onclick="deleteProj('\${p.target}','\${esc(p.name)}')">حذف</button>
      </div>
    </div>\`;
  }).join('');
}

function quickPingPanel(baseUrl){
  goTab('tools');
  const inp = document.getElementById('testUrl');
  if (inp) inp.value = baseUrl;
  runAnimatedPing();
}

function toggleThemeBar(){
  const b = document.getElementById('themeBar');
  if (b) b.classList.toggle('open');
}

function setMiniTheme(th){
  const valid = ['obsidian','copper','indigo','cyan','rose'].includes(th) ? th : 'obsidian';
  document.documentElement.setAttribute('data-theme', valid);
  try { localStorage.setItem('mili_mini_theme', valid); } catch {}
  document.querySelectorAll('.th-dot').forEach(el => el.classList.toggle('on', el.getAttribute('data-th') === valid));
  const bgMap = { obsidian:'#0b0d12', copper:'#0d0907', indigo:'#080a14', cyan:'#060d12', rose:'#0e080d' };
  const mc = document.querySelector('meta[name="theme-color"]');
  if (mc) mc.setAttribute('content', bgMap[valid] || '#0b0d12');
  haptic('light');
}
try { setMiniTheme(localStorage.getItem('mili_mini_theme') || 'obsidian'); } catch {}

async function runAccountBanCheck(){
  if (!ACTIVE_ACC_ID) return toast('ابتدا یک حساب کلودفلر اضافه و انتخاب کنید');
  const btn = document.getElementById('banCheckBtn');
  const box = document.getElementById('banCheckResult');
  haptic('medium');
  if (btn) btn.disabled = true;
  if (box) {
    box.style.display = 'flex';
    box.className = 'ban-box warn';
    box.innerHTML = '<div style="font-weight:700">در حال استقرار ورکر آزمایشی تک‌خطی و بررسی وضعیت حساب...</div><div style="font-size:11px;color:var(--tx2)">پس از تست، ورکر آزمایشی به‌صورت خودکار حذف می‌شود.</div>';
  }
  const r = await api('/api/miniapp/check-account-ban', { method:'POST', body:JSON.stringify({ cfAccountRecordId: ACTIVE_ACC_ID }) });
  if (btn) btn.disabled = false;
  if (!box) return;
  const cls = r.status === 'healthy' ? 'ok' : (r.status === 'banned' ? 'bad' : 'warn');
  box.className = 'ban-box ' + cls;
  const stepsHtml = (r.steps || []).map(st =>
    '<div class="ban-step"><span>' + (st.ok ? '✓ ' : '✗ ') + esc(st.title) + '</span><span class="mono" style="font-size:10px;opacity:.85">' + esc(st.detail) + '</span></div>'
  ).join('');
  box.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b>' + esc(r.summary || 'نتیجه تست حساب') + '</b>' +
    (r.latencyMs ? '<span class="pill" style="font-size:10px">' + r.latencyMs + 'ms</span>' : '') + '</div>' +
    stepsHtml +
    (r.detail && !stepsHtml ? '<div style="font-size:11px">' + esc(r.detail) + '</div>' : '');
  haptic(r.ok ? 'success' : 'error');
}

function resolveAccountRecordId(cfAccountId){
  if (cfAccountId) {
    const m = CF_ACCOUNTS.find(a => a.cf_account_id === cfAccountId || a.id === cfAccountId);
    if (m) return m.id;
  }
  return ACTIVE_ACC_ID;
}

async function updateProj(target, name, btnEl, cfAccountId){
  const recId = resolveAccountRecordId(cfAccountId);
  if (!recId) return toast('ابتدا یک حساب کلودفلر اضافه کنید');
  const orig = btnEl ? btnEl.textContent : '';
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'در حال آپدیت...'; }
  toast('در حال آپدیت ' + name + ' به آخرین نسخه...');
  const r = await api('/api/miniapp/update', { method:'POST', body:JSON.stringify({ cfAccountRecordId: recId, target, projectName: name }) });
  if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig || 'آپدیت'; }
  toast(r.ok ? 'آپدیت ' + name + ' با موفقیت انجام شد ✓' : (r.error || 'خطا در آپدیت'));
  if (r.ok && typeof checkPanelsVersions === 'function') {
    setTimeout(() => checkPanelsVersions(), 2800);
  }
}

async function repairProj(target, name, url, btnEl, cfAccountId){
  const recId = resolveAccountRecordId(cfAccountId);
  if (!recId) return toast('ابتدا یک حساب کلودفلر اضافه کنید');
  const orig = btnEl ? btnEl.textContent : '';
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'در حال تعمیر...'; }
  toast('در حال بازنصب هسته سالم و رفع ۱۱۰۱ برای ' + name + '...');
  const up = await api('/api/miniapp/update', { method:'POST', body:JSON.stringify({ cfAccountRecordId: recId, target, projectName: name }) });
  if (!up.ok) {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig || 'تعمیر ۱۱۰۱'; }
    return toast(up.error || 'خطا در تعمیر ۱۱۰۱');
  }
  const doc = await api('/api/miniapp/doctor', { method:'POST', body:JSON.stringify({ url }) });
  if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig || 'تعمیر ۱۱۰۱'; }
  toast(doc.ok ? 'تعمیر ۱۱۰۱ کامل شد ✓ (' + doc.latencyMs + 'ms)' : (doc.diagnosis || 'بازنصب انجام شد — چند ثانیه دیگر تست پینگ بزنید'));
  if (typeof checkPanelsVersions === 'function') {
    setTimeout(() => checkPanelsVersions(), 2800);
  }
}

async function deleteProj(target, name, cfAccountId, forceLocal){
  const recId = resolveAccountRecordId(cfAccountId);
  if (!recId && !forceLocal) return toast('ابتدا یک حساب کلودفلر اضافه کنید');
  const msg = forceLocal
    ? ('پنل ' + name + ' به‌صورت کامل از کلودفلر و لیست پنل‌های شما حذف شود؟')
    : ('پروژه ' + name + ' از کلودفلر و لیست شما حذف شود؟');
  if (typeof confirm === 'function' && !confirm(msg)) return;
  toast('در حال حذف کامل ' + name + '...');
  const r = await api('/api/miniapp/delete', {
    method: 'POST',
    body: JSON.stringify({ cfAccountRecordId: recId, target, projectName: name, forceLocal: !!forceLocal })
  });
  if (r.ok) {
    toast(r.localCleaned ? 'پنل از لیست شما پاکسازی شد ✓' : 'پنل به‌صورت کامل حذف شد ✓');
    LOADED_PROJ_ACC_ID = '';
    if (ACTIVE_ACC_ID) loadCfProjects();
    loadSavedPanels();
  } else {
    toast(r.error || 'خطا در حذف پنل');
  }
}

/* Rich Diagnostic Telemetry: Real Brand SVGs, Live Visual Scan, Speed Test & In-Place Repair */
const SVC_LIST_DEFAULT = [
  { id:'youtube', name:'YouTube' }, { id:'gemini', name:'Gemini' },
  { id:'chatgpt', name:'ChatGPT' }, { id:'claude', name:'Claude' },
  { id:'instagram', name:'Instagram' }, { id:'telegram', name:'Telegram' },
  { id:'google', name:'Google' }, { id:'spotify', name:'Spotify' }
];
const SVC_META = {
  youtube:   { bg: '#dc2626', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.5a3 3 0 0 0-2.1-2.1C19 5 12 5 12 5s-7 0-8.9.4A3 3 0 0 0 1 7.5 31 31 0 0 0 1 12a31 31 0 0 0 0 4.5 3 3 0 0 0 2.1 2.1C5 19 12 19 12 19s7 0 8.9-.4a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23 12a31 31 0 0 0 0-4.5zM9.8 15.2V8.8L15.5 12l-5.7 3.2z"/></svg>' },
  gemini:    { bg: '#4f46e5', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.7 4.9 4.1 8.3 9 9-4.9.7-8.3 4.1-9 9-.7-4.9-4.1-8.3-9-9 4.9-.7 8.3-4.1 9-9z"/></svg>' },
  chatgpt:   { bg: '#059669', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v5M12 16.5v5M3.8 7.2l4.3 2.5M15.9 14.3l4.3 2.5M20.2 7.2l-4.3 2.5M8.1 14.3l-4.3 2.5"/></svg>' },
  claude:    { bg: '#d97706', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg>' },
  instagram: { bg: '#db2777', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>' },
  telegram:  { bg: '#0284c7', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 4.2 2.9 11.4c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 11-6.9c.5-.3 1-.1.6.2l-8.9 8-.3 4.8c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.2-1.7z"/></svg>' },
  google:    { bg: '#2563eb', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.3a4.5 4.5 0 0 1-2 3v2.5h3.2c1.9-1.7 2.9-4.3 2.9-7.3zM12 22c2.7 0 4.9-.9 6.5-2.4l-3.2-2.5c-.9.6-2 1-3.3 1-2.5 0-4.7-1.7-5.5-4H3.2v2.6A9.9 9.9 0 0 0 12 22zM6.5 14.1a6 6 0 0 1 0-4.2V7.3H3.2a10 10 0 0 0 0 9.4l3.3-2.6zM12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A9.8 9.8 0 0 0 12 2a9.9 9.9 0 0 0-8.8 5.3l3.3 2.6c.8-2.3 3-4 5.5-4z"/></svg>' },
  spotify:   { bg: '#16a34a', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M5 9.5c4.5-1.4 9.5-1.1 14 .9"/><path d="M6.5 13.5c3.8-1.1 7.9-.8 11.4.8"/><path d="M8 17.3c3-.8 6.2-.6 9 .6"/></svg>' }
};

let DIAG_ACC_ID = '';
let DIAG_PANEL_URL = '';
let LAST_TESTED_PANEL = null;

function renderDiagPickers(){
  const wrap = document.getElementById('healthPickerWrap');
  const accEl = document.getElementById('dd-diagAcc');
  const panEl = document.getElementById('dd-diagPanel');
  if (!wrap || !accEl || !panEl) return;
  if (!CF_ACCOUNTS.length && !SAVED_PANELS.length) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'grid';

  const curAcc = CF_ACCOUNTS.find(a => a.id === DIAG_ACC_ID) || CF_ACCOUNTS.find(a => a.is_default) || CF_ACCOUNTS[0] || null;
  if (curAcc) DIAG_ACC_ID = curAcc.id;

  accEl.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-diagAcc\\')">'
    + '<span class="m3-dd-val" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(curAcc ? curAcc.label : 'همه حساب‌ها') + '</span>'
    + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
    + '<div class="m3-dd-panel">' + CF_ACCOUNTS.map(a => {
      const cnt = SAVED_PANELS.filter(p => p.cf_account_id === a.cf_account_id).length;
      return '<button type="button" class="m3-dd-opt ' + (curAcc && a.id === curAcc.id ? 'on' : '') + '" onclick="pickDiagAcc(\\'' + esc(a.id) + '\\')">'
        + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(a.label) + '</span><span class="acc-cnt">' + cnt + '</span></button>';
    }).join('') + '</div>';

  const accPanels = curAcc
    ? SAVED_PANELS.filter(p => !p.cf_account_id || p.cf_account_id === curAcc.cf_account_id)
    : SAVED_PANELS;
  const curPanel = accPanels.find(p => p.url === DIAG_PANEL_URL) || accPanels[0] || null;
  if (curPanel && !document.getElementById('testUrl').value) {
    DIAG_PANEL_URL = curPanel.url;
    document.getElementById('testUrl').value = curPanel.url;
    LAST_TESTED_PANEL = curPanel;
  }

  panEl.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-diagPanel\\')">'
    + '<span class="m3-dd-val mono" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(curPanel ? curPanel.project_name : 'پنلی یافت نشد') + '</span>'
    + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
    + '<div class="m3-dd-panel">' + (accPanels.length ? accPanels.map(p =>
      '<button type="button" class="m3-dd-opt ' + (curPanel && p.url === curPanel.url ? 'on' : '') + '" onclick="pickDiagPanel(\\'' + esc(p.url) + '\\')">'
      + '<span class="mono" style="font-size:11px;overflow:hidden;text-overflow:ellipsis">' + esc(p.project_name) + '</span>'
      + '<span class="pill ' + (p.target === 'pages' ? 'vio' : 'sky') + '" style="font-size:9px">' + (p.target || 'worker').toUpperCase() + '</span></button>'
    ).join('') : '<div style="padding:8px;font-size:11px;color:var(--mu);text-align:center">پنلی روی این حساب نیست</div>') + '</div>';
  if (typeof renderRelayAndPlacementPickers === 'function') renderRelayAndPlacementPickers();
}
function toggleCustomDD(id){
  document.querySelectorAll('.m3-dd.open').forEach(d => { if (d.id !== id) d.classList.remove('open'); });
  const el = document.getElementById(id);
  if (el) el.classList.toggle('open');
}
function pickDiagAcc(accId){
  DIAG_ACC_ID = accId;
  DIAG_PANEL_URL = '';
  document.getElementById('dd-diagAcc').classList.remove('open');
  const acc = CF_ACCOUNTS.find(a => a.id === accId);
  const first = acc ? SAVED_PANELS.find(p => p.cf_account_id === acc.cf_account_id) : null;
  if (first) {
    DIAG_PANEL_URL = first.url;
    LAST_TESTED_PANEL = first;
    document.getElementById('testUrl').value = first.url;
  }
  renderDiagPickers();
  updateNextStepHighlight();
}
function pickDiagPanel(pUrl){
  DIAG_PANEL_URL = pUrl;
  document.getElementById('dd-diagPanel').classList.remove('open');
  const match = SAVED_PANELS.find(p => p.url === pUrl) || null;
  LAST_TESTED_PANEL = match;
  document.getElementById('testUrl').value = pUrl;
  renderDiagPickers();
  updateNextStepHighlight();
}

function renderSvcCardHtml(s, scanning){
  const m = SVC_META[s.id] || { bg: '#334155', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/></svg>' };
  if (scanning) {
    return '<div class="svc-item scanning" id="svc-' + esc(s.id) + '">'
      + '<div class="svc-l"><span class="svc-ic" style="background:' + m.bg + '">' + m.svg + '</span>'
      + '<div style="min-width:0"><div class="svc-name">' + esc(s.name) + '</div><div class="svc-ms">...</div></div></div>'
      + '<span class="svc-st scanning">بررسی</span></div>';
  }
  const stTxt = s.state === 'open' ? 'باز ✓' : (s.state === 'limited' ? 'محدود' : 'بسته ✗');
  return '<div class="svc-item ' + esc(s.state) + '" id="svc-' + esc(s.id) + '">'
    + '<div class="svc-l"><span class="svc-ic" style="background:' + m.bg + '">' + m.svg + '</span>'
    + '<div style="min-width:0"><div class="svc-name">' + esc(s.name) + '</div><div class="svc-ms">' + (s.ms || 0) + ' ms</div></div></div>'
    + '<span class="svc-st ' + esc(s.state) + '">' + stTxt + '</span></div>';
}

async function measureDownloadLive(){
  const card = document.getElementById('spDown').closest('.speed-card');
  if (card) card.classList.add('testing');
  let downMbps = 0;
  const bar = document.getElementById('spDownBar');
  const val = document.getElementById('spDown');
  bar.style.width = '28%';
  val.textContent = '...';
  try {
    const t0 = performance.now();
    const res = await fetch('/api/miniapp/speed-down?bytes=524288&t=' + Date.now(), {
      headers: { 'X-Telegram-Init-Data': INIT_DATA },
      cache: 'no-store'
    });
    bar.style.width = '68%';
    const buf = await res.arrayBuffer();
    const sec = Math.max(0.02, (performance.now() - t0) / 1000);
    downMbps = Math.round(((buf.byteLength * 8) / sec / 1e6) * 10) / 10;
  } catch {}
  val.textContent = downMbps > 0 ? downMbps.toFixed(1) : '--';
  bar.style.width = Math.min(100, Math.max(10, Math.round(downMbps * 1.6))) + '%';
  if (card) card.classList.remove('testing');
  return downMbps;
}

async function measureUploadLive(){
  const card = document.getElementById('spUp').closest('.speed-card');
  if (card) card.classList.add('testing');
  let upMbps = 0;
  const bar = document.getElementById('spUpBar');
  const val = document.getElementById('spUp');
  bar.style.width = '28%';
  val.textContent = '...';
  try {
    const payload = new Uint8Array(262144);
    for (let i = 0; i < payload.length; i += 2048) payload[i] = 77;
    const t1 = performance.now();
    bar.style.width = '65%';
    await fetch('/api/miniapp/speed-up', {
      method: 'POST',
      headers: { 'X-Telegram-Init-Data': INIT_DATA, 'Content-Type': 'application/octet-stream' },
      body: payload
    });
    const sec = Math.max(0.02, (performance.now() - t1) / 1000);
    upMbps = Math.round(((payload.byteLength * 8) / sec / 1e6) * 10) / 10;
  } catch {}
  val.textContent = upMbps > 0 ? upMbps.toFixed(1) : '--';
  bar.style.width = Math.min(100, Math.max(10, Math.round(upMbps * 2.5))) + '%';
  if (card) card.classList.remove('testing');
  return upMbps;
}

async function runAnimatedPing(){
  const url = (document.getElementById('testUrl').value || '').trim();
  if (!url) return toast('ابتدا حساب و پنل را انتخاب کنید یا آدرس وارد نمایید');
  LAST_TESTED_PANEL = SAVED_PANELS.find(p => p.url && url.startsWith(p.url.replace(/\\/+$/, ''))) || LAST_TESTED_PANEL;
  haptic('medium');
  const badge = document.getElementById('pingBadge');
  const ring = document.getElementById('healthRingFg');
  const btn = document.getElementById('pingBtn');
  const repBtn = document.getElementById('healthRepairBtn');
  if (repBtn) repBtn.style.display = 'none';
  badge.textContent = 'LIVE SCAN'; badge.className = 'pill sky';
  document.getElementById('radarMs').textContent = '0';
  document.getElementById('radarSub').textContent = 'SCANNING';
  document.getElementById('pingReport').textContent = 'مرحله ۱ از ۳: تست پینگ، Placement، خطای ۱۱۰۱ و اسکن زنده ۸ سرویس...';
  if (ring) { ring.style.strokeDashoffset = '250'; ring.style.stroke = 'var(--sky)'; }
  if (btn) btn.disabled = true;

  // Immediately show live scanning telemetry & 8 shimmering service cards
  const spGrid = document.getElementById('speedGrid');
  if (spGrid) spGrid.style.display = 'grid';
  document.getElementById('spPing').textContent = '...';
  document.getElementById('spJitter').textContent = 'probing';
  document.getElementById('spPingBar').style.width = '30%';
  document.getElementById('spDown').textContent = '--';
  document.getElementById('spUp').textContent = '--';
  document.getElementById('spDownBar').style.width = '0%';
  document.getElementById('spUpBar').style.width = '0%';

  const svcHead = document.getElementById('svcHead');
  const svcGrid = document.getElementById('svcGrid');
  const svcSum = document.getElementById('svcSummary');
  if (svcHead && svcGrid) {
    svcHead.style.display = 'flex';
    svcGrid.style.display = 'grid';
    if (svcSum) { svcSum.textContent = 'در حال اسکن...'; svcSum.className = 'pill sky'; }
    svcGrid.innerHTML = SVC_LIST_DEFAULT.map(s => renderSvcCardHtml(s, true)).join('');
  }

  let liveTick = 8;
  const tickTimer = setInterval(() => {
    liveTick = Math.min(72, liveTick + 5);
    document.getElementById('radarMs').textContent = String(liveTick);
    if (ring) ring.style.strokeDashoffset = String(Math.round(314 - (314 * liveTick) / 100));
  }, 140);

  const r = await api('/api/miniapp/ping', { method:'POST', body:JSON.stringify({ url }) });
  clearInterval(tickTimer);

  const plEl = document.getElementById('htPlacement');
  if (plEl) {
    plEl.textContent = r.placement || 'Smart Placement';
    plEl.className = (r.placement || '').includes('Standard') ? 'pill sky' : 'pill';
  }
  const coloEl = document.getElementById('htColo');
  if (coloEl) coloEl.textContent = (r.colo || 'EDGE') + (r.coloCity ? ' · ' + r.coloCity : '');
  const dbVerEl = document.getElementById('htDbVer');
  if (dbVerEl) {
    const verTxt = r.panelVersion && r.panelVersion !== 'unknown' ? ('v' + r.panelVersion) : '---';
    dbVerEl.textContent = (r.storage || '-').toUpperCase() + ' · ' + verTxt;
  }

  const pingMs = r.avgLatencyMs || r.latencyMs || 0;
  document.getElementById('spPing').textContent = pingMs + ' ms';
  document.getElementById('spJitter').textContent = '±' + (r.jitterMs || 0) + ' ms';
  document.getElementById('spPingBar').style.width = Math.max(12, Math.min(100, Math.round(100 - pingMs / 8))) + '%';

  const checks = document.getElementById('healthChecks');
  if (checks) {
    checks.style.display = 'flex';
    checks.innerHTML = [
      '<span class="chip ' + (r.httpsOk ? 'on' : 'rose') + '">' + (r.httpsOk ? '✓ HTTPS/TLS' : '✗ HTTP') + '</span>',
      '<span class="chip ' + (!r.has1101 && r.ok ? 'on' : 'rose') + '">' + (r.has1101 ? '✗ خطای 1101' : (r.ok ? '✓ ضد ۱۱۰۱' : '✗ آفلاین')) + '</span>',
      '<span class="chip ' + (r.dbOk ? 'on' : 'rose') + '">' + (r.dbOk ? '✓ دیتابیس D1' : '✗ خطای D1') + '</span>'
    ].join('');
  }

  // Staggered live reveal of each of the 8 services right before the user's eyes
  const svcs = Array.isArray(r.services) ? r.services : [];
  let openCnt = 0;
  for (let i = 0; i < svcs.length; i++) {
    const s = svcs[i];
    if (s.state === 'open') openCnt++;
    const slot = document.getElementById('svc-' + s.id);
    if (slot) slot.outerHTML = renderSvcCardHtml(s, false);
    if (svcSum) svcSum.textContent = openCnt + ' از ' + (i + 1) + ' باز';
    await new Promise(res => setTimeout(res, 75));
  }
  if (svcSum && svcs.length) {
    svcSum.textContent = openCnt + ' از ' + svcs.length + ' سرویس باز';
    svcSum.className = openCnt >= 6 ? 'pill' : openCnt >= 4 ? 'pill amb' : 'pill rose';
  }

  // Phase 2 & 3: Visible Download then Upload Speed Test
  document.getElementById('pingReport').textContent = 'مرحله ۲ از ۳: اندازه‌گیری زنده سرعت دانلود از لبه کلودفلر...';
  await measureDownloadLive();
  document.getElementById('pingReport').textContent = 'مرحله ۳ از ۳: اندازه‌گیری زنده سرعت آپلود...';
  await measureUploadLive();

  if (btn) btn.disabled = false;
  const score = typeof r.score === 'number' ? r.score : (r.ok ? 85 : 0);
  const grade = r.grade || (r.ok ? 'A' : 'F');
  if (ring) {
    ring.style.strokeDashoffset = String(Math.round(314 - (314 * score) / 100));
    ring.style.stroke = score >= 75 ? 'var(--em)' : score >= 45 ? 'var(--amb)' : 'var(--rose)';
  }
  haptic('heavy');

  if (r.ok) {
    badge.textContent = 'GRADE ' + grade + ' · ' + score;
    badge.className = score >= 75 ? 'pill' : 'pill amb';
    document.getElementById('radarMs').textContent = String(score);
    document.getElementById('radarSub').textContent = 'GRADE ' + grade;
    document.getElementById('pingReport').textContent = r.needsUpdate
      ? ('پنل سالم است اما نسخه جدیدتر v' + r.latestPanelVersion + ' آماده نصب است.')
      : (r.diagnosis || 'پنل کاملاً سالم، سریع و بدون خطای ۱۱۰۱ است.');
    if (repBtn) {
      repBtn.style.display = r.needsUpdate ? 'inline-flex' : 'none';
      repBtn.textContent = 'آپدیت همین پنل به نسخه جدید (درجا)';
    }
  } else {
    badge.textContent = r.has1101 ? 'ERR 1101' : 'OFFLINE';
    badge.className = 'pill rose';
    document.getElementById('radarMs').textContent = 'ERR';
    document.getElementById('radarSub').textContent = 'HTTP ' + (r.httpStatus || 0);
    document.getElementById('pingReport').textContent = r.diagnosis || r.error || 'خطا در اتصال به پنل';
    if (repBtn) {
      repBtn.style.display = 'inline-flex';
      repBtn.textContent = 'تعمیر خودکار ۱۱۰۱ و آپدیت همین پنل (درجا)';
    }
  }
  updateNextStepHighlight();
}

async function repairTestedPanelInPlace(){
  const url = (document.getElementById('testUrl').value || '').trim();
  const matched = LAST_TESTED_PANEL || SAVED_PANELS.find(p => p.url && url.startsWith(p.url.replace(/\\/+$/, '')));
  if (!matched) {
    toast('ابتدا پنل را از لیست بالا انتخاب کنید');
    return;
  }
  const ownerAcc = CF_ACCOUNTS.find(a => a.cf_account_id === matched.cf_account_id);
  const accId = (ownerAcc && ownerAcc.id) || ACTIVE_ACC_ID;
  if (!accId) return toast('حساب کلودفلر این پنل یافت نشد');
  const btn = document.getElementById('healthRepairBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'در حال آپدیت و تعمیر خودکار ' + matched.project_name + '...'; }
  haptic('medium');
  const r = await api('/api/miniapp/update', {
    method: 'POST',
    body: JSON.stringify({
      cfAccountRecordId: accId,
      target: matched.target || 'worker',
      projectName: matched.project_name,
      panelUrl: matched.url
    })
  });
  if (btn) btn.disabled = false;
  if (r.ok) {
    toast('آپدیت و تعمیر ' + matched.project_name + ' انجام شد — شروع تست مجدد...');
    if (btn) btn.style.display = 'none';
    await runAnimatedPing();
  } else {
    toast(r.error || 'خطا در تعمیر پنل');
    if (btn) btn.textContent = 'تلاش مجدد آپدیت و تعمیر (درجا)';
  }
}

function triggerJsonDownload(obj, filename){
  const text = JSON.stringify(obj, null, 2);
  const blob = new Blob([text], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { try { URL.revokeObjectURL(a.href); a.remove(); } catch {} }, 1000);
}

function handleBackupFile(inputEl, textareaId, onLoaded){
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const ta = document.getElementById(textareaId);
    if (ta) ta.value = String(reader.result || '');
    inputEl.value = '';
    if (typeof onLoaded === 'function') onLoaded();
  };
  reader.readAsText(file);
}

async function downloadMiniBackup(){
  const r = await api('/api/miniapp/backup');
  if (!r.ok) return toast('خطا در دریافت بکاپ');
  triggerJsonDownload(r, 'MiLi-User-Backup-' + new Date().toISOString().split('T')[0] + '.json');
  toast('بکاپ (' + ((r.panels || []).length) + ' پنل، ' + ((r.accounts || []).length) + ' حساب) دانلود شد');
}

async function restoreUserBackup(){
  const raw = (document.getElementById('userRestoreJson').value || '').trim();
  if (!raw) return toast('ابتدا فایل بکاپ را انتخاب یا محتوای JSON را وارد کنید');
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return toast('فرمت JSON نامعتبر است'); }
  toast('در حال بازیابی بکاپ...');
  const r = await api('/api/miniapp/restore', { method:'POST', body:JSON.stringify(parsed) });
  if (!r.ok) return toast(r.error || 'خطا در بازیابی بکاپ');
  document.getElementById('userRestoreJson').value = '';
  toast('بازیابی شد: ' + (r.restored_panels || 0) + ' پنل و ' + (r.restored_accounts || 0) + ' حساب');
  haptic('medium');
  loadCfAccounts();
  loadSavedPanels();
}

async function downloadAdminBackup(){
  toast('در حال آماده‌سازی بکاپ کامل دیتابیس...');
  const r = await api('/api/admin/backup');
  if (!r.ok) return toast(r.error || 'خطا در دریافت بکاپ ادمین');
  triggerJsonDownload(r, 'MiLi-Admin-Full-Backup-' + new Date().toISOString().split('T')[0] + '.json');
  const c = r.counts || {};
  toast('بکاپ کامل دانلود شد (' + (c.users || 0) + ' کاربر، ' + (c.panels || 0) + ' پنل)');
}

async function restoreAdminBackup(){
  const raw = (document.getElementById('adminRestoreJson').value || '').trim();
  if (!raw) return toast('ابتدا فایل بکاپ ادمین را انتخاب یا محتوای JSON را وارد کنید');
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return toast('فرمت JSON نامعتبر است'); }
  toast('در حال بازیابی کامل دیتابیس...');
  const r = await api('/api/admin/restore', { method:'POST', body:JSON.stringify(parsed) });
  if (!r.ok) return toast(r.error || 'خطا در بازیابی دیتابیس');
  document.getElementById('adminRestoreJson').value = '';
  const x = r.restored || {};
  toast('بازیابی شد: ' + (x.users || 0) + ' کاربر، ' + (x.panels || 0) + ' پنل، ' + (x.accounts || 0) + ' حساب');
  haptic('heavy');
  loadAdminStats();
  loadCfAccounts();
  loadSavedPanels();
}

let MANAGE_VIEW = 'saved';
let MANAGE_ACC_FILTER = 'ACTIVE';

function setManageView(v){
  MANAGE_VIEW = v;
  haptic('light');
  document.getElementById('mview-saved').classList.toggle('on', v === 'saved');
  document.getElementById('mview-cf').classList.toggle('on', v === 'cf');
  document.getElementById('manageSavedWrap').style.display = v === 'saved' ? 'block' : 'none';
  document.getElementById('manageCfWrap').style.display = v === 'cf' ? 'block' : 'none';
  if (v === 'cf' && ACTIVE_ACC_ID && LOADED_PROJ_ACC_ID !== ACTIVE_ACC_ID) loadCfProjects();
}
function refreshActiveManageView(){
  haptic('light');
  if (MANAGE_VIEW === 'cf') loadCfProjects();
  else loadSavedPanels();
}
function setManageAccFilter(mode){
  MANAGE_ACC_FILTER = mode;
  haptic('light');
  renderCfAccounts();
  renderSavedPanelsList();
}
async function pickManageAccount(id){
  MANAGE_ACC_FILTER = 'ACTIVE';
  await selectCfAccount(id, MANAGE_VIEW === 'cf');
  renderSavedPanelsList();
}
async function jumpAccountPanels(id){
  MANAGE_ACC_FILTER = 'ACTIVE';
  MANAGE_VIEW = 'saved';
  if (id && id !== ACTIVE_ACC_ID) await selectCfAccount(id, false);
  goTab('manage');
  setManageView('saved');
  renderSavedPanelsList();
}

function renderSavedPanelsList(){
  const mainBox = document.getElementById('myPanelsList');
  const activeAcc = CF_ACCOUNTS.find(a => a.is_default) || CF_ACCOUNTS[0] || null;
  const filtered = (MANAGE_ACC_FILTER === 'ALL' || !activeAcc)
    ? SAVED_PANELS
    : SAVED_PANELS.filter(p => !p.cf_account_id || p.cf_account_id === activeAcc.cf_account_id);
  const cntEl = document.getElementById('mvSavedCnt');
  if (cntEl) cntEl.textContent = '(' + filtered.length + ')';
  if (!mainBox) return;
  if (!filtered.length) {
    mainBox.innerHTML = '<div style="text-align:center;color:var(--mu);padding:14px;font-size:12px">روی این حساب هنوز پنلی ثبت نشده است — می‌توانید از تب استقرار بسازید یا تب «کل پروژه‌های کلودفلر» را بررسی کنید.</div>';
    return;
  }
  mainBox.innerHTML = filtered.map(p => {
    const fullUrl = (p.url || '').replace(/\\/+$/, '') + (p.panel_path || '');
    const gwFullUrl = p.gateway_url ? (p.gateway_url || '').replace(/\\/+$/, '') + (p.panel_path || '') : '';
    const primaryUrl = gwFullUrl || fullUrl;
    const owner = CF_ACCOUNTS.find(a => a.cf_account_id === p.cf_account_id);
    const ownerTag = owner ? '<span class="pill" style="background:rgba(255,255,255,0.06);color:var(--mu);font-size:9.5px">' + esc(owner.label.slice(0, 18)) + '</span>' : '';
    const secondRow = gwFullUrl
      ? \`<div class="url-row"><span class="url-txt">\${esc(fullUrl)}</span><button class="url-cp" type="button" onclick="cp('\${esc(fullUrl)}')">کپی ۲</button></div>\`
      : '';
    const vInfo = PANEL_VERSIONS[p.url] || null;
    const isOutdated = Boolean(vInfo && vInfo.needsUpdate);
    const isDead = Boolean(vInfo && vInfo.reachable === false);
    const verPill = isDead
      ? '<span class="pill rose" style="font-size:9.5px">قطع / خطا</span>'
      : (vInfo && vInfo.currentVersion
          ? (isOutdated
              ? '<span class="pill amb" style="font-size:9.5px">v' + esc(vInfo.currentVersion) + ' ← v' + esc(vInfo.latestVersion) + '</span>'
              : '<span class="pill em" style="font-size:9.5px">v' + esc(vInfo.currentVersion) + ' ✓</span>')
          : '');
    return \`
      <div class="p-card \${isOutdated ? 'outdated' : ''}">
        <div class="p-head">
          <span class="p-name">\${esc(p.project_name)}</span>
          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end">
            \${verPill}
            \${ownerTag}
            <span class="pill \${p.target === 'pages' ? 'vio' : 'sky'}">\${(p.target || 'worker').toUpperCase()}</span>
          </div>
        </div>
        <div class="url-row \${gwFullUrl ? 'em' : ''}">
          <span class="url-txt">\${esc(primaryUrl)}</span>
          <button class="url-cp" type="button" onclick="cp('\${esc(primaryUrl)}')">کپی</button>
        </div>
        \${secondRow}
        <div class="p-act-row">
          <button class="btn sm btn-em p-act-main" type="button" onclick="openExternalUrl('\${esc(primaryUrl)}')">باز کردن پنل</button>
          <button class="btn sm btn-calm" type="button" onclick="quickPingPanel('\${esc(p.url)}')">تست</button>
          <button class="btn sm \${isOutdated ? 'btn-amb next-step-pulse' : 'btn-calm'}" type="button" onclick="updateProj('\${esc(p.target || 'worker')}','\${esc(p.project_name)}',this,'\${esc(p.cf_account_id || '')}')">\${isOutdated ? 'آپدیت فوری' : 'آپدیت'}</button>
          <button class="btn sm btn-calm" type="button" onclick="repairProj('\${esc(p.target || 'worker')}','\${esc(p.project_name)}','\${esc(p.url)}',this,'\${esc(p.cf_account_id || '')}')">۱۱۰۱</button>
          <button class="btn sm btn-rose" type="button" onclick="deleteProj('\${esc(p.target || 'worker')}','\${esc(p.project_name)}','\${esc(p.cf_account_id || '')}',true)">حذف</button>
        </div>
      </div>
    \`;
  }).join('');
}

let PANEL_VERSIONS = {};
let LATEST_PANEL_VER = '';
let OUTDATED_DISMISSED = false;

function dismissOutdatedBanner(){
  OUTDATED_DISMISSED = true;
  const banner = document.getElementById('outdatedPanelsBanner');
  if (banner) banner.classList.remove('show');
  const badge = document.getElementById('navManageBadge');
  if (badge) badge.classList.remove('show');
  toast('تا ورود بعدی یادآوری مخفی شد');
}

async function checkPanelsVersions(){
  if (!SAVED_PANELS.length) {
    const banner = document.getElementById('outdatedPanelsBanner');
    if (banner) banner.classList.remove('show');
    const badge = document.getElementById('navManageBadge');
    if (badge) badge.classList.remove('show');
    return;
  }
  try {
    const r = await api('/api/miniapp/panels/versions');
    if (!r.ok) return;
    LATEST_PANEL_VER = r.latestVersion || '';
    const map = {};
    (r.statuses || []).forEach(st => { if (st && st.url) map[st.url] = st; });
    PANEL_VERSIONS = map;
    renderSavedPanelsList();

    const needsAction = (r.statuses || []).filter(st => st.needsUpdate || st.reachable === false);
    const badge = document.getElementById('navManageBadge');
    if (badge) {
      badge.textContent = String(needsAction.length);
      badge.classList.toggle('show', !OUTDATED_DISMISSED && needsAction.length > 0);
    }
    const banner = document.getElementById('outdatedPanelsBanner');
    const listEl = document.getElementById('outdatedPanelsList');
    const latPill = document.getElementById('outdatedLatestPill');
    const titleEl = document.getElementById('outdatedBannerTitle');
    if (banner && listEl) {
      if (!OUTDATED_DISMISSED && needsAction.length > 0) {
        if (titleEl) titleEl.textContent = needsAction.length + ' پنل نیازمند بررسی یا آپدیت';
        if (latPill && LATEST_PANEL_VER) latPill.textContent = 'آخرین نسخه: v' + LATEST_PANEL_VER;
        listEl.innerHTML = needsAction.map(st => {
          const dead = st.reachable === false;
          const sub = dead
            ? '<div style="font-size:10.5px;color:var(--rose)">غیرقابل دسترس / خطا — تعمیر یا حذف کامل کنید</div>'
            : '<div style="font-size:10.5px;color:var(--amb)">نسخه فعلی v' + esc(st.currentVersion) + ' ← نسخه جدید v' + esc(st.latestVersion) + '</div>';
          return '<div class="upd-row" style="flex-wrap:wrap">'
            + '<div style="min-width:0;flex:1"><div class="mono" style="font-size:11.5px;font-weight:700;color:var(--tx);overflow:hidden;text-overflow:ellipsis">' + esc(st.project_name) + '</div>' + sub + '</div>'
            + '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0">'
            + (!dead ? '<button class="btn sm btn-amb" type="button" onclick="updateProj(\\'' + esc(st.target || 'worker') + '\\',\\'' + esc(st.project_name) + '\\',this,\\'' + esc(st.cf_account_id || '') + '\\')">آپدیت</button>' : '')
            + '<button class="btn sm btn-calm" type="button" onclick="repairProj(\\'' + esc(st.target || 'worker') + '\\',\\'' + esc(st.project_name) + '\\',\\'' + esc(st.url || '') + '\\',this,\\'' + esc(st.cf_account_id || '') + '\\')">تعمیر</button>'
            + '<button class="btn sm btn-rose" type="button" onclick="deleteProj(\\'' + esc(st.target || 'worker') + '\\',\\'' + esc(st.project_name) + '\\',\\'' + esc(st.cf_account_id || '') + '\\',true)">حذف</button>'
            + '</div></div>';
        }).join('');
        banner.classList.add('show');
      } else {
        banner.classList.remove('show');
        listEl.innerHTML = '';
      }
    }
  } catch {}
}

async function loadSavedPanels(){
  const r = await api('/api/miniapp/panels');
  const list = r.panels || [];
  SAVED_PANELS = list;
  renderCfAccounts();
  renderSavedPanelsList();
  renderDiagPickers();
  updateNextStepHighlight();
  checkPanelsVersions();
}
function quickTestPanel(idx){
  const p = SAVED_PANELS[idx];
  if (!p || !p.url) return;
  document.getElementById('testUrl').value = p.url;
  runAnimatedPing();
}

/* Live Country Relay Scanner, 1-Tap Panel Applier & Dedicated Smart Placement (v5.9.11) */
let CUR_CC = 'DE';
let REL_ACC_ID = '';
let REL_PANEL_KEY = '';
let PL_ACC_ID = '';
let PL_PANEL_KEY = '';
let PL_MODE = 'smart';
let LAST_SCAN_ITEMS = [];
let RELAY_SCANNING = false;

function panelKeyOf(p){
  return (p && p.project_name ? p.project_name : '') + '|' + (p && p.target ? p.target : 'worker');
}
function getSelectedRelayContext(){
  const acc = CF_ACCOUNTS.find(a => a.id === REL_ACC_ID) || CF_ACCOUNTS.find(a => a.is_default) || CF_ACCOUNTS[0] || null;
  const accPanels = acc ? SAVED_PANELS.filter(p => !p.cf_account_id || p.cf_account_id === acc.cf_account_id) : SAVED_PANELS;
  const panel = accPanels.find(p => panelKeyOf(p) === REL_PANEL_KEY) || accPanels[0] || null;
  return { acc, panel, accPanels };
}
function getSelectedPlacementContext(){
  const acc = CF_ACCOUNTS.find(a => a.id === PL_ACC_ID) || CF_ACCOUNTS.find(a => a.is_default) || CF_ACCOUNTS[0] || null;
  const accPanels = acc ? SAVED_PANELS.filter(p => !p.cf_account_id || p.cf_account_id === acc.cf_account_id) : SAVED_PANELS;
  const panel = accPanels.find(p => panelKeyOf(p) === PL_PANEL_KEY) || accPanels[0] || null;
  return { acc, panel, accPanels };
}
function renderRelayAndPlacementPickers(){
  const relWrap = document.getElementById('relayPickerWrap');
  const plWrap = document.getElementById('plPickerWrap');
  const hasAny = CF_ACCOUNTS.length > 0 || SAVED_PANELS.length > 0;
  if (relWrap) relWrap.style.display = hasAny ? 'grid' : 'none';
  if (plWrap) plWrap.style.display = hasAny ? 'grid' : 'none';
  if (!hasAny) return;

  const rCtx = getSelectedRelayContext();
  if (rCtx.acc) REL_ACC_ID = rCtx.acc.id;
  if (rCtx.panel) REL_PANEL_KEY = panelKeyOf(rCtx.panel);

  const relAccEl = document.getElementById('dd-relAcc');
  const relPanEl = document.getElementById('dd-relPanel');
  if (relAccEl) {
    relAccEl.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-relAcc\\')">'
      + '<span class="m3-dd-val" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(rCtx.acc ? rCtx.acc.label : 'حساب کلودفلر') + '</span>'
      + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
      + '<div class="m3-dd-panel">' + CF_ACCOUNTS.map(a => {
        const cnt = SAVED_PANELS.filter(p => p.cf_account_id === a.cf_account_id).length;
        return '<button type="button" class="m3-dd-opt ' + (rCtx.acc && a.id === rCtx.acc.id ? 'on' : '') + '" onclick="pickRelAcc(\\'' + esc(a.id) + '\\')">'
          + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(a.label) + '</span><span class="acc-cnt">' + cnt + '</span></button>';
      }).join('') + '</div>';
  }
  if (relPanEl) {
    relPanEl.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-relPanel\\')">'
      + '<span class="m3-dd-val mono" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(rCtx.panel ? rCtx.panel.project_name : 'پنلی یافت نشد') + '</span>'
      + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
      + '<div class="m3-dd-panel">' + (rCtx.accPanels.length ? rCtx.accPanels.map(p =>
        '<button type="button" class="m3-dd-opt ' + (rCtx.panel && panelKeyOf(p) === panelKeyOf(rCtx.panel) ? 'on' : '') + '" onclick="pickRelPanel(\\'' + esc(panelKeyOf(p)) + '\\')">'
        + '<span class="mono" style="font-size:11px;overflow:hidden;text-overflow:ellipsis">' + esc(p.project_name) + '</span>'
        + '<span class="pill ' + (p.target === 'pages' ? 'vio' : 'sky') + '" style="font-size:9px">' + (p.target || 'worker').toUpperCase() + '</span></button>'
      ).join('') : '<div style="padding:8px;font-size:11px;color:var(--mu);text-align:center">پنلی روی این حساب نیست</div>') + '</div>';
  }

  const pCtx = getSelectedPlacementContext();
  if (pCtx.acc) PL_ACC_ID = pCtx.acc.id;
  if (pCtx.panel) PL_PANEL_KEY = panelKeyOf(pCtx.panel);

  const plAccEl = document.getElementById('dd-plAcc');
  const plPanEl = document.getElementById('dd-plPanel');
  if (plAccEl) {
    plAccEl.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-plAcc\\')">'
      + '<span class="m3-dd-val" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(pCtx.acc ? pCtx.acc.label : 'حساب کلودفلر') + '</span>'
      + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
      + '<div class="m3-dd-panel">' + CF_ACCOUNTS.map(a => {
        const cnt = SAVED_PANELS.filter(p => p.cf_account_id === a.cf_account_id).length;
        return '<button type="button" class="m3-dd-opt ' + (pCtx.acc && a.id === pCtx.acc.id ? 'on' : '') + '" onclick="pickPlAcc(\\'' + esc(a.id) + '\\')">'
          + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(a.label) + '</span><span class="acc-cnt">' + cnt + '</span></button>';
      }).join('') + '</div>';
  }
  if (plPanEl) {
    plPanEl.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-plPanel\\')">'
      + '<span class="m3-dd-val mono" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(pCtx.panel ? pCtx.panel.project_name : 'پنلی یافت نشد') + '</span>'
      + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
      + '<div class="m3-dd-panel">' + (pCtx.accPanels.length ? pCtx.accPanels.map(p =>
        '<button type="button" class="m3-dd-opt ' + (pCtx.panel && panelKeyOf(p) === panelKeyOf(pCtx.panel) ? 'on' : '') + '" onclick="pickPlPanel(\\'' + esc(panelKeyOf(p)) + '\\')">'
        + '<span class="mono" style="font-size:11px;overflow:hidden;text-overflow:ellipsis">' + esc(p.project_name) + '</span>'
        + '<span class="pill ' + (p.target === 'pages' ? 'vio' : 'sky') + '" style="font-size:9px">' + (p.target || 'worker').toUpperCase() + '</span></button>'
      ).join('') : '<div style="padding:8px;font-size:11px;color:var(--mu);text-align:center">پنلی روی این حساب نیست</div>') + '</div>';
  }
}
function pickRelAcc(id){ REL_ACC_ID = id; REL_PANEL_KEY = ''; document.getElementById('dd-relAcc').classList.remove('open'); renderRelayAndPlacementPickers(); }
function pickRelPanel(k){ REL_PANEL_KEY = k; document.getElementById('dd-relPanel').classList.remove('open'); renderRelayAndPlacementPickers(); }
const PL_REGIONS = [
  ['aws:eu-central-1', 'DE', 'Frankfurt · آلمان (AWS eu-central-1)'],
  ['gcp:europe-west4', 'NL', 'Amsterdam · هلند (GCP europe-west4)'],
  ['aws:eu-west-2', 'GB', 'London · انگلیس (AWS eu-west-2)'],
  ['aws:eu-west-3', 'FR', 'Paris · فرانسه (AWS eu-west-3)'],
  ['aws:eu-north-1', 'SE', 'Stockholm · سوئد (AWS eu-north-1)'],
  ['gcp:europe-west6', 'CH', 'Zurich · سوئیس (GCP europe-west6)'],
  ['aws:eu-west-1', 'IE', 'Dublin · ایرلند (AWS eu-west-1)'],
  ['gcp:me-central1', 'QA', 'Doha · قطر (GCP me-central1)'],
  ['aws:us-east-1', 'US', 'Virginia · آمریکا شرق (AWS us-east-1)'],
  ['aws:us-west-2', 'US', 'Oregon · آمریکا غرب (AWS us-west-2)'],
  ['aws:ap-southeast-1', 'SG', 'Singapore · سنگاپور (AWS ap-southeast-1)'],
  ['aws:ap-northeast-1', 'JP', 'Tokyo · ژاپن (AWS ap-northeast-1)']
];
let PL_REGION = 'aws:eu-central-1';

function renderPlRegionDD(){
  const el = document.getElementById('dd-plRegion');
  if (!el) return;
  const cur = PL_REGIONS.find(r => r[0] === PL_REGION) || PL_REGIONS[0];
  el.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-plRegion\\')">'
    + '<span class="m3-dd-val">' + svgFlag(cur[1]) + '<span>' + cur[2] + '</span></span>'
    + '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
    + '<div class="m3-dd-panel">' + PL_REGIONS.map(([code, cc, label]) =>
      '<button type="button" class="m3-dd-opt ' + (code === PL_REGION ? 'on' : '') + '" onclick="pickPlRegion(\\'' + code + '\\')">'
      + '<span class="m3-dd-val">' + svgFlag(cc) + '<span>' + label + '</span></span></button>'
    ).join('') + '</div>';
}
function pickPlRegion(code){
  PL_REGION = code;
  document.getElementById('dd-plRegion').classList.remove('open');
  renderPlRegionDD();
}

function pickPlAcc(id){ PL_ACC_ID = id; PL_PANEL_KEY = ''; document.getElementById('dd-plAcc').classList.remove('open'); renderRelayAndPlacementPickers(); detectPanelPlacement(true); }
function pickPlPanel(k){ PL_PANEL_KEY = k; document.getElementById('dd-plPanel').classList.remove('open'); renderRelayAndPlacementPickers(); detectPanelPlacement(true); }

function setPlacementMode(mode){
  PL_MODE = mode === 'off' ? 'off' : (mode === 'targeted' ? 'targeted' : 'smart');
  document.querySelectorAll('#plModeSeg button').forEach(b => b.classList.toggle('on', b.dataset.pl === PL_MODE));
  const rw = document.getElementById('plRegionWrap');
  if (rw) rw.style.display = PL_MODE === 'targeted' ? 'block' : 'none';
  if (PL_MODE === 'targeted') renderPlRegionDD();
  haptic('light');
}

async function detectPanelPlacement(silent){
  const ctx = getSelectedPlacementContext();
  if (!ctx.acc || !ctx.panel) {
    if (!silent) toast('ابتدا حساب کلودفلر و پنل مقصد را انتخاب کنید');
    return;
  }
  const btn = document.getElementById('btnDetectPl');
  const mEl = document.getElementById('plCurMode');
  const cEl = document.getElementById('plCurColo');
  const rEl = document.getElementById('plCurReg');
  if (btn) { btn.disabled = true; btn.textContent = '...'; }
  if (mEl) mEl.textContent = '...';
  if (cEl) cEl.textContent = '...';
  try {
    const r = await api('/api/miniapp/placement/info', {
      method: 'POST',
      body: JSON.stringify({
        cfAccountRecordId: ctx.acc.id,
        cfAccountId: ctx.acc.cf_account_id,
        projectName: ctx.panel.project_name,
        target: ctx.panel.target || 'worker',
        panelUrl: ctx.panel.url || ''
      })
    });
    if (r && r.ok) {
      const mLabel = r.mode === 'smart' ? 'Smart (هوشمند)' : (r.mode === 'targeted' ? 'Targeted (منطقه‌ای)' : 'Nearest Edge');
      if (mEl) mEl.textContent = mLabel;
      if (cEl) cEl.textContent = (r.colo || 'EDGE') + ' · ' + (r.country || r.city || '');
      if (rEl) rEl.textContent = r.region || (r.mode === 'smart' ? 'خودکار' : 'پیش‌فرض');
      if (r.region && PL_REGIONS.some(x => x[0] === r.region)) {
        PL_REGION = r.region;
        renderPlRegionDD();
      }
      if (!silent) toast('دیتاسنتر فعال: ' + (r.colo || 'EDGE') + ' (' + (r.city || '') + ')');
    } else if (!silent) {
      toast((r && r.error) || 'تشخیص وضعیت Placement ناموفق بود');
    }
  } catch {
    if (!silent) toast('خطای ارتباط در تشخیص دیتاسنتر');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'تشخیص دیتاسنتر'; }
  }
}

function setProxyScanBanner(show, pct, title, sub, stepIdx, isDone){
  const b = document.getElementById('proxyScanBanner');
  if (!b) return;
  b.classList.toggle('show', !!show);
  b.classList.toggle('done', !!isDone);
  const tEl = document.getElementById('proxyScanTitle');
  const sEl = document.getElementById('proxyScanSub');
  const pEl = document.getElementById('proxyScanPct');
  const fEl = document.getElementById('proxyScanBarFill');
  if (tEl && title) tEl.textContent = title;
  if (sEl && sub) sEl.textContent = sub;
  if (pEl) pEl.textContent = Math.round(pct) + '%';
  if (fEl) fEl.style.width = Math.max(0, Math.min(100, pct)) + '%';
  for (let i = 1; i <= 3; i++) {
    const st = document.getElementById('pSt' + i);
    if (!st) continue;
    st.classList.remove('active', 'done');
    if (isDone || i < stepIdx) st.classList.add('done');
    else if (i === stepIdx) st.classList.add('active');
  }
}

function renderProxyDD(){
  const el = document.getElementById('dd-proxyCc');
  const cur = REGIONS.find(r => r[0] === CUR_CC) || REGIONS[0];
  el.innerHTML = '<button type="button" class="m3-dd-btn" onclick="event.stopPropagation();toggleCustomDD(\\'dd-proxyCc\\')">'
    + '<span class="m3-dd-val">' + svgFlag(cur[0]) + '<span>' + cur[0] + ' - ' + cur[1] + '</span></span>'
    + '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></button>'
    + '<div class="m3-dd-panel">' + REGIONS.map(([cc, name]) =>
      '<button type="button" class="m3-dd-opt '+(cc===CUR_CC?'on':'')+'" onclick="pickProxyCc(\\''+cc+'\\')">'
      + '<span class="m3-dd-val">' + svgFlag(cc) + '<span>' + cc + ' - ' + name + '</span></span></button>'
    ).join('') + '</div>';
}

function renderRelayList(items, isScanned){
  const box = document.getElementById('proxyList');
  if (!box) return;
  if (!items || !items.length) {
    box.innerHTML = '<div style="text-align:center;padding:12px;font-size:11.5px;color:var(--mu)">آی‌پی فعالی برای این کشور یافت نشد.</div>';
    return;
  }
  box.innerHTML = items.map((p, idx) => {
    const addr = p.address || (p.ip + ':' + p.port);
    const alive = isScanned ? !!p.alive : true;
    const isBest = isScanned && idx === 0 && alive;
    const msCls = !alive ? 'bad' : (p.latencyMs <= 180 ? 'ok' : (p.latencyMs <= 420 ? 'warn' : 'bad'));
    const rankTxt = isBest ? 'بهترین #۱' : ('#' + (idx + 1));
    const srcPill = isScanned
      ? '<span class="pill ' + (p.source === 'doh' ? 'sky' : '') + '" style="font-size:9px">' + (p.source === 'doh' ? 'DoH زنده' : 'مخزن') + '</span>'
      : '';
    const metricHtml = isScanned
      ? (alive
          ? '<span class="relay-ms ' + msCls + '">' + p.latencyMs + ' ms</span><span>±' + (p.jitterMs || 0) + ' ms</span><span>امتیاز ' + (p.score || 0) + '</span>'
          : '<span class="relay-ms bad">قطع / تایم‌اوت</span>')
      : '<span>آماده تست زنده</span>';
    return '<div class="relay-row ' + (isBest ? 'best' : '') + (!alive ? ' dead' : '') + '">'
      + '<div class="relay-meta">'
      + '<div class="relay-top"><span class="relay-rank">' + rankTxt + '</span><span class="mono relay-addr">' + esc(addr) + '</span>' + srcPill + '</div>'
      + '<div class="relay-sub">' + metricHtml + '</div>'
      + '</div>'
      + '<div class="relay-acts">'
      + '<button class="btn sm ' + (isBest ? 'btn-em' : 'btn-tonal') + '" type="button" onclick="applySpecificRelayToPanel(\\'' + esc(addr) + '\\', this)">اعمال</button>'
      + '<button class="btn sm" type="button" onclick="cp(\\'' + esc(addr) + '\\')">کپی</button>'
      + '</div></div>';
  }).join('');
}

async function pickProxyCc(cc){
  CUR_CC = cc;
  LAST_SCAN_ITEMS = [];
  document.getElementById('dd-proxyCc').classList.remove('open');
  renderProxyDD();
  setProxyScanBanner(false, 0, '', '', 0, false);
  const spdBox = document.getElementById('relaySpeedVerify');
  if (spdBox) spdBox.style.display = 'none';
  const r = await api('/api/miniapp/proxies?country=' + cc);
  const list = (r.proxies || []).slice(0, 12);
  renderRelayList(list, false);
}

async function measureQuickPathSpeed(){
  let downMbps = 0, upMbps = 0;
  try {
    const t0 = performance.now();
    const res = await fetch('/api/miniapp/speed-down?bytes=393216&t=' + Date.now(), {
      headers: { 'X-Telegram-Init-Data': INIT_DATA },
      cache: 'no-store'
    });
    const buf = await res.arrayBuffer();
    const sec = Math.max(0.02, (performance.now() - t0) / 1000);
    downMbps = Math.round(((buf.byteLength * 8) / sec / 1e6) * 10) / 10;
  } catch {}
  try {
    const payload = new Uint8Array(196608);
    for (let i = 0; i < payload.length; i += 2048) payload[i] = 65;
    const t1 = performance.now();
    await fetch('/api/miniapp/speed-up', {
      method: 'POST',
      headers: { 'X-Telegram-Init-Data': INIT_DATA, 'Content-Type': 'application/octet-stream' },
      body: payload
    });
    const sec = Math.max(0.02, (performance.now() - t1) / 1000);
    upMbps = Math.round(((payload.byteLength * 8) / sec / 1e6) * 10) / 10;
  } catch {}
  return { downMbps, upMbps };
}

async function runLiveProxyScan(){
  if (RELAY_SCANNING) return;
  RELAY_SCANNING = true;
  haptic('medium');
  const btn = document.getElementById('btnScanRelays');
  if (btn) { btn.disabled = true; btn.textContent = 'در حال اسکن زنده...'; }
  setProxyScanBanner(true, 18, 'لطفاً تا پایان مراحل صبر کنید...', 'مرحله ۱ از ۳: استخراج زنده آی‌پی‌های تازه (DoH) و مخزن کشور ' + CUR_CC + '...', 1, false);

  try {
    setTimeout(() => {
      if (RELAY_SCANNING) setProxyScanBanner(true, 52, 'لطفاً تا پایان مراحل صبر کنید...', 'مرحله ۲ از ۳: تست هم‌زمان پینگ و جیتر و مرتب‌سازی از سریع‌ترین به کندترین...', 2, false);
    }, 650);

    const r = await api('/api/miniapp/proxies/scan', {
      method: 'POST',
      body: JSON.stringify({ country: CUR_CC, maxTest: 12 })
    });
    if (!r.ok) {
      setProxyScanBanner(false, 0, '', '', 0, false);
      toast(r.error || 'خطا در اسکن زنده پروکسی آی‌پی');
      return;
    }
    LAST_SCAN_ITEMS = r.items || [];
    renderRelayList(LAST_SCAN_ITEMS, true);

    const badge = document.getElementById('relayScanBadge');
    if (badge) badge.textContent = (r.aliveCount || 0) + ' سالم · ' + (r.dohResolvedCount || 0) + ' DoH';

    setProxyScanBanner(true, 78, 'لطفاً تا پایان مراحل صبر کنید...', 'مرحله ۳ از ۳: اندازه‌گیری سرعت دانلود و آپلود مسیر فعلی...', 3, false);
    const spd = await measureQuickPathSpeed();

    const spdBox = document.getElementById('relaySpeedVerify');
    if (spdBox) spdBox.style.display = 'grid';
    const bestEl = document.getElementById('relBestMs');
    const dnEl = document.getElementById('relDownMbps');
    const upEl = document.getElementById('relUpMbps');
    if (bestEl) bestEl.textContent = r.best ? (r.best.latencyMs + ' ms') : '--';
    if (dnEl) dnEl.textContent = spd.downMbps > 0 ? (spd.downMbps.toFixed(1) + ' Mbps') : '--';
    if (upEl) upEl.textContent = spd.upMbps > 0 ? (spd.upMbps.toFixed(1) + ' Mbps') : '--';

    setProxyScanBanner(
      true, 100,
      'اسکن و مرتب‌سازی کامل شد ✓',
      (r.aliveCount || 0) + ' آی‌پی سالم از ' + (r.totalTested || 0) + ' مورد (' + (r.dohResolvedCount || 0) + ' تازه از DoH) به ترتیب سرعت در لیست بالا مرتب شدند.',
      3, true
    );
    haptic('success');
  } catch (e) {
    setProxyScanBanner(false, 0, '', '', 0, false);
    toast('خطای ارتباط در اسکن زنده');
  } finally {
    RELAY_SCANNING = false;
    if (btn) { btn.disabled = false; btn.textContent = 'اسکن زنده و مرتب‌سازی'; }
  }
}

async function applySpecificRelayToPanel(address, btnEl){
  const ctx = getSelectedRelayContext();
  if (!ctx.acc || !ctx.panel) return toast('ابتدا حساب کلودفلر و پنل مقصد را انتخاب کنید');
  haptic('medium');
  const origTxt = btnEl ? btnEl.textContent : '';
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = '...'; }
  setProxyScanBanner(true, 45, 'در حال اعمال روی کل پنل...', 'بروزرسانی دیتابیس D1 و استخر جایگزین خودکار پنل ' + ctx.panel.project_name + '...', 2, false);
  try {
    const poolItems = LAST_SCAN_ITEMS.length
      ? LAST_SCAN_ITEMS.map(x => ({ address: x.address, country: x.country || CUR_CC, latencyMs: x.latencyMs, alive: x.alive }))
      : [{ address, country: CUR_CC, latencyMs: 60, alive: true }];
    const r = await api('/api/miniapp/panel-relay', {
      method: 'POST',
      body: JSON.stringify({
        cfAccountRecordId: ctx.acc.id,
        cfAccountId: ctx.acc.cf_account_id,
        projectName: ctx.panel.project_name,
        country: CUR_CC,
        bestAddress: address,
        poolItems
      })
    });
    if (!r.ok) {
      setProxyScanBanner(false, 0, '', '', 0, false);
      toast(r.error || 'خطا در اعمال پروکسی آی‌پی روی پنل');
      return;
    }
    setProxyScanBanner(true, 85, 'تأیید سرعت پس از اعمال...', 'پروکسی آی‌پی اعمال شد؛ در حال اندازه‌گیری سرعت دانلود و آپلود...', 3, false);
    const spd = await measureQuickPathSpeed();
    const spdBox = document.getElementById('relaySpeedVerify');
    if (spdBox) spdBox.style.display = 'grid';
    const dnEl = document.getElementById('relDownMbps');
    const upEl = document.getElementById('relUpMbps');
    if (dnEl) dnEl.textContent = spd.downMbps > 0 ? (spd.downMbps.toFixed(1) + ' Mbps') : '--';
    if (upEl) upEl.textContent = spd.upMbps > 0 ? (spd.upMbps.toFixed(1) + ' Mbps') : '--';
    setProxyScanBanner(
      true, 100,
      'روی کل پنل اعمال شد ✓',
      'آدرس ' + address + ' (' + CUR_CC + ') به عنوان پیش‌فرض پنل ' + ctx.panel.project_name + ' ثبت و ' + (r.updatedPool || 1) + ' آی‌پی در استخر خودکار ذخیره شد.',
      3, true
    );
    haptic('success');
    toast('پروکسی آی‌پی جدید روی کل پنل اعمال شد ✓');
  } catch {
    setProxyScanBanner(false, 0, '', '', 0, false);
    toast('خطای شبکه در اعمال روی پنل');
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt || 'اعمال'; }
  }
}

async function applyBestRelayToPanel(){
  if (!LAST_SCAN_ITEMS.length) {
    await runLiveProxyScan();
  }
  const best = LAST_SCAN_ITEMS.find(x => x.alive);
  if (!best) return toast('هیچ آی‌پی سالمی در نتیجه اسکن یافت نشد');
  const btn = document.getElementById('btnApplyBestRelay');
  await applySpecificRelayToPanel(best.address, btn);
}

async function applyPanelPlacement(){
  const ctx = getSelectedPlacementContext();
  if (!ctx.acc || !ctx.panel) return toast('ابتدا حساب کلودفلر و پنل مقصد را انتخاب کنید');
  haptic('medium');
  const btn = document.getElementById('btnApplyPlacement');
  const st = document.getElementById('plStatusBox');
  if (btn) { btn.disabled = true; btn.textContent = 'در حال اعمال روی کلودفلر...'; }
  if (st) { st.className = 'pl-status show'; st.textContent = 'در حال ارسال تنظیمات Placement به کلودفلر...'; }
  try {
    const r = await api('/api/miniapp/placement', {
      method: 'POST',
      body: JSON.stringify({
        cfAccountRecordId: ctx.acc.id,
        cfAccountId: ctx.acc.cf_account_id,
        projectName: ctx.panel.project_name,
        target: ctx.panel.target || 'worker',
        mode: PL_MODE,
        region: PL_MODE === 'targeted' ? PL_REGION : ''
      })
    });
    if (!r.ok) {
      if (st) { st.className = 'pl-status show err'; st.textContent = 'خطا: ' + (r.error || 'تنظیم Placement انجام نشد'); }
      toast(r.error || 'خطا در تنظیم Placement');
      return;
    }
    const modeLabel = PL_MODE === 'smart' ? 'Smart Placement (هوشمند)' : (PL_MODE === 'targeted' ? ('منطقه ' + PL_REGION) : 'Nearest Edge (خاموش)');
    if (st) {
      st.className = 'pl-status show ok';
      st.textContent = 'تنظیم ' + modeLabel + ' با موفقیت روی سرویس ' + (r.scriptName || ctx.panel.project_name) + ' اعمال شد ✓';
    }
    haptic('success');
    toast('تنظیم Placement پنل ذخیره شد ✓');
    setTimeout(() => detectPanelPlacement(true), 1200);
  } catch {
    if (st) { st.className = 'pl-status show err'; st.textContent = 'خطای ارتباط با سرور کلودفلر'; }
    toast('خطای شبکه');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'اعمال Placement روی پنل انتخابی'; }
  }
}
document.addEventListener('click', () => document.querySelectorAll('.m3-dd.open').forEach(d => d.classList.remove('open')));

/* Pro Admin Center Functions (Locked Server-Side to Admin) */
let AD_USER_FILTER = 'all';
let AD_CUR_USER = null;
let AD_SEARCH_TIMER = null;

let CUR_AD_SUB = 'overview';
const AD_SUB_ORDER = { overview: 0, users: 1, alerts: 2, tools: 3 };
function goAdminSub(sub){
  const prevIdx = AD_SUB_ORDER[CUR_AD_SUB] ?? 0;
  const nextIdx = AD_SUB_ORDER[sub] ?? 0;
  const dirCls = nextIdx === prevIdx ? '' : (nextIdx > prevIdx ? 'dir-next' : 'dir-prev');
  CUR_AD_SUB = sub;
  haptic('light');
  document.querySelectorAll('.ad-tab').forEach(b => b.classList.toggle('on', b.dataset.ad === sub));
  document.querySelectorAll('.ad-pane').forEach(p => {
    const active = p.id === 'ad-' + sub;
    p.classList.remove('on','dir-next','dir-prev');
    if (active) {
      void p.offsetWidth;
      p.classList.add('on');
      if (dirCls) p.classList.add(dirCls);
    }
  });
  if (sub === 'users') loadAdminUsers();
  if (sub === 'alerts') loadAdminStats();
}

async function loadAdminStats(){
  const r = await api('/api/admin/stats');
  if (!r.ok) return toast(r.error || 'خطای دسترسی ادمین');
  document.getElementById('adUsers').textContent = String(r.total_users || 0);
  document.getElementById('adUsersSub').textContent = 'فعال: ' + (r.active_today || 0) + ' | VIP: ' + (r.vip_users_count || 0);
  document.getElementById('adInst').textContent = String(r.total_installs || 0);
  document.getElementById('adInstSub').textContent = 'امروز: ' + (r.installs_today || 0) + ' | ناموفق: ' + (r.failed_installs || 0);
  const m = r.metrics || {};
  document.getElementById('adReqs').textContent = String(m.today_total || 0);
  document.getElementById('adReqsSub').textContent = 'CF API: ' + (m.today_cf_api || 0) + ' | وب‌هوک: ' + (m.today_webhook || 0);
  document.getElementById('adSecStat').textContent = (r.blocked_users_count || 0) + ' / ' + (r.unread_alerts_count || 0);
  document.getElementById('adErrSub').textContent = 'خطای امروز: ' + (r.errors_today || 0);
  document.getElementById('adReqLegend').textContent = 'Workers: ' + (r.workers_count || 0) + ' · Pages: ' + (r.pages_count || 0);
  document.getElementById('grpChatId').value = r.force_group_chat_id || '';

  const badge = document.getElementById('adAlertBadge');
  if (badge) {
    const cnt = r.unread_alerts_count || 0;
    badge.textContent = String(cnt);
    badge.classList.toggle('show', cnt > 0);
  }

  // 24h bar chart
  const barsEl = document.getElementById('adReqBars');
  const h24 = m.last_24h || [];
  if (barsEl && h24.length) {
    const maxV = Math.max(1, ...h24.map(x => x.total || 0));
    barsEl.innerHTML = h24.map(x => {
      const pct = Math.max(5, Math.round(((x.total || 0) / maxV) * 100));
      const isErr = (x.errors || 0) > 0 && (x.errors || 0) >= (x.total || 1) / 2;
      return '<div class="bar-col" title="' + x.hour + ': ' + (x.total || 0) + ' req"><div class="bar-fill ' + (isErr ? 'err' : '') + '" style="height:' + pct + '%"></div></div>';
    }).join('');
  }

  // Security settings
  const sec = r.security || {};
  document.getElementById('secMaxTok').value = String(sec.max_tokens_alert || 10);
  document.getElementById('secMaxDep').value = String(sec.max_deploys_per_day || 10);
  document.getElementById('swAutoBlk').classList.toggle('on', Boolean(sec.auto_block_on_token_abuse));
  document.getElementById('swMaint').classList.toggle('on', Boolean(sec.maintenance_mode));

  // Alerts list (filterable, non-freezing)
  AD_ALERTS_CACHE = Array.isArray(r.alerts) ? r.alerts : [];
  renderAdminAlerts();

  // Error logs
  const errs = r.recent_errors || [];
  document.getElementById('adErrList').innerHTML = errs.length ? errs.map(e => \`
    <div class="item" style="flex-direction:column;align-items:stretch;gap:3px">
      <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--rose)">
        <span class="mono">\${esc(e.scope)}</span><span>\${new Date(e.created_at).toLocaleString('fa-IR')}</span>
      </div>
      <div style="font-size:11.5px;color:var(--tx2);word-break:break-word">\${esc(e.message)}</div>
    </div>
  \`).join('') : '<div style="text-align:center;color:var(--mu);padding:10px">هیچ خطایی ثبت نشده است</div>';
}

async function loadCfLiveUsage(){
  const btn = document.getElementById('cfUsageBtn');
  if (btn) { btn.disabled = true; btn.textContent = '...'; }
  const r = await api('/api/admin/cf-usage', { method:'POST', body:JSON.stringify({ cfAccountRecordId: ACTIVE_ACC_ID }) });
  if (btn) { btn.disabled = false; btn.textContent = 'آمار زنده CF'; }
  if (!r.ok) return toast(r.error || 'خطا در خواندن آمار کلودفلر');
  document.getElementById('cfUsageBox').style.display = 'grid';
  document.getElementById('cfReq24').textContent = (r.requests24h || 0).toLocaleString('en-US') + ' / 100k';
  document.getElementById('cfErr24').textContent = String(r.errors24h || 0);
  document.getElementById('cfWPCount').textContent = (r.workersCount || 0) + ' / ' + (r.pagesCount || 0);
  document.getElementById('cfD1Count').textContent = String(r.d1Count || 0);
  toast('آمار زنده کلودفلر بروزرسانی شد');
}

async function saveSecurityRules(){
  const max_tokens_alert = Number(document.getElementById('secMaxTok').value) || 10;
  const max_deploys_per_day = Number(document.getElementById('secMaxDep').value) || 10;
  const auto_block_on_token_abuse = document.getElementById('swAutoBlk').classList.contains('on');
  const maintenance_mode = document.getElementById('swMaint').classList.contains('on');
  const r = await api('/api/admin/settings', {
    method:'POST',
    body:JSON.stringify({ max_tokens_alert, max_deploys_per_day, auto_block_on_token_abuse, maintenance_mode })
  });
  toast(r.ok ? 'قوانین امنیتی و محدودیت‌ها ذخیره شد' : (r.error || 'خطا'));
}

function setUserFilter(f){
  AD_USER_FILTER = f;
  document.querySelectorAll('#adUserFilters .chip').forEach(c => c.classList.toggle('on', c.dataset.f === f));
  loadAdminUsers();
}
function debouncedLoadUsers(){
  clearTimeout(AD_SEARCH_TIMER);
  AD_SEARCH_TIMER = setTimeout(loadAdminUsers, 260);
}

let AD_USERS_LIST = [];
let AD_USERS_PAGE = 1;
let AD_USERS_TOTAL = 0;
let AD_USERS_HAS_MORE = false;
let AD_USERS_REQ_ID = 0;

function renderAdminUsersList(){
  const cntEl = document.getElementById('adUserCountPill');
  if (cntEl) {
    cntEl.textContent = AD_USERS_TOTAL > AD_USERS_LIST.length
      ? ('نمایش ' + AD_USERS_LIST.length + ' از ' + AD_USERS_TOTAL + ' کاربر')
      : (AD_USERS_TOTAL + ' کاربر');
  }
  const box = document.getElementById('adUserList');
  box.innerHTML = AD_USERS_LIST.length ? AD_USERS_LIST.map((u, idx) => {
    const statusPill = u.is_blocked ? '<span class="pill rose">مسدود ادمین</span>' : (u.bot_blocked ? '<span class="pill amb">بلاک ربات</span>' : (u.is_vip ? '<span class="pill amb">VIP</span>' : '<span class="pill">فعال</span>'));
    const tokStyle = u.distinct_tokens >= 8 ? 'color:var(--rose);font-weight:700' : 'color:var(--mu)';
    return \`
      <div class="item" style="cursor:pointer;flex-direction:column;align-items:stretch;gap:6px" onclick="openUserModal('\${esc(u.tg_user_id)}')">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <div style="min-width:0;overflow:hidden;text-overflow:ellipsis">
            <span class="mono" style="font-size:10px;color:var(--mu);margin-inline-end:4px">#\${idx + 1}</span>
            <b>\${esc(u.first_name || 'User')}</b>
            <span class="mono" style="font-size:10.5px;color:var(--mu)"> \${u.username ? '@'+esc(u.username) : esc(u.tg_user_id)}</span>
          </div>
          \${statusPill}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--mu)">
          <span>نصب: <b style="color:var(--tx)">\${u.deploy_count || 0}</b> · پنل: <b style="color:var(--tx)">\${u.panels_count || 0}</b> · اکانت: <b style="color:var(--tx)">\${u.cf_accounts_count || 0}</b></span>
          <span style="\${tokStyle}">توکن‌ها: \${u.distinct_tokens || 0}\${(u.warnings_count || u.alerts_count) ? ' · هشدار ' + Math.max(u.warnings_count || 0, u.alerts_count || 0) : ''}</span>
        </div>
      </div>
    \`;
  }).join('') : '<div style="text-align:center;color:var(--mu);padding:14px">کاربری با این فیلتر پیدا نشد</div>';

  const pager = document.getElementById('adUserPager');
  const allBtn = document.getElementById('adUserAllBtn');
  if (pager) pager.style.display = AD_USERS_HAS_MORE ? 'flex' : 'none';
  if (allBtn) allBtn.textContent = 'نمایش همه (' + AD_USERS_TOTAL + ')';
}

async function loadAdminUsers(opts){
  const append = Boolean(opts && opts.append);
  const loadAll = Boolean(opts && opts.all);
  const reqId = ++AD_USERS_REQ_ID;
  const page = loadAll ? 1 : (append ? AD_USERS_PAGE + 1 : 1);
  const limitParam = loadAll ? 'all' : '60';
  const q = (document.getElementById('adUserSearch')?.value || '').trim();
  const box = document.getElementById('adUserList');
  if (!append && box) box.innerHTML = '<div style="text-align:center;color:var(--mu);padding:14px">در حال بارگذاری لیست کاربران...</div>';
  try {
    const r = await api('/api/admin/users?filter=' + encodeURIComponent(AD_USER_FILTER) + '&q=' + encodeURIComponent(q) + '&page=' + page + '&limit=' + limitParam);
    if (reqId !== AD_USERS_REQ_ID) return;
    if (!r.ok) {
      if (box) box.innerHTML = '<div style="text-align:center;color:var(--rose);padding:14px">' + esc(r.error || 'خطا در دریافت لیست کاربران') + '</div>';
      return;
    }
    const rows = r.users || [];
    if (append) {
      const seen = new Set(AD_USERS_LIST.map(x => x.tg_user_id));
      for (const u of rows) {
        if (!seen.has(u.tg_user_id)) AD_USERS_LIST.push(u);
      }
    } else {
      AD_USERS_LIST = rows;
    }
    AD_USERS_PAGE = r.page || page;
    AD_USERS_TOTAL = typeof r.total === 'number' ? r.total : AD_USERS_LIST.length;
    AD_USERS_HAS_MORE = Boolean(r.has_more) && AD_USERS_LIST.length < AD_USERS_TOTAL;
    renderAdminUsersList();
  } catch (e) {
    if (reqId === AD_USERS_REQ_ID && box) {
      box.innerHTML = '<div style="text-align:center;color:var(--rose);padding:14px">خطای ارتباط با سرور</div>';
    }
  }
}
function loadMoreAdminUsers(){ loadAdminUsers({ append: true }); }
function loadAllAdminUsers(){ loadAdminUsers({ all: true }); }

async function openUserModal(uid){
  haptic('light');
  const r = await api('/api/admin/user?id=' + encodeURIComponent(uid));
  if (!r.ok || !r.user) return toast('اطلاعات کاربر یافت نشد');
  AD_CUR_USER = r.user;
  const u = r.user;
  document.getElementById('umName').textContent = (u.first_name || 'کاربر') + (u.is_blocked ? ' (مسدود)' : u.is_vip ? ' ★ VIP' : '');
  document.getElementById('umMeta').textContent = (u.username ? '@' + u.username + ' · ' : '') + 'ID: ' + u.tg_user_id;
  document.getElementById('umStats').innerHTML = [
    '<div class="h-tile"><span class="h-tile-k">کل نصب / امروز</span><span class="h-tile-v">' + (u.deploy_count||0) + ' / ' + (u.deploys_today||0) + '</span></div>',
    '<div class="h-tile"><span class="h-tile-k">توکن‌های مختلف CF</span><span class="h-tile-v" style="color:' + ((u.distinct_tokens||0)>=8?'var(--rose)':'var(--sky)') + '">' + (u.distinct_tokens||0) + '</span></div>',
    '<div class="h-tile"><span class="h-tile-k">پنل‌های ثبت‌شده</span><span class="h-tile-v">' + (u.panels_count||0) + '</span></div>',
    '<div class="h-tile"><span class="h-tile-k">هشدارها</span><span class="h-tile-v" style="color:var(--amb)">' + (u.warnings_count||0) + '</span></div>'
  ].join('');
  document.getElementById('umDepLim').value = String(u.custom_deploy_limit || 0);
  document.getElementById('umTokLim').value = String(u.custom_token_limit || 0);
  document.getElementById('umBlockReason').value = u.block_reason || u.notes || '';
  document.getElementById('umVipBtn').textContent = u.is_vip ? 'حذف VIP' : 'تبدیل به VIP';
  document.getElementById('umBlockBtn').textContent = u.is_blocked ? 'رفع مسدودیت' : 'مسدود کردن';
  document.getElementById('umDmText').value = '';
  const ps = r.panels || [];
  document.getElementById('umPanels').innerHTML = ps.length ? ps.map(p =>
    '<div class="item"><span class="mono" style="font-size:11px">' + esc(p.project_name) + '</span><span class="pill sky">' + esc((p.target||'worker').toUpperCase()) + '</span></div>'
  ).join('') : '<div style="font-size:11px;color:var(--mu);text-align:center;padding:6px">پنلی ثبت نشده است</div>';
  document.getElementById('userModal').classList.add('show');
}
function closeUserModal(){ document.getElementById('userModal').classList.remove('show'); }

async function sendModalDm(){
  if (!AD_CUR_USER) return;
  const text = (document.getElementById('umDmText').value || '').trim();
  if (!text) return toast('متن پیام را وارد کنید');
  const r = await api('/api/admin/user/message', { method:'POST', body:JSON.stringify({ tg_user_id: AD_CUR_USER.tg_user_id, text }) });
  if (r.ok) { document.getElementById('umDmText').value = ''; toast('پیام مستقیم به کاربر ارسال شد'); }
  else toast(r.error || 'خطا در ارسال پیام');
}
async function saveModalLimits(){
  if (!AD_CUR_USER) return;
  const r = await api('/api/admin/user/update', {
    method:'POST',
    body:JSON.stringify({
      tg_user_id: AD_CUR_USER.tg_user_id,
      custom_deploy_limit: Number(document.getElementById('umDepLim').value) || 0,
      custom_token_limit: Number(document.getElementById('umTokLim').value) || 0,
      notes: (document.getElementById('umBlockReason').value || '').trim()
    })
  });
  if (r.ok) { toast('تنظیمات کاربر ذخیره شد'); openUserModal(AD_CUR_USER.tg_user_id); loadAdminUsers(); }
}
async function toggleModalVip(){
  if (!AD_CUR_USER) return;
  const r = await api('/api/admin/user/update', {
    method:'POST',
    body:JSON.stringify({ tg_user_id: AD_CUR_USER.tg_user_id, is_vip: !AD_CUR_USER.is_vip })
  });
  if (r.ok) { toast(AD_CUR_USER.is_vip ? 'وضعیت VIP حذف شد' : 'کاربر VIP شد'); openUserModal(AD_CUR_USER.tg_user_id); loadAdminUsers(); }
}
async function toggleModalBlock(){
  if (!AD_CUR_USER) return;
  const nextBlk = !AD_CUR_USER.is_blocked;
  const reason = (document.getElementById('umBlockReason').value || '').trim() || 'نقض قوانین استفاده از ربات';
  const r = await api('/api/admin/user/update', {
    method:'POST',
    body:JSON.stringify({ tg_user_id: AD_CUR_USER.tg_user_id, is_blocked: nextBlk, block_reason: nextBlk ? reason : '' })
  });
  if (r.ok) { toast(nextBlk ? 'کاربر مسدود شد' : 'مسدودیت کاربر برداشته شد'); openUserModal(AD_CUR_USER.tg_user_id); loadAdminUsers(); loadAdminStats(); }
}
async function resetModalTokens(){
  if (!AD_CUR_USER) return;
  const r = await api('/api/admin/user/update', { method:'POST', body:JSON.stringify({ tg_user_id: AD_CUR_USER.tg_user_id, reset_tokens: true }) });
  if (r.ok) { toast('شمارنده توکن‌ها و هشدارها صفر شد'); openUserModal(AD_CUR_USER.tg_user_id); loadAdminUsers(); }
}
async function quickBlockUser(uid){
  const r = await api('/api/admin/user/update', { method:'POST', body:JSON.stringify({ tg_user_id: uid, is_blocked: true, block_reason: 'استفاده بیش از حد از منابع ربات' }) });
  if (r.ok) { toast('کاربر ' + uid + ' مسدود شد'); loadAdminStats(); }
}
let AD_ALERTS_CACHE = [];
let AD_ALERT_FILTER = 'unread';
let AD_ALERT_BUSY = false;

function setAlertFilter(f){
  AD_ALERT_FILTER = f;
  document.querySelectorAll('#adAlertFilters .chip').forEach(c => c.classList.toggle('on', c.dataset.af === f));
  renderAdminAlerts();
}

function renderAdminAlerts(){
  const listEl = document.getElementById('adAlertsList');
  if (!listEl) return;
  const unreadCnt = AD_ALERTS_CACHE.filter(a => !a.resolved).length;
  const badge = document.getElementById('adAlertBadge');
  if (badge) { badge.textContent = String(unreadCnt); badge.classList.toggle('show', unreadCnt > 0); }
  const filtered = AD_ALERTS_CACHE.filter(a => {
    if (AD_ALERT_FILTER === 'unread') return !a.resolved;
    if (AD_ALERT_FILTER === 'resolved') return Boolean(a.resolved);
    return true;
  });
  if (!filtered.length) {
    const emptyMsg = AD_ALERT_FILTER === 'unread'
      ? 'هیچ هشدار بررسی‌نشده‌ای وجود ندارد'
      : (AD_ALERT_FILTER === 'resolved' ? 'هیچ هشدار بررسی‌شده‌ای وجود ندارد' : 'هیچ هشدار تخلفی ثبت نشده است');
    listEl.innerHTML = '<div style="text-align:center;color:var(--mu);padding:12px;font-size:12px">' + emptyMsg + '</div>';
    return;
  }
  listEl.innerHTML = filtered.map(a => \`
    <div class="sub-card" style="padding:9px 10px;\${a.resolved ? 'opacity:.62' : 'border-color:rgba(251,113,133,.45)'}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <span class="pill \${a.severity === 'critical' ? 'rose' : 'amb'}">\${esc(a.alert_type)}</span>
        <span style="font-size:10px;color:var(--mu)">\${new Date(a.created_at).toLocaleString('fa-IR')}</span>
      </div>
      <div style="font-size:11.5px;color:var(--tx2);line-height:1.5">\${esc(a.message)}</div>
      <div class="row3">
        \${a.tg_user_id ? \`<button type="button" class="btn sm btn-sky" onclick="openUserModal('\${esc(a.tg_user_id)}')">پروفایل</button>\` : ''}
        \${a.tg_user_id ? \`<button type="button" class="btn sm btn-rose" onclick="quickBlockUser('\${esc(a.tg_user_id)}')">مسدود</button>\` : ''}
        \${!a.resolved ? \`<button type="button" class="btn sm btn-tonal" onclick="resolveAlert('\${esc(a.id)}', this)">حل شد</button>\` : '<span class="pill" style="justify-content:center">بررسی شد</span>'}
      </div>
    </div>
  \`).join('');
}

async function resolveAlert(id, btn){
  if (AD_ALERT_BUSY) return;
  AD_ALERT_BUSY = true;
  if (btn) { btn.disabled = true; btn.textContent = '...'; }
  try {
    const r = await api('/api/admin/alerts/resolve', { method:'POST', body:JSON.stringify({ id }) });
    if (!r.ok) {
      toast(r.error || 'خطا در بررسی هشدار');
      return;
    }
    AD_ALERTS_CACHE = AD_ALERTS_CACHE.map(a => (id === 'ALL' || a.id === id) ? { ...a, resolved: 1 } : a);
    renderAdminAlerts();
    toast(id === 'ALL' ? 'همه هشدارها بررسی شدند' : 'هشدار بررسی شد');
    loadAdminStats().catch(() => {});
  } catch (e) {
    toast('خطای ارتباط در بررسی هشدار');
  } finally {
    AD_ALERT_BUSY = false;
    if (btn) { btn.disabled = false; btn.textContent = id === 'ALL' ? 'تأیید همه' : 'حل شد'; }
  }
}

async function clearResolvedAlerts(btn){
  if (AD_ALERT_BUSY) return;
  AD_ALERT_BUSY = true;
  if (btn) { btn.disabled = true; btn.textContent = '...'; }
  try {
    const r = await api('/api/admin/alerts/clear', { method:'POST', body:JSON.stringify({ mode: 'resolved' }) });
    if (!r.ok) { toast(r.error || 'خطا در پاک‌سازی هشدارها'); return; }
    AD_ALERTS_CACHE = AD_ALERTS_CACHE.filter(a => !a.resolved);
    renderAdminAlerts();
    toast('هشدارهای بررسی‌شده پاک شدند');
    loadAdminStats().catch(() => {});
  } catch (e) {
    toast('خطای ارتباط در پاک‌سازی هشدارها');
  } finally {
    AD_ALERT_BUSY = false;
    if (btn) { btn.disabled = false; btn.textContent = 'پاک‌سازی'; }
  }
}
async function clearAdminErrors(){
  await api('/api/admin/errors/clear', { method:'POST' });
  toast('گزارش خطاها پاک شد');
  loadAdminStats();
}
async function sendDirectMsg(){
  const uid = (document.getElementById('dmUserId').value || '').trim();
  const text = (document.getElementById('dmText').value || '').trim();
  if (!uid || !text) return toast('شناسه کاربر و متن پیام را وارد کنید');
  const r = await api('/api/admin/user/message', { method:'POST', body:JSON.stringify({ tg_user_id: uid, text }) });
  if (r.ok) { document.getElementById('dmText').value = ''; toast('پیام با موفقیت ارسال شد'); }
  else toast(r.error || 'خطا در ارسال پیام');
}

let BOT_OTA_BUSY = false;
async function checkBotSelfUpdate(silent){
  const stEl = document.getElementById('botOtaStatus');
  if (!silent && stEl) stEl.textContent = 'در حال بررسی آخرین نسخه از گیت‌هاب...';
  const r = await api('/api/admin/self-update/check');
  if (!r || !r.ok) {
    if (!silent && stEl) stEl.textContent = (r && r.error) || 'خطا در بررسی نسخه';
    return;
  }
  const cur = document.getElementById('botCurVer'); if (cur) cur.textContent = 'v' + r.current;
  const lat = document.getElementById('botLatVer'); if (lat) lat.textContent = 'v' + r.latest;
  const bdg = document.getElementById('botOtaBadge');
  if (bdg) {
    bdg.textContent = r.updateAvailable ? ('آپدیت v' + r.latest) : 'به‌روز';
    bdg.className = r.updateAvailable ? 'pill amb' : 'pill em';
  }
  const projEl = document.getElementById('botOtaProj');
  if (projEl && !projEl.value && r.projectName) projEl.value = r.projectName;
  const tgtEl = document.getElementById('botOtaTarget');
  if (tgtEl && r.deployTarget) tgtEl.value = r.deployTarget;
  const tokEl = document.getElementById('botOtaTok');
  if (tokEl && !tokEl.value && r.hasSavedToken) tokEl.placeholder = '•••••••• (توکن کلودفلر ذخیره شده — آماده آپدیت ۱کلیکی)';
  if (stEl) stEl.textContent = r.updateAvailable ? ('نسخه جدید v' + r.latest + ' آماده نصب روی ' + (r.projectName || 'کلودفلر') + ' است.') : 'ربات روی آخرین نسخه قرار دارد.';
}

async function applyBotSelfUpdate(){
  if (BOT_OTA_BUSY) return toast('آپدیت در حال انجام است...');
  const btn = document.getElementById('botOtaApplyBtn');
  const stEl = document.getElementById('botOtaStatus');
  const cfToken = (document.getElementById('botOtaTok').value || '').trim();
  const projectName = (document.getElementById('botOtaProj').value || '').trim();
  const deployTarget = (document.getElementById('botOtaTarget').value || 'pages').trim();
  BOT_OTA_BUSY = true;
  if (btn) btn.disabled = true;
  if (stEl) stEl.textContent = 'در حال دانلود نسخه جدید از گیت‌هاب و استقرار روی کلودفلر...';
  toast('شروع آپدیت خودکار هسته ربات...');
  try {
    const r = await api('/api/admin/self-update/apply', {
      method: 'POST',
      body: JSON.stringify({ cfToken, projectName, deployTarget })
    });
    if (r && r.ok) {
      document.getElementById('botOtaTok').value = '';
      const targetVer = r.version || '';
      if (stEl) stEl.textContent = 'نسخه v' + (targetVer || 'جدید') + ' روی کلودفلر مستقر شد (' + (r.sizeKb || '') + ' KB). در حال انتظار برای فعال‌شدن نسخه جدید...';
      toast('آپدیت مستقر شد؛ در حال تایید نسخه جدید...');
      (async () => {
        for (let i = 0; i < 6; i++) {
          await new Promise(ok => setTimeout(ok, 1800));
          try {
            const hr = await fetch('/health?t=' + Date.now(), { cache: 'no-store' });
            if (hr.ok) {
              const hj = await hr.json();
              if (!targetVer || hj.version === targetVer) break;
            }
          } catch {}
        }
        const sep = location.search ? '&' : '?';
        location.replace(location.pathname + sep + 'v=' + Date.now() + location.hash);
      })();
    } else {
      const msg = (r && r.error) || 'خطا در آپدیت ربات';
      if (stEl) stEl.textContent = msg;
      toast(msg, true);
    }
  } finally {
    BOT_OTA_BUSY = false;
    if (btn) btn.disabled = false;
  }
}

async function checkAdminWebhook(){
  const btn = document.getElementById('btnCheckWh');
  const bdg = document.getElementById('whMatchBadge');
  const box = document.getElementById('whUrlBox');
  const txt = document.getElementById('whUrlTxt');
  const meta = document.getElementById('whMetaTxt');
  if (btn) { btn.disabled = true; btn.textContent = 'در حال بررسی...'; }
  try {
    const r = await api('/api/admin/webhook/info');
    if (!r || !r.ok) {
      toast((r && r.error) || 'خطا در بررسی وب‌هوک');
      return;
    }
    if (box) box.style.display = 'flex';
    if (txt) txt.textContent = r.webhook_url || 'تنظیم نشده';
    if (bdg) {
      bdg.textContent = r.is_matched ? 'قفل روی همین نسخه ✓' : 'آدرس متفاوت!';
      bdg.className = r.is_matched ? 'pill em' : 'pill rose';
    }
    if (meta) {
      meta.textContent = (r.is_matched ? 'وب‌هوک دقیقاً روی همین دامنه تنظیم است.' : 'هشدار: وب‌هوک روی یک پروژه دیگر تنظیم شده است؛ دکمه «قفل روی همین نسخه» را بزنید.')
        + ' | صف پیام: ' + (r.pending_update_count || 0)
        + (r.last_error_message ? (' | خطا: ' + r.last_error_message) : '');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'بررسی وب‌هوک'; }
  }
}

async function relockAdminWebhook(){
  const btn = document.getElementById('btnRelockWh');
  if (btn) { btn.disabled = true; btn.textContent = 'در حال قفل...'; }
  haptic('medium');
  try {
    const r = await api('/api/admin/webhook/relock', { method: 'POST' });
    if (r && r.ok) {
      toast('وب‌هوک روی همین نسخه قفل شد ✓');
      haptic('success');
      await checkAdminWebhook();
    } else {
      toast((r && r.error) || 'خطا در قفل وب‌هوک');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'قفل روی همین نسخه'; }
  }
}

let BC_RUNNING = false;
let BC_ABORT = false;
function stopBroadcast(){
  if (!BC_RUNNING) return;
  BC_ABORT = true;
  toast('درخواست توقف ارسال ثبت شد...');
}

async function sendBroadcast(){
  if (BC_RUNNING) return toast('ارسال همگانی در حال انجام است');
  const textEl = document.getElementById('bcText');
  const text = textEl.value.trim();
  if (!text) return toast('متن پیام را وارد کنید');

  const box = document.getElementById('bcLiveBox');
  const orb = document.getElementById('bcOrb');
  const headline = document.getElementById('bcHeadline');
  const subline = document.getElementById('bcSubline');
  const pctEl = document.getElementById('bcPct');
  const fill = document.getElementById('bcBarFill');
  const sentEl = document.getElementById('bcSent');
  const totalEl = document.getElementById('bcTotal');
  const failEl = document.getElementById('bcFail');
  const timeEl = document.getElementById('bcTime');
  const metaL = document.getElementById('bcMetaLeft');
  const metaR = document.getElementById('bcMetaRight');
  const sendBtn = document.getElementById('bcSendBtn');
  const stopBtn = document.getElementById('bcStopBtn');

  BC_RUNNING = true;
  BC_ABORT = false;
  sendBtn.disabled = true;
  stopBtn.style.display = '';
  box.className = 'bc-live show';
  orb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
  headline.textContent = 'در حال ارسال همگانی اتمیک...';
  subline.textContent = 'ارسال دسته‌ای امن (۲۴ کاربر در هر بسته)';
  pctEl.textContent = '0%';
  fill.style.width = '4%';
  sentEl.textContent = '0';
  totalEl.textContent = '...';
  failEl.textContent = '0';
  timeEl.textContent = '0.0s';
  metaL.textContent = 'شروع ارسال...';
  metaR.textContent = '';

  const t0 = Date.now();
  const timer = setInterval(() => {
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    timeEl.textContent = sec + 's';
  }, 100);

  const LIMIT = 24;
  let offset = 0;
  let total = 0;
  let totalSent = 0;
  let totalFail = 0;
  let totalBlocked = 0;
  let batchNo = 0;
  let completedAll = false;
  let fatalErr = '';

  try {
    while (!BC_ABORT) {
      batchNo++;
      let r = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        r = await api('/api/admin/broadcast', {
          method: 'POST',
          body: JSON.stringify({ text, offset, limit: LIMIT })
        });
        if (r && r.ok) break;
        if (attempt < 3) await new Promise(res => setTimeout(res, 650 * attempt));
      }
      if (!r || !r.ok) {
        fatalErr = (r && r.error) || 'خطا در ارسال دسته ' + batchNo;
        break;
      }
      total = Number(r.total || 0);
      totalSent += Number(r.sent || 0);
      totalFail += Number(r.failed || 0);
      totalBlocked += Number(r.blocked || 0);
      offset = Number(r.nextOffset ?? (offset + Number(r.processed || 0)));

      const pct = total > 0 ? Math.min(100, Math.round((offset / total) * 100)) : 100;
      const elapsedSec = Math.max(0.1, (Date.now() - t0) / 1000);
      const speed = (offset / elapsedSec).toFixed(1);
      const totalBatches = Math.max(1, Math.ceil(total / LIMIT));

      sentEl.textContent = String(totalSent);
      totalEl.textContent = String(total);
      failEl.textContent = String(totalFail);
      pctEl.textContent = pct + '%';
      fill.style.width = Math.max(6, pct) + '%';
      metaL.textContent = 'دسته ' + batchNo + ' از ' + totalBatches + ' (' + offset + '/' + total + ')';
      metaR.textContent = speed + ' کاربر/ثانیه';

      if (r.done || offset >= total || Number(r.processed || 0) === 0) {
        completedAll = true;
        break;
      }
    }
  } finally {
    clearInterval(timer);
    BC_RUNNING = false;
    sendBtn.disabled = false;
    stopBtn.style.display = 'none';
  }

  const finalSec = ((Date.now() - t0) / 1000).toFixed(1);
  timeEl.textContent = finalSec + 's';
  const finishClock = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  if (completedAll && !fatalErr) {
    box.className = 'bc-live show done';
    orb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    const rate = total > 0 ? Math.round((totalSent / total) * 100) : 100;
    headline.textContent = total > 0 ? 'ارسال همگانی با موفقیت برای همه کاربران تکمیل شد!' : 'هیچ کاربری برای ارسال ثبت نشده است';
    subline.textContent = 'موفقیت: ' + rate + '% · بلاک‌شده: ' + totalBlocked + ' · زمان کل: ' + finalSec + ' ثانیه';
    pctEl.textContent = '100%';
    fill.style.width = '100%';
    metaL.textContent = 'تکمیل در ' + batchNo + ' بسته اتمیک';
    metaR.textContent = 'اتمام: ' + finishClock;
    textEl.value = '';
    toast('ارسال همگانی کامل شد: ' + totalSent + ' از ' + total + ' (' + finalSec + 's)');
  } else if (BC_ABORT) {
    box.className = 'bc-live show err';
    headline.textContent = 'ارسال همگانی توسط مدیر متوقف شد';
    subline.textContent = 'ارسال‌شده تا لحظه توقف: ' + totalSent + ' از ' + total + ' (' + finalSec + ' ثانیه)';
    metaR.textContent = 'توقف: ' + finishClock;
  } else {
    box.className = 'bc-live show err';
    headline.textContent = 'خطا در ادامه ارسال همگانی';
    subline.textContent = fatalErr + ' (ارسال‌شده تا این لحظه: ' + totalSent + ' از ' + total + ')';
    toast(fatalErr, true);
  }
}

async function swapBotToken(){
  const botToken = document.getElementById('newBotTok').value.trim();
  if (!botToken || !botToken.includes(':')) return toast('توکن معتبر وارد کنید');
  toast('در حال تأیید و ثبت وب‌هوک روی ربات جدید...');
  const r = await api('/api/admin/bot-token', { method:'POST', body:JSON.stringify({ botToken }) });
  if (r.ok) {
    document.getElementById('newBotTok').value = '';
    toast('ربات با موفقیت به @' + (r.botUsername || 'NewBot') + ' تغییر یافت!');
  } else toast(r.error || 'خطا در تعویض ربات');
}

function renderForceDiag(diag){
  const el = document.getElementById('forceJoinDiag');
  if (!el || !diag) return;
  const ch = diag.channel || {};
  const gr = diag.group || {};
  const chTxt = ch.accessible ? ('✓ کانال ' + ch.chatId + ' (' + ch.botStatus + ')' + (ch.error ? ' — ' + ch.error : '')) : ('✗ کانال ' + ch.chatId + ': ' + (ch.error || 'عدم دسترسی'));
  const grTxt = !gr.enabled ? '• چک گروه غیرفعال (off)' : (gr.accessible ? ('✓ گروه ' + gr.chatId + ' (' + gr.botStatus + ')' + (gr.error ? ' — ' + gr.error : '')) : ('✗ گروه ' + gr.chatId + ': ' + (gr.error || 'عدم دسترسی')));
  el.innerHTML = '<div>' + esc(chTxt) + '</div><div>' + esc(grTxt) + '</div>';
}

async function saveGroupId(){
  const id = document.getElementById('grpChatId').value.trim();
  const r = await api('/api/admin/settings', { method:'POST', body:JSON.stringify({ force_group_chat_id: id || 'off' }) });
  if (r.diag) renderForceDiag(r.diag);
  if (!id) document.getElementById('grpChatId').value = '';
  toast(r.ok ? (!id ? 'چک گروه خاموش شد (فقط کانال فعال است)' : (r.diag && !r.diag.ok ? 'ذخیره شد (هشدار دسترسی ربات را بررسی کنید)' : 'شناسه گروه ذخیره و دسترسی ربات تأیید شد')) : (r.error || 'خطا'));
}
async function disableGroupCheck(){
  document.getElementById('grpChatId').value = '';
  const r = await api('/api/admin/settings', { method:'POST', body:JSON.stringify({ force_group_chat_id: 'off' }) });
  if (r.diag) renderForceDiag(r.diag);
  toast(r.ok ? 'چک گروه خاموش شد — فقط عضویت کانال @miliconfig چک می‌شود' : (r.error || 'خطا'));
}

/* Init */
(function init(){
  try { localStorage.removeItem('mili_cf_tok'); } catch {}
  renderProxyDD();
  pickProxyCc('DE');
  checkMembership(false);
  loadCfAccounts();
  loadSavedPanels();
  updateNextStepHighlight();
})();
</script>
${MINIAPP_AI_TRAP_BODY}
<script>${MINIAPP_ANTI_CLONE_SCRIPT}</script>
</body>
</html>`;
}
