# ZEVNUE — handoff context

Paste the block below into OpenCode on the other laptop so it knows exactly what this project is and what has already been done.

---

## Paste this into OpenCode

```text
We are working on ZEVNUE: a portfolio/resume version of my original Next.js 14 e-commerce storefront "Zenixu". The original project at C:\Users\Ayush\website must NEVER be modified — it is the source we copied from and it is live. The working copy is the ZEVNUE folder (git repo on main, model set to opencode/hy4-flash-free in opencode.json).

This is a straight copy of the real project files with targeted tweaks, not a new/generated app.

Already done:
- Rebranded Zenixu -> ZEVNUE everywhere: UI copy, metadata, footer, emails, coupon code (ZEVNUE20), localStorage keys, logo images, favicon, README, launcher script.
- Removed the entire payment gateway: Razorpay dependency, /api/payment routes, lib/razorpay.ts, payment icons and checkout UI. Checkout is Cash on Delivery only.
- Removed external shipping integration (Shiprocket routes, lib, admin UI, autoship), tests, logs, one-off scripts, PDF/Python helpers, unused images.
- Footer social buttons are inert demo links (# with preventDefault) — they must never point to my original Instagram/Facebook accounts.
- Kept Neon Postgres (not SQLite) so the app deploys on Vercel. README.md has the Vercel steps.
- Added START-HERE.md and opencode.json (selects opencode/hy4-flash-free).
- Verified: npx tsc --noEmit, npm run lint and npm run build all pass.

Current state: the dev server runs at http://localhost:3001 and displays the built-in fallback product catalogue because .env.local still has a placeholder DATABASE_URL. No real database is connected or seeded yet. An empty product DB means orders/admin/cart-sync won't work.

Next steps when I ask:
1. Set a real Neon Postgres DATABASE_URL (and NEXTAUTH_SECRET/NEXTAUTH_URL) in .env.local.
2. Run npm run db:push then npm run seed (demo admin admin@zevnue.in / admin123).
3. Push the git repo to GitHub and import it into Vercel with DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL env vars.
4. Continue improving the storefront if asked.

Rules to keep: COD-only — never add a payment gateway; never link to the original brand's accounts; never edit C:\Users\Ayush\website.
```

---

## Quick facts

| Item | Value |
| --- | --- |
| Working folder | `C:\Users\Ayush\ZEVNUE` |
| Original (do not touch) | `C:\Users\Ayush\website` |
| Share archive | `C:\Users\Ayush\Desktop\ZEVNUE-share.zip` |
| Git | initial commit on `main` |
| Model | `opencode/hy4-flash-free` |
| Local site | `http://localhost:3001` |
| Stack | Next.js 14 App Router, TypeScript, Prisma, Neon Postgres, NextAuth, Vercel |
| Checkout | Cash on Delivery only |
| Database | Neon Postgres (needed for Vercel; SQLite was intentionally rejected) |

## Commands

```bash
npm install
copy .env.example .env.local      # Windows
npm run db:push
npm run seed
npm run dev -- -p 3001            # or double-click start-zevnue.bat
```

## What is intentionally absent

- Razorpay / any online payment
- Shiprocket / shipping vendor APIs
- Tests, e2e scripts, logs, PDF/Python helper scripts
- Real social-media links (inert demo buttons instead)
- `node_modules`, `.next`, `.env.local` (created locally on each machine)

---

## Live deployment

- Site: https://zevnue.vercel.app
- Repository: https://github.com/HarshZenCode/zevnue
- Vercel project \zevnue\ (harshzencode) is connected to \main\ — every push auto-deploys.
- Database: dedicated \zevnue\ database in Neon, separate from the live Zenixu database.
