import test from 'node:test';
import assert from 'node:assert/strict';
import { BrokerExecutionCoordinator, MemoryExecutionIdempotencyStore } from '../src/broker-execution-coordinator.js';

const order = {
  broker: 'ctrader', environment: 'live', accountId: '987654', symbol: 'EURUSD', side: 'BUY',
  orderType: 'MARKET', quantity: 0.01, stopLoss: 1.08, takeProfit: 1.12,
  estimatedRiskUsd: 10, estimatedNotionalUsd: 900, clientOrderId: 'liveTestOrder_123'
};
const account = {
  authorized: true, accountId: '987654', environment: 'live', equity: 10000,
  riskSnapshot: { dailyLossUsd: 0, openRiskUsd: 100, peakEquity: 10000, currentEquity: 10000 }
};
function coordinator(submitOrder = async () => ({ accepted: true, brokerOrderId: 'LIVE-ACK-001' })) {
  return new BrokerExecutionCoordinator({
    idempotencyStore: new MemoryExecutionIdempotencyStore(),
    policy: { demoEnabled: true, liveEnabled: true },
    adapters: { ctrader: { verifyAccount: async () => account, submitOrder } }
  });
}
test('live order is blocked without explicit per-request approval', async () => {
  await assert.rejects(coordinator().submit(order, { userId: 'u1', accountId: '987654' }), { code: 'LIVE_APPROVAL_REQUIRED' });
});
test('live order passes server policy only with explicit approval and adapter acknowledgement', async () => {
  const result = await coordinator().submit(order, { userId: 'u1', accountId: '987654', liveApproval: true });
  assert.equal(result.ok, true);
  assert.equal(result.environment, 'live');
  assert.equal(result.executionState, 'BROKER_ACCEPTED');
  assert.equal(result.brokerOrderId, 'LIVE-ACK-001');
});
test('live order fails closed when verified account environment mismatches', async () => {
  const bad = coordinator();
  bad.adapters.ctrader.verifyAccount = async () => ({ ...account, environment: 'demo' });
  await assert.rejects(bad.submit(order, { userId: 'u1', accountId: '987654', liveApproval: true }), { code: 'BROKER_ACCOUNT_NOT_AUTHORIZED' });
});
test('live submission reports unknown transport result instead of blind retry', async () => {
  const result = await coordinator(async () => { throw new Error('network interrupted'); })
    .submit(order, { userId: 'u1', accountId: '987654', liveApproval: true });
  assert.equal(result.executionState, 'SUBMISSION_UNKNOWN');
  assert.equal(result.ok, false);
});
