import React, { useMemo, useState } from "react";
import CardInput from "./components/CardInput.jsx";
import CardPreview from "./components/CardPreview.jsx";
import StatusScreen from "./components/StatusScreen.jsx";
import TransactionHistory from "./components/TransactionHistory.jsx";
import { mockGateway } from "./services/mockGateway.js";
import { usePaymentStore } from "./store/paymentStore.js";
import { detectCardType, digitsOnly, formatCardNumber, validateField, validateForm } from "./utils/cardUtils.js";

const initialForm = { cardholder: "", cardNumber: "", expiry: "", cvv: "", amount: "1499", currency: "INR" };

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [attempt, setAttempt] = useState(1);
  const [activeController, setActiveController] = useState(null);
  const { status, transactions, currentTransaction, setStatus, beginTransaction, saveTransaction, selectTransaction, clearCurrent } = usePaymentStore();
  const cardType = useMemo(() => detectCardType(form.cardNumber), [form.cardNumber]);
  const errors = useMemo(() => validateForm(form, cardType), [form, cardType]);
  const isValid = Object.values(errors).every((error) => !error);
  const busy = status === "Processing";

  function updateField(event) {
    const { name, value } = event.target;
    let next = value;
    if (name === "cardNumber") next = formatCardNumber(value);
    if (name === "expiry") {
      const digits = digitsOnly(value).slice(0, 4);
      next = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    }
    if (name === "cvv") next = digitsOnly(value).slice(0, cardType === "Amex" ? 4 : 3);
    if (name === "amount") next = value.replace(/[^\d.]/g, "");
    setForm((old) => ({ ...old, [name]: next }));
  }

  function blurField(event) {
    const { name, value } = event.target;
    setTouched((old) => ({ ...old, [name]: true }));
    // Mark the current field so its error is announced after blur.
    validateField(name, value, cardType);
  }

  async function submitPayment(retry = false) {
    if (busy || (retry && attempt >= 3)) return;
    const allErrors = validateForm(form, cardType);
    setTouched({ cardholder: true, cardNumber: true, expiry: true, cvv: true, amount: true });
    if (Object.values(allErrors).some(Boolean)) return;

    const existing = retry ? currentTransaction : null;
    const transactionId = existing?.id || crypto.randomUUID();
    const nextAttempt = retry ? attempt + 1 : 1;
    setAttempt(nextAttempt);
    const transaction = {
      id: transactionId, amount: Number(form.amount), currency: form.currency,
      status: "Processing", attempt: nextAttempt, timestamp: existing?.timestamp || new Date().toISOString(),
      cardType, message: "Payment is being processed."
    };
    beginTransaction(transaction);
    const controller = new AbortController();
    setActiveController(controller);
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const result = await mockGateway({
        transactionId, amount: transaction.amount, currency: form.currency,
        cardNumber: digitsOnly(form.cardNumber), cardholder: form.cardholder
      }, controller.signal);
      clearTimeout(timeoutId);
      const finalTransaction = { ...transaction, ...result, timestamp: new Date().toISOString() };
      saveTransaction(finalTransaction);
    } catch (error) {
      clearTimeout(timeoutId);
      const finalStatus = error.name === "AbortError" ? "Timeout" : "Failed";
      saveTransaction({ ...transaction, status: finalStatus,
        message: finalStatus === "Timeout" ? "The gateway did not respond within 6 seconds. You can safely retry." : "A network issue occurred. Please try again.",
        timestamp: new Date().toISOString() });
    } finally {
      setActiveController(null);
    }
  }

  function newPayment() {
    activeController?.abort();
    setForm(initialForm);
    setTouched({});
    setAttempt(1);
    clearCurrent();
  }

  function chooseTransaction(item) {
    setAttempt(item.attempt || 1);
    selectTransaction(item);
  }

  const shownStatus = currentTransaction ? status : "Idle";

  return <main className="app-shell">
    <style>{styles}</style>
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark">N</span> nova<span>pay</span></a><div className="secure"><span>▣</span> Secure demo checkout</div></header>
    <section className="hero"><div><p className="eyebrow">SIMPLE. SECURE. SEAMLESS.</p><h1>Checkout with<br/><span>confidence.</span></h1><p className="hero-copy">A smooth payment experience, built for clarity at every step.</p></div><div className="hero-tag"><span>✦</span> Demo environment</div></section>

    <div className="content-grid">
      <section className="checkout card-panel">
        <div className="section-heading"><div><p className="eyebrow">PAYMENT DETAILS</p><h2>Card information</h2></div><span className="lock">▣ SSL protected</span></div>
        {shownStatus === "Idle" || shownStatus === "Processing" ? <>
          <CardPreview form={form} cardType={cardType}/>
          <form onSubmit={(e) => { e.preventDefault(); submitPayment(false); }} noValidate>
            <CardInput label="Cardholder name" name="cardholder" value={form.cardholder} onChange={updateField} onBlur={blurField} error={touched.cardholder ? errors.cardholder : ""} placeholder="Name on card" />
            <div className="field">
              <div className="label-row"><label htmlFor="cardNumber">Card number</label><span className="card-type">{cardType !== "Card" ? cardType : "VISA · MC · AMEX"}</span></div>
              <input id="cardNumber" name="cardNumber" value={form.cardNumber} onChange={updateField} onBlur={blurField} placeholder="0000 0000 0000 0000" inputMode="numeric" autoComplete="cc-number" aria-invalid={Boolean(touched.cardNumber && errors.cardNumber)} aria-describedby={touched.cardNumber && errors.cardNumber ? "cardNumber-error" : undefined}/>
              {touched.cardNumber && errors.cardNumber && <small id="cardNumber-error" className="error">{errors.cardNumber}</small>}
            </div>
            <div className="two-columns">
              <CardInput label="Expiry date" name="expiry" value={form.expiry} onChange={updateField} onBlur={blurField} error={touched.expiry ? errors.expiry : ""} placeholder="MM/YY" inputMode="numeric" maxLength={5}/>
              <CardInput label="CVV" name="cvv" value={form.cvv} onChange={updateField} onBlur={blurField} error={touched.cvv ? errors.cvv : ""} placeholder={cardType === "Amex" ? "4 digits" : "3 digits"} inputMode="numeric" maxLength={cardType === "Amex" ? 4 : 3} hint="Security code"/>
            </div>
            <div className="two-columns amount-row">
              <CardInput label="Amount" name="amount" value={form.amount} onChange={updateField} onBlur={blurField} error={touched.amount ? errors.amount : ""} placeholder="0.00" inputMode="decimal"/>
              <div className="field"><label htmlFor="currency">Currency</label><select id="currency" name="currency" value={form.currency} onChange={updateField}><option value="INR">INR — ₹</option><option value="USD">USD — $</option></select></div>
            </div>
            <button className="button primary pay-button" disabled={!isValid || busy} type="submit">{busy ? "Processing…" : `Pay ${form.currency} ${Number(form.amount || 0).toFixed(2)} →`}</button>
            <p className="demo-warning">Demo only — do not enter real card details. Use test data.</p>
          </form>
        </> : <StatusScreen status={shownStatus} transaction={currentTransaction} attempt={attempt} onRetry={() => submitPayment(true)} onNewPayment={newPayment}/>}
      </section>
      <aside className="side-column"><div className="summary card-panel"><p className="eyebrow">ORDER SUMMARY</p><h2>One-time payment</h2><div className="summary-line"><span>Checkout item</span><strong>Digital purchase</strong></div><div className="summary-line"><span>Processing fee</span><strong>Included</strong></div><div className="summary-total"><span>Total due</span><strong>{form.currency} {Number(form.amount || 0).toFixed(2)}</strong></div><div className="trust"><span>✓</span><p><strong>Your details stay private</strong><br/>This frontend demo does not store card data.</p></div></div>
      <div className="help-card"><span className="help-icon">?</span><div><strong>Need a hand?</strong><p>This is a simulated gateway. Outcomes are randomly generated for testing.</p></div></div></aside>
    </div>
    <TransactionHistory transactions={transactions} onSelect={chooseTransaction}/>
    <footer><span>© 2026 NovaPay Demo</span><span>Built with React · Mock gateway only</span></footer>
  </main>;
}

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');
:root{font-family:'DM Sans',sans-serif;color:#182230;background:#f5f7fb;font-synthesis:none}*{box-sizing:border-box}body{margin:0}.app-shell{max-width:1180px;margin:auto;padding:0 28px 30px}.topbar{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e6eaf0}.brand{text-decoration:none;color:#182230;font:800 23px Manrope,sans-serif;letter-spacing:-1px}.brand span:last-child{color:#68758b}.brand-mark{display:inline-grid;place-items:center;background:#6758d8;color:white;border-radius:9px;width:32px;height:32px;font-size:18px;margin-right:8px}.secure,.lock{font-size:12px;color:#667085}.secure span{color:#16a36a;margin-right:7px}.hero{display:flex;align-items:end;justify-content:space-between;padding:48px 0 36px}.eyebrow{font-size:10px;letter-spacing:1.7px;font-weight:700;color:#7c70df;margin:0 0 9px}.hero h1{font:800 clamp(34px,5vw,53px)/1.08 Manrope,sans-serif;letter-spacing:-2px;margin:0}.hero h1 span{color:#6c5ce7}.hero-copy{color:#778196;margin:14px 0 0}.hero-tag{border:1px solid #e3e5f2;background:#fff;border-radius:30px;padding:10px 15px;color:#6d62cb;font-size:12px}.hero-tag span{margin-right:5px}.content-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(270px,.85fr);gap:22px;align-items:start}.card-panel{background:#fff;border:1px solid #e9edf3;border-radius:17px;box-shadow:0 8px 30px #1c2c4a08}.checkout{padding:27px 30px}.section-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}.section-heading h2,.summary h2,.history h2{font:700 19px Manrope,sans-serif;margin:0;letter-spacing:-.4px}.lock{background:#f1fbf6;color:#25966a;padding:7px 10px;border-radius:20px}.preview-wrap{margin:4px auto 26px;max-width:390px}.bank-card{height:205px;position:relative;overflow:hidden;border-radius:16px;padding:22px 25px;color:#fff;background:linear-gradient(120deg,#24234e,#5146a6 60%,#7868e9);box-shadow:0 15px 30px #5146a633}.card-top,.card-bottom{display:flex;justify-content:space-between;align-items:center;position:relative;z-index:1}.chip{font-size:28px;color:#e5dba9}.card-brand{font-weight:800;letter-spacing:1.5px;font-size:13px}.preview-number{position:relative;z-index:1;font:600 19px Manrope,sans-serif;letter-spacing:2px;margin:27px 0 22px;white-space:nowrap}.card-bottom{align-items:end}.card-bottom div{display:flex;flex-direction:column;gap:5px}.card-bottom strong{font-size:11px;letter-spacing:.8px;text-transform:uppercase}.card-caption{font-size:8px;letter-spacing:1.4px;color:#c7c3ed}.card-orb{position:absolute;border-radius:50%;border:1px solid #ffffff20;width:180px;height:180px}.orb-one{right:-55px;top:-80px}.orb-two{right:-5px;top:-35px}.preview-note{text-align:center;font-size:10px;color:#a0a8b7;margin:8px 0 0}.field{display:flex;flex-direction:column;gap:7px;margin-bottom:17px;min-width:0}.field label{font-size:12px;font-weight:700;color:#414c60}.field input,.field select{height:44px;width:100%;border:1px solid #dfe4ec;border-radius:8px;padding:0 12px;background:#fff;color:#273247;font:13px 'DM Sans',sans-serif;outline:none;transition:.2s}.field input:focus,.field select:focus{border-color:#786be8;box-shadow:0 0 0 3px #786be81a}.field input[aria-invalid=true]{border-color:#e35c68}.field input::placeholder{color:#b0b7c3}.label-row{display:flex;justify-content:space-between}.card-type,.hint{font-size:10px;color:#8993a5}.error{font-size:10px;color:#d74755}.two-columns{display:grid;grid-template-columns:1fr 1fr;gap:15px}.amount-row{grid-template-columns:1.4fr 1fr}.button{border:0;border-radius:9px;min-height:46px;padding:0 18px;font:700 13px 'DM Sans',sans-serif;cursor:pointer;transition:.2s}.button:disabled{opacity:.45;cursor:not-allowed}.primary{background:#6758d8;color:white}.primary:hover:not(:disabled){background:#5143c0;transform:translateY(-1px)}.secondary{background:#f0efff;color:#5f51ce}.pay-button{width:100%;margin-top:3px}.demo-warning{text-align:center;color:#a0a8b7;font-size:10px;margin:12px 0 0}.side-column{display:flex;flex-direction:column;gap:14px}.summary{padding:25px 22px}.summary h2{margin-bottom:23px}.summary-line,.summary-total{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:12px 0;border-bottom:1px solid #eef0f4;color:#778196}.summary-line strong{color:#344054;font-weight:600}.summary-total{border:0;padding:18px 0 8px;color:#344054;font-weight:700}.summary-total strong{font:800 19px Manrope;color:#6254d4}.trust{display:flex;gap:10px;background:#f4fbf7;border-radius:9px;padding:12px;margin-top:17px;color:#26966b}.trust>span{font-weight:800}.trust p{font-size:10px;line-height:1.6;color:#728579;margin:0}.trust strong{color:#317e60}.help-card{display:flex;gap:12px;background:#f0efff;border:1px solid #e7e3ff;border-radius:13px;padding:17px;color:#5148a9}.help-icon{width:25px;height:25px;flex:0 0 25px;display:grid;place-items:center;border-radius:50%;background:#dcd8ff;font-weight:800}.help-card strong{font-size:12px}.help-card p{font-size:10px;line-height:1.6;color:#7973ad;margin:5px 0 0}.history{margin-top:22px;padding:25px 28px}.count{font-size:10px;color:#8b95a5;background:#f4f5f8;border-radius:20px;padding:6px 10px}.empty-state{text-align:center;padding:28px;color:#9ba4b3}.empty-state span{font-size:27px}.empty-state p{font-size:13px;margin:8px}.empty-state small{font-size:10px}.table-wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;text-align:left;white-space:nowrap}th{font-size:10px;color:#929bad;font-weight:600;padding:12px;border-bottom:1px solid #edf0f4}td{font-size:11px;padding:14px 12px;border-bottom:1px solid #f0f2f6;color:#566176}tbody tr{cursor:pointer}tbody tr:hover{background:#fafaff}td strong{display:block;color:#354052;font-size:11px}td small{display:block;color:#a0a8b5;font-size:9px;margin-top:3px}.pill{font-size:9px;padding:5px 8px;border-radius:20px;font-weight:700}.pill.success{background:#e9f8f0;color:#238c5c}.pill.failed,.pill.timeout{background:#fff0f0;color:#c84e58}.status-panel{text-align:center;padding:35px 8px 15px}.status-panel h2{font:800 22px Manrope;margin:12px 0 7px}.status-panel>p{font-size:12px;color:#7e8899}.status-icon{width:54px;height:54px;display:grid;place-items:center;margin:auto;border-radius:50%;font-size:25px;font-weight:800}.success .status-icon{background:#e5f8ee;color:#269b65}.failed .status-icon,.timeout .status-icon{background:#fff0f0;color:#d4515d}.result-details{max-width:360px;margin:24px auto;text-align:left;background:#f8f9fc;border-radius:10px;padding:15px;display:grid;grid-template-columns:1fr 1fr;gap:12px}.result-details span{font-size:10px;color:#8993a4}.result-details strong{font-size:10px;text-align:right;overflow-wrap:anywhere}.reference{font-size:10px!important}.status-actions{display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap}.final-failure{font-size:10px!important;color:#c84e58!important}.processing{padding:55px 10px}.processing h2{font-size:20px}.processing p{font-size:12px;color:#8993a4}.spinner{width:38px;height:38px;border:3px solid #e8e5ff;border-top-color:#6758d8;border-radius:50%;margin:auto;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.attempt{font-size:10px;color:#786be8;background:#f2f0ff;padding:6px 10px;border-radius:20px;display:inline-block;margin-top:10px}footer{display:flex;justify-content:space-between;color:#a1a9b7;font-size:10px;padding:25px 3px 0}
@media(max-width:800px){.content-grid{grid-template-columns:1fr}.side-column{display:grid;grid-template-columns:1fr 1fr}.hero{padding-top:35px}.checkout{padding:24px}}@media(max-width:540px){.app-shell{padding:0 15px 22px}.topbar{height:65px}.secure{font-size:10px}.hero{padding:35px 0 25px;align-items:start;gap:12px;flex-direction:column}.hero h1{font-size:39px}.hero-copy{font-size:12px}.hero-tag{font-size:10px}.checkout{padding:20px 16px}.section-heading h2,.summary h2,.history h2{font-size:17px}.preview-wrap{max-width:100%}.bank-card{height:185px;padding:19px}.preview-number{font-size:16px;margin:24px 0 19px}.side-column{grid-template-columns:1fr}.history{padding:20px 14px}.two-columns{gap:10px}footer{gap:10px;flex-direction:column}.result-details{max-width:100%}}
`;
