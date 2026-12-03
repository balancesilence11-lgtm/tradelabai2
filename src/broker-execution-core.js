/**
 * TradeLab AI shared broker execution core.
 * Validation and risk controls only: broker order submission is deliberately
 * unavailable until the MT5 terminal bridge and cTrader Open API transport
 * have passed account-specific integration tests and explicit live approval.
 */
export const BROKER_EXECUTION_CONFIG = Object.freeze({
  liveExecutionEnabled: false,
  demoExecutionEnabled: false,
  maxNotionalUsd: 1000,
  maxQuantity: 100,
  maxRiskPercent: 1.5,
  maxOpenOrdersPerRequest: 1,
  supportedBrokers: Object.freeze(['mt5', 'ctrader']),
  supportedOrderTypes: Object.freeze(['MARKET', 'LIMIT', 'STOP']),
  supportedSides: Object.freeze(['BUY', 'SELL'])
});

const finitePositive = value => Number.isFinite(Number(value)) && Number(value) > 0;
const safeText = (value, max = 80) => String(value ?? '').trim().slice(0, max);

export class BrokerExecutionError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'BrokerExecutionError';
    this.code = code;
    this.status = status;
  }
}

export function normalizeBrokerSymbol(broker, symbol, brokerSymbol) {
  const provider = safeText(broker, 20).toLowerCase();
  const requested = safeText(brokerSymbol || symbol, 40).toUpperCase();
  if (!BROKER_EXECUTION_CONFIG.supportedBrokers.includes(provider)) {
    throw new BrokerExecutionError('BROKER_UNSUPPORTED', 'Only MT5 and cTrader are supported.');
  }
  if (!/^[A-Z0-9._-]{2,40}$/.test(requested)) {
    throw new BrokerExecutionError('SYMBOL_INVALID', 'A valid broker symbol is required.');
  }
  // Preserve the user's canonical US30 mapping for MT5.
  if (provider === 'mt5' && (requested === 'US30' || safeText(symbol, 40).toUpperCase() === 'US30')) return 'US30';
  return requested;
}

function validateProtection(side, entry, stopLoss, takeProfit) {
  if (!entry) return;
  if (stopLoss !== null && ((side === 'BUY' && stopLoss >= entry) || (side === 'SELL' && stopLoss <= entry))) {
    throw new BrokerExecutionError('STOP_LOSS_SIDE_INVALID', 'Stop-loss must be below entry for BUY and above entry for SELL.');
  }
  if (takeProfit !== null && ((side === 'BUY' && takeProfit <= entry) || (side === 'SELL' && takeProfit >= entry))) {
    throw new BrokerExecutionError('TAKE_PROFIT_SIDE_INVALID', 'Take-profit must be above entry for BUY and below entry for SELL.');
  }
}

export function validateBrokerOrder(input, options = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new BrokerExecutionError('ORDER_INVALID', 'Order payload must be an object.');
  const broker = safeText(input.broker, 20).toLowerCase();
  if (!BROKER_EXECUTION_CONFIG.supportedBrokers.includes(broker)) throw new BrokerExecutionError('BROKER_UNSUPPORTED', 'Only MT5 and cTrader are supported.');
  const environment = safeText(input.environment || 'demo', 12).toLowerCase();
  if (!['demo', 'live'].includes(environment)) throw new BrokerExecutionError('ENVIRONMENT_INVALID', 'Environment must be demo or live.');
  const symbol = normalizeBrokerSymbol(broker, input.symbol, input.brokerSymbol);
  const side = safeText(input.side, 8).toUpperCase();
  const orderType = safeText(input.orderType || 'MARKET', 12).toUpperCase();
  const quantity = Number(input.quantity);
  if (!BROKER_EXECUTION_CONFIG.supportedSides.includes(side)) throw new BrokerExecutionError('SIDE_INVALID', 'Side must be BUY or SELL.');
  if (!BROKER_EXECUTION_CONFIG.supportedOrderTypes.includes(orderType)) throw new BrokerExecutionError('ORDER_TYPE_INVALID', 'Order type must be MARKET, LIMIT or STOP.');
  if (!finitePositive(quantity)) throw new BrokerExecutionError('QUANTITY_INVALID', 'Quantity must be greater than zero.');
  if (quantity > BROKER_EXECUTION_CONFIG.maxQuantity) throw new BrokerExecutionError('QUANTITY_LIMIT', 'Quantity exceeds the initial safety limit.');

  const price = input.price == null ? null : Number(input.price);
  const stopLoss = input.stopLoss == null ? null : Number(input.stopLoss);
  const takeProfit = input.takeProfit == null ? null : Number(input.takeProfit);
  if (orderType !== 'MARKET' && !finitePositive(price)) throw new BrokerExecutionError('PRICE_REQUIRED', 'Limit and stop orders require a valid price.');
  if (price !== null && !finitePositive(price)) throw new BrokerExecutionError('PRICE_INVALID', 'Price must be greater than zero.');
  if (stopLoss !== null && !finitePositive(stopLoss)) throw new BrokerExecutionError('STOP_LOSS_INVALID', 'Stop-loss must be greater than zero.');
  if (takeProfit !== null && !finitePositive(takeProfit)) throw new BrokerExecutionError('TAKE_PROFIT_INVALID', 'Take-profit must be greater than zero.');
  if (stopLoss !== null && takeProfit !== null && stopLoss === takeProfit) throw new BrokerExecutionError('PROTECTION_LEVELS_INVALID', 'Stop-loss and take-profit cannot be equal.');
  validateProtection(side, price, stopLoss, takeProfit);

  const clientOrderId = safeText(input.clientOrderId, 64);
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(clientOrderId)) throw new BrokerExecutionError('CLIENT_ORDER_ID_INVALID', 'A unique clientOrderId of 12–64 safe characters is required.');

  const accountEquity = input.accountEquity == null ? null : Number(input.accountEquity);
  const riskPercent = input.riskPercent == null ? null : Number(input.riskPercent);
  const estimatedRiskUsd = input.estimatedRiskUsd == null ? null : Number(input.estimatedRiskUsd);
  const estimatedNotionalUsd = input.estimatedNotionalUsd == null ? null : Number(input.estimatedNotionalUsd);
  if (accountEquity !== null && !finitePositive(accountEquity)) throw new BrokerExecutionError('EQUITY_INVALID', 'Account equity must be a positive number.');
  if (riskPercent !== null && (!Number.isFinite(riskPercent) || riskPercent <= 0 || riskPercent > BROKER_EXECUTION_CONFIG.maxRiskPercent)) {
    throw new BrokerExecutionError('RISK_LIMIT_EXCEEDED', `Risk percentage must be greater than zero and no more than ${BROKER_EXECUTION_CONFIG.maxRiskPercent}%.`);
  }
  if (estimatedRiskUsd !== null && !finitePositive(estimatedRiskUsd)) throw new BrokerExecutionError('ESTIMATED_RISK_INVALID', 'Estimated monetary risk must be positive.');
  if (estimatedNotionalUsd !== null && !finitePositive(estimatedNotionalUsd)) throw new BrokerExecutionError('ESTIMATED_NOTIONAL_INVALID', 'Estimated order notional must be positive.');
  if (estimatedNotionalUsd !== null && estimatedNotionalUsd > BROKER_EXECUTION_CONFIG.maxNotionalUsd) {
    throw new BrokerExecutionError('NOTIONAL_LIMIT_EXCEEDED', `Estimated order notional exceeds the USD ${BROKER_EXECUTION_CONFIG.maxNotionalUsd} per-order limit.`);
  }
  if (accountEquity !== null && estimatedRiskUsd !== null && estimatedRiskUsd > accountEquity * BROKER_EXECUTION_CONFIG.maxRiskPercent / 100) {
    throw new BrokerExecutionError('RISK_LIMIT_EXCEEDED', 'Estimated loss exceeds the configured account-equity risk limit.');
  }

  if (environment === 'live' && options.validationOnly !== true && !(options.liveExecutionEnabled === true && BROKER_EXECUTION_CONFIG.liveExecutionEnabled)) {
    throw new BrokerExecutionError('LIVE_EXECUTION_DISABLED', 'Live broker execution is disabled pending production authorization and integration verification.', 403);
  }
  if (environment === 'demo' && options.validationOnly !== true && !(options.demoExecutionEnabled === true && BROKER_EXECUTION_CONFIG.demoExecutionEnabled)) {
    throw new BrokerExecutionError('DEMO_EXECUTION_DISABLED', 'Demo order submission is not enabled yet.', 403);
  }

  return Object.freeze({
    broker, environment, symbol, side, orderType, quantity, price, stopLoss, takeProfit,
    accountEquity, riskPercent, estimatedRiskUsd, estimatedNotionalUsd, clientOrderId,
    requestedAt: new Date().toISOString(), executionState: 'VALIDATED_NOT_SUBMITTED', submissionAllowed: false
  });
}

export function getBrokerExecutionStatus() {
  return Object.freeze({
    ok: true,
    brokers: {
      mt5: { available: true, marketData: 'EXISTING_READ_ONLY_BRIDGE', terminalExecutionBridge: 'NOT_INTEGRATED', demoExecution: 'DISABLED', liveExecution: 'DISABLED', preferredSymbol: 'US30' },
      ctrader: { available: true, authorization: 'EXISTING_OAUTH_FLOW', openApiTransport: 'NOT_INTEGRATED', accountSync: 'NOT_IMPLEMENTED', demoExecution: 'DISABLED', liveExecution: 'DISABLED' }
    },
    executionGate: 'CLOSED', orderSubmissionEnabled: false, liveExecutionEnabled: false,
    productionReady: false,
    blockers: ['MT5 authenticated command/acknowledgement bridge is not integrated.', 'cTrader authenticated Open API transport and account reconciliation are not integrated.', 'Broker-specific live/demo integration tests and explicit account authorization are pending.']
  });
}
