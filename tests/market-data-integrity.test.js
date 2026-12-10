import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

const TOKEN = 'market-integrity-test-token-1234567890';
const req = (path, method = 'GET', body, headers = {}) => new Request(`https://tradelab.test${path}`, {
  method,
  headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
  body: body === undefined ? undefined : JSON.stringify(body)
});

function mockD1(seed = {}) {
  const quotes = new Map(Object.entries(seed.quotes || {}));
  const candles = new Map(Object.entries(seed.candles || {}));
  const statement = (sql, values = []) => ({
    bind(...args) { return statement(sql, args); },
    async first() {
      if (sql.includes('FROM mt5_market_quotes')) return quotes.get(values[0]) || null;
      return null;
    },
    async run() {
      if (sql.includes('INSERT INTO mt5_market_quotes')) {
        quotes.set(values[0], { symbol: values[0], broker_symbol: values[1], bid: values[2], ask: values[3], last: values[4], timestamp_ms: values[5], received_at_ms: values[6] });
      }
      if (sql.includes('INSERT INTO mt5_market_candles')) {
        const key = `${values[0]}|${values[1]}|${values[2]}`;
        candles.set(key, { symbol: values[0], timeframe: values[1], candle_time_ms: values[2], open: values[3], high: values[4], low: values[5], close: values[6], tick_volume: values[7], spread: values[8], real_volume: values[9], received_at_ms: values[10] });
      }
      return { success: true };
    },
    async all() {
      if (!sql.includes('FROM mt5_market_candles')) return { results: [] };
      return { results: [...candles.values()].filter(r => r.symbol === values[0] && r.timeframe === values[1]).sort((a,b) => b.candle_time_ms-a.candle_time_ms).slice(0, values[2]) };
    }
  });
  return { prepare(sql) { return statement(sql); }, async batch(items) { for (const item of items) await item.run(); return items.map(() => ({ success: true })); } };
}

const envWith = (DB) => ({ DB, MT5_BRIDGE_TOKEN: TOKEN });
const validQuote = (timestampMs = Date.now()) => ({ bid: 42000.1, ask: 42000.3, last: 42000.2, timestampMs });
const validCandle = (timeMs = Date.now() - 300000) => ({ timeMs, open: 42000, high: 42020, low: 41990, close: 42010, tickVolume: 100, spread: 20, realVolume: 0 });
const ingest = (env, payload) => worker.fetch(req('/api/mt5/bridge/ingest', 'POST', payload, { Authorization: `Bearer ${TOKEN}` }), env);

test('market-data integrity: rejects crossed quote and invalid timestamp before storage', async () => {
  const env = envWith(mockD1());
  const crossed = await ingest(env, { symbol: 'US30', brokerSymbol: 'US30', quote: { ...validQuote(), bid: 42001, ask: 42000 } });
  assert.equal(crossed.status, 422);
  const tooOld = await ingest(env, { symbol: 'US30', brokerSymbol: 'US30', quote: validQuote(Date.now() - 121000) });
  assert.equal(tooOld.status, 422);
});

test('market-data integrity: rejects malformed OHLC candles', async () => {
  const env = envWith(mockD1());
  const malformed = { ...validCandle(), high: 41999 };
  const response = await ingest(env, { symbol: 'US30', brokerSymbol: 'US30', timeframe: '5min', candles: [malformed] });
  assert.equal(response.status, 422);
  assert.match((await response.json()).error, /invalid OHLC/i);
});

test('market-data integrity: unavailable or stale MT5 quote returns explicit STALE status', async () => {
  const empty = await worker.fetch(req('/api/market?symbol=US30'), envWith(mockD1()));
  assert.equal(empty.status, 503);
  assert.equal((await empty.json()).status, 'STALE');

  const old = { symbol: 'US30', broker_symbol: 'US30', bid: 42000, ask: 42001, last: 42000.5, timestamp_ms: Date.now() - 20000, received_at_ms: Date.now() - 20000 };
  const stale = await worker.fetch(req('/api/market?symbol=US30'), envWith(mockD1({ quotes: { US30: old } })));
  assert.equal(stale.status, 503);
  assert.equal((await stale.json()).status, 'STALE');
});

test('market-data integrity: valid fresh MT5 quote exposes source and age', async () => {
  const env = envWith(mockD1());
  const accepted = await ingest(env, { symbol: 'US30', brokerSymbol: 'US30', quote: validQuote(), timeframe: '5min', candles: [validCandle()] });
  assert.equal(accepted.status, 200);
  const response = await worker.fetch(req('/api/market?symbol=US30'), env);
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.status, 'LIVE');
  assert.equal(data.source, 'MT5');
  assert.equal(data.symbol, 'US30');
  assert.ok(Number.isFinite(data.ageMs) && data.ageMs >= 0 && data.ageMs < 15000);
});

test('market-data integrity: MT5 candles are chronological and retain OHLC relationships', async () => {
  const env = envWith(mockD1());
  const now = Date.now();
  const first = validCandle(now - 600000);
  const second = { ...validCandle(now - 300000), open: 42010, high: 42030, low: 42000, close: 42020 };
  const accepted = await ingest(env, { symbol: 'US30', brokerSymbol: 'US30', timeframe: '5min', candles: [second, first] });
  assert.equal(accepted.status, 200);
  const response = await worker.fetch(req('/api/candles?symbol=US30&interval=5min&outputsize=10'), env);
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.source, 'MT5');
  assert.equal(data.count, 2);
  assert.ok(Date.parse(data.candles[0].time) < Date.parse(data.candles[1].time));
  for (const c of data.candles) {
    assert.ok(c.high >= Math.max(c.open, c.close));
    assert.ok(c.low <= Math.min(c.open, c.close));
  }
});

test('market-data integrity: unsupported candle timeframe is rejected', async () => {
  const response = await ingest(envWith(mockD1()), { symbol: 'US30', brokerSymbol: 'US30', timeframe: '2min', candles: [validCandle()] });
  assert.equal(response.status, 422);
});
