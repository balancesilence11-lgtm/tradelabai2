TRADELAB AI — MT5 DEMO EXECUTION INTEGRATION
Release contents: updated Worker, updated React entry point, MT5 EA v1.20, migration reference, and bridge tests.

SCOPE / SAFETY
- DEMO ACCOUNT ONLY. No real-money execution is supported by this bridge.
- Initial instrument: US30 only.
- Order type: MARKET only.
- Maximum volume: 0.10 lots.
- Stop-loss and take-profit are mandatory.
- Worker execution flag defaults OFF unless explicitly configured.
- EA input EnableDemoExecution defaults false.
- The Worker restricts execution history and command submission to MT5_ACCOUNT_OWNER_EMAIL.
- An ACCEPTED acknowledgement means MT5 reported a successful broker retcode; it is not a guarantee of final fill price.
- SUBMISSION_UNKNOWN must be reconciled in MT5 before any retry. Never blindly resubmit.

FILES
1. worker.js — replace the current Cloudflare Worker entry point.
2. src/main.jsx — replace the current React entry point.
3. mt5/TradeLabDataBridge.mq5 — import/compile in MetaEditor as an Expert Advisor.
4. migrations/20261201_mt5_account_and_execution.sql — reference migration. The user has already executed this migration successfully; do not rerun unless needed. It uses IF NOT EXISTS.
5. tests/mt5-execution-command-bridge.test.js — Worker bridge tests.

DEPLOYMENT ORDER
1. Commit worker.js and src/main.jsx to the existing repository paths. Do not replace unrelated project files.
2. Keep Cloudflare secret MT5_BRIDGE_TOKEN unchanged and keep MT5_ACCOUNT_LOGIN unchanged.
3. Confirm MT5_ACCOUNT_OWNER_EMAIL is set to the exact email address of the authorized TradeLab account.
4. Set Worker variable MT5_DEMO_EXECUTION_ENABLED to false (or leave it unset) for the initial deployment.
5. Deploy the Worker and frontend.
6. Import the EA into MetaEditor, compile it, and confirm 0 errors. Add the Worker HTTPS host to MT5 Tools > Options > Expert Advisors > Allow WebRequest for listed URL.
7. Attach the EA to the configured DEMO account and US30 chart. Keep EA input EnableDemoExecution=false during connection verification. Confirm quotes and account snapshots continue updating.
8. Verify the MT5 Execution page loads and shows command history. With Worker flag OFF, a test submit must be rejected with the explicit disabled message; do not interpret that as an execution test.

CONTROLLED DEMO ACTIVATION (ONLY AFTER THE ABOVE CHECKS)
9. Confirm the terminal is logged into the exact demo account matching MT5_ACCOUNT_LOGIN and the account owner email is correct.
10. Set Worker variable MT5_DEMO_EXECUTION_ENABLED=true and deploy/restart the Worker.
11. In EA inputs, set EnableDemoExecution=true, confirm the terminal account is DEMO, and allow Algo Trading. Never do this on a real account.
12. Start with the minimum broker-permitted volume (the app defaults to 0.01 lots), with valid US30 stop-loss and take-profit prices. Submit only one controlled demo order.
13. Confirm the sequence in the UI: QUEUED -> CLAIMED -> ACCEPTED or REJECTED. Confirm the resulting order/position in MT5 Trade tab and account snapshot. If status is SUBMISSION_UNKNOWN, stop and manually reconcile the broker terminal before taking any further action.
14. To stop new orders immediately, set Worker variable MT5_DEMO_EXECUTION_ENABLED=false and redeploy; also set EA EnableDemoExecution=false and remove/disable Algo Trading. Already submitted broker orders are not automatically cancelled.

IMPORTANT
- The Worker and frontend changes are prepared from the latest supplied files; they have not been deployed by this package creation.
- React JSX transpile parsing and Worker JavaScript syntax checks are run separately before release. MetaEditor compilation and live demo order verification must be performed in the user's MT5 environment.
- This is a controlled demo bridge, not a complete general-purpose execution engine. It does not support pending orders, multiple MT5 accounts, partial-fill lifecycle management, order modification/cancellation, or automatic reconciliation of unknown submissions.
