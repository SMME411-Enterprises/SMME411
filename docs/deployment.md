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
persistent Node process** (Railway, Render, Fly.io, a VPS, etc.) -- not a
serverless/static host like Vercel. **Railway is the supported deploy
target** (`railway.json` at the repo root configures the build and start
commands); there is no working Vercel deployment path for this app.

## Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` (see `engines` in `package.json`)
- A Supabase project (database + auth)
- A Railway project (or another host that runs a persistent Node process)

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

Also set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the same
values as `SUPABASE_URL`/`SUPABASE_ANON_KEY` -- the `VITE_`-prefixed copies
are what Vite inlines into the browser bundle (see `.env.example`).

### Optional integrations

Unset optional variables degrade gracefully (simulation/offline mode) --
they don't block startup. See `scripts/validate-env.js`'s `ENV_SCHEMA` for
the full list, which includes `OZOW_API_KEY`/`OZOW_SECRET`,
`SENDGRID_API_KEY`, `DOCUSIGN_SECRET`, `AFRICASTALKING_API_KEY`,
`MAKE_WEBHOOK_SECRET`, and `WHATCHIMP_API_KEY`/`WHATCHIMP_PHONE_NUMBER_ID`.

## Database Migrations

Schema lives in `supabase/migrations/*.sql`. Apply them with the Supabase
CLI against your project before the first deploy, and after pulling any
new migration files:

```bash
supabase link --project-ref <your-project-id>
supabase db push
```

(There is a `scripts/migrate.ts` in this repo, but it calls a Supabase
`exec_sql` RPC function that isn't defined in any migration -- it won't
run against a stock Supabase project. Use `supabase db push` instead.)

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
