import React, { useEffect, useRef } from "react";

const content = {
  Success: { icon: "✓", title: "Payment successful", tone: "success", copy: "Your payment has been processed." },
  Failed: { icon: "!", title: "Payment failed", tone: "failed", copy: "We couldn't complete this payment." },
  Timeout: { icon: "◷", title: "Request timed out", tone: "timeout", copy: "We did not receive a response in time." }
};

export default function StatusScreen({ status, transaction, attempt, onRetry, onNewPayment }) {
  const headingRef = useRef(null);
  useEffect(() => { if (status !== "Idle" && status !== "Processing") headingRef.current?.focus(); }, [status]);
  if (status === "Idle") return null;
  if (status === "Processing") return <div className="status-panel processing" role="status">
    <div className="spinner"></div><h2>Processing payment…</h2><p>Please keep this page open. Do not submit again.</p>
    <span className="attempt">Attempt {attempt} of 3</span>
  </div>;
  const item = content[status] || content.Failed;
  const canRetry = status !== "Success" && attempt < 3;
  return <section className={`status-panel ${item.tone}`} aria-live="polite">
    <div className="status-icon">{item.icon}</div>
    <h2 tabIndex="-1" ref={headingRef}>{item.title}</h2>
    <p>{transaction?.message || item.copy}</p>
    <div className="result-details">
      <span>Transaction ID</span><strong>{transaction?.id}</strong>
      <span>Amount</span><strong>{transaction?.currency} {Number(transaction?.amount || 0).toFixed(2)}</strong>
      <span>Attempt</span><strong>{attempt} of 3</strong>
    </div>
    {transaction?.reference && <p className="reference">Reference: {transaction.reference}</p>}
    <div className="status-actions">
      {canRetry && <button className="button primary" onClick={onRetry}>Retry payment</button>}
      {!canRetry && status !== "Success" && <p className="final-failure">Maximum attempts reached. This transaction is closed.</p>}
      <button className="button secondary" onClick={onNewPayment}>New payment</button>
    </div>
  </section>;
}