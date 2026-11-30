/**
 * TradeLab AI MT5 execution bridge — Phase 2 foundation.
 * This module defines the authenticated bridge protocol and terminal state
 * validation. It deliberately does not send orders or enable live execution.
 */
import { BrokerExecutionError, normalizeBrokerSymbol, validateBrokerOrder } from './broker-execution-core.js';

export const MT5_BRIDGE_CONFIG = Object.freeze({
  protocolVersion: 1,
  broker: 'mt5',
  authoritativeSymbol: 'US30',
  heartbeatMaxAgeMs: 30_000,
  maxClockSkewMs: 30_000,
  maxPayloadBytes: 64 * 1024,
  orderSubmissionEnabled: false,
  demoExecutionEnabled: false,
  liveExecutionEnabled: false
});

const text = (v, n = 80) => String(v ?? '').trim().slice(0, n);
const positive = v => Number.isFinite(Number(v)) && Number(v) > 0;

export function validateMT5Heartbeat(input, now = Date.now()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new BrokerExecutionError('MT5_HEARTBEAT_INVALID', 'Terminal heartbeat must be an object.');
  }
  const accountLogin = text(input.accountLogin, 32);
  const server = text(input.server, 80);
  const brokerSymbol = text(input.brokerSymbol, 32);
  const timestampMs = Number(input.timestampMs);
  const connected = input.connected === true;
  const terminalBuild = Number(input.terminalBuild);
  if (!/^[0-9]{1,32}$/.test(accountLogin)) throw new BrokerExecutionError('MT5_ACCOUNT_INVALID', 'A numeric MT5 account login is required.');
  if (!server || !brokerSymbol) throw new BrokerExecutionError('MT5_TERMINAL_INVALID', 'MT5 server and broker symbol are required.');
  if (!Number.isFinite(timestampMs) || timestampMs <= 0 || timestampMs > now + MT5_BRIDGE_CONFIG.maxClockSkewMs || now - timestampMs > MT5_BRIDGE_CONFIG.heartbeatMaxAgeMs) {
    throw new BrokerExecutionError('MT5_HEARTBEAT_STALE', 'MT5 terminal heartbeat is stale or has an invalid timestamp.');
  }
  if (!Number.isInteger(terminalBuild) || terminalBuild < 1) throw new BrokerExecutionError('MT5_BUILD_INVALID', 'A valid MT5 terminal build number is required.');
  return Object.freeze({
    broker: 'mt5', accountLogin, server, brokerSymbol,
    symbol: 'US30', terminalBuild, connected,
    timestampMs, receivedAt: new Date(now).toISOString(),
    state: connected ? 'CONNECTED_READ_ONLY' : 'DISCONNECTED'
  });
}

export function validateMT5ExecutionRequest(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new BrokerExecutionError('MT5_REQUEST_INVALID', 'MT5 execution request must be an object.');
  }
  const normalized = validateBrokerOrder({ ...input, broker: 'mt5' }, { validationOnly: true });
  const symbol = normalizeBrokerSymbol('mt5', input.symbol, input.brokerSymbol || input.symbol);
  if (symbol !== MT5_BRIDGE_CONFIG.authoritativeSymbol) {
    throw new BrokerExecutionError('MT5_SYMBOL_NOT_ALLOWED', 'The initial MT5 execution bridge is restricted to US30.');
  }
  return Object.freeze({ ...normalized, symbol: 'US30', brokerSymbol: 'US30', executionState: 'VALIDATED_NOT_SUBMITTED', submissionAllowed: false });
}

export function createMT5ExecutionStatus(heartbeat = null) {
  const terminalOnline = heartbeat?.state === 'CONNECTED_READ_ONLY';
  return Object.freeze({
    ok: true,
    broker: 'mt5',
    protocolVersion: MT5_BRIDGE_CONFIG.protocolVersion,
    symbol: 'US30',
    terminal: terminalOnline ? 'CONNECTED' : 'NOT_CONNECTED',
    terminalState: terminalOnline ? 'READ_ONLY' : 'UNAVAILABLE',
    demoExecution: 'DISABLED',
    liveExecution: 'DISABLED',
    orderSubmissionEnabled: false,
    executionGate: 'CLOSED',
    nextDevelopmentStep: 'AUTHENTICATED_COMMAND_ACK_BRIDGE_AND_BROKER_INTEGRATION_TESTS'
  });
}

export function rejectMT5Submission() {
  return Object.freeze({
    ok: false,
    accepted: false,
    submitted: false,
    code: 'MT5_EXECUTION_GATE_CLOSED',
    error: 'MT5 order submission is not enabled. No order was sent to the terminal.',
    executionGate: 'CLOSED'
  });
}

export function validateMT5Quote(input) {
  if (!input || typeof input !== 'object' || !positive(input.bid) || !positive(input.ask) || Number(input.ask) < Number(input.bid)) {
    throw new BrokerExecutionError('MT5_QUOTE_INVALID', 'MT5 bid and ask must be valid positive prices with ask >= bid.');
  }
  const timestampMs = Number(input.timestampMs);
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) throw new BrokerExecutionError('MT5_QUOTE_TIME_INVALID', 'A valid quote timestamp is required.');
  return Object.freeze({ bid: Number(input.bid), ask: Number(input.ask), spread: Number(input.ask) - Number(input.bid), timestampMs });
}
