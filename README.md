# ZEVNUE — Accessories Store

A full-stack e-commerce storefront built with **Next.js 14 (App Router), TypeScript, Prisma, PostgreSQL (Neon), NextAuth and Vercel**. Cash-on-Delivery checkout — no payment gateway, no shipping vendor, no external services required beyond the database.

---

## What it does

- Product catalogue with categories, audience filters, search, sorting and product detail pages
- Cart drawer, wishlist, coupons, reviews and free-shipping thresholds
- Credentials auth (plus optional Google OAuth and email-code login), with customer/admin roles
- Admin dashboard: products, inventory, low-stock controls, coupons, homepage slideshow and captions
- Orders with atomic stock claiming, cancellation with one-time stock restore, and status tracking
- Dark/light theme, responsive layout, DB-backed sitemap and Vercel Blob uploads

---

## Why the interesting parts matter

### Overselling the last unit is a data race

Disabling the Add button is cosmetic — two tabs can still race for the last unit. `app/api/orders/route.ts` claims stock inside a transaction with a conditional update:

```ts
const claimed = await tx.product.updateMany({
  where: { id: l.productId, stock: { gte: l.qty } },
  data:  { stock: { decrement: l.qty } },
});
if (claimed.count === 0) throw new PricingError(outOfStockMessage(l.name));
```

Postgres evaluates the guard and decrement as one statement, so exactly one of two concurrent buyers can win. The loser gets zero affected rows and the transaction rolls back.

### The client is never trusted with money

`lib/orderPricing.ts` is the single source of truth for every total. Checkout sends product IDs and quantities; prices, discounts, shipping and the grand total are recomputed server-side from the database. Coupons are validated against the DB and values are clamped so a bad row can't produce a negative total.

### One source of truth for stock

`lib/inventory.ts` normalises stock for every consumer — card, detail page, cart, checkout and admin. Zero, negative and `null` all mean out of stock.

### Cancellation doesn't double-restore

`Order.stockRestoredAt` is null-guarded, so a repeated cancellation is a no-op instead of inflating inventory.

---

## Run locally

Requires Node 18+ and a Postgres database (a free [Neon](https://neon.tech) database is easiest).

```bash
npm install
cp .env.example .env.local     # fill in DATABASE_URL + NEXTAUTH_SECRET
npm run db:push                # create tables
npm run seed                   # products + demo admin
npm run dev -- -p 3001
```

Open http://localhost:3001.

Seeded admin: **admin@zevnue.in** / **admin123** (override with `SEED_ADMIN_PASSWORD`). Seeded coupons: `SAVE10`, `FLAT50`, `ZEVNUE20`.

---

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel → **Add New → Project**, import that repository (framework auto-detected: Next.js).
3. Add these **Environment Variables** in the Vercel project settings:
   - `DATABASE_URL` — your Neon Postgres connection string
   - `NEXTAUTH_SECRET` — 32+ random characters
   - `NEXTAUTH_URL` — your deployment URL, e.g. `https://zevnue.vercel.app`
   - `BLOB_READ_WRITE_TOKEN` — optional, for admin uploads to persist
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — optional
4. Deploy. `postinstall` runs `prisma generate` automatically.
5. Initialise the production database once from your machine:
   ```bash
   DATABASE_URL="<same Neon URL>" npm run db:push
   DATABASE_URL="<same Neon URL>" npm run seed
   ```

Everything else is handled by Vercel. No payment keys, no shipping keys, no extra accounts.

---

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon) |
| `NEXTAUTH_SECRET` | 32+ random chars |
| `NEXTAUTH_URL` | Public origin of the app |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional — Google button only renders when both are set |
| `BLOB_READ_WRITE_TOKEN` | Optional locally; set on Vercel so uploads persist |
| `BREVO_API_KEY` / `BREVO_FROM` / `ZEVNUE_REPLY_TO` | Optional — enables login with an emailed code |
| `SEED_ADMIN_PASSWORD` | Optional — password for the seeded demo admin |

Never commit `.env*` files. `.env.example` is the tracked template.

---

## Scripts

```bash
npm run dev -- -p 3001   # dev server
npm run build            # production build
npm start                # serve production build
npm run lint             # eslint
npm run db:push          # sync Prisma schema to the database
npm run seed             # seed products + admin
```

---

## Live deployment

- Site: https://zevnue.vercel.app
- Repository: https://github.com/HarshZenCode/zevnue
- Vercel project \zevnue\ (harshzencode) is connected to \main\ — every push auto-deploys.
- Database: dedicated \zevnue\ database in Neon, separate from the live Zenixu database.
