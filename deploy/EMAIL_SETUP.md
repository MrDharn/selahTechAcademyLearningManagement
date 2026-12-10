# Free e-mail setup (Brevo, 300 e-mails/day)

The app sends: welcome / password-reset e-mails, payment receipts, access-expiry reminders and
instructor/student question notifications. Without a provider it keeps working and simply skips e-mail.

## Why Brevo over HTTPS (and not Gmail/SMTP)
- Render's FREE web services block outbound SMTP ports (25, 465, 587), so any SMTP provider times out there.
- Brevo also has an HTTPS API (port 443) that is never blocked. The app uses it when `BREVO_API_KEY` is set.
- Brevo's free plan: 300 e-mails/day, no time limit, no card. (Free-plan e-mails carry a small "Sent with Brevo" footer.)

## Steps
1. Create a free account at https://www.brevo.com and finish the account verification.
2. **Add your sender:** Brevo -> Senders, Domains & Dedicated IPs -> *Senders* -> add the address you will send from
   (for example `no-reply@yourdomain.com.ng`, or any mailbox you can open) and confirm the verification e-mail.
   Mail from an unverified sender is rejected.
3. **(Strongly recommended) Authenticate your domain** in the same page -> *Domains*: add the DNS records Brevo shows
   (a `brevo-code` TXT, DKIM, and DMARC) at your domain registrar. Without it, many messages land in spam.
4. **Create the API key:** Brevo -> top-right menu -> *SMTP & API* -> *API Keys* -> *Generate a new API key*.
   Copy it right away (shown once). It starts with `xkeysib-`.
5. On Render -> your API service -> Environment, add:
   - `BREVO_API_KEY` = the key
   - `EMAIL_SENDER_ADDRESS` = the verified sender from step 2 (exactly the same address)
   - `EMAIL_SENDER_NAME` = `Selah Tech Academy` (optional)
   - leave `SMTP_HOST` empty
   Save; Render redeploys.
6. Test: use *Forgot password* on your site with your own e-mail. The e-mail should arrive within a minute
   (check spam the first time). Failures appear in the Render logs as `[email failed] Brevo answered 4xx: ...`.

## Common errors in the logs
- `401 ... Key not found` -> wrong or revoked API key.
- `400 ... sender ... not valid / not verified` -> `EMAIL_SENDER_ADDRESS` is not a verified Brevo sender.
- Nothing logged and no e-mail -> `BREVO_API_KEY` empty, so e-mail is switched off.

## Alternatives
- Using SMTP instead (Gmail app password, Brevo SMTP relay `smtp-relay.brevo.com:587`, etc.): leave `BREVO_API_KEY`
  empty and fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`. This needs a paid Render instance
  (or your own VPS), because free Render blocks the SMTP ports.
- Gmail's free limit is far lower and sending from a personal Gmail on a server is fragile; prefer Brevo.
