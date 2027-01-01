<!-- docs/deployment.md -->
# SMME411 Production Deployment Guide

## Architecture

SMME411 ships as a single Node.js process: `npm run build` bundles the
Express backend (`backend/server.js`) into `dist/server.cjs` with esbuild
and builds the Vite frontend into `dist/`. `npm run start` runs that one
process, which:

- Serves the built frontend as static files
- Serves all `/api/*` routes (payments, verification, AI, WhatsApp, etc.)
- Runs a `setInterval`-based scheduler for daily/weekly agent operations

Because of the long-running scheduler and the lack of any serverless
function routing in this repo, **this app needs a host that runs a
persistent Node process** (a VPS, Railway, Render, Fly.io, etc.) -- not a
serverless/static host like Vercel; there is no working Vercel deployment
path for this app. **The production target is a GoDaddy Gen4 VPS (Linux, 1
CPU)** -- see "Deploying to a GoDaddy VPS" below. `railway.json` at the repo
root is kept as a secondary option (Railway's Nixpacks build reads it
automatically) for anyone who'd rather not manage a VPS directly.

## Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` (see `engines` in `package.json`)
- A Supabase project (database + auth)
- A host that runs a persistent Node process -- a VPS (the production
  target; see "Deploying to a GoDaddy VPS" below), Railway, Fly.io, or
  similar

## Required Environment Variables

These are enforced by `npm run validate-env` (see
`.github/workflows/env-validation.yml`, which now fails the build if any
are missing or invalid -- see `scripts/validate-env.js` for the full
validation rules):

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL (`https://<project-id>.supabase.co`) |
| `SUPABASE_ANON_KEY` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key -- server-only, never expose to the browser |
| `WHATSAPP_TOKEN` | WhatsApp Business (Meta Cloud API) access token |
| `WHATSAPP_PHONE_ID` | WhatsApp Business phone number ID |
| `GEMINI_API_KEY` | Google Gemini API key -- powers all AI Coach/advisor features and AI-assisted document verification |
| `PAYFAST_MERCHANT_ID` | PayFast merchant ID (sandbox default `10000100` is only used outside production) |
| `PAYFAST_MERCHANT_KEY` | PayFast merchant key |
| `NODE_ENV` | Must be `production` for a live deployment |

**Required in production specifically** (not caught by `validate-env.js`,
but enforced in code -- requests are rejected if missing):

| Variable | Purpose |
|---|---|
| `PAYFAST_PASSPHRASE` | PayFast ITN webhook signature passphrase. Payfast treats this as optional, but without it the webhook signature is just a hash of attacker-controlled data -- `backend/routes/pos-gateway.js`, `certificates.js`, and `sponsors.js` all reject their Payfast webhooks in production if this is unset. |
| `CERT_SIGNING_PRIVATE_KEY` / `CERT_SIGNING_PUBLIC_KEY` | Base64-encoded PEM RSA keypair real certificates are signed with (`src/lib/certificates/CertificateEngine.ts`, `backend/lib/certificate-signing.js`). Generate with `node scripts/generate-cert-signing-key.js`. Without these, `backend/routes/certificates.js` refuses to issue certificates in production rather than silently signing with a throwaway per-process key nobody could ever verify against. |
| `INTERNAL_SIGNING_KEY` | Signs CSRF tokens (`backend/middleware/csrf.js`). The one secret here that halts startup entirely if unset in production (`backend/server.js`'s `checkFailFastWebhookSecrets`) -- unlike the others below, there's no per-route "secret missing" check it can fail closed through, since every request needs *some* signing key. Generate with e.g. `openssl rand -hex 32`. |
| `WHATSAPP_WEBHOOK_SECRET` | Verifies Meta's WhatsApp webhook calls (`backend/routes/whatsapp.js`). Doesn't halt startup, but every WhatsApp webhook route rejects all calls until this is set. Generate with `openssl rand -hex 32`. |
| `MAKE_WEBHOOK_SECRET` | Verifies inbound Make.com automation webhook calls (`backend/routes/automation.js`). Same non-halting, reject-until-configured behavior as `WHATSAPP_WEBHOOK_SECRET`. Generate with `openssl rand -hex 32`. |
| `ADMIN_API_KEY` | Admin-only API key accepted by several admin-gated routes as an alternative to a signed-in admin session (`backend/routes/whatsapp.js` and others). Same non-halting, reject-until-configured behavior. Generate with `openssl rand -hex 32`. |
| `CRON_SECRET` | Authenticates `.github/workflows/scheduled-jobs.yml`'s calls into the deployed backend (`backend/middleware/cronAuth.js`) for the Business Advisor daily/weekly ops, certificate-expiry reminders, monthly performance reports, AI Agent Workforce operations, and benchmark snapshots. Same non-halting, reject-until-configured behavior -- those routes just 503 until it's set. Generate with `openssl rand -hex 32`, and set the *same* value as the `CRON_SECRET` secret on the GitHub repository (Settings -> Secrets and variables -> Actions), alongside `APP_BASE_URL` (the deployed backend's real URL, e.g. `https://smme411.biz`) which that workflow also needs -- that one lives only as a GitHub Actions secret, not on the deployed backend itself. |

Also set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the same
values as `SUPABASE_URL`/`SUPABASE_ANON_KEY`, and `VITE_CERT_SIGNING_PUBLIC_KEY`
to the same value as `CERT_SIGNING_PUBLIC_KEY` -- the `VITE_`-prefixed
copies are what Vite inlines into the browser bundle (see `.env.example`).
A public key is not a secret, so shipping it client-side is intentional:
it's what lets `src/lib/security/OfflineQRVerifier.ts` verify a
certificate's signature with zero network access.

### Optional integrations

Unset optional variables degrade gracefully (simulation/offline mode) --
they don't block startup. See `scripts/validate-env.js`'s `ENV_SCHEMA` for
the full list, which includes `OZOW_API_KEY`/`OZOW_SECRET`,
`SENDGRID_API_KEY`, `DOCUSIGN_INTEGRATION_KEY`/`DOCUSIGN_USER_ID`/
`DOCUSIGN_ACCOUNT_ID`/`DOCUSIGN_PRIVATE_KEY`, `AFRICASTALKING_API_KEY`,
`MAKE_WEBHOOK_SECRET`, and `WHATCHIMP_API_KEY`/`WHATCHIMP_PHONE_NUMBER_ID`.

**Critical-alert routing** (`src/lib/alerts.ts`'s `AlertSystem.sendAlert`)
is in this same degrade-gracefully category, but worth calling out
explicitly: without `SLACK_WEBHOOK_URL` and/or
`ON_CALL_PHONE`/`TWILIO_PHONE`/`TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN`, a
`critical`-level alert only ever becomes a row in `system_alerts`
(visible in OpsConsole's System Alerts Feed, but only if an admin thinks
to check). Set `ALERT_ESCALATION_EMAIL` too -- `backend/lib/
alert-escalation.js`'s scheduled check (every 15 minutes, see
`.github/workflows/scheduled-jobs.yml`) emails that address for any
critical alert still unacknowledged after 15 minutes, so a real person
gets paged even if Slack/Twilio aren't configured.

## Database Migrations

Schema lives in `supabase/migrations/*.sql`. Apply them with the Supabase
CLI against your project before the first deploy, and after pulling any
new migration files:

```bash
supabase link --project-ref <your-project-id>
supabase db push
```

## Deploying to a GoDaddy VPS

This is the production target: a GoDaddy Gen4 VPS (Linux, 1 CPU). It's a
full root-access Linux box -- there's no cPanel Node.js Selector involved
and no serverless constraints, so this is a standard persistent-Node
deployment. Ready-to-use config files live in `deploy/`.

1. **SSH in and install Node.js** (matching `engines` in `package.json`,
   `^20.19.0` or `>=22.12.0`). Using NodeSource's setup script for Node 22:

   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs nginx git
   node --version   # confirm it matches the required range
   ```

2. **Create a dedicated, unprivileged user to run the app** (matches `User=smme411` in `deploy/smme411.service` -- change both if you use a different name):

   ```bash
   sudo adduser --system --group --home /home/smme411 smme411
   sudo -u smme411 -i
   ```

3. **Clone the repo and build**, as that user:

   ```bash
   git clone https://github.com/thokozaninkwanyana113-droid/SMME411.git /home/smme411/app
   cd /home/smme411/app
   npm install
   ```

4. **Create `/home/smme411/app/.env.local`** with all required variables
   (see above) plus `NODE_ENV=production` and `PORT=3000`. Keep it
   `chmod 600` -- it holds the Supabase service role key and other secrets.

5. **Apply database migrations** (see above) before the first deploy.

6. **Build and smoke-test**:

   ```bash
   npm run validate-env   # fails loudly if anything required is missing/invalid
   npm run build          # dist/ (frontend) + dist/server.cjs (backend)
   npm run start           # Ctrl+C once you see "running on http://0.0.0.0:3000"
   ```

7. **Install the systemd service** (back as a sudo-capable user):

   ```bash
   sudo cp /home/smme411/app/deploy/smme411.service /etc/systemd/system/smme411.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now smme411
   sudo systemctl status smme411      # should show "active (running)"
   journalctl -u smme411 -f           # tail logs
   ```

8. **Install nginx as a reverse proxy with TLS** (see `deploy/nginx.conf`
   for the full config and exact commands) -- it terminates HTTPS on 443
   and forwards to the Node process on `127.0.0.1:3000`, and `certbot`
   handles the Let's Encrypt certificate and HTTP->HTTPS redirect.

9. **Open the firewall** for SSH, HTTP, and HTTPS only (the Node process
   itself should stay bound to `127.0.0.1`/loopback behind nginx, not
   exposed directly):

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 'Nginx Full'
   sudo ufw enable
   ```

10. **Point your domain's A record** at the VPS's public IP (in GoDaddy's
    DNS management for the domain), then verify:

    ```bash
    curl https://<your-domain>/api/health
    ```

**Deploying an update** (no CI/CD wired up yet -- this is a manual pull):

```bash
sudo -u smme411 -i
cd /home/smme411/app
git pull
npm install
npm run build
exit
sudo systemctl restart smme411
```

## Deploying to Railway

1. Create a Railway project and connect this GitHub repository (Railway's
   own GitHub integration auto-deploys on push once connected -- no
   GitHub Actions workflow is needed for this).
2. Set all required environment variables above in the Railway project's
   Variables tab, with `NODE_ENV=production`.
3. Railway reads `railway.json` automatically: it builds with Nixpacks and
   runs `npm run start`. The healthcheck path (`/api/health`) is already
   configured there.
4. Apply database migrations (see above) before the first deploy.
5. Push to your connected branch. Railway builds and deploys automatically.

## Deploying to Fly.io

A third persistent-Node option alongside the VPS and Railway above --
pay-as-you-go pricing (no monthly platform fee), Docker-based deploys via
the `Dockerfile`/`fly.toml`/`.dockerignore` at the repo root. Rough cost
for an always-on `shared-cpu-1x` Machine at 512MB (`fly.toml`'s default):
~$3.69/mo each. `fly.toml` runs `min_machines_running = 2` for redundancy
(see its own comment), so budget for two of those (~$7.38/mo total), plus
negligible outbound bandwidth and a free shared IPv4 -- still small
compared to a VPS, and no idle-scheduler risk once configured as below.

1. **Install the Fly CLI and sign in**: `curl -L https://fly.io/install.sh | sh`,
   then `fly auth login`.

2. **Create the app** (first time only): `fly apps create` -- or just run
   `fly launch --no-deploy` from the repo root, which detects the
   `Dockerfile` and `fly.toml` already here and asks you to confirm or
   change the app name in `fly.toml` (`app = "smme411"` is a placeholder;
   it must be globally unique across all of Fly.io).

3. **Set every required secret** from the "Required Environment Variables"
   table above, plus the two production-specific ones
   (`PAYFAST_PASSPHRASE`, `CERT_SIGNING_PRIVATE_KEY`/`CERT_SIGNING_PUBLIC_KEY`)
   and any optional integrations you're using:

   ```bash
   fly secrets set \
     SUPABASE_URL=... \
     SUPABASE_ANON_KEY=... \
     SUPABASE_SERVICE_ROLE_KEY=... \
     WHATSAPP_TOKEN=... \
     WHATSAPP_PHONE_ID=... \
     GEMINI_API_KEY=... \
     PAYFAST_MERCHANT_ID=... \
     PAYFAST_MERCHANT_KEY=... \
     PAYFAST_PASSPHRASE=... \
     CERT_SIGNING_PRIVATE_KEY=... \
     CERT_SIGNING_PUBLIC_KEY=... \
     INTERNAL_SIGNING_KEY=$(openssl rand -hex 32) \
     WHATSAPP_WEBHOOK_SECRET=$(openssl rand -hex 32) \
     MAKE_WEBHOOK_SECRET=$(openssl rand -hex 32) \
     ADMIN_API_KEY=$(openssl rand -hex 32) \
     CRON_SECRET=$(openssl rand -hex 32)
   ```

   The last five generate their own random value inline -- see the
   "Required in production specifically" table above for what each does.
   `INTERNAL_SIGNING_KEY` in particular is non-negotiable: the server
   refuses to boot in production without it (it signs CSRF tokens, and
   there's no safe degraded fallback).

   `CRON_SECRET` additionally needs the exact same value saved as a GitHub
   Actions repository secret (Settings -> Secrets and variables -> Actions)
   for `.github/workflows/scheduled-jobs.yml` to authenticate with -- along
   with `APP_BASE_URL` set to this app's real deployed URL there too (that
   one is GitHub-Actions-only; it's never read by the deployed backend
   itself). Skipping either leaves every cron-driven feature (Business
   Advisor, certificate-expiry reminders, monthly reports, AI Agent
   Workforce ops, benchmark snapshots) silently inert in production.

   Optional integrations you may also want: `TIGRIS_ACCESS_KEY_ID`,
   `TIGRIS_SECRET_ACCESS_KEY`, `TIGRIS_BUCKET_NAME` (object storage for
   bank-statement uploads -- without these, that upload route honestly
   refuses uploads with a 503 instead of pretending to save them; see
   `.env.example`). `EXA_API_KEY` (real web search for the funder
   application review panel's due-diligence lookup -- without it, that
   endpoint returns a 503 rather than fabricating results).

   `fly secrets set` only injects these into the *running* container --
   they're read at request time, same as any other host. Double-check
   each value has no trailing newline or space before setting it (easy to
   introduce via copy-paste) -- a stray character in `SUPABASE_URL`
   specifically produces a cryptic "Invalid path specified in request
   URL" error from Supabase's edge layer rather than an obviously
   related one.

4. **Apply database migrations** (see above) before the first deploy.

5. **Deploy, passing the three `VITE_` build args** Vite inlines into the
   frontend bundle at *build* time (`fly secrets` above never reaches the
   Docker build step, only the running Machine -- see the `Dockerfile`'s
   own comment on this). None of these three are actually secret: the
   anon key relies on RLS, not secrecy, and the cert key is a public key
   by design.

   ```bash
   fly deploy \
     --build-arg VITE_SUPABASE_URL=... \
     --build-arg VITE_SUPABASE_ANON_KEY=... \
     --build-arg VITE_CERT_SIGNING_PUBLIC_KEY=...
   ```

6. **Verify**: `fly status` shows the Machine running, and
   `curl https://<your-app>.fly.dev/api/health` should return `200`.
   `fly logs` tails the running process.

**One thing to know about this platform specifically:**

- `fly.toml` sets `auto_stop_machines = "off"` deliberately, overriding
  Fly's scale-to-zero default, and keeps `min_machines_running = 2` for
  redundancy. This app runs a real in-process `setInterval` (the
  scheduled-SMS check in `backend/server.js`, every 60s) that needs a
  Machine actually running, not just responding to HTTP traffic -- the
  scale-to-zero default would suspend it during any quiet period with no
  inbound requests. Pricing stays pay-as-you-go either way; this just
  keeps two Machines billed continuously instead of scaling to zero (see
  the cost note above). Every piece of state this app used to keep in a
  local JSON fallback file (business/ledger records, scheduled SMS
  campaigns) now lives in a real Supabase table instead, specifically so
  it's shared correctly across both of these Machines and survives a
  deploy -- there's nothing left that needs a Fly Volume.

For a custom domain with automatic HTTPS: `fly certs add yourdomain.co.za`,
then add the DNS records it prints (A/AAAA records recommended over a
CNAME at the apex). Fly issues and renews the certificate automatically
via Let's Encrypt.

### Staging environment on Fly.io

`fly.staging.toml` is a second, separate app config (`app =
"smme411-staging"`) for a staging environment alongside the production
app above -- it is never read by a plain `fly deploy`; every command
below needs an explicit `--config fly.staging.toml` (and, once the app
exists, `--app smme411-staging` for commands other than `deploy`, which
reads the app name from the config file itself).

1. **Decide on staging's Supabase project first.** Strongly recommended:
   a *separate* Supabase project from production (`mcp__Supabase__create_project`
   if you're doing this through Claude, or the Supabase dashboard), not
   production's project with a different schema -- otherwise staging
   traffic (test registrations, test funding applications, WhatsApp test
   messages) writes into the same tables real users' data lives in. Apply
   the same migrations from `supabase/migrations/` to the new project
   that are already live on production.

2. **Create the app**: `fly apps create smme411-staging` (if that name's
   taken, change it both here and in `fly.staging.toml`'s `app` line).

3. **Set secrets**, scoped to this app with `--app`, pointed at the
   *staging* Supabase project's keys (not production's) and test/sandbox
   credentials for anything else that has one (PayFast has a sandbox
   mode; Meta's WhatsApp test numbers are free):

   ```bash
   fly secrets set --app smme411-staging \
     SUPABASE_URL=... \
     SUPABASE_ANON_KEY=... \
     SUPABASE_SERVICE_ROLE_KEY=... \
     WHATSAPP_TOKEN=... \
     WHATSAPP_PHONE_ID=... \
     GEMINI_API_KEY=... \
     PAYFAST_MERCHANT_ID=... \
     PAYFAST_MERCHANT_KEY=... \
     PAYFAST_PASSPHRASE=... \
     CERT_SIGNING_PRIVATE_KEY=... \
     CERT_SIGNING_PUBLIC_KEY=... \
     INTERNAL_SIGNING_KEY=$(openssl rand -hex 32) \
     WHATSAPP_WEBHOOK_SECRET=$(openssl rand -hex 32) \
     MAKE_WEBHOOK_SECRET=$(openssl rand -hex 32) \
     ADMIN_API_KEY=$(openssl rand -hex 32) \
     CRON_SECRET=$(openssl rand -hex 32)
   ```

   Generate fresh random values here rather than reusing production's --
   these are per-environment secrets, not shared ones.

4. **Deploy**, passing the staging Supabase project's build-time values:

   ```bash
   fly deploy --config fly.staging.toml \
     --build-arg VITE_SUPABASE_URL=... \
     --build-arg VITE_SUPABASE_ANON_KEY=... \
     --build-arg VITE_CERT_SIGNING_PUBLIC_KEY=...
   ```

5. **Verify**: `curl https://smme411-staging.fly.dev/api/health` should
   return `200`. `fly logs --app smme411-staging` tails the running
   process; `fly status --app smme411-staging` shows the Machine state
   (it may show stopped/no Machines between requests -- see
   `fly.staging.toml`'s own comment on why that's expected here, unlike
   production).

Future deploys to staging only need step 4 repeated (`fly deploy --config
fly.staging.toml ...`) -- secrets persist on the app until changed.

## Deploying public-site

`public-site/` is a separate Next.js 16 app (the public marketing/
directory/verification site -- `/`, `/about`, `/blog`, `/business/[slug]`,
`/directory`, `/verify/[id]`), distinct from the main Vite/Express app
this guide otherwise covers. It has a CI build job
(`.github/workflows/ci.yml`'s `public-site-build`) but no deployment
target was ever documented here -- add one before relying on it in
production.

Required environment variables (both read server-side only, see
`public-site/lib/api.ts` and `public-site/next.config.js`):

- `API_URL` -- the main backend's base URL (e.g. `https://api.smme411.biz`).
- `DASHBOARD_URL` -- the Vite dashboard's base URL (e.g.
  `https://smme411.biz`), used by the `/dashboard/*` reverse-proxy rule.

Without these set, the app falls back to `http://localhost:3001`/
`http://localhost:5173`, neither of which resolves from a separate
production host -- every page will render its honest "temporarily
unavailable" / empty-state fallback instead of real data, not an error,
so this is easy to ship by accident without noticing in a quick smoke test.

Build and run like any other Next.js app, on its own port (3002 by
default) behind whatever reverse proxy terminates TLS for the rest of the
stack:

```bash
cd public-site
npm install
API_URL=https://api.smme411.biz DASHBOARD_URL=https://smme411.biz npm run build
API_URL=https://api.smme411.biz DASHBOARD_URL=https://smme411.biz npm run start
```

## Manual / Other Hosts

If deploying to a different persistent-Node host:

```bash
npm install
npm run validate-env   # fails the build if required vars are missing/invalid
npm run build           # builds dist/ (frontend) and dist/server.cjs (backend)
npm run start            # runs dist/server.cjs
```

Then verify with:

```bash
curl https://<your-domain>/api/health
```

A `200` response confirms the server is up and able to reach its
configured dependencies.
