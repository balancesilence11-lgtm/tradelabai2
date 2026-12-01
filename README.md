# TradeLab AI — MT5 Demo Account Synchronization

This package contains only the files changed/added for the read-only MT5 account-sync phase.

## Files
- `worker.js` — complete replacement for the latest uploaded Worker (`worker(20261201-083318).js`).
- `src/main.jsx` — complete replacement for the latest uploaded frontend (`main(20261201-083540).jsx`).
- `mt5/TradeLabDataBridge.mq5` — updated read-only MT5 EA, version 1.10.
- `migrations/20261201_mt5_account_sync.sql` — D1 schema for account snapshots and open positions.

## Deployment order
1. Apply `migrations/20261201_mt5_account_sync.sql` to the existing `tradelab-ai-db` D1 database (the same database bound to Worker as `DB`).
2. Replace the project `worker.js` with this package's `worker.js` and deploy the Worker.
3. In Cloudflare Worker Variables, add `MT5_ACCOUNT_OWNER_EMAIL` as a text variable containing the exact email used to sign in to TradeLab AI. This restricts account-data retrieval to that signed-in user. Keep the existing `MT5_ACCOUNT_LOGIN` and `MT5_BRIDGE_TOKEN` settings.
4. Replace `src/main.jsx` with this package's `src/main.jsx` and deploy the frontend.
5. Open the updated `mt5/TradeLabDataBridge.mq5` in MetaEditor. The two endpoint inputs already point to the current TradeLab Worker. Paste the existing `MT5_BRIDGE_TOKEN` into `InpBridgeToken`; do not change either URL unless the Worker domain changes.
6. Compile and attach the EA to the US30 chart. Allow the Worker HTTPS host in MT5 WebRequest settings. Keep the terminal logged in to the configured demo account.

## What changes
- The EA sends a separate account snapshot every 5 seconds and continues existing quote/candle uploads.
- Worker validates bridge token, configured `MT5_ACCOUNT_LOGIN`, demo environment, timestamps, account values and positions.
- The database stores the latest account snapshot and replaces the open-position snapshot on each successful upload.
- The authenticated account-read route checks both paid-user authentication and `MT5_ACCOUNT_OWNER_EMAIL`; the existing Account Overview polls it every 5 seconds.
- Account page shows balance, equity, floating P/L, used/free margin, leverage, last sync, and open positions.

## Safety
This EA is read-only. It contains no `OrderSend`, `CTrade`, execution polling, or order acknowledgement logic. It does not open, modify or close positions. MT5 account sync refuses non-demo account modes. Existing Worker demo-execution routes are unchanged and remain governed by their existing independent feature gate; this release does not enable them.
