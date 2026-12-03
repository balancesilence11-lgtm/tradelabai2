TradeLab AI — Phase 12.10
cTrader Trading Scope Recovery + Sync Gate Correction

CHANGED FILES
- worker.js
- src/CTraderReadOnlyPanel.jsx
- tests/ctrader-trading-scope-fix.test.js

FIXES
1. OAuth authorization now requests scope=trading (cTrader's documented full account/trading permission), not scope=accounts (view-only).
2. cTrader account-list sync now expects SCOPE_TRADE and no longer rejects trading scope with the old SCOPE_VIEW-only error.
3. Sync response reports executionEnabled=true only when the broker confirms SCOPE_TRADE. This is a permission-status indicator, not a blanket enablement of live order routes.
4. cTrader panel always displays an Authorize/Reauthorize with Trading Access button, including when an existing view-only OAuth session appears connected. It redirects through the existing authenticated OAuth flow.
5. Account sync remains restricted to explicitly identified Demo account 2672150; Live accounts are excluded from this sync allowlist.
6. Access and refresh tokens continue to be encrypted server-side in D1.

DEPLOY
- Replace worker.js at project root.
- Replace src/CTraderReadOnlyPanel.jsx.
- Run tests/ctrader-trading-scope-fix.test.js with Node's test runner (node --test tests/ctrader-trading-scope-fix.test.js).
- Deploy the Worker and frontend as usual.
- In TradeLab AI, click “Authorize / Reauthorize with Trading Access”, approve the application on cTrader's authorization screen, return to the app, then synchronize.

IMPORTANT
An existing OAuth token cannot be upgraded in-place from SCOPE_VIEW to SCOPE_TRADE. Reauthorization with scope=trading creates a new token grant; the callback stores the newly issued encrypted access/refresh tokens. If cTrader still reports SCOPE_VIEW, inspect that the correct cTrader app/account was approved and repeat authorization.

This change repairs OAuth scope selection and the sync permission gate. It does not claim that the Worker has completed end-to-end order submission, server-side durable idempotency, protective SL/TP attachment, or verified Live trading. Keep Live execution behind explicit policy/approval and broker/account checks until those Worker order routes are implemented and tested.

Official cTrader docs: https://help.ctrader.com/open-api/account-authentication/
The docs define scope=accounts as view-only and scope=trading as full trading access.
