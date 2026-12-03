/** Normalize cTrader ProtoOAClientPermissionScope across JSON enum encodings. */
export function normalizeCTraderPermissionScope(value) {
  const scope = String(value ?? '').trim().toUpperCase();
  if (scope === 'SCOPE_TRADE' || scope === 'TRADE' || scope === '1') return 'SCOPE_TRADE';
  if (scope === 'SCOPE_VIEW' || scope === 'VIEW' || scope === '0') return 'SCOPE_VIEW';
  return 'SCOPE_UNKNOWN';
}
export function hasCTraderTradingPermission(value) {
  return normalizeCTraderPermissionScope(value) === 'SCOPE_TRADE';
}
