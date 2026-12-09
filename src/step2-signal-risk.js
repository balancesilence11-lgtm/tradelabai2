/* TradeLab Step 2: signal confluence, risk and infrastructure helpers.
 * Candle-only estimates are explicitly marked; this module does not place broker orders. */
const finite = v => Number.isFinite(Number(v)) && v !== null && v !== '';
const n = (v, fallback = null) => finite(v) ? Number(v) : fallback;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const closeOf = c => n(c?.close ?? c?.c);
const highOf = c => n(c?.high ?? c?.h, closeOf(c));
const lowOf = c => n(c?.low ?? c?.l, closeOf(c));
const volumeOf = c => n(c?.volume ?? c?.tick_volume ?? c?.tickVolume ?? c?.v, 0);

export function detectMarketRegime(candles = []) {
  const cs = candles.filter(c => closeOf(c) > 0);
  if (cs.length < 30) return { regime: 'INSUFFICIENT_DATA', confidence: 0, trend: 'UNKNOWN', volatility: 'UNKNOWN', note: 'At least 30 valid candles are required.' };
  const closes = cs.map(closeOf), ranges = cs.map(c => Math.max(0, highOf(c) - lowOf(c)));
  const recent = closes.slice(-20), earlier = closes.slice(-40, -20);
  const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
  const drift = (recent.at(-1) - recent[0]) / Math.max(Math.abs(recent[0]), 1e-9);
  const base = earlier.length ? avg(earlier) : avg(recent);
  const trendStrength = Math.abs(drift) * 100;
  const rangePct = avg(ranges.slice(-20)) / Math.max(Math.abs(avg(recent)), 1e-9) * 100;
  const volatility = rangePct > 0.8 ? 'HIGH' : rangePct < 0.25 ? 'LOW' : 'NORMAL';
  const regime = trendStrength > 0.45 ? (drift > 0 ? 'TRENDING_BULL' : 'TRENDING_BEAR') : volatility === 'HIGH' ? 'VOLATILE_RANGE' : 'RANGE';
  return { regime, confidence: clamp(Math.round(50 + trendStrength * 30), 50, 90), trend: drift > 0 ? 'BULLISH' : drift < 0 ? 'BEARISH' : 'FLAT', volatility, driftPct: drift * 100, rangePct, baseline: base, note: 'Rule-based candle regime estimate; not a predictive guarantee.' };
}

export function scoreMTFAlignment(timeframes = {}) {
  const rows = Object.entries(timeframes).map(([timeframe, candles]) => {
    const valid = (candles || []).filter(c => closeOf(c) > 0);
    if (valid.length < 3) return { timeframe, direction: 'UNAVAILABLE', score: 0 };
    const first = closeOf(valid.at(-Math.min(valid.length, 12)) || valid[0]), last = closeOf(valid.at(-1));
    const direction = last > first ? 'BUY' : last < first ? 'SELL' : 'NEUTRAL';
    return { timeframe, direction, score: direction === 'NEUTRAL' ? 0 : direction === 'BUY' ? 1 : -1 };
  });
  const usable = rows.filter(r => r.score !== 0), total = usable.reduce((s, r) => s + r.score, 0);
  const alignment = usable.length ? Math.abs(total) / usable.length : 0;
  return { rows, direction: total > 0 ? 'BUY' : total < 0 ? 'SELL' : 'WAIT', alignmentPct: Math.round(alignment * 100), aligned: usable.length > 0 && alignment >= 0.66, note: 'Alignment is only as reliable as the supplied timeframe candles.' };
}

export function historicalExpectancy(trades = []) {
  const valid = trades.filter(t => finite(t?.rMultiple ?? t?.r ?? t?.pnl));
  if (!valid.length) return { count: 0, winRatePct: null, expectancyR: null, profitFactor: null, note: 'No valid closed-trade outcomes supplied.' };
  const values = valid.map(t => n(t.rMultiple ?? t.r ?? t.pnl));
  const wins = values.filter(x => x > 0), losses = values.filter(x => x < 0);
  const grossWin = wins.reduce((a,b)=>a+b,0), grossLoss = Math.abs(losses.reduce((a,b)=>a+b,0));
  return { count: values.length, winRatePct: wins.length / values.length * 100, expectancyR: values.reduce((a,b)=>a+b,0) / values.length, profitFactor: grossLoss ? grossWin / grossLoss : wins.length ? Infinity : 0, note: 'Historical sample metric; not a forecast.' };
}

export function scanPriceVolumeDivergence(candles = [], lookback = 20) {
  const cs = candles.filter(c => closeOf(c) > 0 && volumeOf(c) >= 0).slice(-Math.max(5, lookback));
  if (cs.length < 5) return { signal: 'UNAVAILABLE', available: false, note: 'Insufficient candles or volume.' };
  const priceChange = closeOf(cs.at(-1)) - closeOf(cs[0]);
  const volumes = cs.map(volumeOf), mid = Math.max(1, Math.floor(volumes.length / 2));
  const mean = a => a.reduce((s,x)=>s+x,0)/a.length;
  const volumeChange = mean(volumes.slice(mid)) - mean(volumes.slice(0,mid));
  const signal = priceChange > 0 && volumeChange < 0 ? 'BEARISH_DIVERGENCE' : priceChange < 0 && volumeChange > 0 ? 'BULLISH_DIVERGENCE' : 'NO_DIVERGENCE';
  return { available: true, signal, priceChange, volumeChange, note: 'Volume divergence proxy; tick volume is not verified aggressor flow.' };
}

export function classifyNewsCatalyst(text = '') {
  const t = String(text).toLowerCase();
  const groups = { central_bank: ['fed','fomc','ecb','boe','rate decision','interest rate','central bank'], inflation: ['inflation','cpi','ppi','pce'], employment: ['payroll','nfp','employment','unemployment','jobs report'], geopolitical: ['war','sanction','geopolitical','conflict','attack'], earnings: ['earnings','revenue','guidance','profit warning'], risk: ['default','bank failure','crisis','liquidation','recession'] };
  const matches = Object.entries(groups).filter(([,words])=>words.some(w=>t.includes(w))).map(([category])=>category);
  const urgency = /breaking|surprise|unexpected|emergency|flash/.test(t) ? 'HIGH' : matches.length ? 'MEDIUM' : 'LOW';
  return { categories: matches, urgency, sentiment: /beat|higher than expected|hawkish|strong growth|surge/.test(t) ? 'POTENTIALLY_POSITIVE' : /miss|lower than expected|dovish|weak|fall|decline/.test(t) ? 'POTENTIALLY_NEGATIVE' : 'MIXED_OR_UNKNOWN', note: 'Keyword-based catalyst tagging; not a trained NLP model or verified market-impact forecast.' };
}

export function crossAssetCorrelationAlert(series = {}, threshold = 0.75) {
  const keys = Object.keys(series), alerts = [];
  const corr = (a,b) => { const len=Math.min(a.length,b.length); if(len<5)return null; a=a.slice(-len);b=b.slice(-len); const ma=a.reduce((s,x)=>s+x,0)/len,mb=b.reduce((s,x)=>s+x,0)/len; let cov=0,va=0,vb=0; for(let i=0;i<len;i++){cov+=(a[i]-ma)*(b[i]-mb);va+=(a[i]-ma)**2;vb+=(b[i]-mb)**2;} return va&&vb?cov/Math.sqrt(va*vb):null; };
  for(let i=0;i<keys.length;i++) for(let j=i+1;j<keys.length;j++){ const value=corr(series[keys[i]],series[keys[j]]); if(value!==null&&Math.abs(value)>=threshold) alerts.push({ a:keys[i], b:keys[j], correlation:value, relationship:value>0?'POSITIVE':'INVERSE' }); }
  return { alerts, threshold, note: 'Correlation is descriptive, may be unstable, and does not imply causation.' };
}

export function calculateATRPositionSize({ equity, riskPct = 1, entry, stop, atr, atrMultiple = 1.5, pointValue = 1, minSize = 0, maxSize = Infinity }) {
  const e=n(entry), s=n(stop), eq=n(equity), risk=n(riskPct,1), pv=n(pointValue,1);
  if (!(e>0 && eq>0 && risk>0 && pv>0)) return { valid:false, reason:'Equity, entry, risk percentage and point value must be positive.' };
  const stopDistance = s>0 ? Math.abs(e-s) : n(atr)>0 ? n(atr)*Math.max(0.1,n(atrMultiple,1.5)) : null;
  if (!(stopDistance>0)) return { valid:false, reason:'Provide a valid stop price or ATR value.' };
  const riskCash=eq*risk/100, rawSize=riskCash/(stopDistance*pv), size=clamp(rawSize,Math.max(0,minSize),Math.max(minSize,maxSize));
  return { valid:true, riskCash, stopDistance, rawSize, size, capped:size!==rawSize, note:'Sizing estimate only; contract specifications, margin and broker minimums must be verified.' };
}

export function estimateSlippage({ spread = 0, atr = 0, price = 0, liquidity = null, orderSize = 0 }) {
  const p=n(price), sp=Math.max(0,n(spread,0)), a=Math.max(0,n(atr,0)), size=Math.max(0,n(orderSize,0));
  if (!(p>0)) return { available:false, reason:'A valid market price is required.' };
  const volatilityBps=a/p*10000, spreadBps=sp/p*10000;
  const liquidityPenalty=finite(liquidity)&&Number(liquidity)>0?size/Number(liquidity)*10000:null;
  const estimatedBps=spreadBps/2+volatilityBps*0.05+(liquidityPenalty??0);
  return { available:true, spreadBps, volatilityBps, liquidityPenaltyBps:liquidityPenalty, estimatedSlippageBps:estimatedBps, note:liquidityPenalty===null?'Liquidity impact unavailable; estimator excludes depth impact.':'Model estimate; actual fills may differ.' };
}

export function portfolioCorrelationGuard({ correlations = [], maxAbsCorrelation = 0.85, sameDirection = true } = {}) {
  const breaches=correlations.filter(c=>finite(c.correlation)&&Math.abs(Number(c.correlation))>maxAbsCorrelation&&(!sameDirection||c.sameDirection!==false));
  return { allowed:breaches.length===0, breaches, threshold:maxAbsCorrelation, action:breaches.length?'REVIEW_OR_REDUCE_EXPOSURE':'NO_CORRELATION_BREACH', note:'Advisory portfolio guard; it is not connected to broker order rejection.' };
}

export function calculateMfeMae({ entry, side = 'BUY', prices = [] }) {
  const e=n(entry); const ps=prices.map(n).filter(x=>x!==null); if(!(e>0)||!ps.length)return { available:false, reason:'Entry and valid price path required.' };
  const sign=String(side).toUpperCase()==='SELL'?-1:1, excursions=ps.map(p=>(p-e)*sign);
  return { available:true, mfe:Math.max(0,...excursions), mae:Math.min(0,...excursions), mfePct:Math.max(0,...excursions)/e*100, maePct:Math.min(0,...excursions)/e*100, samples:ps.length, note:'Path-based estimates; requires complete intratrade price observations.' };
}

export function chooseHealthyProvider(providers = [], current = '') {
  const healthy=providers.filter(p=>p?.enabled!==false&&p?.healthy===true&&finite(p?.lastUpdateMs)&&Date.now()-Number(p.lastUpdateMs)<Math.max(1000,n(p.maxAgeMs,10000)));
  const selected=healthy.find(p=>p.name===current)||healthy.sort((a,b)=>(n(a.latencyMs,Infinity)-n(b.latencyMs,Infinity)))[0];
  return { provider:selected?.name??null, failover:!!selected&&selected.name!==current, status:selected?'LIVE':'STALE', note:selected?'Select provider and preserve source/timestamp metadata.':'No fresh healthy provider; do not emit a live quote.' };
}

export function evaluateNoCodeStrategy({ rules = [], context = {} }) {
  const checks=rules.map(r=>{const actual=n(context[r.field]); const target=n(r.value); const op=r.operator; const pass=actual!==null&&target!==null&&({'>':actual>target,'>=':actual>=target,'<':actual<target,'<=':actual<=target,'==':actual===target,'!=':actual!==target}[op]??false); return {field:r.field,operator:op,value:target,actual,pass};});
  return { triggered:checks.length>0&&checks.every(c=>c.pass), checks, action:checks.length&&checks.every(c=>c.pass)?String(context.action||'ALERT'):'NO_ACTION', note:'Rule evaluation only; it does not submit or execute broker orders.' };
}

export function buildWebhookPayload({ event, symbol, timeframe, signal, metrics = {}, timestamp = Date.now() }) {
  return { schema:'tradelab.webhook.v1', event:String(event||'signal'), symbol:String(symbol||''), timeframe:String(timeframe||''), signal:String(signal||'WAIT'), metrics, timestamp:Number(timestamp), execution:'DISABLED_BY_DEFAULT' };
}

export function buildStep2Report(candles = [], options = {}) {
  return { regime:detectMarketRegime(candles), divergence:scanPriceVolumeDivergence(candles), mtf:scoreMTFAlignment(options.timeframes||{}), expectancy:historicalExpectancy(options.trades||[]), atrSizing:calculateATRPositionSize(options.sizing||{}), slippage:estimateSlippage(options.slippage||{}), correlationGuard:portfolioCorrelationGuard(options.correlation||{}), journal:calculateMfeMae(options.journal||{}), provider:chooseHealthyProvider(options.providers||[],options.currentProvider||''), timestamp:Date.now() };
}
