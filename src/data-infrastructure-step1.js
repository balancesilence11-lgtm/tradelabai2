/**
 * TradeLab Data Infrastructure Step 1 foundations.
 * Local analytics/configuration helpers only; durable CDC, SQL execution,
 * scheduled jobs, sharing and elastic provisioning require authenticated Worker services.
 */
const safeName = v => /^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(String(v || ''));
const clone = v => JSON.parse(JSON.stringify(v));

export function discoverSchema(rows = []) {
  const fields = new Map();
  for (const row of rows.slice(0, 1000)) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    for (const [key, value] of Object.entries(row)) {
      const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
      const item = fields.get(key) || { name: key, types: new Set(), nullable: false, seen: 0 };
      item.types.add(type); item.nullable ||= value === null; item.seen++; fields.set(key, item);
    }
  }
  return [...fields.values()].map(x => ({ ...x, types: [...x.types], mixed: x.types.size > 1 }));
}

export function assessSchemaEvolution(previous = [], next = []) {
  const oldMap = new Map(previous.map(f => [f.name, f])), newMap = new Map(next.map(f => [f.name, f]));
  const added = next.filter(f => !oldMap.has(f.name)).map(f => f.name);
  const removed = previous.filter(f => !newMap.has(f.name)).map(f => f.name);
  const changed = next.filter(f => oldMap.has(f.name) && JSON.stringify([...(f.types || [])].sort()) !== JSON.stringify([...(oldMap.get(f.name).types || [])].sort())).map(f => f.name);
  return { added, removed, changed, compatible: removed.length === 0 && changed.length === 0, policy: 'additive-compatible; removals/type changes require explicit migration' };
}

export function captureChanges(before = {}, after = {}, key = 'id') {
  const getId = row => row?.[key] == null ? null : String(row[key]);
  const a = new Map(before.map(row => [getId(row), row]).filter(([id]) => id !== null));
  const b = new Map(after.map(row => [getId(row), row]).filter(([id]) => id !== null));
  const events = [];
  for (const [id, row] of b) events.push({ type: a.has(id) ? (JSON.stringify(a.get(id)) === JSON.stringify(row) ? 'UNCHANGED' : 'UPDATE') : 'INSERT', key: id, before: a.get(id) || null, after: row });
  for (const [id, row] of a) if (!b.has(id)) events.push({ type: 'DELETE', key: id, before: row, after: null });
  return events.filter(e => e.type !== 'UNCHANGED').map((e, index) => ({ ...e, eventId: `${e.type}:${e.key}:${index}`, capturedAt: new Date().toISOString() }));
}

export function windowEvents(events = [], { size = 10, type = 'tumbling', timestampField = 'timestamp', now = Date.now() } = {}) {
  const valid = events.map(e => ({ ...e, _ts: Date.parse(e[timestampField] ?? e.capturedAt ?? '') })).filter(e => Number.isFinite(e._ts));
  const width = Math.max(1, Number(size) || 10), buckets = new Map();
  valid.forEach(e => {
    let start;
    if (type === 'session') start = Math.floor(e._ts / (width * 60000));
    else if (type === 'sliding') start = Math.floor(e._ts / 1000 / width) * width;
    else start = Math.floor(e._ts / (width * 1000)) * width * 1000;
    const k = `${type}:${start}`; const b = buckets.get(k) || { window: k, start, events: [], count: 0, late: 0 };
    b.events.push(e); b.count++; if (e._ts < now - width * 1000) b.late++; buckets.set(k, b);
  });
  return [...buckets.values()].map(b => ({ ...b, events: b.events.map(({_ts,...e})=>e), watermark: now - width * 1000, lateEventCount: b.late }));
}

export function createBoundedEventQueue({ maxSize = 1000, overflow = 'reject' } = {}) {
  const items = []; let rejected = 0, dropped = 0;
  return {
    push(event) { if (items.length >= maxSize) { if (overflow === 'drop-oldest') { items.shift(); dropped++; } else { rejected++; return { accepted: false, reason: 'BACKPRESSURE' }; } } items.push(event); return { accepted: true, depth: items.length }; },
    drain(limit = items.length) { return items.splice(0, Math.max(0, limit)); },
    metrics() { return { depth: items.length, maxSize, rejected, dropped, backpressured: rejected + dropped > 0 }; }
  };
}

export function createDeadLetter(event, error, attempts = 1) {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2,9)}`, event, error: String(error?.message || error || 'processing failed').slice(0,500), attempts: Math.max(1, Number(attempts) || 1), failedAt: new Date().toISOString(), status: 'PENDING_REVIEW', replayable: true };
}

export function buildLineageGraph(nodes = [], edges = []) {
  const ids = new Set(nodes.map(n => n.id));
  const validEdges = edges.filter(e => ids.has(e.from) && ids.has(e.to));
  return { nodes: nodes.map(n => ({...n})), edges: validEdges, orphanEdges: edges.length - validEdges.length, sources: nodes.filter(n => !validEdges.some(e => e.to === n.id)).map(n => n.id), sinks: nodes.filter(n => !validEdges.some(e => e.from === n.id)).map(n => n.id) };
}

export function toColumnarBatch(rows = []) {
  const schema = discoverSchema(rows), columns = {};
  schema.forEach(field => { columns[field.name] = rows.map(row => row?.[field.name] ?? null); });
  return { format: 'columnar-json-batch', rowCount: rows.length, schema, columns, note: 'In-memory column-oriented representation; not Parquet/warehouse persistence.' };
}

const ALLOWED_OPERATORS = new Set(['=', '!=', '>', '>=', '<', '<=', 'LIKE', 'IN']);
export function buildParameterizedSelect({ table, columns = ['*'], filters = [], limit = 100, orderBy = null, direction = 'ASC' } = {}, allowedTables = []) {
  if (!safeName(table) || !allowedTables.includes(table)) return { valid: false, error: 'Table is not allowlisted.' };
  if (!columns.length || columns.some(c => c !== '*' && !safeName(c))) return { valid: false, error: 'Invalid column selection.' };
  const binds = [], clauses = [];
  for (const f of filters) {
    if (!safeName(f.field) || !ALLOWED_OPERATORS.has(f.operator)) return { valid: false, error: 'Invalid filter field/operator.' };
    if (f.operator === 'IN') { if (!Array.isArray(f.value) || !f.value.length || f.value.length > 100) return { valid: false, error: 'IN requires 1–100 values.' }; clauses.push(`${f.field} IN (${f.value.map(()=>'?').join(',')})`); binds.push(...f.value); }
    else { clauses.push(`${f.field} ${f.operator} ?`); binds.push(f.value); }
  }
  if (orderBy && !safeName(orderBy)) return { valid: false, error: 'Invalid orderBy field.' };
  return { valid: true, sql: `SELECT ${columns.join(', ')} FROM ${table}${clauses.length ? ` WHERE ${clauses.join(' AND ')}` : ''}${orderBy ? ` ORDER BY ${orderBy} ${direction === 'DESC' ? 'DESC' : 'ASC'}` : ''} LIMIT ?`, binds: [...binds, Math.max(1, Math.min(1000, Number(limit) || 100))], note: 'Parameterized query template; execute only in authenticated server-side D1/SQL service.' };
}

export function applyIncrementalView(existing = [], incoming = [], key = 'id') {
  const map = new Map(existing.map(row => [String(row[key]), row]));
  incoming.forEach(row => { if (row?.[key] != null) map.set(String(row[key]), row); });
  return [...map.values()];
}

export function buildReportDefinition({ name = 'TradeLab report', cadence = 'daily', dataset = 'market-events', format = 'csv' } = {}) {
  return { name: String(name).slice(0,100), cadence: ['hourly','daily','weekly'].includes(cadence) ? cadence : 'daily', dataset: safeName(dataset) ? dataset : 'market_events', format: ['csv','json'].includes(format) ? format : 'csv', enabled: false, requiresAuthenticatedScheduler: true };
}

export function createDashboardShareManifest({ dashboardId, access = 'read-only', expiresAt = null } = {}) {
  if (!safeName(dashboardId)) return { valid: false, error: 'Invalid dashboard id.' };
  return { valid: true, dashboardId, access: access === 'read-only' ? 'read-only' : 'read-only', expiresAt, shareEnabled: false, note: 'Manifest only; a signed Worker share token and ACL must be created server-side.' };
}

export function assessElasticScaling(metrics = {}) {
  const depth = Number(metrics.queueDepth || 0), lagMs = Number(metrics.pipelineLagMs || 0), errorRate = Number(metrics.errorRatePct || 0);
  return { scaleRecommended: depth > 5000 || lagMs > 3000 || errorRate > 5, signals: { queueDepth: depth, pipelineLagMs: lagMs, errorRatePct: errorRate }, action: 'OBSERVE_AND_ALERT', note: 'Cloudflare platform scales managed compute; this helper does not provision resources or guarantee elastic storage.' };
}
