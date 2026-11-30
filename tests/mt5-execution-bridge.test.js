import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MT5_BRIDGE_CONFIG, createMT5ExecutionStatus, rejectMT5Submission,
  validateMT5Heartbeat, validateMT5ExecutionRequest, validateMT5Quote
} from '../src/mt5-execution-bridge.js';

const now = 1_800_000_000_000;
const heartbeat = { accountLogin: '12345678', server: 'Broker-Demo', brokerSymbol: 'US30.cash', terminalBuild: 5000, connected: true, timestampMs: now };
const order = { environment: 'demo', symbol: 'US30', side: 'BUY', orderType: 'MARKET', quantity: 0.1, clientOrderId: 'mt5_order_20261130_01' };

test('MT5 protocol remains closed for demo and live order submission', () => {
  assert.equal(MT5_BRIDGE_CONFIG.orderSubmissionEnabled, false);
  const status = createMT5ExecutionStatus();
  assert.equal(status.executionGate, 'CLOSED');
  assert.equal(status.orderSubmissionEnabled, false);
  assert.equal(status.symbol, 'US30');
  assert.equal(rejectMT5Submission().submitted, false);
});

test('valid MT5 terminal heartbeat is normalized as read-only', () => {
  const result = validateMT5Heartbeat(heartbeat, now);
  assert.equal(result.symbol, 'US30');
  assert.equal(result.state, 'CONNECTED_READ_ONLY');
  assert.equal(createMT5ExecutionStatus(result).terminal, 'CONNECTED');
});

test('rejects stale, future and malformed terminal heartbeats', () => {
  assert.throws(() => validateMT5Heartbeat({ ...heartbeat, timestampMs: now - 31_000 }, now), /heartbeat is stale/);
  assert.throws(() => validateMT5Heartbeat({ ...heartbeat, timestampMs: now + 31_000 }, now), /heartbeat is stale/);
  assert.throws(() => validateMT5Heartbeat({ ...heartbeat, accountLogin: 'abc' }, now), /numeric MT5 account/);
});

test('US30 order intent validates but remains unsubmitted', () => {
  const result = validateMT5ExecutionRequest(order);
  assert.equal(result.symbol, 'US30');
  assert.equal(result.executionState, 'VALIDATED_NOT_SUBMITTED');
  assert.equal(result.submissionAllowed, false);
});

test('rejects non-US30 instruments and invalid order intents', () => {
  assert.throws(() => validateMT5ExecutionRequest({ ...order, symbol: 'EURUSD' }), /restricted to US30/);
  assert.throws(() => validateMT5ExecutionRequest({ ...order, quantity: -1 }), /Quantity must be greater than zero/);
});

test('validates MT5 bid/ask quote and spread', () => {
  const quote = validateMT5Quote({ bid: 42000, ask: 42002, timestampMs: now });
  assert.equal(quote.spread, 2);
  assert.throws(() => validateMT5Quote({ bid: 42002, ask: 42000, timestampMs: now }), /ask >= bid/);
});
