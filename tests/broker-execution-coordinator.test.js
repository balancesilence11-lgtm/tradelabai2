import test from 'node:test';
import assert from 'node:assert/strict';
import { BrokerExecutionCoordinator, MemoryExecutionIdempotencyStore } from '../src/broker-execution-coordinator.js';

const baseOrder = {
  broker: 'mt5', environment: 'demo', symbol: 'US30', side: 'BUY',
  orderType: 'MARKET', quantity: 0.1, stopLoss: 90, estimatedRiskUsd: 100, estimatedNotionalUsd: 100, clientOrderId: 'tl_order_20261201_001'
};
const account = { authorized: true, environment: 'demo', accountId: '12345678', equity: 10000, balance: 10000, riskSnapshot: { dailyLossUsd: 0, openRiskUsd: 0, peakEquity: 10000, currentEquity: 10000 } };

function makeCoordinator({ submitOrder = async () => ({ accepted: true, brokerOrderId: 'MT5-1001' }), policy = { demoEnabled: true } } = {}) {
  return new BrokerExecutionCoordinator({
    adapters: { mt5: { broker: 'mt5', verifyAccount: async () => account, submitOrder } },
    idempotencyStore: new MemoryExecutionIdempotencyStore(), policy
  });
}

test('refuses execution by default and requires an idempotency store', async () => {
  assert.throws(() => new BrokerExecutionCoordinator(), /durable idempotency store/);
  const coordinator = makeCoordinator({ policy: {} });
  await assert.rejects(coordinator.submit(baseOrder), error => error.code === 'DEMO_EXECUTION_DISABLED');
});

test('submits only after account authorization and records broker acknowledgement', async () => {
  const coordinator = makeCoordinator();
  const result = await coordinator.submit(baseOrder, { userId: 'user-1', accountId: account.accountId });
  assert.equal(result.ok, true);
  assert.equal(result.executionState, 'BROKER_ACCEPTED');
  assert.equal(result.brokerOrderId, 'MT5-1001');
  assert.equal(result.submitted, true);
});

test('returns stored result for duplicate client order IDs without resubmitting', async () => {
  let calls = 0;
  const coordinator = makeCoordinator({ submitOrder: async () => { calls++; return { accepted: true, brokerOrderId: 'MT5-1002' }; } });
  await coordinator.submit(baseOrder);
  const duplicate = await coordinator.submit(baseOrder);
  assert.equal(calls, 1);
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.brokerOrderId, 'MT5-1002');
});

test('blocks account/environment mismatch', async () => {
  const coordinator = new BrokerExecutionCoordinator({
    adapters: { mt5: { broker: 'mt5', verifyAccount: async () => ({ ...account, environment: 'live' }), submitOrder: async () => ({ accepted: true, brokerOrderId: 'x' }) } },
    idempotencyStore: new MemoryExecutionIdempotencyStore(), policy: { demoEnabled: true }
  });
  await assert.rejects(coordinator.submit(baseOrder), error => error.code === 'BROKER_ACCOUNT_NOT_AUTHORIZED');
});

test('requires explicit approval for live orders even when live policy is enabled', async () => {
  const coordinator = makeCoordinator({ policy: { liveEnabled: true } });
  await assert.rejects(coordinator.submit({ ...baseOrder, environment: 'live' }), error => error.code === 'LIVE_APPROVAL_REQUIRED');
});

test('marks transport failure as unknown and prevents unsafe duplicate retry', async () => {
  let calls = 0;
  const coordinator = makeCoordinator({ submitOrder: async () => { calls++; throw new Error('socket lost'); } });
  const first = await coordinator.submit(baseOrder);
  const second = await coordinator.submit(baseOrder);
  assert.equal(first.executionState, 'SUBMISSION_UNKNOWN');
  assert.equal(second.duplicate, true);
  assert.equal(calls, 1);
});
