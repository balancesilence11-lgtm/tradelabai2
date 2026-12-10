/** TradeLab Data Infrastructure Step 2: hardening and operational upgrades.
 * Front-end helpers and readiness manifests; production persistence, external connectors,
 * real alert delivery, auth enforcement and scheduled jobs must be supplied by Worker services.
 */
const safeKey = v => /^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(String(v ?? ''));
const isoMs = v => { const n = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(n) ? n : null; };
export function normalizeIngestEvent(input, { source = 'manual', receivedAt = Date.now(), schemaVersion = 1 } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { valid:false, error:'EVENT_MUST_BE_OBJECT' };
  const eventTime = isoMs(input.timestamp ?? input.eventTime ?? input.ts);
  return { valid:true, event:{ ...input, eventId:String(input.eventId ?? input.id ?? `${source}:${eventTime ?? receivedAt}:${JSON.stringify(input).length}`), source, eventTime, receivedAt, schemaVersion, ingestMode:'normalized' } };
}
export function validateSchemaRecord(record, schema = {}) {
  const errors=[];
  for (const [field, rule] of Object.entries(schema)) {
    if (rule.required && !(field in (record||{}))) errors.push({field,code:'REQUIRED_MISSING'});
    if (field in (record||{}) && rule.type && record[field] !== null && typeof record[field] !== rule.type) errors.push({field,code:'TYPE_MISMATCH',expected:rule.type,actual:typeof record[field]});
  }
  return {valid:errors.length===0,errors};
}
export function deduplicateEvents(events=[], key='eventId') {
  const seen=new Set(), output=[], duplicates=[];
  for (const event of events) { const id=event?.[key]; if(id==null){output.push(event);continue;} const k=String(id); if(seen.has(k)){duplicates.push(k);continue;} seen.add(k); output.push(event); }
  return {events:output,duplicateCount:duplicates.length,duplicateIds:duplicates};
}
export function orderEventsByTime(events=[], {timestampField='eventTime', maxLatenessMs=30000, now=Date.now()}={}) {
  const valid=[], invalid=[];
  for(const event of events){const t=isoMs(event?.[timestampField]); if(t===null) invalid.push(event); else valid.push({...event,_sortTime:t,late:t<now-maxLatenessMs});}
  valid.sort((a,b)=>a._sortTime-b._sortTime);
  return {events:valid.map(({_sortTime,...e})=>e),invalidTimestampCount:invalid.length,lateEventCount:valid.filter(e=>e.late).length,watermark:now-maxLatenessMs};
}
export function createReplayCheckpoint({pipelineId='default',offset=0,sequence=0,updatedAt=new Date().toISOString()}={}) {
  return {pipelineId:String(pipelineId),offset:Math.max(0,Number(offset)||0),sequence:Math.max(0,Number(sequence)||0),updatedAt, durable:false,requiresWorkerStorage:true};
}
export function idempotencyKey(event, scope='tradelab') { return `${scope}:${String(event?.eventId ?? event?.id ?? JSON.stringify(event))}`; }
export function pipelineHealth({lastEventAt=null,now=Date.now(),lagMs=0,errorCount=0,processed=0,queueDepth=0}={}) {
  const age=lastEventAt==null?null:Math.max(0,now-(isoMs(lastEventAt)??now));
  const errorRate=processed>0?100*errorCount/processed:(errorCount?100:0);
  const status=age===null?'NO_DATA':age>60000?'STALE':lagMs>5000||queueDepth>5000||errorRate>3?'DEGRADED':'HEALTHY';
  return {status,eventAgeMs:age,lagMs:Number(lagMs)||0,errorRatePct:errorRate,queueDepth:Number(queueDepth)||0,checkedAt:new Date(now).toISOString()};
}
export function defineSemanticMetric({name,expression,description='',unit='count'}={}) {
  if(!safeKey(name)||!String(expression||'').trim()) return {valid:false,error:'Metric name/expression required'};
  return {valid:true,name,expression:String(expression).slice(0,500),description:String(description).slice(0,300),unit,version:1,execution:'server-side-required'};
}
export function cachePolicy({ttlSeconds=15,staleWhileRevalidateSeconds=30,cacheKey='market-summary'}={}) {
  return {cacheKey:String(cacheKey).slice(0,120),ttlSeconds:Math.max(0,Math.min(3600,Number(ttlSeconds)||0)),staleWhileRevalidateSeconds:Math.max(0,Math.min(86400,Number(staleWhileRevalidateSeconds)||0)),storage:'in-memory-config-only',enabled:false,requiresWorkerCache:true};
}
export function aggregateTimeSeries(events=[],{timestampField='eventTime',valueField='price',intervalMs=60000}={}) {
  const buckets=new Map();
  for(const e of events){const t=isoMs(e?.[timestampField]),v=Number(e?.[valueField]);if(t===null||!Number.isFinite(v))continue;const start=Math.floor(t/Math.max(1,intervalMs))*Math.max(1,intervalMs);const b=buckets.get(start)||{start,count:0,sum:0,min:Infinity,max:-Infinity};b.count++;b.sum+=v;b.min=Math.min(b.min,v);b.max=Math.max(b.max,v);buckets.set(start,b);}
  return [...buckets.values()].sort((a,b)=>a.start-b.start).map(b=>({...b,avg:b.sum/b.count,isoStart:new Date(b.start).toISOString()}));
}
export function detectSeriesAnomalies(points=[],{field='value',lookback=20,zThreshold=2.5}={}) {
  const baseline=points.slice(-Math.max(2,lookback)-1,-1).map(p=>Number(p[field])).filter(Number.isFinite);
  if(baseline.length<3)return {ready:false,reason:'INSUFFICIENT_HISTORY',anomalies:[]};
  const mean=baseline.reduce((a,b)=>a+b,0)/baseline.length, variance=baseline.reduce((a,b)=>a+(b-mean)**2,0)/baseline.length,sd=Math.sqrt(variance);
  const anomalies=points.slice(-1).filter(p=>Number.isFinite(Number(p[field]))&&sd>0&&Math.abs((Number(p[field])-mean)/sd)>=zThreshold).map(p=>({...p,zScore:(Number(p[field])-mean)/sd}));
  return {ready:true,baselineCount:baseline.length,mean,standardDeviation:sd,anomalies,method:'rolling-z-score-advisory'};
}
export function dashboardDrilldown({dashboardId='market',dimension='symbol',filters=[]}={}) {
  if(!safeKey(dimension))return {valid:false,error:'Invalid drilldown dimension'};
  return {valid:true,dashboardId,dimension,filters:filters.slice(0,20),action:'FILTER_AND_DRILL',requiresDataQuery:true};
}
export function buildAlertRule({name='Market freshness',metric='eventAgeMs',operator='>',threshold=60000,severity='warning',channels=['in-app']}={}) {
  const ops=new Set(['>','>=','<','<=','=','!=']);
  if(!safeKey(metric)||!ops.has(operator)||!Number.isFinite(Number(threshold)))return {valid:false,error:'Invalid alert rule'};
  return {valid:true,name:String(name).slice(0,100),metric,operator,threshold:Number(threshold),severity:['info','warning','critical'].includes(severity)?severity:'warning',channels:channels.filter(c=>['in-app','email','webhook','push'].includes(c)),enabled:false,requiresWorkerDelivery:true};
}
export function scheduledExport({name='Market data export',cadence='daily',format='csv',dataset='candles'}={}) {
  return {name:String(name).slice(0,100),cadence:['hourly','daily','weekly'].includes(cadence)?cadence:'daily',format:['csv','json'].includes(format)?format:'csv',dataset:safeKey(dataset)?dataset:'candles',enabled:false,requiresWorkerScheduler:true};
}
export function shareAndEmbedPolicy({resource='dashboard',access='read-only',expiresHours=24}={}) {
  return {resource,access:'read-only',expiresHours:Math.max(1,Math.min(720,Number(expiresHours)||24)),tokenIssued:false,embedEnabled:false,requiresSignedWorkerToken:true,requiresAclCheck:true};
}
export function accessPolicy({role='viewer',permissions=[]}={}) {
  const allowed=new Set(['viewer','analyst','operator','admin']);
  const roleName=allowed.has(role)?role:'viewer';
  const base={viewer:['read'],analyst:['read','analyze','export'],operator:['read','analyze','export','manage-alerts'],admin:['read','analyze','export','manage-alerts','manage-users','configure-pipelines']}[roleName];
  return {role:roleName,permissions:base.filter(p=>permissions.length===0||permissions.includes(p)),enforcement:'UI-advisory-only',requiresWorkerAuthorization:true};
}
export function securityReadiness({tls=true,atRestEncryption='platform-managed',auditLogging=false,rbac=false,secretStorage=false}={}) {
  return {tls,atRestEncryption,auditLogging,rbac,secretStorage,ready:tls&&atRestEncryption!=='none'&&auditLogging&&rbac&&secretStorage,missing:[!auditLogging?'AUDIT_LOGGING':null,!rbac?'SERVER_RBAC':null,!secretStorage?'WORKER_SECRET_STORAGE':null].filter(Boolean),note:'This checklist reports configuration claims; it does not verify infrastructure controls.'};
}
export function capacityRecommendation({eventsPerSecond=0,lagMs=0,queueDepth=0,errorRatePct=0}={}) {
  const score=(eventsPerSecond>1000?1:0)+(lagMs>3000?1:0)+(queueDepth>5000?1:0)+(errorRatePct>3?1:0);
  return {recommendation:score>=2?'REVIEW_CAPACITY_AND_PARTITIONING':'CURRENT_CAPACITY_SIGNAL_OK',signals:{eventsPerSecond,lagMs,queueDepth,errorRatePct},automatedProvisioning:false};
}
