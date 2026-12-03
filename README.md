TradeLab AI — Phase 12.9 cTrader Open API Order Transport

Changed files only:
- src/ctrader-openapi.js
- src/ctrader-order-transport.js
- tests/ctrader-order-transport.test.js

This phase adds an isolated cTrader WebSocket order transport: application auth, account list/environment verification, strict SCOPE_TRADE check, account auth, MARKET order send and response correlation. It uses cTrader Demo/Live endpoints based on the explicit environment and returns SUBMISSION_UNKNOWN on errors/timeouts so callers must reconcile before retrying.

IMPORTANT DEPLOYMENT SAFETY:
- This module is not yet wired into the Worker HTTP order route or the Phase 12.8 coordinator/risk gate. Do not call it directly from UI code or claim end-to-end execution is enabled.
- Live transport support is code-level only; actual live order execution must be connected through server-side approval, account ownership checks, durable D1 idempotency, verified risk snapshot, and broker reconciliation.
- cTrader requires SCOPE_TRADE; a SCOPE_VIEW token cannot submit orders. Existing read-only sync route still expects SCOPE_VIEW and must be separated from trading authorization to avoid breaking account sync.
- Keep credentials/tokens server-side. Never expose them to React or logs.
- Order uses MARKET and broker volume units from lots conversion. Verify symbolId mapping and stop-loss/take-profit attachment with a Demo account before any Live usage. This transport does not attach protective SL/TP in its current request; pre-trade risk controls must block orders lacking valid protective stops until protection is integrated.

Tests: run `node --test tests/ctrader-order-transport.test.js` in the project root.
