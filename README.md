TradeLab AI — Phase 12.11
cTrader execution path recovery, scope normalization, and duplicate-submission protection

BASELINE / REGRESSION CORRECTION
- Uses the user's confirmed Phase 12.6 execution-capable Worker as the source for the cTrader order endpoint.
- The Phase 12.10 replacement Worker was based on the earlier Dec 3 08:23 baseline and did not retain the Phase 12.6 POST /api/brokers/ctrader/order handler. This package restores that handler and merges the Phase 12.10 Trading-scope correction.

CHANGED FILES
- worker.js
- src/CTraderReadOnlyPanel.jsx
- src/ctrader-permissions.js
- src/broker-execution-core.js
- tests/ctrader-permissions.test.js
- tests/ctrader-trading-scope-fix.test.js
- wrangler.jsonc

SCOPE ERROR FIX
- cTrader ProtoOAClientPermissionScope is an enum: SCOPE_VIEW = 0 and SCOPE_TRADE = 1.
- Worker now accepts either the symbolic strings or numeric JSON enum values. Numeric 1 is treated as SCOPE_TRADE; numeric 0 remains view-only and is rejected.
- OAuth continues to request scope=trading.
- If the API actually returns view-only scope, the user must revoke the old view-only app authorization in cTrader ID and reauthorize while granting Trading access. Code cannot upgrade an existing view-only token.

EXECUTION PATH
- Restores authenticated POST /api/brokers/ctrader/order for user-submitted Demo and Live market orders.
- Live execution policy is set to true in wrangler.jsonc via CTRADER_LIVE_EXECUTION_ENABLED.
- Live orders require a token with SCOPE_TRADE, a token-granted account whose broker-reported isLive flag matches the requested environment, and a separate live confirmation.
- Mandatory stop-loss; optional take-profit; maximum 1.00 lot per request.
- Client order ID is written to D1 before broker submission. Duplicate IDs are not submitted again. SUBMISSION_UNKNOWN is persisted and must be reconciled against cTrader order history.
- Added GET /api/brokers/ctrader/order?clientOrderId=... to retrieve the persisted order result.
- Order label carries the client order ID to help locate it in cTrader history.
- D1 table ctrader_execution_orders is created on first order request; no separate D1 migration is required.

IMPORTANT LIVE-RISK LIMITATION
- Live order transport is enabled by the server flag and explicit account/user confirmation. This phase does NOT yet connect the Phase 12.7 risk guard to verified cTrader equity, daily deals, and open-position risk in the Worker route. Mandatory stop-loss and the 1.00-lot cap are not a substitute for the Phase 12.7 limits. Do not submit real-money orders until the server-side risk guard integration and account-specific Demo tests are completed.
- No real Demo or Live order was sent during validation.

DEPLOYMENT
1. Replace the listed files at their matching paths. Do not replace the entire project.
2. Deploy the Worker and frontend as usual.
3. Confirm CTRADER_LIVE_EXECUTION_ENABLED=true is present in the deployed Worker configuration.
4. In TradeLab AI, click Authorize / Reauthorize with Trading Access. If the scope still reports SCOPE_VIEW, revoke the existing view-only authorization in cTrader ID and authorize again with Trading enabled.
5. Synchronize and test the approved Demo account 2672150 first. For any other account, use the exact cTrader account ID and correct Demo/Live environment; symbol IDs are broker-specific.
6. For uncertain order outcomes, use Check Saved Order Status or inspect cTrader order history. Do not generate a new client order ID and retry until reconciled.

VALIDATION
- Worker JavaScript syntax check: passed.
- Full Node test suite: 171/171 passed.
- Wrangler JSONC parse: passed.
- Vite production build was not run because node_modules are not present in the supplied baseline.
- No live/demo broker execution was attempted.
