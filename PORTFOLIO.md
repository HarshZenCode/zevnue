# ZEVNUE — portfolio / resume kit

## Links
- **Live site:** https://zevnue.vercel.app
- **Source code:** https://github.com/HarshZenCode/zevnue

## One-line description
Full-stack, production-ready accessories storefront with server-side pricing, atomic inventory control and a role-based admin dashboard — deployed on Vercel with a Neon Postgres database.

## Resume bullets (copy-paste)
- Built a full-stack e-commerce storefront with Next.js 14 (App Router), TypeScript, Prisma and Neon Postgres; deployed to Vercel with GitHub-based continuous deployment.
- Prevented overselling of the last unit with an atomic conditional `updateMany` inside a Prisma transaction, so concurrent buyers cannot both claim the same stock.
- Kept the client untrusted for money: prices, discounts, shipping and totals are recomputed server-side from the database; coupons are validated server-side.
- Implemented cart, wishlist, coupons, reviews, search/filtering, dark mode, guest checkout with Cash on Delivery, and an admin dashboard for inventory, products, coupons and homepage content.
- Added JWT-based NextAuth authentication with customer/admin roles, optional Google OAuth and emailed login codes, plus a database-backed sitemap.

## Tech stack tags
Next.js 14 · React · TypeScript · Tailwind CSS · Prisma · PostgreSQL (Neon) · NextAuth · Zustand · Vercel · Vercel Blob

## 60-second demo script (interview / portfolio review)
1. Open https://zevnue.vercel.app — show the hero slideshow, filters and product grid.
2. Add a product to the cart; open the cart drawer; apply coupon `ZEVNUE20` and show the recalculated total.
3. Go to Checkout — show the address form, "use current location" and the **Cash on Delivery only** payment step.
4. Log in as demo admin: `admin@zevnue.in` / `admin123` → open `/admin` to show orders, inventory editing, coupons and homepage slideshow controls.
5. Show the GitHub repo and point to `README.md` → "Why the interesting parts matter", plus `app/api/orders/route.ts` and `lib/orderPricing.ts`.
6. Mention every push to `main` auto-deploys on Vercel.

## Resume line example
**ZEVNUE — Full-Stack E-Commerce Platform** | Next.js, TypeScript, Prisma, PostgreSQL, NextAuth, Vercel | [Live](https://zevnue.vercel.app) · [GitHub](https://github.com/HarshZenCode/zevnue)
- Engineered a production e-commerce storefront with atomic stock claiming, server-side pricing and a role-based admin panel.

## Tips
- Add 2–3 screenshots (homepage, checkout, admin) to the README or a PDF portfolio — the README already explains the architecture, which is what reviewers look for.
- Do not publish the demo admin password anywhere outside this local demo note, and change it before real use.
- Talk about the **engineering decisions** (race condition handling, server-side totals, one-time stock restore), not just the pages.
