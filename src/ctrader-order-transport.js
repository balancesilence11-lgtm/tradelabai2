import { ctraderEndpoint, cTraderNewOrderMessage, cTraderLotsToProtocolVolume } from './ctrader-openapi.js';

const MAX_TIMEOUT_MS = 15000;
const clean = value => String(value ?? '').trim();

/** One-request-per-socket cTrader Open API transport. Tokens are never logged or returned. */
export async function submitCTraderMarketOrder({
  WebSocketImpl = globalThis.WebSocket,
  environment = 'demo', clientId, clientSecret, accessToken,
  accountId, symbolId, side, lots, stopLoss, takeProfit,
  clientOrderId, timeoutMs = 10000
} = {}) {
  if (typeof WebSocketImpl !== 'function') throw new Error('WebSocket transport is unavailable in this runtime.');
  const env = clean(environment).toLowerCase();
  if (!['demo', 'live'].includes(env)) throw new Error('cTrader environment must be demo or live.');
  if (clean(clientId).length < 3 || clean(clientSecret).length < 8) throw new Error('cTrader application credentials are missing.');
  if (clean(accessToken).length < 16) throw new Error('A valid cTrader access token is required.');
  if (!/^\d{1,24}$/.test(clean(accountId))) throw new Error('A numeric cTrader account ID is required.');
  const volume = cTraderLotsToProtocolVolume(lots);
  const msgId = clean(clientOrderId);
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(msgId)) throw new Error('A unique client order ID (12–64 characters) is required.');
  const endpoint = ctraderEndpoint(env);
  const socket = new WebSocketImpl(`${endpoint.protocol}://${endpoint.host}:${endpoint.port}`);
  const timeout = Math.max(1000, Math.min(MAX_TIMEOUT_MS, Number(timeoutMs) || 10000));
  let seq = 0;
  const pending = new Map();
  let closed = false;
  const close = () => { if (!closed) { closed = true; try { socket.close(1000, 'Order request finished'); } catch {} } };
  const request = (payloadType, payload, expectedType) => new Promise((resolve, reject) => {
    const id = `tl_${Date.now().toString(36)}_${(++seq).toString(36)}`;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`cTrader request ${payloadType} timed out; reconcile broker state before retrying.`)); }, timeout);
    pending.set(id, { expectedType, resolve, reject, timer });
    try { socket.send(JSON.stringify({ clientMsgId: id, payloadType, payload })); }
    catch (error) { clearTimeout(timer); pending.delete(id); reject(error); }
  });
  const onMessage = event => {
    let message; try { message = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data)); } catch { return; }
    const id = clean(message.clientMsgId); const waiter = pending.get(id);
    if (!waiter) return;
    pending.delete(id); clearTimeout(waiter.timer);
    if (Number(message.payloadType) === 2142) waiter.reject(new Error(clean(message.payload?.description || message.payload?.errorCode || 'cTrader rejected request.')));
    else if (Number(message.payloadType) !== waiter.expectedType) waiter.reject(new Error(`Unexpected cTrader response type ${message.payloadType}; expected ${waiter.expectedType}.`));
    else waiter.resolve(message.payload || {});
  };
  socket.addEventListener('message', onMessage);
  socket.addEventListener('close', () => { for (const [id, p] of pending) { clearTimeout(p.timer); p.reject(new Error('cTrader connection closed; order outcome may be unknown.')); pending.delete(id); } });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('cTrader connection timed out.')), timeout);
      socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Unable to connect to cTrader Open API.')); }, { once: true });
    });
    await request(2100, { clientId: clean(clientId), clientSecret: clean(clientSecret) }, 2101);
    const accountList = await request(2149, { accessToken: clean(accessToken) }, 2150);
    const account = (Array.isArray(accountList.ctidTraderAccount) ? accountList.ctidTraderAccount : [])
      .find(a => clean(a.ctidTraderAccountId) === clean(accountId));
    if (!account) throw new Error('Requested cTrader account was not returned for this token.');
    const isLive = account.isLive === true;
    if ((env === 'live') !== isLive) throw new Error(`Account environment mismatch: requested ${env}, broker account is ${isLive ? 'live' : 'demo'}.`);
    if (String(accountList.permissionScope || '').toUpperCase() !== 'SCOPE_TRADE') throw new Error('cTrader token must have trading permission (SCOPE_TRADE) for order submission.');
    await request(2102, { ctidTraderAccountId: clean(accountId), accessToken: clean(accessToken) }, 2103);
    const newOrder = cTraderNewOrderMessage({ accountId, symbolId, side, orderType: 'MARKET', volume, accessToken }, msgId);
    const response = await request(newOrder.payloadType, newOrder.payload, 2107);
    const order = response.order || response;
    const brokerOrderId = clean(order.orderId || order.positionId || response.orderId);
    if (!brokerOrderId) return { ok: false, accepted: false, executionState: 'SUBMISSION_UNKNOWN', clientOrderId: msgId, accountId: clean(accountId), environment: env, message: 'cTrader replied but no broker order ID was present; reconcile before retrying.' };
    return { ok: true, accepted: true, executionState: 'BROKER_ACCEPTED', clientOrderId: msgId, brokerOrderId, accountId: clean(accountId), environment: env, side: clean(side).toUpperCase(), volume, symbolId: Number(symbolId), brokerResponse: response };
  } catch (error) {
    return { ok: false, accepted: false, executionState: 'SUBMISSION_UNKNOWN', clientOrderId: msgId, accountId: clean(accountId), environment: env, message: clean(error?.message || 'cTrader submission failed; reconcile broker state before retrying.') };
  } finally { close(); }
}
