TRADELAB AI — PHASE 10: D1 WRITE OPTIMIZATION
Release: MT5 bridge write-optimized Worker + MT5 EA v1.21

PURPOSE
Reduce Cloudflare D1 row writes caused by frequent MT5 quote updates, repeated candle-history uploads, and delete/reinsert account-position synchronization.

FILES IN THIS UPDATE
1. worker.js — complete replacement Worker, based on the latest consolidated MT5 execution Worker package. Existing routes and the MT5 execution owner restriction are preserved.
2. mt5/TradeLabDataBridge.mq5 — complete replacement EA v1.21.

KEY CHANGES
- MT5 quotes default to one upload every 10 seconds instead of every second.
- MT5 account snapshots default to one upload every 30 seconds instead of every 5 seconds.
- EA timer runs every 5 seconds, which also reduces unnecessary execution-poll requests.
- Historical candles are uploaded once per timeframe. When a new bar opens, only that new candle is uploaded; the full 250-bar history is no longer resent at every bar transition.
- The currently forming candle is refreshed at most once per minute.
- Worker rejects duplicate quote writes within an 8-second source-time window while still returning a successful response to the EA.
- Candle UPSERTs update existing rows only when OHLC/volume/spread values actually change.
- Account synchronization upserts open positions by ticket and updates only changed position rows. It no longer deletes and reinserts every open position on every heartbeat. Positions that have closed are removed separately.
- No new D1 migration is required. Existing MT5 account and execution tables are retained.

DEPLOYMENT
1. Do not re-run the account/execution SQL migration. It has already been successfully applied.
2. Replace the existing Cloudflare Worker entry file with worker.js and deploy it.
3. Import mt5/TradeLabDataBridge.mq5 into MetaEditor and compile. Confirm 0 errors before attaching it.
4. Keep the existing MT5_BRIDGE_TOKEN, MT5_ACCOUNT_LOGIN, and MT5_ACCOUNT_OWNER_EMAIL settings unchanged.
5. Keep MT5_DEMO_EXECUTION_ENABLED=false and EA EnableDemoExecution=false during data-ingestion verification.
6. Once the D1 daily quota resets, attach the EA to the configured DEMO account and US30 chart.
7. Confirm quote timestamps, candle updates, account snapshots, and open positions update successfully.

EA INPUT DEFAULTS
- InpQuoteIntervalSeconds = 10
- InpAccountSyncIntervalSeconds = 30
- Timer = 5 seconds
- InpHistoryBars remains 250 (initial upload only per timeframe)

IMPORTANT
- The current Cloudflare D1 Free daily row-write quota has already been exhausted. Deploying the optimization does not restore today's quota; ingestion may continue failing until the next UTC daily reset or until the plan quota is increased.
- For Kenya (EAT, UTC+3), midnight UTC is 03:00 EAT.
- Pause the EA until the reset/deployment is complete to avoid repeated failed requests.
- This update does not enable real-money trading. Keep execution disabled until controlled demo testing is completed.
- Worker JavaScript syntax and SQL behavior were checked in the build environment. MetaEditor compilation and live MT5 end-to-end verification must be completed in the user's environment.
