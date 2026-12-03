import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBrokerPreTradeRisk, assertBrokerPreTradeRisk } from '../src/broker-risk-guard.js';

const order = { stopLoss: 90, estimatedRiskUsd: 100, estimatedNotionalUsd: 500 };
const verifiedAccount = { equity: 10000, balance: 10000 };
const riskSnapshot = { dailyLossUsd: 0, openRiskUsd: 100, peakEquity: 10000, currentEquity: 10000 };

test('allows a fully specified order within all default risk limits', () => {
  const result = evaluateBrokerPreTradeRisk({ order, verifiedAccount, riskSnapshot });
  assert.equal(result.allowed, true);
  assert.equal(result.riskPct, 1);
  assert.equal(result.projectedOpenRiskPct, 2);
});

test('fails closed when stop loss or verified risk snapshot is absent', () => {
  const result = evaluateBrokerPreTradeRisk({ order: { estimatedRiskUsd: 10, estimatedNotionalUsd: 100 }, verifiedAccount, riskSnapshot: {} });
  assert.equal(result.allowed, false);
  assert.match(result.reasons.join(' '), /stop-loss/);
  assert.match(result.reasons.join(' '), /daily realized loss snapshot/);
});

test('blocks per-trade risk above 1.5 percent equity', () => {
  const result = evaluateBrokerPreTradeRisk({ order: { ...order, estimatedRiskUsd: 151 }, verifiedAccount, riskSnapshot });
  assert.equal(result.allowed, false);
  assert.match(result.reasons.join(' '), /Trade risk exceeds/);
});

test('blocks daily loss, drawdown and aggregate open-risk breaches', () => {
  const result = evaluateBrokerPreTradeRisk({ order, verifiedAccount, riskSnapshot: { dailyLossUsd: 350, openRiskUsd: 250, peakEquity: 12000, currentEquity: 10000 } });
  assert.equal(result.allowed, false);
  assert.match(result.reasons.join(' '), /Daily loss limit/);
  assert.match(result.reasons.join(' '), /drawdown limit/);
  assert.match(result.reasons.join(' '), /aggregate open risk/);
});

test('throws a structured pre-trade risk denial instead of allowing submit', () => {
  assert.throws(() => assertBrokerPreTradeRisk({ order, verifiedAccount, riskSnapshot: {} }), error => error.code === 'PRE_TRADE_RISK_BLOCKED' && error.status === 403);
});
