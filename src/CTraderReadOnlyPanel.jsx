import React, { useCallback, useEffect, useState } from "react";

const card = { background: "#ffffff", color: "#172b4d", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18, boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)", marginTop: 18 };
const button = { border: 0, borderRadius: 9, padding: "10px 14px", fontWeight: 700, cursor: "pointer" };
const APPROVED_DEMO_ACCOUNT = "2672150";

export default function CTraderReadOnlyPanel() {
  const [status, setStatus] = useState({ loading: true, connected: false, message: "Checking cTrader connection…" });
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [statusResponse, accountResponse] = await Promise.all([
        fetch("/api/brokers/sync/status", { credentials: "include", cache: "no-store" }),
        fetch("/api/brokers/accounts", { credentials: "include", cache: "no-store" })
      ]);
      const statusData = await statusResponse.json();
      const accountData = await accountResponse.json();
      if (!statusResponse.ok || !statusData.ok) throw new Error(statusData.error || "Unable to read broker connection status.");
      if (!accountResponse.ok || !accountData.ok) throw new Error(accountData.error || "Unable to load synchronized broker accounts.");
      const connection = statusData.connections?.ctrader || {};
      const approved = (Array.isArray(accountData.accounts) ? accountData.accounts : [])
        .find(item => item.broker === "ctrader" && String(item.account_id) === APPROVED_DEMO_ACCOUNT && String(item.environment).toLowerCase() === "demo");
      setStatus({
        loading: false,
        connected: Boolean(connection.connected),
        permissionScope: connection.permissionScope || null,
        message: connection.message || "cTrader connection status loaded.",
        tokenExpiresAt: connection.tokenExpiresAt || null,
        lastSyncAt: connection.lastSyncAt || approved?.synced_at || null,
        accountId: connection.accountId || approved?.account_id || null
      });
      setAccount(approved || null);
    } catch (err) {
      setStatus(previous => ({ ...previous, loading: false }));
      setError(err.message || "cTrader status could not be loaded.");
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("ctrader");
    if (result === "ctrader_connected") setNotice("cTrader authorization completed. Synchronize the approved Demo account to retrieve its latest metrics.");
    else if (result) setError(`cTrader authorization result: ${result.replaceAll("_", " ")}.`);
    if (result) {
      params.delete("ctrader");
      const query = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
    }
    load();
  }, [load]);

  async function synchronize() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/brokers/ctrader/sync", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || data.message || "cTrader synchronization failed.");
      if (!(data.accounts || []).some(item => String(item.accountId) === APPROVED_DEMO_ACCOUNT)) {
        throw new Error(`The authorized cTrader response did not include approved Demo account ${APPROVED_DEMO_ACCOUNT}. No other account was accepted.`);
      }
      setNotice(`Demo account ${APPROVED_DEMO_ACCOUNT} synchronized successfully. Permission: ${data.permissionScope || "unknown"}. Trading scope: ${data.permissionScope === "SCOPE_TRADE" ? "enabled" : "not granted"}.`);
      await load();
    } catch (err) {
      setError(err.message || "cTrader synchronization failed.");
    } finally {
      setBusy(false);
    }
  }

  const money = value => {
    const number = Number(value);
    if (value == null || !Number.isFinite(number)) return "Not supplied";
    return number.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const currency = account?.currency || "—";

  return (
    <section style={card}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: "0 0 5px" }}>cTrader Open API</h3>
          <div style={{ color: "#64748b", fontSize: 13 }}>Approved Demo account · server-side OAuth · account sync and authorized trading.</div>
        </div>
        <span style={{ borderRadius: 20, padding: "6px 10px", fontSize: 11, fontWeight: 800, background: status.connected ? "#dcfce7" : "#f1f5f9", color: status.connected ? "#166534" : "#475569" }}>
          {status.loading ? "CHECKING" : status.connected ? "OAUTH CONNECTED" : "NOT CONNECTED"}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 10, marginTop: 14 }}>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Approved account</small><div style={{ fontWeight: 800, marginTop: 5 }}>{account?.account_id || APPROVED_DEMO_ACCOUNT}</div></div>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Balance</small><div style={{ fontWeight: 800, marginTop: 5 }}>{account ? `${currency} ${money(account.balance)}` : "Not synchronized"}</div></div>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Equity</small><div style={{ fontWeight: 800, marginTop: 5 }}>{account ? `${currency} ${money(account.equity)}` : "Not synchronized"}</div></div>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Floating P/L</small><div style={{ fontWeight: 800, marginTop: 5 }}>{account ? `${currency} ${money(account.floating_pnl)}` : "Not synchronized"}</div></div>
      </div>

      <p style={{ color: "#64748b", fontSize: 12, margin: "12px 0" }}>{status.message}</p>
      {status.lastSyncAt && <p style={{ color: "#64748b", fontSize: 12, margin: "0 0 12px" }}>Last successful synchronization: {new Date(status.lastSyncAt).toLocaleString()}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={{ ...button, background: "#0f766e", color: "white" }} onClick={() => { window.location.href = "/api/ctrader/connect"; }}>{status.permissionScope === "SCOPE_TRADE" ? "Reauthorize Trading Access" : "Authorize / Reauthorize with Trading Access"}</button>
        <button style={{ ...button, background: "#1e293b", color: "white", opacity: !status.connected || busy ? 0.55 : 1 }} onClick={synchronize} disabled={!status.connected || busy}>{busy ? "Synchronizing…" : "Synchronize approved Demo account"}</button>
        <button style={{ ...button, background: "#e2e8f0", color: "#1e293b" }} onClick={load} disabled={busy}>Refresh Status</button>
      </div>
      {notice && <p role="status" style={{ color: "#166534", fontSize: 13, marginBottom: 0 }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: 13, marginBottom: 0 }}>{error}</p>}
      <p style={{ color: "#64748b", fontSize: 11, lineHeight: 1.6, marginBottom: 0, marginTop: 14 }}>
        Account sync allowlist: Demo {APPROVED_DEMO_ACCOUNT} only. OAuth requests cTrader Trading scope (scope=trading / SCOPE_TRADE); account authorization and execution routes must independently verify account environment, user approval, and risk policy. Access and refresh tokens remain encrypted server-side. This panel synchronizes accounts; it does not submit orders.
      </p>
    </section>
  );
}
