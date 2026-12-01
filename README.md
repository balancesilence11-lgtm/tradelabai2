TradeLab AI — Consolidated MT5 Account Sync + Demo Execution Bridge

CONTENTS
- worker.js: latest account-sync Worker, retaining the existing authenticated demo execution queue/poll/ack API.
- mt5/TradeLabDataBridge.mq5: consolidated EA v1.20 with quote/candle upload, demo account snapshots, and opt-in demo execution polling.
- migrations/20261201_mt5_account_and_execution.sql: combined account-sync and execution-command D1 schema.
- tests/mt5-execution-command-bridge.test.js: execution bridge tests from Phase 2.

IMPORTANT DEPLOYMENT NOTES
1. Your account-sync schema is already applied. Apply the combined migration now; its CREATE TABLE IF NOT EXISTS statements safely retain the existing account tables and add the execution command table/indexes.
2. Deploy worker.js only if the currently deployed Worker is not the same account-sync-enabled Worker from the successful prior deployment. This file also retains the Phase 2 execution endpoints.
3. Configure MT5_ACCOUNT_OWNER_EMAIL to the exact TradeLab sign-in email. Keep MT5_ACCOUNT_LOGIN and MT5_BRIDGE_TOKEN unchanged.
4. Compile the consolidated EA in MetaEditor. Add https://tradelabai2.balancesilence11.workers.dev to MT5 WebRequest allowed URLs. Set InpBridgeToken to the existing MT5_BRIDGE_TOKEN.
5. Attach to the configured DEMO account. Confirm quotes, candles and account snapshots still update.

EXECUTION SAFETY
- EnableDemoExecution defaults to false. Do not change it during initial validation.
- Worker-side MT5_DEMO_EXECUTION_ENABLED must also remain unset/false.
- The initial command bridge accepts US30 MARKET commands only, max 0.10 lots, mandatory stop-loss and take-profit, and demo account binding.
- The EA only polls/executes if EnableDemoExecution=true AND the terminal reports DEMO. The Worker also independently gates command creation.
- No live-account execution is implemented. Do not enable execution until the UI workflow, terminal acknowledgement, and demo order lifecycle are verified end-to-end.

LIMITATIONS / VERIFICATION
- The current main.jsx was inspected and does not yet contain an MT5 execution command form or execution-history UI. The Worker API and EA bridge are present; do not assume the TradeLab Trading Terminal currently submits MT5 commands. A separate frontend integration step is still required before end-to-end execution can be tested.
- Worker syntax and EA compilation must be verified in their target environments. This package has not been deployed or compiled here.
