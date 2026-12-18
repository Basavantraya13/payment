// Frontend-only gateway simulator. Never use real card details in this demo.
export function mockGateway(paymentPayload, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Request cancelled", "AbortError"));
      return;
    }

    const roll = Math.random();
    const delay = roll < 0.60 ? 2000 : roll < 0.85 ? 2000 : 8000;
    const timer = setTimeout(() => {
      if (roll < 0.60) {
        resolve({ status: "Success", message: "Payment completed successfully.", reference: `NP-${Date.now()}` });
      } else if (roll < 0.85) {
        resolve({ status: "Failed", message: "Insufficient funds. Please try another card." });
      } else {
        resolve({ status: "Timeout", message: "The gateway response took too long." });
      }
    }, delay);

    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Request cancelled", "AbortError"));
    }, { once: true });
  });
}