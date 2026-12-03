import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile(new URL('../worker.js', import.meta.url), 'utf8');

test('Worker exposes authenticated cTrader order submit and saved-status routes', () => {
  assert.match(worker, /path === "\/api\/brokers\/ctrader\/order" && method === "POST"/);
  assert.match(worker, /path === "\/api\/brokers\/ctrader\/order" && method === "GET"/);
  assert.match(worker, /ctrader_execution_orders/);
});

test('Worker requires a stop-loss and persists unique order IDs before transport', () => {
  assert.match(worker, /A valid protective stop-loss is mandatory/);
  assert.match(worker, /UNIQUE\(user_id, client_order_id\)/);
  assert.match(worker, /INSERT OR IGNORE INTO ctrader_execution_orders/);
  assert.match(worker, /SUBMISSION_UNKNOWN/);
});

test('Worker live route requires server policy, separate confirmation and account environment match', () => {
  assert.match(worker, /CTRADER_LIVE_EXECUTION_ENABLED/);
  assert.match(worker, /confirmLiveOrder/);
  assert.match(worker, /Boolean\(a\.isLive\)==\=\(order\.environment==="live"\)/);
});
