import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCTraderPermissionScope, hasCTraderTradingPermission } from '../src/ctrader-permissions.js';
test('normalizes cTrader trading scope in string and numeric enum forms', () => {
  for (const value of ['SCOPE_TRADE', 'scope_trade', 'TRADE', 1, '1']) {
    assert.equal(normalizeCTraderPermissionScope(value), 'SCOPE_TRADE');
    assert.equal(hasCTraderTradingPermission(value), true);
  }
});
test('does not mistake view-only or unknown scope for trading permission', () => {
  for (const value of ['SCOPE_VIEW', 'view', 0, '0', null, undefined, 'unknown']) {
    assert.notEqual(normalizeCTraderPermissionScope(value), 'SCOPE_TRADE');
    assert.equal(hasCTraderTradingPermission(value), false);
  }
});
