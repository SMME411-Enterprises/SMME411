# syntax=docker/dockerfile:1.7
#
# SMME411 production image. `npm run build` (see package.json) bundles
# the Express backend (backend/server.js) into dist/server.cjs with
# esbuild (--packages=external, so real node_modules must still be
# present at runtime, not fully bundled) and builds the Vite frontend
# into dist/ as static files that same server serves. This is a single
# persistent Node process -- there is no serverless entrypoint anywhere
# in this repo -- which is exactly what a Fly Machine runs (see
# docs/deployment.md's "Deploying to Fly.io" section for the full guide,
# including the required `fly secrets set` / `--build-arg` values).
FROM node:22-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY / VITE_CERT_SIGNING_PUBLIC_KEY
# are inlined into the frontend bundle by Vite at build time, not read at
# runtime -- `fly secrets` only injects env vars into the running
# container, so these three must be passed as Docker build args instead
# (`fly deploy --build-arg VITE_SUPABASE_URL=... ...`). None of the three
# are actually secret: the anon key relies on RLS, not secrecy, and the
# cert key is a public key by design (see .env.example).
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_CERT_SIGNING_PUBLIC_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_CERT_SIGNING_PUBLIC_KEY=$VITE_CERT_SIGNING_PUBLIC_KEY

# npm run build's own prebuild step (lint + the check-*.js integrity
# scripts) needs the full source tree present, so this COPY comes after
# npm ci rather than copying just package.json first the way a typical
# dependency-caching Dockerfile would -- those scripts read source files
# that don't exist yet at that point otherwise.
COPY . .
RUN npm run build

# Drop devDependencies (typescript, vite, esbuild, jest, ...) now that
# the build that needed them is done, in-place rather than as a second
# independent `npm ci --omit=dev` in the runtime stage below -- two
# separate `npm ci` invocations are otherwise independent Dockerfile
# stages, which BuildKit runs in parallel, and two concurrent npm
# installs competing for the same registry connections intermittently
# tripped a real npm bug (https://github.com/npm/cli/issues, "Exit
# handler never called!") under constrained build-machine resources.
# One `npm ci` total avoids that entirely.
RUN npm prune --omit=dev

# ---- runtime: no devDependencies, no source tree -- just what's needed
# to run dist/server.cjs ----
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

# `WORKDIR /app` above creates /app as root before anything is copied
# into it, and `COPY --chown` only chowns the files/dirs it copies, not
# the pre-existing destination directory -- so without this, /app itself
# stays root:root (mode 755) and the unprivileged `node` user below can
# read everything but can't create new files directly under /app. That
# broke backend/routes/core-legacy.js's runtime
# `fs.writeFileSync(path.resolve(process.cwd(), '.env.local'), ...)`
# with EACCES whenever that write path is actually reached (it's gated
# behind ALLOW_ADMIN_ENV_WRITES in production, so this didn't surface by
# default, but the intent below -- `node` owning what it needs to read
# and write -- wasn't actually achieved for /app itself).
RUN chown node:node /app

# --chown so the unprivileged `node` user (built into node:22-slim, uid
# 1000) owns everything it needs to read.
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/scripts/node-ws-polyfill.mjs ./scripts/node-ws-polyfill.mjs
COPY --chown=node:node package.json package-lock.json ./

# Run as the unprivileged `node` user rather than root -- the base image
# ships this user already, so no addgroup/adduser needed. Narrows the
# blast radius of any RCE in the Node process to what `node` can reach.
USER node

EXPOSE 3000
CMD ["node", "--import", "./scripts/node-ws-polyfill.mjs", "dist/server.cjs"]
