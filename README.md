TradeLab AI — Phase 12.5 Consolidated cTrader Demo Read-only Deployment

Files in this package:
- worker.js — complete Worker replacement, including Client ID validation, OAuth callback redirect handling, encrypted token storage/refresh, strict SCOPE_VIEW enforcement, and cTrader WebSocket account synchronization.
- src/main.jsx — complete frontend replacement integrating the cTrader panel into Broker Connections.
- src/CTraderReadOnlyPanel.jsx — complete cTrader connection, status, refresh and account metrics panel.
- migrations/20261202_phase12_5_ctrader_readonly.sql — idempotent D1 schema migration for cTrader OAuth and broker snapshots/status.

Security controls:
- Only cTrader Demo account 2672150 is accepted for synchronization.
- cTrader must return SCOPE_VIEW exactly. SCOPE_TRADE or any other/missing scope is rejected.
- cTrader WebSocket connection uses the demo endpoint.
- No order placement, modification, cancellation or position-closing requests are implemented.
- Equity is calculated as balance plus aggregate net unrealized P/L from cTrader's read-only P&L response. Margin/free margin are left unset because this integration does not currently retrieve them.

Deployment:
1. Keep the existing Cloudflare D1 database binding named DB.
2. Apply the SQL migration to the existing tradelab-ai-db database. The statements use IF NOT EXISTS and do not drop existing data.
3. Confirm these Worker secrets are configured:
   - CTRADER_CLIENT_ID = the complete Client ID from cTrader Credentials, including the underscore.
   - CTRADER_CLIENT_SECRET = existing secret (do not paste into chat).
   - CTRADER_TOKEN_ENCRYPTION_KEY = existing encryption key (do not paste into chat).
   Do not replace or expose the Client Secret or encryption key.
4. Replace the project worker.js with this package's worker.js and deploy the Worker.
5. Replace src/main.jsx and add src/CTraderReadOnlyPanel.jsx, then deploy the frontend.
6. Open TradeLab AI → Broker Connections → Authorize cTrader Demo. In cTrader, authorize only Demo account 2672150 and Accounts/view-only permission.
7. Return to TradeLab AI and click Synchronize approved Demo account. Confirm account ID 2672150, balance, equity, floating P/L, and last synchronization time.
8. Refresh the browser and confirm the connection and saved account snapshot remain visible.

Important:
- The cTrader OAuth consent must be completed by the user after deployment; it cannot be performed by this package.
- This package has been syntax-checked, but no production Cloudflare deployment, OAuth authorization, cTrader WebSocket session, or live D1 migration has been performed by the assistant.
