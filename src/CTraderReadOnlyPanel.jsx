import React, { useCallback, useEffect, useState } from "react";

const card = { background: "#ffffff", color: "#172b4d", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18, boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)", marginTop: 18 };
const button = { border: 0, borderRadius: 9, padding: "10px 14px", fontWeight: 700, cursor: "pointer" };
const APPROVED_DEMO_ACCOUNT = "2672150";
const makeClientOrderId = () => (globalThis.crypto?.randomUUID?.() || `tl${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/-/g, "").slice(0, 48);

export default function CTraderReadOnlyPanel() {
  const [status, setStatus] = useState({ loading: true, connected: false, message: "Checking cTrader connection…" });
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [orderBusy, setOrderBusy] = useState(false);
  const [order, setOrder] = useState({ accountId: APPROVED_DEMO_ACCOUNT, environment: "demo", side: "BUY", symbolId: "1", lots: "0.01", stopLoss: "", takeProfit: "", clientOrderId: makeClientOrderId() });
  const [orderResult, setOrderResult] = useState(null);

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
        executionEnabled: connection.executionEnabled === true,
        liveExecutionEnabled: connection.liveExecutionEnabled === true,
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
      setNotice(`Demo account ${APPROVED_DEMO_ACCOUNT} synchronized. cTrader permission: ${data.permissionScope || "not reported"}.`);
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

  async function checkOrderStatus() {
    setOrderBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/brokers/ctrader/order?clientOrderId=${encodeURIComponent(order.clientOrderId)}`, { credentials: "include", cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "Order status could not be retrieved.");
      setOrderResult({ ...data, orderResult: data.order?.result || null });
      setNotice(`Stored cTrader order state: ${data.order?.status || "UNKNOWN"}.`);
    } catch (err) { setError(err.message || "Order status could not be retrieved."); }
    finally { setOrderBusy(false); }
  }

  async function submitOrder() {
    const live = order.environment === "live";
    const confirmation = live
      ? window.confirm(`LIVE ORDER WARNING\nSubmit ${order.side} ${order.lots} lot(s), symbol ID ${order.symbolId}, to LIVE cTrader account ${order.accountId}? This will place a real broker order and may lose money.`)
      : window.confirm(`Submit ${order.side} ${order.lots} lot(s), symbol ID ${order.symbolId}, to DEMO cTrader account ${order.accountId}?`);
    if (!confirmation) return;
    if (!order.stopLoss || !Number.isFinite(Number(order.stopLoss)) || Number(order.stopLoss) <= 0) { setError("A protective stop-loss is mandatory for every broker order."); return; }
    setOrderBusy(true); setError(""); setNotice(""); setOrderResult(null);
    try {
      const response = await fetch("/api/brokers/ctrader/order", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, symbolId: Number(order.symbolId), lots: Number(order.lots), stopLoss: Number(order.stopLoss), takeProfit: order.takeProfit === "" ? null : Number(order.takeProfit), confirmOrder: true, confirmLiveOrder: live })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "cTrader order submission failed.");
      setOrderResult(data);
      setNotice(`cTrader acknowledged order ${data.brokerOrderId || data.clientOrderId} for account ${data.accountId}. Verify fill status in broker order history.`);
      setOrder(previous => ({ ...previous, clientOrderId: makeClientOrderId() }));
    } catch (err) { setError(err.message || "cTrader order submission failed."); }
    finally { setOrderBusy(false); }
  }


  return (
    <section style={card}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: "0 0 5px" }}>cTrader Open API</h3>
          <div style={{ color: "#64748b", fontSize: 13 }}>Permission: {status.permissionScope || "not yet verified"} · Order gate: {status.executionEnabled ? "open" : "closed pending trusted risk data"}.</div>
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
        <button style={{ ...button, background: "#0f766e", color: "white" }} onClick={() => { window.location.href = "/api/ctrader/connect"; }}>Authorize / Reauthorize with Trading Access</button>
        <button style={{ ...button, background: "#1e293b", color: "white", opacity: !status.connected || busy ? 0.55 : 1 }} onClick={synchronize} disabled={!status.connected || busy}>{busy ? "Synchronizing…" : "Synchronize approved Demo account"}</button>
        <button style={{ ...button, background: "#e2e8f0", color: "#1e293b" }} onClick={load} disabled={busy}>Refresh Status</button>
      </div>
      {notice && <p role="status" style={{ color: "#166534", fontSize: 13, marginBottom: 0 }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: 13, marginBottom: 0 }}>{error}</p>}
      <div style={{ marginTop: 18, padding: 16, border: "1px solid #fca5a5", borderRadius: 12, background: "#fff7f7" }}>
        <h4 style={{ margin: "0 0 10px", color: "#991b1b" }}>cTrader Order Ticket — Risk Gate Protected</h4>
        <p style={{ fontSize: 12, color: "#7f1d1d", marginTop: 0 }}>Manual order ticket. Demo and Live accounts are supported when authorized by cTrader. Every order requires a protective stop-loss, explicit confirmation and a unique idempotency ID. Max 1.00 lot per request.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(135px,1fr))", gap: 8 }}>
          <label style={{ fontSize: 12 }}>Account ID<input value={order.accountId} onChange={e => setOrder(v => ({ ...v, accountId: e.target.value }))} style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8, marginTop: 4 }} /></label>
          <label style={{ fontSize: 12 }}>Environment<select value={order.environment} onChange={e => setOrder(v => ({ ...v, environment: e.target.value }))} style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }}><option value="demo">Demo</option><option value="live">LIVE — real funds</option></select></label>
          <label style={{ fontSize: 12 }}>Side<select value={order.side} onChange={e => setOrder(v => ({ ...v, side: e.target.value }))} style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }}><option value="BUY">BUY</option><option value="SELL">SELL</option></select></label>
          <label style={{ fontSize: 12 }}>Symbol ID<input type="number" min="1" value={order.symbolId} onChange={e => setOrder(v => ({ ...v, symbolId: e.target.value }))} style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8, marginTop: 4 }} /></label>
          <label style={{ fontSize: 12 }}>Volume (lots)<input type="number" min="0.01" max="1" step="0.01" value={order.lots} onChange={e => setOrder(v => ({ ...v, lots: e.target.value }))} style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8, marginTop: 4 }} /></label>
          <label style={{ fontSize: 12 }}>Stop-loss (required)<input type="number" min="0" step="any" value={order.stopLoss} onChange={e => setOrder(v => ({ ...v, stopLoss: e.target.value }))} style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8, marginTop: 4 }} /></label>
          <label style={{ fontSize: 12 }}>Take-profit (optional)<input type="number" min="0" step="any" value={order.takeProfit} onChange={e => setOrder(v => ({ ...v, takeProfit: e.target.value }))} style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8, marginTop: 4 }} /></label>
        </div>
        <p style={{ color: "#64748b", fontSize: 10, overflowWrap: "anywhere" }}>Client Order ID (keep this if an outcome is uncertain): {order.clientOrderId}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <button style={{ ...button, background: "#b91c1c", color: "white", opacity: orderBusy ? 0.6 : 1 }} disabled={orderBusy} onClick={submitOrder}>{orderBusy ? "Processing…" : "Review & Submit cTrader Order"}</button>
          <button style={{ ...button, background: "#334155", color: "white", opacity: orderBusy ? 0.6 : 1 }} disabled={orderBusy} onClick={checkOrderStatus}>Check Saved Order Status</button>
        </div>
        {orderResult && <pre style={{ whiteSpace: "pre-wrap", fontSize: 11, background: "#fef2f2", padding: 10, borderRadius: 8 }}>{JSON.stringify(orderResult.orderResult, null, 2)}</pre>}
      </div>
      <p style={{ color: "#64748b", fontSize: 11, lineHeight: 1.6, marginBottom: 0, marginTop: 14 }}>
        Access and refresh tokens remain encrypted server-side. OAuth requests scope=trading / SCOPE_TRADE. cTrader permission scope is normalized whether the API returns its enum as the string SCOPE_TRADE or numeric value 1; view-only scope is still rejected. Orders are user-triggered only. The server stores each client order ID before submission and will not submit the same ID twice. If the outcome is unknown, inspect cTrader order history and reuse the same ID to retrieve its recorded state. Live execution requires the server-side CTRADER_LIVE_EXECUTION_ENABLED policy and a separately confirmed live order.
      </p>
    </section>
  );
}
