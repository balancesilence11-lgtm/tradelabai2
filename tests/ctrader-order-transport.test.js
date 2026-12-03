import test from 'node:test';
import assert from 'node:assert/strict';
import { submitCTraderMarketOrder } from '../src/ctrader-order-transport.js';

class FakeSocket {
  constructor(url) { this.url = url; this.handlers = {}; this.sent = []; queueMicrotask(() => this.emit('open', {})); }
  addEventListener(type, fn, opts) { (this.handlers[type] ||= []).push({ fn, once: opts?.once }); }
  emit(type, event) { for (const h of [...(this.handlers[type] || [])]) { h.fn(event); if (h.once) this.handlers[type] = this.handlers[type].filter(x => x !== h); } }
  send(raw) { const m = JSON.parse(raw); this.sent.push(m); let payloadType, payload;
    if (m.payloadType === 2100) { payloadType=2101; payload={}; }
    else if (m.payloadType === 2149) { payloadType=2150; payload={permissionScope:'SCOPE_TRADE',ctidTraderAccount:[{ctidTraderAccountId:'2672150',isLive:false}]}; }
    else if (m.payloadType === 2102) { payloadType=2103; payload={}; }
    else if (m.payloadType === 2106) { payloadType=2107; payload={order:{orderId:987654}}; }
    queueMicrotask(() => this.emit('message',{data:JSON.stringify({clientMsgId:m.clientMsgId,payloadType,payload})})); }
  close() { this.closed=true; }
}
const args = {WebSocketImpl:FakeSocket,environment:'demo',clientId:'client-123',clientSecret:'secret-123456',accessToken:'token-abcdefghijklmnop',accountId:'2672150',symbolId:1,side:'BUY',lots:0.01,clientOrderId:'order_test_123456'};
test('cTrader transport authenticates, checks Demo account and returns broker order acknowledgement', async()=>{ const r=await submitCTraderMarketOrder(args); assert.equal(r.accepted,true); assert.equal(r.brokerOrderId,'987654'); assert.equal(r.environment,'demo'); });
test('cTrader transport returns unknown outcome rather than retrying on mismatch', async()=>{ class LiveSocket extends FakeSocket { send(raw){const m=JSON.parse(raw); if(m.payloadType===2149){this.sent.push(m);queueMicrotask(()=>this.emit('message',{data:JSON.stringify({clientMsgId:m.clientMsgId,payloadType:2150,payload:{permissionScope:'SCOPE_TRADE',ctidTraderAccount:[{ctidTraderAccountId:'2672150',isLive:true}]}})}));}else super.send(raw);} } const r=await submitCTraderMarketOrder({...args,WebSocketImpl:LiveSocket}); assert.equal(r.accepted,false); assert.match(r.message,/environment mismatch/i); });
test('requires trading scope', async()=>{ class ViewSocket extends FakeSocket {send(raw){const m=JSON.parse(raw);if(m.payloadType===2149){queueMicrotask(()=>this.emit('message',{data:JSON.stringify({clientMsgId:m.clientMsgId,payloadType:2150,payload:{permissionScope:'SCOPE_VIEW',ctidTraderAccount:[{ctidTraderAccountId:'2672150',isLive:false}]}})}));}else super.send(raw);} } const r=await submitCTraderMarketOrder({...args,WebSocketImpl:ViewSocket});assert.equal(r.accepted,false);assert.match(r.message,/SCOPE_TRADE/);});
