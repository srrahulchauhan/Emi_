# EMI Master — Premium iOS Finance App

A calm, Apple iOS 18/26 Liquid Glass-inspired EMI management and personal finance web application built with React, JavaScript, Tailwind CSS, Lucide React, Recharts, and Framer Motion. All data is persisted locally in `localStorage` with offline PWA readiness — no backend or paid APIs required.

## Run locally

```bash
npm install
npm run dev
```

Build for production with `npm run build`. Run the unit test suite with `npm test`.

## Key Features

- **Apple iOS Design System**: Frosted Liquid Glass cards, floating iPhone bottom tab bar (Home, My Loans, Payments, Analytics, Profile), desktop glass sidebar, safe-area support, large rounded corners, and SF Pro-inspired typography with tabular numbers.
- **Dark & Light Themes**: Complete exact palettes (`#09090B` / `#18181B` dark, `#F5F5F7` / `#FFFFFF` light) with an animated theme switcher.
- **Home Dashboard**: Time-aware greeting, balance hero card with animated circular repayment progress ring, summary metrics (Monthly, Pending, Paid, Overdue), 5-day reminder banner, and 5 interactive Recharts visualizations.
- **My Loans**: Premium loan cards with lender/category filters, search, Active/Closed filter, loan details bottom sheet with Principal vs Interest amortization schedule, edit, close/reopen, and delete actions.
- **Payments & Smart EMI Calendar**: Upcoming, Pending, Paid, Overdue, Partial, and Advance filters; Mark Paid, Pay Partially, and Pay in Advance flows; interactive monthly color-coded calendar; transaction history with undo/correction and Excel export.
- **Advanced Analytics**: Monthly cash flow, yearly loan expenses, principal vs interest paid, loan distribution, payment consistency score, and estimated loan closure prediction with date and loan filters.
- **Add Loan Form**: Auto-calculating reducing-balance EMI engine with live total interest, total payable, and closure date preview, inline lender creation, processing fee, and validation.
- **Profile & Settings**: Editable user profile & avatar color, INR currency, notification preferences, PBKDF2 PIN App Lock, JSON backup/restore, Excel (`.xls`), CSV (Google Sheets), and printable PDF export, and Clear All Data.
- **PWA Ready**: Includes `manifest.webmanifest`, vector app icon, iOS meta tags, and a lightweight offline-first service worker.
