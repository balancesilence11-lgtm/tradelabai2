import React, { useCallback, useEffect, useState } from "react";

const card = { background: "#ffffff", color: "#172b4d", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18, boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)" };
const button = { border: 0, borderRadius: 9, padding: "10px 14px", fontWeight: 700, cursor: "pointer" };

export default function CTraderReadOnlyPanel() {
  const [status, setStatus] = useState({ loading: true, connected: false, message: "Checking cTrader connection…" });
  const [accounts, setAccounts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [statusResponse, accountResponse] = await Promise.all([
        fetch("/api/brokers/sync/status", { credentials: "include" }),
        fetch("/api/brokers/accounts", { credentials: "include" })
      ]);
      const statusData = await statusResponse.json();
      const accountData = await accountResponse.json();
      if (!statusResponse.ok || !statusData.ok) throw new Error(statusData.error || "Unable to read broker connection status.");
      if (!accountResponse.ok || !accountData.ok) throw new Error(accountData.error || "Unable to load synchronized broker accounts.");
      const connection = statusData.connections?.ctrader || {};
      setStatus({ loading: false, connected: Boolean(connection.connected), message: connection.message || "cTrader connection status loaded.", tokenExpiresAt: connection.tokenExpiresAt || null });
      setAccounts((Array.isArray(accountData.accounts) ? accountData.accounts : []).filter(item => item.broker === "ctrader"));
    } catch (err) {
      setStatus(previous => ({ ...previous, loading: false }));
      setError(err.message || "cTrader status could not be loaded.");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function synchronize() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/brokers/ctrader/sync", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || data.message || "cTrader synchronization failed.");
      setNotice(`Synchronized ${data.demoAccountCount} demo account(s). Permission: ${data.permissionScope || "read-only"}.`);
      await load();
    } catch (err) {
      setError(err.message || "cTrader synchronization failed.");
    } finally {
      setBusy(false);
    }
  }

  const money = (value, currency) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return "Not supplied by account response";
    return `${number.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency || ""}`.trim();
  };

  return (
    <section style={card}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: "0 0 5px" }}>cTrader Open API</h3>
          <div style={{ color: "#64748b", fontSize: 13 }}>Demo-account connection and read-only synchronization.</div>
        </div>
        <span style={{ borderRadius: 20, padding: "6px 10px", fontSize: 11, fontWeight: 800, background: status.connected ? "#dcfce7" : "#f1f5f9", color: status.connected ? "#166534" : "#475569" }}>
          {status.loading ? "CHECKING" : status.connected ? "OAUTH CONNECTED" : "NOT CONNECTED"}
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 10, marginTop: 14 }}>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Connection</small><div style={{ fontWeight: 800, marginTop: 5 }}>{status.connected ? "Connected" : "Disconnected"}</div></div>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Demo accounts synced</small><div style={{ fontWeight: 800, marginTop: 5 }}>{accounts.length}</div></div>
        <div style={{ background: "#f8fafc", borderRadius: 10, padding: 12 }}><small style={{ color: "#64748b" }}>Execution</small><div style={{ fontWeight: 800, marginTop: 5, color: "#166534" }}>Disabled · Read-only</div></div>
      </div>
      <p style={{ color: "#64748b", fontSize: 12, margin: "12px 0" }}>{status.message}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {!status.connected && <button style={{ ...button, background: "#0f766e", color: "white" }} onClick={() => { window.location.href = "/api/ctrader/connect"; }}>Connect cTrader Demo</button>}
        <button style={{ ...button, background: "#1e293b", color: "white" }} onClick={synchronize} disabled={!status.connected || busy}>{busy ? "Synchronizing…" : "Synchronize Demo Accounts"}</button>
        <button style={{ ...button, background: "#e2e8f0", color: "#1e293b" }} onClick={load} disabled={busy}>Refresh Status</button>
      </div>
      {notice && <p role="status" style={{ color: "#166534", fontSize: 13 }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>{error}</p>}
      <div style={{ overflowX: "auto", marginTop: 14 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
          <thead><tr>{["Account ID", "Type", "Balance", "Leverage", "Environment"].map(label => <th key={label} style={{ textAlign: "left", padding: 9, borderBottom: "1px solid #e2e8f0", fontSize: 12 }}>{label}</th>)}</tr></thead>
          <tbody>{accounts.length ? accounts.map(account => <tr key={account.account_id}><td style={{ padding: 9 }}>{account.account_id}</td><td style={{ padding: 9 }}>{account.account_type || "DEMO"}</td><td style={{ padding: 9 }}>{money(account.balance, account.currency)}</td><td style={{ padding: 9 }}>{account.leverage || "—"}</td><td style={{ padding: 9 }}>DEMO</td></tr>) : <tr><td colSpan="5" style={{ padding: 12, color: "#64748b" }}>No cTrader demo account snapshots yet. Connect and synchronize to retrieve account information.</td></tr>}</tbody>
        </table>
      </div>
      <p style={{ color: "#64748b", fontSize: 11, lineHeight: 1.6, marginBottom: 0 }}>Only cTrader demo accounts are synchronized. OAuth tokens and the application secret remain server-side and encrypted. No order, amend, cancel, or close-position messages are sent.</p>
    </section>
  );
}
