# TradeLab AI — MT5 Demo Execution Bridge (Phase 2)

## Included changes

- `worker.js`: authenticated demo command queue, terminal polling, account-bound acknowledgement, stale-command expiry, and user command history endpoint.
- `mt5/TradeLabDataBridge.mq5`: preserves existing quote/candle upload and adds an opt-in demo-only market-order command poller.
- `migrations/20261201_mt5_execution_commands.sql`: D1 command queue schema.
- `tests/mt5-execution-command-bridge.test.js`: Worker authentication, account binding, claim, and acknowledgement tests.

## Safety defaults

- `MT5_DEMO_EXECUTION_ENABLED` must be explicitly set to `true` before the authenticated user API will queue a command.
- EA input `EnableDemoExecution` defaults to `false` and must be manually enabled on a DEMO account.
- The Worker is bound to one configured `MT5_ACCOUNT_LOGIN`.
- The terminal checks that its actual account login matches the Worker binding on every poll.
- Only `US30` MARKET orders are accepted in this initial bridge; maximum volume is 0.10 lots.
- Both stop-loss and take-profit are mandatory.
- Commands expire if they remain unclaimed for more than two minutes.
- If `OrderSend` has an ambiguous outcome, the terminal reports `SUBMISSION_UNKNOWN`; do not retry until the broker account has been reconciled.
- Live-account execution is not implemented or enabled by this change.

## Deployment order

1. Apply the D1 schema before deploying the Worker:

   `npx wrangler d1 execute tradelab-ai-db --remote --file=migrations/20261201_mt5_execution_commands.sql`

2. Confirm the existing `MT5_BRIDGE_TOKEN` Worker secret is configured. Use the same secret in the MT5 EA input `BridgeToken`.
3. Configure `MT5_ACCOUNT_LOGIN` as a Worker secret containing the numeric DEMO account login. Do not use a live account login.
4. Deploy the updated `worker.js`.
5. In MT5, compile `mt5/TradeLabDataBridge.mq5` in MetaEditor. Add the Worker HTTPS origin to **Tools → Options → Expert Advisors → Allow WebRequest for listed URL**.
6. Set the EA URLs to the deployed Worker endpoints. Keep `EnableDemoExecution=false` for the first connection check.
7. Verify market-data upload and authenticated polling on the configured DEMO account. Only after the EA compiles and account binding is confirmed should `MT5_DEMO_EXECUTION_ENABLED=true` be enabled in Worker configuration and `EnableDemoExecution=true` be enabled in the EA.

## API contract

- User-authenticated queue: `POST /api/mt5/execution/commands`
- User-authenticated history: `GET /api/mt5/execution/commands?limit=20`
- Terminal poll: `GET /api/mt5/execution/poll?accountLogin=<demo-login>` with `Authorization: Bearer <MT5_BRIDGE_TOKEN>`
- Terminal acknowledgement: `POST /api/mt5/execution/ack` with the same bearer token and account login.

The user queue endpoint requires the normal authenticated paid-user session. Example POST body:

```json
{
  "environment": "demo",
  "symbol": "US30",
  "side": "BUY",
  "orderType": "MARKET",
  "quantity": 0.01,
  "stopLoss": 41900,
  "takeProfit": 42200,
  "clientOrderId": "tl_order_20261201_001"
}
```

The order is not considered broker-accepted until the terminal returns an acknowledgement containing the MT5 broker order ID. This phase does not yet connect the React Trading Terminal order form to this endpoint or reconcile later position/close events; those are subsequent integration tasks.

## Verification performed here

- `node --check worker.js`: passed.
- `npm test`: 150 passed, 0 failed.
- MT5 `.mq5` compilation and live terminal integration cannot be verified in this environment; compile and demo-account testing are required before enabling the two opt-in switches.
