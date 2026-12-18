import React from "react";

export default function CardPreview({ form, cardType }) {
  return <section className="preview-wrap" aria-label="Live card preview">
    <div className="bank-card">
      <div className="card-top"><span className="chip">▦</span><span className="card-brand">{cardType === "Card" ? "CARD" : cardType.toUpperCase()}</span></div>
      <div className="preview-number">{form.cardNumber || "•••• •••• •••• ••••"}</div>
      <div className="card-bottom">
        <div><span className="card-caption">CARDHOLDER</span><strong>{form.cardholder || "YOUR NAME"}</strong></div>
        <div><span className="card-caption">EXPIRES</span><strong>{form.expiry || "MM/YY"}</strong></div>
      </div>
      <div className="card-orb orb-one"></div><div className="card-orb orb-two"></div>
    </div>
    <p className="preview-note">Your card preview updates as you type.</p>
  </section>;
}