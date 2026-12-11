import DerivLivePanel from "./DerivLivePanel";
import CTraderReadOnlyPanel from "./CTraderReadOnlyPanel";import AuthGate from "./AuthGate";import TradingViewChart from "./TradingViewChart";import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import JSZip from 'jszip';
import { analyzeMarketIntelligence, buildMarketIntelligenceExplanation } from './market-intelligence.js';
import { analyzeAdvancedMarket } from './advanced-market-analytics.js';
import { detectMarketRegime, scanPriceVolumeDivergence, calculateATRPositionSize, estimateSlippage, classifyNewsCatalyst } from './step2-signal-risk.js';
import { discoverSchema, assessSchemaEvolution, captureChanges, windowEvents, createBoundedEventQueue, createDeadLetter, buildLineageGraph, toColumnarBatch, buildParameterizedSelect, applyIncrementalView, buildReportDefinition, createDashboardShareManifest, assessElasticScaling } from './data-infrastructure-step1.js';
import { normalizeIngestEvent, validateSchemaRecord, deduplicateEvents, orderEventsByTime, createReplayCheckpoint, idempotencyKey, pipelineHealth, defineSemanticMetric, cachePolicy, aggregateTimeSeries, detectSeriesAnomalies, dashboardDrilldown, buildAlertRule, scheduledExport, shareAndEmbedPolicy, accessPolicy, securityReadiness, capacityRecommendation } from './data-infrastructure-step2.js';
import { runHistoricalBacktest } from './backtesting.js';
import { replayStrategy, calibrateConfidence } from './strategy-replay.js';
import { splitWalkForward } from './execution-realism.js';
import { evaluatePaperOrderRisk } from './portfolio-risk-guard.js';
import { closePaperOrder, cancelPaperOrder, applyPaperRealizedPnl } from './paper-order-lifecycle.js';
import { buildPaperPerformance } from './paper-performance.js';
import { buildPaperTradesCsv, buildPaperSummaryCsv } from './paper-performance-export.js';
import { createPaperBackup, previewPaperRestore, restorePaperBackup } from './paper-backup.js';
import { readPaperBackupAudit, recordPaperBackupAudit, clearPaperBackupAudit, PAPER_BACKUP_AUDIT_LIMIT } from './paper-backup-audit.js';
import { inspectPaperTradingStorage } from './paper-backup-health.js';
import { restoreWorkspaceEntries } from './backup-coordinator.js';
import { inspectWorkspaceStorageIntegrity } from './workspace-integrity.js';
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Bot, BarChart3,
  ChevronDown, Clock3, LayoutDashboard, LockKeyhole, LogOut, Menu,
  Moon, Radio, Settings, ShieldCheck, SlidersHorizontal, Sparkles,
  TrendingUp, Wallet, Plus, Star, Trash2, CheckCircle2, X, CalendarDays, Newspaper
} from 'lucide-react';
import './style.css';
function checkIntegrity() {
  const result = inspectWorkspaceStorageIntegrity(
    localStorage,
    STORAGE_KEYS
  );

  setIntegrity({
    checked: true,
    valid: result.valid,
    invalid: result.invalid
  });

  const detail =
    `${result.valid} readable entries; ${result.invalid} invalid JSON entries` +
    `${result.invalidKeys.length ? ` (${result.invalidKeys.join(', ')})` : ''}`;

  recordSecurityEvent('Workspace integrity check', detail);
}
const initialMarkets = [
  { symbol: 'EURUSD', name: 'Euro / US Dollar', price: '—' },
  { symbol: 'GBPUSD', name: 'British Pound / US Dollar', price: '—' },
  { symbol: 'USDJPY', name: 'US Dollar / Japanese Yen', price: '—' },
  { symbol: 'USDCHF', name: 'US Dollar / Swiss Franc', price: '—' },
  { symbol: 'USDCAD', name: 'US Dollar / Canadian Dollar', price: '—' },
  { symbol: 'AUDUSD', name: 'Australian Dollar / US Dollar', price: '—' },
  { symbol: 'NZDUSD', name: 'New Zealand Dollar / US Dollar', price: '—' },

  { symbol: 'EURGBP', name: 'Euro / British Pound', price: '—' },
  { symbol: 'EURJPY', name: 'Euro / Japanese Yen', price: '—' },
  { symbol: 'GBPJPY', name: 'British Pound / Japanese Yen', price: '—' },
  { symbol: 'AUDJPY', name: 'Australian Dollar / Japanese Yen', price: '—' },
  { symbol: 'EURAUD', name: 'Euro / Australian Dollar', price: '—' },
  { symbol: 'GBPAUD', name: 'British Pound / Australian Dollar', price: '—' },

  { symbol: 'XAUUSD', name: 'Gold / US Dollar', price: '—' },
  { symbol: 'BTCUSD', name: 'Bitcoin / US Dollar', price: '—' },
  { symbol: 'US30', name: 'Dow Jones Industrial Average', price: '—' }
];

const supportedSymbols = [
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'USDCHF',
  'USDCAD',
  'AUDUSD',
  'NZDUSD',
  'EURGBP',
  'EURJPY',
  'GBPJPY',
  'AUDJPY',
  'EURAUD',
  'GBPAUD',
  'XAUUSD',
  'BTCUSD',
  'US30'
];
const TIMEFRAME_OPTIONS = [
  ['1min', '1m'], ['5min', '5m'], ['15min', '15m'],
  ['30min', '30m'], ['1h', '1h'], ['4h', '4h'], ['1day', '1D']
];

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
{ name: 'Historical Data', icon: BarChart3 },  { name: 'Market Analysis', icon: BarChart3 },
  { name: 'Market Intelligence', icon: Newspaper },
  { name: 'Order Flow & Liquidity', icon: BarChart3 }, { name: 'Signal & Risk Upgrade', icon: ShieldCheck }, { name: 'Data Infrastructure', icon: Radio }, { name: 'Data Infrastructure Step 2', icon: ShieldCheck },
  { name: 'Market Watch & Alerts', icon: Bell },
  { name: 'Economic Calendar', icon: CalendarDays },
  { name: 'News & Sentiment', icon: Newspaper },
  { name: 'Trade Planner', icon: Activity },
  { name: 'Technical Indicators', icon: SlidersHorizontal },
  { name: 'AI Analysis', icon: Sparkles },
  { name: 'AI Assistant', icon: Bot },
  { name: 'Strategy Lab', icon: Activity },
  { name: 'Performance Analytics', icon: BarChart3 },
  { name: 'Paper Performance', icon: BarChart3 },
  { name: 'Paper Data Backup', icon: ShieldCheck },
  { name: 'Trading Terminal', icon: TrendingUp },
  { name: 'MT5 Execution', icon: Radio },
  { name: 'Smart Scanner', icon: SlidersHorizontal },
  { name: 'Risk Centre', icon: ShieldCheck },
  { name: 'Portfolio Risk', icon: ShieldCheck },
  { name: 'Trade Journal', icon: Clock3 },
  { name: 'Automation Centre', icon: Radio },
  { name: 'Account Overview', icon: Wallet },
  { name: 'Broker Connections', icon: Radio },
  { name: 'Security Centre', icon: LockKeyhole },
  { name: 'Billing & Subscription', icon: Wallet },
  { name: 'Settings', icon: Settings }
];

function CandlestickChart({ candles, loading, error, symbol }) {
  const [show, setShow] = useState({ ema9: true, ema21: true, ema20: false, ema50: true, ema200: true, sma20: false, sma50: false, sma200: false, bb: true, levels: true, trendlines: true, structure: true, rsi: true, macd: true });
  const [visibleCount, setVisibleCount] = useState(100);
  const [pointer, setPointer] = useState(null);
  if (loading) return <div className="empty">Loading historical candles…</div>;
  if (error) return <div className="empty">{error}</div>;
  if (!candles?.length) return <div className="empty">No historical candles available.</div>;

  const count = Math.min(candles.length, visibleCount);
  const visible = candles.slice(-count);
  const width = 1000, height = 310, left = 72, right = 18, top = 28, bottom = 35;
  const closes = candles.map(c => Number(c.close));
  const ema9 = calcEMA(closes, 9), ema21 = calcEMA(closes, 21), ema20 = calcEMA(closes, 20), ema50 = calcEMA(closes, 50), ema200 = calcEMA(closes, 200);
  const sma20 = calcSMA(closes,20), sma50 = calcSMA(closes,50), sma200 = calcSMA(closes,200);
  const bands = calcBollinger(closes, 20, 2);
  const rsiSeries = calcRSI(closes, 14);
  const macdSeries = calcMACD(closes);
  const offset = candles.length - visible.length;
  const visibleRsi = rsiSeries.slice(offset);
  const visibleMacd = { line: macdSeries.line.slice(offset), signal: macdSeries.signal.slice(offset), histogram: macdSeries.histogram.slice(offset) };
  const levels = detectSupportResistance(candles.slice(-180));
  const swings = detectSwingPoints(visible);
  const trendlines = buildTrendlines(swings);
  const structure = detectMarketStructure(visible, swings);
  const visibleBands = bands.slice(offset), visibleEma20 = ema20.slice(offset);
  const visibleEma50 = ema50.slice(offset), visibleEma200 = ema200.slice(offset);
  const overlayValues = [
    ...(show.ema9 ? ema9.slice(offset) : []), ...(show.ema21 ? ema21.slice(offset) : []), ...(show.ema20 ? visibleEma20 : []), ...(show.ema50 ? visibleEma50 : []),
    ...(show.sma20 ? sma20.slice(offset) : []), ...(show.sma50 ? sma50.slice(offset) : []), ...(show.sma200 ? sma200.slice(offset) : []),
    ...(show.ema200 ? visibleEma200 : []), ...(show.bb ? visibleBands.flatMap(b => b ? [b.upper,b.middle,b.lower] : []) : []),
    ...(show.levels ? levels.map(level => level.price) : []),
    ...(show.trendlines ? trendlines.flatMap(line => [line.start.price, line.end.price]) : []),
    ...(show.structure && structure.event ? [structure.event.level] : [])
  ].filter(v => v != null && Number.isFinite(v));
  const highest = Math.max(...visible.map(c => Number(c.high)), ...overlayValues);
  const lowest = Math.min(...visible.map(c => Number(c.low)), ...overlayValues);
  const padding = (highest - lowest) * 0.08 || Math.abs(highest) * 0.001 || 0.001;
  const max = highest + padding, min = lowest - padding;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const y = price => top + ((max - Number(price)) / (max - min)) * plotHeight;
  const step = plotWidth / visible.length;
  const xAt = i => left + i * step + step / 2;
  const candleWidth = Math.max(2, Math.min(9, step * 0.65));
  const decimals = symbol === 'USDJPY' ? 3 : symbol === 'BTCUSD' ? 1 : symbol === 'XAUUSD' ? 2 : 5;
  const makePath = values => values.map((v, i) => v == null || !Number.isFinite(v) ? null : `${i === 0 || values[i - 1] == null ? 'M' : 'L'} ${xAt(i)} ${y(v)}`).filter(Boolean).join(' ');
  const bandPath = key => visibleBands.map((b, i) => {
    const v = b?.[key];
    return v == null || !Number.isFinite(v) ? null : `${i === 0 || !visibleBands[i - 1]?.[key] ? 'M' : 'L'} ${xAt(i)} ${y(v)}`;
  }).filter(Boolean).join(' ');
  const setOverlay = key => setShow(old => ({ ...old, [key]: !old[key] }));
  const panelPath = (values, panelY, panelHeight, panelMin, panelMax) => values.map((v,i) => v == null || !Number.isFinite(v) ? null : `${i === 0 || values[i - 1] == null ? 'M' : 'L'} ${xAt(i)} ${panelY + ((panelMax - v) / (panelMax - panelMin)) * panelHeight}`).filter(Boolean).join(' ');
  const control = (key, label, color) => <label key={key} style={{display:'inline-flex',alignItems:'center',gap:5,fontSize:10,color,cursor:'pointer'}}><input type="checkbox" checked={show[key]} onChange={() => setOverlay(key)} />{label}</label>;

  return <div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',gap:7}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
      <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
        {control('ema9','EMA 9','#fb923c')}{control('ema21','EMA 21','#f472b6')}{control('ema20','EMA 20','#e879f9')}{control('ema50','EMA 50','#38bdf8')}
        {control('ema200','EMA 200','#f59e0b')}{control('sma20','SMA 20','#a3e635')}{control('sma50','SMA 50','#22d3ee')}{control('sma200','SMA 200','#facc15')}{control('bb','Bollinger','#a78bfa')}{control('levels','S/R levels','#fbbf24')}{control('trendlines','Trendlines','#c4b5fd')}{control('structure','BOS / CHoCH','#facc15')}{control('rsi','RSI panel','#c084fc')}{control('macd','MACD panel','#38bdf8')}
      </div>
      <div style={{display:'flex',alignItems:'center',gap:5}}>
        <button className="period-btn" onClick={() => {setVisibleCount(n => Math.max(20,n-20));setPointer(null);}} title="Zoom in">＋</button>
        <button className="period-btn" onClick={() => {setVisibleCount(n => Math.min(candles.length,n+20));setPointer(null);}} title="Zoom out">－</button>
        <button className="period-btn" onClick={() => {setVisibleCount(100);setPointer(null);}}>Reset</button>
      </div>
    </div>
    <div style={{flex:'1 1 310px',minHeight:260,position:'relative'}}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" preserveAspectRatio="none" role="img" aria-label={`${symbol} candlestick chart with technical overlays`}
        onMouseMove={e => { const rect=e.currentTarget.getBoundingClientRect(); const ratio=(e.clientX-rect.left)/rect.width; const index=Math.max(0,Math.min(visible.length-1,Math.floor(((ratio*width)-left)/plotWidth*visible.length))); const py=(e.clientY-rect.top)/rect.height*height; setPointer({index,py}); }}
        onMouseLeave={() => setPointer(null)}>
        {[0,1,2,3,4].map(i => { const value=max-((max-min)*i/4), py=top+(plotHeight*i/4); return <g key={i}><line x1={left} x2={width-right} y1={py} y2={py} stroke="#26364e" strokeDasharray="4 4"/><text x={left-8} y={py+4} fill="#8290a8" fontSize="12" textAnchor="end">{value.toFixed(decimals)}</text></g>; })}
        {show.bb && <><path d={bandPath('upper')} fill="none" stroke="#a78bfa" strokeWidth="1.4" strokeDasharray="5 4" opacity="0.9"/><path d={bandPath('middle')} fill="none" stroke="#a78bfa" strokeWidth="1" opacity="0.55"/><path d={bandPath('lower')} fill="none" stroke="#a78bfa" strokeWidth="1.4" strokeDasharray="5 4" opacity="0.9"/></>}
         {show.ema9 && <path d={makePath(ema9.slice(offset))} fill="none" stroke="#fb923c" strokeWidth="1.5"/>}
        {show.ema21 && <path d={makePath(ema21.slice(offset))} fill="none" stroke="#f472b6" strokeWidth="1.7"/>}
        {show.sma20 && <path d={makePath(sma20.slice(offset))} fill="none" stroke="#a3e635" strokeWidth="1.4"/>}
        {show.sma50 && <path d={makePath(sma50.slice(offset))} fill="none" stroke="#22d3ee" strokeWidth="1.4"/>}
        {show.sma200 && <path d={makePath(sma200.slice(offset))} fill="none" stroke="#facc15" strokeWidth="1.4"/>}
        {show.ema200 && <path d={makePath(visibleEma200)} fill="none" stroke="#f59e0b" strokeWidth="2"/>}
        {show.ema50 && <path d={makePath(visibleEma50)} fill="none" stroke="#38bdf8" strokeWidth="1.8"/>}
        {show.ema20 && <path d={makePath(visibleEma20)} fill="none" stroke="#f472b6" strokeWidth="1.8"/>}
        {show.levels && levels.map((level,i) => <g key={`level-${i}`}><line x1={left} x2={width-right} y1={y(level.price)} y2={y(level.price)} stroke={level.type==='Resistance'?'#fb7185':'#34d399'} strokeWidth="1.5" strokeDasharray="7 4" opacity="0.9"/><text x={width-right-4} y={y(level.price)-4} textAnchor="end" fill={level.type==='Resistance'?'#fb7185':'#34d399'} fontSize="11">{level.type} {level.price.toFixed(decimals)}</text></g>)}
        {show.trendlines && trendlines.map((line,i) => { const x1=xAt(line.start.index), x2=xAt(line.end.index); return <g key={`trend-${i}`}><line x1={x1} y1={y(line.start.price)} x2={x2} y2={y(line.end.price)} stroke={line.type==='Uptrend'?'#34d399':'#fb7185'} strokeWidth="2" strokeDasharray="8 4"/><text x={x2} y={y(line.end.price)-7} fill={line.type==='Uptrend'?'#34d399':'#fb7185'} fontSize="10" textAnchor="end">{line.type} line</text></g>; })}
        {show.structure && structure.event && <g><line x1={left} x2={width-right} y1={y(structure.event.level)} y2={y(structure.event.level)} stroke="#facc15" strokeWidth="1.5" strokeDasharray="3 5"/><rect x={width-right-100} y={Math.max(top+4,y(structure.event.level)-24)} width="96" height="19" rx="4" fill="#30270c" stroke="#facc15"/><text x={width-right-52} y={Math.max(top+17,y(structure.event.level)-11)} textAnchor="middle" fill="#facc15" fontSize="10">{structure.event.label}</text></g>}
        {visible.map((c,i) => { const x=xAt(i), bullish=Number(c.close)>=Number(c.open), color=bullish?'#13c99b':'#fb7185'; const bodyTop=Math.min(y(c.open),y(c.close)), bodyHeight=Math.max(1,Math.abs(y(c.open)-y(c.close))); return <g key={`${c.time}-${i}`}><line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} stroke={color} strokeWidth="1.5"/><rect x={x-candleWidth/2} y={bodyTop} width={candleWidth} height={bodyHeight} fill={color} stroke={color}/></g>; })}
        {pointer && (() => {const c=visible[pointer.index], x=xAt(pointer.index), py=Math.max(top,Math.min(height-bottom,pointer.py));return <g><line x1={x} x2={x} y1={top} y2={height-bottom} stroke="#dbeafe" strokeDasharray="4 4" opacity="0.75"/><line x1={left} x2={width-right} y1={py} y2={py} stroke="#dbeafe" strokeDasharray="4 4" opacity="0.75"/><rect x={Math.min(width-215,Math.max(left,x-95))} y={top+5} width="205" height="43" rx="5" fill="#0b1728" stroke="#52647e"/><text x={Math.min(width-205,Math.max(left+10,x-85))} y={top+21} fill="#e2e8f0" fontSize="11">{c.time}</text><text x={Math.min(width-205,Math.max(left+10,x-85))} y={top+38} fill="#20d6a1" fontSize="11">O {Number(c.open).toFixed(decimals)}  H {Number(c.high).toFixed(decimals)}  L {Number(c.low).toFixed(decimals)}  C {Number(c.close).toFixed(decimals)}</text></g>;})()}
        <text x={left} y={height-8} fill="#8290a8" fontSize="11">{visible[0]?.time || ''}</text>
        <text x={width-right} y={height-8} fill="#8290a8" fontSize="11" textAnchor="end">{visible[visible.length-1]?.time || ''}</text>
      </svg>
    </div>
    {show.rsi && <div style={{flex:'0 0 112px',minHeight:112,borderTop:'1px solid #26364e',paddingTop:4}}>
      <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:'#c4b5fd',padding:'0 8px 2px'}}><strong>RSI (14)</strong><span>{visibleRsi.filter(v=>v!=null).at(-1)?.toFixed(2) ?? 'Waiting for sufficient candles'}</span></div>
      <svg viewBox={`0 0 ${width} 92`} width="100%" height="88" preserveAspectRatio="none" role="img" aria-label={`${symbol} RSI 14 indicator`}>
        {[30,50,70].map(level=>{const py=8+((100-level)/100)*65;return <g key={level}><line x1={left} x2={width-right} y1={py} y2={py} stroke={level===50?'#334155':'#64748b'} strokeDasharray={level===50?'2 5':'5 4'} opacity="0.8"/><text x={left-8} y={py+3} fill="#8290a8" fontSize="10" textAnchor="end">{level}</text></g>;})}
        <path d={panelPath(visibleRsi,8,65,0,100)} fill="none" stroke="#c084fc" strokeWidth="2"/>
        <text x={left} y="88" fill="#8290a8" fontSize="9">{visible[0]?.time || ''}</text><text x={width-right} y="88" fill="#8290a8" fontSize="9" textAnchor="end">{visible.at(-1)?.time || ''}</text>
      </svg>
    </div>}
    {show.macd && <div style={{flex:'0 0 125px',minHeight:125,borderTop:'1px solid #26364e',paddingTop:4}}>
      <div style={{display:'flex',justifyContent:'space-between',fontSize:10,padding:'0 8px 2px'}}><strong style={{color:'#38bdf8'}}>MACD (12, 26, 9)</strong><span style={{color:'#8290a8'}}>MACD <b style={{color:'#38bdf8'}}>{visibleMacd.line.filter(v=>v!=null).at(-1)?.toFixed(6) ?? '—'}</b> · Signal <b style={{color:'#f59e0b'}}>{visibleMacd.signal.filter(v=>v!=null).at(-1)?.toFixed(6) ?? '—'}</b></span></div>
      {(() => {const all=[...visibleMacd.line,...visibleMacd.signal,...visibleMacd.histogram].filter(v=>v!=null&&Number.isFinite(v));const bound=Math.max(...all.map(Math.abs),1e-8)*1.15;const py=v=>8+((bound-v)/(2*bound))*78;const zero=py(0);return <svg viewBox={`0 0 ${width} 92`} width="100%" height="96" preserveAspectRatio="none" role="img" aria-label={`${symbol} MACD line, signal and histogram`}>
        <line x1={left} x2={width-right} y1={zero} y2={zero} stroke="#64748b" strokeDasharray="4 4"/>
        {visibleMacd.histogram.map((v,i)=>v==null?null:<rect key={`hist-${i}`} x={xAt(i)-Math.max(1,candleWidth/2)} y={Math.min(zero,py(v))} width={Math.max(1,candleWidth)} height={Math.max(1,Math.abs(zero-py(v)))} fill={v>=0?'#13c99b':'#fb7185'} opacity="0.7"/>)}
        <path d={panelPath(visibleMacd.line,8,78,-bound,bound)} fill="none" stroke="#38bdf8" strokeWidth="1.8"/><path d={panelPath(visibleMacd.signal,8,78,-bound,bound)} fill="none" stroke="#f59e0b" strokeWidth="1.6"/>
        <text x={left} y="90" fill="#8290a8" fontSize="9">{visible[0]?.time || ''}</text><text x={width-right} y="90" fill="#8290a8" fontSize="9" textAnchor="end">{visible.at(-1)?.time || ''}</text>
      </svg>;})()}
    </div>}
    <div className="muted">Showing {visible.length} of {candles.length} candles · Hover over chart for OHLC crosshair · use + / − to zoom. {structure.event ? `Latest structure: ${structure.event.label} at ${structure.event.level.toFixed(decimals)}.` : 'No confirmed BOS/CHoCH break in the visible window.'}</div>
  </div>;
}


// Confirmed swing points use three candles on each side to reduce noisy pivots.
function detectSwingPoints(candles, strength=3) {
  const highs=[], lows=[];
  if (!Array.isArray(candles) || !Number.isInteger(strength) || strength < 1) return {highs,lows};
  for(let i=strength;i<candles.length-strength;i++) {
    const h=Number(candles[i]?.high), l=Number(candles[i]?.low);
    if (!Number.isFinite(h) || !Number.isFinite(l)) continue;
    const window=candles.slice(i-strength,i+strength+1);
    // Strict comparison on the left and inclusive on the right collapses
    // equal-high/equal-low plateaus into one deterministic pivot.
    if(window.every((c,j)=>j===strength || (j<strength ? h>Number(c?.high) : h>=Number(c?.high)))) highs.push({index:i,price:h,confirmationIndex:i+strength});
    if(window.every((c,j)=>j===strength || (j<strength ? l<Number(c?.low) : l<=Number(c?.low)))) lows.push({index:i,price:l,confirmationIndex:i+strength});
  }
  return {highs,lows};
}

// Draws simple lines through the two latest confirmed swing lows/highs.
function buildTrendlines(swings) {
  const lines=[];
  if(swings.lows.length>=2) {
    const pair=swings.lows.slice(-2);
    if(pair[1].index>pair[0].index) lines.push({type:'Uptrend',start:pair[0],end:pair[1]});
  }
  if(swings.highs.length>=2) {
    const pair=swings.highs.slice(-2);
    if(pair[1].index>pair[0].index) lines.push({type:'Downtrend',start:pair[0],end:pair[1]});
  }
  return lines;
}

// Flags a close beyond the latest confirmed swing. BOS follows the prior break direction;
// CHoCH marks a break in the opposite direction. This is a price-action heuristic.
function detectMarketStructure(candles, swings, strength=3) {
  if(!Array.isArray(candles) || candles.length<15 || !swings?.highs?.length || !swings?.lows?.length) return {event:null,direction:0,events:[]};
  let direction=0, lastEvent=null;
  const events=[];
  let highCursor=0, lowCursor=0, activeHigh=null, activeLow=null;
  for(let i=0;i<candles.length;i++) {
    // A pivot is usable only after all right-hand confirmation candles have closed.
    while(highCursor<swings.highs.length && (swings.highs[highCursor].confirmationIndex ?? swings.highs[highCursor].index+strength)<=i) activeHigh=swings.highs[highCursor++];
    while(lowCursor<swings.lows.length && (swings.lows[lowCursor].confirmationIndex ?? swings.lows[lowCursor].index+strength)<=i) activeLow=swings.lows[lowCursor++];
    const close=Number(candles[i].close);
    if (!Number.isFinite(close)) continue;
    if(activeHigh && close>activeHigh.price && (!lastEvent || lastEvent.level!==activeHigh.price || lastEvent.direction!==1)) {
      const label=direction===-1?'Bullish CHoCH':'Bullish BOS';
      lastEvent={label,level:activeHigh.price,direction:1,index:i}; events.push(lastEvent); direction=1;
      activeHigh=null;
    } else if(activeLow && close<activeLow.price && (!lastEvent || lastEvent.level!==activeLow.price || lastEvent.direction!==-1)) {
      const label=direction===1?'Bearish CHoCH':'Bearish BOS';
      lastEvent={label,level:activeLow.price,direction:-1,index:i}; events.push(lastEvent); direction=-1;
      activeLow=null;
    }
  }
  return {event:lastEvent,direction,events};
}

// Identify repeated swing highs/lows and group nearby prices into practical chart levels.
function detectSupportResistance(candles) {
  if (!candles || candles.length < 12) return [];
  const pivots = [];
  const leftRight = 3;
  for (let i = leftRight; i < candles.length - leftRight; i++) {
    const high = Number(candles[i].high), low = Number(candles[i].low);
    const window = candles.slice(i-leftRight, i+leftRight+1);
    if (window.every((c,j) => j===leftRight || high >= Number(c.high))) pivots.push({price:high,type:'Resistance'});
    if (window.every((c,j) => j===leftRight || low <= Number(c.low))) pivots.push({price:low,type:'Support'});
  }
  const current = Number(candles[candles.length-1].close);
  const tolerance = Math.max(Math.abs(current)*0.0012, 0.00001);
  const groups = [];
  pivots.forEach(p => {
    let group = groups.find(g => g.type===p.type && Math.abs(g.price-p.price)<=tolerance);
    if (!group) groups.push({price:p.price,type:p.type,touches:1,total:p.price});
    else { group.touches++; group.total+=p.price; group.price=group.total/group.touches; }
  });
  return groups.filter(g=>g.touches>=2).map(g=>({...g,price:g.total/g.touches}))
    .sort((a,b)=>b.touches-a.touches)
    .filter(g=>g.type==='Support'?g.price<current:g.price>current)
    .slice(0,3);
}

// Phase 3 market-intelligence helpers. These are transparent candle-based heuristics,
// not claims of institutional order-flow or exchange-level volume data.
function detectOrderBlock(candles, atrValue) {
  if (!Array.isArray(candles) || candles.length < 12 || !Number.isFinite(atrValue) || atrValue <= 0) return null;
  const end = candles.length - 1;
  const current = candles[end];
  const body = Math.abs(Number(current.close) - Number(current.open));
  const range = Math.max(Number(current.high) - Number(current.low), 1e-12);
  const displacement = body >= atrValue * 1.1 && body / range >= 0.6;
  if (!displacement) return null;
  const bullish = Number(current.close) > Number(current.open);
  for (let i = end - 1; i >= Math.max(0, end - 8); i--) {
    const c = candles[i];
    const opposite = bullish
      ? Number(c.close) < Number(c.open)
      : Number(c.close) > Number(c.open);
    if (opposite) {
      return {
        direction: bullish ? 1 : -1,
        low: Math.min(Number(c.open), Number(c.close)),
        high: Math.max(Number(c.open), Number(c.close)),
        index: i,
        label: bullish ? 'Bullish order-block candidate' : 'Bearish order-block candidate',
        detail: `Last opposing candle before a displacement candle (${(body / atrValue).toFixed(2)} ATR body).`
      };
    }
  }
  return null;
}

function detectPremiumDiscount(candles, lookback=50) {
  if (!Array.isArray(candles) || candles.length < 10) return null;
  const sample = candles.slice(-lookback);
  const high = Math.max(...sample.map(c => Number(c.high)));
  const low = Math.min(...sample.map(c => Number(c.low)));
  const price = Number(sample.at(-1).close);
  if (!Number.isFinite(high) || !Number.isFinite(low) || high <= low) return null;
  const equilibrium = (high + low) / 2;
  const position = (price - low) / (high - low);
  return {
    high, low, equilibrium, position,
    zone: position < 0.45 ? 'Discount' : position > 0.55 ? 'Premium' : 'Equilibrium',
    detail: `50-candle range ${low}–${high}; equilibrium ${equilibrium}.`
  };
}

function detectDisplacement(candles, atrValue) {
  if (!Array.isArray(candles) || candles.length < 2 || !Number.isFinite(atrValue) || atrValue <= 0) return null;
  const c = candles.at(-1);
  const open = Number(c.open), close = Number(c.close), high = Number(c.high), low = Number(c.low);
  const body = Math.abs(close - open), range = Math.max(high - low, 1e-12);
  const bodyAtr = body / atrValue;
  const closeLocation = (close - low) / range;
  if (bodyAtr < 1.2) return null;
  if (close > open && closeLocation >= 0.75) return { direction: 1, bodyAtr, label: 'Bullish displacement', detail: `Bullish candle body is ${bodyAtr.toFixed(2)} ATR and closes near its high.` };
  if (close < open && closeLocation <= 0.25) return { direction: -1, bodyAtr, label: 'Bearish displacement', detail: `Bearish candle body is ${bodyAtr.toFixed(2)} ATR and closes near its low.` };
  return null;
}

function detectWyckoffEvent(candles, lookback=20) {
  if (!Array.isArray(candles) || candles.length < lookback + 1) return null;
  const current = candles.at(-1);
  const prior = candles.slice(-(lookback + 1), -1);
  const rangeHigh = Math.max(...prior.map(c => Number(c.high)));
  const rangeLow = Math.min(...prior.map(c => Number(c.low)));
  const high = Number(current.high), low = Number(current.low), close = Number(current.close);
  if (low < rangeLow && close > rangeLow) return { direction: 1, label: 'Potential Wyckoff spring', detail: 'Price traded below the prior range low and closed back inside the range.' };
  if (high > rangeHigh && close < rangeHigh) return { direction: -1, label: 'Potential Wyckoff upthrust', detail: 'Price traded above the prior range high and closed back inside the range.' };
  return null;
}

// ---------------- Technical indicator calculations ----------------
const average = values =>
  values.length && values.every(Number.isFinite)
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;

function calcSMA(values, period) {
  const out = Array(values.length).fill(null);

  if (!Number.isInteger(period) || period < 1) return out;

  let sum = 0;
  let validCount = 0;

  for (let i = 0; i < values.length; i++) {
    const value = Number(values[i]);

    if (Number.isFinite(value)) {
      sum += value;
      validCount++;
    }

    if (i >= period) {
      const oldValue = Number(values[i - period]);

      if (Number.isFinite(oldValue)) {
        sum -= oldValue;
        validCount--;
      }
    }

    if (i >= period - 1 && validCount === period) {
      out[i] = sum / period;
    }
  }

  return out;
}
function calcEMA(values, period) {
  if (values.length < period) return [];
  const k=2/(period+1), out=[];
  let prev=average(values.slice(0,period));
  out[period-1]=prev;
  for(let i=period;i<values.length;i++){ prev=values[i]*k+prev*(1-k); out[i]=prev; }
  return out;
}
function calcRSI(values, period = 14) {
  const out = Array(values.length).fill(null);

  if (!Number.isInteger(period) || period < 1) return out;

  let gains = 0;
  let losses = 0;
  let validChanges = 0;

  for (let i = 1; i < values.length; i++) {
    const current = Number(values[i]);
    const previous = Number(values[i - 1]);

    if (!Number.isFinite(current) || !Number.isFinite(previous)) {
      gains = 0;
      losses = 0;
      validChanges = 0;
      continue;
    }

    const change = current - previous;

    if (validChanges < period) {
      gains += Math.max(change, 0);
      losses += Math.max(-change, 0);
      validChanges++;

      if (validChanges === period) {
        const avgGain = gains / period;
        const avgLoss = losses / period;

        out[i] = avgGain === 0 && avgLoss === 0
          ? 50
          : avgLoss === 0
            ? 100
            : avgGain === 0
              ? 0
              : 100 - 100 / (1 + avgGain / avgLoss);

        gains = avgGain;
        losses = avgLoss;
      }

      continue;
    }

    gains = (gains * (period - 1) + Math.max(change, 0)) / period;
    losses = (losses * (period - 1) + Math.max(-change, 0)) / period;

    out[i] = gains === 0 && losses === 0
      ? 50
      : losses === 0
        ? 100
        : gains === 0
          ? 0
          : 100 - 100 / (1 + gains / losses);
  }

  return out;
}
function calcMACD(values, fast=12, slow=26, signal=9){
  const f=calcEMA(values,fast),s=calcEMA(values,slow),line=values.map((_,i)=>f[i]!=null&&s[i]!=null?f[i]-s[i]:null);
  const compact=line.filter(v=>v!=null), sigCompact=calcEMA(compact,signal), sig=Array(values.length).fill(null);let j=0;
  line.forEach((v,i)=>{if(v!=null){sig[i]=sigCompact[j];j++;}});
  return {line,signal:sig,histogram:line.map((v,i)=>v!=null&&sig[i]!=null?v-sig[i]:null)};
}
function calcBollinger(values,period=20,mult=2){return values.map((_,i)=>{if(i<period-1)return null;const a=values.slice(i-period+1,i+1),m=average(a),sd=Math.sqrt(average(a.map(v=>(v-m)**2)));return {middle:m,upper:m+mult*sd,lower:m-mult*sd};});}
function calcATR(candles, period = 14) {
  const out = Array(candles.length).fill(null);

  if (!Number.isInteger(period) || period < 1) return out;

  const validOHLC = c =>
    c &&
    Number.isFinite(Number(c.high)) &&
    Number.isFinite(Number(c.low)) &&
    Number.isFinite(Number(c.close)) &&
    Number(c.high) >= Number(c.low);

  const tr = candles.map((c, i) => {
    if (!validOHLC(c)) return null;

    const high = Number(c.high);
    const low = Number(c.low);

    if (i === 0) return high - low;

    const previous = candles[i - 1];

    if (!validOHLC(previous)) return null;

    const previousClose = Number(previous.close);

    return Math.max(
      high - low,
      Math.abs(high - previousClose),
      Math.abs(low - previousClose)
    );
  });

  let sum = 0;
  let count = 0;
  let previousATR = null;

  for (let i = 0; i < tr.length; i++) {
    if (tr[i] === null || !Number.isFinite(tr[i])) {
      sum = 0;
      count = 0;
      previousATR = null;
      continue;
    }

    if (previousATR === null) {
      sum += tr[i];
      count++;

      if (count === period) {
        previousATR = sum / period;
        out[i] = previousATR;
      }
    } else {
      previousATR =
        (previousATR * (period - 1) + tr[i]) / period;

      out[i] = previousATR;
    }
  }

  return out;
}
  function calcADX(candles, period = 14) {
  const n = candles.length;
  const adx = Array(n).fill(null);

  if (!Number.isInteger(period) || period < 2 || n < period * 2) {
    return adx;
  }

  const validOHLC = c =>
    c &&
    Number.isFinite(Number(c.high)) &&
    Number.isFinite(Number(c.low)) &&
    Number.isFinite(Number(c.close)) &&
    Number(c.high) >= Number(c.low);

  const tr = Array(n).fill(null);
  const pdm = Array(n).fill(null);
  const mdm = Array(n).fill(null);

  for (let i = 1; i < n; i++) {
    const current = candles[i];
    const previous = candles[i - 1];

    if (!validOHLC(current) || !validOHLC(previous)) continue;

    const high = Number(current.high);
    const low = Number(current.low);
    const prevHigh = Number(previous.high);
    const prevLow = Number(previous.low);
    const prevClose = Number(previous.close);

    const upMove = high - prevHigh;
    const downMove = prevLow - low;

    tr[i] = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );

    pdm[i] = upMove > downMove && upMove > 0 ? upMove : 0;
    mdm[i] = downMove > upMove && downMove > 0 ? downMove : 0;
  }

  function wilderSmooth(values) {
    const result = Array(n).fill(null);
    let sum = 0;
    let count = 0;
    let previous = null;

    for (let i = 0; i < n; i++) {
      const value = values[i];

      if (!Number.isFinite(value)) {
        sum = 0;
        count = 0;
        previous = null;
        continue;
      }

      if (previous === null) {
        sum += value;
        count++;

        if (count === period) {
          previous = sum;
          result[i] = previous;
        }
      } else {
        previous = previous - previous / period + value;
        result[i] = previous;
      }
    }

    return result;
  }

  const smoothTR = wilderSmooth(tr);
  const smoothPDM = wilderSmooth(pdm);
  const smoothMDM = wilderSmooth(mdm);

  const dx = Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    if (
      smoothTR[i] === null ||
      smoothTR[i] <= 0 ||
      smoothPDM[i] === null ||
      smoothMDM[i] === null
    ) continue;

    const plusDI = 100 * smoothPDM[i] / smoothTR[i];
    const minusDI = 100 * smoothMDM[i] / smoothTR[i];

    const denominator = plusDI + minusDI;

    dx[i] = denominator === 0
      ? 0
      : 100 * Math.abs(plusDI - minusDI) / denominator;
  }

  return wilderSmooth(dx);
}
function calcStochastic(candles, kPeriod = 14, dPeriod = 3) {
  const n = candles.length;

  const k = Array(n).fill(null);
  const d = Array(n).fill(null);

  if (
    !Number.isInteger(kPeriod) || kPeriod < 1 ||
    !Number.isInteger(dPeriod) || dPeriod < 1
  ) {
    return { k, d };
  }

  const validOHLC = c =>
    c &&
    Number.isFinite(Number(c.high)) &&
    Number.isFinite(Number(c.low)) &&
    Number.isFinite(Number(c.close)) &&
    Number(c.high) >= Number(c.low);

  for (let i = kPeriod - 1; i < n; i++) {
    const window = candles.slice(i - kPeriod + 1, i + 1);

    if (!window.every(validOHLC)) continue;

    const highest = Math.max(...window.map(c => Number(c.high)));
    const lowest = Math.min(...window.map(c => Number(c.low)));
    const close = Number(candles[i].close);

    k[i] = highest === lowest
      ? 50
      : ((close - lowest) / (highest - lowest)) * 100;
  }

  for (let i = 0; i < n; i++) {
    if (i < dPeriod - 1) continue;

    const window = k.slice(i - dPeriod + 1, i + 1);

    if (window.every(Number.isFinite)) {
      d[i] = average(window);
    }
  }

  return { k, d };
}
function buildIndicators(candles, periods){const closes=candles.map(c=>Number(c.close));return {emaFast:calcEMA(closes,periods.emaFast),emaSlow:calcEMA(closes,periods.emaSlow),emaLong:calcEMA(closes,periods.emaLong),sma20:calcSMA(closes,20),sma50:calcSMA(closes,50),sma200:calcSMA(closes,200),rsi:calcRSI(closes,periods.rsi),macd:calcMACD(closes),bb:calcBollinger(closes,periods.bb,2),atr:calcATR(candles,periods.atr),adx:calcADX(candles,periods.adx),stoch:calcStochastic(candles)};}
function IndicatorSuite({candles,symbol}){
  const [enabled,setEnabled]=useState({emaFast:true,emaSlow:true,emaLong:false,sma20:true,sma50:true,sma200:false,rsi:true,macd:true,bb:true,atr:true,adx:true,stoch:true,bbPosition:true});
  const [periods,setPeriods]=useState({emaFast:9,emaSlow:21,emaLong:200,rsi:14,bb:20,atr:14,adx:14});
  const [showSettings,setShowSettings]=useState(false);
  const candleAudit=useMemo(()=>{
    const rows=Array.isArray(candles)?candles:[];
    let invalidOHLC=0, duplicateTimes=0, outOfOrder=0;
    const seen=new Set(); let previous=-Infinity;
    for(const c of rows){
      const o=Number(c?.open),h=Number(c?.high),l=Number(c?.low),cl=Number(c?.close);
      if(![o,h,l,cl].every(Number.isFinite)||h<Math.max(o,cl,l)||l>Math.min(o,cl,h)) invalidOHLC++;
      const raw=c?.time??c?.datetime??c?.timestamp;
      const t=typeof raw==='number'?(raw<1e12?raw*1000:raw):Date.parse(raw);
      if(Number.isFinite(t)){if(seen.has(t))duplicateTimes++;seen.add(t);if(t<previous)outOfOrder++;previous=t;}
    }
    const clean=rows.length>0&&invalidOHLC===0&&duplicateTimes===0&&outOfOrder===0;
    return {clean,invalidOHLC,duplicateTimes,outOfOrder,count:rows.length};
  },[candles]);
  const data=useMemo(()=>buildIndicators(candles,periods),[candles,periods]);
  const last=arr=>{for(let i=arr.length-1;i>=0;i--)if(arr[i]!=null)return arr[i];return null;};
  const close=Number(candles.at(-1)?.close), ef=last(data.emaFast),es=last(data.emaSlow),el=last(data.emaLong),s20=last(data.sma20),s50=last(data.sma50),s200=last(data.sma200),r=last(data.rsi),m=last(data.macd.line),ms=last(data.macd.signal),a=last(data.adx),atr=last(data.atr),sk=last(data.stoch.k),sd=last(data.stoch.d),bb=last(data.bb);
  const votes=[ef!=null&&es!=null?(ef>es?1:-1):0,m!=null&&ms!=null?(m>ms?1:-1):0,r!=null?(r>55?1:r<45?-1:0):0,el!=null?(close>el?1:-1):0];const score=votes.reduce((x,y)=>x+y,0);const bias=score>=2?'BULLISH':score<=-2?'BEARISH':'MIXED';
  const fmt=(v,d=5,required=0)=>v==null||!Number.isFinite(v)?`Insufficient data (need ${required || 'more'} candles; received ${candles.length})`:v.toFixed(d);
  const toggle=(key,label,desc,value)=> <div className="signal" key={key}><span><label style={{display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" checked={!!enabled[key]} onChange={e=>setEnabled(p=>({...p,[key]:e.target.checked}))}/><span>{label}</span></label><small className="muted" style={{display:'block',marginLeft:23}}>{desc}</small></span><strong>{enabled[key] ? value : 'Hidden'}</strong></div>;
  return <div className="card" style={{marginTop:18}}>
    <div className="card-heading"><div><h3>Technical Indicators</h3><div className="muted">Calculated from {candles.length} fetched {symbol} candles · latest candle values</div><div className="muted" style={{marginTop:5,color:candleAudit.clean?"#21d6a0":"#fbbf24"}}>CANDLE DATA CHECK: {candleAudit.clean?"PASS":"REVIEW"} · {candleAudit.invalidOHLC} invalid OHLC · {candleAudit.duplicateTimes} duplicate timestamps · {candleAudit.outOfOrder} out-of-order rows</div></div><button className="period-btn" onClick={()=>setShowSettings(v=>!v)}>{showSettings?'Hide settings':'Indicator settings'}</button></div>
    <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap',marginBottom:12}}><span className="tag" style={{background:bias==='BULLISH'?'#153c36':bias==='BEARISH'?'#492532':'#3b3016',color:bias==='BULLISH'?'#21d6a0':bias==='BEARISH'?'#fb7185':'#fbbf24'}}>TECHNICAL BIAS: {bias}</span><span className="muted">Directional score: {score>0?'+':''}{score} / 4 · Not a trade instruction</span></div>
    {showSettings&&<div className="order-grid" style={{marginBottom:14}}>{[['emaFast','EMA fast'],['emaSlow','EMA slow'],['emaLong','EMA long'],['rsi','RSI period'],['bb','Bollinger period'],['atr','ATR period'],['adx','ADX period']].map(([key,label])=><div className="field" key={key}><label>{label}</label><input type="number" min="2" max="250" value={periods[key]} onChange={e=>setPeriods(p=>({...p,[key]:Math.max(2,Math.min(250,Number(e.target.value)||2))}))}/></div>)}</div>}
    <div className="dashboard-grid" style={{marginBottom:0}}><div>
      {toggle('emaFast',`EMA ${periods.emaFast}`,'Short-term trend average',fmt(ef,symbol==='USDJPY'?3:5,periods.emaFast))}
      {toggle('emaSlow',`EMA ${periods.emaSlow}`,'Medium-term trend average',fmt(es,symbol==='USDJPY'?3:5,periods.emaSlow))}
      {toggle('emaLong',`EMA ${periods.emaLong}`,'Long-term trend filter',fmt(el,symbol==='USDJPY'?3:5,periods.emaLong))}
      {toggle('sma20','SMA 20','Short-term simple moving average',fmt(s20,symbol==='USDJPY'?3:5,20))}
      {toggle('sma50','SMA 50','Medium-term simple moving average',fmt(s50,symbol==='USDJPY'?3:5,50))}
      {toggle('sma200','SMA 200','Long-term simple moving average',fmt(s200,symbol==='USDJPY'?3:5,200))}
      {toggle('rsi',`RSI (${periods.rsi})`,'Above 70 overbought · below 30 oversold',fmt(r,2,periods.rsi+1))}
      {toggle('macd','MACD (12, 26, 9)','Momentum line versus signal',m==null?'Insufficient data':`${m.toFixed(6)} / ${fmt(ms,6)}`)}
    </div><div>
      {toggle('bb',`Bollinger Bands (${periods.bb}, 2)`,'Upper / middle / lower volatility bands',bb?`${bb.upper.toFixed(5)} / ${bb.middle.toFixed(5)} / ${bb.lower.toFixed(5)}`:'Insufficient data')}
      {toggle('atr',`ATR (${periods.atr})`,'Average true range · volatility, not direction',fmt(atr, symbol==='USDJPY'?3:5,periods.atr))}
      {toggle('adx',`ADX (${periods.adx})`,'Below 20 weak · above 25 stronger trend',fmt(a,2,periods.adx*2))}
      {toggle('stoch','Stochastic (14, 3)','%K / %D momentum oscillator',sk==null?'Insufficient data':`${sk.toFixed(2)} / ${fmt(sd,2)}`)}
      {toggle('bbPosition','Price vs Bollinger','Position relative to volatility envelope',bb?(close>bb.upper?'Above upper band':close<bb.lower?'Below lower band':'Inside bands'):'Insufficient data')}
    </div></div>
    <div className="muted" style={{marginTop:14,lineHeight:1.7}}>Interpretation: EMA alignment and MACD compare trend/momentum; RSI and Stochastic indicate momentum extremes; Bollinger Bands describe relative volatility; ATR estimates typical range; ADX estimates trend strength. Signals can conflict and are not guaranteed predictions. Forex volume is not used because the current feed does not provide verified traded volume.</div>
  </div>;
}



function ScreenshotMarketAnalysis({ symbol, timeframe }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [provider, setProvider] = useState('gemini');

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const choose = event => {
    const selected = event.target.files?.[0];
    setError('');
    setResult(null);
    if (!selected) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(selected.type)) {
      setFile(null);
      setPreview('');
      setError('Please choose a PNG, JPEG or WebP chart screenshot.');
      event.target.value = '';
      return;
    }
    if (selected.size > 8 * 1024 * 1024) {
      setFile(null);
      setPreview('');
      setError('Image must be 8 MB or smaller.');
      event.target.value = '';
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const analyze = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setResult(null);

    try {
      // Screenshot analysis is deliberately blocked unless both a valid live
      // quote and enough recent candles are available for cross-checking.
      const [quoteResponse, candleResponse] = await Promise.all([
        fetch(`/api/market?symbol=${encodeURIComponent(symbol)}`),
        fetch(`/api/candles?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(timeframe)}&outputsize=40`)
      ]);
      const [quoteJson, candleJson] = await Promise.all([
        quoteResponse.json().catch(() => ({})),
        candleResponse.json().catch(() => ({}))
      ]);

      const quote = Number(quoteJson?.price);
      if (!quoteResponse.ok || !quoteJson?.ok || !Number.isFinite(quote) || quote <= 0) {
        const providerReason = String(quoteJson?.error || quoteJson?.message || '').trim();
        const providerName = String(quoteJson?.source || quoteJson?.provider || 'configured market provider').trim();
        const httpStatus = `HTTP ${quoteResponse.status}`;
        throw new Error(`Live quote check failed (${httpStatus}${providerName ? ` · ${providerName}` : ''}). ${providerReason || 'No valid positive price was returned.'} Screenshot AI stopped to avoid an unverified market cross-check.`);
      }
      if (!candleResponse.ok || !candleJson?.ok || !Array.isArray(candleJson.candles) || candleJson.candles.length < 5) {
        throw new Error('Recent market candles unavailable. Screenshot AI stopped because live context cannot be confirmed.');
      }

      const quoteTimestamp = quoteJson.timestamp || null;
      const parsedQuoteTime = quoteTimestamp ? Date.parse(quoteTimestamp) : NaN;
      const reportedAge = Number(quoteJson.ageMs);
      const quoteAgeMs = Number.isFinite(reportedAge) && reportedAge >= 0
        ? reportedAge
        : Number.isFinite(parsedQuoteTime)
          ? Math.max(0, Date.now() - parsedQuoteTime)
          : 999999999;

      const liveCandles = candleJson.candles.slice(-40).map(candle => ({
        time: candle.time ?? candle.datetime ?? candle.timestamp ?? null,
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close)
      })).filter(candle =>
        [candle.open, candle.high, candle.low, candle.close].every(Number.isFinite) &&
        candle.open > 0 && candle.high > 0 && candle.low > 0 && candle.close > 0 &&
        candle.high >= candle.low
      );

      if (liveCandles.length < 5) {
        throw new Error('Returned candle data failed validation. Screenshot AI stopped.');
      }

      const liveContext = {
        quote,
        quoteSource: String(quoteJson.source || quoteJson.provider || 'Market API'),
        quoteTimestamp: quoteTimestamp || '',
        quoteAgeMs,
        interval: timeframe,
        candleSource: String(candleJson.source || candleJson.provider || 'Candle API'),
        candleTimestamp: String(candleJson.latestCandleAt || candleJson.timestamp || ''),
        candles: liveCandles
      };

      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          const separator = dataUrl.indexOf(',');
          if (separator < 0 || !dataUrl.slice(separator + 1)) {
            reject(new Error('Unable to read the selected screenshot.'));
            return;
          }
          resolve(dataUrl.slice(separator + 1));
        };
        reader.onerror = () => reject(new Error('Unable to read the selected screenshot.'));
        reader.readAsDataURL(file);
      });

      const response = await fetch('/api/ai/screenshot-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imageData,
          mimeType: file.type,
          symbol,
          timeframe,
          provider,
          liveContext
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok || !payload.analysis) {
        throw new Error(payload.error || `Screenshot analysis failed (HTTP ${response.status}).`);
      }

      setResult({
        ...payload.analysis,
        liveCrossCheck: payload.liveCrossCheck || liveContext,
        provider: payload.provider || provider,
        fallbackFrom: payload.fallbackFrom || null,
        fallbackReason: payload.fallbackReason || null,
        model: payload.model || null
      });
    } catch (analysisError) {
      setError(analysisError?.message ||
        'Unable to analyze screenshot. If Gemini is temporarily unavailable, retry later or select OpenAI only when its API key and billing/quota are configured.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card" style={{ marginTop: 18 }}>
      <div className="card-heading">
        <h3>Screenshot Market Analysis</h3>
        <span className="tag">Vision AI · Advisory only</span>
      </div>
      <p className="muted">
        Upload a clear chart screenshot from MT5, TradingView or another charting platform.
        AI assesses visible structure and returns BUY, SELL or WAIT with reasoning.
        Prices and levels may be approximate if chart labels are unclear.
      </p>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={choose} />
        <label>
          AI Provider
          <select value={provider} onChange={event => {
            setProvider(event.target.value);
            setError('');
            setResult(null);
          }} style={{ marginLeft: 8 }}>
            <option value="gemini">Gemini Vision (default)</option>
            <option value="openai">OpenAI Vision (optional)</option>
          </select>
        </label>
        <span className="muted">Context: {symbol} · {timeframe}</span>
      </div>
      {preview && (
        <img src={preview} alt="Selected chart screenshot" style={{
          display: 'block', maxWidth: '100%', maxHeight: 420, marginTop: 14, borderRadius: 8
        }} />
      )}
      <button className="btn btn-primary" style={{ marginTop: 14 }} disabled={!file || busy} onClick={analyze}>
        {busy ? 'Analyzing chart…' : 'Analyze Screenshot'}
      </button>
      {error && <div className="signal" style={{ marginTop: 12, borderColor: '#ef4444' }}>{error}</div>}
      {result && (
        <div style={{ marginTop: 16 }}>
          {result.fallbackFrom && (
            <div className="signal" style={{ borderColor: '#fbbf24' }}>
              <span>Provider failover</span>
              <strong>{result.fallbackFrom} failed temporarily; analysis completed with {result.provider || 'fallback provider'} ({result.model || 'model unavailable'}).</strong>
              <div className="muted">{result.fallbackReason || 'Fallback provider was used after a temporary upstream error.'}</div>
            </div>
          )}
          <div className="signal">
            <span>AI Direction</span>
            <strong style={{ color: result.direction === 'BUY' ? '#20d6a1' : result.direction === 'SELL' ? '#ef4444' : '#fbbf24' }}>
              {result.direction || 'WAIT'} · {result.confidence ?? '—'}% confidence
            </strong>
          </div>
          <div className="signal"><span>Market read</span><strong>{result.summary || '—'}</strong></div>
          <p>{result.reasoning || 'No additional reasoning was returned.'}</p>
          {result.liveCrossCheck && (
            <div className="signal" style={{ borderColor: '#20d6a1' }}>
              <span>Live market cross-check</span>
              <strong>
                {symbol} {Number(result.liveCrossCheck.quote).toPrecision(7)} · {result.liveCrossCheck.quoteSource || 'Market API'} ·
                {' '}quote age {Math.max(0, Math.round(Number(result.liveCrossCheck.quoteAgeMs || 0) / 1000))}s ·
                {' '}{result.liveCrossCheck.candles?.length || 0} recent candles
              </strong>
              <div className="muted">
                The AI was instructed to reconcile the screenshot with this quote and recent candle context.
                Visual price labels may still be ambiguous.
              </div>
            </div>
          )}
          <div className="signal"><span>Entry</span><strong>{result.entry || 'Not reliably identifiable'}</strong></div>
          <div className="signal"><span>Stop loss</span><strong>{result.stopLoss || 'Not reliably identifiable'}</strong></div>
          <div className="signal"><span>Take profit</span><strong>{result.takeProfit || 'Not reliably identifiable'}</strong></div>
          <div className="signal"><span>Invalidation</span><strong>{result.invalidation || '—'}</strong></div>
          {Array.isArray(result.observations) && (
            <ul>{result.observations.map((observation, index) => <li key={index}>{observation}</li>)}</ul>
          )}
          <div className="muted" style={{ marginTop: 10 }}>
            Provider: {result.provider || provider}{result.model ? ` · Model: ${result.model}` : ''}. Screenshot plus live market-context assessment—not a verified forecast or guaranteed signal.
            Check quote freshness, broker spread and levels before acting. No orders are placed.
          </div>
        </div>
      )}
    </div>
  );
}

function AIAnalysisPanel({ candles, symbol, timeframe }) {
  // Analyse only completed candles. The live chart may continue displaying the
  // forming candle, but it must not influence a forward-validation signal.
  const analysisCandles = useMemo(() => {
    if (!Array.isArray(candles) || candles.length === 0) return [];
    const durationMs = ({
      '1min': 60_000, '5min': 300_000, '15min': 900_000,
      '30min': 1_800_000, '1h': 3_600_000,
      '4h': 14_400_000, '1day': 86_400_000
    })[timeframe];
    if (!durationMs) return candles;
    const latest = candles[candles.length - 1];
    const rawTime = latest?.time ?? latest?.datetime ?? latest?.timestamp;
    const numericTime = typeof rawTime === 'number' || /^\d+(\.\d+)?$/.test(String(rawTime ?? ''));
    const parsedTime = numericTime
      ? Number(rawTime) * (Number(rawTime) < 1e12 ? 1000 : 1)
      : Date.parse(rawTime);
    if (!Number.isFinite(parsedTime)) return candles;
    return Date.now() < parsedTime + durationMs ? candles.slice(0, -1) : candles;
  }, [candles, timeframe]);

  // Phase 5: fetch higher-timeframe candles independently and use their trend
  // alignment as a weighted confirmation input. Failed feeds are excluded.
  const higherTimeframes = useMemo(() => {
    const map = {
      '1min': ['5min', '15min', '1h'],
      '5min': ['15min', '30min', '1h', '4h'],
      '15min': ['30min', '1h', '4h', '1day'],
      '30min': ['1h', '4h', '1day'],
      '1h': ['4h', '1day'],
      '4h': ['1day'],
      '1day': []
    };
    return map[timeframe] || [];
  }, [timeframe]);

  const [mtf, setMtf] = useState({ loading: false, error: '', frames: [] });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    if (!supportedSymbols.includes(symbol) || higherTimeframes.length === 0) {
      setMtf({ loading: false, error: '', frames: [] });
      return () => { active = false; controller.abort(); };
    }

    setMtf({ loading: true, error: '', frames: [] });
    const load = async () => {
      const results = await Promise.allSettled(higherTimeframes.map(async interval => {
        const response = await fetch(
          `/api/candles?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(interval)}&outputsize=240`,
          { signal: controller.signal }
        );
        const payload = await response.json();
        if (!response.ok || !payload.ok || !Array.isArray(payload.candles)) {
          throw new Error(payload.details || payload.error || `${interval} feed unavailable`);
        }
        let rows = payload.candles.filter(c =>
          Number.isFinite(Number(c.close)) && Number(c.close) > 0 &&
          Number.isFinite(Number(c.high)) && Number.isFinite(Number(c.low))
        );
        const frameDurationMs = ({
          '1min': 60_000, '5min': 300_000, '15min': 900_000,
          '30min': 1_800_000, '1h': 3_600_000,
          '4h': 14_400_000, '1day': 86_400_000
        })[interval];
        const latestFrameTime = rows.at(-1)?.time ?? rows.at(-1)?.datetime ?? rows.at(-1)?.timestamp;
        const frameTimeIsNumeric = typeof latestFrameTime === 'number' || /^\d+(\.\d+)?$/.test(String(latestFrameTime ?? ''));
        const latestFrameOpen = frameTimeIsNumeric
          ? Number(latestFrameTime) * (Number(latestFrameTime) < 1e12 ? 1000 : 1)
          : Date.parse(latestFrameTime);
        if (frameDurationMs && Number.isFinite(latestFrameOpen) && Date.now() < latestFrameOpen + frameDurationMs) {
          rows = rows.slice(0, -1);
        }
        const closes = rows.map(c => Number(c.close));
        const ema20 = calcEMA(closes, 20).filter(Number.isFinite).at(-1);
        const ema50 = calcEMA(closes, 50).filter(Number.isFinite).at(-1);
        const rsi = calcRSI(closes, 14).filter(Number.isFinite).at(-1);
        const swings = detectSwingPoints(rows.slice(-180));
        const structureEvent = detectMarketStructure(rows.slice(-180), swings).event;
        const bias = rows.length < 50 || ema20 == null || ema50 == null
          ? 'INSUFFICIENT'
          : ema20 > ema50 ? 'BULLISH' : ema20 < ema50 ? 'BEARISH' : 'MIXED';
        return {
          interval, count: rows.length, bias, rsi,
          structure: structureEvent?.label || 'No recent BOS/CHoCH',
          ready: bias === 'BULLISH' || bias === 'BEARISH'
        };
      }));
      if (!active) return;
      const frames = results.filter(r => r.status === 'fulfilled').map(r => r.value);
      const failures = results.filter(r => r.status === 'rejected');
      setMtf({
        loading: false,
        error: frames.length === 0 && failures.length ? 'Higher-timeframe candle feeds could not be loaded.' : '',
        frames
      });
    };
    load().catch(error => {
      if (active && error?.name !== 'AbortError') {
        setMtf({ loading: false, error: error?.message || 'Higher-timeframe request failed.', frames: [] });
      }
    });
    return () => { active = false; controller.abort(); };
  }, [symbol, higherTimeframes]);

  const mtfSummary = useMemo(() => {
    const usable = mtf.frames.filter(frame => frame.ready);
    const bullish = usable.filter(frame => frame.bias === 'BULLISH').length;
    const bearish = usable.filter(frame => frame.bias === 'BEARISH').length;
    return {
      ready: usable.length, bullish, bearish,
      direction: bullish > bearish ? 'BULLISH' : bearish > bullish ? 'BEARISH' : usable.length ? 'MIXED' : 'UNCONFIRMED'
    };
  }, [mtf.frames]);

  const analysis = useMemo(() => {

    if (!Array.isArray(analysisCandles) || analysisCandles.length < 60) {
      return {
        ready: false,
        reason: `At least 60 candles are required. Currently available: ${analysisCandles?.length || 0}.`
      };
    }

    const data = analysisCandles
      .filter(c =>
        Number.isFinite(Number(c.close)) &&
        Number(c.close) > 0
      );

    if (data.length < 60) {
      return {
        ready: false,
        reason: 'Not enough valid market candles.'
      };
    }

    const closes = data.map(c => Number(c.close));

    const last = arr => {
      for (let i = arr.length - 1; i >= 0; i--) {
        if (arr[i] != null && Number.isFinite(Number(arr[i]))) {
          return Number(arr[i]);
        }
      }
      return null;
    };

    const ema20 = calcEMA(closes, 20);
    const ema50 = calcEMA(closes, 50);
    const ema200 = calcEMA(closes, 200);

    const rsi = calcRSI(closes, 14);
    const macd = calcMACD(closes);
    const atr = calcATR(data, 14);
    const adx = calcADX(data, 14);

    const price = closes.at(-1);

    const e20 = last(ema20);
    const e50 = last(ema50);
    const e200 = last(ema200);

    const rv = last(rsi);
    const ml = last(macd.line);
    const ms = last(macd.signal);
    const av = last(adx);
    const at = last(atr);

    const votes = [];

    // 1. EMA trend alignment
    if (e20 != null && e50 != null) {
      votes.push({
        name: 'EMA 20 / 50 alignment',
        dir: e20 > e50 ? 1 : -1,
        weight: 2,
        detail: e20 > e50
          ? 'Short-term trend is bullish.'
          : 'Short-term trend is bearish.'
      });
    }

    // 2. Long-term EMA trend
    if (e200 != null) {
      votes.push({
        name: 'EMA 200 trend filter',
        dir: price > e200 ? 1 : -1,
        weight: 2,
        detail: price > e200
          ? 'Price is above the long-term trend filter.'
          : 'Price is below the long-term trend filter.'
      });
    }

    // 3. MACD momentum
    if (ml != null && ms != null) {
      votes.push({
        name: 'MACD momentum',
        dir: ml > ms ? 1 : ml < ms ? -1 : 0,
        weight: 2,
        detail: ml > ms
          ? 'Bullish MACD momentum.'
          : ml < ms
            ? 'Bearish MACD momentum.'
            : 'MACD is neutral.'
      });
    }

    // 4. RSI momentum
    if (rv != null) {
      votes.push({
        name: 'RSI momentum',
        dir: rv > 52 ? 1 : rv < 48 ? -1 : 0,
        weight: 1,
        detail: `RSI: ${rv.toFixed(1)}`
      });
    }

    // 5. ADX trend strength
    if (av != null) {
      votes.push({
        name: 'ADX trend strength',
        dir: av >= 20
          ? (e20 != null && e50 != null && e20 > e50 ? 1 :
             e20 != null && e50 != null && e20 < e50 ? -1 : 0)
          : 0,
        weight: 1,
        detail: `ADX ${av.toFixed(1)} — ${av >= 25 ? 'stronger trend' : 'weak or developing trend'}`
      });
    }

    // 6. Market structure
    const recentCandles = data.slice(-180);
    const swings = detectSwingPoints(recentCandles);
    const structure = detectMarketStructure(recentCandles, swings);

    const recentEvent =
      structure.event &&
      structure.event.index >= Math.max(0, recentCandles.length - 30)
        ? structure.event
        : null;

    if (recentEvent) {
      votes.push({
        name: 'Market structure',
        dir: recentEvent.direction,
        weight: 3,
        detail: `${recentEvent.label} detected.`
      });
    }

    // 7. Liquidity sweep detection
    let liquiditySweep = null;

    if (data.length >= 22) {
      const current = data.at(-1);
      const previous = data.slice(-21, -1);

      const previousHigh = Math.max(
        ...previous.map(c => Number(c.high ?? c.close))
      );

      const previousLow = Math.min(
        ...previous.map(c => Number(c.low ?? c.close))
      );

      const high = Number(current.high ?? current.close);
      const low = Number(current.low ?? current.close);
      const close = Number(current.close);

      if (low < previousLow && close > previousLow) {
        liquiditySweep = {
          direction: 1,
          label: 'Bullish liquidity sweep',
          detail: 'Price swept previous lows and closed back above them.'
        };
      } else if (high > previousHigh && close < previousHigh) {
        liquiditySweep = {
          direction: -1,
          label: 'Bearish liquidity sweep',
          detail: 'Price swept previous highs and closed back below them.'
        };
      }
    }

    if (liquiditySweep) {
      votes.push({
        name: liquiditySweep.label,
        dir: liquiditySweep.direction,
        weight: 3,
        detail: liquiditySweep.detail
      });
    }

    // 8. Fair Value Gap detection
    let fairValueGap = null;

    for (let i = data.length - 1; i >= Math.max(2, data.length - 30); i--) {

      const first = data[i - 2];
      const third = data[i];

      const firstHigh = Number(first.high ?? first.close);
      const firstLow = Number(first.low ?? first.close);
      const thirdHigh = Number(third.high ?? third.close);
      const thirdLow = Number(third.low ?? third.close);

      if (thirdLow > firstHigh) {
        const later = data.slice(i + 1);
        const fullyFilled = later.some(c => Number(c.low ?? c.close) <= firstHigh);
        if (!fullyFilled) {
          const partial = later.some(c => Number(c.low ?? c.close) < thirdLow);
          fairValueGap = {
            direction: 1, low: firstHigh, high: thirdLow,
            index: i, status: partial ? 'PARTIALLY MITIGATED' : 'OPEN',
            label: 'Bullish Fair Value Gap'
          };
          break;
        }
      }

      if (thirdHigh < firstLow) {
        const later = data.slice(i + 1);
        const fullyFilled = later.some(c => Number(c.high ?? c.close) >= firstLow);
        if (!fullyFilled) {
          const partial = later.some(c => Number(c.high ?? c.close) > thirdHigh);
          fairValueGap = {
            direction: -1, low: thirdHigh, high: firstLow,
            index: i, status: partial ? 'PARTIALLY MITIGATED' : 'OPEN',
            label: 'Bearish Fair Value Gap'
          };
          break;
        }
      }
    }

    if (fairValueGap) {
      votes.push({
        name: 'Fair Value Gap',
        dir: fairValueGap.direction,
        weight: 2,
        detail: `${fairValueGap.label} (${fairValueGap.status}): ${fairValueGap.low} – ${fairValueGap.high}`
      });
    }

    // 9. Order-block candidate and displacement analysis.
    const orderBlock = detectOrderBlock(data.slice(-60), at);
    const displacement = detectDisplacement(data, at);
    if (orderBlock) {
      votes.push({ name: 'Order-block candidate', dir: orderBlock.direction, weight: 2, detail: `${orderBlock.label}: ${orderBlock.low}–${orderBlock.high}. ${orderBlock.detail}` });
    }
    if (displacement) {
      votes.push({ name: displacement.label, dir: displacement.direction, weight: 2, detail: displacement.detail });
    }

    // 10. Wyckoff-style spring/upthrust event detection.
    const wyckoffEvent = detectWyckoffEvent(data.slice(-80));
    if (wyckoffEvent) {
      votes.push({ name: wyckoffEvent.label, dir: wyckoffEvent.direction, weight: 2, detail: wyckoffEvent.detail });
    }

    // 10a. Volume Spread Analysis. Only directional, defined patterns contribute
    // a low-weight vote; unavailable/ambiguous volume never creates a direction.
    const marketIntelligence = analyzeMarketIntelligence(data.slice(-100));
    const vsa = marketIntelligence.vsa;
    if (vsa.ready && vsa.direction !== 0) {
      votes.push({
        name: vsa.label,
        dir: vsa.direction,
        weight: 1,
        detail: `${vsa.detail} Source: ${vsa.source}.`
      });
    }
    // A small, capped vote from the volume-pressure proxy; absorption and
    // exhaustion remain contextual unless a separate price confirmation exists.
    if (marketIntelligence.pressure?.ready && marketIntelligence.pressure.direction !== 0 && marketIntelligence.pressure.score >= 18) {
      votes.push({
        name: 'Volume pressure estimate',
        dir: marketIntelligence.pressure.direction,
        weight: 1,
        detail: marketIntelligence.pressure.detail
      });
    }

    // Premium/discount is contextual location, not a standalone directional signal.
    const dealingRange = detectPremiumDiscount(data.slice(-80));

    // 11. Higher-timeframe confirmation. Each usable timeframe contributes
    // a modest vote; it is not treated as independent proof of profitability.
    mtf.frames.filter(frame => frame.ready).forEach(frame => {
      const dir = frame.bias === 'BULLISH' ? 1 : -1;
      votes.push({
        name: `Higher timeframe · ${frame.interval}`,
        dir,
        weight: 2,
        detail: `${frame.bias} EMA 20/50 alignment on ${frame.count} candles; ${frame.structure}.`
      });
    });

    // 12. Weighted confluence calculation
    const totalWeight = votes.reduce(
      (sum, vote) => sum + vote.weight,
      0
    );

    const weightedScore = votes.reduce(
      (sum, vote) => sum + vote.dir * vote.weight,
      0
    );

    const candidateDirection =
      weightedScore >= 4 ? 'BUY' :
      weightedScore <= -4 ? 'SELL' :
      'WAIT';
    const mtfConflict =
      mtfSummary.ready > 0 &&
      candidateDirection !== 'WAIT' &&
      (mtfSummary.direction === 'MIXED' ||
       (candidateDirection === 'BUY' && mtfSummary.direction === 'BEARISH') ||
       (candidateDirection === 'SELL' && mtfSummary.direction === 'BULLISH'));
    const mtfUnavailableGate =
      higherTimeframes.length > 0 && (mtf.loading || mtfSummary.ready === 0);
    const direction = mtfConflict || mtfUnavailableGate ? 'WAIT' : candidateDirection;

    const directionalWeight = votes
      .filter(v =>
        direction === 'BUY'
          ? v.dir === 1
          : direction === 'SELL'
            ? v.dir === -1
            : false
      )
      .reduce((sum, v) => sum + v.weight, 0);

    const confluence = direction === 'WAIT' || totalWeight === 0
      ? 0
      : Math.round((directionalWeight / totalWeight) * 100);

    // 12. Support and resistance
    const levels = detectSupportResistance(recentCandles);

    const nearestSupport = levels
      .filter(l => l.type === 'Support' && l.price < price)
      .sort((a, b) => b.price - a.price)[0];

    const nearestResistance = levels
      .filter(l => l.type === 'Resistance' && l.price > price)
      .sort((a, b) => a.price - b.price)[0];

    // 13. Entry, stop loss and three targets
    const canBuildSetup =
      direction !== 'WAIT' &&
      at != null &&
      at > 0 &&
      !mtf.loading &&
      !mtfUnavailableGate &&
      (higherTimeframes.length === 0 || mtfSummary.ready > 0);

    const entry = canBuildSetup ? price : null;

    const stop = canBuildSetup
      ? price + (direction === 'BUY' ? -1 : 1) * 1.5 * at
      : null;

    const riskDistance = canBuildSetup
      ? Math.abs(entry - stop)
      : null;

    const targets = canBuildSetup
      ? [
          price + (direction === 'BUY' ? 1 : -1) * riskDistance,
          price + (direction === 'BUY' ? 2 : -2) * riskDistance,
          price + (direction === 'BUY' ? 3 : -3) * riskDistance
        ]
      : [];

    const rewardRisk = canBuildSetup
      ? 1
      : null;

    // 14. Signal quality
    let quality = 'Insufficient confluence';

    if (direction !== 'WAIT') {
      if (confluence >= 80 && av != null && av >= 25) {
        quality = 'Strong confluence';
      } else if (confluence >= 65) {
        quality = 'Moderate confluence';
      } else {
        quality = 'Low confluence';
      }
    }

    // 15. Signal invalidation
    const invalidation = stop;

    const notes = [];

    if (e200 == null) {
      notes.push('EMA 200 unavailable: longer history is required.');
    }

    if (av == null || av < 20) {
      notes.push('Trend strength is not sufficiently established.');
    }

    if (!recentEvent) {
      notes.push('No recent confirmed BOS/CHoCH event.');
    }

    if (!liquiditySweep) {
      notes.push('No recent liquidity sweep detected.');
    }

    if (!fairValueGap) {
      notes.push('No recent three-candle Fair Value Gap detected.');
    }
    if (!orderBlock) notes.push('No qualifying displacement-based order-block candidate detected.');
    if (!displacement) notes.push('No current candle meets the displacement threshold (1.2 ATR body).');
    if (!wyckoffEvent) notes.push('No potential spring or upthrust detected in the recent range.');
    if (!vsa.ready) notes.push('VSA is unavailable: reliable, non-zero volume data is required for the selected lookback.');
    else if (vsa.signal === 'EFFORT_NO_RESULT') notes.push('VSA detected high effort with limited price result; direction remains neutral pending confirmation.');

    if (direction === 'WAIT') {
      notes.push('Directional evidence is insufficient. The engine recommends WAIT.');
    }

    if (mtf.loading) {
      notes.push('Higher-timeframe confirmation is loading; directional signals are held at WAIT until confirmation is available.');
    } else if (mtfSummary.ready === 0 && higherTimeframes.length > 0) {
      notes.push('No higher-timeframe trend was available for confirmation; directional signals are held at WAIT rather than assuming unavailable feeds are bullish or bearish.');
    } else if (mtfConflict) {
      notes.push(`Signal blocked: selected-timeframe ${candidateDirection} evidence conflicts with ${mtfSummary.direction.toLowerCase()} higher-timeframe consensus. WAIT until alignment improves.`);
    } else if (mtfSummary.ready > 0) {
      notes.push(`Higher-timeframe consensus: ${mtfSummary.direction} (${mtfSummary.bullish} bullish / ${mtfSummary.bearish} bearish).`);
    }

    return {
      ready: true,
      engineId: 'advanced-client-confluence-v1',
      symbol,
      timeframe,
      price,
      rv,
      av,
      at,
      e20,
      e50,
      e200,
      ml,
      ms,
      direction,
      candidateDirection,
      mtfConflict,
      mtfUnavailableGate,
      weightedScore,
      totalWeight,
      confluence,
      quality,
      votes,
      notes,
      entry,
      stop,
      targets,
      rewardRisk,
      canBuildSetup,
      invalidation,
      nearestSupport,
      nearestResistance,
      recentEvent,
      liquiditySweep,
      fairValueGap,
      orderBlock,
      displacement,
      wyckoffEvent,
      vsa,
      marketIntelligence: {
        ...marketIntelligence,
        explanation: buildMarketIntelligenceExplanation({
          direction,
          intelligence: marketIntelligence,
          structure: recentEvent?.label || null,
          mtf: mtfSummary.ready ? `${mtfSummary.direction} (${mtfSummary.ready} timeframes available)` : 'unavailable'
        })
      },
      dealingRange
    };

  }, [analysisCandles, symbol, timeframe, mtf.frames, mtf.loading, mtfSummary, higherTimeframes]);

  const fmt = value =>
    value == null || !Number.isFinite(Number(value))
      ? '—'
      : Number(value).toFixed(
          symbol === 'USDJPY' ? 3 :
          symbol === 'BTCUSD' ? 1 :
          symbol === 'XAUUSD' ? 2 : 5
        );

  if (!analysis.ready) {
    return (
      <>
        <div className="card">
          <div className="card-heading">
            <h3>TradeLab AI Advanced Signals Engine</h3>
            <span className="tag">SIGNALS V3 · CONFLUENCE VALIDATION</span>
          </div>
          <div className="empty">{analysis.reason}</div>
        </div>
        <SignalPerformancePanel candles={analysisCandles} symbol={symbol} timeframe={timeframe} analysis={analysis} />
      </>
    );
  }

  const bullish = analysis.direction === 'BUY';
  const bearish = analysis.direction === 'SELL';

  const accent = bullish
    ? '#21d6a0'
    : bearish
      ? '#fb7185'
      : '#fbbf24';

  return (
    <div className="card" style={{ marginTop: 18 }}>

      <div className="card-heading">
        <div>
          <h3>TradeLab AI · Advanced Signals Engine</h3>
          <div className="muted">
            {symbol} · {timeframe} · {candles.length} candles
          </div>
        </div>
        <span className="tag">SIGNALS V3 · CONFLUENCE VALIDATION</span>
      </div>

      <div className="card" style={{ marginBottom: 16, background: '#0b1728' }}>
        <div className="card-heading"><div><h4>Multi-timeframe confirmation</h4><div className="muted">Higher-timeframe trend alignment · independent candle-feed checks</div></div><span className="tag">{mtf.loading ? 'LOADING' : `${mtfSummary.ready}/${higherTimeframes.length} READY`}</span></div>
        {mtf.error && <div className="muted">MTF data unavailable: {mtf.error}</div>}
        {!mtf.loading && !mtf.error && mtf.frames.length === 0 && <div className="muted">No higher timeframes configured for this selection.</div>}
        <div className="dashboard-grid" style={{ marginBottom: 0 }}>
          {mtf.frames.map(frame => <div className="signal" key={frame.interval}>
            <span><strong>{({ '1min':'1 minute', '5min':'5 minutes', '15min':'15 minutes', '30min':'30 minutes', '1h':'1 hour', '4h':'4 hours', '1day':'1 day' }[frame.interval] || frame.interval)}</strong><small className="muted" style={{display:'block'}}>{frame.count} candles · {frame.structure}</small></span>
            <strong style={{color:frame.bias==='BULLISH'?'#21d6a0':frame.bias==='BEARISH'?'#fb7185':'#fbbf24'}}>{frame.bias}{frame.rsi != null ? ` · RSI ${frame.rsi.toFixed(1)}` : ''}</strong>
          </div>)}
        </div>
        <div className="muted" style={{marginTop:10}}>MTF consensus: {mtfSummary.direction} · {mtfSummary.ready ? `${mtfSummary.bullish} bullish / ${mtfSummary.bearish} bearish` : 'Awaiting sufficient higher-timeframe data'}. Opposing higher-timeframe consensus blocks a directional signal and changes it to WAIT.</div>
      </div>
      {(analysis.mtfConflict || analysis.mtfUnavailableGate) && <div className="signal" style={{marginBottom:14,border:'1px solid #fbbf24',background:'#33270d'}}>
        <strong style={{color:'#fbbf24'}}>SIGNAL FILTERED · WAIT</strong>
        <span className="muted" style={{display:'block',marginTop:5}}>{analysis.mtfUnavailableGate ? 'Higher-timeframe confirmation is not yet available, so no directional setup is issued.' : `Raw direction was ${analysis.candidateDirection}, but higher-timeframe consensus is ${mtfSummary.direction}. No trade setup is issued while these conflict.`}</span>
      </div>}

      <div className="stats-grid" style={{ marginBottom: 16 }}>

        <div className="card">
          <div className="stat-label">Trading signal</div>
          <div className="stat-value" style={{ color: accent }}>
            {analysis.direction}
          </div>
          <div className="muted">{analysis.quality}</div>
        </div>

        <div className="card">
          <div className="stat-label">Weighted confluence</div>
          <div className="stat-value">{analysis.confluence}%</div>
          <div className="muted">
            Analytical alignment, not win probability.
          </div>
        </div>

        <div className="card">
          <div className="stat-label">ADX trend strength</div>
          <div className="stat-value">
            {analysis.av == null ? '—' : analysis.av.toFixed(1)}
          </div>
          <div className="muted">ADX 14</div>
        </div>

        <div className="card">
          <div className="stat-label">Market volatility</div>
          <div className="stat-value" style={{ fontSize: 19 }}>
            {fmt(analysis.at)}
          </div>
          <div className="muted">ATR 14</div>
        </div>

      </div>

      <div className="dashboard-grid" style={{ marginBottom: 0 }}>

        <div>
          <h4>Signal evidence</h4>

          {analysis.votes.map((v, i) => (
            <div className="signal" key={i}>
              <span>
                {v.name}
                <small
                  className="muted"
                  style={{ display: 'block', marginTop: 4 }}
                >
                  {v.detail}
                </small>
              </span>

              <strong
                style={{
                  color: v.dir > 0
                    ? '#21d6a0'
                    : v.dir < 0
                      ? '#fb7185'
                      : '#fbbf24'
                }}
              >
                {v.dir > 0 ? 'Bullish' : v.dir < 0 ? 'Bearish' : 'Neutral'}
              </strong>
            </div>
          ))}

          {analysis.notes.map((n, i) => (
            <p
              className="muted"
              key={i}
              style={{ fontSize: 11, lineHeight: 1.6 }}
            >
              • {n}
            </p>
          ))}
        </div>

        <div>
          <h4>Trade setup</h4>

          <div className="signal">
            <span>Reference / entry price</span>
            <strong>{fmt(analysis.entry)}</strong>
          </div>

          <div className="signal">
            <span>Stop loss</span>
            <strong style={{ color: '#fb7185' }}>
              {fmt(analysis.stop)}
            </strong>
          </div>

          <div className="signal">
            <span>Take Profit 1 · 1R</span>
            <strong style={{ color: '#21d6a0' }}>
              {fmt(analysis.targets[0])}
            </strong>
          </div>

          <div className="signal">
            <span>Take Profit 2 · 2R</span>
            <strong style={{ color: '#21d6a0' }}>
              {fmt(analysis.targets[1])}
            </strong>
          </div>

          <div className="signal">
            <span>Take Profit 3 · 3R</span>
            <strong style={{ color: '#21d6a0' }}>
              {fmt(analysis.targets[2])}
            </strong>
          </div>

          <div className="signal">
            <span>Invalidation level</span>
            <strong>{fmt(analysis.invalidation)}</strong>
          </div>

          <div className="signal">
            <span>Nearest support</span>
            <strong>
              {analysis.nearestSupport
                ? fmt(analysis.nearestSupport.price)
                : 'Not detected'}
            </strong>
          </div>

          <div className="signal">
            <span>Nearest resistance</span>
            <strong>
              {analysis.nearestResistance
                ? fmt(analysis.nearestResistance.price)
                : 'Not detected'}
            </strong>
          </div>
        </div>

      </div>

      <div className="card" style={{ marginTop: 16, background: '#101d30', border: '1px solid #26364e' }}>
        <div className="card-heading"><h4>Advanced Market Intelligence</h4><span className="tag">SMC · ICT · WYCKOFF · VSA</span></div>
        <div className="dashboard-grid" style={{ marginBottom: 0 }}>
          <div>
            <div className="signal"><span>Order block</span><strong>{analysis.orderBlock ? analysis.orderBlock.label : 'Not detected'}</strong></div>
            {analysis.orderBlock && <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>{fmt(analysis.orderBlock.low)} – {fmt(analysis.orderBlock.high)}</div>}
            <div className="signal"><span>Fair Value Gap</span><strong>{analysis.fairValueGap ? analysis.fairValueGap.label : 'Not detected'}</strong></div>
            {analysis.fairValueGap && <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>{fmt(analysis.fairValueGap.low)} – {fmt(analysis.fairValueGap.high)}</div>}
            <div className="signal"><span>Displacement</span><strong>{analysis.displacement ? analysis.displacement.label : 'Not detected'}</strong></div>
          </div>
          <div>
            <div className="signal"><span>Wyckoff event</span><strong>{analysis.wyckoffEvent ? analysis.wyckoffEvent.label : 'Not detected'}</strong></div>
            <div className="signal"><span>VSA event</span><strong>{analysis.vsa?.label || 'Unavailable'}</strong></div>
            {analysis.vsa?.ready && <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>Relative volume {analysis.vsa.relativeVolume.toFixed(2)}× · Spread {analysis.vsa.spreadRatio.toFixed(2)}× · {analysis.vsa.source}</div>}
            {analysis.vsa?.ready && <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>{analysis.vsa.detail}</div>}
            <div className="signal"><span>Buying / selling pressure</span><strong>{analysis.marketIntelligence?.pressure?.label || 'Unavailable'}</strong></div>
            {analysis.marketIntelligence?.pressure?.ready && <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>{analysis.marketIntelligence.pressure.buyPressure}% buy-side · {analysis.marketIntelligence.pressure.sellPressure}% sell-side · {analysis.marketIntelligence.pressure.source}</div>}
            <div className="signal"><span>Absorption</span><strong>{analysis.marketIntelligence?.absorption?.label || 'Unavailable'}</strong></div>
            <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>{analysis.marketIntelligence?.absorption?.detail}</div>
            <div className="signal"><span>Exhaustion</span><strong>{analysis.marketIntelligence?.exhaustion?.label || 'Unavailable'}</strong></div>
            <div className="signal"><span>Potential demand zone</span><strong>{analysis.marketIntelligence?.zones?.demand ? `${fmt(analysis.marketIntelligence.zones.demand.low)} – ${fmt(analysis.marketIntelligence.zones.demand.high)}` : 'Not detected'}</strong></div>
            <div className="signal"><span>Potential supply zone</span><strong>{analysis.marketIntelligence?.zones?.supply ? `${fmt(analysis.marketIntelligence.zones.supply.low)} – ${fmt(analysis.marketIntelligence.zones.supply.high)}` : 'Not detected'}</strong></div>
            <div className="signal"><span>Volume confluence</span><strong>{analysis.marketIntelligence?.confluence?.direction || 'Unavailable'}</strong></div>
            <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>{analysis.marketIntelligence?.explanation}</div>
            <div className="signal"><span>Dealing-range location</span><strong>{analysis.dealingRange ? analysis.dealingRange.zone : 'Insufficient data'}</strong></div>
            {analysis.dealingRange && <div className="muted" style={{fontSize:11,margin:'-5px 0 10px'}}>Low {fmt(analysis.dealingRange.low)} · EQ {fmt(analysis.dealingRange.equilibrium)} · High {fmt(analysis.dealingRange.high)} · Position {(analysis.dealingRange.position*100).toFixed(1)}%</div>}
            <div className="signal"><span>Market structure</span><strong>{analysis.recentEvent?.label || 'No recent BOS/CHoCH'}</strong></div>
            <div className="signal"><span>Liquidity sweep</span><strong>{analysis.liquiditySweep?.label || 'Not detected'}</strong></div>
          </div>
        </div>
        <p className="muted" style={{fontSize:11,lineHeight:1.6,marginBottom:0}}>These are rule-based candle interpretations, not verified institutional order flow. Supply/demand areas are candidate zones; pressure is a close-location-weighted volume proxy, not order-book data. Tick volume, provider-labelled real volume and unspecified reported volume are kept distinct. Missing or unreliable volume is excluded from volume confirmation.</p>
      </div>

      <SignalPerformancePanel candles={analysisCandles} symbol={symbol} timeframe={timeframe} analysis={analysis} />

      <div
        style={{
          marginTop: 16,
          padding: 13,
          borderRadius: 8,
          background: '#101d30',
          border: '1px solid #26364e',
          fontSize: 11,
          lineHeight: 1.7,
          color: '#aab8cc'
        }}
      >
        <strong style={{ color: '#fbbf24' }}>
          Signal integrity notice:
        </strong>

        {' '}This engine evaluates technical confluence from available
        candles. It does not guarantee profitable trades or a 99% win rate.
        The entry and exit levels are analytical estimates based on ATR.
        Spread, slippage, commissions and broker contract specifications
        are not included.

        {' '}Higher-timeframe confirmation is active. Directional signals are recorded in the performance ledger and outcomes are validated against subsequent candle data. Machine-learning predictions remain a separate future phase.

        {' '}No orders are placed automatically by this component.
      </div>

    </div>
  );
}
  

function SignalPerformancePanel({ candles, symbol, timeframe, analysis }) {
  const [performance, setPerformance] = useState({ loading: true, error: '', events: [], metrics: null });
  const [backtestCostR, setBacktestCostR] = useState('0.05');
  const latestCandleTime = candles?.at(-1)?.time ?? candles?.at(-1)?.datetime ?? candles?.at(-1)?.timestamp ?? '';
  const generatedAt = (() => {
    const durationMs = ({
      '1min': 60_000, '5min': 300_000, '15min': 900_000,
      '30min': 1_800_000, '1h': 3_600_000,
      '4h': 14_400_000, '1day': 86_400_000
    })[timeframe];
    const numericTime = typeof latestCandleTime === 'number' || /^\d+(\.\d+)?$/.test(String(latestCandleTime));
    const parsed = numericTime
      ? Number(latestCandleTime) * (Number(latestCandleTime) < 1e12 ? 1000 : 1)
      : Date.parse(latestCandleTime);
    if (!Number.isFinite(parsed)) return '';
    // One millisecond before the next candle opens: the resolver's strict
    // candle-time comparison then includes the first post-signal candle.
    return new Date(parsed + (durationMs || 0) - 1).toISOString();
  })();
  const recordKey = analysis?.ready && ['BUY', 'SELL'].includes(analysis.direction) &&
    analysis.canBuildSetup && generatedAt
    ? `${symbol}|${timeframe}|${analysis.direction}|${generatedAt}` : '';

  useEffect(() => {
    if (!recordKey || !analysis?.ready) return;
    let active = true;
    const save = async () => {
      try {
        const response = await fetch('/api/ai/signals/record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            symbol,
            timeframe,
            engineId: analysis.engineId || 'advanced-client-confluence-v1',
            signal: analysis.direction,
            confluence: analysis.confluence,
            entry: analysis.entry,
            stopLoss: analysis.stop,
            takeProfit: analysis.targets,
            generatedAt
          })
        });
        const payload = await response.json();
        if (!response.ok || !payload.ok) throw new Error(payload.error || 'Unable to record signal');
        const refresh = await fetch('/api/ai/signals/performance?limit=100');
        const refreshed = await refresh.json();
        if (active && refresh.ok && refreshed.ok) {
          setPerformance({ loading: false, error: '', events: refreshed.events || [], metrics: refreshed.metrics || null });
        }
      } catch (error) {
        if (active) setPerformance(current => ({ ...current, error: error.message || 'Signal recording failed.' }));
      }
    };
    save();
    return () => { active = false; };
  }, [recordKey]);

  const loadPerformance = async () => {
    try {
      const response = await fetch('/api/ai/signals/performance?limit=100');
      const payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error || 'Unable to load signal performance');
      setPerformance({ loading: false, error: '', events: payload.events || [], metrics: payload.metrics || null });
    } catch (error) {
      setPerformance(current => ({ ...current, loading: false, error: error.message || 'Performance data unavailable.' }));
    }
  };

  useEffect(() => {
    loadPerformance();
    const timer = setInterval(loadPerformance, 60000);
    return () => clearInterval(timer);
  }, []);

  const metrics = performance.metrics || {};
  const fmt = value => value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(symbol === 'USDJPY' ? 3 : symbol === 'BTCUSD' ? 1 : symbol === 'XAUUSD' ? 2 : 5);
  const rows = performance.events || [];
  const backtestSignals = rows.filter(item => item.symbol === symbol && item.timeframe === timeframe);
  const backtest = runHistoricalBacktest(backtestSignals, candles || [], { costR: Number(backtestCostR), asOf: Date.now() });
  const backtestMetrics = backtest.metrics;
  const breakdown = Object.values(rows.reduce((acc, item) => {
    const key = `${item.symbol}|${item.timeframe}`;
    if (!acc[key]) acc[key] = { symbol: item.symbol, timeframe: item.timeframe, resolved: 0, wins: 0, losses: 0, pending: 0, totalR: 0 };
    if (item.status === 'RESOLVED' && (item.outcome === 'WIN' || item.outcome === 'LOSS')) {
      acc[key].resolved += 1;
      if (item.outcome === 'WIN') acc[key].wins += 1;
      else acc[key].losses += 1;
      acc[key].totalR += Number(item.r_multiple || 0);
    } else if (item.status === 'PENDING') acc[key].pending += 1;
    return acc;
  }, {}));

  return (
    <div className="card" style={{ marginTop: 18, background: '#0b1728' }}>
      <div className="card-heading">
        <div><h4>Signal performance validation</h4><div className="muted">Canonical source: advanced candle-confluence engine · D1-recorded output · forward outcome tracking · TP1 versus stop-loss</div></div>
        <span className="tag">{performance.loading ? 'LOADING' : 'LIVE TRACKING'}</span>
      </div>
      {performance.error && <div className="muted" style={{ marginBottom: 10 }}>{performance.error}</div>}
      <div className="stats-grid" style={{ marginBottom: 14 }}>
        <div className="card"><div className="stat-label">Resolved signals · all time</div><div className="stat-value">{metrics.resolved ?? 0}</div></div>
        <div className="card"><div className="stat-label">All-time win rate</div><div className="stat-value">{metrics.winRate == null ? '—' : `${metrics.winRate}%`}</div><div className="muted">Resolved TP1 / SL outcomes only</div></div>
        <div className="card"><div className="stat-label">Average R</div><div className="stat-value">{metrics.averageR == null ? '—' : `${Number(metrics.averageR).toFixed(2)}R`}</div></div>
        <div className="card"><div className="stat-label">Pending / ambiguous</div><div className="stat-value">{metrics.pending ?? 0} / {metrics.ambiguous ?? 0}</div></div>
      </div>
      <div className="card" style={{ marginBottom: 12, background: '#101d30' }}>
        <div className="card-heading"><div><h4>Historical signal backtest</h4><div className="muted">Recorded {symbol} · {timeframe} signals tested against the loaded completed candles</div></div><span className="tag">EVENT-BASED</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
          <label className="muted" htmlFor="backtest-cost-r">Estimated round-trip costs (R)</label>
          <input id="backtest-cost-r" type="number" min="0" max="5" step="0.01" value={backtestCostR} onChange={event => setBacktestCostR(event.target.value)} style={{ width: 90 }} />
          <span className="muted">Applied per resolved trade; 0.05R = five-hundredths of initial risk.</span>
        </div>
        <div className="stats-grid" style={{ marginBottom: 10 }}>
          <div className="card"><div className="stat-label">Tested / resolved</div><div className="stat-value">{backtestMetrics.totalSignals} / {backtestMetrics.resolved}</div></div>
          <div className="card"><div className="stat-label">Win rate</div><div className="stat-value">{backtestMetrics.winRate == null ? '—' : `${backtestMetrics.winRate}%`}</div></div>
          <div className="card"><div className="stat-label">Expectancy · net</div><div className="stat-value">{backtestMetrics.expectancyR == null ? '—' : `${backtestMetrics.expectancyR.toFixed(2)}R`}</div></div>
          <div className="card"><div className="stat-label">Profit factor</div><div className="stat-value">{backtestMetrics.profitFactor == null ? (backtestMetrics.noLosingTrades ? '∞*' : '—') : backtestMetrics.profitFactor.toFixed(2)}</div></div>
        </div>
        <div className="dashboard-grid" style={{ marginBottom: 8 }}>
          <div className="signal"><span>Net R</span><strong>{backtestMetrics.netR.toFixed(2)}R</strong></div>
          <div className="signal"><span>Maximum drawdown</span><strong>{backtestMetrics.maxDrawdownR.toFixed(2)}R</strong></div>
          <div className="signal"><span>Unresolved / ambiguous</span><strong>{backtestMetrics.unresolved} / {backtestMetrics.ambiguous}</strong></div>
        </div>
        <p className="muted" style={{ fontSize: 11, lineHeight: 1.6, margin: 0 }}>
          {backtest.methodology} TP1 wins use the actual reward-to-risk distance; costs are a user-entered R estimate. Signals are evaluated independently, so overlapping trades are not a portfolio simulation. *No losing trades in the sample; profit factor is undefined/infinite. Only the latest 100 recorded signals and currently loaded candle history are included.
        </p>
      </div>
      <div className="dashboard-grid" style={{ marginBottom: 12 }}>
        <div className="signal"><span>Total R (resolved)</span><strong>{metrics.totalR == null ? '—' : `${Number(metrics.totalR).toFixed(2)}R`}</strong></div>
        <div className="signal"><span>Wins / losses</span><strong>{metrics.wins ?? 0} / {metrics.losses ?? 0}</strong></div>
        <div className="signal"><span>Tracked instrument</span><strong>{symbol} · {timeframe}</strong></div>
      </div>
      <div className="card" style={{ marginBottom: 12, background: '#101d30' }}>
        <div className="card-heading"><h4>Performance by market and timeframe</h4><span className="muted">Latest 100 recorded signals</span></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Market</th><th>Timeframe</th><th>Resolved</th><th>Win rate</th><th>Average R</th><th>Pending</th></tr></thead>
          <tbody>{breakdown.length === 0 ? <tr><td colSpan="6" className="empty">Breakdown will appear after signals are recorded.</td></tr> : breakdown.map(group => <tr key={`${group.symbol}-${group.timeframe}`}><td>{group.symbol}</td><td>{group.timeframe}</td><td>{group.resolved}</td><td>{group.resolved ? `${(group.wins / group.resolved * 100).toFixed(1)}%` : '—'}</td><td>{group.resolved ? `${(group.totalR / group.resolved).toFixed(2)}R` : '—'}</td><td>{group.pending}</td></tr>)}</tbody>
        </table></div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Market</th><th>Timeframe</th><th>Signal</th><th>Confluence</th><th>Entry</th><th>Outcome</th><th>R</th><th>Generated</th></tr></thead>
          <tbody>
            {rows.length === 0 ? <tr><td colSpan="8" className="empty">No recorded directional signals yet. A BUY or SELL setup will be recorded when the signal engine confirms an entry and stop.</td></tr> : rows.map(item => {
              const outcome = item.outcome || item.status || 'PENDING';
              const color = outcome === 'WIN' ? '#21d6a0' : outcome === 'LOSS' ? '#fb7185' : outcome === 'AMBIGUOUS' ? '#fbbf24' : '#aab8cc';
              return <tr key={item.id}>
                <td>{item.symbol}</td><td>{item.timeframe}</td><td className={item.signal === 'BUY' ? 'positive' : 'negative'}>{item.signal}</td>
                <td>{item.confluence}%</td><td>{item.entry == null ? '—' : Number(item.entry).toFixed(item.symbol === 'USDJPY' ? 3 : item.symbol === 'BTCUSD' ? 1 : item.symbol === 'XAUUSD' ? 2 : 5)}</td><td><strong style={{ color }}>{outcome}</strong></td>
                <td>{item.r_multiple == null ? '—' : `${Number(item.r_multiple).toFixed(2)}R`}</td>
                <td>{item.generated_at ? new Date(item.generated_at).toLocaleString() : '—'}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 11, lineHeight: 1.6, marginBottom: 0, marginTop: 10 }}>
        Validation rule: the first TP1 (+1R) or stop-loss (-1R) touch after signal time determines the outcome. If both are touched within the same candle, the result is marked AMBIGUOUS and excluded from win-rate calculations. Open signals remain pending. Confluence is not a probability of winning. Results exclude spread, slippage, commission and financing costs.
      </p>
    </div>
  );
}


function AIAssistant({ candles, symbol, timeframe }) {
  const [question, setQuestion] = useState('Give me a full analysis of the current market.');
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const fmt = value => Number.isFinite(value) ? value.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1:symbol==='XAUUSD'?2:5) : '—';

  const ask = () => {
    if (!question.trim() || busy) return;
    setBusy(true);
    try {
      if (!Array.isArray(candles) || candles.length < 60) {
        const reply = `Not enough market history yet. ${symbol} currently has ${candles?.length || 0} candles on ${timeframe}; at least 60 are required. Wait for the chart to load or choose a supported instrument.`;
        setAnswer(reply); setHistory(h => [{q:question,a:reply}, ...h].slice(0,6)); return;
      }
      const closes = candles.map(c => Number(c.close));
      const price = closes.at(-1);
      const e20 = calcEMA(closes,20).at(-1), e50 = calcEMA(closes,50).at(-1), e200 = calcEMA(closes,200).at(-1);
      const rsi = calcRSI(closes,14).at(-1);
      const macd = calcMACD(closes), macdHist = macd.histogram.at(-1), previousHist = macd.histogram.at(-2);
      const adx = calcADX(candles,14).at(-1), atr = calcATR(candles,14).at(-1);
      const bands = calcBollinger(closes,20,2).at(-1);
      const stochastic = calcStochastic(candles).k.at(-1);
      const swings = detectSwingPoints(candles.slice(-180));
      const structure = detectMarketStructure(candles.slice(-180), swings).event;
      const sr = detectSupportResistance(candles.slice(-180));
      const trend = e20 > e50 ? 'BULLISH' : e20 < e50 ? 'BEARISH' : 'MIXED';
      const longTrend = e200 == null ? 'not available (need 200 candles)' : price > e200 ? 'above EMA 200' : 'below EMA 200';
      const momentum = rsi >= 55 ? 'positive' : rsi <= 45 ? 'negative' : 'neutral';
      const macdState = macdHist > 0 ? 'positive' : macdHist < 0 ? 'negative' : 'neutral';
      const prompt = question.toLowerCase();
      let reply;
      const overview = `MARKET SNAPSHOT — ${symbol} · ${timeframe}\nReference price: ${fmt(price)}\nEMA 20: ${fmt(e20)} | EMA 50: ${fmt(e50)} | EMA 200: ${fmt(e200)}\nTrend: ${trend} (${longTrend})\nRSI(14): ${fmt(rsi)} — ${momentum} momentum\nMACD histogram: ${Number.isFinite(macdHist)?macdHist.toPrecision(5):'—'} — ${macdState}${Number.isFinite(previousHist)&&Number.isFinite(macdHist)?(macdHist>previousHist?' and increasing':' and decreasing'):''}\nADX(14): ${fmt(adx)} — ${Number.isFinite(adx)?(adx>=25?'trend strength is established':'trend strength is weak/developing'):'not available'}\nATR(14): ${fmt(atr)} — recent average range\nStochastic %K: ${fmt(stochastic)}\nMarket structure: ${structure?.label || 'No confirmed recent BOS/CHoCH event'}\n`;
      if (prompt.includes('risk') || prompt.includes('stop') || prompt.includes('position') || prompt.includes('lot')) {
        reply = `${overview}\nRISK GUIDANCE\nATR(14) is ${fmt(atr)}. Consider using volatility and a technically meaningful invalidation level to plan a stop. Position size should be calculated from account equity, chosen risk percentage, stop distance and the broker's contract specification. Do not use the same lot size across different instruments. This assistant does not know your broker's contract size or account balance.`;
      } else if (prompt.includes('rsi') || prompt.includes('momentum') || prompt.includes('overbought') || prompt.includes('oversold')) {
        reply = `${overview}\nRSI INTERPRETATION\nRSI above 70 is commonly described as overbought and below 30 as oversold. These readings are not automatic reversal signals. In a strong trend, RSI can remain elevated or depressed. Look for price structure and MACD confirmation before acting.`;
      } else if (prompt.includes('macd')) {
        reply = `${overview}\nMACD INTERPRETATION\nA positive histogram means the MACD line is above its signal line; a negative histogram means it is below. A rising histogram suggests improving momentum relative to the prior candle, but it is not a standalone entry signal. Confirm with trend and market structure.`;
      } else if (prompt.includes('support') || prompt.includes('resistance') || prompt.includes('levels')) {
        const support = sr.filter(level=>level.type==='Support').sort((a,b)=>b.price-a.price)[0]?.price;
        const resistance = sr.filter(level=>level.type==='Resistance').sort((a,b)=>a.price-b.price)[0]?.price;
        reply = `${overview}\nKEY PRICE AREAS\nNearest detected support: ${fmt(Number(support))}\nNearest detected resistance: ${fmt(Number(resistance))}\nThese are approximate levels derived from recent swing data, not guaranteed turning points. Wait for a reaction or confirmed break before treating a level as actionable.`;
      } else if (prompt.includes('strategy') || prompt.includes('backtest')) {
        reply = `${overview}\nSTRATEGY TESTING IDEA\nA simple starting hypothesis is an EMA 20/50 trend filter with RSI confirmation: only evaluate long signals when EMA 20 is above EMA 50, and short signals when EMA 20 is below EMA 50. Define exits before testing. Include spread, commission and slippage; review trade count, drawdown and out-of-sample results. Historical performance does not guarantee future results.`;
      } else if (prompt.includes('bos') || prompt.includes('choch') || prompt.includes('structure') || prompt.includes('smart money') || prompt.includes('smc')) {
        reply = `${overview}\nMARKET STRUCTURE\n${structure ? `Latest detected event: ${structure.label} near ${fmt(Number(structure.level))}.` : 'No recent BOS/CHoCH event was confirmed by the current swing-point rule.'}\nA break of structure should be assessed using candle closes and the broader trend. A single wick through a swing level can be a liquidity sweep rather than a confirmed structural break.`;
      } else if (prompt.includes('entry') || prompt.includes('buy') || prompt.includes('sell') || prompt.includes('setup') || prompt.includes('trade idea')) {
        const aligned = trend==='BULLISH' ? rsi>=50 && macdHist>0 : trend==='BEARISH' ? rsi<=50 && macdHist<0 : false;
        reply = `${overview}\nSETUP REVIEW\nDirectional alignment: ${aligned?'some trend and momentum inputs agree':'not sufficiently aligned'}\nAssessment: ${aligned?`A ${trend.toLowerCase()} bias may be worth monitoring for a confirmed pullback or breakout retest.`:'WAIT — avoid forcing an entry while the evidence is mixed.'}\nBefore any trade, define the invalidation level, calculate position size, and check spread, session conditions and scheduled news. No entry is being executed.`;
      } else {
        reply = `${overview}\nSUMMARY\nThe current short-term EMA trend is ${trend.toLowerCase()}, while momentum is ${momentum}. ${trend==='MIXED'?'The moving-average evidence is mixed; wait for clearer direction.':`The current trend bias is ${trend.toLowerCase()}, but confirmation from price structure and a higher timeframe is still important.`} This is a rules-based technical reading, not a prediction or a probability of profit.`;
      }
      setAnswer(reply); setHistory(h => [{q:question,a:reply}, ...h].slice(0,6));
    } catch (error) {
      const reply = `I could not complete this analysis because some indicator data was unavailable. Please reload the chart and try again. Details: ${error?.message || 'unknown calculation error'}`;
      setAnswer(reply); setHistory(h => [{q:question,a:reply}, ...h].slice(0,6));
    } finally { setBusy(false); }
  };
  const quickQuestions = ['Give me a full analysis of the current market.','Is momentum bullish or bearish?','Explain RSI and MACD.','Find support and resistance.','Review a possible entry setup.','Explain BOS and CHoCH.','How should I manage risk?','Suggest a strategy to backtest.'];
  return <>
    <div className="welcome"><div><h1>TradeLab AI Assistant</h1><div className="muted">Market-aware analysis using the currently selected instrument and loaded candles.</div></div><div className="demo-badge">● MARKET-AWARE RULE-BASED ASSISTANT</div></div>
    <div className="card">
      <div className="card-heading"><h3>Ask about your live chart</h3><span className="muted">{symbol} · {timeframe} · {candles.length} candles</span></div>
      <p className="muted" style={{lineHeight:1.6}}>TradeLab reads the selected chart and calculates technical observations. It is not connected to a remote language model and does not place trades.</p>
      <div className="field"><label>Your question</label><textarea value={question} onChange={e=>setQuestion(e.target.value)} rows="3" style={{width:'100%',background:'#0b1728',border:'1px solid #2b3b52',color:'#fff',borderRadius:7,padding:12}} placeholder="Ask about trend, momentum, structure, entries or risk…"/></div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}>{quickQuestions.map(q=><button className="period-btn" key={q} onClick={()=>setQuestion(q)}>{q}</button>)}</div>
      <button className="execute-btn" style={{marginTop:14}} onClick={ask} disabled={!question.trim()||busy}>{busy?'Analysing chart…':'Ask TradeLab AI'}</button>
      {answer && <div className="signal" style={{display:'block',marginTop:18,padding:16,whiteSpace:'pre-wrap',lineHeight:1.7}}><strong style={{color:'#20d6a1',display:'block',marginBottom:8}}>TradeLab AI analysis</strong>{answer}</div>}
    </div>
    {history.length>1 && <div className="card" style={{marginTop:16}}><h3>Recent questions</h3>{history.slice(1,6).map((item,i)=><div className="signal" key={i} style={{display:'block'}}><strong>{item.q}</strong><p className="muted" style={{lineHeight:1.6,whiteSpace:'pre-wrap'}}>{item.a}</p></div>)}</div>}
  </>;
}
// Historical simulation uses close-confirmed signals and executes at the next
// candle close-to-close interval. Costs are charged on each position change.
function runStrategyBacktest(candles, config) {
  if (!Array.isArray(candles) || candles.length < 60) return { error: `At least 60 candles are required. Available: ${candles?.length || 0}.` };
  const clean = candles.filter(c => Number.isFinite(Number(c.close)) && Number(c.close) > 0);
  if (clean.length < 60) return { error: 'Not enough valid closing prices to run this backtest.' };
  const closes = clean.map(c => Number(c.close));
  const fast = calcEMA(closes, config.fast);
  const slow = calcEMA(closes, config.slow);
  const rsi = calcRSI(closes, config.rsiPeriod);
  const macd = calcMACD(closes, config.macdFast, config.macdSlow, config.macdSignal);
  const bands = calcBollinger(closes, config.bbPeriod, config.bbDeviation);
  const lookback = Math.max(5, config.lookback);
  const spreadBps = Math.max(0, Number(config.spreadBps ?? 1));
  const commissionBps = Math.max(0, Number(config.commissionBps ?? 0.2));
  const slippageBps = Math.max(0, Number(config.slippageBps ?? (config.costBps ?? 0.3)));
  const stopLossPct = Math.max(0, Number(config.stopLossPct ?? 0));
  const takeProfitPct = Math.max(0, Number(config.takeProfitPct ?? 0));
  // Full quoted spread is charged once per round trip; commission/slippage per side.
  const feePerSide = (spreadBps / 2 + commissionBps + slippageBps) / 10000;
  const initial = Math.max(100, Number(config.capital) || 10000);
  let equity = initial, position = 0, activeTrade = null;
  const curve = [{ index: 0, time: clean[0].time, equity }];
  const trades = [];
  const signalAt = i => {
    if (config.strategy === 'ema') {
      if (fast[i] == null || slow[i] == null) return 0;
      return fast[i] > slow[i] ? 1 : -1;
    }
    if (config.strategy === 'rsi') {
      if (rsi[i] == null) return position;
      if (rsi[i] <= config.oversold) return 1;
      if (rsi[i] >= config.overbought) return -1;
      return position;
    }
    if (config.strategy === 'macd') {
      if (i < 1 || macd.line[i] == null || macd.signal[i] == null || macd.line[i-1] == null || macd.signal[i-1] == null) return position;
      const previous = macd.line[i-1] - macd.signal[i-1];
      const current = macd.line[i] - macd.signal[i];
      if (previous <= 0 && current > 0) return 1;
      if (previous >= 0 && current < 0) return -1;
      return position;
    }
    if (config.strategy === 'bollinger') {
      const band = bands[i];
      if (!band) return position;
      if (closes[i] <= band.lower) return 1;
      if (closes[i] >= band.upper) return -1;
      if (position === 1 && closes[i] >= band.middle) return 0;
      if (position === -1 && closes[i] <= band.middle) return 0;
      return position;
    }
    if (i < lookback) return position;
    const prior = clean.slice(i - lookback, i);
    const ceiling = Math.max(...prior.map(c => Number(c.high ?? c.close)));
    const floor = Math.min(...prior.map(c => Number(c.low ?? c.close)));
    if (closes[i] > ceiling) return 1;
    if (closes[i] < floor) return -1;
    return position;
  };
  const closeTrade = (index, rawExitPrice, reason) => {
    if (!activeTrade) return;
    const exitPrice = Math.max(0.00000001, rawExitPrice);
    equity *= (1 - feePerSide);
    const pnlPct = (equity / activeTrade.startEquity - 1) * 100;
    trades.push({
      id: trades.length + 1, side: activeTrade.side,
      entryTime: activeTrade.entryTime, exitTime: clean[index].time,
      entryPrice: activeTrade.entryPrice, exitPrice,
      pnlPct, pnlCash: equity - activeTrade.startEquity, reason
    });
    activeTrade = null;
  };
  for (let i = 1; i < clean.length; i++) {
    const candle = clean[i];
    const prevClose = closes[i - 1];
    const open = Number.isFinite(Number(candle.open)) && Number(candle.open) > 0 ? Number(candle.open) : closes[i];
    const high = Number.isFinite(Number(candle.high)) && Number(candle.high) > 0 ? Number(candle.high) : Math.max(open, closes[i]);
    const low = Number.isFinite(Number(candle.low)) && Number(candle.low) > 0 ? Number(candle.low) : Math.min(open, closes[i]);
    let intrabarExit = false;
    if (position !== 0 && activeTrade) {
      const entry = activeTrade.entryPrice;
      const stopPrice = stopLossPct > 0 ? entry * (position === 1 ? 1 - stopLossPct/100 : 1 + stopLossPct/100) : null;
      const targetPrice = takeProfitPct > 0 ? entry * (position === 1 ? 1 + takeProfitPct/100 : 1 - takeProfitPct/100) : null;
      let exitPrice = null, reason = '';
      if (position === 1) {
        const stopHit = stopPrice != null && low <= stopPrice;
        const targetHit = targetPrice != null && high >= targetPrice;
        if (stopHit) { exitPrice = open < stopPrice ? open : stopPrice; reason = 'Stop loss'; }
        else if (targetHit) { exitPrice = open > targetPrice ? open : targetPrice; reason = 'Take profit'; }
      } else {
        const stopHit = stopPrice != null && high >= stopPrice;
        const targetHit = targetPrice != null && low <= targetPrice;
        if (stopHit) { exitPrice = open > stopPrice ? open : stopPrice; reason = 'Stop loss'; }
        else if (targetHit) { exitPrice = open < targetPrice ? open : targetPrice; reason = 'Take profit'; }
      }
      // If both levels are touched in one candle, conservatively assume stop loss first.
      if (exitPrice != null) {
        equity *= (1 + position * (exitPrice / prevClose - 1));
        closeTrade(i, exitPrice, reason);
        position = 0;
        intrabarExit = true;
      } else {
        equity *= (1 + position * (closes[i] / prevClose - 1));
      }
    }
    const desired = intrabarExit ? 0 : signalAt(i);
    if (desired !== position) {
      if (position !== 0) closeTrade(i, closes[i], desired === 0 ? 'Signal exit' : 'Reversal');
      if (desired !== 0) {
        const entryFill = closes[i] * (desired === 1 ? 1 + slippageBps/10000 : 1 - slippageBps/10000);
        const beforeEntryCost = equity;
        equity *= (1 - feePerSide);
        activeTrade = { side: desired === 1 ? 'LONG' : 'SHORT', entryTime: candle.time, entryPrice: entryFill, startEquity: beforeEntryCost };
      }
      position = desired;
    }
    curve.push({ index: i, time: candle.time, equity });
  }
  if (position !== 0) closeTrade(clean.length - 1, closes.at(-1), 'End of data');
  if (curve.length) curve[curve.length - 1] = { ...curve[curve.length - 1], equity };
  const wins = trades.filter(t => t.pnlCash > 0), losses = trades.filter(t => t.pnlCash < 0);
  const grossProfit = wins.reduce((s,t) => s + t.pnlCash, 0);
  const grossLoss = Math.abs(losses.reduce((s,t) => s + t.pnlCash, 0));
  const avgWin = wins.length ? grossProfit / wins.length : 0;
  const avgLoss = losses.length ? -grossLoss / losses.length : 0;
  let currentWinStreak = 0, currentLossStreak = 0, maxWinStreak = 0, maxLossStreak = 0;
  trades.forEach(t => {
    if (t.pnlCash > 0) { currentWinStreak++; currentLossStreak = 0; maxWinStreak = Math.max(maxWinStreak, currentWinStreak); }
    else if (t.pnlCash < 0) { currentLossStreak++; currentWinStreak = 0; maxLossStreak = Math.max(maxLossStreak, currentLossStreak); }
    else { currentWinStreak = 0; currentLossStreak = 0; }
  });
  let peak = initial, maxDrawdown = 0;
  curve.forEach(p => { peak = Math.max(peak, p.equity); const dd = peak > 0 ? (peak - p.equity) / peak * 100 : 0; maxDrawdown = Math.max(maxDrawdown, dd); });
  const finalEquity = equity;
  const netReturn = (finalEquity / initial - 1) * 100;
  const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? Infinity : 0) : grossProfit / grossLoss;
  const expectancy = trades.length ? trades.reduce((sum,t)=>sum+t.pnlCash,0)/trades.length : 0;
  // Heuristic diagnostic only; not a probability of profit or investment rating.
  const sampleScore = Math.min(25, trades.length / 2);
  const pfScore = Number.isFinite(profitFactor) ? Math.min(30, Math.max(0, profitFactor) * 15) : (grossProfit > 0 ? 30 : 0);
  const drawdownScore = Math.max(0, 25 - maxDrawdown * 2.5);
  const consistencyScore = trades.length ? Math.max(0, 20 - maxLossStreak * 2) : 0;
  const robustnessScore = Math.round(Math.min(100, sampleScore + pfScore + drawdownScore + consistencyScore));
  return {
    trades, curve, initial, finalEquity, netReturn,
    buyHold: (closes.at(-1) / closes[0] - 1) * 100,
    winRate: trades.length ? wins.length / trades.length * 100 : 0,
    profitFactor, maxDrawdown, tradeCount: trades.length, wins: wins.length, losses: losses.length,
    avgWin, avgLoss, averageWinLossRatio: avgLoss < 0 ? avgWin / Math.abs(avgLoss) : 0,
    expectancy, maxWinStreak, maxLossStreak, currentWinStreak, currentLossStreak,
    robustnessScore, spreadBps, commissionBps, slippageBps,
    stopLossPct, takeProfitPct, estimatedRoundTripCostBps: spreadBps + commissionBps*2 + slippageBps*2,
    candlesUsed: clean.length
  };
}

function advancedPerformance(result) {
  if (!result || result.error) return null;
  const returns = result.trades.map(t => t.pnlPct / 100);
  const mean = returns.length ? returns.reduce((a,b)=>a+b,0)/returns.length : 0;
  const variance = returns.length > 1 ? returns.reduce((a,b)=>a+(b-mean)**2,0)/(returns.length-1) : 0;
  const downside = returns.filter(v=>v<0);
  const downsideDev = downside.length ? Math.sqrt(downside.reduce((a,b)=>a+b*b,0)/downside.length) : 0;
  const sharpeTrade = variance > 0 ? mean/Math.sqrt(variance)*Math.sqrt(returns.length) : 0;
  const sortinoTrade = downsideDev > 0 ? mean/downsideDev*Math.sqrt(returns.length) : 0;
  const recoveryFactor = result.maxDrawdown > 0 ? result.netReturn/result.maxDrawdown : 0;
  // Bootstrap closed-trade returns with a fixed seed for repeatable results.
  let seed = 917341;
  const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const simulations = [];
  if (returns.length) {
    for (let n=0;n<500;n++) {
      let eq = 1;
      for (let i=0;i<returns.length;i++) eq *= (1 + returns[Math.floor(rand()*returns.length)]);
      simulations.push((eq-1)*100);
    }
  }
  simulations.sort((a,b)=>a-b);
  const quantile = q => simulations.length ? simulations[Math.min(simulations.length-1,Math.floor(q*(simulations.length-1)))] : null;
  return { sharpeTrade, sortinoTrade, recoveryFactor, mc5:quantile(.05), mc50:quantile(.5), mc95:quantile(.95), simulations:simulations.length };
}

function optimizeStrategy(candles, base) {
  const configs = [];
  if (base.strategy === 'ema') {
    [8,12,20,30,40].forEach(fast => [34,50,75,100,150].forEach(slow => { if (fast < slow) configs.push({...base,fast,slow}); }));
  } else if (base.strategy === 'rsi') {
    [7,10,14,21].forEach(rsiPeriod => [20,25,30,35].forEach(oversold => [65,70,75,80].forEach(overbought => { if (overbought-oversold>=30) configs.push({...base,rsiPeriod,oversold,overbought}); })));
  } else if (base.strategy === 'macd') {
    [8,12,16].forEach(macdFast => [21,26,32].forEach(macdSlow => [5,9].forEach(macdSignal => { if (macdFast < macdSlow) configs.push({...base,macdFast,macdSlow,macdSignal}); })));
  } else if (base.strategy === 'bollinger') {
    [10,14,20,30].forEach(bbPeriod => [1.5,2,2.5,3].forEach(bbDeviation => configs.push({...base,bbPeriod,bbDeviation})));
  } else {
    [5,8,10,15,20,30,40].forEach(lookback => configs.push({...base,lookback}));
  }
  return configs.map(config=>({config,result:runStrategyBacktest(candles,config)}))
    .filter(x=>!x.result.error && x.result.tradeCount>=2 && Number.isFinite(x.result.netReturn))
    .sort((a,b)=> (b.result.netReturn - .5*b.result.maxDrawdown) - (a.result.netReturn - .5*a.result.maxDrawdown)).slice(0,5);
}

function calculateWindowStability(candles, config) {
  if (!Array.isArray(candles) || candles.length < 240) return { error: 'At least 240 candles are required to compare four historical windows.' };
  const size = Math.floor(candles.length / 4);
  const windows = Array.from({length:4}, (_, index) => {
    const start = index * size;
    const end = index === 3 ? candles.length : start + size;
    const sample = candles.slice(start, end);
    const result = runStrategyBacktest(sample, config);
    return { label: `Window ${index + 1}`, from: sample[0]?.time, to: sample.at(-1)?.time, candles: sample.length, result };
  }).filter(w => !w.result.error);
  if (!windows.length) return { error: 'The available candles could not produce valid window results.' };
  const returns = windows.map(w => w.result.netReturn);
  return {
    windows,
    positiveWindows: returns.filter(v => v > 0).length,
    averageReturn: returns.reduce((a,b) => a+b, 0) / returns.length,
    worstReturn: Math.min(...returns),
    bestReturn: Math.max(...returns),
    returnSpread: Math.max(...returns) - Math.min(...returns)
  };
}

function buildParameterSensitivity(candles, config) {
  const variants = [];
  const add = (label, patch) => {
    const candidate = { ...config, ...patch };
    if (candidate.strategy === 'ema' && candidate.fast >= candidate.slow) return;
    if (candidate.strategy === 'macd' && candidate.macdFast >= candidate.macdSlow) return;
    if (candidate.strategy === 'rsi' && candidate.oversold >= candidate.overbought) return;
    const result = runStrategyBacktest(candles, candidate);
    if (!result.error) variants.push({ label, result });
  };
  if (config.strategy === 'ema') {
    add(`Fast EMA ${Math.max(2, Math.round(config.fast * .8))}`, { fast: Math.max(2, Math.round(config.fast * .8)) });
    add(`Fast EMA ${Math.round(config.fast * 1.2)}`, { fast: Math.round(config.fast * 1.2) });
    add(`Slow EMA ${Math.max(3, Math.round(config.slow * .8))}`, { slow: Math.max(3, Math.round(config.slow * .8)) });
    add(`Slow EMA ${Math.round(config.slow * 1.2)}`, { slow: Math.round(config.slow * 1.2) });
  } else if (config.strategy === 'rsi') {
    add(`RSI period ${Math.max(2, Math.round(config.rsiPeriod * .8))}`, { rsiPeriod: Math.max(2, Math.round(config.rsiPeriod * .8)) });
    add(`RSI period ${Math.round(config.rsiPeriod * 1.2)}`, { rsiPeriod: Math.round(config.rsiPeriod * 1.2) });
    add(`Thresholds ${Math.max(5, config.oversold - 5)}/${Math.min(95, config.overbought + 5)}`, { oversold: Math.max(5, config.oversold - 5), overbought: Math.min(95, config.overbought + 5) });
    add(`Thresholds ${Math.min(45, config.oversold + 5)}/${Math.max(55, config.overbought - 5)}`, { oversold: Math.min(45, config.oversold + 5), overbought: Math.max(55, config.overbought - 5) });
  } else if (config.strategy === 'macd') {
    add(`MACD fast ${Math.max(2, config.macdFast - 2)}`, { macdFast: Math.max(2, config.macdFast - 2) });
    add(`MACD fast ${config.macdFast + 2}`, { macdFast: config.macdFast + 2 });
    add(`MACD slow ${Math.max(config.macdFast + 1, config.macdSlow - 4)}`, { macdSlow: Math.max(config.macdFast + 1, config.macdSlow - 4) });
    add(`MACD slow ${config.macdSlow + 4}`, { macdSlow: config.macdSlow + 4 });
  } else if (config.strategy === 'bollinger') {
    add(`Band period ${Math.max(5, config.bbPeriod - 5)}`, { bbPeriod: Math.max(5, config.bbPeriod - 5) });
    add(`Band period ${config.bbPeriod + 5}`, { bbPeriod: config.bbPeriod + 5 });
    add(`Deviation ${(Math.max(.5, config.bbDeviation - .25)).toFixed(2)}σ`, { bbDeviation: Math.max(.5, config.bbDeviation - .25) });
    add(`Deviation ${(config.bbDeviation + .25).toFixed(2)}σ`, { bbDeviation: config.bbDeviation + .25 });
  } else {
    add(`Lookback ${Math.max(5, config.lookback - 5)}`, { lookback: Math.max(5, config.lookback - 5) });
    add(`Lookback ${config.lookback + 5}`, { lookback: config.lookback + 5 });
  }
  return variants;
}

function StrategyLab({ candles, symbol, timeframe, loading, error }) {
  const [strategy, setStrategy] = useState('ema');
  const [fastPeriod, setFastPeriod] = useState(20);
  const [slowPeriod, setSlowPeriod] = useState(50);
  const [rsiPeriod, setRsiPeriod] = useState(14);
  const [oversold, setOversold] = useState(30);
  const [overbought, setOverbought] = useState(70);
  const [lookback, setLookback] = useState(20);
  const [macdFast, setMacdFast] = useState(12);
  const [macdSlow, setMacdSlow] = useState(26);
  const [macdSignal, setMacdSignal] = useState(9);
  const [bbPeriod, setBbPeriod] = useState(20);
  const [bbDeviation, setBbDeviation] = useState(2);
  const [capital, setCapital] = useState(10000);
  const [spreadBps, setSpreadBps] = useState(1);
  const [commissionBps, setCommissionBps] = useState(0.2);
  const [slippageBps, setSlippageBps] = useState(0.3);
  const [stopLossPct, setStopLossPct] = useState(1);
  const [takeProfitPct, setTakeProfitPct] = useState(2);
  const [runKey, setRunKey] = useState(0);
  const [optimization, setOptimization] = useState([]);
  const [optimizing, setOptimizing] = useState(false);
  const [strategyName, setStrategyName] = useState('My strategy');
  const [savedStrategies, setSavedStrategies] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('tradelab_strategy_library_v1') || '[]');
      return Array.isArray(stored) ? stored.filter(item => item && item.id && item.config) : [];
    } catch { return []; }
  });
  const [selectedSavedId, setSelectedSavedId] = useState('');
  const [libraryMessage, setLibraryMessage] = useState('');
  const [portfolioAllocations, setPortfolioAllocations] = useState(() => { try { return JSON.parse(localStorage.getItem('tradelab_portfolio_allocations_v1') || '{}'); } catch { return {}; } });
  const [portfolioRiskLimit, setPortfolioRiskLimit] = useState(() => { try { const n=Number(localStorage.getItem('tradelab_portfolio_risk_limit_v1')); return Number.isFinite(n)&&n>0?n:5; } catch { return 5; } });
  const [portfolioStress, setPortfolioStress] = useState('severe');
  const [portfolioRiskNotice, setPortfolioRiskNotice] = useState('');
  useEffect(() => { try { localStorage.setItem('tradelab_portfolio_allocations_v1', JSON.stringify(portfolioAllocations)); } catch { /* allocation preferences remain usable for this session */ } }, [portfolioAllocations]);
  useEffect(() => { try { localStorage.setItem('tradelab_portfolio_risk_limit_v1', String(portfolioRiskLimit)); } catch { /* keep setting for this session */ } }, [portfolioRiskLimit]);
  useEffect(() => {
    try { localStorage.setItem('tradelab_strategy_library_v1', JSON.stringify(savedStrategies)); }
    catch (e) { console.warn('Strategy library could not be saved in this browser.', e); setLibraryMessage('Storage is unavailable or full. Export or remove saved strategies.'); }
  }, [savedStrategies]);
  const config = { strategy, fast: fastPeriod, slow: slowPeriod, rsiPeriod, oversold, overbought, lookback, macdFast, macdSlow, macdSignal, bbPeriod, bbDeviation, capital, spreadBps, commissionBps, slippageBps, stopLossPct, takeProfitPct };
  const applyStrategyConfig = saved => {
    if (!saved?.config) return;
    const c = saved.config;
    setStrategy(c.strategy || 'ema');
    setFastPeriod(Number(c.fast) || 20); setSlowPeriod(Number(c.slow) || 50);
    setRsiPeriod(Number(c.rsiPeriod) || 14); setOversold(Number(c.oversold) || 30);
    setOverbought(Number(c.overbought) || 70); setLookback(Number(c.lookback) || 20);
    setMacdFast(Number(c.macdFast) || 12); setMacdSlow(Number(c.macdSlow) || 26);
    setMacdSignal(Number(c.macdSignal) || 9); setBbPeriod(Number(c.bbPeriod) || 20);
    setBbDeviation(Number(c.bbDeviation) || 2); setCapital(Math.max(100, Number(c.capital) || 10000));
    setSpreadBps(Math.max(0, Math.min(100, Number(c.spreadBps ?? 0) || 0)));
    setCommissionBps(Math.max(0, Math.min(100, Number(c.commissionBps ?? 0) || 0)));
    setSlippageBps(Math.max(0, Math.min(100, Number(c.slippageBps ?? c.costBps ?? 0) || 0)));
    setStopLossPct(Math.max(0, Math.min(50, Number(c.stopLossPct ?? 1) || 0)));
    setTakeProfitPct(Math.max(0, Math.min(100, Number(c.takeProfitPct ?? 2) || 0)));
    setStrategyName(saved.name || 'My strategy'); setSelectedSavedId(saved.id);
    setOptimization([]); setRunKey(k => k + 1); setLibraryMessage(`Loaded “${saved.name}”.`);
  };
  const saveCurrentStrategy = () => {
    const name = strategyName.trim();
    if (!name) { setLibraryMessage('Enter a name before saving.'); return; }
    const existing = savedStrategies.find(item => item.id === selectedSavedId);
    if (existing && !window.confirm(`Overwrite the saved strategy “${existing.name}” with the current settings?`)) {
      setLibraryMessage('Save cancelled. Your saved strategy was not changed.'); return;
    }
    const item = { id: existing?.id || `strategy-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, name, config: { ...config }, updatedAt: new Date().toISOString(), createdAt: existing?.createdAt || new Date().toISOString() };
    setSavedStrategies(old => existing ? old.map(x => x.id === existing.id ? item : x) : [item, ...old]);
    setSelectedSavedId(item.id); setLibraryMessage(`“${name}” saved on this device.`);
  };
  const exportStrategies = () => {
    if (!savedStrategies.length) { setLibraryMessage('There are no saved strategies to export.'); return; }
    const payload = { app: 'TradeLab AI', type: 'strategy-library', version: 1, exportedAt: new Date().toISOString(), strategies: savedStrategies };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `tradelab-strategies-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    setLibraryMessage(`Exported ${savedStrategies.length} strateg${savedStrategies.length===1?'y':'ies'} to JSON.`);
  };
  const importStrategies = async event => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw new Error('File is larger than 1 MB.');
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : parsed?.strategies;
      if (!Array.isArray(incoming) || !incoming.length || incoming.length > 200) throw new Error('Expected 1–200 strategies in a TradeLab JSON export.');
      const allowed = ['ema','rsi','breakout','macd','bollinger'];
      const numericRanges = { fast:[2,200], slow:[3,500], rsiPeriod:[2,100], oversold:[1,49], overbought:[51,99], lookback:[2,500], macdFast:[2,100], macdSlow:[3,200], macdSignal:[2,50], bbPeriod:[5,200], bbDeviation:[0.5,4], capital:[100,1000000000], costBps:[0,100], spreadBps:[0,100], commissionBps:[0,100], slippageBps:[0,100], stopLossPct:[0,50], takeProfitPct:[0,100] };
      const valid = incoming.map((item,index) => {
        if (!item || typeof item !== 'object' || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 60 || !item.config || typeof item.config !== 'object') throw new Error(`Strategy ${index+1} has an invalid name or configuration.`);
        const c = item.config;
        if (!allowed.includes(c.strategy)) throw new Error(`Strategy ${index+1} uses an unsupported strategy type.`);
        for (const [key,[min,max]] of Object.entries(numericRanges)) {
          if (c[key] !== undefined && (!Number.isFinite(Number(c[key])) || Number(c[key]) < min || Number(c[key]) > max)) throw new Error(`Strategy ${index+1} has an invalid ${key} value.`);
        }
        if (c.strategy === 'ema' && Number(c.fast ?? 20) >= Number(c.slow ?? 50)) throw new Error(`Strategy ${index+1} must have fast EMA below slow EMA.`);
        if (c.strategy === 'macd' && Number(c.macdFast ?? 12) >= Number(c.macdSlow ?? 26)) throw new Error(`Strategy ${index+1} must have MACD fast below MACD slow.`);
        if (c.oversold !== undefined && c.overbought !== undefined && Number(c.oversold) >= Number(c.overbought)) throw new Error(`Strategy ${index+1} has oversold at or above overbought.`);
        return { ...item, name:item.name.trim(), config:{ ...c } };
      });
      const now = new Date().toISOString();
      const existingNames = new Set(savedStrategies.map(x => x.name.toLowerCase()));
      const imported = valid.map(item => {
        let name = item.name; let suffix = ' (Imported)'; let n = 2;
        while (existingNames.has(name.toLowerCase())) { name = `${item.name}${suffix}${n>2?` ${n}`:''}`; n++; }
        existingNames.add(name.toLowerCase());
        return { id:`strategy-${Date.now()}-${Math.random().toString(36).slice(2,9)}`, name, config:item.config, createdAt:now, updatedAt:now };
      });
      setSavedStrategies(old => [...imported, ...old]); setSelectedSavedId('');
      setLibraryMessage(`Imported ${imported.length} strateg${imported.length===1?'y':'ies'}. Existing saved strategies were not overwritten.`);
    } catch (error) { setLibraryMessage(`Import failed: ${error?.message || 'Invalid JSON file'}`); }
  };
  const duplicateSavedStrategy = id => {
    const source = savedStrategies.find(item => item.id === id);
    if (!source) return;
    const copy = { ...source, id: `strategy-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, name: `${source.name} (Copy)`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), config: { ...source.config } };
    setSavedStrategies(old => [copy, ...old]); setSelectedSavedId(copy.id); setStrategyName(copy.name);
    setLibraryMessage(`Created “${copy.name}”.`);
  };
  const deleteSavedStrategy = id => {
    const item = savedStrategies.find(x => x.id === id);
    if (!item || !window.confirm(`Delete saved strategy “${item.name}”?`)) return;
    setSavedStrategies(old => old.filter(x => x.id !== id));
    if (selectedSavedId === id) setSelectedSavedId('');
    setLibraryMessage(`Deleted “${item.name}”.`);
  };
  const result = useMemo(() => runStrategyBacktest(candles, config), [candles, strategy, fastPeriod, slowPeriod, rsiPeriod, oversold, overbought, lookback, macdFast, macdSlow, macdSignal, bbPeriod, bbDeviation, capital, spreadBps, commissionBps, slippageBps, stopLossPct, takeProfitPct, runKey]);
  const replay = useMemo(() => replayStrategy(candles, config, { stopLossPct, takeProfitPct, horizon: 10, minBars: 60 }), [candles, strategy, fastPeriod, slowPeriod, rsiPeriod, oversold, overbought, lookback, macdFast, macdSlow, macdSignal, bbPeriod, bbDeviation, spreadBps, commissionBps, slippageBps, stopLossPct, takeProfitPct, runKey]);
  const replaySplit = useMemo(() => splitWalkForward(candles.length, { trainFraction: 0.7, minimumTest: 20 }), [candles.length]);
  const outOfSampleReplay = useMemo(() => replaySplit.valid ? replayStrategy(candles, config, { stopLossPct, takeProfitPct, horizon: 10, minBars: 60, startIndex: replaySplit.testStart, endIndex: replaySplit.testEnd - 1 }) : { error: replaySplit.reason, trades: [], metrics: { signals: 0, resolved: 0, unresolved: 0, ambiguous: 0 } }, [candles, replaySplit, strategy, fastPeriod, slowPeriod, rsiPeriod, oversold, overbought, lookback, macdFast, macdSlow, macdSignal, bbPeriod, bbDeviation, spreadBps, commissionBps, slippageBps, stopLossPct, takeProfitPct, runKey]);
  const calibration = useMemo(() => calibrateConfidence(outOfSampleReplay.trades, { minSample: 100 }), [outOfSampleReplay]);
  const money = v => Number.isFinite(v) ? v.toLocaleString(undefined, { style:'currency', currency:'USD', maximumFractionDigits:2 }) : '—';
  const pct = v => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
  const chart = result?.curve || [];
  const minEq = chart.length ? Math.min(...chart.map(p=>p.equity)) : 0;
  const maxEq = chart.length ? Math.max(...chart.map(p=>p.equity)) : 1;
  const range = maxEq - minEq || 1;
  const path = chart.map((p,i)=>`${i===0?'M':'L'} ${20+i/(Math.max(1,chart.length-1))*960} ${12+(maxEq-p.equity)/range*176}`).join(' ');
  const advanced = advancedPerformance(result);
  const splitIndex = Math.floor(candles.length * 0.7);
  const outOfSample = candles.length >= 100 ? runStrategyBacktest(candles.slice(splitIndex), config) : null;
  const windowStability = useMemo(() => calculateWindowStability(candles, config), [candles, strategy, fastPeriod, slowPeriod, rsiPeriod, oversold, overbought, lookback, macdFast, macdSlow, macdSignal, bbPeriod, bbDeviation, capital, spreadBps, commissionBps, slippageBps, stopLossPct, takeProfitPct]);
  const sensitivity = useMemo(() => candles.length >= 60 ? buildParameterSensitivity(candles, config) : [], [candles, strategy, fastPeriod, slowPeriod, rsiPeriod, oversold, overbought, lookback, macdFast, macdSlow, macdSignal, bbPeriod, bbDeviation, capital, spreadBps, commissionBps, slippageBps, stopLossPct, takeProfitPct]);
  const portfolio = useMemo(() => {
    if (savedStrategies.length < 2) return { error: 'Save at least two strategies to build a strategy portfolio.' };
    if (candles.length < 60) return { error: 'At least 60 candles are required to simulate a strategy portfolio.' };
    const members = savedStrategies.map(item => {
      const allocation = Math.max(0, Math.min(100, Number(portfolioAllocations[item.id] ?? (100 / savedStrategies.length)) || 0));
      const backtest = runStrategyBacktest(candles, { ...item.config, capital: 10000 });
      return { item, allocation, result: backtest };
    }).filter(x => !x.result.error);
    const allocationTotal = members.reduce((sum,x)=>sum+x.allocation,0);
    if (!members.length || allocationTotal <= 0) return { error: 'Assign a positive allocation to at least one valid saved strategy.' };
    const length = Math.min(...members.map(x=>x.result.curve.length));
    const curve = Array.from({length},(_,i)=>({ index:i, time:members[0].result.curve[i]?.time, equity: members.reduce((sum,x)=>sum + (x.result.curve[i].equity / x.result.initial) * (x.allocation / allocationTotal) * 10000,0) }));
    let peak=10000, maxDrawdown=0;
    curve.forEach(point=>{ peak=Math.max(peak,point.equity); maxDrawdown=Math.max(maxDrawdown,peak>0?(peak-point.equity)/peak*100:0); });
    const finalEquity=curve.at(-1)?.equity ?? 10000;
    const returns=members.map(x=>({ ...x, series:x.result.curve.slice(1,length).map((point,i)=>point.equity / x.result.curve[i].equity - 1) }));
    const correlation=(a,b)=>{ const n=Math.min(a.length,b.length); if(n<2)return null; const aa=a.slice(0,n),bb=b.slice(0,n),ma=aa.reduce((v,x)=>v+x,0)/n,mb=bb.reduce((v,x)=>v+x,0)/n; let cov=0,va=0,vb=0; for(let i=0;i<n;i++){const da=aa[i]-ma,db=bb[i]-mb;cov+=da*db;va+=da*da;vb+=db*db;} return va>0&&vb>0?cov/Math.sqrt(va*vb):null; };
    const correlations=returns.map(a=>returns.map(b=>correlation(a.series,b.series)));
    const riskMembers=members.map(x=>({ ...x, normalizedAllocation:x.allocation/allocationTotal*100, riskScore:Math.max(0.25,Number(x.result.maxDrawdown)||0.25) }));
    const riskWeightTotal=riskMembers.reduce((sum,x)=>sum+x.normalizedAllocation*x.riskScore,0)||1;
    const riskContributions=riskMembers.map(x=>({ ...x, contributionPct:x.normalizedAllocation*x.riskScore/riskWeightTotal*100, estimatedRiskPct:x.normalizedAllocation*x.riskScore/100 }));
    const stressMultipliers={mild:0.5,moderate:1,severe:1.75,extreme:2.5};
    const stressMultiplier=stressMultipliers[portfolioStress]||1.75;
    const stressLossPct=riskMembers.reduce((sum,x)=>sum+(x.normalizedAllocation/100)*Math.min(100,x.riskScore*stressMultiplier),0);
    const highCorrelationPairs=[];
    for(let i=0;i<correlations.length;i++) for(let j=i+1;j<correlations.length;j++) if(correlations[i][j]!=null&&correlations[i][j]>=0.75) highCorrelationPairs.push({a:members[i].item.name,b:members[j].item.name,value:correlations[i][j]});
    return { members, allocationTotal, curve, finalEquity, netReturn:(finalEquity/10000-1)*100, maxDrawdown, correlations, riskContributions, stressLossPct, stressMultiplier, highCorrelationPairs };
  }, [savedStrategies, candles, portfolioAllocations, portfolioStress]);
  const runOptimization = () => { setOptimizing(true); setOptimization([]); setTimeout(() => { setOptimization(optimizeStrategy(candles, config)); setOptimizing(false); }, 30); };
  return <>
    <div className="welcome"><div><h1>Strategy Lab & Backtesting</h1><div className="muted">Test rule-based strategies against the currently loaded historical candles.</div></div><div className="demo-badge">● HISTORICAL SIMULATION</div></div>
    <div className="card">
      <div className="card-heading"><div><h3>Strategy builder</h3><div className="muted">{symbol} · {timeframe} · {candles.length} candles available</div></div><span className="tag">NO LIVE ORDERS</span></div>
      {(loading || error) && <div className="empty">{loading ? 'Loading historical data…' : error}</div>}
      <div className="order-grid" style={{marginTop:12}}>
        <div className="field"><label>Strategy</label><select value={strategy} onChange={e=>setStrategy(e.target.value)}><option value="ema">EMA crossover</option><option value="rsi">RSI mean-reversion</option><option value="breakout">Price breakout</option><option value="macd">MACD crossover</option><option value="bollinger">Bollinger Bands mean-reversion</option></select></div>
        <div className="field"><label>Starting capital (USD)</label><input type="number" min="100" step="100" value={capital} onChange={e=>setCapital(Math.max(100,Number(e.target.value)||100))}/></div>
        <div className="field"><label>Spread (bps, full spread)</label><input type="number" min="0" max="100" step="0.1" value={spreadBps} onChange={e=>setSpreadBps(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></div>
        <div className="field"><label>Commission (bps per side)</label><input type="number" min="0" max="100" step="0.1" value={commissionBps} onChange={e=>setCommissionBps(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></div>
        <div className="field"><label>Slippage (bps per side)</label><input type="number" min="0" max="100" step="0.1" value={slippageBps} onChange={e=>setSlippageBps(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></div>
        <div className="field"><label>Stop loss (%) · 0 disables</label><input type="number" min="0" max="50" step="0.1" value={stopLossPct} onChange={e=>setStopLossPct(Math.max(0,Math.min(50,Number(e.target.value)||0)))}/></div>
        <div className="field"><label>Take profit (%) · 0 disables</label><input type="number" min="0" max="100" step="0.1" value={takeProfitPct} onChange={e=>setTakeProfitPct(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></div>
        {strategy==='ema' && <><div className="field"><label>Fast EMA</label><input type="number" min="2" max="150" value={fastPeriod} onChange={e=>setFastPeriod(Math.max(2,Math.min(150,Number(e.target.value)||2)))}/></div><div className="field"><label>Slow EMA</label><input type="number" min="3" max="250" value={slowPeriod} onChange={e=>setSlowPeriod(Math.max(3,Math.min(250,Number(e.target.value)||3)))}/></div></>}
        {strategy==='rsi' && <><div className="field"><label>RSI period</label><input type="number" min="2" max="50" value={rsiPeriod} onChange={e=>setRsiPeriod(Math.max(2,Math.min(50,Number(e.target.value)||2)))}/></div><div className="field"><label>Oversold threshold</label><input type="number" min="5" max="45" value={oversold} onChange={e=>setOversold(Math.max(5,Math.min(45,Number(e.target.value)||5)))}/></div><div className="field"><label>Overbought threshold</label><input type="number" min="55" max="95" value={overbought} onChange={e=>setOverbought(Math.max(55,Math.min(95,Number(e.target.value)||55)))}/></div></>}
        {strategy==='breakout' && <div className="field"><label>Breakout lookback candles</label><input type="number" min="5" max="100" value={lookback} onChange={e=>setLookback(Math.max(5,Math.min(100,Number(e.target.value)||5)))}/></div>}
        {strategy==='macd' && <>
          <div className="field"><label>MACD fast EMA</label><input type="number" min="2" max="50" value={macdFast} onChange={e=>setMacdFast(Math.max(2,Math.min(50,Number(e.target.value)||2)))}/></div>
          <div className="field"><label>MACD slow EMA</label><input type="number" min="3" max="100" value={macdSlow} onChange={e=>setMacdSlow(Math.max(3,Math.min(100,Number(e.target.value)||3)))}/></div>
          <div className="field"><label>MACD signal period</label><input type="number" min="2" max="30" value={macdSignal} onChange={e=>setMacdSignal(Math.max(2,Math.min(30,Number(e.target.value)||2)))}/></div>
          {macdFast >= macdSlow && <div className="muted" style={{gridColumn:'1/-1',color:'#fbbf24'}}>For a conventional MACD setup, the fast EMA should be shorter than the slow EMA.</div>}
        </>}
        {strategy==='bollinger' && <>
          <div className="field"><label>Bollinger period</label><input type="number" min="5" max="100" value={bbPeriod} onChange={e=>setBbPeriod(Math.max(5,Math.min(100,Number(e.target.value)||5)))}/></div>
          <div className="field"><label>Standard deviation multiplier</label><input type="number" min="0.5" max="4" step="0.1" value={bbDeviation} onChange={e=>setBbDeviation(Math.max(0.5,Math.min(4,Number(e.target.value)||0.5)))}/></div>
        </>}
      </div>
      <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:16}}><button className="execute-btn" onClick={()=>setRunKey(k=>k+1)} disabled={loading || candles.length<60}>Run backtest</button><span className="muted" style={{fontSize:11}}>Signals use completed candles; positions take effect on the following candle. Estimated round-trip cost: <strong>{(spreadBps + commissionBps * 2 + slippageBps * 2).toFixed(2)} bps</strong> ({((spreadBps + commissionBps * 2 + slippageBps * 2) / 100).toFixed(4)}%). Spread, commission and slippage are applied on entry and exit.</span></div>
    </div>
    <div className="card" style={{marginTop:18,background:'#0b1728'}}>
      <div className="card-heading"><div><h3>Execution-aware replay & out-of-sample validation</h3><div className="muted">{symbol} · {timeframe} · {replay.trades?.length || 0} full-sample events</div></div><span className="tag">PHASE 2.7</span></div>
      {replay.error ? <div className="muted">{replay.error}</div> : <>
        <div className="stats-grid" style={{marginBottom:12}}>
          <div className="card"><div className="stat-label">Replay signals</div><div className="stat-value">{replay.metrics.signals}</div></div>
          <div className="card"><div className="stat-label">Resolved outcomes</div><div className="stat-value">{replay.metrics.resolved}</div></div>
          <div className="card"><div className="stat-label">Replay win rate</div><div className="stat-value">{replay.metrics.winRate == null ? '—' : `${replay.metrics.winRate}%`}</div></div>
          <div className="card"><div className="stat-label">Ambiguous / unresolved</div><div className="stat-value">{replay.metrics.ambiguous} / {replay.metrics.unresolved}</div></div>
        </div>
        <div className="card" style={{marginBottom:14,borderColor:'#31516b'}}><div className="card-heading"><h4>Unseen-data validation (chronological 70/30 split)</h4><span className="tag">OUT OF SAMPLE</span></div>{outOfSampleReplay.error ? <p className="muted">{outOfSampleReplay.error}</p> : <div className="stats-grid"><div><div className="stat-label">Training candles</div><div className="stat-value">{replaySplit.trainCandles}</div></div><div><div className="stat-label">Test candles</div><div className="stat-value">{replaySplit.testCandles}</div></div><div><div className="stat-label">OOS resolved trades</div><div className="stat-value">{outOfSampleReplay.metrics.resolved}</div></div><div><div className="stat-label">OOS win rate</div><div className="stat-value">{outOfSampleReplay.metrics.winRate == null ? '—' : `${outOfSampleReplay.metrics.winRate}%`}</div></div><div><div className="stat-label">OOS expectancy</div><div className="stat-value">{outOfSampleReplay.metrics.expectancyR == null ? '—' : `${outOfSampleReplay.metrics.expectancyR} R`}</div></div><div><div className="stat-label">OOS net result</div><div className="stat-value">{outOfSampleReplay.metrics.netR ?? '—'} R</div></div></div>}</div>
        <div className="card-heading"><h4>Empirical win rate by signal-strength band (out-of-sample only)</h4><span className="muted">Minimum 100 resolved outcomes overall; 100 per band</span></div>
        <div className="table-wrap"><table><thead><tr><th>Strength band</th><th>Sample</th><th>Historical win rate</th><th>Status</th></tr></thead><tbody>{calibration.bins.map(bin=><tr key={bin.range}><td>{bin.range}</td><td>{bin.count}</td><td>{bin.eligible ? `${bin.winRate}%` : '—'}</td><td>{bin.eligible ? 'SAMPLE MET' : 'INSUFFICIENT'}</td></tr>)}</tbody></table></div>
        <p className="muted" style={{fontSize:11,lineHeight:1.6,marginBottom:0}}>{replay.methodology} {calibration.notice} Calibration uses only the unseen 30% test window. The test period is not used to fit indicator parameters. Results remain historical estimates and are not broker fills or forecasts.</p>
      </>}
    </div>
    <div className="card" style={{marginTop:18}}>
      <div className="card-heading"><div><h3>Strategy Library</h3><div className="muted">Save, load, duplicate, import and export strategy configurations on this device.</div></div><span className="tag">{savedStrategies.length} SAVED</span></div>
      <div className="order-grid" style={{marginTop:12,alignItems:'end'}}>
        <div className="field"><label>Strategy name</label><input value={strategyName} onChange={e=>setStrategyName(e.target.value)} maxLength={60} placeholder="e.g. XAUUSD MACD setup"/></div>
        <div className="field"><label>Saved strategies</label><select value={selectedSavedId} onChange={e=>setSelectedSavedId(e.target.value)}><option value="">Select a saved strategy…</option>{savedStrategies.map(item=><option key={item.id} value={item.id}>{item.name} · {String(item.config.strategy || '').toUpperCase()}</option>)}</select></div>
        <button className="execute-btn" onClick={saveCurrentStrategy}>Save / Update</button>
        <button className="execute-btn" style={{background:'#26364e'}} disabled={!selectedSavedId} onClick={()=>applyStrategyConfig(savedStrategies.find(x=>x.id===selectedSavedId))}>Load</button>
        <button className="execute-btn" style={{background:'#26364e'}} disabled={!selectedSavedId} onClick={()=>duplicateSavedStrategy(selectedSavedId)}>Duplicate</button>
        <button className="execute-btn" style={{background:'#713b48'}} disabled={!selectedSavedId} onClick={()=>deleteSavedStrategy(selectedSavedId)}>Delete</button>
        <button className="execute-btn" style={{background:'#26364e'}} onClick={exportStrategies}>Export JSON</button>
        <label className="execute-btn" style={{background:'#26364e',cursor:'pointer',display:'inline-flex',alignItems:'center',justifyContent:'center'}}>Import JSON<input type="file" accept=".json,application/json" onChange={importStrategies} style={{display:'none'}} /></label>
      </div>
      {libraryMessage && <p className="muted" role="status" style={{fontSize:11,marginBottom:0}}>{libraryMessage}</p>}
      {savedStrategies.length > 0 && <div className="table-wrap" style={{marginTop:14}}><table><thead><tr><th>Name</th><th>Strategy</th><th>Last updated</th><th>Actions</th></tr></thead><tbody>{savedStrategies.map(item=><tr key={item.id}><td><strong>{item.name}</strong></td><td>{({ema:'EMA crossover',rsi:'RSI mean-reversion',breakout:'Price breakout',macd:'MACD crossover',bollinger:'Bollinger Bands'})[item.config.strategy] || item.config.strategy}</td><td>{item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '—'}</td><td><div style={{display:'flex',gap:6,flexWrap:'wrap'}}><button className="execute-btn" style={{padding:'7px 10px'}} onClick={()=>applyStrategyConfig(item)}>Load</button><button className="execute-btn" style={{padding:'7px 10px',background:'#26364e'}} onClick={()=>duplicateSavedStrategy(item.id)}>Copy</button><button className="execute-btn" style={{padding:'7px 10px',background:'#713b48'}} onClick={()=>deleteSavedStrategy(item.id)}>Delete</button></div></td></tr>)}</tbody></table></div>}
      <p className="muted" style={{fontSize:10,lineHeight:1.5,marginBottom:0}}>Saved strategies remain in this browser's local storage. They are not synced across devices or accounts and are not sent to a broker.</p>
    </div>
    <div className="card" style={{marginTop:18}}>
      <div className="card-heading"><div><h3>Strategy Portfolio Lab</h3><div className="muted">Combine saved strategies, set capital weights and compare their historical return streams.</div></div><span className="tag">PORTFOLIO SIMULATION</span></div>
      {portfolio.error ? <p className="muted">{portfolio.error}</p> : <>
        <div className="stats-grid" style={{marginTop:12}}>
          <div><div className="stat-label">Combined return</div><div className="stat-value" style={{color:portfolio.netReturn>=0?'#21d6a0':'#fb7185'}}>{pct(portfolio.netReturn)}</div></div>
          <div><div className="stat-label">Simulated final equity</div><div className="stat-value">{money(portfolio.finalEquity)}</div></div>
          <div><div className="stat-label">Portfolio max drawdown</div><div className="stat-value negative">{portfolio.maxDrawdown.toFixed(2)}%</div></div>
          <div><div className="stat-label">Allocation entered</div><div className="stat-value">{portfolio.allocationTotal.toFixed(1)}%</div><div className="muted">Weights are normalized to 100% for simulation.</div></div>
        </div>
        <div className="table-wrap" style={{marginTop:14}}><table><thead><tr><th>Saved strategy</th><th>Type</th><th>Allocation (%)</th><th>Individual return</th><th>Individual drawdown</th></tr></thead><tbody>{portfolio.members.map(({item,allocation,result:memberResult})=><tr key={item.id}><td><strong>{item.name}</strong></td><td>{String(item.config.strategy||'').toUpperCase()}</td><td><input aria-label={`Allocation for ${item.name}`} type="number" min="0" max="100" step="1" value={portfolioAllocations[item.id] ?? (100 / savedStrategies.length).toFixed(1)} onChange={e=>setPortfolioAllocations(old=>({...old,[item.id]:Math.max(0,Math.min(100,Number(e.target.value)||0))}))} style={{width:90}} /></td><td className={memberResult.netReturn>=0?'positive':'negative'}>{pct(memberResult.netReturn)}</td><td>{memberResult.maxDrawdown.toFixed(2)}%</td></tr>)}</tbody></table></div>
        <div className="card-heading" style={{marginTop:18}}><div><h3>Strategy return correlation</h3><div className="muted">Pearson correlation of candle-by-candle equity returns; values near +1 move similarly, near 0 show weak linear relation, and near −1 move oppositely.</div></div></div>
        <div className="table-wrap"><table><thead><tr><th>Strategy</th>{portfolio.members.map(x=><th key={x.item.id}>{x.item.name}</th>)}</tr></thead><tbody>{portfolio.members.map((row,i)=><tr key={row.item.id}><td><strong>{row.item.name}</strong></td>{portfolio.members.map((col,j)=>{const value=portfolio.correlations[i][j];return <td key={col.item.id}>{value==null?'—':value.toFixed(2)}</td>;})}</tr>)}</tbody></table></div>
        <div className="card" style={{marginTop:16,borderColor:'#31516b'}}>
          <div className="card-heading"><div><h3>Portfolio Risk Intelligence</h3><div className="muted">Risk contribution, allocation guidance, exposure limits and scenario analysis.</div></div><span className="tag">RESEARCH MODE</span></div>
          <div className="stats-grid" style={{marginTop:12}}>
            <div><div className="stat-label">Estimated portfolio risk proxy</div><div className="stat-value">{portfolio.riskContributions.reduce((v,x)=>v+x.estimatedRiskPct,0).toFixed(2)}%</div><div className="muted">Allocation-weighted historical drawdown proxy</div></div>
            <div><div className="stat-label">Risk limit</div><div className="stat-value">{portfolioRiskLimit.toFixed(1)}%</div><div className="muted">User-configured advisory threshold</div></div>
            <div><div className="stat-label">Stress loss estimate</div><div className="stat-value negative">-{portfolio.stressLossPct.toFixed(2)}%</div><div className="muted">Historical drawdown proxy × scenario factor</div></div>
            <div><div className="stat-label">High-correlation pairs</div><div className="stat-value">{portfolio.highCorrelationPairs.length}</div><div className="muted">Pairs with correlation ≥ 0.75</div></div>
          </div>
          <div className="order-grid" style={{marginTop:12,alignItems:'end'}}>
            <div className="field"><label>Maximum portfolio risk proxy (%)</label><input type="number" min="0.5" max="50" step="0.5" value={portfolioRiskLimit} onChange={e=>setPortfolioRiskLimit(Math.max(0.5,Math.min(50,Number(e.target.value)||0.5)))}/></div>
            <div className="field"><label>Stress scenario</label><select value={portfolioStress} onChange={e=>setPortfolioStress(e.target.value)}><option value="mild">Mild correction (0.5×)</option><option value="moderate">Moderate shock (1.0×)</option><option value="severe">Severe shock (1.75×)</option><option value="extreme">Extreme shock (2.5×)</option></select></div>
            <button className="execute-btn" onClick={()=>{const scores=portfolio.riskContributions.map(x=>1/Math.max(0.25,x.riskScore));const total=scores.reduce((a,b)=>a+b,0)||1;const next={};portfolio.riskContributions.forEach((x,i)=>{next[x.item.id]=Number((scores[i]/total*100).toFixed(1));});setPortfolioAllocations(next);setPortfolioRiskNotice('Risk-adjusted allocations applied. Review the weights and backtest again before relying on them.');}}>Apply risk-balanced allocation</button>
          </div>
          {portfolioRiskNotice && <p className="muted" role="status">{portfolioRiskNotice}</p>}
          <div className="table-wrap" style={{marginTop:12}}><table><thead><tr><th>Strategy</th><th>Allocation</th><th>Risk score (DD %)</th><th>Share of portfolio risk</th><th>Risk proxy contribution</th></tr></thead><tbody>{portfolio.riskContributions.map(x=><tr key={x.item.id}><td>{x.item.name}</td><td>{x.normalizedAllocation.toFixed(1)}%</td><td>{x.riskScore.toFixed(2)}%</td><td>{x.contributionPct.toFixed(1)}%</td><td>{x.estimatedRiskPct.toFixed(2)}%</td></tr>)}</tbody></table></div>
          {portfolio.riskContributions.reduce((v,x)=>v+x.estimatedRiskPct,0)>portfolioRiskLimit && <p className="negative" role="alert" style={{fontSize:12}}>Advisory exposure limit exceeded. Consider reducing allocations or excluding high-risk strategies. This warning does not block orders.</p>}
          {portfolio.highCorrelationPairs.length>0 ? <div style={{marginTop:12}}><strong style={{color:'#fbbf24'}}>Correlation warnings</strong>{portfolio.highCorrelationPairs.map((x,i)=><p className="muted" key={`${x.a}-${x.b}-${i}`} style={{margin:'6px 0'}}>{x.a} ↔ {x.b}: {x.value.toFixed(2)} — these strategies have historically moved similarly.</p>)}</div> : <p className="muted" style={{marginTop:12}}>No high-correlation strategy pairs detected in the available historical sample.</p>}
          <p className="muted" style={{fontSize:11,marginTop:12}}>Stress testing applies a transparent multiplier to each strategy's historical maximum drawdown, weighted by its portfolio allocation. It is a scenario estimate, not a forecast or VaR model.</p>
        </div>
        <p className="muted" style={{fontSize:11,lineHeight:1.6}}>Simulation starts with a notional $10,000 portfolio and combines each saved strategy's normalized historical equity curve using the entered allocation weights. Weights are normalized if their total is not 100%. This is a research simulation, not an account-level allocation engine; it does not model overlapping positions, shared margin, currency conversion, portfolio-level order netting or live execution.</p>
      </>}
    </div>
    {result?.error ? <div className="card" style={{marginTop:18}}><div className="empty">{result.error}</div></div> : <>
      <div className="stats-grid" style={{marginTop:18}}>
        <div className="card"><div className="stat-label">Net return</div><div className="stat-value" style={{color:result.netReturn>=0?'#21d6a0':'#fb7185'}}>{pct(result.netReturn)}</div><div className="muted">Final equity: {money(result.finalEquity)}</div></div>
        <div className="card"><div className="stat-label">Win rate</div><div className="stat-value">{result.winRate.toFixed(1)}%</div><div className="muted">{result.wins} wins / {result.tradeCount} closed trades</div></div>
        <div className="card"><div className="stat-label">Profit factor</div><div className="stat-value">{Number.isFinite(result.profitFactor)?result.profitFactor.toFixed(2):'∞'}</div><div className="muted">Gross profit ÷ gross loss</div></div>
        <div className="card"><div className="stat-label">Maximum drawdown</div><div className="stat-value" style={{color:'#fb7185'}}>{result.maxDrawdown.toFixed(2)}%</div><div className="muted">Peak-to-trough equity decline</div></div>
      </div>
      <div className="stats-grid" style={{marginTop:18}}>
        <div className="card"><div className="stat-label">Average winning trade</div><div className="stat-value positive">{money(result.avgWin)}</div><div className="muted">Across {result.wins} profitable trades</div></div>
        <div className="card"><div className="stat-label">Average losing trade</div><div className="stat-value negative">{money(result.avgLoss)}</div><div className="muted">Across {result.losses} losing trades</div></div>
        <div className="card"><div className="stat-label">Average win / loss</div><div className="stat-value">{result.averageWinLossRatio ? result.averageWinLossRatio.toFixed(2) : '—'}</div><div className="muted">Average win ÷ absolute average loss</div></div>
        <div className="card"><div className="stat-label">Trade expectancy</div><div className="stat-value" style={{color:result.expectancy>=0?'#21d6a0':'#fb7185'}}>{money(result.expectancy)}</div><div className="muted">Average net P/L per closed trade</div></div>
      </div>
      <div className="stats-grid" style={{marginTop:18}}>
        <div className="card"><div className="stat-label">Maximum win streak</div><div className="stat-value positive">{result.maxWinStreak}</div><div className="muted">Consecutive profitable trades</div></div>
        <div className="card"><div className="stat-label">Maximum loss streak</div><div className="stat-value negative">{result.maxLossStreak}</div><div className="muted">Consecutive losing trades</div></div>
        <div className="card"><div className="stat-label">Robustness diagnostic</div><div className="stat-value">{result.robustnessScore}/100</div><div className="muted">Heuristic score, not a probability</div></div>
        <div className="card"><div className="stat-label">Exit controls</div><div className="stat-value">{result.stopLossPct || result.takeProfitPct ? 'Active' : 'Off'}</div><div className="muted">SL {result.stopLossPct}% · TP {result.takeProfitPct}%</div></div>
      </div>
      <div className="card" style={{marginTop:18}}>
        <div className="card-heading"><div><h3>Equity curve</h3><div className="muted">Start: {money(result.initial)} · End: {money(result.finalEquity)}</div></div><span className="tag">{result.tradeCount} trades</span></div>
        <div style={{height:220,width:'100%'}}><svg viewBox="0 0 1000 205" width="100%" height="100%" preserveAspectRatio="none"><line x1="20" x2="980" y1="188" y2="188" stroke="#26364e"/><line x1="20" x2="980" y1="12" y2="12" stroke="#26364e" strokeDasharray="4 4"/><path d={path} fill="none" stroke={result.netReturn>=0?'#21d6a0':'#fb7185'} strokeWidth="2.5"/><text x="20" y="202" fill="#8290a8" fontSize="10">First candle</text><text x="980" y="202" textAnchor="end" fill="#8290a8" fontSize="10">Last candle</text></svg></div>
        <div className="signal"><span>Buy-and-hold reference (before costs)</span><strong style={{color:result.buyHold>=0?'#21d6a0':'#fb7185'}}>{pct(result.buyHold)}</strong></div>
        <div className="signal"><span>Data window</span><strong>{result.candlesUsed} candles</strong></div>
      </div>
      <div className="stats-grid" style={{marginTop:18}}>
        <div className="card"><div className="stat-label">Trade-based Sharpe</div><div className="stat-value">{advanced ? advanced.sharpeTrade.toFixed(2) : '—'}</div><div className="muted">Not annualized; based on closed-trade returns</div></div>
        <div className="card"><div className="stat-label">Trade-based Sortino</div><div className="stat-value">{advanced ? advanced.sortinoTrade.toFixed(2) : '—'}</div><div className="muted">Downside deviation measure</div></div>
        <div className="card"><div className="stat-label">Recovery factor</div><div className="stat-value">{advanced ? advanced.recoveryFactor.toFixed(2) : '—'}</div><div className="muted">Net return ÷ maximum drawdown</div></div>
        <div className="card"><div className="stat-label">Out-of-sample return</div><div className="stat-value" style={{color:outOfSample && !outOfSample.error && outOfSample.netReturn>=0?'#21d6a0':'#fb7185'}}>{outOfSample && !outOfSample.error ? pct(outOfSample.netReturn) : 'Insufficient data'}</div><div className="muted">Last 30% of candles; parameters unchanged</div></div>
      </div>
      <div className="card" style={{marginTop:18}}>
        <div className="card-heading"><div><h3>Monte Carlo trade-sequence simulation</h3><div className="muted">500 bootstrap paths, resampling the observed closed-trade returns</div></div><span className="tag">SCENARIO ANALYSIS</span></div>
        {advanced && advanced.simulations ? <div className="stats-grid"><div><div className="stat-label">5th percentile</div><div className="stat-value" style={{color:'#fb7185'}}>{pct(advanced.mc5)}</div></div><div><div className="stat-label">Median outcome</div><div className="stat-value">{pct(advanced.mc50)}</div></div><div><div className="stat-label">95th percentile</div><div className="stat-value" style={{color:'#21d6a0'}}>{pct(advanced.mc95)}</div></div></div> : <p className="muted">At least one closed trade is needed for simulation.</p>}
        <p className="muted" style={{fontSize:11,lineHeight:1.6}}>This resamples the strategy's historical trade outcomes; it does not predict future performance and cannot model market regimes absent from the sample.</p>
      </div>
      <div className="card" style={{marginTop:18}}>
        <div className="card-heading"><div><h3>Historical window stability</h3><div className="muted">Applies the current settings independently to four chronological sections of the loaded candle sample.</div></div><span className="tag">CONSISTENCY CHECK</span></div>
        {!windowStability.error ? <>
          <div className="stats-grid"><div><div className="stat-label">Positive windows</div><div className="stat-value">{windowStability.positiveWindows}/{windowStability.windows.length}</div></div><div><div className="stat-label">Average window return</div><div className="stat-value" style={{color:windowStability.averageReturn>=0?'#21d6a0':'#fb7185'}}>{pct(windowStability.averageReturn)}</div></div><div><div className="stat-label">Worst window</div><div className="stat-value negative">{pct(windowStability.worstReturn)}</div></div><div><div className="stat-label">Return spread</div><div className="stat-value">{windowStability.returnSpread.toFixed(2)}%</div></div></div>
          <div className="table-wrap" style={{marginTop:12}}><table><thead><tr><th>Window</th><th>Candles</th><th>Closed trades</th><th>Net return</th><th>Max drawdown</th><th>Profit factor</th></tr></thead><tbody>{windowStability.windows.map(w=><tr key={w.label}><td>{w.label}</td><td>{w.candles}</td><td>{w.result.tradeCount}</td><td className={w.result.netReturn>=0?'positive':'negative'}>{pct(w.result.netReturn)}</td><td>{w.result.maxDrawdown.toFixed(2)}%</td><td>{Number.isFinite(w.result.profitFactor)?w.result.profitFactor.toFixed(2):'∞'}</td></tr>)}</tbody></table></div>
        </> : <p className="muted">{windowStability.error}</p>}
        <p className="muted" style={{fontSize:11,lineHeight:1.6}}>This is a chronological consistency diagnostic, not a walk-forward optimization. Each window uses the same settings; small samples and regime changes can materially affect the figures.</p>
      </div>
      <div className="card" style={{marginTop:18}}>
        <div className="card-heading"><div><h3>Parameter sensitivity</h3><div className="muted">Shows how nearby parameter changes affect the same historical sample.</div></div><span className="tag">STABILITY CHECK</span></div>
        {sensitivity.length ? <div className="table-wrap"><table><thead><tr><th>Parameter variation</th><th>Net return</th><th>Max drawdown</th><th>Trades</th><th>Profit factor</th></tr></thead><tbody>{sensitivity.map((v,i)=><tr key={`${v.label}-${i}`}><td>{v.label}</td><td className={v.result.netReturn>=0?'positive':'negative'}>{pct(v.result.netReturn)}</td><td>{v.result.maxDrawdown.toFixed(2)}%</td><td>{v.result.tradeCount}</td><td>{Number.isFinite(v.result.profitFactor)?v.result.profitFactor.toFixed(2):'∞'}</td></tr>)}</tbody></table></div> : <p className="muted">At least 60 valid candles are required for parameter sensitivity.</p>}
        <p className="muted" style={{fontSize:11,lineHeight:1.6}}>Nearby settings are diagnostic alternatives, not optimized recommendations. Similar results across variants may indicate less parameter dependence; this does not establish future profitability.</p>
      </div>
      <div className="card" style={{marginTop:18}}>
        <div className="card-heading"><div><h3>Parameter optimizer</h3><div className="muted">Tests a bounded set of parameter combinations on the currently loaded candles.</div></div><button className="execute-btn" onClick={runOptimization} disabled={loading || optimizing || candles.length<60}>{optimizing?'Optimizing…':'Optimize strategy'}</button></div>
        {optimization.length ? <div className="table-wrap"><table><thead><tr><th>Rank</th><th>Parameters</th><th>Net return</th><th>Max drawdown</th><th>Trades</th><th>Profit factor</th></tr></thead><tbody>{optimization.map((item,i)=><tr key={i}><td>{i+1}</td><td>{item.config.strategy==='ema'?`EMA ${item.config.fast}/${item.config.slow}`:item.config.strategy==='rsi'?`RSI ${item.config.rsiPeriod}, ${item.config.oversold}/${item.config.overbought}`:item.config.strategy==='macd'?`MACD ${item.config.macdFast}/${item.config.macdSlow}/${item.config.macdSignal}`:item.config.strategy==='bollinger'?`Bollinger ${item.config.bbPeriod}, ${item.config.bbDeviation}σ`:`Breakout ${item.config.lookback}`}</td><td className={item.result.netReturn>=0?'positive':'negative'}>{pct(item.result.netReturn)}</td><td>{item.result.maxDrawdown.toFixed(2)}%</td><td>{item.result.tradeCount}</td><td>{Number.isFinite(item.result.profitFactor)?item.result.profitFactor.toFixed(2):'∞'}</td></tr>)}</tbody></table></div> : <p className="muted" style={{fontSize:11}}>{optimizing?'Evaluating candidate settings…':'Run the optimizer to compare candidate settings. It ranks by return penalized for drawdown; it does not guarantee a better live result.'}</p>}
      </div>
      <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Closed trades</h3><span className="muted">Most recent 20 shown · {result.tradeCount} total</span></div><div className="table-wrap"><table><thead><tr><th>#</th><th>Side</th><th>Entry time</th><th>Exit time</th><th>Entry</th><th>Exit</th><th>Net P/L</th><th>Exit reason</th></tr></thead><tbody>{result.trades.length===0?<tr><td colSpan="8" className="empty">No completed trades for this strategy and data window.</td></tr>:result.trades.slice(-20).reverse().map(t=><tr key={t.id}><td>{t.id}</td><td className={t.side==='LONG'?'positive':'negative'}>{t.side}</td><td>{t.entryTime}</td><td>{t.exitTime}</td><td>{t.entryPrice.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1:symbol==='XAUUSD'?2:5)}</td><td>{t.exitPrice.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1:symbol==='XAUUSD'?2:5)}</td><td className={t.pnlCash>=0?'positive':'negative'}>{money(t.pnlCash)} ({pct(t.pnlPct)})</td><td>{t.reason}</td></tr>)}</tbody></table></div></div>
    </>}
    <div className="card" style={{marginTop:18,borderColor:'#5b4520'}}><p className="muted" style={{fontSize:11,lineHeight:1.7,margin:0}}><strong style={{color:'#fbbf24'}}>Backtest limitations:</strong> Sharpe and Sortino are trade-based, not annualized; the out-of-sample split uses the final 30% but is still the same downloaded sample; optimizer rankings are in-sample and can overfit; Monte Carlo only resamples observed trades. This is a local historical simulation using the currently fetched candle sample, not a broker-grade tester. Stop-loss/take-profit checks use candle high/low; if both levels are touched in one candle, the stop is assumed first. Gap-through stops fill at the candle open when worse. Entry/exit costs are estimates; the model still assumes full-equity exposure and does not model margin, swaps, changing spreads, liquidity, partial fills or market impact. The robustness score is a heuristic diagnostic, not a probability or rating. Results can be distorted by the limited candle sample and are not a forecast. Test on more data and out-of-sample periods before relying on any strategy.</p></div>
  </>;
}



function RiskCentre({ symbol, marketPrice }) {
  const [balance, setBalance] = useState(10000);
  const [riskPct, setRiskPct] = useState(1);
  const [dailyLimitPct, setDailyLimitPct] = useState(3);
  const [drawdownLimitPct, setDrawdownLimitPct] = useState(10);
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');
  const [dailyLoss, setDailyLoss] = useState(0);
  const [peakBalance, setPeakBalance] = useState(10000);
  const [riskMode, setRiskMode] = useState('fixed');
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [settingsError, setSettingsError] = useState('');

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch('/api/trading/risk/settings', { credentials: 'include' });
        const result = await response.json();
        if (!response.ok || result.ok === false) throw new Error(result.error || 'Unable to load risk settings.');
        const saved = result.userSettings || {};
        if (!active) return;
        if (Number.isFinite(Number(saved.accountEquity))) { setBalance(Number(saved.accountEquity)); setPeakBalance(Number(saved.peakEquity ?? saved.accountEquity)); }
        if (Number.isFinite(Number(saved.riskPerTradePct))) setRiskPct(Number(saved.riskPerTradePct));
        if (Number.isFinite(Number(saved.dailyLossLimitPct))) setDailyLimitPct(Number(saved.dailyLossLimitPct));
        if (Number.isFinite(Number(saved.maxDrawdownPct))) setDrawdownLimitPct(Number(saved.maxDrawdownPct));
        if (Number.isFinite(Number(saved.currentDailyLoss))) setDailyLoss(Number(saved.currentDailyLoss));
        if (saved.riskMode === 'fixed' || saved.riskMode === 'percentage') setRiskMode(saved.riskMode);
        setSettingsMessage(saved.updatedAt ? 'Cloud settings loaded.' : 'Default settings loaded. Save to sync them to your account.');
      } catch (error) {
        if (active) setSettingsError(error.message || 'Unable to load cloud risk settings.');
      } finally { if (active) setSettingsLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const saveRiskSettings = async () => {
    setSettingsSaving(true); setSettingsError(''); setSettingsMessage('');
    try {
      const response = await fetch('/api/trading/risk/settings', {
        method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountEquity: balance, riskPerTradePct: riskPct, dailyLossLimitPct: dailyLimitPct, maxDrawdownPct: drawdownLimitPct, currentDailyLoss: dailyLoss, peakEquity: peakBalance, riskMode })
      });
      const result = await response.json();
      if (!response.ok || result.ok === false) throw new Error(result.error || 'Unable to save risk settings.');
      setSettingsMessage('Risk settings saved to your account.');
    } catch (error) { setSettingsError(error.message || 'Unable to save risk settings.'); }
    finally { setSettingsSaving(false); }
  };

  const price = Number(marketPrice);
  const entryValue = Number(entry) || (Number.isFinite(price) && price > 0 ? price : 0);
  const stopValue = Number(stop);
  const targetValue = Number(target);
  const stopDistance = Math.abs(entryValue - stopValue);
  const targetDistance = Math.abs(targetValue - entryValue);
  const riskCash = balance * riskPct / 100;
  const dailyLimitCash = balance * dailyLimitPct / 100;
  const drawdownCash = Math.max(0, (peakBalance - balance) / Math.max(peakBalance, 1) * 100);
  const rewardRisk = stopDistance > 0 ? targetDistance / stopDistance : 0;
  const estimatedUnits = stopDistance > 0 ? riskCash / stopDistance : 0;
  const estimatedLots = estimatedUnits / 100000;
  const dailyUsed = dailyLimitCash > 0 ? dailyLoss / dailyLimitCash * 100 : 0;
  const valid = balance > 0 && riskPct > 0 && riskPct <= 5 && entryValue > 0 && stopDistance > 0 && targetDistance > 0;
  const directionValid = targetValue > entryValue && stopValue < entryValue || targetValue < entryValue && stopValue > entryValue;
  const blocked = dailyLoss >= dailyLimitCash || drawdownCash >= drawdownLimitPct;
  const field = (label, value, setter, step='any') => <div className="field"><label>{label}</label><input type="number" min="0" step={step} value={value} onChange={e=>setter(e.target.value)} /></div>;

  return <>
    <div className="welcome"><div><h1>Risk Centre</h1><div className="muted">Position sizing, trade risk and account protection calculator.</div></div><div className="demo-badge">● RISK CONTROLS · CALCULATOR ONLY</div></div>
    <div className="card">
      <div className="card-heading"><div><h3>Account risk settings</h3><div className="muted">Configure the account assumptions and loss limits.</div></div><span className="tag">NO BROKER ENFORCEMENT</span></div>
      <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',marginTop:12,marginBottom:8}}>
        <button className="primary-button" type="button" onClick={saveRiskSettings} disabled={settingsSaving || settingsLoading}>{settingsSaving ? 'Saving…' : 'Save risk settings'}</button>
        <span className="muted" style={{fontSize:11}}>{settingsLoading ? 'Loading account settings…' : settingsMessage}</span>
        {settingsError && <span className="negative" style={{fontSize:11}}>{settingsError}</span>}
      </div>
      <div className="order-grid" style={{marginTop:12}}>
        {field('Account equity (USD)', balance, v=>{const n=Math.max(0,Number(v)||0);setBalance(n);setPeakBalance(old=>Math.max(old,n));},'100')}
        <div className="field"><label>Risk per trade (%)</label><input type="number" min="0.1" max="5" step="0.1" value={riskPct} onChange={e=>setRiskPct(Math.max(0.1,Math.min(5,Number(e.target.value)||0.1)))}/></div>
        <div className="field"><label>Daily loss limit (%)</label><input type="number" min="0.5" max="20" step="0.5" value={dailyLimitPct} onChange={e=>setDailyLimitPct(Math.max(0.5,Math.min(20,Number(e.target.value)||0.5)))}/></div>
        <div className="field"><label>Maximum account drawdown (%)</label><input type="number" min="1" max="50" step="1" value={drawdownLimitPct} onChange={e=>setDrawdownLimitPct(Math.max(1,Math.min(50,Number(e.target.value)||1)))}/></div>
        {field('Current daily loss (USD)', dailyLoss, v=>setDailyLoss(Math.max(0,Number(v)||0)),'10')}
        {field('Peak account equity (USD)', peakBalance, v=>setPeakBalance(Math.max(balance,Number(v)||balance)),'100')}
      </div>
    </div>
    <div className="card" style={{marginTop:18}}>
      <div className="card-heading"><div><h3>Position size calculator</h3><div className="muted">{symbol} · Uses selected market quote as the initial entry when available.</div></div><span className="tag">ESTIMATE</span></div>
      <div className="order-grid" style={{marginTop:12}}>
        {field('Entry price', entry, setEntry)}
        {field('Stop-loss price', stop, setStop)}
        {field('Take-profit price', target, setTarget)}
      </div>
      <div className="stats-grid" style={{marginTop:18}}>
        <div className="card"><div className="stat-label">Cash risk allowance</div><div className="stat-value">${riskCash.toFixed(2)}</div><div className="muted">{riskPct.toFixed(1)}% of account equity</div></div>
        <div className="card"><div className="stat-label">Stop distance</div><div className="stat-value">{stopDistance ? stopDistance.toFixed(5) : '—'}</div><div className="muted">Absolute price difference</div></div>
        <div className="card"><div className="stat-label">Illustrative position units</div><div className="stat-value">{estimatedUnits ? estimatedUnits.toFixed(0) : '—'}</div><div className="muted">Simplified price-unit estimate</div></div>
        <div className="card"><div className="stat-label">Reward / risk</div><div className="stat-value">{rewardRisk ? `${rewardRisk.toFixed(2)} : 1` : '—'}</div><div className="muted">Based on entry, stop and target</div></div>
      </div>
      <div className="signal"><span>Illustrative standard-lot equivalent</span><strong>{estimatedLots ? estimatedLots.toFixed(4) : '—'} lots</strong></div>
      {!valid || !directionValid ? <p className="muted" style={{fontSize:11}}>Enter a valid account, entry, stop-loss and take-profit. For a BUY, stop must be below entry and target above; for a SELL, the reverse applies.</p> : <p className="muted" style={{fontSize:11}}>At the entered stop distance, the simplified calculation estimates a maximum loss of about ${riskCash.toFixed(2)} before fees, slippage and currency conversion.</p>}
      <div className="card" style={{marginTop:12,borderColor:blocked?'#fb7185':'#245b4d'}}><div className="card-heading"><h3>Risk guard status</h3><span className={`tag`}>{blocked?'LIMIT BREACHED':'WITHIN CONFIGURED LIMITS'}</span></div><div className="signal"><span>Daily loss usage</span><strong>{dailyUsed.toFixed(1)}% (${dailyLoss.toFixed(2)} / ${dailyLimitCash.toFixed(2)})</strong></div><div style={{height:8,background:'#26364e',borderRadius:8,overflow:'hidden'}}><div style={{height:'100%',width:`${Math.min(100,dailyUsed)}%`,background:dailyUsed>=100?'#fb7185':'#20d6a1'}}/></div><div className="signal"><span>Peak-to-current drawdown</span><strong>{drawdownCash.toFixed(2)}% / {drawdownLimitPct.toFixed(1)}%</strong></div><div style={{height:8,background:'#26364e',borderRadius:8,overflow:'hidden'}}><div style={{height:'100%',width:`${Math.min(100,drawdownCash/drawdownLimitPct*100)}%`,background:drawdownCash>=drawdownLimitPct?'#fb7185':'#20d6a1'}}/></div>{blocked && <p className="negative" style={{fontSize:12}}>Configured loss threshold reached. The calculator flags elevated risk; it does not block orders at the broker.</p>}</div>
    </div>
    <div className="card" style={{marginTop:18,borderColor:'#5b4520'}}><p className="muted" style={{fontSize:11,lineHeight:1.7,margin:0}}><strong style={{color:'#fbbf24'}}>Important sizing limitation:</strong> Position units are a simplified price-distance calculation, not broker-accurate forex lot sizing. Contract sizes, quote-currency conversion, tick values, leverage, margin, spread, commissions and slippage differ by instrument and broker. Daily loss and drawdown inputs are manually maintained. These controls are advisory only and are not connected to live order execution.</p></div>
  </>;
}

function TradeJournal({ defaultSymbol = 'EURUSD', marketPrice }) {
  const storageKey = 'tradelab_trade_journal_v1';
  const [entries, setEntries] = useState(() => {
    try { const saved = localStorage.getItem(storageKey); const parsed = saved ? JSON.parse(saved) : []; return Array.isArray(parsed) ? parsed : []; }
    catch { return []; }
  });
  const [form, setForm] = useState({ symbol: defaultSymbol, direction: 'BUY', entry: marketPrice || '', units: '1000', setup: 'Trend continuation', notes: '', tags: '', entryReason: '', emotion: 'Calm / disciplined', mistake: false, lesson: '' });
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [marketFilter, setMarketFilter] = useState('ALL');
  const [closeInputs, setCloseInputs] = useState({});
  const [closeMeta, setCloseMeta] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(entries)); } catch (e) { console.warn('Journal storage unavailable', e); } }, [entries]);
  useEffect(() => { setForm(old => ({ ...old, symbol: defaultSymbol, entry: old.symbol !== defaultSymbol || !old.entry || old.entry === '—' ? (marketPrice && marketPrice !== '—' ? marketPrice : '') : old.entry })); }, [defaultSymbol, marketPrice]);

  const closed = entries.filter(t => t.status === 'CLOSED');
  const wins = closed.filter(t => t.pnl > 0), losses = closed.filter(t => t.pnl < 0);
  const net = closed.reduce((s,t) => s + Number(t.pnl || 0), 0);
  const grossWin = wins.reduce((s,t) => s + t.pnl, 0), grossLoss = Math.abs(losses.reduce((s,t) => s + t.pnl, 0));
  const winRate = closed.length ? wins.length / closed.length * 100 : 0;
  const profitFactor = grossLoss ? grossWin / grossLoss : grossWin ? Infinity : 0;
  const avgWin = wins.length ? grossWin / wins.length : 0, avgLoss = losses.length ? grossLoss / losses.length : 0;
  const markets = [...new Set(entries.map(t => t.symbol))];
  const visible = entries.filter(t => (statusFilter === 'ALL' || t.status === statusFilter) && (marketFilter === 'ALL' || t.symbol === marketFilter) && `${t.symbol} ${t.direction} ${t.setup} ${t.notes} ${t.tags} ${t.entryReason || ''} ${t.exitReason || ''} ${t.emotion || ''} ${t.lesson || ''}`.toLowerCase().includes(query.toLowerCase()));
  const equity = closed.slice().reverse().reduce((arr,t) => [...arr, (arr.length ? arr[arr.length-1] : 0) + Number(t.pnl || 0)], [0]);
  const chartW = 600, chartH = 125, minEq = Math.min(0,...equity), maxEq = Math.max(0,...equity), rangeEq = maxEq-minEq || 1;
  const equityPoints = equity.map((v,i) => `${equity.length < 2 ? chartW/2 : 12 + i/(equity.length-1)*(chartW-24)},${chartH-12-(v-minEq)/rangeEq*(chartH-24)}`).join(' ');
  const money = v => `${v < 0 ? '-' : ''}$${Math.abs(v).toFixed(2)}`;

  function addEntry(e) {
    e.preventDefault();
    const entry = Number(form.entry), units = Number(form.units);
    if (!form.symbol || !Number.isFinite(entry) || entry <= 0 || !Number.isFinite(units) || units <= 0) { setMessage('Enter a valid entry price and position units.'); return; }
    const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`, symbol: form.symbol.toUpperCase().trim(), direction: form.direction, entry, units, setup: form.setup, notes: form.notes.trim(), tags: form.tags.trim(), entryReason: form.entryReason.trim(), emotion: form.emotion, mistake: !!form.mistake, lesson: form.lesson.trim(), exitReason: '', status: 'OPEN', openedAt: new Date().toISOString(), closedAt: null, exit: null, pnl: null };
    setEntries(old => [item, ...old]);
    setForm(old => ({ ...old, entry: marketPrice || '', notes: '', tags: '', entryReason: '', mistake: false, lesson: '' }));
    setMessage('Trade journal entry saved on this device.');
  }
  function closeEntry(id) {
    const exit = Number(closeInputs[id]);
    if (!Number.isFinite(exit) || exit <= 0) { setMessage('Enter a valid exit price before closing.'); return; }
    setEntries(old => old.map(t => t.id !== id || t.status !== 'OPEN' ? t : { ...t, exit, exitReason: (closeMeta[id]?.reason || '').trim(), closedAt: new Date().toISOString(), status: 'CLOSED', pnl: (t.direction === 'BUY' ? exit-t.entry : t.entry-exit) * t.units }));
    setMessage('Trade marked closed and P/L calculated using price difference × units.');
  }
  function deleteEntry(id) { if (window.confirm('Delete this journal entry?')) setEntries(old => old.filter(t => t.id !== id)); }
  function exportCsv() {
    const cols = ['symbol','direction','status','entry','exit','units','pnl','setup','tags','entryReason','exitReason','emotion','mistake','lesson','notes','openedAt','closedAt'];
    const quote = v => `"${String(v ?? '').replace(/"/g,'""')}"`;
    const csv = [cols.join(','), ...entries.map(t => cols.map(k => quote(t[k])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8;'}));
    const a = document.createElement('a'); a.href = url; a.download = 'tradelab-trade-journal.csv'; a.click(); URL.revokeObjectURL(url);
  }

  const inputStyle = {width:'100%',background:'#0b1728',border:'1px solid #2b3b52',color:'#fff',borderRadius:6,padding:10,fontSize:12};
  const labelStyle = {display:'block',fontSize:11,color:'#8492a9',marginBottom:6};
  const smallBtn = {background:'#1c2a40',border:'1px solid #33445e',color:'#dbeafe',borderRadius:6,padding:'8px 10px',fontSize:11};
  return <>
    <div className="welcome"><div><h1>Trade Journal</h1><div className="muted">Record, review and learn from your simulated trading decisions.</div></div><div style={{display:'flex',gap:8,alignItems:'center'}}><span className="demo-badge">● PERSONAL / DEMO</span><button style={smallBtn} onClick={exportCsv}>Export CSV</button></div></div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">Closed-trade net P/L</div><div className={`stat-value ${net>=0?'positive':'negative'}`}>{money(net)}</div><div className="muted">{closed.length} closed trades</div></div>
      <div className="card"><div className="stat-label">Win rate</div><div className="stat-value">{winRate.toFixed(1)}%</div><div className="muted">{wins.length} wins · {losses.length} losses</div></div>
      <div className="card"><div className="stat-label">Profit factor</div><div className="stat-value">{profitFactor === Infinity ? '∞' : profitFactor.toFixed(2)}</div><div className="muted">Gross profit ÷ gross loss</div></div>
      <div className="card"><div className="stat-label">Open positions</div><div className="stat-value">{entries.filter(t=>t.status==='OPEN').length}</div><div className="muted">Awaiting manual close</div></div>
    </div>
    <div className="dashboard-grid" style={{gridTemplateColumns:'minmax(300px,0.9fr) minmax(0,1.5fr)'}}>
      <form className="card" onSubmit={addEntry}>
        <div className="card-heading"><h3>Record a trade</h3><span className="tag">MANUAL ENTRY</span></div>
        <div className="order-grid">
          <div className="field"><label>Instrument</label><input style={inputStyle} value={form.symbol} onChange={e=>setForm({...form,symbol:e.target.value.toUpperCase()})} placeholder="EURUSD" required/></div>
          <div className="field"><label>Direction</label><select style={inputStyle} value={form.direction} onChange={e=>setForm({...form,direction:e.target.value})}><option>BUY</option><option>SELL</option></select></div>
          <div className="field"><label>Entry price</label><input style={inputStyle} type="number" step="any" min="0" value={form.entry} onChange={e=>setForm({...form,entry:e.target.value})} required/></div>
          <div className="field"><label>Position units</label><input style={inputStyle} type="number" step="any" min="0" value={form.units} onChange={e=>setForm({...form,units:e.target.value})} required/></div>
        </div>
        <div className="field"><label>Setup / strategy</label><select style={inputStyle} value={form.setup} onChange={e=>setForm({...form,setup:e.target.value})}><option>Trend continuation</option><option>Breakout</option><option>Pullback</option><option>Support / resistance</option><option>Reversal</option><option>News / event</option><option>Other</option></select></div>
        <div className="field"><label>Tags (comma separated)</label><input style={inputStyle} value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} placeholder="London session, EMA, patience"/></div>
        <div className="field"><label>Why did you enter? (entry confirmation)</label><textarea style={{...inputStyle,minHeight:58,resize:'vertical'}} value={form.entryReason} onChange={e=>setForm({...form,entryReason:e.target.value})} placeholder="e.g. EMA alignment, breakout retest, volume confirmation"/></div>
        <div className="field"><label>Emotional state</label><select style={inputStyle} value={form.emotion} onChange={e=>setForm({...form,emotion:e.target.value})}><option>Calm / disciplined</option><option>Confident</option><option>Fearful</option><option>Greedy</option><option>Impatient</option><option>Revenge trading</option><option>Uncertain</option></select></div>
        <label style={{display:'flex',gap:8,alignItems:'center',fontSize:12,margin:'8px 0'}}><input type="checkbox" checked={form.mistake} onChange={e=>setForm({...form,mistake:e.target.checked})}/> This trade involved a mistake / rule violation</label>
        <div className="field"><label>Lesson to remember</label><textarea style={{...inputStyle,minHeight:54,resize:'vertical'}} value={form.lesson} onChange={e=>setForm({...form,lesson:e.target.value})} placeholder="What will I repeat or change next time?"/></div>
        <div className="field"><label>Trade notes</label><textarea style={{...inputStyle,minHeight:76,resize:'vertical'}} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Why did you take this trade? What confirmed the setup?"/></div>
        <button className="execute-btn" type="submit">＋ Save journal entry</button>
        {message && <p className="muted" style={{lineHeight:1.5}}>{message}</p>}
        <p className="muted" style={{fontSize:10,lineHeight:1.6}}>Entries are stored in this browser on this device. This form does not send or execute broker orders. New review fields are saved with each entry; older records remain available.</p>
      </form>
      <div className="card">
        <div className="card-heading"><h3>Closed-trade equity curve</h3><span className="muted">Cumulative realised P/L</span></div>
        {closed.length < 1 ? <div className="empty">Close a journal trade to start building your performance curve.</div> : <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{width:'100%',height:155,overflow:'visible'}}><line x1="0" y1={chartH-12-(0-minEq)/rangeEq*(chartH-24)} x2={chartW} y2={chartH-12-(0-minEq)/rangeEq*(chartH-24)} stroke="#52627a" strokeDasharray="4 4"/><polyline points={equityPoints} fill="none" stroke="#20d6a1" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/></svg>}
        <div className="stats-grid" style={{gridTemplateColumns:'1fr 1fr',marginTop:14,marginBottom:0}}><div><div className="stat-label">Average win</div><div className="stat-value positive">{money(avgWin)}</div></div><div><div className="stat-label">Average loss</div><div className="stat-value negative">{money(-avgLoss)}</div></div></div>
        <p className="muted" style={{fontSize:10,lineHeight:1.6,marginTop:16}}>P/L is an estimate calculated as price movement × units. It does not include contract specifications, pip/tick values, currency conversion, spread, commissions, swaps or slippage.</p>
      </div>
    </div>
    <div className="card" style={{marginTop:18}}>
      <div className="card-heading" style={{flexWrap:'wrap'}}><h3>Trade history</h3><span className="muted">{visible.length} of {entries.length} records</span></div>
      <div style={{display:'grid',gridTemplateColumns:'minmax(160px,2fr) repeat(2,minmax(120px,1fr))',gap:9,marginBottom:14}}>
        <input style={inputStyle} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search symbol, setup, notes…"/>
        <select style={inputStyle} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="ALL">All statuses</option><option value="OPEN">Open</option><option value="CLOSED">Closed</option></select>
        <select style={inputStyle} value={marketFilter} onChange={e=>setMarketFilter(e.target.value)}><option value="ALL">All instruments</option>{markets.map(m=><option key={m}>{m}</option>)}</select>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Side</th><th>Entry</th><th>Exit</th><th>Units</th><th>Setup / review</th><th>Status / P&amp;L</th><th>Exit reason / action</th></tr></thead>
        <tbody>{visible.length===0 ? <tr><td colSpan="8" className="empty">No journal records match. Add a trade using the form above.</td></tr> : visible.map(t=><tr key={t.id}>
          <td><strong>{t.symbol}</strong><div className="muted">{new Date(t.openedAt).toLocaleString()}</div></td><td className={t.direction==='BUY'?'positive':'negative'}>{t.direction}</td><td>{t.entry}</td><td>{t.exit ?? '—'}</td><td>{Number(t.units).toLocaleString()}</td>
          <td><strong>{t.setup}</strong><div className="muted" style={{maxWidth:230,whiteSpace:'normal'}}>{t.tags || 'No tags'} · {t.emotion || 'Emotion not recorded'}{t.mistake ? ' · RULE BREAK' : ''}</div><div className="muted" style={{maxWidth:230,whiteSpace:'normal',marginTop:4}}>{t.entryReason || t.notes || 'No entry rationale recorded'}{t.lesson ? ` · Lesson: ${t.lesson}` : ''}</div></td>
          <td>{t.status==='OPEN' ? <span className="tag">OPEN</span> : <span className={t.pnl>=0?'positive':'negative'}>{money(t.pnl)}</span>}</td>
          <td>{t.status==='OPEN' ? <div style={{display:'grid',gap:5,minWidth:150}}><input aria-label="Exit price" type="number" step="any" min="0" placeholder="Exit price" value={closeInputs[t.id] || ''} onChange={e=>setCloseInputs({...closeInputs,[t.id]:e.target.value})} style={{...inputStyle,padding:7}}/><input aria-label="Exit reason" placeholder="Exit reason (optional)" value={closeMeta[t.id]?.reason || ''} onChange={e=>setCloseMeta({...closeMeta,[t.id]:{...closeMeta[t.id],reason:e.target.value}})} style={{...inputStyle,padding:7}}/><div style={{display:'flex',gap:5}}><button style={smallBtn} onClick={()=>closeEntry(t.id)}>Close trade</button><button style={smallBtn} title="Delete" onClick={()=>deleteEntry(t.id)}>×</button></div></div> : <div><div className="muted" style={{maxWidth:170,whiteSpace:'normal'}}>{t.exitReason || 'No exit reason recorded'}</div><button style={{...smallBtn,marginTop:5}} onClick={()=>deleteEntry(t.id)}>Delete</button></div>}</td>
        </tr>)}</tbody></table></div>
    </div>
  </>;
}


function SmartScanner({ selectedMarket, onSelectMarket, onSendToPlanner, timeframe = '5min', onTimeframeChange }) {
  const symbols = supportedSymbols;
  const [results, setResults] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('quality');
  const [lastScan, setLastScan] = useState(null);
  const [scanProgress, setScanProgress] = useState('');
  const [minAdx, setMinAdx] = useState('15');

  const runScan = async () => {
    setScanning(true); setScanError(''); setResults([]); setScanProgress('Preparing market scan…');
    const found = [];
    try {
      // Sequential requests help avoid exhausting the market-data provider quota.
      for (let index = 0; index < symbols.length; index++) {
        const symbol = symbols[index];
        setScanProgress(`Scanning ${symbol} (${index + 1}/${symbols.length})…`);
        try {
          const scanController = new AbortController();
          const scanTimeout = setTimeout(() => scanController.abort(), 15000);
          let response;
          try {
            response = await fetch(`/api/candles?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(timeframe)}&outputsize=180`, { signal: scanController.signal });
          } finally { clearTimeout(scanTimeout); }
          const data = await response.json();
          if (!response.ok || !data.ok || !Array.isArray(data.candles)) throw new Error(data.details || data.error || 'Candle data unavailable');
          const candles = data.candles;
          const closes = candles.map(c => Number(c.close));
          if (candles.length < 60 || closes.some(v => !Number.isFinite(v) || v <= 0)) throw new Error('Insufficient clean candle history');
          const ema20 = calcEMA(closes, 20), ema50 = calcEMA(closes, 50);
          const rsiSeries = calcRSI(closes, 14), macd = calcMACD(closes), adxSeries = calcADX(candles, 14), atrSeries = calcATR(candles, 14);
          const i = closes.length - 1, price = closes[i], e20 = ema20[i], e50 = ema50[i];
          const rsi = rsiSeries[i], macdHist = macd.histogram[i], adx = adxSeries[i], atr = atrSeries[i];
          if ([e20, e50, rsi, macdHist].some(v => v == null || !Number.isFinite(v))) throw new Error('Indicators need more candle history');
          let score = 0; const reasons = [];
          if (e20 > e50) { score += 2; reasons.push('EMA 20 above EMA 50'); }
          else if (e20 < e50) { score -= 2; reasons.push('EMA 20 below EMA 50'); }
          if (price > e20) { score += 1; reasons.push('Price above EMA 20'); }
          else if (price < e20) { score -= 1; reasons.push('Price below EMA 20'); }
          if (rsi >= 52 && rsi < 70) { score += 1; reasons.push('RSI bullish momentum'); }
          else if (rsi <= 48 && rsi > 30) { score -= 1; reasons.push('RSI bearish momentum'); }
          else if (rsi >= 70) reasons.push('RSI overbought zone');
          else if (rsi <= 30) reasons.push('RSI oversold zone');
          if (macdHist > 0) { score += 2; reasons.push('MACD histogram positive'); }
          else if (macdHist < 0) { score -= 2; reasons.push('MACD histogram negative'); }

          const adxThreshold = Number(minAdx);
          const trendConfirmed = Number.isFinite(adx) && adx >= adxThreshold;
          if (trendConfirmed) reasons.push(`Trend strength confirmed (ADX ${adx.toFixed(1)} ≥ ${adxThreshold})`);
          else reasons.push(Number.isFinite(adx) ? `Weak / developing trend (ADX ${adx.toFixed(1)} < ${adxThreshold}); directional signal filtered` : 'ADX unavailable; directional signal filtered');

          // Directional labels are withheld unless the selected ADX threshold is met.
          const signal = !trendConfirmed ? 'NEUTRAL'
            : score >= 4 ? 'STRONG BUY'
            : score >= 2 ? 'BUY'
            : score <= -4 ? 'STRONG SELL'
            : score <= -2 ? 'SELL'
            : 'NEUTRAL';
          const signalQuality = !trendConfirmed || Math.abs(score) < 2 ? 'LOW'
            : Math.abs(score) >= 4 && adx >= 25 ? 'HIGH' : 'MODERATE';
          found.push({
            symbol, price, rsi, adx: Number.isFinite(adx) ? adx : null,
            macdHist, ema20: e20, ema50: e50, atr: Number.isFinite(atr) ? atr : null, score, signal,
            signalQuality, trendConfirmed, reasons, candles: candles.length,
            scannedAt: new Date().toISOString()
          });
        } catch (err) {
          found.push({ symbol, signal: 'NO DATA', signalQuality: '—', score: 0, error: err.message, reasons: [] });
        }
      }
      setResults(found); setLastScan(new Date());
      if (found.every(r => r.signal === 'NO DATA')) setScanError('No instruments returned usable candle data. Check the market-data connection and try again.');
    } catch (err) { setScanError(err.message || 'Scanner failed.'); }
    finally { setScanning(false); setScanProgress(''); }
  };

  const visible = results.filter(r => filter === 'ALL'
    || (filter === 'ACTIONABLE' ? ['BUY', 'STRONG BUY', 'SELL', 'STRONG SELL'].includes(r.signal) : filter === r.signal)
    || (filter === 'HIGH QUALITY' ? r.signalQuality === 'HIGH' : false));
  const qualityRank = { HIGH: 3, MODERATE: 2, LOW: 1, '—': 0 };
  const sorted = [...visible].sort((a, b) => sortBy === 'symbol'
    ? a.symbol.localeCompare(b.symbol)
    : sortBy === 'price' ? (b.price || 0) - (a.price || 0)
    : sortBy === 'quality' ? (qualityRank[b.signalQuality] || 0) - (qualityRank[a.signalQuality] || 0) || Math.abs(b.score) - Math.abs(a.score)
    : Math.abs(b.score) - Math.abs(a.score));
  const cardStyle = { background: '#0e192b', border: '1px solid #293a52', borderRadius: 8, padding: 12 };
  const inputStyle = { background: '#0b1728', border: '1px solid #2b3b52', color: '#fff', borderRadius: 6, padding: '9px 10px', fontSize: 12 };
  const signalColor = signal => signal.includes('BUY') ? '#20d6a1' : signal.includes('SELL') ? '#fb7185' : signal === 'NO DATA' ? '#fbbf24' : '#aab6c9';
  const qualityColor = quality => quality === 'HIGH' ? '#20d6a1' : quality === 'MODERATE' ? '#fbbf24' : '#aab6c9';
  const fmt = (v, symbol) => v == null || !Number.isFinite(v) ? '—' : Number(v).toFixed(symbol === 'USDJPY' ? 3 : symbol === 'BTCUSD' ? 1 : symbol === 'XAUUSD' ? 2 : 5);
  const timeframeLabel = label => ({ '1m': '1 minute', '5m': '5 minutes', '15m': '15 minutes', '30m': '30 minutes', '1h': '1 hour', '4h': '4 hours', '1D': '1 day' }[label] || label);

  return <>
    <div className="welcome"><div><h1>Smart Market Scanner</h1><div className="muted">Scan supported instruments for multi-indicator momentum and trend confluence.</div></div><div className="demo-badge">● TECHNICAL SCAN · ANALYSIS ONLY</div></div>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-heading" style={{ flexWrap: 'wrap' }}><h3>Scanner controls</h3><span className="muted">{lastScan ? `Last scan: ${lastScan.toLocaleTimeString()}` : 'No scan run yet'}</span></div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ fontSize: 11, color: '#9ba9bd' }}>Timeframe <select style={inputStyle} value={timeframe} onChange={e => onTimeframeChange(e.target.value)} disabled={scanning}>{TIMEFRAME_OPTIONS.map(([v, l]) => <option key={v} value={v}>{timeframeLabel(l)}</option>)}</select></label>
        <label style={{ fontSize: 11, color: '#9ba9bd' }}>Minimum ADX <select style={inputStyle} value={minAdx} onChange={e => setMinAdx(e.target.value)} disabled={scanning}><option value="10">10</option><option value="15">15</option><option value="20">20</option><option value="25">25</option></select></label>
        <button className="execute-btn" onClick={runScan} disabled={scanning}>{scanning ? 'Scanning…' : 'Run market scan'}</button>
      </div>
      {scanning && <div style={{ marginTop: 12, color: '#20d6a1', fontSize: 12 }}>{scanProgress}</div>}
      {scanError && <div style={{ marginTop: 12, color: '#fbbf24', fontSize: 12 }}>{scanError}</div>}
      <p className="muted" style={{ lineHeight: 1.6, margin: '13px 0 0' }}>Scans all {symbols.length} supported instruments using historical candles from the connected market-data service. Data is refreshed when you run a scan; it is not a tick-by-tick feed.</p>
    </div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">Markets scanned</div><div className="stat-value">{results.length ? results.length : '—'}</div><div className="muted">Of {symbols.length} supported symbols</div></div>
      <div className="card"><div className="stat-label">Bullish setups</div><div className="stat-value positive">{results.filter(r => r.signal.includes('BUY')).length}</div><div className="muted">ADX-confirmed rule-based confluence</div></div>
      <div className="card"><div className="stat-label">Bearish setups</div><div className="stat-value negative">{results.filter(r => r.signal.includes('SELL')).length}</div><div className="muted">ADX-confirmed rule-based confluence</div></div>
      <div className="card"><div className="stat-label">Neutral / unavailable</div><div className="stat-value">{results.filter(r => ['NEUTRAL', 'NO DATA'].includes(r.signal)).length}</div><div className="muted">No confirmed directional consensus</div></div>
    </div>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-heading" style={{ flexWrap: 'wrap' }}><h3>Scan results</h3><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><select style={inputStyle} value={filter} onChange={e => setFilter(e.target.value)}><option value="ALL">All results</option><option value="ACTIONABLE">Actionable only</option><option value="HIGH QUALITY">High quality only</option><option value="STRONG BUY">Strong buy</option><option value="BUY">Buy</option><option value="NEUTRAL">Neutral</option><option value="SELL">Sell</option><option value="STRONG SELL">Strong sell</option><option value="NO DATA">No data</option></select><select style={inputStyle} value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="quality">Sort by signal quality</option><option value="score">Sort by signal strength</option><option value="symbol">Sort by symbol</option><option value="price">Sort by price</option></select></div></div>
      {!results.length ? <div className="empty">Run a market scan to populate the results table.</div> : <div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Last candle close</th><th>Signal</th><th>Quality</th><th>Score</th><th>RSI 14</th><th>ADX 14</th><th>MACD histogram</th><th>Action</th></tr></thead><tbody>{sorted.map(r => <tr key={r.symbol}><td><strong>{r.symbol}</strong><div className="muted">{r.candles ? `${r.candles} candles` : r.error}</div></td><td>{fmt(r.price, r.symbol)}</td><td style={{ color: signalColor(r.signal), fontWeight: 700 }}>{r.signal}</td><td style={{ color: qualityColor(r.signalQuality), fontWeight: 700 }}>{r.signalQuality || '—'}</td><td>{r.signal === 'NO DATA' ? '—' : `${r.score > 0 ? '+' : ''}${r.score}`}</td><td>{r.rsi == null ? '—' : r.rsi.toFixed(1)}</td><td>{r.adx == null ? '—' : r.adx.toFixed(1)}</td><td>{r.macdHist == null ? '—' : r.macdHist.toPrecision(4)}</td><td style={{display:'flex',gap:6,flexWrap:'wrap'}}><button className="period-btn" disabled={r.signal === 'NO DATA'} onClick={() => onSelectMarket(r.symbol)}>Open market</button><button className="period-btn" disabled={!['BUY','STRONG BUY','SELL','STRONG SELL'].includes(r.signal) || !r.atr || !onSendToPlanner} onClick={() => onSendToPlanner(r)}>Plan trade</button></td></tr>)}</tbody></table></div>}
    </div>
    {results.length > 0 && <div className="card"><div className="card-heading"><h3>Signal reasoning</h3><span className="muted">Rule-based indicator checks · quality is a heuristic, not a probability</span></div><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>{results.filter(r => r.signal !== 'NO DATA').map(r => <div key={r.symbol} style={cardStyle}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}><strong>{r.symbol}</strong><span style={{ textAlign: 'right' }}><strong style={{ color: signalColor(r.signal), display: 'block' }}>{r.signal}</strong><small style={{ color: qualityColor(r.signalQuality) }}>{r.signalQuality} QUALITY</small></span></div><div className="muted" style={{ lineHeight: 1.8 }}>{r.reasons.map((reason, i) => <div key={i}>• {reason}</div>)}</div></div>)}</div></div>}
    <div className="card" style={{ marginTop: 16, borderColor: '#5b4520' }}><p className="muted" style={{ fontSize: 11, lineHeight: 1.7, margin: 0 }}><strong style={{ color: '#fbbf24' }}>Important:</strong> Scanner scores are transparent technical rules, not machine-learning predictions or guaranteed trade signals. Quality labels are heuristic rankings, not win probabilities. A BUY/SELL label is not a recommendation to enter automatically. Confirm spread, session, news, higher-timeframe context and your risk limits before considering any trade. US30 is listed elsewhere in the app but is not included because its market-data feed is not connected.</p></div>
  </>;
}
function TradingTerminalPage({ symbol, price, candles }) {
  const [side, setSide] = useState('BUY');
  const [type, setType] = useState('Market');
  const [volume, setVolume] = useState('0.10');
  const [entry, setEntry] = useState('');
  const [sl, setSl] = useState('');
  const [tp, setTp] = useState('');
  const [message, setMessage] = useState('');
  const [orders, setOrders] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tradelab_demo_orders') || '[]'); }
    catch { return []; }
  });
  const quote = Number(price);
  const atrValues = calcATR(candles || [], 14);
  const atr = atrValues.length ? Number(atrValues[atrValues.length - 1]) : NaN;
  const decimals = symbol === 'USDJPY' ? 3 : symbol === 'BTCUSD' ? 1 : symbol === 'XAUUSD' ? 2 : 5;
  const activeEntry = type === 'Market' ? quote : Number(entry);
  const risk = Math.abs(activeEntry - Number(sl));
  const reward = Math.abs(Number(tp) - activeEntry);
  const rr = risk > 0 ? reward / risk : NaN;
  const fmt = value => Number.isFinite(value) ? value.toFixed(decimals) : '';

  function suggestLevels() {
    if (!Number.isFinite(quote) || quote <= 0) { setMessage('Wait for a valid live market price before suggesting levels.'); return; }
    if (!Number.isFinite(atr) || atr <= 0) { setMessage('Not enough candle history to calculate ATR.'); return; }
    const stopDistance = atr * 1.5;
    const targetDistance = atr * 3;
    setEntry(fmt(quote));
    setSl(fmt(side === 'BUY' ? quote - stopDistance : quote + stopDistance));
    setTp(fmt(side === 'BUY' ? quote + targetDistance : quote - targetDistance));
    setMessage('Illustrative ATR levels filled. Review them before creating a demo order.');
  }

  function finishOrder(orderId) {
    const current = orders.find(item => item.id === orderId);
    if (!current) return setMessage('Paper order was not found.');
    const result = closePaperOrder(current, quote);
    if (!result.ok) return setMessage(result.reason);
    let account;
    try {
      account = { balance: 10000, equity: 10000, dailyLoss: 0, peakEquity: 10000, openRisk: 0, ...JSON.parse(localStorage.getItem('tradelab_portfolio_risk_v1') || '{}') };
    } catch { return setMessage('Account risk data could not be read. Order close was not recorded.'); }
    const nextAccount = applyPaperRealizedPnl(account, result.order.realizedPnl);
    if (!nextAccount) return setMessage('Account values are invalid; order close was not recorded.');
    const nextOrders = orders.map(item => item.id === orderId ? result.order : item);
    const previousAccount = localStorage.getItem('tradelab_portfolio_risk_v1');
    const previousOrders = localStorage.getItem('tradelab_demo_orders');
    try {
      localStorage.setItem('tradelab_portfolio_risk_v1', JSON.stringify(nextAccount));
      localStorage.setItem('tradelab_demo_orders', JSON.stringify(nextOrders));
    } catch {
      try {
        if (previousAccount == null) localStorage.removeItem('tradelab_portfolio_risk_v1'); else localStorage.setItem('tradelab_portfolio_risk_v1', previousAccount);
        if (previousOrders == null) localStorage.removeItem('tradelab_demo_orders'); else localStorage.setItem('tradelab_demo_orders', previousOrders);
      } catch {}
      return setMessage('Browser storage failed. Order close was not recorded.');
    }
    setOrders(nextOrders);
    setMessage(`Paper order closed at ${fmt(quote)}. Illustrative realised P/L: $${result.order.realizedPnl.toFixed(2)}. No broker order was sent.`);
  }

  function cancelOrder(orderId) {
    const current = orders.find(item => item.id === orderId);
    const result = cancelPaperOrder(current);
    if (!result.ok) return setMessage(result.reason);
    const nextOrders = orders.map(item => item.id === orderId ? result.order : item);
    try { localStorage.setItem('tradelab_demo_orders', JSON.stringify(nextOrders)); }
    catch { return setMessage('Browser storage failed. Cancellation was not recorded.'); }
    setOrders(nextOrders);
    setMessage('Pending paper order cancelled. No P/L was recorded.');
  }

  function submitOrder() {
    const qty = Number(volume);
    const open = type === 'Market' ? quote : Number(entry);
    const stop = Number(sl), target = Number(tp);
    if (!Number.isFinite(quote) || quote <= 0) return setMessage('A valid market quote is required.');
    if (!Number.isFinite(qty) || qty <= 0) return setMessage('Enter a valid volume greater than zero.');
    if (!Number.isFinite(open) || open <= 0) return setMessage('Enter a valid entry price.');
    if (!Number.isFinite(stop) || !Number.isFinite(target) || stop <= 0 || target <= 0) return setMessage('Enter valid stop-loss and take-profit prices.');
    if (side === 'BUY' && !(stop < open && target > open)) return setMessage('For a BUY, stop loss must be below entry and take profit above entry.');
    if (side === 'SELL' && !(stop > open && target < open)) return setMessage('For a SELL, stop loss must be above entry and take profit below entry.');
    let account, positions, riskLimits;
    try {
      account = { balance: 10000, equity: 10000, dailyLoss: 0, peakEquity: 10000, openRisk: 0, ...JSON.parse(localStorage.getItem('tradelab_portfolio_risk_v1') || '{}') };
      positions = JSON.parse(localStorage.getItem('tradelab_risk_positions_v1') || '[]');
      riskLimits = { dailyLimitPct: 3, drawdownLimitPct: 10, maxPortfolioRiskPct: 3, ...JSON.parse(localStorage.getItem('tradelab_execution_risk_config_v1') || '{}') };
      if (!Array.isArray(positions)) positions = [];
    } catch { return setMessage('Risk settings could not be read safely. Paper order blocked.'); }
    const proposedOrder = { entry: open, sl: stop, tp: target, volume: qty };
    const riskCheck = evaluatePaperOrderRisk({ order: proposedOrder, account, positions, existingOrders: orders, limits: riskLimits });
    if (!riskCheck.allowed) return setMessage(`PAPER ORDER BLOCKED: ${riskCheck.reasons.join(' ')}`);
    const order = { id: Date.now(), symbol, side, type, volume: qty.toFixed(2), entry: fmt(open), sl: fmt(stop), tp: fmt(target), riskCash: riskCheck.proposedRisk, rr: (Math.abs(target-open)/Math.abs(open-stop)).toFixed(2), time: new Date().toLocaleString(), status: 'PAPER OPEN' };
    const next = [order, ...orders].slice(0, 100);
    setOrders(next);
    try { localStorage.setItem('tradelab_demo_orders', JSON.stringify(next)); } catch {}
    setMessage(`${side} paper order saved locally. Estimated risk: $${riskCheck.proposedRisk.toFixed(2)}; projected open risk: ${riskCheck.projectedRiskPct.toFixed(2)}% of balance. No broker order was sent.`);
  }

  return <>
    <div className="welcome"><div><h1>Trading Terminal</h1><div className="muted">Build and record simulated orders with explicit entry, stop-loss and take-profit levels.</div></div><div className="demo-badge">● PAPER TRADING ONLY</div></div>
    <div className="card">
      <div className="card-heading"><h3>Order ticket · {symbol}</h3><span className="tag">Live quote: {Number.isFinite(quote) ? fmt(quote) : 'Unavailable'}</span></div>
      <div className="order-grid">
        <div className="field"><label>Instrument</label><input value={symbol} readOnly /></div>
        <div className="field"><label>Order type</label><select value={type} onChange={e=>{setType(e.target.value);setMessage('');}}><option>Market</option><option>Limit</option><option>Stop</option></select></div>
        <div className="field"><label>Volume (lots)</label><input type="number" min="0.01" step="0.01" value={volume} onChange={e=>setVolume(e.target.value)}/></div>
        <div className="field"><label>Entry price {type==='Market'?'(current quote)':''}</label><input type="number" step="any" value={type==='Market' ? fmt(quote) : entry} disabled={type==='Market'} onChange={e=>setEntry(e.target.value)} placeholder="Enter planned entry"/></div>
        <div className="field"><label>Stop-loss price</label><input type="number" step="any" value={sl} onChange={e=>setSl(e.target.value)} placeholder="Price level"/></div>
        <div className="field"><label>Take-profit price</label><input type="number" step="any" value={tp} onChange={e=>setTp(e.target.value)} placeholder="Price level"/></div>
      </div>
      <div className="trade-buttons"><button className="buy-btn" onClick={()=>{setSide('BUY');setMessage('BUY selected.');}}><ArrowUpRight size={15}/> BUY</button><button className="sell-btn" onClick={()=>{setSide('SELL');setMessage('SELL selected.');}}><ArrowDownRight size={15}/> SELL</button></div>
      <div className="signal"><span>Selected side</span><strong>{side}</strong></div>
      <div className="signal"><span>Reward / risk</span><strong>{Number.isFinite(rr) ? `1 : ${rr.toFixed(2)}` : 'Enter valid SL and TP'}</strong></div>
      <div className="muted" style={{margin:'12px 0'}}>ATR(14): {Number.isFinite(atr) ? fmt(atr) : 'Insufficient candle history'}. Suggested levels use 1.5× ATR stop and 3× ATR target; they are not guaranteed signals.</div>
      <div className="trade-buttons"><button className="period-btn" onClick={suggestLevels}>Suggest ATR levels</button><button className="execute-btn" onClick={submitOrder}>Save paper order</button></div>
      {message && <p className="muted" role="status" style={{marginTop:12}}>{message}</p>}
      <p className="muted" style={{lineHeight:1.6}}>This terminal stores simulated orders in this browser only. It does not connect to Deriv, MT5 or any broker. The local risk gate uses a simplified price-distance × volume × 100,000 estimate; actual contract size, pip value, conversion, margin, fees and slippage vary by instrument and broker.</p>
    </div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Paper order history</h3><span className="muted">{orders.length} saved</span></div><div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Side</th><th>Volume</th><th>Entry</th><th>Stop loss</th><th>Take profit</th><th>R:R</th><th>Status</th><th>Exit / P&amp;L</th><th>Action</th></tr></thead><tbody>{orders.length===0?<tr><td colSpan="10" className="empty">No paper orders yet.</td></tr>:orders.map(o=><tr key={o.id}><td>{o.symbol}</td><td className={o.side==='BUY'?'positive':'negative'}>{o.side}</td><td>{o.volume}</td><td>{o.entry}</td><td>{o.sl}</td><td>{o.tp}</td><td>1:{o.rr}</td><td>{o.status || 'PAPER OPEN'}</td><td>{o.status==='CLOSED'?`${o.exit} / $${Number(o.realizedPnl||0).toFixed(2)}`:'—'}</td><td>{(o.status==='PAPER OPEN' || !o.status) && o.type==='Market'?<button className="period-btn" disabled={o.symbol!==symbol || !Number.isFinite(quote) || quote<=0} title={o.symbol!==symbol?'Select this order instrument before closing it':'Close at the current displayed quote'} onClick={()=>finishOrder(o.id)}>{o.symbol===symbol?'Close at market':'Select instrument'}</button>:(o.status==='PAPER OPEN' || !o.status)?<button className="period-btn" onClick={()=>cancelOrder(o.id)}>Cancel pending</button>:'—'}</td></tr>)}</tbody></table></div><p className="muted" style={{fontSize:11,lineHeight:1.6,marginTop:10}}>Closing a market paper order updates the local demo balance, equity and daily realised loss. P/L uses the same simplified price-difference × volume × 100,000 estimate and is not a broker statement.</p></div>
  </>;
}

function AutomationCentrePage({ candles = [], symbol = 'EURUSD', timeframe = '5min' }) {
  const [strategy,setStrategy] = useState('Confluence');
  const [risk,setRisk] = useState('0.5');
  const [maxTrades,setMaxTrades] = useState('3');
  const [dailyLimit,setDailyLimit] = useState('2');
  const [status,setStatus] = useState('STOPPED');
  const [trades,setTrades] = useState(() => { try { return JSON.parse(localStorage.getItem('tradelab_auto_trades_v1') || '[]'); } catch { return []; } });
  const [log,setLog] = useState(() => { try { return JSON.parse(localStorage.getItem('tradelab_auto_log_v1') || '[]'); } catch { return []; } });
  const [lastProcessed,setLastProcessed] = useState(() => localStorage.getItem('tradelab_auto_last_candle_v1') || '');
  const [lastSignal,setLastSignal] = useState(null);
  const [alertsEnabled,setAlertsEnabled] = useState(() => localStorage.getItem('tradelab_auto_alerts_v1') !== 'false');
  const [summaryPeriod,setSummaryPeriod] = useState('today');

  useEffect(() => { try { localStorage.setItem('tradelab_auto_trades_v1', JSON.stringify(trades)); } catch {} }, [trades]);
  useEffect(() => { try { localStorage.setItem('tradelab_auto_log_v1', JSON.stringify(log.slice(0,100))); } catch {} }, [log]);
  useEffect(() => { try { localStorage.setItem('tradelab_auto_last_candle_v1', lastProcessed); } catch {} }, [lastProcessed]);
  useEffect(() => { try { localStorage.setItem('tradelab_auto_alerts_v1', String(alertsEnabled)); } catch {} }, [alertsEnabled]);

  function notify(title, body) {
    if (!alertsEnabled || typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
    try { new Notification(title, { body }); } catch {}
  }
  async function enableAlerts() {
    if (!('Notification' in window)) { setLog(old=>[{id:Date.now(),time:new Date().toLocaleTimeString(),text:'Browser notifications are not supported in this browser.'},...old].slice(0,100)); return; }
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setAlertsEnabled(permission === 'granted');
    setLog(old=>[{id:Date.now(),time:new Date().toLocaleTimeString(),text:permission === 'granted' ? 'Browser signal and execution alerts enabled.' : 'Browser notifications were not permitted; in-app activity logging remains available.'},...old].slice(0,100));
  }
  const fmt = (value, market=symbol) => value==null || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(market==='USDJPY'?3:market==='BTCUSD'?1:market==='XAUUSD'?2:5);

  const analysis = useMemo(() => {
    if (!Array.isArray(candles) || candles.length < 205) return {signal:'WAIT',reason:'At least 205 candles are required for EMA 200 and indicator confirmation.'};
    const closes = candles.map(c=>Number(c.close));
    const ema20 = calcEMA(closes,20), ema50 = calcEMA(closes,50), ema200 = calcEMA(closes,200);
    const rsi = calcRSI(closes,14), macd = calcMACD(closes), adx = calcADX(candles,14), atr = calcATR(candles,14);
    const i = candles.length-1, prev=i-1;
    const values=[ema20[i],ema50[i],ema200[i],rsi[i],macd.histogram[i],macd.histogram[prev],adx[i],atr[i]];
    if(values.some(v=>v==null || !Number.isFinite(v)) || atr[i]<=0) return {signal:'WAIT',reason:'Indicator history is not yet sufficient.'};
    const bull = ema20[i]>ema50[i] && closes[i]>ema200[i] && rsi[i]>=52 && rsi[i]<70 && macd.histogram[i]>0 && macd.histogram[i]>=macd.histogram[prev] && adx[i]>=20;
    const bear = ema20[i]<ema50[i] && closes[i]<ema200[i] && rsi[i]<=48 && rsi[i]>30 && macd.histogram[i]<0 && macd.histogram[i]<=macd.histogram[prev] && adx[i]>=20;
    const signal = bull?'BUY':bear?'SELL':'WAIT';
    const reason = signal==='BUY'?'EMA alignment, RSI momentum, positive MACD and ADX confirmation.':signal==='SELL'?'Bearish EMA alignment, RSI momentum, negative MACD and ADX confirmation.':'The complete entry checklist is not aligned.';
    return {signal,reason,price:closes[i],atr:atr[i],rsi:rsi[i],adx:adx[i],candleTime:String(candles[i].time ?? i)};
  },[candles]);

  useEffect(()=>{
    const processingKey = `${symbol}|${timeframe}|${analysis.candleTime || ''}`;
    if(status!=='RUNNING' || !analysis.candleTime || processingKey===lastProcessed) return;
    setLastProcessed(processingKey);
    setLastSignal(analysis);
    const now=new Date();
    if (analysis.signal === 'BUY' || analysis.signal === 'SELL') notify(`${symbol} ${analysis.signal} setup`, `${timeframe}: ${analysis.reason} Reference price ${analysis.price}.`);
    const day=now.toLocaleDateString();
    setTrades(old=>{
      const todays=old.filter(t=>t.day===day);
      const open=old.find(t=>t.status==='OPEN' && t.symbol===symbol);
      if(open){
        const candle=candles[candles.length-1];
        const hitStop=open.direction==='BUY'?Number(candle.low)<=open.stop:Number(candle.high)>=open.stop;
        const hitTarget=open.direction==='BUY'?Number(candle.high)>=open.target:Number(candle.low)<=open.target;
        if(hitStop || hitTarget){
          const exit=hitStop?open.stop:open.target;
          const pnl=(open.direction==='BUY'?exit-open.entry:open.entry-exit);
          const riskDistance=Math.abs(open.entry-open.stop) || 0;
          const pnlR=riskDistance ? pnl/riskDistance : 0;
          const lossPct=Math.max(0,-pnlR*(Number(open.volumeRiskPct)||0));
          const closed={...open,status:hitStop?'STOPPED OUT':'TARGET HIT',exit,pnl,pnlR,lossPct,closedAt:now.toLocaleTimeString()};
          setLog(logs=>[{id:Date.now(),time:now.toLocaleTimeString(),text:`${open.symbol} ${open.direction} ${closed.status} at ${exit}. Simulated P/L: ${pnl.toPrecision(5)} (${pnlR.toFixed(2)}R).`},...logs].slice(0,100));
          notify(`${open.symbol} ${closed.status}`, `Simulated result: ${pnlR.toFixed(2)}R. No broker order was sent.`);
          return old.map(t=>t.id===open.id?closed:t);
        }
        return old;
      }
      const max= Math.max(1,Math.min(20,Number(maxTrades)||1));
      const dailyLossUsed=todays.filter(t=>t.status!=='OPEN').reduce((sum,t)=>sum+(Number(t.lossPct)||0),0);
      const lossCap=Math.max(0.1,Math.min(10,Number(dailyLimit)||2));
      if(todays.length>=max){
        setLog(logs=>[{id:Date.now(),time:now.toLocaleTimeString(),text:`Entry blocked: maximum ${max} trades for today reached.`},...logs].slice(0,100));
        return old;
      }
      if(dailyLossUsed>=lossCap){
        setLog(logs=>[{id:Date.now(),time:now.toLocaleTimeString(),text:`Entry blocked: daily simulated loss limit reached (${dailyLossUsed.toFixed(2)}% of risk budget vs ${lossCap.toFixed(2)}% limit).`},...logs].slice(0,100));
        return old;
      }
      if(analysis.signal==='WAIT' || !analysis.price || !analysis.atr) return old;
      const direction=analysis.signal, distance=analysis.atr*1.5;
      const entry=analysis.price, stop=direction==='BUY'?entry-distance:entry+distance, target=direction==='BUY'?entry+distance*2:entry-distance*2;
      const trade={id:`${symbol}-${timeframe}-${analysis.candleTime}`,day,createdAt:now.toISOString(),symbol,direction,entry,stop,target,volumeRiskPct:Math.max(0.1,Math.min(3,Number(risk)||0.5)),status:'OPEN',time:now.toLocaleTimeString(),timeframe,candleTime:analysis.candleTime,pnl:0};
      if (old.some(t=>t.id===trade.id)) return old;
      setLog(logs=>[{id:trade.id,time:trade.time,text:`Paper ${direction} opened on ${symbol}. Entry ${entry}; SL ${stop}; TP ${target}.`},...logs].slice(0,100));
      notify(`${symbol} paper ${direction} opened`, `Entry ${entry}; stop ${stop}; target ${target}. Simulated only.`);
      return [trade,...old].slice(0,100);
    });
  },[status,analysis,candles,symbol,timeframe,risk,maxTrades,dailyLimit,lastProcessed,alertsEnabled]);

  function changeStatus(next){setStatus(next);setLog(old=>[{id:Date.now(),time:new Date().toLocaleTimeString(),text:`Paper automation ${next.toLowerCase()}.`},...old].slice(0,100));}
  const openTrades=trades.filter(t=>t.status==='OPEN');
  const closedTrades=trades.filter(t=>t.status!=='OPEN');
  const realised=closedTrades.reduce((sum,t)=>sum+(Number(t.pnl)||0),0);
  const todayKey=new Date().toLocaleDateString();
  const todayTrades=trades.filter(t=>t.day===todayKey);
  const todayLossPct=todayTrades.filter(t=>t.status!=='OPEN').reduce((sum,t)=>sum+(Number(t.lossPct)||0),0);
  const dailyLossCap=Math.max(0.1,Math.min(10,Number(dailyLimit)||2));
  const weekStart=new Date();
  weekStart.setHours(0,0,0,0);
  weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
  const summaryTrades=closedTrades.filter(t=>summaryPeriod==='today'?t.day===todayKey:summaryPeriod==='week'?new Date(t.createdAt || t.day).getTime()>=weekStart.getTime():true);
  const summaryWins=summaryTrades.filter(t=>(Number(t.pnlR)||0)>0).length;
  const summaryLosses=summaryTrades.filter(t=>(Number(t.pnlR)||0)<0).length;
  const summaryNetR=summaryTrades.reduce((sum,t)=>sum+(Number(t.pnlR)||0),0);
  return <>
    <div className="welcome"><div><h1>Intelligent Automation Centre</h1><div className="muted">Rule-based candle evaluation and simulated trade management · {symbol} · {timeframe}</div></div><div className="demo-badge">● PAPER MODE ONLY</div></div>
    <div className="card"><div className="card-heading"><h3>Automation configuration</h3><span className="tag">{status}</span></div><div className="order-grid">
      <div className="field"><label>Strategy</label><select value={strategy} onChange={e=>setStrategy(e.target.value)}><option>Confluence</option></select></div>
      <div className="field"><label>Risk setting (%)</label><input type="number" min="0.1" max="3" step="0.1" value={risk} onChange={e=>setRisk(e.target.value)}/></div>
      <div className="field"><label>Maximum trades / day</label><input type="number" min="1" max="20" value={maxTrades} onChange={e=>setMaxTrades(e.target.value)}/></div>
      <div className="field"><label>Daily loss limit (%)</label><input type="number" min="0.1" max="10" step="0.1" value={dailyLimit} onChange={e=>setDailyLimit(e.target.value)}/></div>
    </div><div className="trade-buttons"><button className="execute-btn" onClick={()=>changeStatus('RUNNING')} disabled={status==='RUNNING'}>Start paper mode</button><button className="period-btn" onClick={()=>changeStatus('PAUSED')} disabled={status!=='RUNNING'}>Pause</button><button className="period-btn" onClick={()=>changeStatus('STOPPED')}>Emergency stop</button><button className="period-btn" onClick={enableAlerts}>{alertsEnabled?'Enable / check alerts':'Enable browser alerts'}</button></div>
    <div className="signal"><span>Browser alerts</span><strong>{alertsEnabled && 'Notification' in window && Notification.permission==='granted'?'ENABLED':alertsEnabled?'PERMISSION NEEDED':'OFF'}</strong></div>
    <div className="signal"><span>Daily loss guard · used / limit</span><strong className={todayLossPct>=dailyLossCap?'negative':'positive'}>{todayLossPct.toFixed(2)}% / {dailyLossCap.toFixed(2)}%</strong></div>
    <div className="signal"><span>Latest signal</span><strong className={analysis.signal==='BUY'?'positive':analysis.signal==='SELL'?'negative':''}>{analysis.signal}</strong></div>
    <div className="signal"><span>Signal explanation</span><span>{analysis.reason}</span></div>
    {analysis.price!=null&&<div className="signal"><span>Reference price · RSI · ADX</span><span>{fmt(analysis.price,symbol)} · {analysis.rsi?.toFixed(1)} · {analysis.adx?.toFixed(1)}</span></div>}
    <p className="muted" style={{lineHeight:1.6}}>The engine checks the latest candle whenever the app receives updated market candles. It does not run in the background when this page is closed. Entries use a 1.5× ATR stop and a 3× ATR target. The daily loss percentage is a user-defined advisory threshold only: exact cash loss enforcement and broker-accurate position sizing require instrument contract specifications and account-currency conversion.</p></div>
    <div className="dashboard-grid" style={{marginTop:18}}><div className="card"><div className="card-heading"><h3>Open paper positions</h3><span className="tag">{openTrades.length}</span></div>{openTrades.length===0?<div className="empty">No open simulated positions.</div>:openTrades.map(t=><div className="signal" key={t.id}><span>{t.symbol} {t.direction}<small className="muted" style={{display:'block'}}>Entry {fmt(t.entry,t.symbol)} · SL {fmt(t.stop,t.symbol)} · TP {fmt(t.target,t.symbol)}</small></span><span className="tag">OPEN</span></div>)}</div>
    <div className="card"><div className="card-heading"><h3>Paper performance</h3></div><div className="signal"><span>Closed positions</span><strong>{closedTrades.length}</strong></div><div className="signal"><span>Realised price movement</span><strong className={realised>=0?'positive':'negative'}>{realised.toPrecision(5)}</strong></div><div className="signal"><span>Current candle history</span><strong>{candles.length}</strong></div></div></div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Performance summary</h3><select value={summaryPeriod} onChange={e=>setSummaryPeriod(e.target.value)}><option value="today">Today</option><option value="week">This week</option><option value="all">All saved history</option></select></div><div className="order-grid"><div className="signal"><span>Closed trades</span><strong>{summaryTrades.length}</strong></div><div className="signal"><span>Wins / losses</span><strong>{summaryWins} / {summaryLosses}</strong></div><div className="signal"><span>Net result</span><strong className={summaryNetR>=0?'positive':'negative'}>{summaryNetR.toFixed(2)}R</strong></div><div className="signal"><span>Win rate</span><strong>{summaryTrades.length?`${(summaryWins/summaryTrades.length*100).toFixed(1)}%`:'—'}</strong></div></div><p className="muted" style={{fontSize:11,lineHeight:1.6}}>Summary is calculated from locally stored paper trades. R-multiples use the simulated entry-to-stop distance and exclude fees, spread and slippage.</p></div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Paper trade history</h3><span className="muted">{trades.length} positions</span></div><div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Side</th><th>Entry</th><th>Stop</th><th>Target</th><th>Status</th><th>Price P/L</th></tr></thead><tbody>{trades.length===0?<tr><td colSpan="7" className="empty">No automated paper trades yet. Start paper mode and wait for a confirmed setup.</td></tr>:trades.map(t=><tr key={t.id}><td>{t.symbol}</td><td>{t.direction}</td><td>{fmt(t.entry,t.symbol)}</td><td>{fmt(t.stop,t.symbol)}</td><td>{fmt(t.target,t.symbol)}</td><td>{t.status}</td><td className={(t.pnl||0)>=0?'positive':'negative'}>{t.pnl==null?'—':Number(t.pnl).toPrecision(5)}</td></tr>)}</tbody></table></div></div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Automation activity</h3><span className="muted">{log.length} events · saved in this browser</span></div>{log.length===0?<div className="empty">No automation events yet.</div>:log.map(item=><div className="signal" key={item.id}><span>{item.time}</span><span>{item.text}</span></div>)}</div>
  </>;
}


function BrokerConnectionsPage() {
  const [derivStatus, setDerivStatus] = useState({
    loading: true,
    connected: false,
    error: ''
  });

  const [accounts, setAccounts] = useState([]);

  const [selectedAccount, setSelectedAccount] = useState(
    () => localStorage.getItem('tradelab_deriv_selected_account') || ''
  );

  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  async function loadDerivAccounts() {
    setRefreshing(true);
    setMessage('');

    try {
      const statusResponse = await fetch('/api/deriv/status', {
        method: 'GET',
        credentials: 'include'
      });

      const statusData = await statusResponse.json();

      if (!statusResponse.ok || !statusData.connected) {
        setDerivStatus({
          loading: false,
          connected: false,
          error: statusData.error || 'Deriv is not connected.'
        });

        setAccounts([]);
        return;
      }

      const accountsResponse = await fetch('/api/deriv/accounts', {
        method: 'GET',
        credentials: 'include'
      });

      const accountsData = await accountsResponse.json();

      if (!accountsResponse.ok || !accountsData.ok) {
        throw new Error(
          accountsData.error || 'Unable to retrieve Deriv accounts.'
        );
      }

      const retrievedAccounts = Array.isArray(accountsData.accounts)
        ? accountsData.accounts
        : [];

      setAccounts(retrievedAccounts);

      const savedAccount = localStorage.getItem(
        'tradelab_deriv_selected_account'
      );

      const validSavedAccount = retrievedAccounts.find(
        account => account.account_id === savedAccount
      );

      const demoAccount = retrievedAccounts.find(
        account => account.account_type === 'demo'
      );

      const defaultAccount =
        validSavedAccount || demoAccount || retrievedAccounts[0];

      if (defaultAccount) {
        setSelectedAccount(defaultAccount.account_id);

        localStorage.setItem(
          'tradelab_deriv_selected_account',
          defaultAccount.account_id
        );
      }

      setDerivStatus({
        loading: false,
        connected: true,
        error: '',
        expiresAt: statusData.expiresAt || null
      });

    } catch (error) {
      setDerivStatus({
        loading: false,
        connected: false,
        error: error.message || 'Deriv connection could not be verified.'
      });

      setAccounts([]);

    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDerivAccounts();
  }, []);

  function handleAccountChange(event) {
    const accountId = event.target.value;

    setSelectedAccount(accountId);

    localStorage.setItem(
      'tradelab_deriv_selected_account',
      accountId
    );

    setMessage('Account selection updated.');
  }

  async function disconnectDeriv() {
    const confirmed = window.confirm(
      'Disconnect Deriv from TradeLab AI? This will not close or modify any Deriv trades.'
    );

    if (!confirmed) return;

    try {
      const response = await fetch('/api/deriv/disconnect', {
        method: 'POST',
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok || data.ok === false) {
        throw new Error(data.error || 'Unable to disconnect Deriv.');
      }

      setAccounts([]);
      setSelectedAccount('');

      localStorage.removeItem('tradelab_deriv_selected_account');

      setDerivStatus({
        loading: false,
        connected: false,
        error: ''
      });

      setMessage('Deriv disconnected successfully.');

    } catch (error) {
      setMessage(error.message);
    }
  }

  const activeAccount = accounts.find(
    account => account.account_id === selectedAccount
  );

  const demoAccounts = accounts.filter(
    account => account.account_type === 'demo'
  );

  const realAccounts = accounts.filter(
    account => account.account_type === 'real'
  );

  function formatBalance(account) {
    if (!account) return '—';

    return `${Number(account.balance).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} ${account.currency || 'USD'}`;
  }

  return (
    <>
      <div className="welcome">
        <div>
          <h1>Broker Connections</h1>
          <div className="muted">
            Secure broker integration and account synchronisation.
          </div>
        </div>

        <div className="demo-badge">
          {derivStatus.loading
            ? 'CHECKING CONNECTION'
            : derivStatus.connected
              ? 'DERIV CONNECTED'
              : 'DERIV DISCONNECTED'}
        </div>
      </div>

      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Deriv Connection</div>
          <div className="stat-value">
            {derivStatus.loading
              ? 'Checking...'
              : derivStatus.connected
                ? 'Connected'
                : 'Disconnected'}
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Accounts Retrieved</div>
          <div className="stat-value">{accounts.length}</div>
        </div>

        <div className="card">
          <div className="stat-label">Demo Accounts</div>
          <div className="stat-value">{demoAccounts.length}</div>
        </div>

        <div className="card">
          <div className="stat-label">Real Accounts</div>
          <div className="stat-value">{realAccounts.length}</div>
        </div>
      </div>

      <CTraderReadOnlyPanel />\n\n      <div className="dashboard-grid" style={{ marginTop: 18 }}>
        <div className="card">
          <div className="card-heading">
            <h3>Deriv Connection</h3>
            <span className="tag">
              {derivStatus.connected ? 'CONNECTED' : 'NOT CONNECTED'}
            </span>
          </div>

          <div className="signal">
            <span>Provider</span>
            <strong>Deriv Official API</strong>
          </div>

          <div className="signal">
            <span>Authentication</span>
            <strong>OAuth 2.0</strong>
          </div>

          <div className="signal">
            <span>Account Synchronisation</span>
            <strong>
              {derivStatus.connected ? 'Active' : 'Unavailable'}
            </strong>
          </div>

          {derivStatus.error && (
            <p className="muted">{derivStatus.error}</p>
          )}

          <div className="trade-buttons">
            {!derivStatus.connected && (
              <button
                className="execute-btn"
                onClick={() => {
                  window.location.href = '/api/deriv/connect';
                }}
              >
                Connect Deriv
              </button>
            )}

            <button
              className="period-btn"
              onClick={loadDerivAccounts}
              disabled={refreshing}
            >
              {refreshing ? 'Synchronising...' : 'Refresh Accounts'}
            </button>

            {derivStatus.connected && (
              <button
                className="period-btn"
                onClick={disconnectDeriv}
              >
                Disconnect
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-heading">
            <h3>Selected Trading Account</h3>
            <span className="tag">
              {activeAccount?.account_type?.toUpperCase() || 'NO ACCOUNT'}
            </span>
          </div>

          <div className="field">
            <label>Select Deriv Account</label>

            <select
              value={selectedAccount}
              onChange={handleAccountChange}
              disabled={!accounts.length}
            >
              {!accounts.length && (
                <option value="">No accounts available</option>
              )}

              {demoAccounts.length > 0 && (
                <optgroup label="DEMO ACCOUNTS">
                  {demoAccounts.map(account => (
                    <option
                      key={account.account_id}
                      value={account.account_id}
                    >
                      {account.account_id} - DEMO
                    </option>
                  ))}
                </optgroup>
              )}

              {realAccounts.length > 0 && (
                <optgroup label="REAL ACCOUNTS">
                  {realAccounts.map(account => (
                    <option
                      key={account.account_id}
                      value={account.account_id}
                    >
                      {account.account_id} - REAL
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="signal">
            <span>Account ID</span>
            <strong>{activeAccount?.account_id || '—'}</strong>
          </div>

          <div className="signal">
            <span>Account Type</span>
            <strong>
              {activeAccount?.account_type?.toUpperCase() || '—'}
            </strong>
          </div>

          <div className="signal">
            <span>Balance</span>
            <strong>{formatBalance(activeAccount)}</strong>
          </div>

          <div className="signal">
            <span>Account Status</span>
            <strong>{activeAccount?.status?.toUpperCase() || '—'}</strong>
          </div>

          {message && <p className="muted">{message}</p>}

          <p className="muted">
            Demo account is selected by default. Selecting a real account
            does not automatically enable live trading.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-heading">
          <h3>Connected Deriv Accounts</h3>
          <span className="muted">{accounts.length} accounts</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Account ID</th>
                <th>Account Type</th>
                <th>Balance</th>
                <th>Currency</th>
                <th>Status</th>
                <th>Selection</th>
              </tr>
            </thead>

            <tbody>
              {accounts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty">
                    {derivStatus.loading
                      ? 'Loading Deriv accounts...'
                      : 'No Deriv accounts retrieved.'}
                  </td>
                </tr>
              ) : (
                accounts.map(account => (
                  <tr key={account.account_id}>
                    <td>{account.account_id}</td>
                    <td>{account.account_type.toUpperCase()}</td>
                    <td>{formatBalance(account)}</td>
                    <td>{account.currency}</td>
                    <td>{account.status?.toUpperCase()}</td>
                    <td>
                      {selectedAccount === account.account_id ? (
                        <span className="positive">SELECTED</span>
                      ) : (
                        <button
                          className="period-btn"
                          onClick={() => {
                            handleAccountChange({
                              target: { value: account.account_id }
                            });
                          }}
                        >
                          Select
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginTop: 18 }}>
        <div className="card">
          <div className="card-heading">
            <h3>MetaTrader 5</h3>
            <span className="tag">PENDING INTEGRATION</span>
          </div>

          <div className="signal">
            <span>Connection Method</span>
            <strong>Secure Server-side Bridge</strong>
          </div>

          <div className="signal">
            <span>Current Status</span>
            <strong>Not Connected</strong>
          </div>
        </div>

        <div className="card">
          <div className="card-heading">
            <h3>Security and Permissions</h3>
            <span className="tag">PROTECTED</span>
          </div>

          <div className="signal">
            <span>OAuth Authentication</span>
            <strong>Enabled</strong>
          </div>

          <div className="signal">
            <span>Server-side Token Storage</span>
            <strong>Encrypted</strong>
          </div>

          <div className="signal">
            <span>Live Execution</span>
            <strong>Not enabled by this page</strong>
          </div>
        </div>
      </div>
    </>
  );
}

function MT5ExecutionPage() {
  const [environment,setEnvironment]=useState('demo');
  const [side,setSide]=useState('BUY');
  const [volume,setVolume]=useState('0.01');
  const [stopLoss,setStopLoss]=useState('');
  const [takeProfit,setTakeProfit]=useState('');
  const [commands,setCommands]=useState([]);
  const [loading,setLoading]=useState(true);
  const [submitting,setSubmitting]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const load=async()=>{
    try {
      const r=await fetch('/api/mt5/execution/commands?limit=30',{credentials:'include',cache:'no-store'});
      const d=await r.json();
      if(!r.ok||d.ok===false) throw new Error(d.error||'Unable to load MT5 execution history.');
      setCommands(Array.isArray(d.commands)?d.commands:[]); setError('');
    } catch(e) { setError(e.message||'MT5 execution service unavailable.'); }
    finally { setLoading(false); }
  };
  useEffect(()=>{load();const t=window.setInterval(load,5000);return()=>window.clearInterval(t);},[]);
  const submit=async(e)=>{
    e.preventDefault(); setError(''); setNotice('');
    const lots=Number(volume),sl=Number(stopLoss),tp=Number(takeProfit);
    if(!Number.isFinite(lots)||lots<=0||lots>0.10){setError('Volume must be greater than zero and no more than 0.10 lots.');return;}
    if(!Number.isFinite(sl)||sl<=0||!Number.isFinite(tp)||tp<=0){setError('Enter valid positive stop-loss and take-profit prices.');return;}
    if(!window.confirm(`Queue a ${side} MARKET order for US30, ${lots.toFixed(2)} lots, on the configured MT5 ${environment.toUpperCase()} account? ${environment==='live'?'THIS IS A REAL-MONEY ORDER. Confirm the account, symbol, volume, SL and TP before continuing.':'This may place a broker order on the demo account.'}`)) return;
    setSubmitting(true);
    try {
      const r=await fetch('/api/mt5/execution/commands',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({environment,symbol:'US30',side,orderType:'MARKET',quantity:lots,stopLoss:sl,takeProfit:tp,clientOrderId:(globalThis.crypto?.randomUUID?.()||`tl-${Date.now()}-${Math.random().toString(16).slice(2)}`)})});
      const d=await r.json();
      if(!r.ok||d.ok===false) throw new Error(d.error||'Order could not be queued.');
      setNotice(`Command ${d.commandId} queued. It is not accepted until MT5 reports a broker acknowledgement.`);
      setStopLoss('');setTakeProfit('');await load();
    } catch(e) {setError(e.message||'Order submission failed.');}
    finally {setSubmitting(false);}
  };
  const statusColor=s=>s==='ACCEPTED'?'#21d6a0':s==='REJECTED'||s==='EXPIRED'?'#fb7185':s==='SUBMISSION_UNKNOWN'?'#fbbf24':'#9ca3af';
  return <>
    <div className="welcome"><div><h1>MT5 Execution</h1><div className="muted">Explicit demo/live mode · account-bound market orders · broker acknowledgement and audit history.</div></div><div className="demo-badge">● {environment.toUpperCase()} · MAX 0.10 LOTS</div></div>
    <div className="card" style={{borderColor:'#8a6727',marginBottom:18}}><strong>Execution safety notice</strong><p className="muted" style={{lineHeight:1.65,marginBottom:0}}>Orders are routed only when the matching Worker environment feature flag and EA EnableExecution setting are enabled. The EA must be attached to the configured account and its ExecutionEnvironment must match the selected mode. LIVE submits real-money broker orders. Initial order type is MARKET, maximum 0.10 lots per order, with mandatory stop-loss and take-profit. Verify the broker symbol, account, margin, SL/TP and risk before enabling live mode.</p></div>
    <div className="card" style={{marginBottom:18}}><div className="card-heading"><h3>New MT5 order</h3><span className="tag">US30 · MARKET</span></div>
      <form onSubmit={submit} className="form-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:14}}>
        <div className="field"><label>Execution environment</label><select value={environment} onChange={e=>setEnvironment(e.target.value)}><option value="demo">DEMO</option><option value="live">LIVE — REAL MONEY</option></select></div>
        <div className="field"><label>Instrument</label><input value="US30" readOnly/></div>
        <div className="field"><label>Direction</label><select value={side} onChange={e=>setSide(e.target.value)}><option value="BUY">BUY</option><option value="SELL">SELL</option></select></div>
        <div className="field"><label>Volume (lots · max 0.10)</label><input type="number" min="0.01" max="0.10" step="0.01" value={volume} onChange={e=>setVolume(e.target.value)} required/></div>
        <div className="field"><label>Stop-loss price</label><input type="number" min="0.00001" step="any" value={stopLoss} onChange={e=>setStopLoss(e.target.value)} placeholder="Required" required/></div>
        <div className="field"><label>Take-profit price</label><input type="number" min="0.00001" step="any" value={takeProfit} onChange={e=>setTakeProfit(e.target.value)} placeholder="Required" required/></div>
        <div style={{display:'flex',alignItems:'end'}}><button className="execute-btn" type="submit" disabled={submitting} style={{width:'100%',opacity:submitting?.65:1}}>{submitting?'Queueing…':`Queue ${environment.toUpperCase()} order`}</button></div>
      </form>
      {error&&<p className="negative" role="alert" style={{marginTop:12}}>{error}</p>}{notice&&<p className="positive" role="status" style={{marginTop:12}}>{notice}</p>}
    </div>
    <div className="card"><div className="card-heading"><h3>MT5 execution command history</h3><button className="secondary-btn" onClick={load} disabled={loading}>Refresh</button></div>
      <div className="table-wrap"><table><thead><tr><th>Created</th><th>Symbol</th><th>Side</th><th>Volume</th><th>SL</th><th>TP</th><th>Status</th><th>Broker order</th><th>Retcode</th><th>Terminal response</th><th>Claimed</th><th>Acknowledged</th></tr></thead><tbody>{commands.length===0?<tr><td colSpan="12" className="empty">{loading?'Loading execution history…':'No MT5 execution commands yet.'}</td></tr>:commands.map(c=><tr key={c.id}><td>{c.createdAt?new Date(c.createdAt).toLocaleString():'—'}</td><td>{c.symbol}</td><td>{c.side}</td><td>{Number(c.volume).toFixed(2)}</td><td>{c.stopLoss}</td><td>{c.takeProfit}</td><td><strong style={{color:statusColor(c.status)}}>{c.status}</strong></td><td>{c.brokerOrderId||'—'}</td><td>{c.brokerRetcode??'—'}</td><td style={{minWidth:220,maxWidth:360,whiteSpace:'normal'}}>{c.terminalMessage||'—'}</td><td>{c.claimedAt?new Date(c.claimedAt).toLocaleString():'—'}</td><td>{c.acknowledgedAt?new Date(c.acknowledgedAt).toLocaleString():'—'}</td></tr>)}</tbody></table></div>
      <p className="muted" style={{marginTop:12}}>QUEUED means awaiting MT5. CLAIMED means the EA received the command. ACCEPTED or REJECTED records the terminal's broker response; it does not independently confirm a fill or current position. SUBMISSION_UNKNOWN requires manual broker reconciliation; never retry blindly. EXPIRED means the command was not claimed within its short validity window.</p>
      {commands.some(c=>c.status==='SUBMISSION_UNKNOWN')&&<div role="alert" className="card" style={{marginTop:12,borderColor:'#b7791f'}}><strong style={{color:'#fbbf24'}}>Reconciliation required</strong><p className="muted">At least one order has an unknown submission outcome. Check MT5 Trade/History and broker orders before submitting any replacement.</p></div>}
    </div>
  </>;
}

function AccountOverviewPage({ trades = [] }) {
  const [accountName, setAccountName] = useState(() => localStorage.getItem('tradelab_account_label') || 'Trader Account');
  const [saved, setSaved] = useState(false);
  const [mt5, setMt5] = useState({ loading:true, connected:false, stale:false, account:null, positions:[], lastSync:null, error:'' });
  const openCount = trades.filter(t => /OPEN/i.test(t.status || '')).length;
  const closedCount = trades.filter(t => /CLOSED/i.test(t.status || '')).length;
  function saveLabel() { localStorage.setItem('tradelab_account_label', accountName.trim() || 'Trader Account'); setSaved(true); }
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch('/api/mt5/account', { credentials:'include', cache:'no-store' });
        const data = await response.json();
        if (!response.ok || data.ok === false) throw new Error(data.error || 'Unable to retrieve MT5 account data.');
        if (active) setMt5({ loading:false, connected:!!data.connected, stale:!!data.stale, account:data.account || null, positions:Array.isArray(data.positions)?data.positions:[], lastSync:data.lastSync || null, error:'' });
      } catch (error) {
        if (active) setMt5(previous => ({...previous,loading:false,connected:false,error:error.message || 'MT5 account data unavailable.'}));
      }
    };
    load();
    const timer = window.setInterval(load, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  const account = mt5.account;
  const currency = account?.currency || 'USD';
  const money = value => value == null || !Number.isFinite(Number(value)) ? '—' : `${currency} ${Number(value).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  const price = value => value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toLocaleString(undefined,{maximumFractionDigits:5});
  const lastSyncLabel = mt5.lastSync ? new Date(mt5.lastSync).toLocaleString() : 'Not received yet';
  return <>
    <div className="welcome"><div><h1>Account Overview</h1><div className="muted">Read-only MT5 demo account synchronization and TradeLab workspace activity.</div></div><div className="demo-badge">● DEMO ACCOUNT · READ ONLY</div></div>
    <div className="card" style={{marginBottom:18,borderColor:mt5.connected?'#176c60':mt5.stale?'#8a6727':'#5b4520'}}>
      <div className="card-heading"><h3>MT5 broker account</h3><span className={mt5.connected?'tag':'demo-badge'}>{mt5.loading?'CONNECTING':mt5.connected?'● CONNECTED':mt5.stale?'● STALE':'● NOT CONNECTED'}</span></div>
      {mt5.loading && !account ? <p className="muted">Retrieving the latest MT5 demo account snapshot…</p> : account ? <>
        <div className="signal"><span>Account login</span><strong>{account.login}</strong></div>
        <div className="signal"><span>Broker / server</span><strong>{account.company} · {account.server}</strong></div>
        <div className="signal"><span>Environment</span><strong>DEMO · Read only</strong></div>
        <div className="signal"><span>Last synchronization</span><strong>{lastSyncLabel}</strong></div>
        {mt5.stale && <p className="negative" role="status">MT5 data is stale. Check that the TradeLab read-only EA is running in the demo terminal.</p>}
      </> : <p className="muted">{mt5.error || 'No MT5 account snapshot has been received yet. Apply the account-sync database migration and attach the updated read-only EA to your MT5 demo terminal.'}</p>}
    </div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">MT5 account balance</div><div className="stat-value">{account?money(account.balance):'—'}</div><div className="muted">Broker-reported demo balance</div></div>
      <div className="card"><div className="stat-label">MT5 account equity</div><div className="stat-value">{account?money(account.equity):'—'}</div><div className="muted">Includes floating P/L</div></div>
      <div className="card"><div className="stat-label">Floating P/L</div><div className="stat-value" style={{color:Number(account?.profit||0)>=0?'#21d6a0':'#fb7185'}}>{account?money(account.profit):'—'}</div><div className="muted">Broker-reported open P/L</div></div>
      <div className="card"><div className="stat-label">Free margin</div><div className="stat-value">{account?money(account.marginFree):'—'}</div><div className="muted">Margin level: {account?`${Number(account.marginLevel).toFixed(2)}%`:'—'}</div></div>
    </div>
    <div className="dashboard-grid">
      <div className="card"><div className="card-heading"><h3>Account metrics</h3><span className="tag">LIVE DEMO SNAPSHOT</span></div>
        <div className="signal"><span>Used margin</span><strong>{account?money(account.margin):'—'}</strong></div>
        <div className="signal"><span>Leverage</span><strong>{account?`1:${Number(account.leverage).toLocaleString()}`:'—'}</strong></div>
        <div className="signal"><span>Open broker positions</span><strong>{account?account.positionsCount:0}</strong></div>
        <div className="signal"><span>Broker currency</span><strong>{account?.currency || '—'}</strong></div>
      </div>
      <div className="card"><div className="card-heading"><h3>Account profile</h3><span className="tag">LOCAL PROFILE</span></div>
        <div className="field"><label>Account display name</label><input value={accountName} onChange={e=>{setAccountName(e.target.value);setSaved(false);}} maxLength="40"/></div>
        <button className="execute-btn" onClick={saveLabel}>Save display name</button>{saved&&<p className="muted" role="status">Display name saved in this browser.</p>}
        <p className="muted" style={{marginTop:12}}>TradeLab reads account information and open positions only. It does not send, modify or close broker orders.</p>
      </div>
    </div>
    <div className="card" style={{marginBottom:18}}><div className="card-heading"><h3>MT5 open positions</h3><span className="muted">{mt5.positions.length} broker positions · refreshes every 5 seconds</span></div>
      <div className="table-wrap"><table><thead><tr><th>Ticket</th><th>Symbol</th><th>Type</th><th>Volume</th><th>Open price</th><th>Current price</th><th>Stop loss</th><th>Take profit</th><th>Floating P/L</th><th>Swap</th></tr></thead><tbody>{mt5.positions.length===0?<tr><td colSpan="10" className="empty">{account?'No open MT5 positions.':'Waiting for the first MT5 account snapshot.'}</td></tr>:mt5.positions.map(p=><tr key={p.ticket}><td>{p.ticket}</td><td>{p.symbol}</td><td>{p.type}</td><td>{Number(p.volume).toFixed(2)}</td><td>{price(p.priceOpen)}</td><td>{price(p.priceCurrent)}</td><td>{Number(p.stopLoss)>0?price(p.stopLoss):'—'}</td><td>{Number(p.takeProfit)>0?price(p.takeProfit):'—'}</td><td className={Number(p.profit)>=0?'positive':'negative'}>{money(p.profit)}</td><td>{money(p.swap)}</td></tr>)}</tbody></table></div>
    </div>
    <div className="card"><div className="card-heading"><h3>TradeLab session activity</h3><span className="muted">{trades.length} local demo orders</span></div>
      <div className="stats-grid" style={{marginBottom:0}}><div><div className="stat-label">Open app orders</div><div className="stat-value">{openCount}</div></div><div><div className="stat-label">Closed app trades</div><div className="stat-value">{closedCount}</div></div></div>
      <div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Direction</th><th>Volume</th><th>Type</th><th>Time</th><th>Status</th></tr></thead><tbody>{trades.length===0?<tr><td colSpan="6" className="empty">No orders recorded in this session.</td></tr>:trades.map(t=><tr key={t.id}><td>{t.symbol}</td><td>{t.direction}</td><td>{t.lot}</td><td>{t.type}</td><td>{t.time}</td><td>{t.status}</td></tr>)}</tbody></table></div>
    </div>
    <div className="card" style={{marginTop:18,borderColor:'#5b4520'}}><p className="muted" style={{lineHeight:1.7,margin:0}}>MT5 values are broker-reported demo account data and are shown as received. Synchronization is read-only. TradeLab does not execute trades, alter positions or manage stops through this connection.</p></div>
  </>;
}

function SecurityCentrePage() {
  const STORAGE_KEYS = [
    'tradelab_account_label', 'tradelab_auto_alerts_v1', 'tradelab_auto_last_candle_v1',
    'tradelab_auto_log_v1', 'tradelab_auto_trades_v1', 'tradelab_demo_orders',
    'tradelab_paper_lock', 'tradelab_portfolio_allocations_v1', 'tradelab_portfolio_risk_limit_v1',
    'tradelab_portfolio_risk_v1', 'tradelab_risk_positions_v1', 'tradelab_strategy_library_v1',
    'tradelab_trade_journal_v1', 'tradelab_user_settings', 'tradelab_security_log_v1'
  ];
  const [lockEnabled, setLockEnabled] = useState(() => localStorage.getItem('tradelab_paper_lock') === 'true');
  const [showKeys, setShowKeys] = useState(false);
  const [securityLog, setSecurityLog] = useState(() => {
    try { const value=JSON.parse(localStorage.getItem('tradelab_security_log_v1')||'[]'); return Array.isArray(value)?value.slice(0,50):[]; }
    catch { return []; }
  });
  const [backupMessage, setBackupMessage] = useState('');
  const [integrity, setIntegrity] = useState({checked:false,valid:0,invalid:0});
  const fileInput = React.useRef(null);
  function recordSecurityEvent(action, detail='') {
    const next=[{id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,action,detail,time:new Date().toISOString()},...securityLog].slice(0,50);
    setSecurityLog(next);
    try { localStorage.setItem('tradelab_security_log_v1',JSON.stringify(next)); } catch {}
  }
  function toggleLock(value) {
    setLockEnabled(value);
    localStorage.setItem('tradelab_paper_lock', String(value));
    recordSecurityEvent(value?'Local paper lock enabled':'Local paper lock disabled','Browser-local preference only');
  }
  function checkIntegrity() {
    const result = inspectWorkspaceStorageIntegrity(localStorage, STORAGE_KEYS);
    setIntegrity({checked:true,valid:result.valid,invalid:result.invalid});
    const detail = `${result.valid} readable entries; ${result.invalid} invalid JSON entries${result.invalidKeys.length ? ` (${result.invalidKeys.join(', ')})` : ''}`;
    recordSecurityEvent('Workspace integrity check', detail);
  }
  function exportBackup() {
    try {
      const data={format:'TradeLabAI-LocalBackup',version:1,createdAt:new Date().toISOString(),storage:{}};
      STORAGE_KEYS.forEach(key=>{const value=localStorage.getItem(key);if(value!==null)data.storage[key]=value;});
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=`tradelab-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();
      URL.revokeObjectURL(url);
      setBackupMessage('Workspace backup exported. Store the file somewhere private.');
      recordSecurityEvent('Workspace backup exported',`${Object.keys(data.storage).length} local data entries`);
    } catch { setBackupMessage('Backup export failed in this browser.'); recordSecurityEvent('Backup export failed'); }
  }
  async function importBackup(event) {
    const file=event.target.files?.[0];
    if(!file)return;
    try {
      if(file.size>2*1024*1024)throw new Error('Backup file exceeds the 2 MB safety limit.');
      const parsed=JSON.parse(await file.text());
      if(parsed?.format!=='TradeLabAI-LocalBackup'||parsed?.version!==1||!parsed.storage||typeof parsed.storage!=='object'||Array.isArray(parsed.storage))throw new Error('This is not a supported TradeLab AI backup.');
      const entries=Object.entries(parsed.storage);
      if(!entries.length||entries.length>STORAGE_KEYS.length)throw new Error('Backup contains an unexpected number of entries.');
      for(const [key,value] of entries){
        if(!STORAGE_KEYS.includes(key)||typeof value!=='string')throw new Error('Backup contains an unsupported key or value.');
        if(value.length>750000)throw new Error('A backup entry exceeds the safety limit.');
        if(!['tradelab_auto_last_candle_v1','tradelab_account_label'].includes(key))JSON.parse(value);
      }
      const paperKeys = ['tradelab_demo_orders','tradelab_auto_trades_v1','tradelab_auto_log_v1'];
      const paperEntries = entries.filter(([key])=>paperKeys.includes(key));
      const previewText = paperEntries.length ? ` Paper-trading records in this workspace backup will be merged; existing records will not be overwritten.` : '';
      if(!window.confirm(`Restore ${entries.length} TradeLab data entries? Matching non-paper workspace settings may be replaced.${previewText}`))return;
      const result = restoreWorkspaceEntries(entries, STORAGE_KEYS, localStorage);
      if(!result.ok) throw new Error(result.reason || 'Workspace restore failed.');
      setLockEnabled(localStorage.getItem('tradelab_paper_lock')==='true');
      setBackupMessage(`Restore complete: ${result.imported} entries imported. Paper records were merged with duplicate detection. Reload the app to refresh all sections.`);
      recordSecurityEvent('Workspace backup restored',`${result.imported} entries imported from ${file.name}; paper records merged`);
      checkIntegrity();
    } catch(error) { setBackupMessage(error.message||'Backup restore failed.'); recordSecurityEvent('Backup restore rejected',error.message||'Invalid backup'); }
    finally { event.target.value=''; }
  }
  function clearSecurityLog() {
    if(!window.confirm('Clear the local security activity log?'))return;
    setSecurityLog([]);localStorage.removeItem('tradelab_security_log_v1');
  }
  return <>
    <div className="welcome"><div><h1>Security Centre</h1><div className="muted">Local workspace protection, backup and data-integrity tools.</div></div><div className="demo-badge">● LOCAL SECURITY CHECK</div></div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">Live trading</div><div className="stat-value positive">Disabled</div><div className="muted">No live broker execution</div></div>
      <div className="card"><div className="stat-label">Broker credentials</div><div className="stat-value">Not stored</div><div className="muted">Never paste secrets into the app</div></div>
      <div className="card"><div className="stat-label">Two-factor authentication</div><div className="stat-value">Not configured</div><div className="muted">Requires a secure account backend</div></div>
      <div className="card"><div className="stat-label">Workspace storage</div><div className="stat-value">Browser-local</div><div className="muted">Data is stored on this device/browser</div></div>
    </div>
    <div className="card"><div className="card-heading"><h3>Paper trading lock</h3><span className={lockEnabled?'tag':'demo-badge'}>{lockEnabled?'LOCK ENABLED':'LOCK DISABLED'}</span></div>
      <p className="muted" style={{lineHeight:1.7}}>This is a local preference and audit event only. It is not a login, does not encrypt browser data and does not independently block broker or backend actions. Live execution remains disabled.</p>
      <button className="execute-btn" style={{background:lockEnabled?'#087d69':'#9b354d'}} onClick={()=>toggleLock(!lockEnabled)}>{lockEnabled?'Turn off local paper lock':'Enable local paper lock'}</button>
    </div>
    <div className="dashboard-grid" style={{marginTop:18}}>
      <div className="card"><div className="card-heading"><h3>Workspace backup & recovery</h3><ShieldCheck size={19} color="#20d6a1"/></div>
        <p className="muted" style={{lineHeight:1.7}}>Export the app's supported browser-local trading data to a JSON backup. Restore validates the file format and permitted storage keys before replacing matching entries.</p>
        <div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button className="execute-btn" onClick={exportBackup}>Export workspace backup</button><button className="period-btn" onClick={()=>fileInput.current?.click()}>Restore from backup</button></div>
        <input ref={fileInput} type="file" accept="application/json,.json" style={{display:'none'}} onChange={importBackup}/>
        {backupMessage&&<p className="muted" role="status" style={{marginTop:12}}>{backupMessage}</p>}
      </div>
      <div className="card"><div className="card-heading"><h3>Data integrity check</h3><ShieldCheck size={19} color="#20d6a1"/></div>
        <p className="muted" style={{lineHeight:1.7}}>Check whether supported TradeLab browser-storage entries contain readable JSON. This does not verify market data, trade accuracy or server security.</p>
        <button className="execute-btn" onClick={checkIntegrity}>Run integrity check</button>
        {integrity.checked&&<div className="signal" style={{marginTop:12}}><span>Readable entries: {integrity.valid}</span><strong className={integrity.invalid?'negative':'positive'}>{integrity.invalid} invalid</strong></div>}
      </div>
    </div>
    <div className="dashboard-grid" style={{marginTop:18}}>
      <div className="card"><div className="card-heading"><h3>Security checklist</h3><ShieldCheck size={19} color="#20d6a1"/></div>
        {['Use a unique password for every broker account','Enable two-factor authentication with your broker','Never share API secrets, passwords or recovery codes','Use read-only API permissions for market analysis','Review broker sessions and revoke unknown devices','Keep your browser and operating system updated'].map((item,i)=><div className="signal" key={i}><span>{item}</span><span className="muted">Recommended</span></div>)}
      </div>
      <div className="card"><div className="card-heading"><h3>API key safety</h3><LockKeyhole size={19} color="#20d6a1"/></div>
        <p className="muted" style={{lineHeight:1.7}}>Credentials must never be embedded in React source code or committed to GitHub. Broker secrets must be stored as encrypted server-side environment secrets with minimum permissions.</p>
        <button className="period-btn" onClick={()=>setShowKeys(v=>!v)}>{showKeys?'Hide guidance':'Show key-handling guidance'}</button>
        {showKeys&&<div className="signal" style={{marginTop:12}}><span>Required approach</span><strong>Server-side secrets only</strong></div>}
      </div>
    </div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Security activity log</h3><button className="period-btn" onClick={clearSecurityLog}>Clear log</button></div>
      {securityLog.length===0?<div className="empty">No local security events recorded yet.</div>:<div className="table-wrap"><table><thead><tr><th>Event</th><th>Details</th><th>Time</th></tr></thead><tbody>{securityLog.map(item=><tr key={item.id}><td>{item.action}</td><td>{item.detail||'—'}</td><td>{new Date(item.time).toLocaleString()}</td></tr>)}</tbody></table></div>}
    </div>
    <div className="card" style={{marginTop:18,borderColor:'#5b4520'}}><p className="muted" style={{lineHeight:1.7,margin:0}}>Important: these are browser-side safeguards, not real authentication or a substitute for encrypted server storage, server-side authorization, audit logging, rate limiting or penetration testing. Backups may contain personal trading records; keep exported files private. Do not enter real broker credentials until backend protections are implemented and independently tested.</p></div>
  </>;
}

function PerformanceAnalyticsPage() {
  const [entries, setEntries] = useState(() => {
    try { const raw = localStorage.getItem('tradelab_trade_journal_v1'); const data = raw ? JSON.parse(raw) : []; return Array.isArray(data) ? data : []; }
    catch { return []; }
  });
  const [period, setPeriod] = useState('ALL');
  useEffect(() => {
    const refresh = () => { try { const raw=localStorage.getItem('tradelab_trade_journal_v1'); const data=raw?JSON.parse(raw):[]; setEntries(Array.isArray(data)?data:[]); } catch {} };
    window.addEventListener('storage', refresh);
    const timer=window.setInterval(refresh,1500);
    return () => { window.removeEventListener('storage',refresh); window.clearInterval(timer); };
  }, []);
  const closedAll = entries.filter(t => t.status==='CLOSED' && Number.isFinite(Number(t.pnl)));
  const cutoff = period==='ALL' ? 0 : Date.now() - Number(period)*86400000;
  const closed = closedAll.filter(t => !cutoff || new Date(t.closedAt || t.openedAt).getTime() >= cutoff);
  const wins=closed.filter(t=>Number(t.pnl)>0), losses=closed.filter(t=>Number(t.pnl)<0), flats=closed.filter(t=>Number(t.pnl)===0);
  const net=closed.reduce((a,t)=>a+Number(t.pnl||0),0), grossWin=wins.reduce((a,t)=>a+Number(t.pnl),0), grossLoss=Math.abs(losses.reduce((a,t)=>a+Number(t.pnl),0));
  const winRate=closed.length?wins.length/closed.length*100:0, pf=grossLoss?grossWin/grossLoss:(grossWin?Infinity:0), avg=closed.length?net/closed.length:0;
  const avgWin=wins.length?grossWin/wins.length:0, avgLoss=losses.length?grossLoss/losses.length:0;
  const best=closed.length?Math.max(...closed.map(t=>Number(t.pnl))):0, worst=closed.length?Math.min(...closed.map(t=>Number(t.pnl))):0;
  const ordered=closed.slice().sort((a,b)=>new Date(a.closedAt||a.openedAt)-new Date(b.closedAt||b.openedAt));
  let running=0, peak=0, maxDD=0, currentWinStreak=0, currentLossStreak=0, maxWinStreak=0, maxLossStreak=0;
  const curve=ordered.map(t=>{const pnl=Number(t.pnl||0);running+=pnl;peak=Math.max(peak,running);maxDD=Math.max(maxDD,peak-running);if(pnl>0){currentWinStreak++;currentLossStreak=0;}else if(pnl<0){currentLossStreak++;currentWinStreak=0;}else{currentWinStreak=0;currentLossStreak=0;}maxWinStreak=Math.max(maxWinStreak,currentWinStreak);maxLossStreak=Math.max(maxLossStreak,currentLossStreak);return running;});
  const minEq=Math.min(0,...curve),maxEq=Math.max(0,...curve),span=maxEq-minEq||1;
  const points=curve.map((v,i)=>`${curve.length<2?300:12+i/(curve.length-1)*576},${150-((v-minEq)/span)*130}`).join(' ');
  const money=v=>`${v<0?'-':''}$${Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
  const groupStats=(keyFn)=>Object.entries(closed.reduce((acc,t)=>{const key=keyFn(t)||'Unspecified';(acc[key] ||= []).push(t);return acc;},{})).map(([name,items])=>{const pnl=items.reduce((a,t)=>a+Number(t.pnl||0),0),w=items.filter(t=>Number(t.pnl)>0),l=items.filter(t=>Number(t.pnl)<0),gw=w.reduce((a,t)=>a+Number(t.pnl),0),gl=Math.abs(l.reduce((a,t)=>a+Number(t.pnl),0));return {name,count:items.length,pnl,winRate:items.length?w.length/items.length*100:0,pf:gl?gw/gl:(gw?Infinity:0),average:pnl/items.length};}).sort((a,b)=>b.pnl-a.pnl);
  const bySymbol=groupStats(t=>t.symbol||'Unknown'), bySetup=groupStats(t=>t.setup||'Unspecified'), byDirection=groupStats(t=>t.direction||'Unknown');
  const stat=(label,value,sub,cls='')=><div className="card"><div className="stat-label">{label}</div><div className={`stat-value ${cls}`}>{value}</div><div className="muted">{sub}</div></div>;
  const breakdownTable=(title,rows)=> <div className="card"><div className="card-heading"><h3>{title}</h3><span className="muted">{rows.length} groups</span></div>{rows.length===0?<div className="empty">No closed-trade results yet.</div>:<div className="table-wrap"><table><thead><tr><th>Name</th><th>Trades</th><th>Win rate</th><th>Profit factor</th><th>Net P/L</th><th>Avg P/L</th></tr></thead><tbody>{rows.map(r=><tr key={r.name}><td><strong>{r.name}</strong></td><td>{r.count}</td><td>{r.winRate.toFixed(1)}%</td><td>{r.pf===Infinity?'∞':r.pf.toFixed(2)}</td><td className={r.pnl>=0?'positive':'negative'}>{money(r.pnl)}</td><td className={r.average>=0?'positive':'negative'}>{money(r.average)}</td></tr>)}</tbody></table></div>}</div>;
  return <>
    <div className="welcome"><div><h1>Performance Analytics</h1><div className="muted">Performance is calculated from closed trades saved in your local Trade Journal.</div></div><span className="demo-badge">● JOURNAL-BASED ANALYTICS</span></div>
    <div className="card"><div className="card-heading"><div><h3>Reporting period</h3><div className="muted">Change the period to filter all metrics below.</div></div><select value={period} onChange={e=>setPeriod(e.target.value)} style={{background:'#0b1728',color:'#fff',border:'1px solid #33445e',padding:9,borderRadius:6}}><option value="ALL">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option></select></div></div>
    <div className="stats-grid">
      {stat('Net realised P/L',money(net),`${closed.length} closed trades`,net>=0?'positive':'negative')}
      {stat('Win rate',`${winRate.toFixed(1)}%`,`${wins.length} wins · ${losses.length} losses`)}
      {stat('Profit factor',pf===Infinity?'∞':pf.toFixed(2),'Gross profit ÷ gross loss')}
      {stat('Maximum drawdown',money(maxDD),'Peak-to-trough realised P/L',maxDD>0?'negative':'')}
      {stat('Trade expectancy',money(avg),'Average P/L per closed trade',avg>=0?'positive':'negative')}
      {stat('Average winner',money(avgWin),`${wins.length} winning trades`,'positive')}
      {stat('Average loser',money(-avgLoss),`${losses.length} losing trades`,'negative')}
      {stat('Best / worst trade',`${money(best)} / ${money(worst)}`,`${flats.length} breakeven trades`)}
    </div>
    <div className="stats-grid" style={{marginTop:12}}>
      {stat('Longest win streak',maxWinStreak,'Consecutive winning trades')}
      {stat('Longest loss streak',maxLossStreak,'Consecutive losing trades',maxLossStreak?'negative':'')}
      {stat('Open journal trades',entries.filter(t=>t.status==='OPEN').length,'Not included in realised metrics')}
      {stat('Trades in selected period',closed.length,`${closedAll.length} closed trades overall`)}
    </div>
    <div className="dashboard-grid" style={{gridTemplateColumns:'minmax(0,1.5fr) minmax(250px,0.8fr)',marginTop:18}}>
      <div className="card"><div className="card-heading"><h3>Realised equity curve</h3><span className="muted">Cumulative journal P/L · USD</span></div>
        {closed.length<1?<div className="empty">No closed journal trades in this period. Add and close trades in Trade Journal to populate analytics.</div>:<svg viewBox="0 0 600 170" style={{width:'100%',height:190}}><line x1="10" x2="590" y1={150-(0-minEq)/span*130} y2={150-(0-minEq)/span*130} stroke="#52627a" strokeDasharray="5 4"/><polyline points={points} fill="none" stroke="#20d6a1" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/></svg>}
        <div className="muted" style={{fontSize:10}}>This curve uses realised P/L only; open positions and unrealised P/L are excluded.</div>
      </div>
      <div className="card"><div className="card-heading"><h3>Performance by instrument</h3></div>
        {bySymbol.length===0?<div className="empty">No instrument results yet.</div>:bySymbol.map(r=><div className="signal" key={r.name}><span>{r.name}</span><strong className={r.pnl>=0?'positive':'negative'}>{money(r.pnl)}</strong></div>)}
      </div>
    </div>
    <div className="dashboard-grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',marginTop:18}}>
      {breakdownTable('Performance by setup / strategy',bySetup)}
      {breakdownTable('Performance by trade direction',byDirection)}
    </div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Trade statistics</h3><span className="tag">PAPER / JOURNAL DATA</span></div>
      <div className="stats-grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))'}}>
        {stat('Closed trades',closed.length,'Selected period')}{stat('Gross profit',money(grossWin),'Winning trades only','positive')}{stat('Gross loss',money(-grossLoss),'Losing trades only','negative')}{stat('Breakeven trades',flats.length,'Zero P/L outcomes')}
      </div>
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:12}}>Important: Trade Journal P/L is currently an illustrative price-difference × units estimate. It may not match broker statements because pip/tick values, contract sizes, quote-currency conversion, commissions, swaps, spread and slippage are not fully modelled. These analytics are for review, not a verified account statement or a prediction of future results.</p>
    </div>
  </>;
}

function SettingsPage() {
  const [settings,setSettings] = useState(()=>{try{return {...{timeframe:'5min',risk:'0.5',compact:false,notifications:true},...JSON.parse(localStorage.getItem('tradelab_user_settings')||'{}')};}catch{return {timeframe:'5min',risk:'0.5',compact:false,notifications:true};}});
  const [saved,setSaved] = useState(false);
  function update(key,value){setSettings(old=>({...old,[key]:value}));setSaved(false);}
  function save(){try{localStorage.setItem('tradelab_user_settings',JSON.stringify(settings));setSaved(true);}catch{setSaved(false);}}
  return <><div className="welcome"><div><h1>Settings</h1><div className="muted">Manage local TradeLab display and analysis preferences.</div></div><div className="demo-badge">● BROWSER SETTINGS</div></div>
    <div className="card"><div className="card-heading"><h3>General preferences</h3></div><div className="order-grid">
      <div className="field"><label>Default timeframe</label><select value={settings.timeframe} onChange={e=>update('timeframe',e.target.value)}><option value="1min">1 minute</option><option value="5min">5 minutes</option><option value="15min">15 minutes</option><option value="30min">30 minutes</option><option value="1h">1 hour</option><option value="4h">4 hours</option></select></div>
      <div className="field"><label>Default analysis risk (%)</label><input type="number" min="0.1" max="3" step="0.1" value={settings.risk} onChange={e=>update('risk',e.target.value)}/></div>
      <div className="field"><label>Notifications</label><select value={settings.notifications?'on':'off'} onChange={e=>update('notifications',e.target.value==='on')}><option value="on">Enabled</option><option value="off">Disabled</option></select></div>
      <div className="field"><label>Compact layout</label><select value={settings.compact?'on':'off'} onChange={e=>update('compact',e.target.value==='on')}><option value="off">Off</option><option value="on">On</option></select></div>
    </div><button className="execute-btn" onClick={save}>Save preferences</button>{saved&&<p className="muted" role="status">Settings saved in this browser.</p>}<p className="muted" style={{lineHeight:1.6}}>These preferences are stored locally in this browser. They do not change broker settings, account balances, execution permissions or server configuration.</p></div>
  </>;
}


function PortfolioRiskPage() {
  const [account, setAccount] = useState(() => {
    try { return { balance: 10000, equity: 10000, dailyLoss: 0, peakEquity: 10000, openRisk: 0, ...JSON.parse(localStorage.getItem('tradelab_portfolio_risk_v1') || '{}') }; }
    catch { return { balance: 10000, equity: 10000, dailyLoss: 0, peakEquity: 10000, openRisk: 0 }; }
  });
  const [riskPct, setRiskPct] = useState(1);
  const [stopPips, setStopPips] = useState(30);
  const [pipValue, setPipValue] = useState(10);
  const [dailyLimitPct, setDailyLimitPct] = useState(() => { try { return Math.max(0.1, Number(JSON.parse(localStorage.getItem('tradelab_execution_risk_config_v1') || '{}').dailyLimitPct) || 3); } catch { return 3; } });
  const [drawdownLimitPct, setDrawdownLimitPct] = useState(() => { try { return Math.max(0.1, Number(JSON.parse(localStorage.getItem('tradelab_execution_risk_config_v1') || '{}').drawdownLimitPct) || 10); } catch { return 10; } });
  const [maxPortfolioRiskPct, setMaxPortfolioRiskPct] = useState(() => { try { return Math.max(0.1, Math.min(25, Number(JSON.parse(localStorage.getItem('tradelab_execution_risk_config_v1') || '{}').maxPortfolioRiskPct) || 3)); } catch { return 3; } });
  const [positions, setPositions] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tradelab_risk_positions_v1') || '[]'); } catch { return []; }
  });
  const [symbol, setSymbol] = useState('EURUSD');
  const [direction, setDirection] = useState('BUY');
  const [volume, setVolume] = useState('0.10');
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => { localStorage.setItem('tradelab_portfolio_risk_v1', JSON.stringify(account)); }, [account]);
  useEffect(() => { localStorage.setItem('tradelab_risk_positions_v1', JSON.stringify(positions)); }, [positions]);
  useEffect(() => {
    localStorage.setItem('tradelab_execution_risk_config_v1', JSON.stringify({ dailyLimitPct, drawdownLimitPct, maxPortfolioRiskPct }));
  }, [dailyLimitPct, drawdownLimitPct, maxPortfolioRiskPct]);

  const balance = Math.max(0, Number(account.balance) || 0);
  const equity = Math.max(0, Number(account.equity) || 0);
  const riskCash = balance * riskPct / 100;
  const calculatedLots = stopPips > 0 && pipValue > 0 ? riskCash / (stopPips * pipValue) : 0;
  const dailyLossCash = Math.max(0, Number(account.dailyLoss) || 0);
  const dailyLossPct = balance ? dailyLossCash / balance * 100 : 0;
  const drawdownPct = Number(account.peakEquity) > 0 ? Math.max(0, (Number(account.peakEquity) - equity) / Number(account.peakEquity) * 100) : 0;
  const openRiskCash = positions.reduce((sum, p) => sum + (Number(p.risk) || 0), 0) + (Number(account.openRisk) || 0);
  const dailyBreached = dailyLossPct >= dailyLimitPct;
  const drawdownBreached = drawdownPct >= drawdownLimitPct;
  const totalRiskPct = balance ? openRiskCash / balance * 100 : 0;
  const addPosition = () => {
    const e = Number(entry), sl = Number(stop), tp = Number(target), lots = Number(volume);
    if (!(e > 0 && sl > 0 && tp > 0 && lots > 0) || e === sl) { setNotice('Enter valid entry, stop-loss, take-profit and volume values.'); return; }
    const reward = Math.abs(tp - e), riskDistance = Math.abs(e - sl);
    if ((direction === 'BUY' && (sl >= e || tp <= e)) || (direction === 'SELL' && (sl <= e || tp >= e))) { setNotice('Check direction: stop-loss and take-profit are on the wrong side of entry.'); return; }
    const risk = riskDistance * lots * 100000;
    const rewardCash = reward * lots * 100000;
    let existingOrders = [];
    try { existingOrders = JSON.parse(localStorage.getItem('tradelab_demo_orders') || '[]'); if (!Array.isArray(existingOrders)) existingOrders = []; }
    catch { setNotice('Paper order history could not be read safely. Demo exposure blocked.'); return; }
    const riskCheck = evaluatePaperOrderRisk({ order: { entry: e, sl, volume: lots }, account, positions, existingOrders, limits: { dailyLimitPct, drawdownLimitPct, maxPortfolioRiskPct } });
    if (!riskCheck.allowed) { setNotice(`DEMO EXPOSURE BLOCKED: ${riskCheck.reasons.join(' ')}`); return; }
    const item = { id: Date.now(), symbol, direction, entry: e, stop: sl, target: tp, volume: lots, risk, reward: rewardCash, rr: rewardCash / risk };
    setPositions(prev => [...prev, item]); setNotice('Demo position added to portfolio risk monitor.');
    setEntry(''); setStop(''); setTarget('');
  };
  const card = { background:'#111c2d', border:'1px solid #26364d', borderRadius:14, padding:18 };
  const field = { width:'100%', background:'#0b1422', color:'#e8eef8', border:'1px solid #34445b', borderRadius:8, padding:'10px 11px', marginTop:6 };
  const label = { display:'block', color:'#9aabc0', fontSize:12, marginBottom:12 };
  const metric = (title, value, note, bad=false) => <div style={card}><div style={{color:'#9aabc0',fontSize:12}}>{title}</div><div style={{fontSize:25,fontWeight:750,margin:'9px 0',color:bad?'#ff7373':'#e8eef8'}}>{value}</div><div style={{fontSize:11,color:'#8b9bb0'}}>{note}</div></div>;
  return <div>
    <div className="welcome"><div><h1>Portfolio Risk Management</h1><div className="muted">Position sizing, account limits, drawdown and combined demo exposure.</div></div><div className="demo-badge">● DEMO RISK ENGINE</div></div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:13,marginBottom:18}}>
      {metric('Account balance',`$${balance.toFixed(2)}`,'Editable demo account')}
      {metric('Account equity',`$${equity.toFixed(2)}`,'Current simulated equity')}
      {metric('Daily loss',`${dailyLossPct.toFixed(2)}%`,`$${dailyLossCash.toFixed(2)} of ${dailyLimitPct}% limit`,dailyBreached)}
      {metric('Maximum drawdown',`${drawdownPct.toFixed(2)}%`,`Peak equity $${Number(account.peakEquity||0).toFixed(2)}`,drawdownBreached)}
      {metric('Open portfolio risk',`$${openRiskCash.toFixed(2)}`,`${totalRiskPct.toFixed(2)}% of balance`)}
    </div>
    {(dailyBreached || drawdownBreached) && <div style={{...card,borderColor:'#b94b4b',color:'#ff8585',marginBottom:16}}>Risk limit breached. Review exposure and stop opening new demo positions until the account is within limits.</div>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:16}}>
      <div style={card}>
        <h3 style={{marginTop:0}}>Account & risk limits</h3>
        <label style={label}>Account balance ($)<input style={field} type="number" min="0" value={account.balance} onChange={e=>setAccount(a=>({...a,balance:e.target.value}))}/></label>
        <label style={label}>Account equity ($)<input style={field} type="number" min="0" value={account.equity} onChange={e=>setAccount(a=>({...a,equity:e.target.value}))}/></label>
        <label style={label}>Peak equity ($)<input style={field} type="number" min="0" value={account.peakEquity} onChange={e=>setAccount(a=>({...a,peakEquity:e.target.value}))}/></label>
        <label style={label}>Today's realized loss ($)<input style={field} type="number" min="0" value={account.dailyLoss} onChange={e=>setAccount(a=>({...a,dailyLoss:e.target.value}))}/></label>
        <label style={label}>Daily loss limit (%)<input style={field} type="number" min="0.1" max="100" step="0.1" value={dailyLimitPct} onChange={e=>setDailyLimitPct(Math.max(0.1,Number(e.target.value)||0.1))}/></label>
        <label style={label}>Maximum drawdown limit (%)<input style={field} type="number" min="0.1" max="100" step="0.1" value={drawdownLimitPct} onChange={e=>setDrawdownLimitPct(Math.max(0.1,Number(e.target.value)||0.1))}/></label>
        <label style={label}>Maximum aggregate open risk (%)<input style={field} type="number" min="0.1" max="25" step="0.1" value={maxPortfolioRiskPct} onChange={e=>setMaxPortfolioRiskPct(Math.max(0.1,Math.min(25,Number(e.target.value)||0.1)))}/></label>
      </div>
      <div style={card}>
        <h3 style={{marginTop:0}}>Position sizing calculator</h3>
        <label style={label}>Risk per trade: {riskPct.toFixed(2)}%<input style={field} type="range" min="0.25" max="3" step="0.25" value={riskPct} onChange={e=>setRiskPct(Number(e.target.value))}/></label>
        <label style={label}>Stop-loss distance (pips)<input style={field} type="number" min="0.1" step="0.1" value={stopPips} onChange={e=>setStopPips(Number(e.target.value))}/></label>
        <label style={label}>Pip value per standard lot ($)<input style={field} type="number" min="0.01" step="0.01" value={pipValue} onChange={e=>setPipValue(Number(e.target.value))}/></label>
        <div style={{background:'#0b1422',padding:14,borderRadius:10,marginTop:8}}>
          <div style={{color:'#9aabc0',fontSize:12}}>Maximum planned loss</div><div style={{fontSize:24,fontWeight:750,margin:'5px 0'}}>${riskCash.toFixed(2)}</div>
          <div style={{color:'#20d6a1',fontSize:18,fontWeight:700}}>Suggested volume: {calculatedLots.toFixed(2)} lots</div>
          <small style={{color:'#8798ad'}}>Formula: risk cash ÷ (stop pips × pip value per lot). Confirm pip value for the instrument and account currency with your broker.</small>
        </div>
      </div>
      <div style={card}>
        <h3 style={{marginTop:0}}>Add demo position exposure</h3>
        <label style={label}>Instrument<select style={field} value={symbol} onChange={e=>setSymbol(e.target.value)}>{['EURUSD','GBPUSD','USDJPY','XAUUSD','US30','BTCUSD'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label style={label}>Direction<select style={field} value={direction} onChange={e=>setDirection(e.target.value)}><option>BUY</option><option>SELL</option></select></label>
        <label style={label}>Entry price<input style={field} value={entry} onChange={e=>setEntry(e.target.value)} type="number" step="any"/></label>
        <label style={label}>Stop-loss price<input style={field} value={stop} onChange={e=>setStop(e.target.value)} type="number" step="any"/></label>
        <label style={label}>Take-profit price<input style={field} value={target} onChange={e=>setTarget(e.target.value)} type="number" step="any"/></label>
        <label style={label}>Volume (lots/contracts)<input style={field} value={volume} onChange={e=>setVolume(e.target.value)} type="number" min="0.01" step="0.01"/></label>
        <button className="execute-btn" onClick={addPosition}>Add demo exposure</button>
        {notice && <p className="muted">{notice}</p>}
        <small style={{color:'#8798ad'}}>Illustrative exposure estimate only. The simple contract multiplier is not suitable for every CFD, index, metal or crypto contract.</small>
      </div>
    </div>
    <div style={{...card,marginTop:16}}>
      <div className="card-heading"><h3>Open portfolio positions</h3><button className="period-btn" onClick={()=>{setPositions([]);setNotice('Demo exposure list cleared.');}}>Clear demo list</button></div>
      <div className="table-wrap"><table><thead><tr><th>Symbol</th><th>Side</th><th>Volume</th><th>Entry</th><th>Stop</th><th>Target</th><th>Risk est.</th><th>Reward est.</th><th>R:R</th><th></th></tr></thead><tbody>
      {positions.length===0?<tr><td colSpan="10" className="empty">No demo positions added yet.</td></tr>:positions.map(p=><tr key={p.id}><td>{p.symbol}</td><td>{p.direction}</td><td>{p.volume}</td><td>{p.entry}</td><td>{p.stop}</td><td>{p.target}</td><td>${p.risk.toFixed(2)}</td><td>${p.reward.toFixed(2)}</td><td>{p.rr.toFixed(2)}R</td><td><button className="period-btn" onClick={()=>setPositions(prev=>prev.filter(x=>x.id!==p.id))}>Remove</button></td></tr>)}
      </tbody></table></div>
    </div>
    <p className="muted" style={{marginTop:12}}>Risk calculations are local demo estimates, not broker margin calculations. Daily-loss, drawdown and aggregate open-risk limits are now checked before a paper order is saved. These browser-side controls do not protect a live broker account. All account values and positions are stored in this browser only.</p>
  </div>;
}


const TIMEFRAME_MS = { '1min':60000, '5min':300000, '15min':900000, '30min':1800000, '1h':3600000, '4h':14400000 };

// Normalize provider timestamps (ISO, epoch seconds, or epoch milliseconds) and
// reject impossible/far-stale ticks before they can refresh price age or candles.
function normalizeMarketTickTimestamp(value, receivedAt = Date.now()) {
  let parsed = null;
  if (typeof value === 'number' || (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim()))) {
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric > 0) parsed = numeric < 1e12 ? numeric * 1000 : numeric;
  } else if (value != null && String(value).trim()) {
    const dateValue = Date.parse(value);
    if (Number.isFinite(dateValue)) parsed = dateValue;
  }
  if (!Number.isFinite(parsed)) parsed = receivedAt;
  if (parsed > receivedAt + 30000 || receivedAt - parsed > 10 * 60 * 1000) return null;
  return parsed;
}

function isMarketTickInOrder(previousTick, incomingTimestamp, incomingPrice) {
  if (!previousTick || !Number.isFinite(previousTick.timestamp)) return Number.isFinite(incomingTimestamp);
  if (!Number.isFinite(incomingTimestamp) || incomingTimestamp < previousTick.timestamp) return false;
  // Some feeds timestamp quotes to whole seconds; allow a changed quote within
  // that same second, but suppress exact repeated timestamp+price envelopes.
  return incomingTimestamp > previousTick.timestamp || incomingPrice !== previousTick.price;
}
function applyLiveTickToCandles(candles, price, receivedAt, timeframe) {
  if (!Array.isArray(candles) || candles.length === 0 || !Number.isFinite(price) || price <= 0) return candles;
  const interval = TIMEFRAME_MS[timeframe] || 300000;
  const tickMs = receivedAt instanceof Date ? receivedAt.getTime() : new Date(receivedAt).getTime();
  if (!Number.isFinite(tickMs)) return candles;
  const bucketMs = Math.floor(tickMs / interval) * interval;
  const latest = candles[candles.length - 1];
  const rawTime = latest.time ?? latest.datetime ?? latest.timestamp;
  const latestMs = typeof rawTime === 'number' ? (rawTime < 1e12 ? rawTime * 1000 : rawTime) : Date.parse(rawTime);
  if (!Number.isFinite(latestMs)) return candles;
  const latestBucket = Math.floor(latestMs / interval) * interval;
  const next = [...candles];
  if (bucketMs < latestBucket) return candles; // Never rewrite a later historical candle with an older tick.
  if (bucketMs === latestBucket) {
    const current = next[next.length - 1];
    next[next.length - 1] = {
      ...current,
      high: Math.max(Number(current.high), price),
      low: Math.min(Number(current.low), price),
      close: price,
      live: true
    };
    return next;
  }
  // Start a new candle only for the current interval; do not fabricate missing interval candles.
  next.push({
    time: new Date(bucketMs).toISOString(),
    open: price,
    high: price,
    low: price,
    close: price,
    volume: 0,
    live: true
  });
  return next.slice(-300);
}

// Canonicalize history to one candle per timeframe bucket, then re-apply the
// freshest selected-symbol tick so a delayed HTTP refresh cannot erase it.
function mergeHistoricalCandlesWithLiveTick(input, tick, timeframe) {
  if (!Array.isArray(input)) return [];
  const interval = TIMEFRAME_MS[timeframe] || 300000;
  const buckets = new Map();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const rawTime = raw.time ?? raw.datetime ?? raw.timestamp;
    const parsed = typeof rawTime === 'number' ? (rawTime < 1e12 ? rawTime * 1000 : rawTime) : Date.parse(rawTime);
    const open = Number(raw.open), high = Number(raw.high), low = Number(raw.low), close = Number(raw.close);
    if (!Number.isFinite(parsed) || ![open, high, low, close].every(Number.isFinite) || open <= 0 || high <= 0 || low <= 0 || close <= 0 || high < Math.max(open, close, low) || low > Math.min(open, close, high)) continue;
    const bucket = Math.floor(parsed / interval) * interval;
    const key = String(bucket);
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, { ...raw, time: new Date(bucket).toISOString(), open, high, low, close, volume: Number(raw.volume) || 0 });
    } else {
      existing.high = Math.max(existing.high, high);
      existing.low = Math.min(existing.low, low);
      existing.close = close;
      existing.volume += Number(raw.volume) || 0;
    }
  }
  let merged = [...buckets.values()].sort((a, b) => Date.parse(a.time) - Date.parse(b.time)).slice(-300);
  if (tick && Number.isFinite(Number(tick.price))) {
    const tickTime = new Date(tick.time).getTime();
    const now = Date.now();
    const tickBucket = Math.floor(tickTime / interval) * interval;
    const currentBucket = Math.floor(now / interval) * interval;
    const fresh = Number.isFinite(tickTime) && now - tickTime >= -5000 && now - tickTime <= 120000;
    if (fresh && tickBucket === currentBucket) merged = applyLiveTickToCandles(merged, Number(tick.price), new Date(tickTime), timeframe);
  }
  return merged;
}

function validateMarketCandles(input, timeframe) {
  if (!Array.isArray(input) || input.length < 60) return { ok:false, message:'At least 60 candles are required for reliable analysis.', count:Array.isArray(input)?input.length:0 };
  const interval = TIMEFRAME_MS[timeframe] || 300000;
  const candidates = [];
  let invalid = 0, outOfOrder = 0;
  let previousInputTime = null;
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') { invalid++; continue; }
    const open=Number(raw.open), high=Number(raw.high), low=Number(raw.low), close=Number(raw.close);
    if (![open,high,low,close].every(Number.isFinite) || open<=0 || high<=0 || low<=0 || close<=0 || high<Math.max(open,close,low) || low>Math.min(open,close,high)) { invalid++; continue; }
    const rawTime=raw.time ?? raw.datetime ?? raw.timestamp;
    const parsedTime=typeof rawTime==='number' ? (rawTime<1e12?rawTime*1000:rawTime) : Date.parse(rawTime);
    if (!Number.isFinite(parsedTime)) { invalid++; continue; }
    if (previousInputTime!==null && parsedTime<previousInputTime) outOfOrder++;
    previousInputTime=parsedTime;
    const bucket=Math.floor(parsedTime/interval)*interval;
    candidates.push({...raw,open,high,low,close,__timeMs:bucket,volume:Number(raw.volume)||0});
  }
  // Sort first, then collapse repeated timestamps/timeframe buckets. This safely
  // repairs provider ordering and duplicate bars rather than rejecting good data.
  candidates.sort((a,b)=>a.__timeMs-b.__timeMs);
  const byBucket = new Map();
  let duplicates = 0;
  for (const candle of candidates) {
    const key=String(candle.__timeMs);
    const existing=byBucket.get(key);
    if (!existing) byBucket.set(key,candle);
    else {
      duplicates++;
      existing.high=Math.max(existing.high,candle.high);
      existing.low=Math.min(existing.low,candle.low);
      existing.close=candle.close;
      existing.volume+=candle.volume;
    }
  }
  const clean=[...byBucket.values()].sort((a,b)=>a.__timeMs-b.__timeMs);
  let gaps=0;
  for(let i=1;i<clean.length;i++) if(clean[i].__timeMs-clean[i-1].__timeMs>interval*1.8) gaps++;
  if (invalid) return { ok:false, message:`Data quality check failed: ${invalid} invalid candles. ${duplicates} duplicate bars were removed and ${outOfOrder} out-of-order bars were sorted.`, count:clean.length, invalid, duplicates, outOfOrder, gaps };
  if (clean.length<60) return { ok:false, message:`Only ${clean.length} unique valid candles remain after duplicate removal; at least 60 are required.`, count:clean.length, invalid, duplicates, outOfOrder, gaps };
  const latest=clean[clean.length-1], ageMs=Math.max(0,Date.now()-latest.__timeMs);
  const stale=ageMs>Math.max(interval*3,15*60000);
  const normalized=clean.map(({__timeMs,...c})=>({...c,time:new Date(__timeMs).toISOString()}));
  const notes=[];
  if(duplicates) notes.push(`${duplicates} duplicate bars removed`);
  if(outOfOrder) notes.push(`${outOfOrder} out-of-order bars sorted`);
  if(gaps) notes.push(`${gaps} time gaps detected; session closures may explain some gaps`);
  const message=stale?'Latest candle is older than expected; this may be due to a closed market or delayed provider.':notes.length?`Candle history normalized: ${notes.join('; ')}.`:'Candle history passed OHLC, timestamp, ordering and uniqueness checks.';
  return { ok:true, candles:normalized, count:normalized.length, invalid, duplicates, outOfOrder, gaps, stale, ageMs, latestTime:new Date(latest.__timeMs).toISOString(), message };
}
function formatAge(ms) {
  if (!Number.isFinite(ms)) return '—';
  const mins=Math.floor(ms/60000); if(mins<1)return 'just now'; if(mins<60)return `${mins} min ago`;
  const hours=Math.floor(mins/60); if(hours<48)return `${hours} hr ${mins%60} min ago`; return `${Math.floor(hours/24)} days ago`;
}


function MarketIntelligencePanel({ candles, symbol, timeframe }) {
  const analysis = useMemo(() => {
    if (!Array.isArray(candles) || candles.length < 60) return { error: 'At least 60 valid candles are required for market intelligence.' };
    const aggregate = (factor) => {
      const groups=[];
      for(let i=0;i<candles.length;i+=factor){
        const chunk=candles.slice(i,i+factor);
        if(!chunk.length) continue;
        groups.push({time:chunk[0].time,open:Number(chunk[0].open),high:Math.max(...chunk.map(c=>Number(c.high))),low:Math.min(...chunk.map(c=>Number(c.low))),close:Number(chunk[chunk.length-1].close)});
      }
      return groups;
    };
    const horizons=[{label:`Base (${timeframe})`,factor:1},{label:`Higher (${timeframe} × 3)`,factor:3},{label:`Major (${timeframe} × 12)`,factor:12}];
    const trendRows=horizons.map(h=>{
      const data=aggregate(h.factor), closes=data.map(c=>c.close);
      if(closes.length<30) return {...h,trend:'INSUFFICIENT',detail:`${closes.length} aggregated candles`};
      const fast=calcEMA(closes,20), slow=calcEMA(closes,50);
      const a=fast[fast.length-1], b=slow[slow.length-1], last=closes[closes.length-1];
      const trend=a==null||b==null?'MIXED':last>a&&a>b?'BULLISH':last<a&&a<b?'BEARISH':'MIXED';
      return {...h,trend,detail:`EMA 20 ${a?.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1: symbol==='XAUUSD'?2:5) ?? '—'} · EMA 50 ${b?.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1: symbol==='XAUUSD'?2:5) ?? '—'}`};
    });
    const closes=candles.map(c=>Number(c.close)), last=closes[closes.length-1];
    const rsiSeries=calcRSI(closes,14), rsi=rsiSeries[rsiSeries.length-1];
    const adxSeries=calcADX(candles,14), adx=adxSeries[adxSeries.length-1];
    const atrSeries=calcATR(candles,14).filter(Number.isFinite), atr=atrSeries[atrSeries.length-1];
    const atrBase=atrSeries.slice(-50), atrMedian=[...atrBase].sort((a,b)=>a-b)[Math.floor(atrBase.length/2)];
    const volatility=atr&&atrMedian?(atr>atrMedian*1.35?'ELEVATED':atr<atrMedian*0.7?'LOW':'NORMAL'):'UNAVAILABLE';
    const momentumRaw=closes.length>11?(last/closes[closes.length-11]-1)*100:0;
    const momentumScore=Math.max(-100,Math.min(100,Math.round((rsi==null?0:(rsi-50)*1.5)+(momentumRaw*8))));
    const momentum=momentumScore>=25?'BULLISH':momentumScore<=-25?'BEARISH':'NEUTRAL';
    const trendAgreement=trendRows.filter(x=>x.trend!=='INSUFFICIENT');
    const bull=trendAgreement.filter(x=>x.trend==='BULLISH').length, bear=trendAgreement.filter(x=>x.trend==='BEARISH').length;
    const aligned=bull===trendAgreement.length?'BULLISH':bear===trendAgreement.length?'BEARISH':'MIXED';
    const regime=adx==null?'UNAVAILABLE':adx>=25?'TRENDING':adx<18?'RANGING':'TRANSITIONAL';
    const levels=detectSupportResistance(candles.slice(-180));
    const nearestSupport=levels.filter(x=>x.type==='Support'&&x.price<last).sort((a,b)=>b.price-a.price)[0];
    const nearestResistance=levels.filter(x=>x.type==='Resistance'&&x.price>last).sort((a,b)=>a.price-b.price)[0];
    return {trendRows,aligned,bull,bear,momentum,momentumScore,rsi,adx,atr,volatility,regime,nearestSupport,nearestResistance,last};
  },[candles,symbol,timeframe]);
  if(analysis.error) return <div className="card" style={{marginTop:18}}><h3>Advanced Market Intelligence</h3><p className="muted">{analysis.error}</p></div>;
  const color=v=>v==='BULLISH'?'#21d6a0':v==='BEARISH'?'#fb7185':'#fbbf24';
  return <div className="card" style={{marginTop:18,borderColor:'#31516b'}}>
    <div className="card-heading"><div><h3>Advanced Market Intelligence</h3><div className="muted">Multi-horizon trend, market regime, momentum, volatility and nearby price zones.</div></div><span className="tag">RULES-BASED</span></div>
    <div className="stats-grid" style={{marginTop:12}}>
      <div><div className="stat-label">Trend alignment</div><div className="stat-value" style={{color:color(analysis.aligned)}}>{analysis.aligned}</div><div className="muted">{analysis.bull} bullish · {analysis.bear} bearish horizons</div></div>
      <div><div className="stat-label">Market regime</div><div className="stat-value">{analysis.regime}</div><div className="muted">ADX(14): {analysis.adx==null?'—':analysis.adx.toFixed(1)}</div></div>
      <div><div className="stat-label">Momentum</div><div className="stat-value" style={{color:color(analysis.momentum)}}>{analysis.momentum}</div><div className="muted">Score: {analysis.momentumScore} · RSI: {analysis.rsi==null?'—':analysis.rsi.toFixed(1)}</div></div>
      <div><div className="stat-label">Volatility</div><div className="stat-value">{analysis.volatility}</div><div className="muted">ATR(14): {analysis.atr==null?'—':analysis.atr.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1:symbol==='XAUUSD'?2:5)}</div></div>
    </div>
    <div className="card-heading" style={{marginTop:18}}><h3>Multi-horizon trend confirmation</h3><span className="muted">Aggregated from the currently loaded candle series</span></div>
    <div className="table-wrap"><table><thead><tr><th>Horizon</th><th>Trend</th><th>Moving average context</th></tr></thead><tbody>{analysis.trendRows.map(row=><tr key={row.label}><td>{row.label}</td><td style={{color:color(row.trend)}}>{row.trend}</td><td>{row.detail}</td></tr>)}</tbody></table></div>
    <div className="stats-grid" style={{marginTop:14}}>
      <div><div className="stat-label">Nearest support zone</div><div className="stat-value" style={{fontSize:18}}>{analysis.nearestSupport?analysis.nearestSupport.price.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1:symbol==='XAUUSD'?2:5):'Not detected'}</div><div className="muted">Repeated swing-low area</div></div>
      <div><div className="stat-label">Nearest resistance zone</div><div className="stat-value" style={{fontSize:18}}>{analysis.nearestResistance?analysis.nearestResistance.price.toFixed(symbol==='USDJPY'?3:symbol==='BTCUSD'?1:symbol==='XAUUSD'?2:5):'Not detected'}</div><div className="muted">Repeated swing-high area</div></div>
    </div>
    <p className="muted" style={{fontSize:11,lineHeight:1.6,marginTop:12}}>Higher horizons are aggregated from the same downloaded base-timeframe candles; they are not independently fetched provider timeframes. Regime and volatility labels are transparent heuristics, not forecasts or trade signals. Confirm price action, spreads, session conditions and risk before making decisions.</p>
  </div>;
}



function OrderFlowLiquidityPage({ candles = [], selectedMarket, timeframe }) {
  const analysis = useMemo(() => analyzeAdvancedMarket(candles), [candles]);
  const fmt = value => Number.isFinite(value) ? value.toLocaleString(undefined, { maximumFractionDigits: 5 }) : '—';
  const status = item => item?.available ? 'CALCULATED' : 'DATA REQUIRED';
  const rows = [
    ['Cumulative Volume Delta', analysis.orderFlow.cvd.available ? fmt(analysis.orderFlow.cvd.value) : 'Unavailable', analysis.orderFlow.cvd.note],
    ['Order Book Imbalance', analysis.orderFlow.obi.available ? `${(analysis.orderFlow.obi.imbalance*100).toFixed(1)}%` : 'Unavailable', analysis.orderFlow.obi.note || 'Requires live bid/ask depth snapshot.'],
    ['Anchored VWAP', analysis.liquidity.avwap.available ? fmt(analysis.liquidity.avwap.value) : 'Unavailable', analysis.liquidity.avwap.note],
    ['Volume Profile POC', analysis.liquidity.profile.available ? fmt(analysis.liquidity.profile.poc) : 'Unavailable', analysis.liquidity.profile.note],
    ['Value Area High / Low', analysis.liquidity.profile.available ? `${fmt(analysis.liquidity.profile.vah)} / ${fmt(analysis.liquidity.profile.val)}` : 'Unavailable', 'Approximate candle-volume value area; not exchange-level profile.'],
    ['Liquidity Heatmap', analysis.liquidity.heatmap.available ? `${analysis.liquidity.heatmap.bins.length} price bins` : 'Unavailable', analysis.liquidity.heatmap.note],
    ['Iceberg Detection', 'Data required', analysis.orderFlow.iceberg.status],
    ['Spoofing Detection', 'Data required', analysis.orderFlow.spoofing.status],
    ['Open Interest + Price', 'Data required', analysis.derivatives.openInterest.status],
    ['Funding Rates', 'Data required', analysis.derivatives.funding.status],
    ['Basis Spread', 'Data required', analysis.derivatives.basis.status],
    ['Options GEX / Vanna / Charm', 'Data required', analysis.derivatives.optionsGreeks.status],
    ['Statistical Volume Anomalies', `${analysis.statistical.anomalies.events.length} flagged`, analysis.statistical.anomalies.note]
  ];
  return <>
    <div className="welcome"><div><h1>Order Flow & Liquidity Intelligence</h1><div className="muted">Step 1 consolidated analytics · {selectedMarket} · {timeframe}</div></div><div className="demo-badge">● ANALYTICS ONLY</div></div>
    <div className="card"><div className="card-heading"><h3>Live feature readiness</h3><span className="tag">{candles.length} loaded candles</span></div><p className="muted">Candle-derived indicators are shown as clearly marked proxies. Real order-book, exchange aggressor volume, derivatives and options data are not inferred or fabricated when their feeds are absent.</p>
      <div className="stats-grid"><div><div className="stat-label">CVD proxy</div><div className="stat-value">{fmt(analysis.orderFlow.cvd.value)}</div><div className="muted">Candle direction × volume</div></div><div><div className="stat-label">Anchored VWAP</div><div className="stat-value">{fmt(analysis.liquidity.avwap.value)}</div><div className="muted">Loaded series start anchor</div></div><div><div className="stat-label">Volume POC proxy</div><div className="stat-value">{fmt(analysis.liquidity.profile.poc)}</div><div className="muted">Typical-price bin profile</div></div><div><div className="stat-label">Volume anomaly flags</div><div className="stat-value">{analysis.statistical.anomalies.events.length}</div><div className="muted">Heuristic scanner</div></div></div>
    </div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Step 1 capability report</h3><span className="muted">Calculated vs. source-data dependent</span></div><div className="table-wrap"><table><thead><tr><th>Feature</th><th>Result / Status</th><th>Source and limitation</th></tr></thead><tbody>{rows.map(([name,value,note])=><tr key={name}><td>{name}</td><td><span className="tag">{value}</span></td><td className="muted">{note}</td></tr>)}</tbody></table></div></div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Recent volume anomaly scan</h3><span className="tag">HEURISTIC · NOT A TRADE SIGNAL</span></div><div className="table-wrap"><table><thead><tr><th>Bar</th><th>Time</th><th>Pattern</th><th>Volume Z-score</th><th>Price direction</th></tr></thead><tbody>{analysis.statistical.anomalies.events.slice(-30).reverse().map(e=><tr key={`${e.index}-${e.type}`}><td>{e.index}</td><td>{e.time ?? '—'}</td><td>{e.type}</td><td>{e.volumeZScore.toFixed(2)}</td><td>{e.priceDirection}</td></tr>)}{!analysis.statistical.anomalies.events.length&&<tr><td colSpan="5" className="empty">No volume anomaly flags in the loaded candle sample.</td></tr>}</tbody></table></div><p className="muted">Iceberg and spoof detection need granular order-book event history. Funding, OI, basis and options Greeks need relevant market-specific feeds. This release reports these as data-required instead of simulating them.</p></div>
  </>;
}



function Step2SignalRiskPage({ candles = [], selectedMarket, timeframe }) {
  const regime = useMemo(() => detectMarketRegime(candles), [candles]);
  const divergence = useMemo(() => scanPriceVolumeDivergence(candles), [candles]);
  const atr = useMemo(() => {
    const valid = candles.slice(-14).filter(c => Number.isFinite(Number(c.high)) && Number.isFinite(Number(c.low)) && Number.isFinite(Number(c.close)));
    if (valid.length < 2) return null;
    const tr = valid.map((c,i)=>Math.max(Number(c.high)-Number(c.low), i ? Math.abs(Number(c.high)-Number(valid[i-1].close)) : 0, i ? Math.abs(Number(c.low)-Number(valid[i-1].close)) : 0));
    return tr.reduce((a,b)=>a+b,0)/tr.length;
  }, [candles]);
  const [equity,setEquity] = useState('10000');
  const [riskPct,setRiskPct] = useState('1');
  const [entry,setEntry] = useState('');
  const [stop,setStop] = useState('');
  const [pointValue,setPointValue] = useState('1');
  const sizing = useMemo(()=>calculateATRPositionSize({equity,riskPct,entry,stop,atr,pointValue}),[equity,riskPct,entry,stop,atr,pointValue]);
  const last = candles.at(-1) || {};
  const price = Number(last.close ?? last.c);
  const slippage = useMemo(()=>estimateSlippage({price,spread:last.spread??0,atr,orderSize:sizing.valid?sizing.size:0}),[price,last.spread,atr,sizing]);
  const fmt = v => Number.isFinite(Number(v)) ? Number(v).toLocaleString(undefined,{maximumFractionDigits:5}) : '—';
  return <>
    <div className="welcome"><div><h1>Signal Confluence & Risk Upgrade</h1><div className="muted">{selectedMarket} · {timeframe} · Step 2 analytics and advisory controls</div></div><div className="demo-badge">● ANALYSIS ONLY</div></div>
    <div className="dashboard-grid">
      <div className="card"><div className="card-heading"><h3>Market regime</h3><span className="tag">RULE-BASED</span></div><div className="stat-value">{regime.regime}</div><div className="muted">Trend: {regime.trend} · Volatility: {regime.volatility} · Confidence proxy: {regime.confidence}%</div><p className="muted">{regime.note}</p></div>
      <div className="card"><div className="card-heading"><h3>Price / volume divergence</h3><span className="tag">CANDLE PROXY</span></div><div className="stat-value">{divergence.signal}</div><div className="muted">Price change: {fmt(divergence.priceChange)} · Volume change: {fmt(divergence.volumeChange)}</div><p className="muted">{divergence.note}</p></div>
      <div className="card"><div className="card-heading"><h3>ATR-based position sizing</h3><span className="tag">ESTIMATE</span></div><div className="form-grid"><div className="field"><label>Equity</label><input type="number" value={equity} onChange={e=>setEquity(e.target.value)}/></div><div className="field"><label>Risk %</label><input type="number" min="0.1" max="10" step="0.1" value={riskPct} onChange={e=>setRiskPct(e.target.value)}/></div><div className="field"><label>Entry price</label><input type="number" value={entry} onChange={e=>setEntry(e.target.value)} placeholder={fmt(price)}/></div><div className="field"><label>Stop price (optional if ATR available)</label><input type="number" value={stop} onChange={e=>setStop(e.target.value)}/></div><div className="field"><label>Point / contract value</label><input type="number" min="0.0001" value={pointValue} onChange={e=>setPointValue(e.target.value)}/></div></div><div className="stats-grid" style={{marginTop:12}}><div><div className="stat-label">ATR(14) proxy</div><div className="stat-value">{fmt(atr)}</div></div><div><div className="stat-label">Estimated size</div><div className="stat-value">{sizing.valid?fmt(sizing.size):'—'}</div></div><div><div className="stat-label">Risk cash</div><div className="stat-value">{sizing.valid?fmt(sizing.riskCash):'—'}</div></div></div><p className="muted">{sizing.valid?sizing.note:sizing.reason}</p></div>
      <div className="card"><div className="card-heading"><h3>Slippage & catalyst diagnostics</h3><span className="tag">ESTIMATOR</span></div><div className="signal"><span>Estimated slippage</span><strong>{slippage.available?fmt(slippage.estimatedSlippageBps)+' bps':'—'}</strong></div><div className="muted">Spread: {fmt(slippage.spreadBps)} bps · Volatility: {fmt(slippage.volatilityBps)} bps</div><p className="muted">{slippage.note}</p><p className="muted">News catalyst NLP helper is available in the module for incoming headlines; this panel does not claim live news has been analyzed.</p></div>
    </div>
    <div className="card" style={{marginTop:16}}><h3>Operational safety</h3><p className="muted">This update adds analytical helpers and advisory sizing only. It does not enable automated/live execution, guarantee sub-second feed delivery, or create a broker-side risk rejection. Multi-timeframe alignment, historical expectancy, correlation alerts, MFE/MAE journaling, provider failover and webhook strategy evaluation are exposed as reusable module functions for integration with the corresponding data streams.</p></div>
  </>;
}


function MarketWatchAlerts({ markets, selectedMarket, onSelectMarket }) {
  const [watchlist, setWatchlist] = useState([]);
  const [watchlistId, setWatchlistId] = useState(null);
  const [watchlistLoading, setWatchlistLoading] = useState(true);
  const [watchlistSync, setWatchlistSync] = useState('loading');
  const [alerts, setAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsSync, setAlertsSync] = useState('loading');
  const alertRequests = useRef(new Set());
  const [newSymbol,setNewSymbol]=useState(selectedMarket||'EURUSD');
  const [condition,setCondition]=useState('above');
  const [target,setTarget]=useState('');
  const [notice,setNotice]=useState('');
  const [permission,setPermission]=useState(typeof Notification==='undefined'?'unsupported':Notification.permission);
  const priceFor = symbol => { const m=markets.find(x=>x.symbol===symbol); const n=Number(m?.price); return m?.live&&Number.isFinite(n)&&n>0?n:null; };
  const watchlistApi = async (path, options = {}) => {
    const response = await fetch(path, { credentials: 'include', ...options });
    let result = {};
    try { result = await response.json(); } catch {}
    if (!response.ok || result.ok === false) throw new Error(result.error || `Watchlist request failed (${response.status}).`);
    return result;
  };
  const alertsApi = async (path, options = {}) => {
    const response = await fetch(path, { credentials: 'include', ...options });
    let result = {};
    try { result = await response.json(); } catch {}
    if (!response.ok || result.ok === false) throw new Error(result.error || `Price alert request failed (${response.status}).`);
    return result;
  };
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await alertsApi('/api/price-alerts');
        let serverAlerts = Array.isArray(result.alerts) ? result.alerts : [];
        const localAlerts = (() => { try { const value=JSON.parse(localStorage.getItem('tradelab_price_alerts_v1')||'[]'); return Array.isArray(value)?value:[]; } catch { return []; } })();
        const migrationKey = 'tradelab_price_alerts_cloud_migrated_v1';
        if (localAlerts.length && localStorage.getItem(migrationKey) !== 'true') {
          let migrationComplete = true;
          const knownIds = new Set(serverAlerts.map(item => String(item.id)));
          for (const alert of localAlerts.slice(0,100)) {
            if (knownIds.has(String(alert.id))) continue;
            try {
              const saved = await alertsApi('/api/price-alerts', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ id:alert.id, symbol:alert.symbol, condition:alert.condition, target:alert.target, referencePrice:alert.referencePrice, lastPrice:alert.lastPrice, enabled:alert.enabled !== false, triggeredAt:alert.triggeredAt || null, createdAt:alert.createdAt || new Date().toISOString() }) });
              if (saved.alert) { serverAlerts.push(saved.alert); knownIds.add(String(saved.alert.id)); }
              else migrationComplete = false;
            } catch (migrationError) { migrationComplete = false; console.warn('Price alert migration skipped:', migrationError); }
          }
          if (migrationComplete) localStorage.setItem(migrationKey,'true');
          const refreshed = await alertsApi('/api/price-alerts');
          serverAlerts = Array.isArray(refreshed.alerts) ? refreshed.alerts : serverAlerts;
        } else if (!localAlerts.length && localStorage.getItem(migrationKey) !== 'true') {
          localStorage.setItem(migrationKey,'true');
        }
        if (!cancelled) { setAlerts(serverAlerts); setAlertsSync('synced'); }
      } catch (error) {
        console.error('Cloud price alerts unavailable:', error);
        if (!cancelled) {
          try { const saved=JSON.parse(localStorage.getItem('tradelab_price_alerts_v1')||'[]'); setAlerts(Array.isArray(saved)?saved:[]); } catch { setAlerts([]); }
          setAlertsSync('offline'); setNotice(`Cloud price alerts unavailable: ${error.message}. Local alert data is retained.`);
        }
      } finally { if (!cancelled) setAlertsLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = (() => { try { const value = JSON.parse(localStorage.getItem('tradelab_watchlist_v1') || 'null'); return Array.isArray(value) ? value : ['EURUSD','GBPUSD','XAUUSD']; } catch { return ['EURUSD','GBPUSD','XAUUSD']; } })();
        const result = await watchlistApi('/api/watchlists');
        let lists = result.watchlists || [];
        let active = lists[0];
        if (!active) {
          const created = await watchlistApi('/api/watchlists', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'My Watchlist' }) });
          active = created.watchlist;
        }
        if (!active?.id) throw new Error('The server did not return a valid watchlist.');
        let symbolsResult = await watchlistApi(`/api/watchlists/${encodeURIComponent(active.id)}/symbols`);
        let symbols = (symbolsResult.symbols || []).map(item => typeof item === 'string' ? item : item.symbol).filter(Boolean);
        // One-time migration: preserve the browser's existing symbols when the server list is empty.
        if (symbols.length === 0 && saved.length) {
          for (const symbol of [...new Set(saved)].slice(0, 30)) {
            try { await watchlistApi(`/api/watchlists/${encodeURIComponent(active.id)}/symbols`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbol }) }); } catch (migrationError) { console.warn('Watchlist migration skipped:', symbol, migrationError); }
          }
          symbolsResult = await watchlistApi(`/api/watchlists/${encodeURIComponent(active.id)}/symbols`);
          symbols = (symbolsResult.symbols || []).map(item => typeof item === 'string' ? item : item.symbol).filter(Boolean);
        }
        if (!cancelled) { setWatchlistId(active.id); setWatchlist(symbols); setWatchlistSync('synced'); }
      } catch (error) {
        console.error('Watchlist cloud load failed:', error);
        if (!cancelled) {
          try { const saved = JSON.parse(localStorage.getItem('tradelab_watchlist_v1') || 'null'); setWatchlist(Array.isArray(saved) ? saved : ['EURUSD','GBPUSD','XAUUSD']); } catch { setWatchlist(['EURUSD','GBPUSD','XAUUSD']); }
          setWatchlistSync('offline'); setNotice(`Cloud watchlist unavailable: ${error.message}. Existing browser data is retained.`);
        }
      } finally { if (!cancelled) setWatchlistLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);
  useEffect(()=>{try { localStorage.setItem('tradelab_watchlist_v1',JSON.stringify(watchlist)); } catch {}},[watchlist]);
  useEffect(()=>{try { localStorage.setItem('tradelab_price_alerts_v1',JSON.stringify(alerts)); } catch {}},[alerts]);
  useEffect(()=>{
    if (alertsSync !== 'synced') return;
    for (const alert of alerts) {
      if (!alert.enabled || alert.triggeredAt || alertRequests.current.has(String(alert.id))) continue;
      const price = priceFor(alert.symbol);
      if (price === null) continue;
      const baseline = Number(alert.referencePrice);
      const targetValue = Number(alert.target);
      const hit = alert.condition === 'above' ? price >= targetValue : alert.condition === 'below' ? price <= targetValue : Number.isFinite(baseline) && baseline > 0 && Math.abs((price-baseline)/baseline*100) >= targetValue;
      if (!hit) {
        if (Number(alert.lastPrice) !== price) {
          alertRequests.current.add(String(alert.id));
          alertsApi(`/api/price-alerts/${encodeURIComponent(alert.id)}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({lastPrice:price})})
            .then(({alert:updated})=>{ if(updated) setAlerts(previous=>previous.map(item=>String(item.id)===String(updated.id)?updated:item)); })
            .catch(error=>console.warn('Could not update alert quote:',error))
            .finally(()=>alertRequests.current.delete(String(alert.id)));
        }
        continue;
      }
      alertRequests.current.add(String(alert.id));
      alertsApi(`/api/price-alerts/${encodeURIComponent(alert.id)}/trigger`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({price})})
        .then(({alert:updated})=>{
          if (!updated) return;
          setAlerts(previous=>previous.map(item=>String(item.id)===String(updated.id)?updated:item));
          if (typeof Notification!=='undefined' && Notification.permission==='granted') {
            try { new Notification(`TradeLab price alert · ${updated.symbol}`,{body:`${updated.condition==='move'?'Move threshold reached':updated.condition==='above'?'Price reached or exceeded':'Price reached or fell below'} ${updated.target}${updated.condition==='move'?'%':` · Current ${price}`}.`}); } catch {}
          }
        })
        .catch(error=>console.error('Price alert trigger could not be saved:',error))
        .finally(()=>alertRequests.current.delete(String(alert.id)));
    }
  },[markets,alerts,alertsSync]);
  const addWatch=async(symbol)=>{
    if (watchlist.includes(symbol)) return;
    if (!watchlistId) { setNotice('Cloud watchlist is not connected. Your existing local list is unchanged.'); return; }
    try {
      await watchlistApi(`/api/watchlists/${encodeURIComponent(watchlistId)}/symbols`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbol }) });
      setWatchlist(v=>v.includes(symbol)?v:[...v,symbol]); setWatchlistSync('synced'); setNotice(`${symbol} added to your cloud watchlist.`);
    } catch(error) { setNotice(`Could not save ${symbol}: ${error.message}`); }
  };
  const removeWatch=async(symbol)=>{
    if (!watchlistId) { setNotice('Cloud watchlist is not connected; no server changes were made.'); return; }
    try {
      await watchlistApi(`/api/watchlists/${encodeURIComponent(watchlistId)}/symbols/${encodeURIComponent(symbol)}`, { method: 'DELETE' });
      setWatchlist(v=>v.filter(item=>item!==symbol)); setWatchlistSync('synced'); setNotice(`${symbol} removed from your cloud watchlist.`);
    } catch(error) { setNotice(`Could not remove ${symbol}: ${error.message}`); }
  };
  const addAlert=async()=>{
    const value=Number(target),price=priceFor(newSymbol);
    if(!Number.isFinite(value)||value<=0){setNotice('Enter a target greater than zero.');return;}
    if(condition==='move'&&(!price||price<=0)){setNotice('A confirmed live price is required to set a percentage-move baseline.');return;}
    const payload={symbol:newSymbol,condition,target:value,referencePrice:condition==='move'?price:null,lastPrice:price,enabled:true};
    try {
      const result=await alertsApi('/api/price-alerts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      if(!result.alert) throw new Error('The server did not return the saved alert.');
      setAlerts(v=>[result.alert,...v.filter(item=>String(item.id)!==String(result.alert.id))].slice(0,100));
      setAlertsSync('synced');void addWatch(newSymbol);setTarget('');setNotice('Price alert saved to your account.');
    } catch(error) { setAlertsSync('offline');setNotice(`Could not save alert to your account: ${error.message}. Existing alerts remain available locally.`); }
  };
  const enableNotifications=async()=>{
    if(typeof Notification==='undefined'){setNotice('Browser notifications are not supported here.');return;}
    try { const result=await Notification.requestPermission();setPermission(result);setNotice(result==='granted'?'Browser notifications enabled.':'Browser notifications were not enabled; in-app alert history remains active.'); }
    catch {setNotice('Could not request browser notification permission.');}
  };
  const fmt=(symbol,value)=>value==null?'—':Number(value).toLocaleString(undefined,{maximumFractionDigits:symbol==='USDJPY'?3:symbol==='XAUUSD'||symbol==='BTCUSD'||symbol==='US30'?2:5});
  return <>
    <div className="welcome"><div><h1>Market Watchlist & Price Alerts</h1><div className="muted">Track selected instruments and monitor price levels using confirmed quotes received by this browser.</div></div><div className="demo-badge">● {watchlistSync === 'synced' ? 'CLOUD WATCHLIST SYNCED' : watchlistSync === 'loading' ? 'CONNECTING WATCHLIST' : 'LOCAL WATCHLIST FALLBACK'} · {alertsSync==='synced'?'CLOUD ALERTS SYNCED':alertsSync==='loading'?'CONNECTING ALERTS':'LOCAL ALERT FALLBACK'}</div></div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">Watchlist instruments</div><div className="stat-value">{watchlist.length}</div><div className="muted">{watchlistSync === 'synced' ? 'Synced to your account' : 'Browser copy retained'}</div></div>
      <div className="card"><div className="stat-label">Active alerts</div><div className="stat-value">{alerts.filter(a=>a.enabled&&!a.triggeredAt).length}</div><div className="muted">Waiting for a qualifying quote</div></div>
      <div className="card"><div className="stat-label">Triggered alerts</div><div className="stat-value">{alerts.filter(a=>!!a.triggeredAt).length}</div><div className="muted">{alertsSync==='synced'?'Stored in your account':'Stored in browser fallback'}</div></div>
      <div className="card"><div className="stat-label">Browser notifications</div><div className="stat-value" style={{fontSize:18}}>{permission==='granted'?'Enabled':permission==='unsupported'?'Unsupported':permission==='denied'?'Blocked':'Not enabled'}</div><button className="period-btn" style={{marginTop:8}} onClick={enableNotifications}>Enable notifications</button></div>
    </div>
    <div className="bottom-grid" style={{marginTop:16}}>
      <div className="card"><div className="card-heading"><div><h3><Star size={16} style={{verticalAlign:'middle'}}/> My Watchlist</h3><div className="muted">Select an instrument to open its Market Analysis.</div></div></div>
        <div className="field"><label>Add instrument</label><div style={{display:'flex',gap:8}}><select value={newSymbol} onChange={e=>setNewSymbol(e.target.value)}>{markets.map(m=><option key={m.symbol} value={m.symbol}>{m.symbol} · {m.name}</option>)}</select><button className="period-btn" onClick={()=>void addWatch(newSymbol)}><Plus size={15}/> Add</button></div></div>
        <div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Latest quote</th><th>Data status</th><th>Actions</th></tr></thead><tbody>{watchlistLoading?<tr><td colSpan="4" className="empty">Loading your cloud watchlist…</td></tr>:watchlist.length===0?<tr><td colSpan="4" className="empty">Your watchlist is empty.</td></tr>:watchlist.map(symbol=>{const m=markets.find(x=>x.symbol===symbol);return <tr key={symbol}><td><strong>{symbol}</strong><div className="muted">{m?.name||'Instrument'}</div></td><td>{m?.live?fmt(symbol,m.price):'—'}</td><td><span className="tag" style={{background:m?.live?'#153c36':'#3a2d20',color:m?.live?'#21d6a0':'#f0b66a'}}>{m?.live?'LIVE QUOTE':'WAITING / UNAVAILABLE'}</span></td><td><div style={{display:'flex',gap:6}}><button className="period-btn" onClick={()=>onSelectMarket(symbol)}>Analyse</button><button className="period-btn" title="Remove from watchlist" onClick={()=>void removeWatch(symbol)}><X size={14}/></button></div></td></tr>;})}</tbody></table></div>
      </div>
      <div className="card"><div className="card-heading"><div><h3><Bell size={16} style={{verticalAlign:'middle'}}/> Create Price Alert</h3><div className="muted">Alerts are evaluated when the app receives an updated quote.</div></div></div>
        <div className="field"><label>Instrument</label><select value={newSymbol} onChange={e=>setNewSymbol(e.target.value)}>{markets.map(m=><option key={m.symbol} value={m.symbol}>{m.symbol}</option>)}</select></div>
        <div className="field"><label>Alert condition</label><select value={condition} onChange={e=>setCondition(e.target.value)}><option value="above">Price reaches / rises above</option><option value="below">Price reaches / falls below</option><option value="move">Absolute percentage move from current quote</option></select></div>
        <div className="field"><label>{condition==='move'?'Move threshold (%)':'Target price'}</label><input type="number" min="0.00001" step="any" placeholder={condition==='move'?'e.g. 1.0':'Enter target price'} value={target} onChange={e=>setTarget(e.target.value)}/></div>
        {condition==='move'&&<div className="muted" style={{marginBottom:10}}>Baseline: {priceFor(newSymbol)?fmt(newSymbol,priceFor(newSymbol)):'Waiting for a confirmed live quote'}; alert triggers on an absolute move in either direction.</div>}
        <button className="execute-btn" onClick={addAlert}>Save price alert</button>
        {notice&&<p className="muted" role="status">{notice}</p>}
      </div>
    </div>
    <div className="card" style={{marginTop:16}}><div className="card-heading"><div><h3>Alert Monitor & History</h3><div className="muted">Triggered alerts remain in history until you remove them.</div></div><button className="period-btn" onClick={async()=>{try{await alertsApi('/api/price-alerts/triggered',{method:'DELETE'});setAlerts(v=>v.filter(a=>!a.triggeredAt));setNotice('Triggered alert history cleared from your account.');}catch(e){setNotice(`Could not clear alert history: ${e.message}`);}}}>Clear triggered history</button></div>
      <div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Condition</th><th>Threshold</th><th>Latest quote</th><th>Status</th><th>Triggered</th><th>Action</th></tr></thead><tbody>{alertsLoading?<tr><td colSpan="7" className="empty">Loading your account price alerts…</td></tr>:alerts.length===0?<tr><td colSpan="7" className="empty">No price alerts configured.</td></tr>:alerts.map(a=><tr key={a.id}><td>{a.symbol}</td><td>{a.condition==='above'?'Price above':a.condition==='below'?'Price below':'Absolute move'}</td><td>{a.condition==='move'?`${a.target}%` :fmt(a.symbol,a.target)}</td><td>{fmt(a.symbol,priceFor(a.symbol)??a.lastPrice)}</td><td><span className="tag" style={{background:a.triggeredAt?'#3b2630':a.enabled?'#153c36':'#26364e',color:a.triggeredAt?'#ff8da1':a.enabled?'#21d6a0':'#aab5c5'}}>{a.triggeredAt?'TRIGGERED':a.enabled?'ACTIVE':'PAUSED'}</span></td><td>{a.triggeredAt?new Date(a.triggeredAt).toLocaleString():'—'}</td><td><div style={{display:'flex',gap:5}}>{!a.triggeredAt&&<button className="period-btn" onClick={async()=>{try{const result=await alertsApi(`/api/price-alerts/${encodeURIComponent(a.id)}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled:!a.enabled})});if(result.alert)setAlerts(v=>v.map(x=>String(x.id)===String(a.id)?result.alert:x));}catch(e){setNotice(`Could not update alert: ${e.message}`);}}}>{a.enabled?'Pause':'Resume'}</button>}<button className="period-btn" onClick={async()=>{try{await alertsApi(`/api/price-alerts/${encodeURIComponent(a.id)}`,{method:'DELETE'});setAlerts(v=>v.filter(x=>String(x.id)!==String(a.id)));}catch(e){setNotice(`Could not delete alert: ${e.message}`);}}}><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div>
      <p className="muted" style={{fontSize:11,lineHeight:1.6,marginTop:12}}>Important: quote checks use the platform's existing periodic market-data refresh, not a continuous tick stream. Alerts only evaluate while TradeLab is open and the relevant instrument is being refreshed; browser notifications depend on permission and browser support. Watchlists sync to your account when connected. Price-alert rules and trigger history sync to your account; quote evaluation still runs while this browser is open. No orders are placed when an alert triggers.</p>
    </div>
  </>;
}


function EconomicCalendarPage({ selectedMarket }) {
  const [events,setEvents]=useState(()=>{
    try { const saved=JSON.parse(localStorage.getItem('tradelab_economic_events_v1')||'[]'); return Array.isArray(saved)?saved:[]; }
    catch { return []; }
  });
  const [title,setTitle]=useState('');
  const [currency,setCurrency]=useState('USD');
  const [impact,setImpact]=useState('High');
  const [eventTime,setEventTime]=useState('');
  const [forecast,setForecast]=useState('');
  const [previous,setPrevious]=useState('');
  const [actual,setActual]=useState('');
  const [filterImpact,setFilterImpact]=useState('All');
  const [filterCurrency,setFilterCurrency]=useState('All');
  const [showPast,setShowPast]=useState(false);
  const [notice,setNotice]=useState('');
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{try{localStorage.setItem('tradelab_economic_events_v1',JSON.stringify(events));}catch{}},[events]);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer);},[]);
  const exposureMap={EUR:['EURUSD'],GBP:['GBPUSD'],JPY:['USDJPY'],USD:['EURUSD','GBPUSD','USDJPY','XAUUSD','US30','BTCUSD'],AUD:['AUDUSD'],NZD:['NZDUSD'],CAD:['USDCAD'],CHF:['USDCHF'],CNY:['XAUUSD','BTCUSD']};
  const exposureFor=ccy=>[...new Set([...(exposureMap[ccy]||[]),...(ccy==='USD'?[]:exposureMap.USD.filter(x=>x==='XAUUSD'||x==='US30'||x==='BTCUSD'))])];
  const addEvent=()=>{
    if(!title.trim()||!eventTime){setNotice('Enter an event name and scheduled date/time.');return;}
    const ts=new Date(eventTime).getTime();
    if(!Number.isFinite(ts)){setNotice('The event date/time is invalid.');return;}
    setEvents(old=>[{id:`${Date.now()}-${Math.random().toString(16).slice(2)}`,title:title.trim(),currency,impact,eventTime:new Date(ts).toISOString(),forecast:forecast.trim(),previous:previous.trim(),actual:actual.trim(),createdAt:new Date().toISOString()},...old].slice(0,250));
    setTitle('');setForecast('');setPrevious('');setActual('');setNotice('Event saved on this browser.');
  };
  const updateActual=(id,value)=>setEvents(old=>old.map(e=>e.id===id?{...e,actual:value}:e));
  const fmtDate=iso=>new Date(iso).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const countdown=iso=>{const diff=new Date(iso).getTime()-now;if(diff<0)return `Released ${Math.floor(-diff/60000)} min ago`;const days=Math.floor(diff/86400000),hours=Math.floor(diff%86400000/3600000),mins=Math.floor(diff%3600000/60000);return days?`${days}d ${hours}h`:hours?`${hours}h ${mins}m`:`${mins}m`};
  const sorted=[...events].sort((a,b)=>new Date(a.eventTime)-new Date(b.eventTime));
  const filtered=sorted.filter(e=>(filterImpact==='All'||e.impact===filterImpact)&&(filterCurrency==='All'||e.currency===filterCurrency)&&(showPast||new Date(e.eventTime).getTime()>=now-86400000));
  const upcoming=events.filter(e=>new Date(e.eventTime).getTime()>=now).length;
  const highUpcoming=events.filter(e=>e.impact==='High'&&new Date(e.eventTime).getTime()>=now).length;
  const activeRisk=events.filter(e=>{const t=new Date(e.eventTime).getTime();return e.impact==='High'&&now>=t-3600000&&now<=t+1800000;});
  const impactColor=v=>v==='High'?'#fb7185':v==='Medium'?'#fbbf24':'#21d6a0';
  const marketExposure=exposureFor(currency);
  return <>
    <div className="welcome"><div><h1>Economic Calendar & Event Risk</h1><div className="muted">Schedule macroeconomic releases, monitor countdowns and review currency exposure before trading.</div></div><div className="demo-badge">● EVENT RISK MONITOR</div></div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">Upcoming events</div><div className="stat-value">{upcoming}</div><div className="muted">Your saved schedule</div></div>
      <div className="card"><div className="stat-label">Upcoming high-impact</div><div className="stat-value" style={{color:'#fb7185'}}>{highUpcoming}</div><div className="muted">Events marked high impact</div></div>
      <div className="card"><div className="stat-label">Active high-impact windows</div><div className="stat-value" style={{color:activeRisk.length?'#fb7185':'#21d6a0'}}>{activeRisk.length}</div><div className="muted">1 hour before to 30 min after release</div></div>
      <div className="card"><div className="stat-label">Selected instrument</div><div className="stat-value" style={{fontSize:19}}>{selectedMarket}</div><div className="muted">Event exposure is indicative</div></div>
    </div>
    {activeRisk.length>0&&<div className="card" role="alert" style={{marginTop:16,borderColor:'#fb7185'}}><h3 className="negative">High-impact event risk window</h3>{activeRisk.map(e=><p key={e.id} style={{margin:'7px 0'}}><strong>{e.currency} · {e.title}</strong> — {fmtDate(e.eventTime)}. Consider wider spreads, slippage and volatility; review exposure before placing trades.</p>)}</div>}
    <div className="bottom-grid" style={{marginTop:16}}>
      <div className="card"><div className="card-heading"><div><h3><CalendarDays size={16} style={{verticalAlign:'middle'}}/> Add economic event</h3><div className="muted">Enter a verified release from your preferred economic-calendar source.</div></div></div>
        <div className="field"><label>Event name</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. US CPI year-over-year" maxLength={100}/></div>
        <div className="order-grid"><div className="field"><label>Currency / economy</label><select value={currency} onChange={e=>setCurrency(e.target.value)}>{['USD','EUR','GBP','JPY','AUD','NZD','CAD','CHF','CNY'].map(v=><option key={v}>{v}</option>)}</select></div><div className="field"><label>Impact level</label><select value={impact} onChange={e=>setImpact(e.target.value)}><option>High</option><option>Medium</option><option>Low</option></select></div></div>
        <div className="field"><label>Scheduled release time (your device local time)</label><input type="datetime-local" value={eventTime} onChange={e=>setEventTime(e.target.value)}/></div>
        <div className="order-grid"><div className="field"><label>Forecast (optional)</label><input value={forecast} onChange={e=>setForecast(e.target.value)} placeholder="Forecast"/></div><div className="field"><label>Previous (optional)</label><input value={previous} onChange={e=>setPrevious(e.target.value)} placeholder="Previous"/></div></div>
        <button className="execute-btn" onClick={addEvent}>Save calendar event</button>{notice&&<p className="muted" role="status">{notice}</p>}
      </div>
      <div className="card"><div className="card-heading"><div><h3>Currency exposure guide</h3><div className="muted">Indicative instruments that may react to the selected economy's data.</div></div><span className="tag">REFERENCE</span></div>
        <div className="signal"><span>Selected market</span><strong>{selectedMarket}</strong></div>
        <div className="signal"><span>Event currency</span><strong>{currency}</strong></div>
        <div style={{display:'flex',gap:7,flexWrap:'wrap',marginTop:12}}>{marketExposure.map(x=><span className="tag" key={x}>{x}</span>)}</div>
        <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Exposure is a simplified currency mapping, not a measured correlation. USD releases can affect several markets; the direction and magnitude depend on expectations, positioning and broader conditions.</p>
      </div>
    </div>
    <div className="card" style={{marginTop:16}}><div className="card-heading"><div><h3>Event schedule</h3><div className="muted">Countdowns update every 30 seconds. Times are displayed in your browser's local timezone.</div></div><span className="tag">{filtered.length} EVENTS</span></div>
      <div className="order-grid" style={{alignItems:'end'}}><div className="field"><label>Impact filter</label><select value={filterImpact} onChange={e=>setFilterImpact(e.target.value)}>{['All','High','Medium','Low'].map(v=><option key={v}>{v}</option>)}</select></div><div className="field"><label>Currency filter</label><select value={filterCurrency} onChange={e=>setFilterCurrency(e.target.value)}>{['All','USD','EUR','GBP','JPY','AUD','NZD','CAD','CHF','CNY'].map(v=><option key={v}>{v}</option>)}</select></div><label style={{display:'flex',gap:8,alignItems:'center',marginBottom:14}}><input type="checkbox" checked={showPast} onChange={e=>setShowPast(e.target.checked)}/> Include events from the last 24 hours</label></div>
      <div className="table-wrap"><table><thead><tr><th>Release</th><th>Currency</th><th>Impact</th><th>Scheduled time</th><th>Countdown</th><th>Forecast</th><th>Previous</th><th>Actual</th><th>Exposure</th><th>Action</th></tr></thead><tbody>{filtered.length===0?<tr><td colSpan="10" className="empty">No matching events. Add verified events above; no live economic-calendar feed is connected yet.</td></tr>:filtered.map(e=>{const t=new Date(e.eventTime).getTime(),windowRisk=e.impact==='High'&&now>=t-3600000&&now<=t+1800000;return <tr key={e.id}><td><strong>{e.title}</strong></td><td>{e.currency}</td><td><span className="tag" style={{color:impactColor(e.impact)}}>{e.impact.toUpperCase()}</span></td><td>{fmtDate(e.eventTime)}</td><td style={{color:windowRisk?'#fb7185':'inherit'}}>{countdown(e.eventTime)}</td><td>{e.forecast||'—'}</td><td>{e.previous||'—'}</td><td><input aria-label={`Actual result for ${e.title}`} value={e.actual||''} onChange={ev=>updateActual(e.id,ev.target.value)} placeholder="Enter actual" style={{minWidth:90,width:110}}/></td><td>{exposureFor(e.currency).join(', ')||'—'}</td><td><button className="period-btn" onClick={()=>setEvents(old=>old.filter(x=>x.id!==e.id))}><Trash2 size={14}/></button></td></tr>;})}</tbody></table></div>
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:12}}>Data-source status: manual schedule only. This module does not fetch or verify release dates, consensus forecasts or actual results from a provider. Confirm every event and timezone against a trusted economic calendar before use. Events are stored locally on this device. High-impact warnings are advisory and do not block trades or place orders.</p>
    </div>
  </>;
}

function NewsSentimentPage({ selectedMarket }) {
  const STORE_KEY = 'tradelab_news_sentiment_v1';
  const [items, setItems] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); return Array.isArray(saved) ? saved : []; }
    catch { return []; }
  });
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [symbol, setSymbol] = useState(selectedMarket || 'EURUSD');
  const [category, setCategory] = useState('Macro');
  const [notes, setNotes] = useState('');
  const [filter, setFilter] = useState('All');
  useEffect(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(items)); } catch {} }, [items]);
  const scoreText = text => {
    const positive = ['beats','beat','growth','strong','surge','rise','rises','gain','gains','bullish','upgrade','higher','positive','inflow','easing','cuts'];
    const negative = ['miss','misses','weak','fall','falls','drop','drops','bearish','downgrade','lower','negative','outflow','war','crisis','hike','inflation'];
    const words = String(text || '').toLowerCase().match(/[a-z]+/g) || [];
    const pos = words.filter(w => positive.includes(w)).length;
    const neg = words.filter(w => negative.includes(w)).length;
    const score = pos + neg ? Math.round(100 * (pos - neg) / (pos + neg)) : 0;
    return { score, label: score > 15 ? 'Positive' : score < -15 ? 'Negative' : 'Neutral' };
  };
  const addItem = e => {
    e.preventDefault();
    if (!title.trim()) return;
    const sentiment = scoreText(`${title} ${notes}`);
    setItems(old => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`, title: title.trim(), source: source.trim() || 'Unspecified', symbol, category, notes: notes.trim(), createdAt: new Date().toISOString(), ...sentiment }, ...old]);
    setTitle(''); setSource(''); setNotes('');
  };
  const visible = items.filter(x => filter === 'All' || x.label === filter).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
  const counts = ['Positive','Neutral','Negative'].map(label => ({ label, count: items.filter(x=>x.label===label).length }));
  const related = items.filter(x => x.symbol === selectedMarket);
  return <>
    <div className="welcome"><div><h1>News & Sentiment Intelligence</h1><div className="muted">Capture market headlines, assess keyword sentiment and review instrument-specific news context.</div></div><div className="demo-badge">● MANUAL RESEARCH WORKSPACE</div></div>
    <div className="stats-grid" style={{marginBottom:18}}>{counts.map(c=><div className="card stat-card" key={c.label}><div className="muted">{c.label} headlines</div><div className="stat-value">{c.count}</div></div>)}<div className="card stat-card"><div className="muted">{selectedMarket} coverage</div><div className="stat-value">{related.length}</div></div></div>
    <div className="card" style={{marginBottom:18}}><div className="card-heading"><h3>Add a verified headline</h3><span className="muted">Saved on this device</span></div>
      <form onSubmit={addItem} className="form-grid">
        <div className="field" style={{gridColumn:'1 / -1'}}><label>Headline / event summary</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Enter the headline exactly as reported" required maxLength={240}/></div>
        <div className="field"><label>Source</label><input value={source} onChange={e=>setSource(e.target.value)} placeholder="Publisher or source name" maxLength={100}/></div>
        <div className="field"><label>Instrument</label><select value={symbol} onChange={e=>setSymbol(e.target.value)}>{['EURUSD','GBPUSD','USDJPY','XAUUSD','US30','BTCUSD','AUDUSD','USDCAD','NZDUSD','ALL MARKETS'].map(v=><option key={v}>{v}</option>)}</select></div>
        <div className="field"><label>Category</label><select value={category} onChange={e=>setCategory(e.target.value)}>{['Macro','Central bank','Geopolitics','Earnings','Commodities','Crypto','Other'].map(v=><option key={v}>{v}</option>)}</select></div>
        <div className="field" style={{gridColumn:'1 / -1'}}><label>Additional context (optional)</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add relevant details or your own context" rows="3" maxLength={1000}/></div>
        <div><button className="primary-btn" type="submit" disabled={!title.trim()}><Plus size={15}/> Add headline</button></div>
      </form>
    </div>
    <div className="card"><div className="card-heading"><h3>Headline monitor</h3><div className="field"><select value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Positive','Neutral','Negative'].map(v=><option key={v}>{v}</option>)}</select></div></div>
      {visible.length===0 ? <div className="empty">No headlines match this filter. Add a verified headline to begin your research log.</div> : <div className="table-wrap"><table><thead><tr><th>Headline</th><th>Source</th><th>Instrument</th><th>Category</th><th>Sentiment</th><th>Score</th><th>Captured</th><th>Action</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td style={{minWidth:220}}><strong>{x.title}</strong>{x.notes&&<div className="muted" style={{fontSize:11,marginTop:4}}>{x.notes}</div>}</td><td>{x.source}</td><td>{x.symbol}</td><td>{x.category}</td><td><span className="tag" style={{color:x.label==='Positive'?'#20d6a1':x.label==='Negative'?'#fb7185':'#fbbf24'}}>{x.label}</span></td><td>{x.score>0?'+':''}{x.score}</td><td>{new Date(x.createdAt).toLocaleString()}</td><td><button className="period-btn" onClick={()=>setItems(old=>old.filter(y=>y.id!==x.id))} aria-label="Delete headline"><Trash2 size={14}/></button></td></tr>)}</tbody></table></div>}
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:12}}>Sentiment is a transparent keyword heuristic applied to the headline and notes; it is not an AI model, verified market-impact assessment or trading signal. This page does not fetch live news. Verify the source, publication time and facts independently. Headlines are stored in this browser only.</p>
    </div>
  </>;
}


function TradePlannerPage({ selectedMarket }) {
  const KEY = 'tradelab_trade_plans_v1';
  const [symbol, setSymbol] = useState(selectedMarket || 'EURUSD');
  const [direction, setDirection] = useState('BUY');
  const [balance, setBalance] = useState('10000');
  const [riskPct, setRiskPct] = useState('1');
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');
  const [tickSize, setTickSize] = useState('0.0001');
  const [tickValue, setTickValue] = useState('10');
  const [contractSize, setContractSize] = useState('100000');
  const [plans, setPlans] = useState(() => { try { const v=JSON.parse(localStorage.getItem(KEY)||'[]'); return Array.isArray(v)?v:[]; } catch { return []; } });
  const [scannerDraft, setScannerDraft] = useState(null);
  const [journalMessage, setJournalMessage] = useState('');
  useEffect(() => {
    const loadDraft = () => {
      try {
        const draft = JSON.parse(localStorage.getItem('tradelab_scanner_plan_draft_v1') || 'null');
        if (!draft || !draft.symbol || !Number.isFinite(Number(draft.entry)) || !Number.isFinite(Number(draft.atr))) return;
        const side = String(draft.signal || '').includes('SELL') ? 'SELL' : 'BUY';
        const entryPrice = Number(draft.entry), atrValue = Number(draft.atr);
        const stopPrice = side === 'BUY' ? entryPrice - 1.5 * atrValue : entryPrice + 1.5 * atrValue;
        const targetPrice = side === 'BUY' ? entryPrice + 3 * atrValue : entryPrice - 3 * atrValue;
        setSymbol(draft.symbol); setDirection(side); setEntry(String(entryPrice)); setStop(String(stopPrice)); setTarget(String(targetPrice));
        setScannerDraft({ ...draft, stop: stopPrice, target: targetPrice, loadedAt: new Date().toISOString() });
        localStorage.removeItem('tradelab_scanner_plan_draft_v1');
      } catch {}
    };
    loadDraft();
    window.addEventListener('storage', loadDraft);
    window.addEventListener('tradelab-scanner-plan', loadDraft);
    return () => { window.removeEventListener('storage', loadDraft); window.removeEventListener('tradelab-scanner-plan', loadDraft); };
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(plans)); } catch {} }, [plans]);
  const n = v => Number(v);
  const valid = [balance,riskPct,entry,stop,target,tickSize,tickValue,contractSize].every(v=>v!==''&&Number.isFinite(n(v))) && n(balance)>0 && n(riskPct)>0 && n(riskPct)<=100 && n(tickSize)>0 && n(tickValue)>0 && n(contractSize)>0 && n(entry)!==n(stop);
  const distance = valid ? Math.abs(n(entry)-n(stop)) : 0;
  const riskCash = valid ? n(balance)*n(riskPct)/100 : 0;
  const riskPerLot = valid ? distance/n(tickSize)*n(tickValue) : 0;
  const lots = riskPerLot>0 ? riskCash/riskPerLot : 0;
  const rr = valid && distance>0 ? (direction==='BUY' ? (n(target)-n(entry))/distance : (n(entry)-n(target))/distance) : 0;
  const targetCash = rr>0 ? riskCash*rr : 0;
  const savePlan = () => { if(!valid || lots<=0 || rr<=0) return; setPlans(old=>[{id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,symbol,direction,balance:n(balance),riskPct:n(riskPct),entry:n(entry),stop:n(stop),target:n(target),tickSize:n(tickSize),tickValue:n(tickValue),contractSize:n(contractSize),lots,rr,createdAt:new Date().toISOString()},...old].slice(0,50)); setJournalMessage('Trade plan saved. You can send it to the Trade Journal when ready.'); };
  const sendPlanToJournal = plan => {
    try {
      const journalKey = 'tradelab_trade_journal_v1';
      const existing = JSON.parse(localStorage.getItem(journalKey) || '[]');
      if (!Array.isArray(existing)) throw new Error('Invalid journal data');
      const journalId = `planner-${plan.id}`;
      if (existing.some(item => item.id === journalId || item.sourcePlanId === plan.id)) { setJournalMessage(`${plan.symbol} plan is already in the Trade Journal.`); return; }
      const item = { id: journalId, sourcePlanId: plan.id, symbol: plan.symbol, direction: plan.direction, entry: Number(plan.entry), units: Number(plan.lots) * Number(plan.contractSize), setup: 'Trade Planner', notes: `Planned stop-loss: ${plan.stop}; take-profit: ${plan.target}; planned risk: ${(Number(plan.balance) * Number(plan.riskPct) / 100).toFixed(2)}; reward-to-risk: ${Number(plan.rr).toFixed(2)}R.`, tags: 'planner,planned', entryReason: 'Transferred from a saved Trade Planner setup.', emotion: 'Calm / disciplined', mistake: false, lesson: '', exitReason: '', status: 'OPEN', openedAt: new Date().toISOString(), closedAt: null, exit: null, pnl: null };
      localStorage.setItem(journalKey, JSON.stringify([item, ...existing]));
      setJournalMessage(`${plan.symbol} ${plan.direction} plan added to the Trade Journal as an open entry.`);
    } catch (error) { setJournalMessage('Could not transfer this plan. Check browser storage and try again.'); }
  };
  const fields = [
    ['Account balance',balance,setBalance],['Risk per trade (%)',riskPct,setRiskPct],['Entry price',entry,setEntry],['Stop-loss price',stop,setStop],['Take-profit price',target,setTarget],['Tick size',tickSize,setTickSize],['Tick value per standard lot',tickValue,setTickValue],['Contract size (units per lot)',contractSize,setContractSize]
  ];
  return <>
    <div className="welcome"><div><h1>Trade Planner & Position Sizing</h1><div className="muted">Calculate risk-based position size, stop distance and reward-to-risk before placing a trade.</div></div><div className="demo-badge">● PLANNING TOOL · NO ORDERS</div></div>
    {scannerDraft && <div className="card" style={{marginBottom:16,borderColor:'#20d6a1'}}><strong style={{color:'#20d6a1'}}>Scanner setup imported: {scannerDraft.symbol} · {scannerDraft.signal}</strong><p className="muted" style={{margin:'7px 0 0',lineHeight:1.6}}>Entry is the latest scanned candle close. Suggested stop is 1.5 × ATR and target is 3 × ATR (2R). These are editable planning levels, not validated broker prices. Confirm the current quote, spread and instrument specifications before saving.</p></div>}
    <div className="card" style={{marginBottom:18}}><div className="card-heading"><h3>Trade parameters</h3><span className="muted">Use instrument-specific contract and tick specifications from your broker.</span></div>
      <div className="form-grid"><div className="field"><label>Instrument</label><select value={symbol} onChange={e=>setSymbol(e.target.value)}>{['EURUSD','GBPUSD','USDJPY','XAUUSD','US30','BTCUSD','AUDUSD','USDCAD','NZDUSD'].map(v=><option key={v}>{v}</option>)}</select></div><div className="field"><label>Direction</label><select value={direction} onChange={e=>setDirection(e.target.value)}><option>BUY</option><option>SELL</option></select></div>
      {fields.map(([label,value,setter])=><div className="field" key={label}><label>{label}</label><input type="number" step="any" min="0" value={value} onChange={e=>setter(e.target.value)} placeholder="Enter value"/></div>)}</div>
      <p className="muted" style={{fontSize:11,lineHeight:1.6}}>Tick value is the cash value of one tick for one standard lot in your account currency. Confirm tick size, tick value and contract size for the selected instrument with your broker. Defaults are illustrative and are not universal.</p>
    </div>
    <div className="stats-grid" style={{marginBottom:18}}>{[['Cash risk',valid?riskCash.toFixed(2):'—'],['Position size (lots)',lots>0&&Number.isFinite(lots)?lots.toFixed(3):'—'],['Reward / risk',rr>0?`${rr.toFixed(2)}R`:'Invalid target'],['Potential target amount',targetCash>0?targetCash.toFixed(2):'—']].map(([label,value])=><div className="card stat-card" key={label}><div className="muted">{label}</div><div className="stat-value">{value}</div></div>)}</div>
    <div className="card" style={{marginBottom:18}}><div className="card-heading"><h3>Calculation checks</h3><span className="tag">{valid&&lots>0&&rr>0?'READY TO REVIEW':'CHECK INPUTS'}</span></div><div className="signal"><span>Stop distance</span><strong>{valid?distance.toFixed(6):'—'}</strong></div><div className="signal"><span>Cash risk per standard lot</span><strong>{riskPerLot>0?riskPerLot.toFixed(2):'—'}</strong></div><div className="signal"><span>Estimated units</span><strong>{lots>0?(lots*n(contractSize)).toFixed(0):'—'}</strong></div><div className="signal"><span>Target direction check</span><strong style={{color:rr>0?'#20d6a1':'#fb7185'}}>{rr>0?'Valid':'Target must be beyond entry in trade direction'}</strong></div><button className="primary-btn" style={{marginTop:14}} onClick={savePlan} disabled={!valid||lots<=0||rr<=0}><Plus size={15}/> Save trade plan</button></div>
    <div className="card"><div className="card-heading"><h3>Saved trade plans</h3><span className="tag">{plans.length} SAVED</span></div>{journalMessage && <p className="muted" role="status" style={{fontSize:12,margin:'8px 0'}}>{journalMessage}</p>}{plans.length===0?<div className="empty">No saved plans yet. Complete the parameters and save a plan for later review.</div>:<div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Side</th><th>Entry</th><th>Stop</th><th>Target</th><th>Risk</th><th>Lots</th><th>R:R</th><th>Saved</th><th>Journal</th><th></th></tr></thead><tbody>{plans.map(p=><tr key={p.id}><td>{p.symbol}</td><td>{p.direction}</td><td>{p.entry}</td><td>{p.stop}</td><td>{p.target}</td><td>{p.balance*p.riskPct/100}</td><td>{p.lots.toFixed(3)}</td><td>{p.rr.toFixed(2)}R</td><td>{new Date(p.createdAt).toLocaleString()}</td><td><button className="period-btn" onClick={()=>sendPlanToJournal(p)} title="Add this plan to Trade Journal" style={{whiteSpace:'nowrap'}}>Add to journal</button></td><td><button className="period-btn" onClick={()=>setPlans(old=>old.filter(x=>x.id!==p.id))} aria-label="Delete saved plan"><Trash2 size={14}/></button></td></tr>)}</tbody></table></div>}<p className="muted" style={{fontSize:11,lineHeight:1.6,marginTop:12}}>This is a planning estimate, not an order ticket. It excludes spread, commission, slippage, conversion-rate effects, margin requirements and broker-specific volume steps. It does not submit, modify or execute trades. Saved plans remain in this browser only.</p></div>
  </>;
}


function BillingSubscriptionPage() {
  const [status, setStatus] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadBilling() {
    setLoading(true);
    setError('');
    try {
      const [statusResponse, transactionResponse] = await Promise.all([
        fetch('/api/billing/status'),
        fetch('/api/billing/transactions?limit=10')
      ]);
      const statusData = await statusResponse.json();
      const transactionData = await transactionResponse.json();
      if (!statusResponse.ok || statusData.ok === false) throw new Error(statusData.error || 'Could not load subscription status.');
      if (!transactionResponse.ok || transactionData.ok === false) throw new Error(transactionData.error || 'Could not load payment history.');
      setStatus(statusData);
      setTransactions(Array.isArray(transactionData.transactions) ? transactionData.transactions : []);
    } catch (err) {
      setError(err.message || 'Unable to load billing information.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBilling();
    const params = new URLSearchParams(window.location.search);
    if (params.get('billing') === 'complete') {
      setMessage('Checkout returned. We are checking for the verified payment; subscription access changes only after server-side verification.');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  async function subscribe() {
    if (!consent) {
      setError('Please accept the recurring card-payment terms before continuing.');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/billing/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'card', consent: true })
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.checkoutUrl) throw new Error(data.error || data.message || 'Unable to start checkout.');
      window.location.assign(data.checkoutUrl);
    } catch (err) {
      setError(err.message || 'Unable to start Flutterwave checkout.');
      setBusy(false);
    }
  }

  async function cancelSubscription() {
    if (!status?.subscription?.id) return;
    if (!window.confirm('Cancel this subscription? If it is active, cancellation will take effect at the end of the current paid period.')) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/billing/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription_id: status.subscription.id })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Unable to cancel subscription.');
      setMessage(data.message || 'Cancellation request received.');
      await loadBilling();
    } catch (err) {
      setError(err.message || 'Unable to cancel subscription.');
    } finally {
      setBusy(false);
    }
  }

  const subscription = status?.subscription;
  const plan = status?.plan;
  const dateText = value => value ? new Date(value).toLocaleString() : '—';
  const money = (amount, currency = 'USD') => `${currency} ${Number(amount || 0).toFixed(2)}`;

  return <>
    <div className="welcome">
      <div><h1>Billing & Subscription</h1><div className="muted">Manage your TradeLab AI subscription and recurring card payments.</div></div>
      <div className="demo-badge">● SECURE CARD BILLING</div>
    </div>
    {error && <div className="card" role="alert" style={{borderColor:'#fb7185',color:'#fecdd3',marginBottom:15}}>{error}</div>}
    {message && <div className="card" role="status" style={{borderColor:'#20d6a1',color:'#a7f3d0',marginBottom:15}}>{message}</div>}
    {loading ? <div className="card empty">Loading billing information…</div> : <>
      <div className="dashboard-grid">
        <div className="card">
          <div className="card-heading"><h3>TradeLab AI Hourly</h3><span className="tag">SUBSCRIPTION PLAN</span></div>
          <div className="stat-value">{money(plan?.amount ?? 1, plan?.currency || 'USD')} <span style={{fontSize:13,fontWeight:400,color:'#8492a9'}}>/ hour</span></div>
          <p className="muted" style={{lineHeight:1.7}}>Recurring card subscription. Your first payment is collected through Flutterwave checkout. Subsequent hourly charges are handled by Flutterwave under the recurring payment authorization.</p>
          <div className="signal"><span>Payment method</span><strong>Card only</strong></div>
          <div className="signal"><span>Billing interval</span><strong>Every hour</strong></div>
          <div className="signal"><span>Payment provider</span><strong>Flutterwave</strong></div>
          <div className="signal"><span>M-Pesa STK Push</span><strong>Not enabled</strong></div>
          <div className="signal"><span>Deriv wallet deductions</span><strong>Not supported</strong></div>
        </div>
        <div className="card">
          <div className="card-heading"><h3>Current subscription</h3><span className="tag">{subscription?.status?.toUpperCase() || 'NOT SUBSCRIBED'}</span></div>
          <div className="signal"><span>Status</span><strong>{subscription?.status || 'No subscription'}</strong></div>
          <div className="signal"><span>Provider</span><strong>{subscription?.paymentProvider || '—'}</strong></div>
          <div className="signal"><span>Current period ends</span><strong>{dateText(subscription?.currentPeriodEnd)}</strong></div>
          <div className="signal"><span>Next billing date</span><strong>{dateText(subscription?.nextBillingAt)}</strong></div>
          {subscription?.cancelAtPeriodEnd ? <p className="muted">Cancellation is scheduled for the end of the current paid period.</p> : null}
          {(subscription?.status === 'active' || subscription?.status === 'pending') && !subscription?.cancelAtPeriodEnd && <button className="sell-btn" style={{marginTop:15}} disabled={busy} onClick={cancelSubscription}>Cancel subscription</button>}
          <button className="period-btn" style={{marginTop:12}} disabled={busy} onClick={loadBilling}>Refresh status</button>
        </div>
      </div>
      {(!subscription || ['cancelled','failed','expired'].includes(subscription.status)) && <div className="card" style={{marginBottom:18}}>
        <div className="card-heading"><h3>Start your subscription</h3><span className="tag">USD 1 / HOUR</span></div>
        <p className="muted" style={{lineHeight:1.7}}>You will be redirected to Flutterwave's secure checkout to authorize recurring card payments. Your subscription becomes active only after the first payment is verified by our server.</p>
        <label style={{display:'flex',alignItems:'flex-start',gap:10,color:'#cbd5e1',fontSize:12,lineHeight:1.7,margin:'18px 0'}}>
          <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} style={{marginTop:3}}/>
          I authorize TradeLab AI to initiate a USD 1 card payment and recurring USD 1 hourly charges through Flutterwave until I cancel. I understand that charges may continue automatically and that I can request cancellation from this page.
        </label>
        <button className="execute-btn" disabled={!consent || busy || !plan?.active} onClick={subscribe}>{busy ? 'Connecting to Flutterwave…' : 'Continue to secure card checkout'}</button>
        {!plan?.active && <p className="muted" style={{marginTop:10}}>The subscription plan is currently unavailable. Please contact support.</p>}
      </div>}
      <div className="card">
        <div className="card-heading"><h3>Payment history</h3><span className="muted">Latest 10 transactions</span></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Description</th><th>Amount</th><th>Status</th><th>Provider</th></tr></thead>
          <tbody>{transactions.length === 0 ? <tr><td colSpan="5" className="empty">No subscription payments recorded yet.</td></tr> : transactions.map(tx=><tr key={tx.id}><td>{dateText(tx.paidAt || tx.createdAt)}</td><td>{tx.description || 'Subscription payment'}</td><td>{money(tx.amount,tx.currency)}</td><td><span className="tag">{String(tx.status || 'unknown').toUpperCase()}</span></td><td>{tx.provider || '—'}</td></tr>)}</tbody>
        </table></div>
      </div>
    </>}
  </>;
}
/* =========================================
   HISTORICAL DATA IMPORT PAGE
========================================= */

function HistoricalDataPage() {
  const [files, setFiles] = React.useState([]);
  const [symbol, setSymbol] = React.useState("EURUSD");
  const [timeframe, setTimeframe] = React.useState("M15");
  const [progress, setProgress] = React.useState(0);
  const [status, setStatus] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [datasets, setDatasets] = React.useState([]);
  const [error, setError] = React.useState("");

  const MAX_CANDLES = 110000;
  const BATCH_SIZE = 100;
 // TradeLab AI local historical data storage
  const HISTORICAL_DB = "TradeLabAI_HistoricalData";
  const HISTORICAL_DB_VERSION = 1;

  function openHistoricalDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(
        HISTORICAL_DB,
        HISTORICAL_DB_VERSION
      );

      request.onupgradeneeded = event => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains("datasets")) {
          db.createObjectStore("datasets", {
            keyPath: "id"
          });
        }

        if (!db.objectStoreNames.contains("candles")) {
          const store = db.createObjectStore("candles", {
            keyPath: ["dataset_id", "timestamp"]
          });

          store.createIndex(
            "dataset_id",
            "dataset_id",
            { unique: false }
          );
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveLocalDataset(dataset) {
    const db = await openHistoricalDB();

    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(
          ["datasets"],
          "readwrite"
        );

        transaction.objectStore("datasets").put(dataset);

        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }

  async function saveLocalCandles(datasetId, candles) {
    const db = await openHistoricalDB();

    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(
          ["candles"],
          "readwrite"
        );

        const store = transaction.objectStore("candles");

        candles.forEach(candle => {
          store.put({
            dataset_id: datasetId,
            ...candle
          });
        });

        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }

  async function getLocalDatasets() {
    const db = await openHistoricalDB();

    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(
          ["datasets"],
          "readonly"
        );

        const request = transaction
          .objectStore("datasets")
          .getAll();

        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }
  async function api(path, options = {}) {
    const response = await fetch(path, {
      credentials: "include",
      ...options
    });

    const result = await response.json();

    if (!response.ok || result.ok === false) {
      throw new Error(result.error || "Request failed");
    }

    return result;
  }

  async function loadDatasets() {
    try {
      const result = await api("/api/historical/datasets");
      setDatasets(result.datasets || []);
    } catch (err) {
      setError(err.message);
    }
  }

  React.useEffect(() => {
    loadDatasets();
  }, []);

  function decodeFile(buffer) {
    const bytes = new Uint8Array(buffer);

    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder("utf-16le").decode(buffer);
    }

    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      return new TextDecoder("utf-16be").decode(buffer);
    }

    return new TextDecoder("utf-8").decode(buffer);
  }

  function normalizeHeader(value) {
    return String(value || "")
      .replace(/^\uFEFF/, "")
      .replace(/[<>]/g, "")
      .trim()
      .toLowerCase();
  }

 function parseMT5CSV(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    throw new Error("CSV file is empty.");
  }

  const sample = lines.slice(0, 5).join("\n");

  const delimiters = ["\t", ";", ","].sort(
    (a, b) =>
      sample.split(b).length - sample.split(a).length
  );

  const delimiter = delimiters[0];

  const firstColumns = lines[0]
    .split(delimiter)
    .map(value => value.trim());

  const hasHeader = firstColumns.some(value =>
    /date|time|open|high|low|close|volume/i.test(value.replace(/[<>]/g, ""))
  );

  let dataStart = hasHeader ? 1 : 0;

  let dateIndex = 0;
  let timeIndex = -1;
  let openIndex = 1;
  let highIndex = 2;
  let lowIndex = 3;
  let closeIndex = 4;
  let volumeIndex = 5;
  let volumeType = "tick_volume"; // Headerless MT5 exports use Tickvol as the first volume column.

  if (hasHeader) {
    const headers = firstColumns.map(value =>
      value.replace(/[<>]/g, "").trim().toLowerCase()
    );

    const findColumn = aliases =>
      headers.findIndex(header => aliases.includes(header));

    dateIndex = findColumn(["date", "datetime", "timestamp", "time"]);
    timeIndex = findColumn(["time"]);
    openIndex = findColumn(["open"]);
    highIndex = findColumn(["high"]);
    lowIndex = findColumn(["low"]);
    closeIndex = findColumn(["close"]);
    volumeIndex = findColumn(["tickvol", "tick_volume", "volume", "vol"]);
    const volumeHeader = volumeIndex >= 0 ? headers[volumeIndex] : "";
    volumeType = /tick/.test(volumeHeader) ? "tick_volume" :
      /real|exchange/.test(volumeHeader) ? "real_volume" : "unspecified";

    if (
      dateIndex < 0 ||
      openIndex < 0 ||
      highIndex < 0 ||
      lowIndex < 0 ||
      closeIndex < 0
    ) {
      throw new Error("MT5 CSV headings could not be recognised.");
    }
  }

  function parseTimestamp(dateValue, timeValue) {
    const date = String(dateValue || "").trim();
    const time = String(timeValue || "").trim();

    const combined = time
      ? `${date} ${time}`
      : date;

    const match = combined.match(
      /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?$/
    );

    if (!match) return null;

    const [, year, month, day, hour, minute, second] = match;

    const parsed = new Date(Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second || 0)
    ));

    return Number.isFinite(parsed.getTime())
      ? parsed.toISOString()
      : null;
  }

  const candles = [];
  const seen = new Set();

  for (let i = dataStart; i < lines.length; i++) {
    const columns = lines[i].split(delimiter);

    const timestamp = parseTimestamp(
      columns[dateIndex],
      timeIndex >= 0 && timeIndex !== dateIndex
        ? columns[timeIndex]
        : ""
    );

    const open = Number(columns[openIndex]);
    const high = Number(columns[highIndex]);
    const low = Number(columns[lowIndex]);
    const close = Number(columns[closeIndex]);

    const volume = volumeIndex >= 0
      ? Number(columns[volumeIndex] || 0)
      : 0;

    if (
      !timestamp ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      !Number.isFinite(volume) ||
      open <= 0 ||
      high <= 0 ||
      low <= 0 ||
      close <= 0 ||
      volume < 0 ||
      high < Math.max(open, close, low) ||
      low > Math.min(open, close, high)
    ) {
      continue;
    }

    if (seen.has(timestamp)) continue;

    seen.add(timestamp);

    candles.push({
      timestamp,
      open,
      high,
      low,
      close,
      volume,
      volumeType
    });
  }

  candles.sort(
    (a, b) =>
      new Date(a.timestamp) - new Date(b.timestamp)
  );

  if (!candles.length) {
    throw new Error("No valid MT5 candle records found.");
  }

  if (candles.length > MAX_CANDLES) {
    throw new Error(
      `Maximum ${MAX_CANDLES} candles allowed per dataset.`
    );
  }

  return candles;
}

  function inferFileDetails(fileName) {
    const name = fileName
      .split("/")
      .pop()
      .replace(/\.[^.]+$/, "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    const tfMatch = name.match(
      /(MN1|W1|D1|H4|H1|M30|M15|M5|M1)$/
    );

    const detectedTimeframe = tfMatch
      ? tfMatch[1]
      : timeframe;

    const withoutTimeframe = tfMatch
      ? name.slice(0, -tfMatch[1].length)
      : name;

    const pairMatch = withoutTimeframe.match(
      /([A-Z]{6})/
    );

    return {
      symbol: pairMatch ? pairMatch[1] : symbol,
      timeframe: detectedTimeframe
    };
  }

  async function uploadDataset(fileName, text) {
    const details = inferFileDetails(fileName);

    setStatus(`Reading ${fileName}...`);

    const candles = parseMT5CSV(text);

    setStatus(
      `Preparing ${details.symbol} ${details.timeframe}: ${candles.length.toLocaleString()} candles`
    );

    const started = await api(
      "/api/historical/import/start",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          symbol: details.symbol,
          timeframe: details.timeframe,
          fileName
        })
      }
    );

    const datasetId = started.datasetId;

    for (
      let offset = 0;
      offset < candles.length;
      offset += BATCH_SIZE
    ) {
      const batch = candles.slice(
        offset,
        offset + BATCH_SIZE
      );

      await api("/api/historical/import/chunk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          datasetId,
          candles: batch
        })
      });

      const completed = Math.min(
        offset + batch.length,
        candles.length
      );

      setProgress(
        Math.round((completed / candles.length) * 100)
      );

      setStatus(
        `Uploading ${details.symbol}: ${completed.toLocaleString()} / ${candles.length.toLocaleString()} candles`
      );
    }

    await api("/api/historical/import/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ datasetId })
    });

    setStatus(
      `${details.symbol} ${details.timeframe} imported successfully.`
    );

    return datasetId;
  }

  async function processFiles() {
    if (!files.length) {
      setError("Select at least one CSV or ZIP file.");
      return;
    }

    setBusy(true);
    setError("");
    setProgress(0);

    try {
      for (const file of files) {
        if (file.name.toLowerCase().endsWith(".zip")) {
          setStatus(`Opening ZIP archive: ${file.name}`);

          const zip = await JSZip.loadAsync(file);

          const csvFiles = Object.values(zip.files)
            .filter(entry =>
              !entry.dir &&
              entry.name.toLowerCase().endsWith(".csv")
            )
            .sort((a, b) =>
              a.name.localeCompare(b.name)
            );

          if (!csvFiles.length) {
            throw new Error(
              `No CSV files found inside ${file.name}.`
            );
          }

          for (const entry of csvFiles) {
            const fileBytes = await entry.async("uint8array");

const fileBuffer = fileBytes.buffer.slice(
  fileBytes.byteOffset,
  fileBytes.byteOffset + fileBytes.byteLength
);

const text = decodeFile(fileBuffer);

            await uploadDataset(entry.name, text);
          }

        } else if (
          file.name.toLowerCase().endsWith(".csv")
        ) {
          const buffer = await file.arrayBuffer();
          const text = decodeFile(buffer);

          await uploadDataset(file.name, text);

        } else {
          throw new Error(
            `Unsupported file: ${file.name}. Select CSV or ZIP.`
          );
        }
      }

      setStatus("All selected files imported successfully.");
      setProgress(100);

      await loadDatasets();

    } catch (err) {
      setError(err.message);
      setStatus("Import stopped.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="welcome">
        <div>
          <h1>Historical Data Import</h1>
          <div className="muted">
            Import MT5 historical candles into your TradeLab AI database.
          </div>
        </div>
        <div className="demo-badge">
          ● MT5 DATA IMPORT
        </div>
      </div>

      <div className="card">
        <h2>Upload Historical Market Data</h2>

        <p className="muted">
          Select individual MT5 CSV files or a ZIP archive
          containing multiple currency-pair CSV files.
        </p>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
          gap: 14,
          marginTop: 20
        }}>
          <label>
            <span className="muted">Default symbol</span>
            <input
              value={symbol}
              onChange={e => setSymbol(
                e.target.value.toUpperCase()
              )}
              disabled={busy}
              placeholder="EURUSD"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 7
              }}
            />
          </label>

          <label>
            <span className="muted">Default timeframe</span>
            <select
              value={timeframe}
              onChange={e => setTimeframe(e.target.value)}
              disabled={busy}
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 7
              }}
            >
              {[
                "M1", "M5", "M15", "M30",
                "H1", "H4", "D1", "W1", "MN1"
              ].map(value => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ marginTop: 22 }}>
          <input
            type="file"
            accept=".csv,.zip"
            multiple
            disabled={busy}
            onChange={e => {
              setFiles(Array.from(e.target.files || []));
              setError("");
              setProgress(0);
              setStatus("");
            }}
          />
        </div>

        {files.length > 0 && (
          <div style={{ marginTop: 15 }}>
            <strong>Selected files</strong>

            {files.map((file, index) => (
              <div key={index} className="muted" style={{
                padding: "5px 0"
              }}>
                {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 22 }}>
          <button
            className="primary-btn"
            onClick={processFiles}
            disabled={busy || !files.length}
          >
            {busy ? "Importing..." : "Start Historical Import"}
          </button>
        </div>

        {(busy || progress > 0) && (
          <div style={{ marginTop: 20 }}>
            <div style={{
              height: 10,
              background: "#263447",
              borderRadius: 10,
              overflow: "hidden"
            }}>
              <div style={{
                width: `${progress}%`,
                height: "100%",
                background: "#20d6a1",
                transition: "width 0.2s"
              }} />
            </div>

            <p className="muted">
              {progress}% complete
            </p>
          </div>
        )}

        {status && (
          <p style={{
            color: "#20d6a1",
            marginTop: 15
          }}>
            {status}
          </p>
        )}

        {error && (
          <p style={{
            color: "#ff6b6b",
            marginTop: 15
          }}>
            {error}
          </p>
        )}

        <div className="muted" style={{
          marginTop: 20,
          lineHeight: 1.7
        }}>
          Maximum: 110,000 candles per dataset.<br/>
          Supported formats: MT5 CSV and ZIP containing CSV files.<br/>
          Uploads are sent in batches of 100 candles.<br/>
          MT5 timestamps without timezone information are interpreted as UTC.
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-heading">
          <h3>Imported Historical Datasets</h3>

          <button
            onClick={loadDatasets}
            disabled={busy}
          >
            Refresh
          </button>
        </div>

        {datasets.length === 0 ? (
          <p className="muted">
            No completed historical datasets found.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse"
            }}>
              <thead>
                <tr>
                  <th align="left">Symbol</th>
                  <th align="left">Timeframe</th>
                  <th align="left">Candles</th>
                  <th align="left">First date</th>
                  <th align="left">Last date</th>
                  <th align="left">Status</th>
                </tr>
              </thead>

              <tbody>
                {datasets.map(dataset => (
                  <tr key={dataset.id}>
                    <td>{dataset.symbol}</td>
                    <td>{dataset.timeframe}</td>
                    <td>
                      {Number(
                        dataset.candle_count || 0
                      ).toLocaleString()}
                    </td>
                    <td>
                      {dataset.first_timestamp
                        ? dataset.first_timestamp.slice(0, 10)
                        : "—"}
                    </td>
                    <td>
                      {dataset.last_timestamp
                        ? dataset.last_timestamp.slice(0, 10)
                        : "—"}
                    </td>
                    <td>{dataset.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function MarketIntelligencePage({ selectedMarket, candles, timeframe }) {
  const [tab, setTab] = useState('news');
  const [news, setNews] = useState([]);
  const [events, setEvents] = useState([]);
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadNews = async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/market-intelligence/news?symbol=${encodeURIComponent(selectedMarket)}`, { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || `News request failed (${response.status})`);
      setNews(Array.isArray(data.articles) ? data.articles : []);
      setLastUpdated(data.generatedAt || new Date().toISOString());
    } catch (err) { setError(err.message || 'Unable to load market news.'); }
    finally { setLoading(false); }
  };

  const loadCalendar = async () => {
    setLoading(true); setError('');
    try {
      const from = new Date().toISOString().slice(0, 10);
      const to = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      const response = await fetch(`/api/market-intelligence/calendar?from=${from}&to=${to}`, { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || `Calendar request failed (${response.status})`);
      setEvents(Array.isArray(data.events) ? data.events : []);
      setLastUpdated(data.generatedAt || new Date().toISOString());
    } catch (err) { setError(err.message || 'Unable to load economic calendar.'); }
    finally { setLoading(false); }
  };

  const loadBrief = async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/market-intelligence/brief', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: selectedMarket, timeframe, candles })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || `Market brief failed (${response.status})`);
      setBrief(data); setLastUpdated(data.generatedAt || new Date().toISOString());
    } catch (err) { setError(err.message || 'Unable to generate market brief.'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (tab === 'news') loadNews();
    else if (tab === 'calendar') loadCalendar();
    else loadBrief();
  }, [tab, selectedMarket, timeframe, candles.length]);

  const fmtTime = value => {
    if (!value) return 'Time not supplied';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
  };
  const impactLabel = impact => { const value = String(impact ?? '').toLowerCase(); return value === '3' ? 'HIGH' : value === '2' ? 'MEDIUM' : value === '1' ? 'LOW' : value.toUpperCase() || '—'; };
  const impactStyle = impact => ({ color: ['high','3'].includes(String(impact).toLowerCase()) ? '#fb7185' : ['medium','2'].includes(String(impact).toLowerCase()) ? '#fbbf24' : '#21d6a0' });

  return <>
    <div className="welcome">
      <div><h1>Market Intelligence</h1><div className="muted">Provider-backed market headlines, macroeconomic events and quantitative candle context.</div></div>
      <div className="demo-badge">● ANALYSIS ONLY · {selectedMarket}</div>
    </div>
    <div className="card" style={{marginBottom:16}}>
      <div className="periods">
        <button className={`period-btn ${tab==='news'?'active':''}`} onClick={()=>setTab('news')}>Market News</button>
        <button className={`period-btn ${tab==='calendar'?'active':''}`} onClick={()=>setTab('calendar')}>Economic Calendar</button>
        <button className={`period-btn ${tab==='brief'?'active':''}`} onClick={()=>setTab('brief')}>Candle Intelligence</button>
        <button className="period-btn" onClick={()=>tab==='news'?loadNews():tab==='calendar'?loadCalendar():loadBrief()} disabled={loading}>Refresh</button>
      </div>
      <div className="muted" style={{marginTop:10}}>Source: {tab==='brief'?'TradeLab quantitative confluence engine':'Finnhub'} · {lastUpdated ? `Updated ${fmtTime(lastUpdated)}` : 'Not yet loaded'}</div>
    </div>
    {loading && <div className="card">Loading {tab==='news'?'market headlines':tab==='calendar'?'economic events':'candle analysis'}…</div>}
    {error && <div className="card" role="alert"><strong>Market intelligence unavailable</strong><div className="muted" style={{marginTop:6}}>{error}</div><div className="muted" style={{marginTop:6}}>Check authentication and the FINNHUB_API_KEY Worker secret for provider-backed news and calendar data.</div></div>}
    {!loading && !error && tab==='news' && <div className="card">
      <div className="card-heading"><h3>Latest market headlines</h3><span className="tag">{news.length} articles</span></div>
      {news.length===0 ? <div className="muted">The provider returned no headlines.</div> : news.map((item,index)=><article key={item.id ?? `${item.datetime}-${index}`} style={{padding:'14px 0',borderBottom:'1px solid var(--border,#263247)'}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><strong>{item.headline}</strong><span className="muted">{fmtTime(item.datetime ? item.datetime*1000 : null)}</span></div>
        <div className="muted" style={{marginTop:5}}>{item.source || 'Finnhub'} · {item.category || 'General'}{item.related ? ` · ${item.related}` : ''}</div>
        {item.summary && <p style={{margin:'8px 0'}}>{item.summary}</p>}
        {item.url && <a href={item.url} target="_blank" rel="noreferrer">Read source ↗</a>}
      </article>)}
      <div className="muted" style={{marginTop:10}}>General market headlines; relevance to {selectedMarket} may vary. News sentiment is not inferred as a trading signal.</div>
    </div>}
    {!loading && !error && tab==='calendar' && <div className="card">
      <div className="card-heading"><h3>Upcoming economic events</h3><span className="tag">{events.length} events · next 7 days</span></div>
      {events.length===0 ? <div className="muted">No events were returned for this period.</div> : <div className="table-wrap"><table><thead><tr><th>Date</th><th>Country</th><th>Event</th><th>Impact</th><th>Actual</th><th>Estimate</th><th>Previous</th></tr></thead><tbody>
        {events.map((event,index)=><tr key={`${event.date}-${event.event}-${index}`}><td>{event.date} {event.time}</td><td>{event.country}</td><td>{event.event}</td><td style={impactStyle(event.impact)}>{impactLabel(event.impact)}</td><td>{event.actual ?? '—'} {event.unit}</td><td>{event.estimate ?? '—'} {event.unit}</td><td>{event.prev ?? '—'} {event.unit}</td></tr>)}
      </tbody></table></div>}
      <div className="muted" style={{marginTop:10}}>Event times and provider data may be revised. Confirm high-impact releases with the original source.</div>
    </div>}
    {!loading && !error && tab==='brief' && <div className="card">
      <div className="card-heading"><h3>{selectedMarket} · {timeframe} quantitative brief</h3><span className="tag">{brief?.metrics?.candlesAnalyzed ?? 0} candles analyzed</span></div>
      {!brief ? <div className="muted">Waiting for candle analysis.</div> : <>
        <div className="stats-grid">
          <div className="card stat-card"><div className="muted">Directional bias</div><div className="stat-value" style={{fontSize:22}}>{brief.direction}</div></div>
          <div className="card stat-card"><div className="muted">Confluence score</div><div className="stat-value">{brief.confluenceScore}</div></div>
          <div className="card stat-card"><div className="muted">Quality score</div><div className="stat-value">{brief.quality}/100</div></div>
          <div className="card stat-card"><div className="muted">Change in sample</div><div className="stat-value">{brief.metrics?.changePercent}%</div></div>
        </div>
        <p>{brief.interpretation}</p>
        <div className="muted">Sample range: {brief.metrics?.rangeLow} – {brief.metrics?.rangeHigh} · Last close: {brief.metrics?.lastClose}</div>
        <div className="muted" style={{marginTop:10}}>{brief.riskNotice}</div>
      </>}
      {candles.length<5 && <div className="muted">At least five valid candles are required. Load sufficient market history first.</div>}
    </div>}
  </>;
}

function PaperPerformancePage() {
  const [orders, setOrders] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem('tradelab_demo_orders') || '[]'); return Array.isArray(saved) ? saved : []; }
    catch { return []; }
  });
  const [symbol, setSymbol] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [notice, setNotice] = useState('');
  const refresh = () => {
    try { const saved = JSON.parse(localStorage.getItem('tradelab_demo_orders') || '[]'); setOrders(Array.isArray(saved) ? saved : []); setNotice('Paper order history refreshed from this browser.'); }
    catch { setNotice('Paper order history could not be read.'); }
  };
  const stats = useMemo(() => buildPaperPerformance(orders, { symbol, from, to }), [orders, symbol, from, to]);
  const symbols = [...new Set(orders.map(o => String(o.symbol || '').toUpperCase()).filter(Boolean))].sort();
  const money = value => `${value < 0 ? '-' : ''}$${Math.abs(value).toFixed(2)}`;
  const pf = stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2);
  const chartW = 640, chartH = 150, values = [0, ...stats.equityCurve.map(p => p.cumulativePnl)];
  const low = Math.min(...values), high = Math.max(...values), range = high - low || 1;
  const points = values.map((v, i) => `${values.length < 2 ? chartW / 2 : 12 + i / (values.length - 1) * (chartW - 24)},${chartH - 12 - (v - low) / range * (chartH - 24)}`).join(' ');
  const input = { background:'#0b1728', border:'1px solid #2b3b52', color:'#fff', borderRadius:6, padding:9, fontSize:12 };
  const downloadCsv = (filename, content) => {
    const blob = new Blob([`\uFEFF${content}`], { type:'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = filename;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    URL.revokeObjectURL(url);
  };
  return <>
    <div className="welcome"><div><h1>Paper Trading Performance</h1><div className="muted">Performance statistics from closed paper orders recorded in this browser.</div></div><div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><span className="demo-badge">● PAPER DATA ONLY</span><button className="period-btn" onClick={refresh}>Refresh history</button><button className="period-btn" onClick={()=>downloadCsv('tradelab-paper-trades.csv',buildPaperTradesCsv(stats.trades))}>Export trades CSV</button><button className="period-btn" onClick={()=>downloadCsv('tradelab-paper-summary.csv',buildPaperSummaryCsv(stats,{symbol,from,to}))}>Export summary CSV</button></div></div>
    <div className="card" style={{marginBottom:16}}><div className="card-heading"><h3>Performance filters</h3><span className="muted">{stats.total} matching closed orders</span></div><div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'end'}}>
      <label style={{fontSize:11,color:'#9ba9bd'}}>Instrument<br/><select style={input} value={symbol} onChange={e=>setSymbol(e.target.value)}><option value="ALL">All instruments</option>{symbols.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
      <label style={{fontSize:11,color:'#9ba9bd'}}>From date<br/><input style={input} type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label style={{fontSize:11,color:'#9ba9bd'}}>To date<br/><input style={input} type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
      <button className="period-btn" onClick={()=>{setSymbol('ALL');setFrom('');setTo('');}}>Clear filters</button>
    </div>{notice && <p className="muted" role="status">{notice}</p>}</div>
    <div className="stats-grid">
      <div className="card"><div className="stat-label">Net realised P/L</div><div className={`stat-value ${stats.netPnl>=0?'positive':'negative'}`}>{money(stats.netPnl)}</div><div className="muted">{stats.total} closed orders</div></div>
      <div className="card"><div className="stat-label">Win rate</div><div className="stat-value">{stats.winRate.toFixed(1)}%</div><div className="muted">{stats.wins} wins · {stats.losses} losses · {stats.breakeven} breakeven</div></div>
      <div className="card"><div className="stat-label">Profit factor</div><div className="stat-value">{pf}</div><div className="muted">Gross profit ÷ gross loss</div></div>
      <div className="card"><div className="stat-label">Expectancy / trade</div><div className="stat-value">{money(stats.expectancy)}</div><div className="muted">Average realised result per closed order</div></div>
    </div>
    <div className="stats-grid" style={{marginTop:12}}>
      <div className="card"><div className="stat-label">Average realised R</div><div className="stat-value">{stats.averageR == null ? '—' : `${stats.averageR.toFixed(2)}R`}</div><div className="muted">{stats.rTradeCount} orders with recorded initial risk</div></div>
      <div className="card"><div className="stat-label">Current streak</div><div className="stat-value">{stats.currentStreak.type === 'NONE' ? '—' : `${stats.currentStreak.count} ${stats.currentStreak.type.toLowerCase()}${stats.currentStreak.count === 1 ? '' : 's'}`}</div><div className="muted">Most recent closed orders</div></div>
      <div className="card"><div className="stat-label">Best closed trade</div><div className="stat-value positive">{stats.bestTrade == null ? '—' : money(stats.bestTrade)}</div><div className="muted">Largest positive realised result</div></div>
      <div className="card"><div className="stat-label">Worst closed trade</div><div className="stat-value negative">{stats.worstTrade == null ? '—' : money(stats.worstTrade)}</div><div className="muted">Largest negative realised result</div></div>
    </div>
    <div className="dashboard-grid" style={{gridTemplateColumns:'minmax(0,1.5fr) minmax(260px,1fr)'}}>
      <div className="card"><div className="card-heading"><h3>Cumulative realised P/L</h3><span className="muted">Chronological closed-order sequence</span></div>{stats.total===0?<div className="empty">No closed paper orders match these filters.</div>:<svg viewBox={`0 0 ${chartW} ${chartH}`} style={{width:'100%',height:170}}><line x1="0" y1={chartH-12-(0-low)/range*(chartH-24)} x2={chartW} y2={chartH-12-(0-low)/range*(chartH-24)} stroke="#52627a" strokeDasharray="4 4"/><polyline points={points} fill="none" stroke="#20d6a1" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/></svg>}<div className="signal"><span>Maximum peak-to-trough drawdown</span><strong className={stats.maxDrawdown>0?'negative':'positive'}>{money(stats.maxDrawdown)}</strong></div></div>
      <div className="card"><div className="card-heading"><h3>Trade distribution</h3></div><div className="signal"><span>Gross profit</span><strong className="positive">{money(stats.grossProfit)}</strong></div><div className="signal"><span>Gross loss</span><strong className="negative">{money(-stats.grossLoss)}</strong></div><div className="signal"><span>Average win</span><strong>{money(stats.averageWin)}</strong></div><div className="signal"><span>Average loss</span><strong>{money(-stats.averageLoss)}</strong></div><div className="signal"><span>Closed orders</span><strong>{stats.total}</strong></div></div>
    </div>
    <div className="card" style={{marginTop:16}}><div className="card-heading"><h3>Performance by instrument</h3></div>{stats.bySymbol.length===0?<div className="empty">No instrument results available.</div>:<div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Closed orders</th><th>Wins</th><th>Losses</th><th>Win rate</th><th>Net P/L</th></tr></thead><tbody>{stats.bySymbol.map(row=><tr key={row.symbol}><td>{row.symbol}</td><td>{row.trades}</td><td>{row.wins}</td><td>{row.losses}</td><td>{row.winRate.toFixed(1)}%</td><td className={row.netPnl>=0?'positive':'negative'}>{money(row.netPnl)}</td></tr>)}</tbody></table></div>}</div>
    <div className="card" style={{marginTop:16}}><div className="card-heading"><h3>Monthly performance</h3><span className="muted">Grouped by close date (UTC)</span></div>{stats.monthly.length===0?<div className="empty">No monthly results available.</div>:<div className="table-wrap"><table><thead><tr><th>Month</th><th>Closed orders</th><th>Wins</th><th>Losses</th><th>Net P/L</th></tr></thead><tbody>{stats.monthly.map(row=><tr key={row.month}><td>{row.month}</td><td>{row.trades}</td><td>{row.wins}</td><td>{row.losses}</td><td className={row.netPnl>=0?'positive':'negative'}>{money(row.netPnl)}</td></tr>)}</tbody></table></div>}</div>
    <div className="card" style={{marginTop:16}}><div className="card-heading"><h3>Closed paper-order ledger</h3></div>{stats.trades.length===0?<div className="empty">No matching closed orders.</div>:<div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Side</th><th>Volume</th><th>Entry</th><th>Exit</th><th>Closed at</th><th>Realised P/L</th></tr></thead><tbody>{stats.trades.slice().reverse().map(o=><tr key={o.id}><td>{o.symbol}</td><td>{o.side}</td><td>{o.volume}</td><td>{o.entry}</td><td>{o.exit}</td><td>{o.closedAt?new Date(o.closedAt).toLocaleString():'—'}</td><td className={Number(o.realizedPnl)>=0?'positive':'negative'}>{money(Number(o.realizedPnl))}</td></tr>)}</tbody></table></div>}</div>
    <div className="card" style={{marginTop:16,borderColor:'#5b4520'}}><p className="muted" style={{fontSize:11,lineHeight:1.7,margin:0}}><strong style={{color:'#fbbf24'}}>Accounting limitation:</strong> These metrics summarize the illustrative realised P/L already stored on paper orders. They do not correct contract sizes, quote-currency conversion, commissions, spread, swaps, slippage or broker-specific CFD specifications. They are not broker statements, live account results or forecasts. Refresh history after making changes in the Trading Terminal.</p></div>
  </>;
}

function PaperDataBackupPage() {
  const [backup, setBackup] = useState(null);
  const [preview, setPreview] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [audit, setAudit] = useState(() => readPaperBackupAudit());
  const [health, setHealth] = useState(null);
  const logAudit = (action, details) => { recordPaperBackupAudit(action, details); setAudit(readPaperBackupAudit()); };
  const checkHealth = () => { const result = inspectPaperTradingStorage(); setHealth(result); setNotice(result.healthy ? 'Paper trading storage check passed. No structural issues or duplicate IDs were detected.' : `Storage check found ${result.issues.length} issue(s). Review the integrity report before restoring data.`); };
  const exportActivity = () => { const blob = new Blob([JSON.stringify({ exportedAt:new Date().toISOString(), retentionLimit:PAPER_BACKUP_AUDIT_LIMIT, entries:audit }, null, 2)], {type:'application/json'}); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download=`tradelab-backup-activity-${new Date().toISOString().replace(/[:.]/g,'-')}.json`; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url); };
  const clearActivity = () => { if (!window.confirm('Clear this browser’s backup activity history? Downloaded backup files will not be deleted.')) return; if (clearPaperBackupAudit()) { setAudit([]); setNotice('Backup activity history cleared. Previously downloaded backup files are unchanged.'); } else setNotice('Could not clear backup activity history.'); };
  const downloadBackup = () => {
    try {
      const data = createPaperBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tradelab-paper-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      logAudit('backup_created', {sourceVersion:data.version, records:Object.values(data.manifest.recordCounts).reduce((a,b)=>a+b,0), message:'Paper backup downloaded'});
      setNotice('Backup downloaded. Store a copy somewhere separate from this browser.');
    } catch (error) { setNotice(error.message || 'Backup could not be created.'); }
  };
  const selectBackup = async event => {
    setBackup(null); setPreview(null); setNotice('');
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setNotice('Backup exceeds the 10 MB limit.'); event.target.value = ''; return; }
    try {
      const parsed = JSON.parse(await file.text());
      const result = previewPaperRestore(parsed);
      if (!result.ok) { logAudit('validation_rejected', {message:result.reason}); setNotice(result.reason); return; }
      logAudit('validation_passed', {sourceVersion:result.sourceVersion, records:Object.values(result.counts).reduce((a,c)=>a+c.incoming,0), message:'Backup validated and previewed'});
      setBackup(parsed); setPreview(result);
      setNotice(result.migrated
        ? 'Older version 1 backup validated and migrated in memory to version 2. Review the preview before restoring; the original file is unchanged.'
        : 'Version 2 backup validated, including its integrity manifest. Review the restore preview before continuing.');
    } catch (error) { setNotice(error.message || 'Could not read the selected backup.'); }
    event.target.value = '';
  };
  const restore = () => {
    if (!backup || !preview?.ok || busy) return;
    if (!window.confirm('Merge these records into this browser? Existing records will be kept; matching IDs will not be duplicated.')) return;
    setBusy(true);
    const result = restorePaperBackup(backup);
    setBusy(false);
    if (result.ok) { logAudit('restore_succeeded', {sourceVersion:result.sourceVersion, records:Object.values(result.counts || {}).reduce((a,b)=>a+b,0), message:'Paper backup merged successfully'}); setNotice('Restore completed. Existing records were retained and duplicate records were skipped. Refresh Paper Performance or Trading Terminal to reload their displayed data.'); setBackup(null); setPreview(null); }
    else { logAudit('restore_failed', {sourceVersion:preview?.sourceVersion, message:`${result.reason} Rollback verified: ${result.rollbackVerified === true ? 'yes' : result.rollbackVerified === false ? 'no' : 'not applicable'}.`}); setNotice(`Restore failed: ${result.reason} ${result.rollbackAttempted ? (result.rollbackVerified ? 'Previous data rollback was verified.' : 'WARNING: previous data rollback could not be verified; check browser storage before continuing.') : ''}`); }
  };
  return <>
    <div className="welcome"><div><h1>Paper Trading Data Backup</h1><div className="muted">Create and restore a portable copy of browser-local paper trading records.</div></div><span className="demo-badge">● LOCAL DATA ONLY</span></div>
    <div className="dashboard-grid">
      <div className="card"><div className="card-heading"><h3>Create backup</h3><ShieldCheck size={18}/></div><p className="muted">Download a versioned JSON backup containing paper order history, automation paper trades and automation logs.</p><button className="execute-btn" onClick={downloadBackup}>Download JSON backup</button></div>
      <div className="card"><div className="card-heading"><h3>Restore backup</h3><span className="tag">Validate first</span></div><p className="muted">Choose a TradeLab AI JSON backup. The file is validated and previewed before any browser data is changed.</p><input type="file" accept=".json,application/json" onChange={selectBackup}/></div>
    </div>
    {notice && <div className="card" role="status" style={{marginTop:16}}>{notice}</div>}
    <div className="card" style={{marginTop:16}}><div className="card-heading"><h3>Backup activity history & management</h3><span className="tag">{audit.length}/{PAPER_BACKUP_AUDIT_LIMIT} · local only</span></div><div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}><button className="period-btn" onClick={exportActivity} disabled={!audit.length}>Export activity history</button><button className="period-btn" onClick={clearActivity} disabled={!audit.length}>Clear activity history</button></div>{audit.length===0?<div className="empty">No backup activity recorded yet.</div>:<div className="table-wrap"><table><thead><tr><th>Time</th><th>Activity</th><th>Source version</th><th>Records</th><th>Details</th></tr></thead><tbody>{audit.map(row=><tr key={row.id}><td>{new Date(row.at).toLocaleString()}</td><td>{row.action.replaceAll('_',' ')}</td><td>{row.sourceVersion ?? '—'}</td><td>{row.records ?? '—'}</td><td>{row.message || '—'}</td></tr>)}</tbody></table></div>}<p className="muted" style={{fontSize:11}}>Activity history is retained in this browser, capped at {PAPER_BACKUP_AUDIT_LIMIT} entries (oldest entries are pruned automatically). Export it before clearing if you need a separate record. Clearing this history does not delete JSON backup files already downloaded to your device. This is not a tamper-proof or server-side security audit log.</p></div>
    <div className="card" style={{marginTop:16}}><div className="card-heading"><h3>Paper data integrity check</h3><button className="period-btn" onClick={checkHealth}>Check local data</button></div><p className="muted">Read-only inspection of the three browser-local paper trading record stores. It does not repair, delete or modify records.</p>{health && <><div className="signal"><span>Overall status</span><strong className={health.healthy?'positive':'negative'}>{health.healthy?'HEALTHY':'ISSUES FOUND'}</strong></div><div className="signal"><span>Total records</span><strong>{health.totalRecords ?? '—'}</strong></div><div className="table-wrap"><table><thead><tr><th>Data section</th><th>Records</th><th>Storage size</th><th>Duplicate IDs</th><th>Status</th></tr></thead><tbody>{Object.entries(health.sections).map(([name,row])=><tr key={name}><td>{name}</td><td>{row.count ?? '—'}</td><td>{row.bytes.toLocaleString()} bytes</td><td>{row.duplicates ?? '—'}</td><td className={row.status==='healthy'||row.status==='empty'?'positive':'negative'}>{row.status}</td></tr>)}</tbody></table></div>{health.issues.length>0&&<ul className="muted">{health.issues.map((issue,i)=><li key={i}>{issue}</li>)}</ul>}<p className="muted" style={{fontSize:11}}>Checked {new Date(health.checkedAt).toLocaleString()}. This check detects structural problems and duplicate IDs; it cannot establish that every trade value is economically correct.</p></>}</div>
    {preview?.ok && <div className="card" style={{marginTop:16}}><div className="card-heading"><h3>Restore preview</h3><span className="tag">v{preview.sourceVersion} {preview.migrated ? '→ v2 migrated' : 'verified'} · {preview.createdAt ? new Date(preview.createdAt).toLocaleString() : 'date unavailable'}</span></div>{preview.migrated && <p className="muted">This older backup has been migrated in memory. Your selected source file will not be changed.</p>}<div className="table-wrap"><table><thead><tr><th>Record type</th><th>Current</th><th>In backup</th><th>New records</th><th>Duplicates skipped</th></tr></thead><tbody>{Object.entries(preview.counts).map(([name,c])=><tr key={name}><td>{name==='autoTrades'?'Automation paper trades':name==='autoLog'?'Automation logs':'Paper orders'}</td><td>{c.current}</td><td>{c.incoming}</td><td>{c.added}</td><td>{c.duplicates}</td></tr>)}</tbody></table></div><button className="execute-btn" style={{marginTop:14}} disabled={busy} onClick={restore}>{busy?'Restoring…':'Confirm merge and restore'}</button></div>}
    <div className="card" style={{marginTop:16,borderColor:'#5b4520'}}><strong style={{color:'#fbbf24'}}>Important backup scope</strong><p className="muted" style={{fontSize:12,lineHeight:1.7}}>This backup includes browser-local paper orders, automation paper trades and automation logs. It does not include account balances, equity, risk limits, broker credentials, market history, strategy settings or trade journal entries. Those are intentionally excluded to prevent a restore from overwriting account state or duplicating realised P/L. Keep backup files private and store them outside this browser.</p></div>
  </>;
}


function DataInfrastructureStep2Page({ candles = [], selectedMarket, timeframe }) {
  const normalized = useMemo(()=>candles.slice(-1000).map((c,i)=>normalizeIngestEvent({...c,eventId:c.time??c.timestamp??`candle-${i}`,timestamp:c.time??c.timestamp},{source:'loaded-market-candles'})).filter(x=>x.valid).map(x=>x.event),[candles]);
  const dedup = useMemo(()=>deduplicateEvents(normalized),[normalized]);
  const ordered = useMemo(()=>orderEventsByTime(dedup.events,{timestampField:'eventTime'}),[dedup]);
  const health = useMemo(()=>pipelineHealth({lastEventAt:ordered.events.at(-1)?.eventTime,lagMs:0,processed:dedup.events.length,queueDepth:0}),[ordered,dedup]);
  const series = useMemo(()=>aggregateTimeSeries(ordered.events,{timestampField:'eventTime',valueField:'close',intervalMs:60000}),[ordered]);
  const anomaly = useMemo(()=>detectSeriesAnomalies(series,{field:'avg',lookback:20}),[series]);
  const metric=defineSemanticMetric({name:'market_price_avg',expression:'AVG(close)',description:'Average candle close by selected time bucket',unit:'price'});
  const cache=cachePolicy({ttlSeconds:5,staleWhileRevalidateSeconds:20,cacheKey:`${selectedMarket}:${timeframe}:ohlc`});
  const alert=buildAlertRule({name:'Market feed freshness',metric:'eventAgeMs',operator:'>',threshold:60000,severity:'critical',channels:['in-app','email','webhook']});
  const exportDef=scheduledExport({name:`${selectedMarket} candles`,cadence:'daily',format:'csv',dataset:'market_candles'});
  const share=shareAndEmbedPolicy({resource:'market-dashboard',access:'read-only',expiresHours:24});
  const role=accessPolicy({role:'analyst'});
  const security=securityReadiness({tls:true,atRestEncryption:'platform-managed',auditLogging:false,rbac:false,secretStorage:false});
  const capacity=capacityRecommendation({eventsPerSecond:normalized.length,lagMs:0,queueDepth:0,errorRatePct:0});
  const checkpoint=createReplayCheckpoint({pipelineId:`${selectedMarket}-${timeframe}`,offset:normalized.length,sequence:normalized.length});
  const validation=normalized.length?validateSchemaRecord(normalized.at(-1),{eventId:{required:true,type:'string'},close:{type:'number'}}):{valid:false,errors:[{code:'NO_CANDLE_DATA'}]};
  return <>
    <div className="welcome"><div><h1>Data Infrastructure · Step 2</h1><div className="muted">Operational upgrades · {selectedMarket} · {timeframe}</div></div><div className={`demo-badge ${health.status==='HEALTHY'?'':'warning'}`}>● {health.status} · READINESS</div></div>
    <div className="card"><div className="card-heading"><h3>Unified ingest & pipeline quality</h3><span className="tag">{normalized.length} normalized events</span></div><div className="signal"><span>Pipeline status</span><strong>{health.status}</strong></div><div className="signal"><span>Duplicates detected</span><strong>{dedup.duplicateCount}</strong></div><div className="signal"><span>Late events</span><strong>{ordered.lateEventCount}</strong></div><div className="signal"><span>Invalid timestamps</span><strong>{ordered.invalidTimestampCount}</strong></div><div className="signal"><span>Latest event age</span><strong>{health.eventAgeMs===null?'—':`${Math.round(health.eventAgeMs/1000)}s`}</strong></div><div className="signal"><span>Schema validation</span><strong className={validation.valid?'positive':'negative'}>{validation.valid?'PASS':'CHECK'}</strong></div><p className="muted" style={{fontSize:11}}>This dashboard normalizes currently loaded market candles. It is not yet wired to a durable CDC stream, external Kafka/Kinesis/MQTT connector, persisted replay checkpoint or production dead-letter queue.</p></div>
    <div className="card"><div className="card-heading"><h3>Replay, idempotency & semantic analytics</h3><span className="tag">Advisory helpers</span></div><div className="signal"><span>Checkpoint</span><strong>{checkpoint.sequence} · {checkpoint.durable?'Durable':'Local preview'}</strong></div><div className="signal"><span>Idempotency key sample</span><strong style={{fontSize:11,overflowWrap:'anywhere'}}>{normalized[0]?idempotencyKey(normalized[0]):'No event'}</strong></div><div className="signal"><span>Semantic metric</span><strong>{metric.valid?metric.name:'Invalid'}</strong></div><div className="signal"><span>Cache policy</span><strong>{cache.ttlSeconds}s TTL · Worker cache required</strong></div><div className="signal"><span>Aggregated buckets</span><strong>{series.length}</strong></div><div className="signal"><span>Anomaly scan</span><strong>{anomaly.ready?`${anomaly.anomalies.length} flagged`:'Needs more history'}</strong></div><p className="muted" style={{fontSize:11}}>Time-series aggregation and rolling z-score anomaly checks run on the available candle sample only; they are not predictive trade signals.</p></div>
    <div className="card"><div className="card-heading"><h3>Alerts, exports, drilldown & sharing</h3><span className="tag">Configuration preview</span></div><div className="signal"><span>Alert rule</span><strong>{alert.valid?'Defined':'Invalid'} · {alert.enabled?'Enabled':'Not delivered'}</strong></div><div className="signal"><span>Scheduled export</span><strong>{exportDef.cadence} {exportDef.format.toUpperCase()} · {exportDef.enabled?'Active':'Scheduler required'}</strong></div><div className="signal"><span>Dashboard share</span><strong>{share.shareEnabled?'Active':'Signed Worker token required'}</strong></div><div className="signal"><span>Role model</span><strong>{role.role} · {role.permissions.join(', ')}</strong></div><div className="signal"><span>Security readiness</span><strong className={security.ready?'positive':'negative'}>{security.ready?'READY':security.missing.join(', ')}</strong></div><div className="signal"><span>Capacity recommendation</span><strong>{capacity.recommendation}</strong></div><p className="muted" style={{fontSize:11}}>Email/webhook/push delivery, scheduled reports, RBAC enforcement, audit logging, signed share/embed tokens, encryption verification and autoscaling require authenticated Worker/backend configuration. UI manifests do not activate those services.</p></div>
  </>;
}

function DataInfrastructureStep1Page({ candles = [], selectedMarket, timeframe }) {
  const schema = useMemo(() => discoverSchema(candles), [candles]);
  const events = useMemo(() => captureChanges(candles.slice(-20).map((c,i)=>({...c,id:c.time??c.timestamp??i})), candles.slice(-20).map((c,i)=>({...c,id:c.time??c.timestamp??i}))), [candles]);
  const windows = useMemo(() => windowEvents(candles.map((c,i)=>({...c,timestamp:c.time??c.timestamp??Date.now()+i})), {size:60,type:'tumbling'}), [candles]);
  const queue = useMemo(() => { const q=createBoundedEventQueue({maxSize:Math.max(10,candles.length)}); candles.forEach(c=>q.push(c)); return q.metrics(); }, [candles]);
  const [table,setTable]=useState('trades'), [field,setField]=useState('symbol'), [value,setValue]=useState(selectedMarket), [limit,setLimit]=useState('100');
  const query = useMemo(()=>buildParameterizedSelect({table,columns:['*'],filters:[{field,operator:'=',value}],limit},['trades','market_candles','market_events']),[table,field,value,limit]);
  const report=buildReportDefinition({name:`${selectedMarket} ${timeframe} report`,dataset:'market_events'});
  const share=createDashboardShareManifest({dashboardId:'market-infrastructure'});
  const scale=assessElasticScaling({queueDepth:queue.depth,pipelineLagMs:0,errorRatePct:0});
  const card=(title,value,note)=> <div className="card"><div className="stat-label">{title}</div><div className="stat-value" style={{fontSize:19}}>{value}</div><div className="muted">{note}</div></div>;
  return <>
    <div className="welcome"><div><h1>Data Infrastructure & Pipeline Foundations</h1><div className="muted">Step 1 · {selectedMarket} · {timeframe}</div></div><div className="demo-badge">● PIPELINE TOOLKIT</div></div>
    <div className="stats-grid">{card('Schema fields',schema.length,'Discovered from current candle sample')}{card('Stream windows',windows.length,'Local tumbling window preview')}{card('Queue depth',queue.depth,`Bounded queue · ${queue.maxSize} capacity`)}{card('Scaling signal',scale.scaleRecommended?'REVIEW':'NORMAL','Monitor only; no provisioning action')}</div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Schema discovery & evolution</h3><span className="tag">SAMPLE DATA</span></div><div className="table-wrap"><table><thead><tr><th>Field</th><th>Observed type(s)</th><th>Nullable</th><th>Mixed type</th></tr></thead><tbody>{schema.map(f=><tr key={f.name}><td>{f.name}</td><td>{f.types.join(', ')}</td><td>{f.nullable?'Yes':'No'}</td><td>{f.mixed?'Yes':'No'}</td></tr>)}</tbody></table></div><p className="muted">Schema is inferred from loaded candles only. Durable registry, version approval and migrations require a Worker/D1 service.</p></div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Parameterized SQL / visual query builder</h3><span className="tag">SAFE TEMPLATE</span></div><div className="form-grid"><label>Dataset<select value={table} onChange={e=>setTable(e.target.value)}><option>trades</option><option>market_candles</option><option>market_events</option></select></label><label>Filter field<input value={field} onChange={e=>setField(e.target.value)} /></label><label>Value<input value={value} onChange={e=>setValue(e.target.value)} /></label><label>Row limit<input type="number" min="1" max="1000" value={limit} onChange={e=>setLimit(e.target.value)} /></label></div><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{query.valid?query.sql+'\n\nBinds: '+JSON.stringify(query.binds):query.error}</pre><p className="muted">This generates a parameterized query only; browser-side SQL execution is disabled. Execute through authenticated server-side D1 APIs after validating schema and access rights.</p></div>
    <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Pipeline capabilities & service readiness</h3><span className="tag">FOUNDATIONS / NEEDS BACKEND</span></div><div className="table-wrap"><table><thead><tr><th>Capability</th><th>Current state</th><th>Safe behavior</th></tr></thead><tbody>{[['Change Data Capture','Snapshot diff helper','Emits insert/update/delete events; not database-native CDC'],['Stream windowing','Local tumbling/sliding/session helper','Late-event count included; persistent watermarks need Worker state'],['Backpressure','Bounded queue helper','Reject or drop-oldest strategy; no durable broker queue'],['Dead-letter queue','DLQ event envelope','Replayable record format; persistent storage/API still required'],['Data lineage','Validated graph helper','Builds source/transform/sink graph; instrumentation needs integration'],['Columnar analytics','Column-oriented batch conversion','In-memory representation; not Parquet or warehouse storage'],['Incremental views','Key-based merge helper','In-memory update; durable materialized views need D1 schema/jobs'],['Scheduled reports','Report definition','Disabled until authenticated scheduler is configured'],['Dashboard sharing','Read-only share manifest','Sharing disabled until signed tokens and server ACLs exist'],['Embedded analytics','Existing API surfaces','Embedding requires authenticated API scope and CORS review'],['Elastic scaling','Queue/lag monitor','Observes scale signals; Cloudflare manages platform scaling, no resource provisioning']].map(r=><tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td className="muted">{r[2]}</td></tr>)}</tbody></table></div><p className="muted">No external Kafka/Kinesis/MQTT/warehouse connectors are silently configured by this UI. Production persistence, scheduler, sharing, and query execution remain backend work.</p></div>
  </>;
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [selectedMarket, setSelectedMarket] = useState('EURUSD');
  const [markets, setMarkets] = useState(initialMarkets);
  const [marketStatus, setMarketStatus] = useState('Connecting…');
  const [streamStatus, setStreamStatus] = useState('CONNECTING');
  const [streamLastTick, setStreamLastTick] = useState(null);
  const [streamStats, setStreamStats] = useState({provider:'twelve_data', priceUpdates:0, providerMessages:0, priceAgeSeconds:null});
  const [allSymbolReliability, setAllSymbolReliability] = useState({});
  const [allSymbolStreamStatus, setAllSymbolStreamStatus] = useState('CONNECTING');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [period, setPeriod] = useState('5min');
  const [candles, setCandles] = useState([]);
  const latestLiveTickRef = useRef(null);
  const candlesRef = useRef([]);
  const selectedLastAcceptedTickMsRef = useRef(null);
  const [candleSync, setCandleSync] = useState({status:'WAITING', tickCount:0, appliedTicks:0, ignoredOlderTicks:0, lastTickAt:null, lastTickBucket:null, lastCandleBucket:null, note:'Waiting for a valid live tick and candle history.'});
  useEffect(() => { candlesRef.current = candles; }, [candles]);
  const [candleLoading, setCandleLoading] = useState(false);
  const [candleError, setCandleError] = useState('');
  const [marketDataHealth, setMarketDataHealth] = useState({status:'WAITING', message:'Waiting for market-data response.', checkedAt:null, source:'/api/market + /api/candles', quoteAgeMs:null, candleAgeMs:null, gaps:0, invalid:0, duplicates:0});
  const [lastCandleUpdated, setLastCandleUpdated] = useState(null);
  const [orderType, setOrderType] = useState('Market');
  const [direction, setDirection] = useState('BUY');
  const [lotSize, setLotSize] = useState('0.10');
  const [stopLoss, setStopLoss] = useState('100');
  const [takeProfit, setTakeProfit] = useState('200');
  const [notifications, setNotifications] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trades, setTrades] = useState([]);
  const [search, setSearch] = useState('');
  const [orderMessage, setOrderMessage] = useState('');

  const filteredMarkets = useMemo(() => markets.filter(m =>
    m.symbol.toLowerCase().includes(search.toLowerCase()) ||
    m.name.toLowerCase().includes(search.toLowerCase())
  ), [markets, search]);

  const currentMarket = markets.find(m => m.symbol === selectedMarket);

  // All-symbol market stream reliability observer. Uses batches within the Worker limit,
  // while the selected-symbol stream remains responsible for chart/candle updates.
  useEffect(() => {
    let disposed = false;
    const sockets = [];
    const reconnectTimers = [];
    const lastAcceptedTickMs = new Map();
    const reconnectDelays = [1000, 1000];
    const streamSymbols = supportedSymbols.filter(symbol => symbol !== 'US30');
    const batches = [];
    for (let i = 0; i < streamSymbols.length; i += 10) batches.push(streamSymbols.slice(i, i + 10));
    setAllSymbolStreamStatus('CONNECTING');
    setAllSymbolReliability(previous => {
      const next = {...previous};
      supportedSymbols.forEach(symbol => { next[symbol] = next[symbol] || {provider:'—', price:null, lastUpdate:null, priceUpdates:0, providerMessages:0, status:symbol==='US30'?'HTTP_POLLING':'WAITING'}; });
      return next;
    });
    const connectBatch = (batchIndex) => {
      if (disposed) return;
      const symbols = batches[batchIndex];
      const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      let socket;
      try { socket = new WebSocket(`${scheme}//${window.location.host}/api/market/stream?symbols=${encodeURIComponent(symbols.join(','))}`); }
      catch { scheduleReconnect(batchIndex); return; }
      sockets[batchIndex] = socket;
      socket.onopen = () => { if (!disposed) setAllSymbolStreamStatus('CONNECTED'); };
      socket.onmessage = event => {
        if (disposed) return;
        let message; try { message = JSON.parse(event.data); } catch { return; }
        const provider = message.provider || 'unknown';
        if (message.type === 'market_update' && message.data?.event === 'price') {
          const symbol = String(message.data.symbol || '').replaceAll('/','').toUpperCase();
          const price = Number(message.data.price);
          if (!symbols.includes(symbol) || !Number.isFinite(price) || price <= 0) return;
          const receivedMs = Date.now();
          const tickMs = normalizeMarketTickTimestamp(message.data.timestamp, receivedMs);
          if (tickMs == null || !isMarketTickInOrder(lastAcceptedTickMs.get(symbol), tickMs, price)) return;
          lastAcceptedTickMs.set(symbol, {timestamp:tickMs,price});
          const now = new Date(receivedMs);
          setAllSymbolReliability(previous => ({...previous,[symbol]:{...(previous[symbol]||{}),provider,price,lastUpdate:now,priceUpdates:(previous[symbol]?.priceUpdates||0)+1,providerMessages:previous[symbol]?.providerMessages||0,status:'LIVE'}}));
          setMarkets(previous => previous.map(m => m.symbol === symbol ? {...m,price:String(price),live:true} : m));
        } else if (message.type === 'market_update' || ['market_message','provider_message','market_error','stream_heartbeat','connected','stream_status'].includes(message.type)) {
          setAllSymbolReliability(previous => {
            const next = {...previous};
            symbols.forEach(symbol => { const row=next[symbol]||{}; next[symbol]={...row,provider:message.provider||row.provider||'—',providerMessages:(row.providerMessages||0)+1,status:message.type==='market_error'?'ERROR':row.lastUpdate?'LIVE':'CONNECTED'}; });
            return next;
          });
          if (message.type === 'market_error') setAllSymbolStreamStatus('DEGRADED');
        }
      };
      socket.onerror = () => { if (!disposed) setAllSymbolStreamStatus('DEGRADED'); };
      socket.onclose = () => { if (!disposed) { setAllSymbolStreamStatus('RECONNECTING'); scheduleReconnect(batchIndex); } };
    };
    function scheduleReconnect(index) {
      if (disposed) return;
      reconnectTimers[index] = setTimeout(() => connectBatch(index), reconnectDelays[index]);
      reconnectDelays[index] = Math.min(reconnectDelays[index]*2,30000);
    }
    batches.forEach((_,index) => connectBatch(index));
    return () => { disposed=true; reconnectTimers.forEach(clearTimeout); sockets.forEach(socket => { if(socket){socket.onopen=null;socket.onmessage=null;socket.onerror=null;socket.onclose=null;socket.close(1000,'All-symbol reliability observer unmounted');} }); };
  }, []);

  // US30 has no configured provider WebSocket mapping; keep its reliability row
  // updated independently through the existing authenticated MT5/market HTTP route.
  useEffect(() => {
    let active=true;
    const pollUS30=async()=>{try{const response=await fetch('/api/market?symbol=US30');const data=await response.json();if(!active||!response.ok||!data.ok)return;const price=Number(data.price);if(!Number.isFinite(price)||price<=0)return;const now=new Date();setAllSymbolReliability(previous=>({...previous,US30:{...(previous.US30||{}),provider:data.source||'MT5 / HTTP',price,lastUpdate:now,priceUpdates:(previous.US30?.priceUpdates||0)+1,providerMessages:(previous.US30?.providerMessages||0)+1,status:'LIVE'}}));setMarkets(previous=>previous.map(m=>m.symbol==='US30'?{...m,price:String(price),live:true}:m));}catch{}};
    pollUS30();const timer=setInterval(pollUS30,5000);return()=>{active=false;clearInterval(timer);};
  }, []);

  // Age every symbol independently; a connected socket is not proof that each symbol is ticking.
  useEffect(() => {
    const timer = setInterval(() => setAllSymbolReliability(previous => {
      const now=Date.now(), next={...previous};
      supportedSymbols.forEach(symbol => {
        const row=next[symbol]||{};
        if(symbol==='US30') { const age=row.lastUpdate?Math.floor((now-new Date(row.lastUpdate).getTime())/1000):null; next[symbol]={...row,priceAgeSeconds:age,status:age==null?'WAITING':age<=10?'LIVE':age<=45?'DELAYED':'STALE'}; return; }
        const age=row.lastUpdate?Math.floor((now-new Date(row.lastUpdate).getTime())/1000):null;
        next[symbol]={...row,priceAgeSeconds:age,status:age==null?(row.status==='ERROR'?'ERROR':'WAITING'):age<=45?'LIVE':age<=120?'DELAYED':'STALE'};
      });
      return next;
    }),5000);
    return () => clearInterval(timer);
  }, []);

  // Twelve Data WebSocket for provider symbols; US30 is supplied by the authenticated MT5 bridge over HTTP polling.
  useEffect(() => {
    latestLiveTickRef.current = null;
    selectedLastAcceptedTickMsRef.current = null;
    if (selectedMarket === 'US30') {
      setStreamStatus('HTTP_POLLING');
      setStreamStats(previous => ({...previous, provider:'MT5'}));
      return undefined;
    }
    if (!supportedSymbols.includes(selectedMarket)) {
      setStreamStatus('NOT_SUPPORTED');
      return undefined;
    }
    let disposed = false;
    let socket = null;
    let reconnectTimer = null;
    let reconnectDelay = 1000;
    const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const streamUrl = `${scheme}//${window.location.host}/api/market/stream?symbols=${encodeURIComponent(selectedMarket)}`;

    const connect = () => {
      if (disposed) return;
      setStreamStatus('CONNECTING');
      try { socket = new WebSocket(streamUrl); }
      catch (error) {
        setStreamStatus('ERROR');
        reconnectTimer = setTimeout(connect, reconnectDelay + Math.floor(Math.random() * 400));
        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
        return;
      }
      socket.onopen = () => {
        if (disposed) return;
        reconnectDelay = 1000;
        setStreamStatus('CONNECTED');
      };
      socket.onmessage = event => {
        if (disposed) return;
        let message;
        try { message = JSON.parse(event.data); } catch { return; }
        const receivedAt = new Date();
        if (message.type === 'connected') {
          setStreamStatus('CONNECTED');
          setStreamStats(previous => ({...previous, provider:message.provider || message.broker || previous.provider}));
          return;
        }
        if (message.type === 'stream_status') {
          setStreamStatus(message.streamStatus || 'RECONNECTING');
          if (message.provider) setStreamStats(previous => ({...previous, provider:message.provider}));
          return;
        }
        if (message.type === 'market_error') {
          setStreamStatus('ERROR');
          setStreamStats(previous => ({...previous, provider:message.provider || previous.provider}));
          return;
        }
        if (message.type === 'stream_heartbeat') {
          setStreamStatus(message.streamStatus || 'CONNECTED');
          setStreamStats(previous => ({...previous, provider:message.provider || previous.provider, priceUpdates:message.priceUpdateCount ?? previous.priceUpdates, providerMessages:message.providerMessageCount ?? previous.providerMessages, priceAgeSeconds:message.priceUpdateAgeSeconds ?? previous.priceAgeSeconds}));
          return;
        }
        if (message.type !== 'market_update') return;
        const data = message.data || {};
        if (data.event === 'price') {
          const incomingSymbol = String(data.symbol || '').replaceAll('/', '').toUpperCase();
          if (incomingSymbol !== selectedMarket.toUpperCase()) return;
          const quote = Number(data.price);
          if (!Number.isFinite(quote) || quote <= 0) return;
          const providerTickMs = normalizeMarketTickTimestamp(data.timestamp, receivedAt.getTime());
          if (providerTickMs == null || !isMarketTickInOrder(selectedLastAcceptedTickMsRef.current, providerTickMs, quote)) return;
          selectedLastAcceptedTickMsRef.current = {timestamp:providerTickMs,price:quote};
          const tickTime = new Date(providerTickMs);
          setMarkets(previous => previous.map(m => m.symbol === selectedMarket ? {...m, price:String(quote), live:true} : m));
          // Preserve provider event time; old/out-of-order ticks are rejected above.
          latestLiveTickRef.current = { symbol: selectedMarket, price: quote, time: tickTime.toISOString() };
          const intervalMs = TIMEFRAME_MS[period] || 300000;
          const tickBucketMs = Math.floor(providerTickMs / intervalMs) * intervalMs;
          const existingCandles = candlesRef.current;
          const lastCandle = existingCandles.at(-1);
          const lastCandleRawTime = lastCandle?.time ?? lastCandle?.datetime ?? lastCandle?.timestamp;
          const lastCandleMs = typeof lastCandleRawTime === 'number' ? (lastCandleRawTime < 1e12 ? lastCandleRawTime * 1000 : lastCandleRawTime) : Date.parse(lastCandleRawTime);
          const lastCandleBucketMs = Number.isFinite(lastCandleMs) ? Math.floor(lastCandleMs / intervalMs) * intervalMs : null;
          const tickIsOlderThanHistory = lastCandleBucketMs != null && tickBucketMs < lastCandleBucketMs;
          setCandleSync(previous => ({...previous, status:existingCandles.length===0?'WAITING_HISTORY':tickIsOlderThanHistory?'TICK_BEHIND_HISTORY':'SYNCED', tickCount:previous.tickCount+1, appliedTicks:previous.appliedTicks+(existingCandles.length>0&&!tickIsOlderThanHistory?1:0), ignoredOlderTicks:previous.ignoredOlderTicks+(tickIsOlderThanHistory?1:0), lastTickAt:tickTime, lastTickBucket:new Date(tickBucketMs).toISOString(), lastCandleBucket:lastCandleBucketMs==null?previous.lastCandleBucket:new Date(lastCandleBucketMs).toISOString(), note:existingCandles.length===0?'Valid ticks are arriving; waiting for candle history to load.':tickIsOlderThanHistory?'Tick belongs to an earlier candle bucket and was not allowed to rewrite newer history.':'Live tick is aligned with the selected timeframe candle.'}));
          setCandles(previous => applyLiveTickToCandles(previous, quote, tickTime, period));
          setMarketStatus('LIVE');
          setStreamStatus('CONNECTED');
          setLastUpdated(receivedAt);
          setStreamLastTick(receivedAt);
          setStreamStats(previous => ({...previous, provider:message.provider || previous.provider || 'twelve_data', priceUpdates:previous.priceUpdates + 1, providerMessages:previous.providerMessages + 1, priceAgeSeconds:0}));
        } else {
          setStreamStats(previous => ({...previous, provider:message.provider || previous.provider, providerMessages:previous.providerMessages + 1}));
        }
      };
      socket.onerror = () => { if (!disposed) setStreamStatus('ERROR'); };
      socket.onclose = () => {
        if (disposed) return;
        setStreamStatus('RECONNECTING');
        reconnectTimer = setTimeout(connect, reconnectDelay + Math.floor(Math.random() * 400));
        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
      };
    };
    connect();
    return () => {
      disposed = true;
      clearTimeout(reconnectTimer);
      if (socket) { socket.onopen=null; socket.onmessage=null; socket.onerror=null; socket.onclose=null; socket.close(1000, 'Instrument changed or dashboard closed'); }
    };
  }, [selectedMarket]);

  // Mark the stream stale only when no price tick has arrived recently.
  useEffect(() => {
    if (!streamLastTick) return undefined;
    const timer = setInterval(() => {
      if (Date.now() - streamLastTick.getTime() > 30000) setStreamStatus('STALE');
    }, 5000);
    return () => clearInterval(timer);
  }, [streamLastTick]);

  // Latest quote polling. This is periodic HTTP refresh, not tick streaming.
  useEffect(() => {
    let active = true;
    if (!supportedSymbols.includes(selectedMarket)) {
      setMarketStatus('Not supported');
      setLastUpdated(null);
      return () => { active = false; };
    }
    const fetchPrice = async () => {
      try {
        setMarketStatus('Updating…');
        const response = await fetch(`/api/market?symbol=${encodeURIComponent(selectedMarket)}`);
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.error || data.details || 'Market data unavailable');
        const quote=Number(data.price);
        if (!Number.isFinite(quote) || quote<=0) throw new Error('Provider returned an invalid or empty market price.');
        if (!active) return;
        const receivedAt=new Date();
        setMarkets(previous => previous.map(m => m.symbol === selectedMarket
          ? { ...m, price: String(quote), live: true } : m));
        setMarketStatus('LIVE');
        setLastUpdated(data.timestamp ? new Date(data.timestamp) : receivedAt);
        if (selectedMarket === 'US30' && data.source === 'MT5') {
          setStreamStatus('CONNECTED');
          setStreamLastTick(receivedAt);
          setStreamStats(previous => ({...previous, provider:'MT5', priceUpdates:previous.priceUpdates + 1, providerMessages:previous.providerMessages + 1, priceAgeSeconds:0}));
        }
        setMarketDataHealth(previous=>({...previous,status:'CHECKING',message:'Quote received; validating historical candles…',checkedAt:receivedAt,source:data.source || 'Market API',quoteAgeMs:Number(data.ageMs || 0)}));
      } catch (error) {
        if (!active) return;
        setMarketStatus('Connection error');
        setMarketDataHealth(previous=>({...previous,status:'ERROR',message:`Market quote unavailable: ${error.message}`,checkedAt:new Date(),source:'Market API'}));
        console.error('Market data error:', error);
      }
    };
    fetchPrice();
    const timer = setInterval(fetchPrice, selectedMarket === 'US30' ? 2000 : 60000);
    return () => { active = false; clearInterval(timer); };
  }, [selectedMarket]);

  // Historical candles polling.
  useEffect(() => {
    let active = true;
    // Never display the previous symbol/timeframe while the new history is loading.
    setCandles([]);
    if (!supportedSymbols.includes(selectedMarket)) {
      setCandles([]);
      setCandleError('Historical data is not supported for this instrument.');
      setCandleLoading(false);
      return () => { active = false; };
    }
    const fetchCandles = async () => {
      try {
        setCandleLoading(true);
        setCandleError('');
        const response = await fetch(`/api/candles?symbol=${encodeURIComponent(selectedMarket)}&interval=${encodeURIComponent(period)}&outputsize=300`);
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.details || data.error || 'Unable to load historical candles.');
        if (!active) return;
        const quality=validateMarketCandles(data.candles,period);
        if (!quality.ok) {
          setCandleError(quality.message);
          setMarketDataHealth(previous=>({...previous,status:'WARNING',message:quality.message,checkedAt:new Date(),source:'Historical candle API',invalid:quality.invalid||0,duplicates:quality.duplicates||0,gaps:quality.gaps||0}));
          return;
        }
        const latestTick = latestLiveTickRef.current;
        const matchingTick = latestTick && latestTick.symbol === selectedMarket ? latestTick : null;
        const synchronizedCandles = mergeHistoricalCandlesWithLiveTick(quality.candles, matchingTick, period);
        setCandles(synchronizedCandles);
        candlesRef.current = synchronizedCandles;
        const newestCandle = synchronizedCandles.at(-1);
        const newestCandleTime = newestCandle?.time ? new Date(newestCandle.time) : null;
        setCandleSync(previous => ({...previous, status:latestTick&&latestTick.symbol===selectedMarket?'SYNCED':'HISTORY_READY', lastCandleBucket:newestCandleTime?new Date(Math.floor(newestCandleTime.getTime()/(TIMEFRAME_MS[period]||300000))*(TIMEFRAME_MS[period]||300000)).toISOString():previous.lastCandleBucket, note:latestTick&&latestTick.symbol===selectedMarket?'Historical bars refreshed and the latest valid stream tick was merged.':'Historical candles loaded; live stream tick has not yet been merged.'}));
        setCandleError('');
        setLastCandleUpdated(new Date());
        setMarketDataHealth(previous=>({...previous,status:quality.stale?'STALE':quality.gaps?'WARNING':'HEALTHY',message:quality.message,checkedAt:new Date(),source:data.source || 'Market + candle API',candleAgeMs:quality.ageMs,gaps:quality.gaps,invalid:quality.invalid,duplicates:quality.duplicates,latestCandleTime:quality.latestTime}));
      } catch (error) {
        if (!active) return;
        setCandleError(error.message);
        setMarketDataHealth(previous=>({...previous,status:'ERROR',message:`Historical candle request failed: ${error.message}`,checkedAt:new Date(),source:'Historical candle API'}));
        console.error('Candlestick error:', error);
      } finally {
        if (active) setCandleLoading(false);
      }
    };
    fetchCandles();
    const timer = setInterval(fetchCandles, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [selectedMarket, period]);

  function placeDemoOrder() {
    const volume = Number(lotSize), sl = Number(stopLoss), tp = Number(takeProfit);
    if (!Number.isFinite(volume) || volume <= 0) return setOrderMessage('Enter a valid trading volume.');
    if (!Number.isFinite(sl) || sl < 0) return setOrderMessage('Enter a valid stop loss.');
    if (!Number.isFinite(tp) || tp < 0) return setOrderMessage('Enter a valid take profit.');
    const trade = {
      id: Date.now(), symbol: selectedMarket, direction,
      lot: volume.toFixed(2), type: orderType,
      time: new Date().toLocaleTimeString(), status: 'DEMO OPEN'
    };
    setTrades(previous => [trade, ...previous]);
    setOrderMessage(`${direction} demo order created for ${selectedMarket}. No broker order was sent.`);
  }

  return (
    <div className="app-shell">
      <style>{`
        *{box-sizing:border-box} body{margin:0;font-family:Arial,sans-serif;background:#0b1220;color:#e5e7eb}
        button,input,select{font:inherit}button{cursor:pointer}.app-shell{min-height:100vh;background:#0b1220}
        .sidebar{width:245px;position:fixed;inset:0 auto 0 0;background:#101a2c;border-right:1px solid #253149;padding:22px 15px;overflow-y:auto;z-index:10}
        .brand{font-size:21px;font-weight:800;color:#fff;margin-bottom:5px}.brand span{color:#19c99a}.brand-sub{color:#8290a8;font-size:11px;margin-bottom:32px}
        .nav-label{font-size:10px;color:#75839a;text-transform:uppercase;letter-spacing:1.5px;margin:20px 10px 12px}
        .nav-item{display:flex;align-items:center;gap:12px;width:100%;border:0;background:transparent;color:#aab6c9;padding:12px 11px;border-radius:8px;text-align:left;font-size:13px;margin-bottom:4px}
        .nav-item:hover,.nav-item.active{background:#17354a;color:#20d6a1}.sidebar-bottom{margin-top:35px;border-top:1px solid #253149;padding-top:18px}
        .main-area{margin-left:245px;min-height:100vh}.topbar{height:72px;display:flex;align-items:center;justify-content:space-between;padding:0 28px;border-bottom:1px solid #253149;background:#101a2c;position:sticky;top:0;z-index:5}
        .top-title{font-weight:700;font-size:17px}.top-actions{display:flex;align-items:center;gap:18px;color:#aab6c9}.icon-button{background:transparent;border:0;color:inherit;display:flex;align-items:center}
        .profile{display:flex;align-items:center;gap:10px;font-size:12px}.avatar{width:34px;height:34px;border-radius:50%;background:#176c60;display:grid;place-items:center;color:white;font-weight:bold}
        .content{padding:27px;max-width:1600px;margin:auto}.welcome{display:flex;justify-content:space-between;align-items:center;margin-bottom:23px;gap:15px}
        h1{font-size:23px;margin:0 0 7px;color:#fff}.muted{color:#8492a9;font-size:12px}.demo-badge{color:#fbbf24;background:#3b3016;padding:8px 12px;border-radius:20px;font-size:11px;font-weight:700}
        .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:15px;margin-bottom:20px}.card{background:#121e31;border:1px solid #26364e;border-radius:11px;padding:18px;min-width:0}
        .stat-label{color:#8492a9;font-size:12px}.stat-value{font-size:23px;font-weight:700;margin:12px 0 7px;color:#fff}.positive{color:#21d6a0;font-size:12px}.negative{color:#fb7185;font-size:12px}
        .dashboard-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:17px;margin-bottom:18px}
        .card-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;gap:10px}.card-heading h3{font-size:14px;margin:0;color:#f1f5f9}
        .chart-price{font-size:23px;font-weight:700;margin-bottom:5px}.periods{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
        .period-btn{background:#1c2a40;border:0;color:#9ba9bd;border-radius:5px;padding:6px 9px;font-size:11px}.period-btn.active{background:#087d69;color:white}
        .chart-wrap{width:100%;height:560px}.market-row{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #26364e;gap:10px;cursor:pointer}
        .market-row:last-child{border-bottom:0}.market-row.selected{background:#1b3044;margin:0 -9px;padding:12px 9px;border-radius:6px}
        .market-symbol{font-size:12px;font-weight:700}.market-name{color:#8290a8;font-size:10px;margin-top:4px}.market-price{font-size:12px;text-align:right}.market-change{font-size:10px;margin-top:4px;text-align:right}
        .search-box{width:100%;padding:10px;background:#0c1728;border:1px solid #2b3b52;color:white;border-radius:6px;outline:none;margin-bottom:8px;font-size:12px}
        .bottom-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:17px}.order-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.field{margin-bottom:12px}
        .field label{display:block;font-size:11px;color:#8492a9;margin-bottom:7px}.field input,.field select{width:100%;background:#0b1728;border:1px solid #2b3b52;color:white;border-radius:6px;padding:10px;outline:none}
        .trade-buttons{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.buy-btn,.sell-btn{border:0;padding:12px;border-radius:6px;color:white;font-weight:700}
        .buy-btn{background:#079b78}.sell-btn{background:#dc4662}.execute-btn{width:100%;background:#2563eb;border:0;color:white;padding:12px;border-radius:6px;font-weight:700}
        .signal{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #26364e;font-size:12px;gap:10px}.signal:last-child{border-bottom:0}
        .tag{background:#153c36;color:#21d6a0;padding:5px 8px;border-radius:5px;font-size:10px}.table-wrap{overflow-x:auto}
        table{width:100%;border-collapse:collapse;min-width:450px}th,td{padding:12px 9px;text-align:left;border-bottom:1px solid #26364e;font-size:11px}th{color:#8290a8;font-weight:500}td{color:#dbe4f0}
        .empty{color:#8290a8;text-align:center;padding:25px;font-size:12px}.page-placeholder{min-height:350px;display:grid;place-items:center;text-align:center;color:#8492a9}
        .page-placeholder h2{color:white}.mobile-menu{display:none}
        @media(max-width:1050px){.stats-grid{grid-template-columns:repeat(2,1fr)}.dashboard-grid{grid-template-columns:1fr}}
        @media(max-width:700px){.sidebar{transform:translateX(-100%);transition:.2s}.sidebar.open{transform:translateX(0)}.main-area{margin-left:0}.mobile-menu{display:flex}
          .topbar{padding:0 15px}.content{padding:16px}.bottom-grid{grid-template-columns:1fr}.welcome{align-items:flex-start;flex-direction:column}
          .profile span{display:none}.top-actions{gap:12px}.card-heading{align-items:flex-start;flex-direction:column}}
        @media(max-width:400px){.stats-grid{grid-template-columns:1fr 1fr;gap:8px}.stat-value{font-size:18px}.card{padding:13px}}
      `}</style>

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">TradeLab <span>AI</span></div>
        <div className="brand-sub">PROFESSIONAL TRADING PLATFORM</div>
        <div className="nav-label">Workspace</div>
        {navigation.map(item => {
          const Icon = item.icon;
          return <button key={item.name} className={`nav-item ${activePage === item.name ? 'active' : ''}`}
            onClick={() => { setActivePage(item.name); setSidebarOpen(false); }}>
            <Icon size={17} />{item.name}
          </button>;
        })}
        <div className="sidebar-bottom">
          <div className="nav-label">Account</div>
          <button className={`nav-item ${activePage === 'Account Overview' ? 'active' : ''}`} onClick={() => {setActivePage('Account Overview');setSidebarOpen(false);}}><Wallet size={17} />Account overview</button>
          <button className={`nav-item ${activePage === 'Security Centre' ? 'active' : ''}`} onClick={() => {setActivePage('Security Centre');setSidebarOpen(false);}}><LockKeyhole size={17} />Security</button>
          <button
  className="nav-item"
  onClick={() => window.dispatchEvent(
    new Event("tradelab:logout")
  )}
>
  <LogOut size={17} />
  Sign out
</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div style={{display:'flex',alignItems:'center',gap:13}}>
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={21}/></button>
            <div className="top-title">{activePage}</div>
          </div>
          <div className="top-actions">
            <button className="icon-button" onClick={() => setNotifications(!notifications)} title="Toggle notifications">
              <Bell size={19} color={notifications ? '#20d6a1' : '#8492a9'}/>
            </button>
            <button className="icon-button"><Moon size={19}/></button>
            <div className="profile"><div className="avatar">TL</div><span>Trader Account</span><ChevronDown size={14}/></div>
          </div>
        </header>

        <section className="content">
          {activePage === 'Dashboard' ? <>
            <div className="welcome">
              <div><h1>Welcome to TradeLab AI Pro</h1><div className="muted">Your multi-market trading analysis workspace.</div></div>
              <div className="demo-badge">● DEMO MODE</div>
            </div>

            <div className="stats-grid">
              <div className="card"><div className="stat-label">Demo Account Balance</div><div className="stat-value">$10,000.00</div><div className="positive">Virtual account</div></div>
              <div className="card"><div className="stat-label">Demo Orders</div><div className="stat-value">{trades.length}</div><div className="muted">Simulated orders created</div></div>
              <div className="card"><div className="stat-label">Market Status</div><div className="stat-value" style={{fontSize:19}}>{marketStatus}</div><div className="muted">{lastUpdated ? `Updated: ${lastUpdated.toLocaleTimeString()}` : 'Waiting for market data'}</div></div>
              <div className="card"><div className="stat-label">Selected Instrument</div><div className="stat-value" style={{fontSize:19}}>{selectedMarket}</div><div className="muted">{currentMarket?.live ? 'Live price received' : 'Live price not confirmed'}</div></div>
            </div>

            <div className="card" style={{marginTop:16,borderColor:marketDataHealth.status==='HEALTHY'?'#245b4b':marketDataHealth.status==='ERROR'||marketDataHealth.status==='STALE'?'#70404a':'#5b512c'}}>
              <div className="card-heading">
                <div><h3>Market Data Reliability</h3><div className="muted">Live quote and historical candle quality monitor · automatic refresh every 60 seconds</div></div>
                <span className="tag" style={{background:marketDataHealth.status==='HEALTHY'?'#153c36':marketDataHealth.status==='ERROR'||marketDataHealth.status==='STALE'?'#48232d':'#403719',color:marketDataHealth.status==='HEALTHY'?'#21d6a0':marketDataHealth.status==='ERROR'||marketDataHealth.status==='STALE'?'#fb7185':'#fbbf24'}}>{marketDataHealth.status}</span>
              </div>
              <div className="stats-grid" style={{marginTop:10}}>
                <div><div className="stat-label">Data source</div><div className="stat-value" style={{fontSize:14}}>{marketDataHealth.source}</div><div className="muted">Backend API route; provider name depends on server configuration.</div></div>
                <div><div className="stat-label">Latest candle age</div><div className="stat-value" style={{fontSize:17}}>{formatAge(marketDataHealth.candleAgeMs)}</div><div className="muted">Last successful candle refresh: {lastCandleUpdated?lastCandleUpdated.toLocaleTimeString():'Not yet confirmed'}</div></div>
                <div><div className="stat-label">History quality</div><div className="stat-value" style={{fontSize:17}}>{marketDataHealth.invalid||marketDataHealth.duplicates? 'Issues found':'OHLC checked'}</div><div className="muted">Invalid: {marketDataHealth.invalid||0} · Duplicates: {marketDataHealth.duplicates||0} · Gaps: {marketDataHealth.gaps||0}</div></div>
                <div><div className="stat-label">Last quality check</div><div className="stat-value" style={{fontSize:17}}>{marketDataHealth.checkedAt?marketDataHealth.checkedAt.toLocaleTimeString():'Waiting'}</div><div className="muted">Quote status: {marketStatus} · candle count: {candles.length}</div></div>
              </div>
              <div style={{marginTop:12,padding:12,border:'1px solid #26364e',borderRadius:10}}>
                <div className="card-heading"><h4>Live Tick → Candle Synchronization</h4><span className="tag">{candleSync.status}</span></div>
                <div className="stats-grid" style={{marginTop:8}}>
                  <div><div className="stat-label">Valid stream ticks</div><div className="stat-value" style={{fontSize:17}}>{candleSync.tickCount}</div></div>
                  <div><div className="stat-label">Ticks applied to candles</div><div className="stat-value" style={{fontSize:17}}>{candleSync.appliedTicks}</div></div>
                  <div><div className="stat-label">Older ticks ignored</div><div className="stat-value" style={{fontSize:17}}>{candleSync.ignoredOlderTicks}</div></div>
                  <div><div className="stat-label">Last tick time</div><div className="stat-value" style={{fontSize:14}}>{candleSync.lastTickAt?candleSync.lastTickAt.toLocaleTimeString():'Waiting'}</div><div className="muted">Bucket: {candleSync.lastTickBucket||'—'}</div></div>
                </div>
                <p className="muted" role="status" style={{margin:'8px 0 0',lineHeight:1.6}}>{candleSync.note}</p>
              </div>
              <p className="muted" role="status" style={{margin:'12px 0 0',lineHeight:1.6}}>{marketDataHealth.message} Stale candles can occur during weekends, holidays or instrument session closures. Time gaps are reported for review and are not automatically treated as missing tradable bars.</p>
            </div>

            <div className="card" style={{marginTop:12,borderColor:streamStatus==='CONNECTED'?'#245b4b':streamStatus==='ERROR'||streamStatus==='STALE'?'#70404a':'#5b512c'}}>
              <div className="card-heading">
                <div><h3><Radio size={15} style={{display:'inline',marginRight:7}}/>Real-Time Market Stream</h3><div className="muted">Selected instrument · {selectedMarket} · {String(streamStats.provider || 'market provider').replaceAll('_',' ') } stream</div></div>
                <span className="tag" style={{background:streamStatus==='CONNECTED'?'#153c36':streamStatus==='ERROR'||streamStatus==='STALE'?'#48232d':'#403719',color:streamStatus==='CONNECTED'?'#21d6a0':streamStatus==='ERROR'||streamStatus==='STALE'?'#fb7185':'#fbbf24'}}>{streamStatus}</span>
              </div>
              <div className="stats-grid" style={{marginTop:10}}>
                <div><div className="stat-label">Latest streamed tick</div><div className="stat-value" style={{fontSize:16}}>{streamLastTick?streamLastTick.toLocaleTimeString():'Waiting'}</div></div>
                <div><div className="stat-label">Price updates</div><div className="stat-value" style={{fontSize:16}}>{streamStats.priceUpdates}</div></div>
                <div><div className="stat-label">Provider messages</div><div className="stat-value" style={{fontSize:16}}>{streamStats.providerMessages}</div></div>
                <div><div className="stat-label">Price age</div><div className="stat-value" style={{fontSize:16}}>{streamStats.priceAgeSeconds == null ? '—' : `${streamStats.priceAgeSeconds}s`}</div></div>
              </div>
              <p className="muted" style={{marginBottom:0}}>Automatic reconnection with exponential backoff is enabled. The Worker can fail over from Twelve Data to configured Finnhub streaming; periodic HTTP quote refresh remains a recovery fallback. A quiet market may not produce continuous ticks.</p>
            </div>

            <div className="dashboard-grid">
              <div className="card">
                <div className="card-heading">
                  <div>
                    <h3>{selectedMarket} Live Candlestick Chart</h3><span className="tag">Tick-updated · {period}</span>
                    <div className="chart-price" style={{marginTop:12}}>{currentMarket?.price || '—'}</div>
                    <div className="muted">{currentMarket?.live ? 'Real-time stream quote · Twelve Data' : 'Waiting for live quote'}</div>
                  </div>
                  <div className="periods">
                    {[['1min','1m'],['5min','5m'],['15min','15m'],['30min','30m'],['1h','1h'],['4h','4h']].map(([value,label]) =>
                      <button key={value} onClick={() => setPeriod(value)} className={`period-btn ${period === value ? 'active' : ''}`}>{label}</button>
                    )}
                  </div>
                </div>
                <div className="chart-wrap">
                  <CandlestickChart candles={candles} loading={candleLoading} error={candleError} symbol={selectedMarket}/>
                </div>
                <div className="muted">{candles.length} historical candles · {period} timeframe · refreshed every 60 seconds.</div>
              </div>

              <div className="card">
                <div className="card-heading"><h3>Market Watch</h3><Activity size={17} color="#20d6a1"/></div>
                <input className="search-box" placeholder="Search instruments..." value={search} onChange={e => setSearch(e.target.value)}/>
                {filteredMarkets.map(market =>
                  <div key={market.symbol} onClick={() => setSelectedMarket(market.symbol)}
                    className={`market-row ${selectedMarket === market.symbol ? 'selected' : ''}`}>
                    <div><div className="market-symbol">{market.symbol}</div><div className="market-name">{market.name}</div></div>
                    <div><div className="market-price">{market.price}</div><div className="market-change muted">{market.live ? 'LIVE' : 'Not connected'}</div></div>
                  </div>
                )}
                {filteredMarkets.length === 0 && <div className="empty">No instruments found.</div>}
              </div>
            </div>

            <IndicatorSuite candles={candles} symbol={selectedMarket}/>

            <div className="bottom-grid">
              <div className="card">
                <div className="card-heading"><h3>Trading Terminal</h3><span className="tag">SIMULATION ONLY</span></div>
                <div className="order-grid">
                  <div className="field"><label>Instrument</label><select value={selectedMarket} onChange={e => {setSelectedMarket(e.target.value);setOrderMessage('');}}>{markets.map(m=><option key={m.symbol} value={m.symbol}>{m.symbol}</option>)}</select></div>
                  <div className="field"><label>Order Type</label><select value={orderType} onChange={e=>setOrderType(e.target.value)}><option>Market</option><option>Limit</option><option>Stop</option></select></div>
                  <div className="field"><label>Volume (Lots)</label><input type="number" min="0.01" step="0.01" value={lotSize} onChange={e=>setLotSize(e.target.value)}/></div>
                  <div className="field"><label>Stop Loss (Points)</label><input type="number" min="0" value={stopLoss} onChange={e=>setStopLoss(e.target.value)}/></div>
                  <div className="field"><label>Take Profit (Points)</label><input type="number" min="0" value={takeProfit} onChange={e=>setTakeProfit(e.target.value)}/></div>
                </div>
                <div className="trade-buttons">
                  <button className="buy-btn" onClick={()=>setDirection('BUY')}><ArrowUpRight size={15}/> BUY</button>
                  <button className="sell-btn" onClick={()=>setDirection('SELL')}><ArrowDownRight size={15}/> SELL</button>
                </div>
                <div className="muted" style={{marginBottom:12}}>Selected direction: <strong>{direction}</strong></div>
                <button className="execute-btn" onClick={placeDemoOrder} disabled={!lotSize || Number(lotSize)<=0}>Place Demo Order</button>
                {orderMessage && <p className="muted" style={{marginTop:12}}>{orderMessage}</p>}
              </div>

              <div className="card">
                <div className="card-heading"><h3>AI Market Insights</h3><Sparkles size={18} color="#20d6a1"/></div>
                <div className="signal"><span>Market direction</span><span className="tag">Bullish demo</span></div>
                <div className="signal"><span>RSI indicator</span><span>56.4</span></div>
                <div className="signal"><span>MACD</span><span className="positive">Positive demo</span></div>
                <div className="signal"><span>Moving Average</span><span>Above MA demo</span></div>
                <div className="signal"><span>Risk assessment</span><span className="tag">Moderate demo</span></div>
                <p className="muted" style={{lineHeight:1.7}}>These are illustrative indicators, not live AI-generated trading signals. Actual technical analysis and AI signals will be connected in a later development stage.</p>
              </div>
            </div>

            <div className="card" style={{marginTop:18}}>
              <div className="card-heading"><h3>Recent Demo Orders</h3><span className="muted">{trades.length} orders</span></div>
              <div className="table-wrap"><table>
                <thead><tr><th>Instrument</th><th>Direction</th><th>Volume</th><th>Order Type</th><th>Time</th><th>Status</th></tr></thead>
                <tbody>{trades.length === 0 ? <tr><td colSpan="6" className="empty">No demo orders yet. Create your first simulated order.</td></tr> :
                  trades.map(t=><tr key={t.id}><td>{t.symbol}</td><td className={t.direction==='BUY'?'positive':'negative'}>{t.direction}</td><td>{t.lot}</td><td>{t.type}</td><td>{t.time}</td><td><span className="tag">{t.status}</span></td></tr>)}
                </tbody>
              </table></div>
            </div>
          </> : activePage === 'Market Intelligence' ? <MarketIntelligencePage selectedMarket={selectedMarket} candles={candles} timeframe={period}/> : activePage === 'Order Flow & Liquidity' ? <OrderFlowLiquidityPage selectedMarket={selectedMarket} candles={candles} timeframe={period}/> : activePage === 'Signal & Risk Upgrade' ? <Step2SignalRiskPage selectedMarket={selectedMarket} candles={candles} timeframe={period}/> : activePage === 'Data Infrastructure' ? <DataInfrastructureStep1Page selectedMarket={selectedMarket} candles={candles} timeframe={period}/> : activePage === 'Data Infrastructure Step 2' ? <DataInfrastructureStep2Page selectedMarket={selectedMarket} candles={candles} timeframe={period}/> : activePage === 'Historical Data' ? <HistoricalDataPage /> : activePage === 'Market Watch & Alerts' ? <MarketWatchAlerts markets={markets} selectedMarket={selectedMarket} onSelectMarket={symbol=>{setSelectedMarket(symbol);setActivePage('Market Analysis');}}/> : activePage === 'Economic Calendar' ? <EconomicCalendarPage selectedMarket={selectedMarket}/> : activePage === 'News & Sentiment' ? <NewsSentimentPage selectedMarket={selectedMarket}/> : activePage === 'Trade Planner' ? <TradePlannerPage selectedMarket={selectedMarket}/> : activePage === 'Market Analysis' ? <>
            <div className="welcome"><div><h1>Market Analysis & Indicators</h1><div className="muted">Technical studies for the selected instrument and timeframe.</div></div><div className="demo-badge">● ANALYSIS ONLY</div></div>
            <div className="card"><div className="card-heading"><h3>{selectedMarket} · {period} chart</h3><span className="tag">Live candle updates {streamStatus==='CONNECTED'?'ON':'WAITING'}</span><div className="periods">{[['1min','1m'],['5min','5m'],['15min','15m'],['30min','30m'],['1h','1h'],['4h','4h']].map(([v,l])=><button key={v} className={`period-btn ${period===v?'active':''}`} onClick={()=>setPeriod(v)}>{l}</button>)}</div></div><div className="chart-wrap"><CandlestickChart candles={candles} loading={candleLoading} error={candleError} symbol={selectedMarket}/></div><div className="muted">{candles.length} historical candles. Indicator values are computed only when sufficient candle history exists.</div></div>
            <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>TradingView Advanced Chart · {selectedMarket}</h3><span className="muted">External chart · Analysis only</span></div><TradingViewChart symbol={selectedMarket} timeframe={period}/></div>
            <IndicatorSuite candles={candles} symbol={selectedMarket}/>
            <MarketIntelligencePanel candles={candles} symbol={selectedMarket} timeframe={period}/>
          </> : activePage === 'Technical Indicators' ? <>
            <div className="welcome"><div><h1>All Technical Indicators</h1><div className="muted">EMA 9/21/200, SMA 20/50/200, RSI, MACD, Bollinger Bands, ATR, ADX and Stochastic studies.</div></div><div className="demo-badge">● INDICATORS · ANALYSIS ONLY</div></div>
            <div className="card"><div className="card-heading"><h3>{selectedMarket} · {period} candlestick chart</h3><span className="muted">{candles.length} candles</span></div><div className="chart-wrap"><CandlestickChart candles={candles} loading={candleLoading} error={candleError} symbol={selectedMarket}/></div></div>
            <IndicatorSuite candles={candles} symbol={selectedMarket}/>
          </> : activePage === 'AI Analysis' ? <>
            <div className="welcome"><div><h1>AI Market Analysis</h1><div className="muted">Multi-factor technical assessment for the selected market.</div></div><div className="demo-badge">● TRANSPARENT RULES ENGINE</div></div>
            <AIAnalysisPanel candles={candles} symbol={selectedMarket} timeframe={period}/>
            <ScreenshotMarketAnalysis symbol={selectedMarket} timeframe={period}/> 
            <div className="card" style={{marginTop:18}}><div className="card-heading"><h3>Analysis timeframe</h3><span className="muted">Current instrument: {selectedMarket}</span></div><div className="periods">{[['1min','1m'],['5min','5m'],['15min','15m'],['30min','30m'],['1h','1h'],['4h','4h']].map(([v,l])=><button key={v} className={`period-btn ${period===v?'active':''}`} onClick={()=>setPeriod(v)}>{l}</button>)}</div></div>
          </> : activePage === 'AI Assistant' ? <AIAssistant candles={candles} symbol={selectedMarket} timeframe={period}/> : activePage === 'Performance Analytics' ? <PerformanceAnalyticsPage/> : activePage === 'Paper Performance' ? <PaperPerformancePage/> : activePage === 'Paper Data Backup' ? <PaperDataBackupPage/> : activePage === 'Strategy Lab' ? <StrategyLab candles={candles} symbol={selectedMarket} timeframe={period} loading={candleLoading} error={candleError}/> : activePage === 'Risk Centre' ? <RiskCentre symbol={selectedMarket} marketPrice={currentMarket?.price}/> : activePage === 'Portfolio Risk' ? <PortfolioRiskPage/> : activePage === 'Trade Journal' ? <TradeJournal defaultSymbol={selectedMarket} marketPrice={currentMarket?.price}/> : activePage === 'Smart Scanner' ? <SmartScanner selectedMarket={selectedMarket} onSelectMarket={symbol => {setSelectedMarket(symbol);setActivePage('Market Analysis');}} onSendToPlanner={result => { localStorage.setItem('tradelab_scanner_plan_draft_v1', JSON.stringify({symbol:result.symbol,signal:result.signal,entry:result.price,atr:result.atr,timeframe:period,scannedAt:result.scannedAt,quality:result.signalQuality})); setSelectedMarket(result.symbol); setActivePage('Trade Planner'); }} timeframe={period} onTimeframeChange={setPeriod}/> : activePage === 'Trading Terminal' ? <TradingTerminalPage symbol={selectedMarket} price={currentMarket?.price} candles={candles}/> : activePage === 'MT5 Execution' ? <MT5ExecutionPage/> : activePage === 'Automation Centre' ? <AutomationCentrePage candles={candles} symbol={selectedMarket} timeframe={period}/> : activePage === 'Account Overview' ? <AccountOverviewPage trades={trades}/> : activePage === 'Broker Connections' ? <DerivLivePanel/> : activePage === 'Security Centre' ? <SecurityCentrePage/> : activePage === 'Billing & Subscription' ? <BillingSubscriptionPage/> : activePage === 'Settings' ? <SettingsPage/> : <div className="card page-placeholder"><div><Sparkles size={35} color="#20d6a1"/><h2>{activePage}</h2>
            <p>This module is part of the TradeLab AI Pro development plan.</p>
            <p>We will activate its full functionality as we integrate market data, broker services and the platform backend.</p>
          </div></div>}

          <div style={{textAlign:'center',padding:'25px 10px',color:'#718096',fontSize:11}}>
            TradeLab AI Pro · Development Version · Demo Environment<br/>
            Trading involves risk. No live broker execution is currently enabled.
          </div>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthGate>
      <App />
    </AuthGate>
  </React.StrictMode>
);
