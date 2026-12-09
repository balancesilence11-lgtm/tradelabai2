import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCVD, calculateAnchoredVWAP, calculateVolumeProfile, calculateOrderBookImbalance, scanVolumePriceAnomalies, analyzeAdvancedMarket } from '../src/advanced-market-analytics.js';
const candles = Array.from({length:45}, (_,i)=>({time:i,open:100+i,high:102+i,low:99+i,close:101+i,volume:10+i}));
test('CVD labels candle-direction signed volume as proxy',()=>{const r=calculateCVD(candles);assert.equal(r.available,true);assert.equal(r.proxy,true);assert.equal(r.series.length,45);assert.ok(r.value>0);});
test('AVWAP calculates from selected anchor and volume',()=>{const r=calculateAnchoredVWAP(candles,10);assert.equal(r.available,true);assert.equal(r.anchorIndex,10);assert.ok(r.value>110);});
test('volume profile returns POC and value area',()=>{const r=calculateVolumeProfile(candles);assert.equal(r.available,true);assert.ok(r.poc);assert.ok(r.vah>=r.val);});
test('OBI unavailable without real depth and valid with bid/ask',()=>{assert.equal(calculateOrderBookImbalance().available,false);const r=calculateOrderBookImbalance({bids:[[1,8]],asks:[[2,2]]});assert.equal(r.available,true);assert.equal(r.imbalance,0.6);});
test('anomaly scanner and overall analysis mark unsupported feed features',()=>{const r=scanVolumePriceAnomalies(candles);assert.equal(r.available,true);const a=analyzeAdvancedMarket(candles);assert.equal(a.orderFlow.iceberg.available,false);assert.equal(a.derivatives.optionsGreeks.available,false);});
