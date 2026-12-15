# South African SMME Hub (SMME411) System Architecture

This document serves as the **canonical source of truth** for the design philosophy, engine coordination, technical specifications, and security model of the **SMME411** platform. It is engineered specifically to support township entrepreneurs and informal trade operators across South Africa (Soweto, Gugulethu, Mitchells Plain, Tembisa, etc.) with high-contrast, low-connectivity, and automated digital creditworthiness networks.

---

## 1. System Topology & Architecture Overview

SMME411 is built as a three-tier full-stack application leveraging an Express.js API backend coupled with a React SPA frontend and a hybrid persistence layer (PostgreSQL / Supabase + Redis Cache + Offline Local Storage):

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              REACT SPA FRONTEND (src/)                          │
│   • Multi-Tenant SMME Console  • Offline Continuity  • Certificate Badge Viewer  │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │
                                         ▼ (HTTPS / REST / WebSocket)
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              EXPRESS API BACKEND (backend/)                     │
│  • Modular API Routers (Trust, Verification, WhatsApp, AI Coaches, Banking)     │
│  • Redis-Backed Rate Limiting & Distributed Session Caching                     │
│  • Structured Pino Logging & Real-time Diagnostic Telemetry                     │
└───────────────────┬────────────────────┬───────────────────┬────────────────────┘
                    │                    │                   │
                    ▼                    ▼                   ▼
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────────┐
│   SUPABASE / POSTGRES │ │   REDIS CACHE STORE   │ │     GOOGLE GEMINI AI      │
│ • Multi-Tenant RLS    │ │ • Upstash Redis       │ │ • Grounded Search Engine  │
│ • Encrypted Audits    │ │ • Rate-Limit Store    │ │ • Coach Sipho / Thokozani │
└───────────────────────┘ └───────────────────────┘ └───────────────────────────┘
```

---

## 2. Core Engine Coordination Topology

SMME411 is powered by a multi-engine core that translates everyday informal commerce operations into robust compliance and credit signals:

```
[Commerce Transactions / WhatsApp Logs]
                  │
                  ▼
         [EventTracker Engine] ◄──────────────┐
                  │                           │
                  ▼                           │
        [BusinessDNAEngine]                   │
         ├─ Operations (0-200)                │  Telemetry Logs
         ├─ Compliance (0-200)                │  & Analytics
         ├─ Financial (0-200)                 │
         └─ Market (0-200)                    │
                  │                           │
                  ▼                           │
         [TrustScoreEngine]                   │
         ├─ Identity (20%)                    │
         ├─ Business Reg (20%)                │
         ├─ Bank Signal (15%)                 │
         └─ Compliance (10%)                  │
                  │                           │
                  ▼                           │
        [CertificateEngine]                   │
         └─ Cryptographic Verification QR ────┼───────────────┐
                  │                           │               │
                  ▼                           │               ▼
      [BusinessPassportService] ──────────────┘       [Public Directory]
         └─ Multi-Tenant RLS Snapshots                   └─ SEO & Geolocation
```

### Engine Pipelines:
1. **BusinessDNAEngine (`src/lib/dna/BusinessDNA.ts`)**: Generates a multi-dimensional score (0 - 1000) and letter grades (`AAA` down to `D`) by evaluating a business across six pillars: Trust, Compliance, Financial, Growth, Funding, and Market.
2. **TrustScoreEngine (`src/lib/trust/TrustScoreEngine.ts`)**: Synthesizes structured data elements (CIPC status, owner identity verification, POPIA consent, and monthly bank statements) into a weighted rating index (0 - 1000).
3. **CertificateEngine (`src/lib/certificates/CertificateEngine.ts`)**: Verifies if standard requirements for various levels (`MEMBER`, `VERIFIED`, `TRUSTED`, `ELITE`) are completed. It generates cryptographically verifiable verification hashes, downloads, embeddable badges, and live-scannable QR codes.
4. **BusinessPassportService (`src/lib/passport/BusinessPassport.ts`)**: Aggregates verified trust records, transaction history, CIPC numbers, and DNA profiles into a shareable, investor-ready PDF dossier.
5. **DirectoryService (`src/lib/directory/directory-service.ts`)**: Publishes approved, verified business profiles to public SEO-indexed trade networks to increase local supplier discovery.

---

## 3. Integrated Event Tracking & Automated Workflows

Real business milestones are recorded as structured rows in `business_events` by the server-side routes/handlers that produce them (onboarding, certificates, funding, trust-score updates). Additively, the **EventTracker** (`src/lib/intelligence/event-tracker.ts`) fires an in-process **EventBus** (`src/lib/events/EventBus.ts`) event alongside a real `business_events` write, which real subscribers (structured logging, metrics) and the Automated Business Timeline listen on — currently wired to one real production trigger point (onboarding completion, `src/components/onboarding/OnboardingWizard.tsx`), with more real trigger points to be added over time.

### Workflow Automation (`WorkflowEngine`, `src/lib/workflow/workflow-engine.ts`)

Triggered server-side from `backend/routes/onboarding.js` on real onboarding completion, with per-step state persisted to `workflow_runs`/`workflow_run_steps` so a run survives a server restart. Replaces the older `AutomatedJourneyEngine`, which was dead code (zero real callers, state held only in an in-memory array) and has been deleted:
1. **Business Registration**: Resolves secure multi-tenant profiles.
2. **DNA Calculation**: Computes multi-dimensional operations and resilience metrics.
3. **Trust Score Syncing**: Automatically evaluates available official records and bank signal weights.
4. **Certificate Issuance**: Distributes a cryptographically signed digital operating credential.
5. **Business Passport Compilation**: Serializes a consolidated investor-ready business dossier.
6. **Directory Registration**: Enrolls the profile in the regional trade directory.
7. **Supplier Pool Invitation**: Reserves a slot in an industry wholesale co-op pool, pending a real supplier partner match (no live supplier-matching integration exists yet, so the pool name and discount rate are left unassigned rather than fabricated).
8. **Funding Eligibility Matching**: Aligns business telemetry with SEFA, SEDA, Nedbank, and SAB Foundation criteria.
9. **Investor Visibility Engine**: Flags compliant high-score businesses as visible within SMME411's own internal investor-matching views (there is no external "funding grid" or similar named network).
10. **Automated Reminders**: Schedules automatic compliance and audit notifications.

---

## 4. Security & Compliance Architecture

* **Fail-Closed Biometric Gateway (`/api/verify/smile-identity`)**: Enforces live Smile Identity / iiDENTIFii API keys in production mode (`503 Service Unavailable` if unconfigured) to prevent score fabrication.
* **Distributed Redis Rate Limiter (`src/middleware/rate-limit.ts` & `src/lib/rate-limit/RateLimiter.ts`)**: Uses Upstash Redis with local in-memory fallback to enforce sliding-window rate limits across distributed container instances.
* **Strict CORS & CSRF Controls**: Restricts origin requests to explicit domain allowlists (`allowedOrigins`) with anti-CSRF token verification.
* **Row Level Security (RLS)**: Enforces tenant isolation policies on Supabase tables to safeguard user business ledgers.

---

## 5. Mobile-First Optimization & Offline Continuity

Designed with strict empathy for township entrepreneurs operating on lower-end Android devices under direct sunlight with intermittent connectivity:

* **High-Contrast Typography**: Uses Space Grotesk and Inter pairings with high-contrast slate grids for outdoor readability.
* **Offline-First Action Queue (`src/lib/offline-first.ts`)**: An IndexedDB-backed queue (with a one-time migration from an older `safeStorage`/localStorage version) that currently covers field-agent workflows (`FieldAgentApp.tsx`'s score/visit submissions, certificate-issuance retries) -- POS sales, wallet transactions, and business onboarding do not go through it yet.
* **Queued-write Status (`src/components/common/OfflineStatusBanner.tsx`, `src/components/offline/SyncPendingToast.tsx`)**: Surfaces pending/queued writes in the UI while offline.
* **Offline Conflict Tracking (`getConflicts`/`resolveConflict` in `src/lib/offline-first.ts`)**: Real functions operating on a real IndexedDB-backed conflicts store, but nothing in the current codebase populates that store by comparing a local record against what's actually on the server -- the only thing that currently detects a conflict is `SyncConflictResolver.tsx`'s own same-device duplicate-phone/name heuristic. Genuine local-vs-server conflict detection is not built yet.

---

## 6. Testing & Quality Assurance

* **Express Integration Tests**: Tests mount the actual `app` instance exported from `backend/server.js` using `supertest` (`trust-api.test.ts`, `verification-api.test.ts`, `whatsapp-api.test.ts`).
* **Supabase Client Interception**: Uses mocked clients that simulate full database responses without external network dependencies during test runs.
* **Orphaned File Verification**: CI pipeline includes `npm run check:orphans` to flag unreferenced codebase modules before release.
