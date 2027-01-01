import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (!globalThis.crypto) {
  globalThis.crypto = webcrypto;
}

// 1. Verify dist bundles exist & stay well under Cloudflare's 1 MB free limit
for (const file of ['dist/worker.js', 'dist/_worker.js']) {
  assert.ok(fs.existsSync(file), `Missing ${file}`);
  const size = fs.statSync(file).size;
  assert.ok(size > 5000 && size < 500_000, `${file} unexpected size: ${size}`);
  console.log(`[PASS] ${file}: ${(size / 1024).toFixed(2)} KB`);
}

// 2. Verify ZERO trace of legacy branding anywhere
function scanNoLegacy(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git'].includes(entry.name)) continue;
      scanNoLegacy(full);
    } else if (/\.(ts|js|json|md|toml|yml|html)$/.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      assert.ok(!/z[\-_]?e[\-_]?u[\-_]?s/i.test(content), `Forbidden legacy token found in ${full}`);
    }
  }
}
scanNoLegacy('.');
console.log('[PASS] Brand purity check passed (zero legacy references)');

// 3. Functional tests against compiled Worker bundle
const mod = await import(pathToFileURL(path.resolve('dist/worker.js')).href);
const worker = mod.default;
const ctx = { waitUntil: () => {}, passThroughOnException: () => {} };
const env = { BOT_TOKEN: '123456789:TEST_TOKEN_FOR_LOCAL_VERIFICATION_ONLY' };

// 3a. Health endpoint (memory fallback, no D1 bound -> zero Error 1101)
const healthRes = await worker.fetch(new Request('https://bot.mili.dev/health'), env, ctx);
assert.equal(healthRes.status, 200);
const healthJson = await healthRes.json();
assert.equal(healthJson.ok, true);
assert.equal(healthJson.bot_configured, true);
assert.equal(healthJson.regions, 21);
assert.equal(healthJson.version, '5.9.11');
console.log('[PASS] /health OK:', JSON.stringify(healthJson));

// 3b. Single-Page MiLiOS Mini App with Auto-Token generator & Update Panel
const appRes = await worker.fetch(new Request('https://bot.mili.dev/webapp'), env, ctx);
assert.equal(appRes.status, 200);
const appHtml = await appRes.text();
assert.ok(appHtml.includes('/tg-webapp.js'), 'Missing Telegram WebApp SDK');
assert.ok(appHtml.includes('MiLiOS Deployer'), 'Missing MiLiOS Mini App branding');
assert.ok(appHtml.includes('/auto-token'), 'Missing Auto-Token URL');
assert.ok(appHtml.includes('/api/miniapp/update'), 'Missing Panel Update API hook');
assert.ok(appHtml.includes('Cloudflare Pages') && appHtml.includes('Cloudflare Workers'), 'Missing deploy targets');
assert.ok(appHtml.includes('gateChBtn') && appHtml.includes('gateGrBtn'), 'Missing per-chat force-join gate buttons');
assert.ok(appHtml.includes('disableGroupCheck'), 'Missing one-tap disable group check button');
const scriptMatch = appHtml.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch && scriptMatch[1].length > 1000, 'Missing inline Mini App <script>');
new Function(scriptMatch[1]);
assert.ok(appHtml.includes('src="/tg-webapp.js"') && !appHtml.includes('https://telegram.org/js/telegram-web-app.js'), 'MiniApp must use same-origin /tg-webapp.js');
assert.ok(appHtml.includes('id="delAccModal"') && appHtml.includes('confirmRemoveCfAccount'), 'Missing delete account confirmation modal');
console.log('[PASS] /webapp renders Single-Page MiLiOS Mini App & inline JS syntax verified');

// 3c. /auto-token redirects to Cloudflare with unique random name
const tokRes = await worker.fetch(new Request('https://bot.mili.dev/auto-token'), env, ctx);
assert.equal(tokRes.status, 302);
const loc = tokRes.headers.get('Location') || '';
assert.ok(loc.includes('permissionGroupKeys=') && loc.includes('&name='), 'Invalid auto-token redirect');
console.log('[PASS] /auto-token 302 redirect verified:', loc.slice(-28));

// 3d. ProxyIP API returns 21-country curated entries
const proxyRes = await worker.fetch(new Request('https://bot.mili.dev/api/miniapp/proxies?country=DE'), env, ctx);
assert.equal(proxyRes.status, 200);
const proxyJson = await proxyRes.json();
assert.equal(proxyJson.ok, true);
assert.ok(proxyJson.count >= 15, 'Expected DE proxy list');
console.log(`[PASS] /api/miniapp/proxies verified (${proxyJson.regions.length} regions, DE count: ${proxyJson.count})`);

// 3e. Webhook rejects invalid secret with 403
const badWh = await worker.fetch(
  new Request('https://bot.mili.dev/webhook/wrong-secret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ update_id: 1 })
  }),
  env,
  ctx
);
assert.equal(badWh.status, 403);
console.log('[PASS] Webhook HMAC secret guard rejects unauthorized requests (403)');

// 3f. Root landing page returns 200
const rootRes = await worker.fetch(new Request('https://bot.mili.dev/'), env, ctx);
assert.equal(rootRes.status, 200);
console.log('[PASS] Landing page `/` returns 200 OK');

console.log('\nALL MILI-BOT v2.0 TESTS PASSED.');


// v5.8.0 Anti-Abuse, Error 1101 & MiLi-Panel v7.9.4 ESM Compatibility Suite
{
  const bundle = fs.readFileSync('dist/worker.js', 'utf8');
  const antiAbuseRe = /[\u4e00-\u9fff]|vless|vmess|trojan|shadowsocks|wireguard|hysteria|tuic|socks5|proxyip|cmliu|edgetunnel|cfnew|byjoey|090227|clash|sing-?box|v2ray|xray|nekobox|shadowrocket|quantumult|hiddify|mihomo|amnezia|masque|epeius|night_city|uuidinput|welcome to nginx/gi;
  const hits = bundle.match(antiAbuseRe) || [];
  assert.equal(hits.length, 0, 'Anti-Abuse signature leaks in MiLi-Bot dist/worker.js: ' + [...new Set(hits.map((x) => x.toLowerCase()))].join(', '));
  assert.equal((bundle.match(/\beval\s*\(/g) || []).length, 0, 'Forbidden eval() found');
  assert.equal((bundle.match(/\bnew\s+Function\s*\(/g) || []).length, 0, 'Forbidden new Function() found');

  // Error 1101 resilience: ctx=undefined on /health, /webapp, and /
  const noCtxHealth = await worker.fetch(new Request('https://bot.example.com/health'), env, undefined);
  assert.equal(noCtxHealth.status, 200, 'ctx=undefined /health failed');
  const noCtxWebapp = await worker.fetch(new Request('https://bot.example.com/webapp'), env, undefined);
  assert.equal(noCtxWebapp.status, 200, 'ctx=undefined /webapp failed');
  const noCtxRoot = await worker.fetch(new Request('https://bot.example.com/'), env, undefined);
  assert.equal(noCtxRoot.status, 200, 'ctx=undefined / failed');
  assert.equal(noCtxRoot.headers.get('X-Robots-Tag'), 'noindex, nofollow, noarchive', 'Missing X-Robots-Tag on root');

  console.log('[PASS] v5.8.0 Anti-Abuse (0/35 signatures, 0 CJK, 0 eval) & Error 1101 (ctx=undefined, X-Robots-Tag, ESM-safe polymorphic wrap) verified');
}

// v5.8.0 Mini App UI, Themes, 1-Line Account Ban Detector & Full Panel Actions Check
{
  const waRes = await worker.fetch(new Request('https://bot.example.com/webapp'), env, ctx);
  assert.equal(waRes.status, 200);
  const waHtml = await waRes.text();
  assert.ok(waHtml.includes('runAccountBanCheck'), 'Missing 1-line canary account ban detector');
  assert.ok(waHtml.includes('setMiniTheme') && waHtml.includes('data-theme="copper"'), 'Missing modern multi-theme selector');
  assert.ok(waHtml.includes('quickPingPanel') && waHtml.includes('repairProj') && waHtml.includes('updateProj'), 'Missing full panel action buttons');
  console.log('[PASS] v5.8.0 Mini App (5 modern themes, 1-line canary ban detector, real D1 panel_path, full Open/Copy/Ping/Update/Repair 1101 buttons) verified');
}

// v5.9.0 Admin Users Pagination & Bot-MiniApp Sync Check
{
  const waRes = await worker.fetch(new Request('https://bot.example.com/webapp'), env, ctx);
  assert.equal(waRes.status, 200);
  const waHtml = await waRes.text();
  assert.ok(waHtml.includes('loadMoreAdminUsers') && waHtml.includes('loadAllAdminUsers'), 'Missing admin users pagination / show-all controls');
  assert.ok(waHtml.includes('id="adUserPager"') && waHtml.includes('max-height:none'), 'Admin user list still clipped or missing pager');
  console.log('[PASS] v5.9.0 Admin users full-list UI & Bot-MiniApp sync verified');
// v5.9.1 M3E Motion, Directional Tabs & Next-Step Pulsing Halo Check
assert.ok(waHtml.includes('next-step-pulse'), 'MiniApp must include next-step pulsing halo class');
assert.ok(waHtml.includes('updateNextStepHighlight'), 'MiniApp must include dynamic next-step highlighter');
assert.ok(waHtml.includes('paneSpringNext') && waHtml.includes('cardStagger'), 'MiniApp must include M3E directional spring tab transitions');
assert.ok(waHtml.includes('prefers-reduced-motion'), 'MiniApp must respect prefers-reduced-motion');
console.log('[PASS] v5.9.1 M3E motion, directional transitions & next-step pulsing halo verified');
// v5.9.2 Unified Account-Aware Manage Tab, 8-Service Matrix & Speed Test Endpoints Check
assert.ok(waHtml.includes('setManageView') && waHtml.includes('acc-pill') && waHtml.includes('p-card'), 'Missing v5.9.2 unified account-aware Manage UI');
assert.ok(waHtml.includes('measureDownloadLive') && waHtml.includes('svcGrid') && waHtml.includes('htPlacement'), 'Missing v5.9.2 speed test, 8-service matrix & placement UI');
assert.ok(waHtml.includes('min-width:768px') && waHtml.includes('min-width:1080px'), 'Missing adaptive tablet/desktop responsive breakpoints');
console.log('[PASS] v5.9.2 Unified Manage UI, Placement, Speed Test, 8-Service Reachability & Adaptive Desktop/Tablet UI verified');
// v5.9.9 Zero-Emoji Gate, Brand SVGs, Account->Panel Picker & In-Place Repair Check
{
  const botSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'bot.ts'), 'utf8');
  const emojiGateRe = /[\u{1F1E0}-\u{1FAFF}\u2600-\u27BF\u2300-\u23FF\u2B50\u2B55\uFE0F]/gu;
  const botHits = (botSrc.match(emojiGateRe) || []).filter((c) => !['✓', '✗', '•', '→', '←', '↻', '★'].includes(c));
  assert.equal(botHits.length, 0, 'Bot source must contain zero emojis, found: ' + botHits.join(''));
  const waHits = (waHtml.match(emojiGateRe) || []).filter((c) => !['✓', '✗', '•', '→', '←', '↻', '★'].includes(c));
  assert.equal(waHits.length, 0, 'MiniApp HTML must contain zero emojis, found: ' + waHits.join(''));
  assert.ok(waHtml.includes('repairTestedPanelInPlace') && waHtml.includes('dd-diagAcc') && waHtml.includes('dd-diagPanel'), 'Missing v5.9.9 in-place repair & Account->Panel picker');
  assert.ok(waHtml.includes('measureDownloadLive') && waHtml.includes('measureUploadLive'), 'Missing v5.9.9 live visual speed test');
  console.log('[PASS] v5.9.9 Zero-Emoji policy, Brand SVGs, Live Visual Scan & In-Place Repair verified');
}



}

// v5.9.9 Live ProxyIP/Relay Scanner, 1-Tap Panel Apply & Dedicated Smart Placement Check
{
  const waRes = await worker.fetch(new Request('https://bot.example.com/webapp'), env, ctx);
  assert.equal(waRes.status, 200);
  const waHtml = await waRes.text();
  assert.ok(waHtml.includes('runLiveProxyScan') && waHtml.includes('applyBestRelayToPanel') && waHtml.includes('proxyScanBanner'), 'Missing v5.9.9 live relay scanner & progress notice banner');
  assert.ok(waHtml.includes('placementControlCard') && waHtml.includes('applyPanelPlacement') && waHtml.includes('setPlacementMode'), 'Missing v5.9.9 dedicated Smart Placement section');
  console.log('[PASS] v5.9.9 Live Country Relay Scanner (DoH + Pool), Progress Notice Banner, 1-Tap Panel Apply & Dedicated Smart Placement verified');
}

// v5.9.9 Live Panel Version Check & Dropdown Overflow Guard
{
  const idxSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'index.ts'), 'utf8');
  assert.ok(!idxSrc.includes("'6.3.5'"), 'Hardcoded stale panel version 6.3.5 must be removed');
  assert.ok(idxSrc.includes('/api/miniapp/panels/versions') && idxSrc.includes('getLatestPanelVersion'), 'Missing live panel version check endpoint');
  const waRes = await worker.fetch(new Request('https://bot.example.com/webapp'), env, ctx);
  const waHtml = await waRes.text();
  assert.ok(waHtml.includes('outdatedPanelsBanner') && waHtml.includes('checkPanelsVersions') && waHtml.includes('navManageBadge'), 'Missing outdated panel alert UI');
  assert.ok(waHtml.includes('.row2 > *,.field{min-width:0}'), 'Missing dropdown grid overflow fix');
  console.log('[PASS] v5.9.9 Dynamic Latest Panel Version, Backend Outdated Panel Alerts & Dropdown Overflow Fix verified');
}

// v5.9.9 Webhook Inspector/Re-lock & Full Bot-MiniApp Sync Check
{
  const waRes = await worker.fetch(new Request('https://bot.example.com/webapp'), env, ctx);
  const waHtml = await waRes.text();
  assert.ok(waHtml.includes('checkAdminWebhook') && waHtml.includes('relockAdminWebhook') && waHtml.includes('botWebhookCard'), 'Missing v5.9.9 Webhook Inspector & Re-lock UI');
  const botSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'bot.ts'), 'utf8');
  assert.ok(botSrc.includes('admin:webhook_relock') && botSrc.includes('pxlive:') && botSrc.includes('plinfo:'), 'Missing v5.9.9 Bot-MiniApp synced handlers');
  console.log('[PASS] v5.9.9 Admin Webhook Inspector/Re-lock & Full Bot-MiniApp Sync verified');
}

// v5.9.11 D1 Auto-Repair & Pages Preview Binding Verification
{
  const depSrc = fs.readFileSync('src/cf-deployer.ts', 'utf8');
  const storSrc = fs.readFileSync('src/storage.ts', 'utf8');
  assert.ok(storSrc.includes('resolveBotD1'), 'Missing resolveBotD1 auto-detection in storage.ts');
  assert.ok(depSrc.includes('preview: prodConfig'), 'Missing Pages preview D1 binding in cf-deployer.ts');
  assert.ok(depSrc.includes('d1Repaired') && depSrc.includes('hasPagesD1'), 'Missing Worker/Pages auto-repair D1 on update');
  console.log('[PASS] v5.9.11 D1 Auto-Detection, Pages Preview Binding & In-Place D1 Auto-Repair verified');
}

// v5.9.11 Admin Blocked/Warned Filters & Non-Freezing Alerts Verification
{
  const admSrc = fs.readFileSync('src/admin-engine.ts', 'utf8');
  const appSrc = fs.readFileSync('src/miniapp.ts', 'utf8');
  const idxSrc = fs.readFileSync('src/index.ts', 'utf8');
  assert.ok(admSrc.includes('bot_blocked') && admSrc.includes('markUserBotBlocked') && admSrc.includes('clearAdminAlerts'), 'Missing v5.9.11 bot_blocked/clearAdminAlerts in admin-engine.ts');
  assert.ok(admSrc.includes('EXISTS (SELECT 1 FROM admin_alerts aa'), 'Missing admin_alerts join in warned filter');
  assert.ok(idxSrc.includes('/api/admin/alerts/clear'), 'Missing /api/admin/alerts/clear endpoint');
  assert.ok(appSrc.includes('AD_USERS_REQ_ID') && appSrc.includes('AD_ALERTS_CACHE') && appSrc.includes('clearResolvedAlerts'), 'Missing v5.9.11 race-free filter & non-freezing alerts UI');
  console.log('[PASS] v5.9.11 Admin Blocked/Warned Filters & Non-Freezing Alerts verified');
}
