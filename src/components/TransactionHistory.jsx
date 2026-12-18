import React from "react";

export default function TransactionHistory({ transactions, onSelect }) {
  return <section className="history card-panel">
    <div className="section-heading"><div><p className="eyebrow">YOUR ACTIVITY</p><h2>Transaction history</h2></div><span className="count">{transactions.length} total</span></div>
    {transactions.length === 0 ? <div className="empty-state"><span>▤</span><p>No transactions yet.</p><small>Your completed and attempted payments will appear here.</small></div> :
      <div className="table-wrap"><table><thead><tr><th>Transaction</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{transactions.map((item) => <tr key={item.id} onClick={() => onSelect(item)} tabIndex="0" onKeyDown={(e) => e.key === "Enter" && onSelect(item)}>
          <td><strong>{item.id.slice(0, 13)}…</strong><small>View details</small></td>
          <td>{item.currency} {Number(item.amount).toFixed(2)}</td>
          <td><span className={`pill ${item.status.toLowerCase()}`}>{item.status}</span></td>
          <td>{new Date(item.timestamp).toLocaleString()}</td>
        </tr>)}</tbody></table></div>}
  </section>;
}