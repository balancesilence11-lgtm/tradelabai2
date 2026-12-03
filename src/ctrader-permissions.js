/** Normalize cTrader ProtoOAClientPermissionScope across JSON enum encodings. */
export function normalizeCTraderPermissionScope(value) {
  if (typeof value === "number") {
    if (value === 1) return "SCOPE_TRADE";
    if (value === 0) return "SCOPE_VIEW";
    return "SCOPE_UNKNOWN";
  }
  const scope = String(value ?? "").trim().toUpperCase();
  if (["SCOPE_TRADE", "TRADE", "1"].includes(scope)) return "SCOPE_TRADE";
  if (["SCOPE_VIEW", "VIEW", "0"].includes(scope)) return "SCOPE_VIEW";
  return "SCOPE_UNKNOWN";
}
export function hasCTraderTradingPermission(value) {
  return normalizeCTraderPermissionScope(value) === "SCOPE_TRADE";
}
