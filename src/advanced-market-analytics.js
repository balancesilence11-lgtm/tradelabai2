/**
 * TradeLab AI Step 1: Advanced market analytics.
 * Candle-derived values are explicitly labelled proxies. True order-book,
 * exchange volume, OI, funding, basis and options data require feed payloads.
 */
const finite = v => Number.isFinite(Number(v)) && v !== null && v !== '';
const n = v => finite(v) ? Number(v) : null;
const valid = candles => (Array.isArray(candles) ? candles : []).filter(c =>
  c && finite(c.open) && finite(c.high) && finite(c.low) && finite(c.close) &&
  Number(c.high) >= Number(c.low) && Number(c.high) >= Math.max(Number(c.open), Number(c.close)) &&
  Number(c.low) <= Math.min(Number(c.open), Number(c.close))
);
const volumeOf = c => n(c.real_volume ?? c.realVolume ?? c.exchangeVolume ?? c.volume ?? c.tick_volume ?? c.tickVolume);

export function calculateCVD(candles = []) {
  const rows = valid(candles).map(c => {
    const vol = volumeOf(c);
    const delta = vol == null ? null : (Number(c.close) > Number(c.open) ? vol : Number(c.close) < Number(c.open) ? -vol : 0);
    return { time: c.time ?? c.timestamp ?? null, delta, volume: vol };
  });
  const usable = rows.filter(r => r.delta !== null);
  let cumulative = 0;
  const series = usable.map(r => ({ ...r, cvd: cumulative += r.delta }));
  return { available: usable.length > 0, source: 'candle-direction volume proxy', proxy: true, series, value: series.at(-1)?.cvd ?? null, note: 'Not true bid/ask aggressor delta; candle direction is used to estimate signed volume.' };
}

export function calculateAnchoredVWAP(candles = [], anchorIndex = 0) {
  const rows = valid(candles), start = Math.max(0, Math.min(rows.length - 1, Math.floor(Number(anchorIndex) || 0)));
  let pv = 0, total = 0, count = 0;
  const series = rows.slice(start).map(c => {
    const vol = volumeOf(c), typical = (Number(c.high) + Number(c.low) + Number(c.close)) / 3;
    if (vol != null && vol > 0) { pv += typical * vol; total += vol; count++; }
    return { time: c.time ?? c.timestamp ?? null, avwap: total > 0 ? pv / total : null };
  });
  return { available: total > 0, value: series.at(-1)?.avwap ?? null, series, anchorIndex: start, source: 'reported candle volume', note: 'Anchored to the selected loaded-candle index; volume quality depends on the provider.' };
}

export function calculateVolumeProfile(candles = [], bins = 48, valueAreaPct = 0.70) {
  const rows = valid(candles); if (!rows.length) return { available: false, bins: [], poc: null, vah: null, val: null };
  const lo = Math.min(...rows.map(c => Number(c.low))), hi = Math.max(...rows.map(c => Number(c.high)));
  const count = Math.max(8, Math.min(200, Math.floor(Number(bins) || 48))), step = (hi - lo) / count || Math.max(Math.abs(hi) * 1e-6, 1e-8);
  const profile = Array.from({ length: count }, (_, i) => ({ price: lo + (i + 0.5) * step, volume: 0 }));
  let total = 0;
  rows.forEach(c => { const vol = volumeOf(c); if (vol == null || vol <= 0) return; const typical = (Number(c.high)+Number(c.low)+Number(c.close))/3; const idx = Math.max(0, Math.min(count-1, Math.floor((typical-lo)/step))); profile[idx].volume += vol; total += vol; });
  if (!total) return { available: false, bins: profile, poc: null, vah: null, val: null, note: 'Volume unavailable in supplied candles.' };
  const pocIndex = profile.reduce((best, b, i) => b.volume > profile[best].volume ? i : best, 0);
  let selected = new Set([pocIndex]), acc = profile[pocIndex].volume, left = pocIndex - 1, right = pocIndex + 1;
  while (acc < total * Math.max(0.5, Math.min(0.9, Number(valueAreaPct) || 0.7)) && (left >= 0 || right < count)) {
    const lv = left >= 0 ? profile[left].volume : -1, rv = right < count ? profile[right].volume : -1;
    if (rv >= lv) { if (right < count) { selected.add(right); acc += rv; right++; } else left--; }
    else { if (left >= 0) { selected.add(left); acc += lv; left--; } else right++; }
  }
  const indexes = [...selected];
  return { available: true, bins: profile, poc: profile[pocIndex].price, vah: Math.max(...indexes.map(i=>profile[i].price)), val: Math.min(...indexes.map(i=>profile[i].price)), totalVolume: total, source: 'candle volume allocated to typical-price bin', proxy: true, note: 'Approximate volume profile; candles do not reveal true traded volume at each price.' };
}

export function calculateOrderBookImbalance(orderBook) {
  const bids = Array.isArray(orderBook?.bids) ? orderBook.bids : [], asks = Array.isArray(orderBook?.asks) ? orderBook.asks : [];
  const sum = side => side.reduce((s, row) => s + (n(Array.isArray(row) ? row[1] : row?.size ?? row?.volume) || 0), 0);
  const bidVolume = sum(bids), askVolume = sum(asks), total = bidVolume + askVolume;
  return total > 0 ? { available: true, bidVolume, askVolume, imbalance: (bidVolume-askVolume)/total, source: orderBook.source || 'provided order-book snapshot', timestamp: orderBook.timestamp || null } : { available: false, bidVolume: null, askVolume: null, imbalance: null, note: 'No real bid/ask depth snapshot supplied; OBI is unavailable.' };
}

export function scanVolumePriceAnomalies(candles = [], lookback = 30) {
  const rows = valid(candles), window = Math.max(10, Math.min(200, Math.floor(Number(lookback) || 30)));
  const output = [];
  for (let i = window; i < rows.length; i++) {
    const hist = rows.slice(i-window, i), c = rows[i], vol = volumeOf(c);
    const vols = hist.map(volumeOf).filter(v => v != null && v >= 0);
    if (vol == null || vols.length < 10) continue;
    const avg = vols.reduce((a,b)=>a+b,0)/vols.length, variance = vols.reduce((a,b)=>a+(b-avg)**2,0)/vols.length, sd = Math.sqrt(variance);
    const z = sd ? (vol-avg)/sd : 0, range = Number(c.high)-Number(c.low), body = Math.abs(Number(c.close)-Number(c.open));
    const prev = Number(rows[i-1].close), close = Number(c.close);
    const divergence = vol >= avg*1.5 && range > 0 && body/range < 0.25;
    if (z >= 2 || divergence) output.push({ index: i, time: c.time ?? c.timestamp ?? null, volumeZScore: z, type: z>=2 ? 'volume spike' : 'high-volume low-body candle', priceDirection: close>prev?'up':close<prev?'down':'flat', volume: vol, averageVolume: avg, heuristic: true });
  }
  return { available: true, events: output, source: 'reported candle volume and OHLC', note: 'Heuristic alerts only; these do not prove order-book spoofing, iceberg activity or causal divergence.' };
}

export function analyzeAdvancedMarket(candles = [], feeds = {}) {
  const cvd = calculateCVD(candles), avwap = calculateAnchoredVWAP(candles), profile = calculateVolumeProfile(candles), obi = calculateOrderBookImbalance(feeds.orderBook), anomalies = scanVolumePriceAnomalies(candles);
  return {
    orderFlow: { cvd, obi, iceberg: { available: false, status: 'Requires order-level/depth feed; not inferable from OHLCV.' }, spoofing: { available: false, status: 'Requires order-book event history and surveillance logic.' } },
    liquidity: { avwap, profile, heatmap: { available: profile.available, source: 'volume-profile price-bin proxy', bins: profile.bins, note: 'This is a candle-volume concentration map, not a live resting-order liquidity heatmap.' } },
    statistical: { anomalies },
    derivatives: { openInterest: feeds.openInterest || { available: false, status: 'No Open Interest feed connected.' }, funding: feeds.funding || { available: false, status: 'No funding-rate feed connected.' }, basis: feeds.basis || { available: false, status: 'No futures/spot basis feed connected.' }, optionsGreeks: feeds.optionsGreeks || { available: false, status: 'No options chain/Greeks feed connected; GEX, Vanna and Charm unavailable.' } }
  };
}
