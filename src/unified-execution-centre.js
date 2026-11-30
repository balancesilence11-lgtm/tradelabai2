/** Shared read-model for the TradeLab AI MT5 + cTrader execution centre. */
import { getBrokerExecutionStatus } from './broker-execution-core.js';

export function buildUnifiedExecutionCentre({ mt5Heartbeat = null, ctraderConnection = null, selectedBroker = 'mt5', selectedEnvironment = 'demo' } = {}) {
  const base = getBrokerExecutionStatus();
  const mt5Online = Boolean(mt5Heartbeat?.connected === true && Date.now() - Number(mt5Heartbeat.timestampMs) <= 30_000);
  const ctraderAuthorized = Boolean(ctraderConnection?.authorized === true && ctraderConnection?.accountId);
  const broker = ['mt5', 'ctrader'].includes(String(selectedBroker).toLowerCase()) ? String(selectedBroker).toLowerCase() : 'mt5';
  const environment = ['demo', 'live'].includes(String(selectedEnvironment).toLowerCase()) ? String(selectedEnvironment).toLowerCase() : 'demo';
  return Object.freeze({
    ...base,
    selectedBroker: broker,
    selectedEnvironment: environment,
    connection: {
      mt5: { connected: mt5Online, accountLogin: mt5Online ? String(mt5Heartbeat.accountLogin || '') : null, server: mt5Online ? String(mt5Heartbeat.server || '') : null, state: mt5Online ? 'READ_ONLY_CONNECTED' : 'NOT_CONNECTED' },
      ctrader: { connected: ctraderAuthorized, accountId: ctraderAuthorized ? String(ctraderConnection.accountId) : null, environment: ctraderAuthorized ? ctraderConnection.environment || 'demo' : null, state: ctraderAuthorized ? 'OAUTH_AUTHORIZED_TRANSPORT_PENDING' : 'NOT_CONNECTED' }
    },
    openPositions: [],
    pendingOrders: [],
    orderHistory: [],
    executionAvailable: false,
    message: 'Broker connections and execution interfaces are not yet fully integrated. No orders can be submitted.'
  });
}
