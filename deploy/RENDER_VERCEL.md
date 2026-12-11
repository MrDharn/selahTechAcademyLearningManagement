# Deploying on Render (API + database) and Vercel (website), then testing live Paystack

Order matters: database/API first, then the website, then wire them together, then Paystack.

## 0. Before you start
- Push the project to GitHub (one repo, `backend/` and `frontend/` folders as they are).
- Make sure `.env` files are NOT committed (`.gitignore` already covers them).
- Generate the two secrets once (run locally):
  - Encryption key (64 hex characters): `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
  - Keep that key safe forever: if you lose it, instructors' saved Cloudinary credentials can no longer be decrypted.

## 1. Render: database + API
1. Render dashboard -> **New -> Blueprint** -> pick your GitHub repo. Render reads `render.yaml` and proposes
   `selahtech-api` (web service) and `selahtech-database` (PostgreSQL).
2. Fill the prompted variables:
   - `PAYSTACK_SECRET_KEY` - for now put your **test** key (`sk_test_...`). You switch to live in step 4.
   - `CLOUDINARY_CREDENTIALS_ENCRYPTION_KEY` - the 64-hex key from step 0.
   - `FRONTEND_BASE_URL` and `ALLOWED_CORS_ORIGIN` - put `https://temporary.example` for now; fix in step 3.
   - `INITIAL_ADMIN_EMAIL_ADDRESS`, `INITIAL_ADMIN_PASSWORD`, `DEMO_ACCOUNT_PASSWORD` - strong values.
   - SMTP / Google values: optional; leave blank to switch those features off.
3. Deploy. The build creates the tables (`prisma db push`). When it is live, open
   `https://<your-service>.onrender.com/api/health` - it should answer OK.
4. Create the first admin: Render service -> **Shell** -> `npx prisma db seed`
   (creates the admin, a demo instructor/student and a demo course). Log in as admin, then deactivate or
   delete the demo accounts before real students arrive.

Plan notes: a free web service sleeps after 15 minutes idle (first request is slow and a Paystack webhook can
be missed), and a free database expires after 30 days. Use paid plans for anything with real money.

## 2. Vercel: website
1. Vercel -> **Add New -> Project** -> import the same repo.
2. **Root Directory: `frontend`**. Framework preset: Vite (auto-detected; `vercel.json` handles page refreshes).
3. Environment variable: `VITE_API_BASE_URL` = `https://<your-service>.onrender.com/api`
   (optional: `VITE_SENTRY_DSN`).
4. Deploy. You get `https://<project>.vercel.app`.

## 3. Connect them
On Render -> `selahtech-api` -> Environment, set:
- `FRONTEND_BASE_URL` = `https://<project>.vercel.app` (no trailing slash; Paystack sends students back here)
- `ALLOWED_CORS_ORIGIN` = the same URL (comma-separate more if you add a custom domain)
Save - Render redeploys. If you later add a custom domain on Vercel, add it to both values.
If you use Google sign-in: in Google Cloud Console add the Vercel URL under **Authorized JavaScript origins**.

## 4. Live payments with Paystack
1. Paystack dashboard: complete **business verification** and activate your account (live keys stay locked until then).
2. Settings -> API Keys & Webhooks (toggle to **Live** mode):
   - Copy the **live secret key** (`sk_live_...`) into Render `PAYSTACK_SECRET_KEY`.
   - **Live Webhook URL**: `https://<your-service>.onrender.com/api/payments/paystack-webhook`
   (the test and live modes have separate webhook URLs and keys.)
3. Redeploy the API so it picks up the live key.
4. Real-money test with a cheap course:
   - Create a course priced at the minimum you are comfortable with (e.g. N100 - check Paystack's minimum).
   - Pay with your own real card/transfer from the Vercel site.
   - Confirm: you land on the payment callback page, the course unlocks, the receipt PDF/e-mail arrives, and in
     Paystack the transaction shows **Success** and the webhook shows a 200 response.
   - If the webhook shows failures: wrong URL, API asleep, or `PAYSTACK_SECRET_KEY` not the live key.
5. Refund yourself from the Paystack dashboard when done, and delete the test course.

## 5. Go-live checklist
- [ ] `/api/health` OK; login, signup, Google sign-in work from the Vercel URL
- [ ] Admin password changed from the seeded one; demo accounts removed
- [ ] Live key + live webhook set; one real payment verified end to end
- [ ] Backups: Render paid databases keep daily backups; also run `npm run db:backup` periodically
- [ ] Custom domain (optional): add on Vercel, then update `FRONTEND_BASE_URL` and `ALLOWED_CORS_ORIGIN`

## Live notifications (bell)
- Uses a long-lived HTTPS stream (server-sent events) from the API, so nothing extra to configure.
- The new `notifications` table is created by `prisma db push` during the Render build; locally run `npx prisma db push` once.
- Runs in one API instance (fine for this site). On Render's free plan the service sleeps when idle; notifications are still saved and appear when the person next opens the site.
