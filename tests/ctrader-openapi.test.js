import test from 'node:test';
import assert from 'node:assert/strict';
import { CTRADER_OPEN_API, ctraderEndpoint, createCTraderJsonMessage, cTraderAccountAuthMessage, cTraderNewOrderMessage, cTraderLotsToProtocolVolume } from '../src/ctrader-openapi.js';

test('cTrader endpoint separates demo and live environments', () => {
  assert.equal(ctraderEndpoint('demo').host, 'demo.ctraderapi.com');
  assert.equal(ctraderEndpoint('live').host, 'live.ctraderapi.com');
  assert.throws(() => ctraderEndpoint('paper'), /environment must be demo or live/);
});

test('cTrader JSON envelope and account authorization are validated', () => {
  const msg = cTraderAccountAuthMessage('123456789', 'x'.repeat(32), 'message_123456');
  assert.equal(msg.payloadType, CTRADER_OPEN_API.payload.ACCOUNT_AUTH_REQ);
  assert.equal(msg.payload.ctidTraderAccountId, '123456789');
  assert.throws(() => cTraderAccountAuthMessage('abc', 'x'.repeat(32)), /numeric cTrader/);
  assert.throws(() => createCTraderJsonMessage(0, {}), /payload type/);
});

test('cTrader order request encodes side, order type and protocol volume', () => {
  const msg = cTraderNewOrderMessage({ accountId: '123456', symbolId: 22, side: 'BUY', orderType: 'LIMIT', volume: 1000, limitPrice: 42100, accessToken: 't'.repeat(32) }, 'message_123456');
  assert.equal(msg.payloadType, CTRADER_OPEN_API.payload.NEW_ORDER_REQ);
  assert.equal(msg.payload.tradeSide, 1);
  assert.equal(msg.payload.orderType, 2);
  assert.equal(msg.payload.limitPrice, 42100);
  assert.equal(cTraderLotsToProtocolVolume(0.01), 100000);
  assert.throws(() => cTraderNewOrderMessage({ accountId: '123', symbolId: 1, side: 'BUY', volume: 0, accessToken: 't'.repeat(32) }), /volume/);
});
