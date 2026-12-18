import { create } from "zustand";

const STORAGE_KEY = "novapay_transactions";

function readTransactions() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}

export const usePaymentStore = create((set, get) => ({
  status: "Idle",
  transactions: readTransactions(),
  currentTransaction: null,
  setStatus: (status) => set({ status }),
  beginTransaction: (transaction) => set({ currentTransaction: transaction, status: "Processing" }),
  saveTransaction: (transaction) => {
    const existing = get().transactions.filter((item) => item.id !== transaction.id);
    const updated = [transaction, ...existing];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    set({ transactions: updated, currentTransaction: transaction, status: transaction.status });
  },
  selectTransaction: (transaction) => set({ currentTransaction: transaction, status: transaction.status }),
  clearCurrent: () => set({ currentTransaction: null, status: "Idle" })
}));