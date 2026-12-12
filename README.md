# SMME411 - The South African Small Business Operating System

## Platform Overview

SMME411 is an AI-powered business operating system that helps South African small businesses become fundable, compliant, and scalable. Our platform serves spaza shops, township entrepreneurs, and small businesses across all 9 provinces.

### Key Features

- **Trust Score (0-1000):** AI-driven credibility metric based on operational data.
- **D3 Trust Score Growth Analytics:** Interactive D3.js vector visualization tracking monthly milestones and compliance spikes.
- **Free CIPC Registration:** Automated business registration via BizPortal.
- **WhatsApp OS & Comms:** Primary user-friendly interface for daily operations and bulk marketing.
- **Supplier Bridge:** Facilitate wholesale order aggregation with verified wholesalers.
- **Funding Access:** Pre-qualified stock boost matching and credit lines.
- **Compliance Tracking:** Real-time CIPC, SARS, POPIA, and B-BBEE status tracking.
- **Academy & Certifications:** Structured business training courses and official trust badges.
- **AI Advisor Hub:** Direct access to specialized coaches, featuring real-time Google Search Grounded fact-checking under Coach Sipho.

---

## Real Architecture

SMME411 is built as a unified, full-stack application leveraging an Express backend coupled with a React SPA frontend:

- **Express.js Backend (`backend/`):** Host API routes (AI coaches, database endpoints, Whatsapp sessions, and Trust score processors).
- **Vite SPA Frontend (`src/`):** React 19 single-page application compiling assets dynamically.
- **Development Routing:** In development, Vite is mounted directly into the Express.js middleware chain. Running `npm run dev` launches the entire full-stack app on a single unified port (**3000**).
- **AI Core:** Integrates with `@google/genai` (utilizing `gemini-3.5-flash` for text tasks and Google Search Grounding for live research).

---

## Directory Structure

```
├── backend/                   # Express.js Server & Router Middleware
│   ├── routes/                # Backend API Routes (AI, Trust, Compliance, WhatsApp, etc.)
│   ├── server.js              # Server entrypoint mounting Vite middleware
│   └── shared.js              # Shared server-side constants & state
├── src/                       # React 19 / Vite Single Page Application
│   ├── app/                   # Dynamic pages (Verify, Certificates)
│   ├── components/            # Interface UI & Dashboard tabs
│   ├── lib/                   # Database clients (Supabase) & UI engines
│   └── main.tsx               # Client entrypoint
├── supabase/                  # Database schema & sequential migrations
│   └── migrations/            # Migration SQL audit trail files
├── public/                    # Client-side static assets
└── package.json               # Full-stack dependency & runner configurations
```

---

## Quick Start

### Prerequisites

- **Node.js 18+**
- **Supabase account** configured and mapped
- **Gemini API Key** (configured as `GEMINI_API_KEY`)

### Environment Variables

Configure your local `.env` with the following variables:

```env
# Database
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key

# Gemini AI (Secret Key - server-side only)
GEMINI_API_KEY=your_gemini_api_key

# Third Party Integrations
WHATSAPP_TOKEN=your_whatsapp_token
WHATSAPP_PHONE_ID=your_phone_id
OZOW_API_KEY=your_ozow_key
```

### Installation & Execution

```bash
# Clone the repository
git clone https://github.com/yourusername/smme411.git
cd smme411

# Install package dependencies
npm install

# Start the unified Dev Server (Vite + Express on port 3000)
npm run dev

# Compile production-optimized SPA assets
npm run build

# Start production server
npm run start
```

---

## Documentation

- **[System Architecture & Design Philosophy](docs/architecture.md)** — Deep technical specification sheet detailing core engines, RLS safety partitions, integrated event pipelines, and workflow automations.
- [API Reference](docs/api.md)
- [Deployment Guide](docs/deployment.md)

---

## Known Issues / Pre-Launch Blockers

Before publishing to production, please note the following launch-blocking integration requirements:

1. **Biometric Selfie Verification Integration:**
   - The `/verify/smile-identity` endpoint currently operates in fail-closed mode under `production` (`503 Service Unavailable`, "not yet integrated with a live provider") to prevent fabricating scores.
   - To launch this live, you must integrate Smile Identity's actual Job API or selfie-to-ID matching contract.
2. **CORS Configuration:**
   - CORS is now strictly restricted to allowed origins in `allowedOrigins` (and `.run.app` in sandbox environments). Ensure all final production web domains are fully added to the allowlist before launch.
3. **Webhook Signatures:**
   - Hardcoded sandbox webhook bypass hashes (e.g., `_990141` suffixes) are now blocked in production mode. Ensure all webhooks send real, cryptographically verifiable signatures matching their secrets.

---

## Contact

- **Website:** [https://smme411.biz](https://smme411.biz)
- **WhatsApp Support:** +27 76 324 3136
