import test from 'node:test';
import assert from 'node:assert/strict';
import { BrokerExecutionError, getBrokerExecutionStatus, normalizeBrokerSymbol, validateBrokerOrder } from '../src/broker-execution-core.js';

const valid = { broker: 'mt5', environment: 'demo', symbol: 'US30', side: 'BUY', orderType: 'MARKET', quantity: 0.1, clientOrderId: 'order_20261130_001' };

test('execution status keeps live and demo order submission closed', () => {
  const status = getBrokerExecutionStatus();
  assert.equal(status.executionGate, 'CLOSED');
  assert.equal(status.liveExecutionEnabled, false);
  assert.equal(status.orderSubmissionEnabled, false);
  assert.equal(status.productionReady, false);
  assert.equal(status.brokers.mt5.preferredSymbol, 'US30');
  assert.equal(status.brokers.ctrader.openApiTransport, 'NOT_INTEGRATED');
});

test('MT5 US30 remains canonical', () => assert.equal(normalizeBrokerSymbol('mt5', 'US30.cash', 'US30'), 'US30'));

test('validates order intent without submitting it', () => {
  const result = validateBrokerOrder(valid, { validationOnly: true });
  assert.equal(result.symbol, 'US30');
  assert.equal(result.executionState, 'VALIDATED_NOT_SUBMITTED');
  assert.equal(result.submissionAllowed, false);
  assert.throws(() => validateBrokerOrder(valid), error => error instanceof BrokerExecutionError && error.code === 'DEMO_EXECUTION_DISABLED');
  assert.throws(() => validateBrokerOrder({ ...valid, environment: 'live' }), error => error instanceof BrokerExecutionError && error.code === 'LIVE_EXECUTION_DISABLED');
});

test('rejects invalid side, quantity, broker, type and idempotency key', () => {
  assert.throws(() => validateBrokerOrder({ ...valid, side: 'SHORT' }, { validationOnly: true }), /Side must be BUY or SELL/);
  assert.throws(() => validateBrokerOrder({ ...valid, quantity: 0 }, { validationOnly: true }), /Quantity must be greater than zero/);
  assert.throws(() => validateBrokerOrder({ ...valid, broker: 'unknown' }, { validationOnly: true }), /Only MT5 and cTrader/);
  assert.throws(() => validateBrokerOrder({ ...valid, orderType: 'TRAILING_STOP' }, { validationOnly: true }), /Order type must be MARKET/);
  assert.throws(() => validateBrokerOrder({ ...valid, clientOrderId: '' }, { validationOnly: true }), /unique clientOrderId/);
});

test('rejects protective levels on the wrong side of entry', () => {
  assert.throws(() => validateBrokerOrder({ ...valid, price: 100, stopLoss: 101, clientOrderId: 'order_20261130_002' }, { validationOnly: true }), /Stop-loss must be below entry/);
  assert.throws(() => validateBrokerOrder({ ...valid, price: 100, takeProfit: 99, clientOrderId: 'order_20261130_003' }, { validationOnly: true }), /Take-profit must be above entry/);
});

test('enforces configured account-equity risk cap', () => {
  assert.throws(() => validateBrokerOrder({ ...valid, accountEquity: 1000, estimatedRiskUsd: 20, clientOrderId: 'order_20261130_004' }, { validationOnly: true }), error => error instanceof BrokerExecutionError && error.code === 'RISK_LIMIT_EXCEEDED');
});
