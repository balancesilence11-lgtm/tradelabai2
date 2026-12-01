/**
 * TradeLab AI broker execution coordinator.
 *
 * This is the shared, fail-closed orchestration layer. It deliberately does not
 * implement a broker transport: MT5 and cTrader adapters must be supplied by
 * their respective authenticated bridges. A broker response is never treated
 * as a fill unless the adapter returns an explicit broker order identifier.
 */
import {
  BrokerExecutionError,
  validateBrokerOrder
} from './broker-execution-core.js';

const SAFE_ID = /^[A-Za-z0-9_-]{12,64}$/;
const nowIso = () => new Date().toISOString();

function executionError(code, message, status = 400) {
  return new BrokerExecutionError(code, message, status);
}

function validateAdapter(adapter, broker) {
  if (!adapter || typeof adapter.submitOrder !== 'function') {
    throw executionError('BROKER_ADAPTER_UNAVAILABLE', `No authenticated ${broker} execution adapter is configured.`, 503);
  }
  if (adapter.broker && String(adapter.broker).toLowerCase() !== broker) {
    throw executionError('BROKER_ADAPTER_MISMATCH', 'Execution adapter does not match the requested broker.', 409);
  }
}

/** In-memory test/development store. Production must inject a durable D1/KV store. */
export class MemoryExecutionIdempotencyStore {
  #records = new Map();
  async get(key) { return this.#records.get(key) || null; }
  async put(key, value) { this.#records.set(key, Object.freeze({ ...value })); }
}

export class BrokerExecutionCoordinator {
  #inFlight = new Map();

  constructor({ adapters = {}, idempotencyStore, policy = {} } = {}) {
    this.adapters = adapters;
    this.idempotencyStore = idempotencyStore;
    this.policy = Object.freeze({
      demoEnabled: false,
      liveEnabled: false,
      requireLiveApproval: true,
      maxRiskPercent: 1.5,
      ...policy
    });
    if (!idempotencyStore || typeof idempotencyStore.get !== 'function' || typeof idempotencyStore.put !== 'function') {
      throw executionError('IDEMPOTENCY_STORE_REQUIRED', 'A durable idempotency store must be configured before broker execution.', 503);
    }
  }

  async submit(input, context = {}) {
    const intent = validateBrokerOrder(input, { validationOnly: true });
    const { broker, environment, clientOrderId } = intent;
    const key = `${broker}:${environment}:${clientOrderId}`;

    if (environment === 'demo' && this.policy.demoEnabled !== true) {
      throw executionError('DEMO_EXECUTION_DISABLED', 'Broker demo order submission is disabled by execution policy.', 403);
    }
    if (environment === 'live') {
      if (this.policy.liveEnabled !== true) throw executionError('LIVE_EXECUTION_DISABLED', 'Live broker execution is disabled by execution policy.', 403);
      if (this.policy.requireLiveApproval && context.liveApproval !== true) {
        throw executionError('LIVE_APPROVAL_REQUIRED', 'Explicit live execution approval is required for this order.', 403);
      }
    }

    const adapter = this.adapters[broker];
    validateAdapter(adapter, broker);
    if (typeof adapter.verifyAccount !== 'function') {
      throw executionError('BROKER_ACCOUNT_VERIFICATION_REQUIRED', 'The broker adapter must verify the selected account and environment before submission.', 503);
    }

    const previous = await this.idempotencyStore.get(key);
    if (previous) return Object.freeze({ ...previous, duplicate: true });
    if (this.#inFlight.has(key)) return this.#inFlight.get(key);

    const operation = this.#submitOnce({ intent, adapter, context, key });
    this.#inFlight.set(key, operation);
    try {
      return await operation;
    } finally {
      this.#inFlight.delete(key);
    }
  }

  async #submitOnce({ intent, adapter, context, key }) {
    const account = await adapter.verifyAccount({
      environment: intent.environment,
      accountId: context.accountId,
      userId: context.userId
    });
    if (!account || account.authorized !== true || account.environment !== intent.environment) {
      throw executionError('BROKER_ACCOUNT_NOT_AUTHORIZED', 'The selected broker account is not authorized for the requested environment.', 403);
    }

    const submission = Object.freeze({
      ...intent,
      accountId: String(account.accountId || context.accountId || ''),
      requestedAt: nowIso(),
      executionState: 'SUBMITTING',
      submissionAllowed: true
    });

    let response;
    try {
      response = await adapter.submitOrder(submission, { account, userId: context.userId });
    } catch (error) {
      const failed = Object.freeze({
        ok: false, broker: intent.broker, environment: intent.environment,
        clientOrderId: intent.clientOrderId, executionState: 'SUBMISSION_UNKNOWN',
        submitted: true, reconciled: false,
        error: 'Broker transport failed after submission began; reconcile with broker before retrying.',
        detail: String(error?.message || 'Unknown broker transport error').slice(0, 240),
        updatedAt: nowIso()
      });
      await this.idempotencyStore.put(key, failed);
      return failed;
    }

    const brokerOrderId = String(response?.brokerOrderId || response?.orderId || '').trim();
    if (response?.accepted !== true || !brokerOrderId) {
      const rejected = Object.freeze({
        ok: false, broker: intent.broker, environment: intent.environment,
        clientOrderId: intent.clientOrderId, executionState: 'BROKER_REJECTED',
        submitted: true, accepted: false, reconciled: true,
        error: String(response?.error || 'Broker did not confirm order acceptance.').slice(0, 240),
        updatedAt: nowIso()
      });
      await this.idempotencyStore.put(key, rejected);
      return rejected;
    }

    const accepted = Object.freeze({
      ok: true, broker: intent.broker, environment: intent.environment,
      accountId: submission.accountId, clientOrderId: intent.clientOrderId,
      brokerOrderId, executionState: 'BROKER_ACCEPTED',
      submitted: true, accepted: true, filled: response.filled === true,
      fillPrice: Number.isFinite(Number(response.fillPrice)) ? Number(response.fillPrice) : null,
      brokerStatus: String(response.status || (response.filled ? 'FILLED' : 'ACCEPTED')).slice(0, 40),
      updatedAt: nowIso()
    });
    await this.idempotencyStore.put(key, accepted);
    return accepted;
  }
}

export function createBrokerExecutionCoordinator(options) {
  return new BrokerExecutionCoordinator(options);
}
