TradeLab AI — Phase 12.6 cTrader Trading OAuth + Order Execution
Baseline: tradelabai2-main(20261203-082323).zip supplied by user.
Changed replacement files only:
- worker.js
- src/CTraderReadOnlyPanel.jsx

Changes:
- OAuth authorization now requests cTrader scope=trading.
- cTrader account-list validation requires SCOPE_TRADE (rejects view-only tokens).
- Added always-visible Authorize/Reauthorize cTrader (Trading) action.
- Existing encrypted server-side access/refresh token storage retained.
- Existing token refresh retained and added a forced-refresh retry for order submission when broker response clearly indicates invalid/expired token.
- Added authenticated POST /api/brokers/ctrader/order for manual market BUY/SELL submissions.
- Order endpoint validates user session, OAuth SCOPE_TRADE, account membership in token's granted accounts, and live/demo account environment.
- Manual order ticket includes explicit browser confirmation, including a separate live-money warning.
- Per-request volume hard cap: 1.00 lot. No unattended auto-trading or strategy-triggered order placement is enabled in this release.
- Existing Demo 2672150 sync remains scoped to the known approved demo account; order execution supports token-authorized demo or live accounts by account ID and environment.

Deployment:
Replace worker.js and src/CTraderReadOnlyPanel.jsx at the matching project paths. No D1 migration required.
After deploy, click Authorize/Reauthorize cTrader (Trading) and grant Trading permission. Then test sync on Demo 2672150 first.
For an order, use the correct cTrader account ID, environment, symbol ID, side and lot size. Symbol IDs vary by broker/environment; retrieve the exact symbol ID from cTrader Open API symbols list before submitting.
A timeout after submitting an order can leave broker acceptance uncertain. Check cTrader order history before retrying to prevent duplicate orders.

Validation performed:
- worker.js Node syntax check passed.
- Existing cTrader Open API tests: 3/3 passed.
- Entire project Node test suite: 150/150 passed.
- Vite production build not run: Vite dependencies are not installed in this environment.
- No live/demo broker order was submitted during validation.
