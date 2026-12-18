# NovaPay — React Mock Payment Gateway

A responsive frontend-only payment gateway simulation built with React, Vite and Zustand. It follows the supplied React intern assignment and does **not** connect to a real payment provider.

## Run locally

1. Install Node.js (LTS).
2. Open this folder in a terminal.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open the local URL printed by Vite (normally `http://localhost:5173`).

## Features

- Live card preview and Visa / Mastercard / Amex detection.
- Real-time/on-blur validation, Luhn check, expiry validation and card-specific CVV length.
- INR and USD currency selector.
- Zustand store for payment lifecycle and transaction history.
- Mock gateway outcomes: approximately 60% success, 25% failure, 15% delayed response.
- Six-second AbortController timeout, retry up to three attempts, and stable transaction ID across retries.
- Transaction history persisted in localStorage and selectable for details.
- Responsive layout and accessible labels/error descriptions.

## Demo safety

This is a UI assignment demo. Do not enter real card details. Card details are not stored in transaction history. The mock gateway only simulates outcomes in the browser; it does not charge money or contact a bank.

## Assumptions

- A retry is part of the same transaction and therefore reuses its transaction ID.
- Each payment transaction is represented by one history row; retry results update that row rather than creating duplicates.
- The gateway simulation uses a two-second response for success/failure and an eight-second delayed response for timeout testing. The UI cancels after six seconds.
- Refreshing the page restores transaction history. The currently open result screen resets on refresh.
