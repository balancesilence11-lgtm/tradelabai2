import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUnifiedExecutionCentre } from '../src/unified-execution-centre.js';

test('unified execution centre aggregates broker status without opening execution gate', () => {
  const result = buildUnifiedExecutionCentre({
    mt5Heartbeat: { connected: true, accountLogin: '123456', server: 'Broker-Live', timestampMs: Date.now() },
    ctraderConnection: { authorized: true, accountId: '987654', environment: 'demo' },
    selectedBroker: 'ctrader', selectedEnvironment: 'demo'
  });
  assert.equal(result.selectedBroker, 'ctrader');
  assert.equal(result.connection.mt5.connected, true);
  assert.equal(result.connection.ctrader.connected, true);
  assert.equal(result.executionAvailable, false);
  assert.equal(result.executionGate, 'CLOSED');
});

test('stale MT5 heartbeat is not considered connected', () => {
  const result = buildUnifiedExecutionCentre({ mt5Heartbeat: { connected: true, timestampMs: Date.now() - 60_000 } });
  assert.equal(result.connection.mt5.connected, false);
});
