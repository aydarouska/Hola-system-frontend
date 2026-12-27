# Hola System Accounting: Web App

Web interface for **Hola System**, a multi-company accounting system. It opens in English and is also available in Arabic (right to left), French, German and Spanish.

**[Live demo](https://hola-system-frontend.vercel.app)** · **[Backend repository](https://github.com/aydarouska/Hola-system-backend)**

| Demo company | Email | Password |
|---|---|---|
| Star Company - Egyptian Taxes System | `egypt@holasystem.example` | `StarEgypt2026` |
| Max Company - Spanish Taxes System | `spain@holasystem.example` | `MaxSpain2026` |

The sign-in screen also has one-tap **Egyptian demo** and **Spanish demo** buttons.

- **Star Company** follows Egyptian rules: 14% VAT, withholding tax, social insurance and 22.5% corporate tax.
- **Max Company** follows Spanish rules: PGC chart of accounts, 21% IVA, IRPF withholding, Seguridad Social and corporate tax.

Both accounts are read-only and all of their data is fictional. The first request can take a few seconds while the server wakes up.

![Dashboard](docs/dashboard.jpg)

| Sales invoices | Income statement (Spanish company) |
|---|---|
| ![Sales](docs/sales.jpg) | ![Reports](docs/reports.jpg) |
| **Inventory** | **Login** |
| ![Inventory](docs/inventory.jpg) | ![Login](docs/login.jpg) |

## Stack

Next.js 16 (App Router), React 19, Redux Toolkit with RTK Query, Tailwind CSS 4, Recharts and ExcelJS.

## Features

- Dashboard with revenue, expenses, cash position and charts
- Sales, purchases, quotations, returns and collections
- Inventory, stock counts, treasury, expenses, payroll, fixed assets and commissions
- Financial statements, VAT, ageing, profitability and cash forecast reports
- Excel and PDF export
- English (default), Arabic, French, German and Spanish, switching between RTL and LTR
- Menus and pages adapt to the user's permissions, which the API also enforces
- Command palette (`Ctrl K`) for quick search

## Run locally

Start the [backend](https://github.com/aydarouska/Hola-system-backend) first, then:

```bash
npm install
npm run dev   # http://localhost:3000
```

Requests to `/api` are forwarded to `http://localhost:4000`. Set `API_URL` to use another backend.

## Project structure

```
app/(app)/     Pages, one folder per module
app/login/     Sign in and company registration
components/    Shared UI: tables, invoices, statements, command palette
lib/           Translations, number formatting, Excel export
store/         Redux store and RTK Query API
```

## License

All rights reserved. The code is published for portfolio review only. See [LICENSE](LICENSE).
