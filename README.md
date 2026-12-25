# Emiwise — EMI Management Dashboard

A mobile-first personal EMI tracker built with React, JavaScript, Vite, Tailwind CSS, React Router, and Lucide React. Loans, installment schedules, payment records, and the chosen theme are persisted in browser `localStorage`; there is no backend or payment gateway.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`. Run the EMI scheduling and balance tests with `npm test`.

## What it does

- Create, edit, view schedules for, and delete loans. Editing regenerates dates with end-of-month clamping while retaining paid installment records.
- Organize multiple EMI loans under bank or company profiles, with profile editing and deletion that preserves linked loan/payment records.
- Track upcoming, pending, overdue, advance, and successful installments. Five-day reminders update while the app is open; browser-closed/background notifications are not provided.
- Record manual payments (including payments made in advance), review and filter payment history, download formatted Excel reports, and correct mistaken records.
- View live balances, completion, due reminders, and recent monthly payment activity.
- Switch themes and import/export a validated JSON backup. A demo-data action is available in Settings.

Payment records are manual bookkeeping only and never initiate a transfer.
