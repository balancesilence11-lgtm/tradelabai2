import { validateBrokerOrder, BrokerExecutionError } from './broker-execution-core.js';
import { assertBrokerPreTradeRisk } from './broker-risk-guard.js';

/**
 * Idempotency store contract: get(key) and set(key, value).
 * Replace the memory implementation with a transactional D1/KV-backed store
 * before enabling this coordinator in a production execution path.
 */
export class MemoryExecutionIdempotencyStore {
  #records = new Map();
  async get(key) { return this.#records.get(String(key)) ?? null; }
  async set(key, value) { this.#records.set(String(key), structuredClone(value)); return true; }
}

function fail(code, message, status = 400) {
  return new BrokerExecutionError(code, message, status);
}

function normalizeResult(record, duplicate = false) {
  return { ...record, duplicate };
}

export class BrokerExecutionCoordinator {
  constructor({ adapters = {}, idempotencyStore, policy = {}, riskLimits = {} } = {}) {
    if (!idempotencyStore || typeof idempotencyStore.get !== 'function' || typeof idempotencyStore.set !== 'function') {
      throw new TypeError('A durable idempotency store is required.');
    }
    this.adapters = adapters;
    this.idempotencyStore = idempotencyStore;
    this.policy = Object.freeze({ demoEnabled: false, liveEnabled: false, ...policy });
    this.riskLimits = Object.freeze({ ...riskLimits });
    this.inFlight = new Map();
  }

  async submit(input, context = {}) {
    if (!input || typeof input !== 'object') throw fail('ORDER_INVALID', 'Order payload must be an object.');
    const broker = String(input.broker || '').trim().toLowerCase();
    const environment = String(input.environment || 'demo').trim().toLowerCase();
    const clientOrderId = String(input.clientOrderId || '').trim();
    if (!clientOrderId) throw fail('CLIENT_ORDER_ID_INVALID', 'A client order ID is required.');

    if (environment === 'live') {
      // Live execution remains categorically disabled in the shared core.
      if (context.liveApproval !== true || this.policy.liveEnabled !== true) {
        throw fail('LIVE_APPROVAL_REQUIRED', 'Explicit live approval and live policy authorization are required.', 403);
      }
      throw fail('LIVE_EXECUTION_DISABLED', 'Live execution remains disabled pending production authorization.', 403);
    }
    if (environment !== 'demo') throw fail('ENVIRONMENT_INVALID', 'Environment must be demo or live.');
    if (this.policy.demoEnabled !== true) throw fail('DEMO_EXECUTION_DISABLED', 'Demo execution is disabled by policy.', 403);

    const adapter = this.adapters[broker];
    if (!adapter || typeof adapter.verifyAccount !== 'function' || typeof adapter.submitOrder !== 'function') {
      throw fail('BROKER_ADAPTER_UNAVAILABLE', 'The selected broker adapter is unavailable.', 503);
    }

    const key = `${String(context.userId || 'anonymous')}:${broker}:${String(context.accountId || input.accountId || 'default')}:${clientOrderId}`;
    const existing = await this.idempotencyStore.get(key);
    if (existing) return normalizeResult(existing, true);
    if (this.inFlight.has(key)) return normalizeResult(await this.inFlight.get(key), true);

    const task = this.#submitNew({ input, context, adapter, broker, key });
    this.inFlight.set(key, task);
    try {
      return await task;
    } finally {
      this.inFlight.delete(key);
    }
  }

  async #submitNew({ input, context, adapter, broker, key }) {
    const account = await adapter.verifyAccount({
      userId: context.userId,
      accountId: context.accountId || input.accountId,
      environment: 'demo'
    });
    const expectedAccountId = context.accountId || input.accountId;
    if (!account || account.authorized !== true || String(account.environment).toLowerCase() !== 'demo' ||
        (expectedAccountId && String(account.accountId) !== String(expectedAccountId))) {
      throw fail('BROKER_ACCOUNT_NOT_AUTHORIZED', 'Broker account is not authorized for this user and demo environment.', 403);
    }

    // validationOnly bypasses the core's global submission gate for validation
    // only. Actual submission still requires the explicit demo policy above.
    const order = validateBrokerOrder({ ...input, environment: 'demo' }, { validationOnly: true });
    // Account/risk data must come from a verified broker adapter or trusted server snapshot,
    // never from a browser-supplied account-equity field alone. Fail closed if unavailable.
    const risk = assertBrokerPreTradeRisk({
      order, verifiedAccount: account,
      riskSnapshot: context.riskSnapshot || account.riskSnapshot || {},
      limits: this.riskLimits
    });
    const pending = {
      ok: false, submitted: false, executionState: 'SUBMISSION_PENDING',
      broker, environment: 'demo', clientOrderId: order.clientOrderId,
      accountId: String(account.accountId), requestedAt: order.requestedAt, riskCheck: { allowed: risk.allowed, riskPct: risk.riskPct, projectedOpenRiskPct: risk.projectedOpenRiskPct }
    };
    await this.idempotencyStore.set(key, pending);

    try {
      const acknowledgement = await adapter.submitOrder(order, { userId: context.userId, account });
      if (!acknowledgement || acknowledgement.accepted !== true || !acknowledgement.brokerOrderId) {
        const rejected = {
          ...pending, ok: false, submitted: true, executionState: 'BROKER_REJECTED',
          brokerMessage: String(acknowledgement?.message || 'Broker did not acknowledge the order.')
        };
        await this.idempotencyStore.set(key, rejected);
        throw fail('BROKER_ORDER_REJECTED', rejected.brokerMessage, 422);
      }
      const accepted = {
        ...pending, ok: true, submitted: true, executionState: 'BROKER_ACCEPTED',
        brokerOrderId: String(acknowledgement.brokerOrderId), acknowledgedAt: new Date().toISOString()
      };
      await this.idempotencyStore.set(key, accepted);
      return accepted;
    } catch (error) {
      if (error?.code === 'BROKER_ORDER_REJECTED') throw error;
      const unknown = {
        ...pending, ok: false, submitted: true, executionState: 'SUBMISSION_UNKNOWN',
        brokerMessage: 'Transport outcome unknown; reconcile with the broker before retrying.'
      };
      await this.idempotencyStore.set(key, unknown);
      return unknown;
    }
  }
}
