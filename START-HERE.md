# ZEVNUE — continue on another laptop

## 1. Open the project in OpenCode
- Copy/unzip this folder anywhere on the new laptop.
- Open the folder in OpenCode (`opencode` in a terminal inside the folder, or File → Open Folder in the desktop app).
- `opencode.json` in this folder selects the same model: **opencode/hy4-flash-free**.
  If that model isn't available on the new machine, change it there or use `/model` in the chat.

## 2. Run the app
```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
```
Edit `.env.local` and set a real `DATABASE_URL` (free Neon Postgres works), keep `NEXTAUTH_SECRET` (or generate a new one with `openssl rand -base64 32`), and set `NEXTAUTH_URL=http://localhost:3001`.

```bash
npm run db:push
npm run seed
npm run dev -- -p 3001
```
Open http://localhost:3001. Demo admin: `admin@zevnue.in` / `admin123` (change `SEED_ADMIN_PASSWORD` before seeding if you want a different password).

Windows shortcut: double-click `start-zevnue.bat`.

## 3. Keep it in sync between laptops (recommended)
The working copy at `C:\Users\Ayush\ZEVNUE` is already a Git repo with one initial commit.
If you received the zip instead, run `git init -b main && git add -A && git commit -m "Initial import"` in the unzipped folder first. Then push once:

```bash
git remote add origin https://github.com/<your-username>/zevnue.git
git branch -M main
git push -u origin main
```
On the other laptop: `git clone https://github.com/<your-username>/zevnue.git` → open that folder in OpenCode.

## 4. Deploy to Vercel
Push to GitHub, import the repo in Vercel, add `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` (and optionally `BLOB_READ_WRITE_TOKEN`) as environment variables, then deploy. Full steps are in `README.md`.

## Notes
- `.env.local`, `node_modules` and `.next` are intentionally not in the shared archive — recreate them locally.
- No payment gateway, no shipping vendor, no links to the original brand's social accounts.

---

## Live deployment

- Site: https://zevnue.vercel.app
- Repository: https://github.com/HarshZenCode/zevnue
- Vercel project \zevnue\ (harshzencode) is connected to \main\ — every push auto-deploys.
- Database: dedicated \zevnue\ database in Neon, separate from the live Zenixu database.
