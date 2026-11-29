# Putting SelahTech Academy LMS on a server (HTTPS + error monitoring)

Result: your site at `https://your-domain`, a free HTTPS certificate that renews itself, the database hidden from the internet, nightly backups, and error alerts.

```
Internet ──► Caddy (ports 80/443, HTTPS) ──► frontend (nginx) ──► backend API ──► PostgreSQL
```

Only Caddy is open to the internet. Your laptop setup (`npm run dev`) is not affected by anything here.

## 0. Before you start
- **A domain name** (e.g. `academy.yourdomain.com`). HTTPS certificates cannot be issued for a bare IP address in this setup.
- **A VPS**: Ubuntu 24.04, at least 2 GB RAM (building the images needs it; with 1 GB add swap) and 20 GB disk. Any provider works (Hetzner, DigitalOcean, Contabo, Vultr...). Pick a region close to your students.
- Your live **Paystack** keys, and (optional) Google, SMTP and Sentry details.

## 1. Point the domain at the server
At your domain registrar add an **A record**: name `academy` (or `@`), value = the server's IP address. Wait until `ping academy.yourdomain.com` shows that IP. Caddy cannot get the certificate until this works.

## 2. Prepare the server
```bash
ssh root@SERVER_IP
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh          # installs Docker + Compose
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```
(Recommended: create a normal user with `adduser deploy && usermod -aG docker,sudo deploy` and use that instead of root.)

## 3. Put the project on the server
Either `git clone <your repo> /opt/selahtech-lms`, or upload the project folder (without `node_modules`) with `scp` / an unzip into `/opt/selahtech-lms`.

## 4. Fill in the settings
```bash
cd /opt/selahtech-lms
cp .env.production.example .env.production
nano .env.production
```
Fill every value. Make the secrets with:
```bash
openssl rand -base64 48     # JSON_WEB_TOKEN_SECRET
openssl rand -hex 32        # CLOUDINARY_CREDENTIALS_ENCRYPTION_KEY
openssl rand -base64 24     # POSTGRES_PASSWORD (avoid the characters @ : / # in it)
```
**Keep a copy of `CLOUDINARY_CREDENTIALS_ENCRYPTION_KEY` somewhere safe (a password manager).** If it is lost, the Cloudinary API secrets saved by instructors cannot be decrypted and they must reconnect.

## 5. Start everything
```bash
docker compose -f docker-compose.production.yml --env-file .env.production up -d --build
docker compose -f docker-compose.production.yml --env-file .env.production ps
docker compose -f docker-compose.production.yml --env-file .env.production logs -f backend_api
```
The first build takes a few minutes. When the logs say the API is listening, open `https://your-domain`. The padlock should appear within a minute (watch `logs caddy_reverse_proxy` if not).

Sign in with `INITIAL_ADMIN_EMAIL_ADDRESS` / `INITIAL_ADMIN_PASSWORD` and **change the password in Settings immediately**.

## 6. Connect the outside services
- **Paystack** (Settings → API Keys & Webhooks): use the **live** keys; set the webhook URL to `https://your-domain/api/payments/paystack-webhook`. Make one small real payment and check that the student is enrolled.
- **Google sign-in** (Cloud Console → Credentials → your OAuth client): add `https://your-domain` under *Authorized JavaScript origins*.
- **E-mail**: fill the `SMTP_*` values (the same ones you use in development), restart the backend: `docker compose -f docker-compose.production.yml --env-file .env.production up -d`. Register a test student and check the welcome e-mail arrives (also check the spam folder).
- **Cloudinary**: each instructor connects their own account in the Instructor studio, as before.

## 7. Error monitoring (Sentry)
1. Sign up at sentry.io (free plan), create a project of type **Node.js** and another of type **React**.
2. Paste the two DSNs into `.env.production` as `BACKEND_SENTRY_DSN` and `FRONTEND_SENTRY_DSN`.
3. Rebuild: `docker compose -f docker-compose.production.yml --env-file .env.production up -d --build`.
4. Check `logs backend_api` shows `Error monitoring (Sentry) is on.`

What is reported: unexpected server errors (HTTP 500) and crashes in the browser. Wrong passwords, validation errors and similar normal events are **not** sent. Passwords, tokens, request bodies, cookies and user details are removed before sending. In Sentry, add an alert rule "send me an e-mail for every new issue".

## 8. Know when the site is down
Create a free monitor at uptimerobot.com (or similar): type HTTPS, URL `https://your-domain/api/health`, 5-minute interval, alert to your e-mail/phone.

## 9. Backups (do this on day one)
```bash
cd /opt/selahtech-lms
./deploy/backup.sh                 # test it once; it writes backups/selahtech-<date>.dump
crontab -e                         # then add this line (every night at 02:00):
0 2 * * * cd /opt/selahtech-lms && ./deploy/backup.sh >> backups/backup.log 2>&1
```
The newest 14 are kept. A backup on the same server does not survive losing the server, so also copy `backups/` somewhere else regularly (cloud storage, or `scp` to another machine). **Test a restore once** on a spare database before you need it:
```bash
docker compose -f docker-compose.production.yml --env-file .env.production exec -T postgres_database \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < backups/<file>.dump
```
(This replaces the current data.)

## 10. Updating the site later
Back up first (`./deploy/backup.sh`), put the new files on the server, then run the same `up -d --build` command as in step 5. The database changes are applied automatically at start. If something breaks, `logs backend_api` shows why; you can go back to the previous files and rebuild.

## Important before real students: migrations
The backend currently applies database changes with `prisma db push`, which is fine while building but can refuse (or in rare cases drop data) when a change renames or removes something. Before you go live with real data, do the one-time migration baseline described in the main README ("Moving from `prisma db push` to migrations"). After that the server uses `migrate deploy` automatically, which only applies reviewed changes.

## Troubleshooting
| Problem | Check |
|---|---|
| No padlock / certificate error | DNS A record points to this server; ports 80 and 443 open (`ufw status` and the provider's firewall); `logs caddy_reverse_proxy` |
| `502 Bad Gateway` | backend still starting or crashed: `ps` and `logs backend_api` (usually a missing value in `.env.production`) |
| Backend exits at start with "Invalid environment configuration" | the message names the missing/invalid setting |
| Build runs out of memory | add swap: `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile` |
| Login/payment works but "too many requests" for everyone | `TRUSTED_PROXY_HOP_COUNT` must be 2 (it is, in the production compose file) |
| Paystack payment succeeds but student not enrolled | webhook URL and live secret key in the Paystack dashboard |
