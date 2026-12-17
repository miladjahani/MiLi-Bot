<p align="center">
  <img src="assets/logo.jpg" width="110" alt="MiLi Logo" style="border-radius:20px" />
</p>

<h1 align="center">MiLi-Bot — Serverless Telegram Bot &amp; Mini App</h1>

<p align="center">
  <strong>Always-online Cloudflare Workers Telegram Bot + Android 17/18 Material 3 Expressive Mini App for 1-click deployment of MiLi-Panel on Workers &amp; Pages with Atomic D1 &amp; Anti-1101/Anti-Abuse protection.</strong>
</p>

<p align="center">
  <a href="README.fa.md">نسخه فارسی (Persian Guide)</a>
</p>

## Highlights
- **Activates with `BOT_TOKEN` only**: Deploy `dist/worker.js` to Cloudflare Workers, set `BOT_TOKEN`, and visit `/setup` once. Webhook, secret token, bot commands, and Mini App Menu Button register automatically.
- **24/7 Serverless on Cloudflare Edge**: Zero VPS required, instant webhook replies (`ctx.waitUntil`), automatic D1 -> KV -> memory fallback (zero Error 1101).
- **Workers & Pages Multi-User Deployer**: Deploys minified **MiLi-Panel** (`~110 KB`) with unique per-deploy build hashes, randomized neutral names, randomized `PANEL_PATH`/`SUB_PATH`/`SESSION_SECRET`, and Smart Placement.
- **Atomic D1 Provisioning & Chunked ProxyIP Seeding**: Automatically creates D1, initializes schema atomically, and seeds 344 curated Proxy IPs across 21 regions in safe 45-row batches.
- **Android 17/18 Telegram Mini App (`/webapp`)**: 6 Material 3 Expressive themes, RTL Persian UI (`Vazirmatn` + `JetBrains Mono`), Haptic feedback, Error-1101 Doctor, 21-country ProxyIP Explorer, and UUID/Trojan/Fragment tools.

## Quick Start
1. Create a Cloudflare Worker and upload `dist/worker.js` (or run `npm install && npm run build && npx wrangler deploy`).
2. In **Settings → Variables and Secrets**, add `BOT_TOKEN` (from `@BotFather`). Optionally bind a D1 database named `DB` and set `ADMIN_ID`.
3. Open `https://<your-bot>.workers.dev/setup` in your browser once.
4. Open your Telegram bot and send `/start`!
