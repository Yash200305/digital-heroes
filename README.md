# Digital Heroes Print Platform

A custom web-to-print platform for a multi-division print business. Customers configure, price, design, proof, and order print products online. Staff run each job through a production pipeline and download print-ready files.

**Live site:**     https://digital-heroes-ruddy-phi.vercel.app

## Test accounts

| Role     | Email                | Password |
|----------|----------------------|----------|
| Customer | customer@example.com | demo     |
| Admin    | admin@example.com    | admin    |

## Features

- **Six product divisions:** labels and stickers, race and event numbers, MTB boards, stamps, trophies, and laser-cut work. Each is one parameter-driven product, not one SKU per size.
- **Live pricing:** per-unit price by product, size, material, and quantity, with volume discounts (8% from 100 units, 15% from 500 units) and 18% VAT.
- **Web-to-print designer:** text elements kept inside the printable safe area, with automatic font fitting and overflow warnings.
- **Proofs and approvals:** versioned proofs, approve or request changes, and an approval gate that blocks production until a proof is approved.
- **Variable data:** CSV merge with `{{column}}` placeholders, producing one print file per row.
- **Print output:** per-order manifest CSV and print-ready SVG files with bleed, named `OrderID_ProductType_Date_Output`.
- **Accounts and reorder:** customers see only their own orders and can reorder approved artwork in one click.
- **Admin pipeline:** filter by stage, advance jobs from PROOF through PRODUCTION to COMPLETED, and view revenue totals.
- **Role separation:** customers never see production files or other customers' data.

## Tech stack

- Next.js (App Router) and React
- TypeScript
- Tailwind CSS
- Supabase (PostgreSQL) for users, orders, and proofs
- Deployed on Vercel

## Project structure

## Project structure

```
src/
  app/          Pages and API routes (dashboard, admin, products, login, orders)
  components/   Configurator and order action UI
  lib/
    products.ts Product definitions and material options
    pricing.ts  Pricing, volume discounts, and VAT
    print.ts    Design validation, font fitting, CSV parsing, SVG output
    store.ts    Supabase data access
    supabase.ts Supabase client
    auth.ts     Session lookup
```

## Running locally

## Running locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a file named `.env.local` in the project root with:

   ```
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-secret-key
   ```

3. Create the database tables in the Supabase SQL Editor (users, orders, proofs, and the next_order_id function).

4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000

## Submission details

| Item | Details |
|------|---------|
| Live website | https://digital-heroes-ruddy-phi.vercel.app |
| GitHub repository | https://github.com/Yash200305/digital-heroes |
| Hosting | Vercel (Hobby plan) |
| Database | Supabase (PostgreSQL), project ID `cgkyxwrmvohfsmxdwemp`, region ap-southeast-2 (Sydney) |
| Customer login | customer@example.com / demo |
| Admin login | admin@example.com / admin |
| Candidate | Yash Pathak |
| Brief | Digital Heroes PRD, Level 2 (Edition 2026, v1.0) |

### Pages to review

- Homepage and product catalogue: `/`
- Product configurator and live pricing: `/products/labels-stickers`
- Customer dashboard, proof approval, and reorder: `/dashboard`
- Admin production pipeline, manifest CSV, and print SVG: `/admin`
- Sign in: `/login`

Never commit `.env.local`. It is listed in `.gitignore`.