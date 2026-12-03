/** Server-side pre-submit risk policy. Missing/stale/untrusted risk inputs fail closed. */
export const BROKER_RISK_DEFAULTS = Object.freeze({
  maxRiskPerTradePct: 1.5,
  maxDailyLossPct: 3,
  maxDrawdownPct: 10,
  maxAggregateOpenRiskPct: 3,
  maxOrderNotionalUsd: 1000,
  maxOrdersPerSubmission: 1
});

const positive = value => Number.isFinite(Number(value)) && Number(value) > 0;

export function evaluateBrokerPreTradeRisk({ order, verifiedAccount, riskSnapshot = {}, limits = {} } = {}) {
  const policy = { ...BROKER_RISK_DEFAULTS, ...limits };
  const reasons = [];
  const equity = Number(verifiedAccount?.equity ?? verifiedAccount?.balance);
  const riskUsd = Number(order?.estimatedRiskUsd);
  const notionalUsd = Number(order?.estimatedNotionalUsd);
  const dailyLossUsd = Number(riskSnapshot.dailyLossUsd);
  const openRiskUsd = Number(riskSnapshot.openRiskUsd);
  const peakEquity = Number(riskSnapshot.peakEquity);
  const currentEquity = Number(riskSnapshot.currentEquity ?? equity);

  if (!positive(equity)) reasons.push('Verified broker account equity/balance is unavailable.');
  if (!positive(order?.stopLoss)) reasons.push('A protective stop-loss is mandatory for broker execution.');
  if (!positive(riskUsd)) reasons.push('Estimated monetary loss at stop-loss is required; client-side risk estimates must be validated upstream.');
  if (!positive(notionalUsd)) reasons.push('Estimated order notional is required for exposure checks.');
  if (!Number.isFinite(dailyLossUsd) || dailyLossUsd < 0) reasons.push('Verified daily realized loss snapshot is missing or invalid.');
  if (!Number.isFinite(openRiskUsd) || openRiskUsd < 0) reasons.push('Verified aggregate open-risk snapshot is missing or invalid.');
  if (!positive(peakEquity)) reasons.push('Verified peak equity for drawdown tracking is missing.');
  if (!positive(currentEquity)) reasons.push('Current verified equity is missing or invalid.');

  for (const [key, value] of Object.entries(policy)) {
    if (!positive(value)) reasons.push(`Risk policy ${key} is invalid.`);
  }
  if (positive(equity) && positive(riskUsd) && riskUsd > equity * policy.maxRiskPerTradePct / 100) {
    reasons.push(`Trade risk exceeds ${policy.maxRiskPerTradePct}% of verified equity.`);
  }
  if (positive(equity) && positive(notionalUsd) && notionalUsd > policy.maxOrderNotionalUsd) {
    reasons.push(`Order notional exceeds the USD ${policy.maxOrderNotionalUsd} cap.`);
  }
  if (Number.isFinite(dailyLossUsd) && positive(equity) && dailyLossUsd >= equity * policy.maxDailyLossPct / 100) {
    reasons.push(`Daily loss limit reached (${policy.maxDailyLossPct}%).`);
  }
  const drawdownPct = positive(peakEquity) && Number.isFinite(currentEquity)
    ? Math.max(0, (peakEquity - currentEquity) / peakEquity * 100) : Infinity;
  if (drawdownPct >= policy.maxDrawdownPct) reasons.push(`Maximum equity drawdown limit reached (${policy.maxDrawdownPct}%).`);
  const projectedOpenRiskPct = positive(equity) && Number.isFinite(openRiskUsd) && positive(riskUsd)
    ? (openRiskUsd + riskUsd) / equity * 100 : Infinity;
  if (projectedOpenRiskPct > policy.maxAggregateOpenRiskPct) {
    reasons.push(`Projected aggregate open risk exceeds ${policy.maxAggregateOpenRiskPct}% of equity.`);
  }
  return { allowed: reasons.length === 0, reasons, equity: positive(equity) ? equity : null,
    riskUsd: positive(riskUsd) ? riskUsd : null, riskPct: positive(equity) && positive(riskUsd) ? riskUsd / equity * 100 : null,
    notionalUsd: positive(notionalUsd) ? notionalUsd : null, dailyLossUsd: Number.isFinite(dailyLossUsd) ? dailyLossUsd : null,
    drawdownPct, projectedOpenRiskPct, limits: policy };
}

export function assertBrokerPreTradeRisk(args) {
  const result = evaluateBrokerPreTradeRisk(args);
  if (!result.allowed) {
    const error = new Error(`PRE_TRADE_RISK_BLOCKED: ${result.reasons.join(' ')}`);
    error.code = 'PRE_TRADE_RISK_BLOCKED';
    error.status = 403;
    error.risk = result;
    throw error;
  }
  return result;
}
