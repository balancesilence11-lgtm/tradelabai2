TradeLab AI Phase 12.7 — Unified Broker Pre-Trade Risk Gate

Changed files only:
- src/broker-risk-guard.js (new server-side risk policy)
- src/broker-execution-coordinator.js (risk gate runs after broker account authorization and before order submission)
- src/broker-execution-core.js (validates and carries estimated order notional)
- tests/broker-risk-guard.test.js (new guard tests)
- tests/broker-execution-coordinator.test.js (updated coordinator fixtures for risk inputs)

Controls:
- Requires verified account equity, mandatory stop-loss, estimated loss at stop, estimated notional, daily loss, open-risk and peak/current equity snapshots.
- Default limits: 1.5% risk per trade, 3% daily loss, 10% max drawdown, 3% aggregate open risk, USD 1,000 order notional cap.
- Missing risk inputs block order submission (fail-closed).
- Live execution remains disabled by existing core policy. This phase does not enable broker execution.

Deployment/integration note:
The coordinator's context.riskSnapshot or adapter-provided account.riskSnapshot must be populated from trusted server-side/broker data, not accepted directly from browser request values. This package adds the shared pre-submit enforcement component and coordinator hook; the current Worker cTrader sync route remains account-sync only and does not call this coordinator. Do not claim broker orders are risk-gated in a live production route until a real execution route uses this coordinator and risk snapshot sourcing is verified.

Checks run:
- Node syntax check passed for broker-risk-guard.js and broker-execution-coordinator.js.
- Focused risk/coordinator tests: 11/11 passed.
- Entire Node test suite: 155/155 passed.
- Vite production build was not run: dependency executable missing (vite not installed in working environment).
