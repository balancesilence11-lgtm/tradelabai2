/**
 * cTrader Open API JSON message helpers.
 * These helpers build protocol messages only; they do not open a socket or
 * submit orders. A persistent authenticated WebSocket transport is required.
 */
import { BrokerExecutionError } from './broker-execution-core.js';

export const CTRADER_OPEN_API = Object.freeze({
  demo: Object.freeze({ host: 'demo.ctraderapi.com', port: 5036 }),
  live: Object.freeze({ host: 'live.ctraderapi.com', port: 5036 }),
  payload: Object.freeze({ APPLICATION_AUTH_REQ: 2100, ACCOUNT_AUTH_REQ: 2102, NEW_ORDER_REQ: 2106 }),
  maxRequestsPerSecond: 50,
  heartbeatSeconds: 10,
  volumeUnitsPerLot: 100000,
  protocolVolumeScale: 100
});

const safeId = value => String(value ?? '').trim();

export function ctraderEndpoint(environment = 'demo') {
  const env = String(environment).toLowerCase();
  if (!['demo', 'live'].includes(env)) throw new BrokerExecutionError('CTRADER_ENV_INVALID', 'cTrader environment must be demo or live.');
  return Object.freeze({ ...CTRADER_OPEN_API[env], protocol: 'wss' });
}

export function createCTraderJsonMessage(payloadType, payload, clientMsgId = crypto.randomUUID()) {
  if (!Number.isInteger(Number(payloadType)) || Number(payloadType) <= 0) throw new BrokerExecutionError('CTRADER_PAYLOAD_TYPE_INVALID', 'A valid cTrader payload type is required.');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new BrokerExecutionError('CTRADER_PAYLOAD_INVALID', 'cTrader payload must be an object.');
  const id = safeId(clientMsgId);
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) throw new BrokerExecutionError('CTRADER_MESSAGE_ID_INVALID', 'A valid cTrader clientMsgId is required.');
  return Object.freeze({ clientMsgId: id, payloadType: Number(payloadType), payload: Object.freeze({ ...payload }) });
}

export function cTraderAccountAuthMessage(accountId, accessToken, clientMsgId) {
  const id = safeId(accountId);
  const token = safeId(accessToken);
  if (!/^\d{1,24}$/.test(id)) throw new BrokerExecutionError('CTRADER_ACCOUNT_INVALID', 'A numeric cTrader trading account ID is required.');
  if (token.length < 16 || token.length > 4096) throw new BrokerExecutionError('CTRADER_TOKEN_INVALID', 'A valid cTrader access token is required.');
  return createCTraderJsonMessage(CTRADER_OPEN_API.payload.ACCOUNT_AUTH_REQ, { ctidTraderAccountId: id, accessToken: token }, clientMsgId);
}

export function cTraderNewOrderMessage({ accountId, symbolId, side, orderType = 'MARKET', volume, limitPrice, stopPrice, accessToken }, clientMsgId) {
  const account = safeId(accountId);
  const symbol = Number(symbolId);
  const units = Number(volume);
  const direction = String(side || '').toUpperCase();
  const type = String(orderType || 'MARKET').toUpperCase();
  const token = safeId(accessToken);
  if (!/^\d{1,24}$/.test(account) || !Number.isSafeInteger(symbol) || symbol <= 0) throw new BrokerExecutionError('CTRADER_INSTRUMENT_INVALID', 'Valid cTrader account and symbol IDs are required.');
  if (!['BUY', 'SELL'].includes(direction)) throw new BrokerExecutionError('CTRADER_SIDE_INVALID', 'cTrader side must be BUY or SELL.');
  if (!['MARKET', 'LIMIT', 'STOP'].includes(type)) throw new BrokerExecutionError('CTRADER_ORDER_TYPE_INVALID', 'Unsupported cTrader order type.');
  if (!Number.isSafeInteger(units) || units <= 0 || units > 100000000) throw new BrokerExecutionError('CTRADER_VOLUME_INVALID', 'cTrader volume must be a positive integer in protocol units.');
  if (token.length < 16 || token.length > 4096) throw new BrokerExecutionError('CTRADER_TOKEN_INVALID', 'A valid cTrader access token is required.');
  const payload = {
    ctidTraderAccountId: account,
    symbolId: symbol,
    orderType: ({ MARKET: 1, LIMIT: 2, STOP: 3 })[type],
    tradeSide: direction === 'BUY' ? 1 : 2,
    volume: units,
    accessToken: token
  };
  if (type === 'LIMIT') {
    if (!(Number(limitPrice) > 0)) throw new BrokerExecutionError('CTRADER_LIMIT_PRICE_REQUIRED', 'A positive limit price is required.');
    payload.limitPrice = Number(limitPrice);
  }
  if (type === 'STOP') {
    if (!(Number(stopPrice) > 0)) throw new BrokerExecutionError('CTRADER_STOP_PRICE_REQUIRED', 'A positive stop price is required.');
    payload.stopPrice = Number(stopPrice);
  }
  return createCTraderJsonMessage(CTRADER_OPEN_API.payload.NEW_ORDER_REQ, payload, clientMsgId);
}

export function cTraderLotsToProtocolVolume(lots) {
  const value = Number(lots);
  if (!Number.isFinite(value) || value <= 0 || value > 1000) throw new BrokerExecutionError('CTRADER_LOTS_INVALID', 'Lots must be greater than zero and no more than 1000.');
  // cTrader Open API represents volume in 0.01 of a unit. One standard lot
  // is 100,000 units, therefore protocol volume = lots * 100,000 * 100.
  return Math.round(value * CTRADER_OPEN_API.volumeUnitsPerLot * CTRADER_OPEN_API.protocolVolumeScale);
}
