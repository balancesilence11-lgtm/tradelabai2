import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

function makeDB() {
  const state = { command: { id: '123e4567-e89b-12d3-a456-426614174000', symbol: 'US30', side: 'BUY', orderType: 'MARKET', volume: 0.1, stopLoss: 41900, takeProfit: 42200, clientOrderId: 'tl_order_20261201_001' }, updates: [] };
  return {
    state,
    prepare(sql) {
      let values = [];
      const stmt = {
        bind(...args) { values = args; return stmt; },
        async first() {
          if (sql.includes('UPDATE mt5_execution_commands SET status = \'CLAIMED\'')) return state.command;
          return null;
        },
        async run() {
          state.updates.push({ sql, values });
          return { success: true, meta: { changes: 1 } };
        },
        async all() { return { results: [] }; }
      };
      return stmt;
    }
  };
}

const token = 't'.repeat(48);
const envBase = { DB: makeDB(), MT5_BRIDGE_TOKEN: token, MT5_ACCOUNT_LOGIN: '12345678', MT5_DEMO_EXECUTION_ENABLED: 'true' };

test('MT5 execution poll rejects missing bridge authentication', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/poll?accountLogin=12345678'), envBase);
  assert.equal(response.status, 401);
});

test('MT5 execution poll binds the terminal to the configured demo account', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/poll?accountLogin=87654321', { headers: { Authorization: `Bearer ${token}` } }), envBase);
  assert.equal(response.status, 403);
});

test('MT5 execution poll atomically claims one queued command for the configured account', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/poll?accountLogin=12345678', { headers: { Authorization: `Bearer ${token}` } }), envBase);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.command.id, '123e4567-e89b-12d3-a456-426614174000');
  assert.equal(body.command.environment, 'demo');
});

test('MT5 execution acknowledgement rejects an account mismatch', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/ack', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ commandId: '123e4567-e89b-12d3-a456-426614174000', accountLogin: '87654321', status: 'ACCEPTED', brokerOrderId: '9001', brokerRetcode: 10009 })
  }), envBase);
  assert.equal(response.status, 403);
});

test('MT5 execution acknowledgement requires a broker order ID for accepted orders', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/ack', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ commandId: '123e4567-e89b-12d3-a456-426614174000', accountLogin: '12345678', status: 'ACCEPTED', brokerRetcode: 10009 })
  }), envBase);
  assert.equal(response.status, 422);
});

test('MT5 execution acknowledgement accepts an explicit unknown submission outcome without claiming a fill', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/ack', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ commandId: '123e4567-e89b-12d3-a456-426614174000', accountLogin: '12345678', status: 'SUBMISSION_UNKNOWN', brokerRetcode: 0, message: 'Transport outcome unknown; reconcile before retry.' })
  }), envBase);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, 'SUBMISSION_UNKNOWN');
  assert.equal(body.brokerOrderId, null);
});

test('MT5 execution poll refuses live mode when configured account mode is demo', async () => {
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/poll?accountLogin=12345678&environment=live', {
    headers: { Authorization: `Bearer ${token}` }
  }), envBase);
  assert.equal(response.status, 403);
  assert.match((await response.json()).error, /does not match configured MT5 account mode demo/i);
});

test('MT5 execution poll requires explicit owner binding for configured live mode', async () => {
  const env = { ...envBase, MT5_ACCOUNT_ENVIRONMENT: 'live', MT5_LIVE_EXECUTION_ENABLED: 'true' };
  const response = await worker.fetch(new Request('https://tradelab.test/api/mt5/execution/poll?accountLogin=12345678&environment=live', {
    headers: { Authorization: `Bearer ${token}` }
  }), env);
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /OWNER_EMAIL/i);
});
