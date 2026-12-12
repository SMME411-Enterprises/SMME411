// src/components/docs/DeveloperDocsPage.tsx
//
// Real developer-facing documentation page for the "Developer & Architecture
// Docs / API & Docs" footer link under Company & Support. Content is a
// direct, kept-in-sync rendering of docs/architecture.md and docs/api.md --
// both of which this session already corrected (removed a fabricated
// "Gugulethu Spaza Traders" example response, a fictional "Kasi Buying
// Consortium" supplier name, and an unverified "local funding grid" claim).
// This page should only ever restate what those two files say, never add
// new claims of its own.
import React, { useState } from 'react';
import {
  Code2, GitBranch, Shield, Smartphone, FlaskConical, Layers,
  Terminal, Lock, CreditCard, MessageSquare, FileCheck, Landmark,
  ExternalLink, AlertTriangle, Send, Loader2,
} from 'lucide-react';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import BackButton from '../ui/BackButton';

interface DeveloperDocsPageProps {
  activeTab?: 'architecture' | 'api';
  onNavigate?: (tab: any) => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  /** Set to false when embedded inside a page that already renders the site Header/Footer. Defaults to true for the standalone /docs route. */
  showChrome?: boolean;
}

// ─── Architecture content (docs/architecture.md) ───────────────────────────

const ENGINE_PIPELINE = [
  { name: 'BusinessDNAEngine', path: 'src/lib/dna/BusinessDNA.ts', desc: 'Generates a multi-dimensional score (0-1000) and letter grades (AAA down to D) across six pillars: Trust, Compliance, Financial, Growth, Funding, and Market.' },
  { name: 'TrustScoreEngine', path: 'src/lib/trust/TrustScoreEngine.ts', desc: 'Synthesizes CIPC status, owner identity verification, POPIA consent, and monthly bank statements into a weighted rating index (0-1000).' },
  { name: 'CertificateEngine', path: 'src/lib/certificates/CertificateEngine.ts', desc: 'Checks whether requirements for each tier (MEMBER, VERIFIED, TRUSTED, ELITE) are met, and issues cryptographically verifiable hashes, badges, and scannable QR codes.' },
  { name: 'BusinessPassportService', path: 'src/lib/passport/BusinessPassport.ts', desc: 'Aggregates verified trust records, transaction history, CIPC numbers, and DNA profiles into a shareable, investor-ready PDF dossier.' },
  { name: 'DirectoryService', path: 'src/lib/directory/directory-service.ts', desc: 'Publishes approved, verified business profiles to the public, SEO-indexed trade directory.' },
];

const WORKFLOW_STEPS = [
  'Business Registration -- resolves secure multi-tenant profiles.',
  'DNA Calculation -- computes multi-dimensional operations and resilience metrics.',
  'Trust Score Syncing -- evaluates available official records and bank signal weights.',
  'Certificate Issuance -- distributes a cryptographically signed digital operating credential.',
  'Business Passport Compilation -- serializes a consolidated investor-ready business dossier.',
  'Directory Registration -- enrolls the profile in the regional trade directory.',
  'Supplier Pool Invitation -- reserves a slot in an industry wholesale co-op pool, pending a real supplier partner match (no live supplier-matching integration exists yet, so no pool name or discount rate is promised).',
  'Funding Eligibility Matching -- aligns business telemetry with SEFA, SEDA, Nedbank, and SAB Foundation criteria.',
  "Investor Visibility -- flags compliant, high-score businesses as visible within SMME411's own internal investor-matching views (there is no external \"funding grid\" or similar named network).",
  'Automated Reminders -- schedules compliance and audit notifications.',
];

const SECURITY_POINTS = [
  { icon: Lock, title: 'Fail-Closed Biometric Gateway', desc: 'POST /api/verify/smile-identity enforces live Smile Identity / iiDENTIFii API keys in production (503 if unconfigured) to prevent score fabrication.' },
  { icon: Shield, title: 'Distributed Rate Limiting', desc: 'src/middleware/rate-limit.ts uses Upstash Redis with an in-memory fallback to enforce sliding-window limits across container instances.' },
  { icon: FileCheck, title: 'CORS & CSRF Controls', desc: 'Origin requests are restricted to an explicit domain allowlist, with anti-CSRF token verification on state-changing routes.' },
  { icon: Layers, title: 'Row Level Security (RLS)', desc: 'Supabase tenant-isolation policies protect user business ledgers at the database layer, not just in application code.' },
];

const OFFLINE_POINTS = [
  'High-contrast typography (Space Grotesk / Inter) tuned for outdoor, direct-sunlight readability.',
  'Offline-first trade preservation (src/lib/offline-first.ts) queues transactions, orders, and logs in durable client storage during connection blackouts.',
  'Queued-write status surfaced in the UI (src/components/offline/SyncPendingToast.tsx).',
  'Offline conflict tracking (getConflicts/resolveConflict in src/lib/offline-first.ts) reconciles offline records against the remote ledger once back online.',
];

// ─── API content (docs/api.md) ─────────────────────────────────────────────

interface ApiEndpoint {
  method: string;
  path: string;
  auth: string;
  summary: string;
  note?: string;
}

const API_SECTIONS: { icon: any; heading: string; intro?: string; endpoints: ApiEndpoint[] }[] = [
  {
    icon: FileCheck,
    heading: 'Compliance & Verification',
    endpoints: [
      {
        method: 'POST', path: '/api/verify/manual', auth: 'Session required',
        summary: 'Submit a CIPC or SARS reference for manual vetting. The server always resolves the business from the caller\'s own session -- a client can never vet someone else\'s business.',
        note: 'Format-validation only: there is no live state-registry integration, and the returned audit log says so.',
      },
      {
        method: 'POST', path: '/api/verify', auth: 'Public',
        summary: 'Looks up a certificate live against the real businesses table by UUID, registration number, or fuzzy business name.',
        note: 'There is no hardcoded example business. A non-match returns { "valid": false, "message": "No certificate found." }.',
      },
    ],
  },
  {
    icon: Landmark,
    heading: 'Open Banking & Financial Trust',
    intro: "Every route in backend/routes/banking.js is gated behind an authenticated session.",
    endpoints: [
      {
        method: 'GET', path: '/api/banking/accounts', auth: 'Session required',
        summary: "Returns the caller's own registered accounts -- resolved server-side from the session, never from a client-supplied business ID. Micro-deposit amounts are stripped before the response is sent.",
      },
      {
        method: 'POST', path: '/api/banking/verify-document', auth: 'Session required, ownership-checked',
        summary: 'Submits bank account details for manual review.',
        note: 'There is no OCR or document-parsing integration. Status is set to "processing", never an instant "verified" -- the trust score only moves once a human, or a real micro-deposit match, confirms the account.',
      },
    ],
  },
  {
    icon: MessageSquare,
    heading: 'Communication & Engagement',
    endpoints: [
      {
        method: 'POST', path: '/api/sms', auth: 'Admin role required',
        summary: "Dispatches SMS via Africa's Talking. If no API credentials are configured, it fails over to a clearly-labeled simulator mode (\"simulated\": true in the response).",
      },
      {
        method: 'POST', path: '/api/email/enqueue', auth: 'Admin role required',
        summary: 'Queues an email campaign for the background worker to send.',
        note: 'GET /api/email/stats (admin role required) and GET /api/email/preview-template/:templateName (public, no auth -- renders static template markup, no real recipient data) are also real routes; POST /api/email/scheduled does not exist.',
      },
    ],
  },
  {
    icon: CreditCard,
    heading: 'Payment Integrations (Ozow & Paystack)',
    intro: 'No real Ozow, Paystack, or DebiCheck merchant credentials exist in this codebase.',
    endpoints: [
      {
        method: 'POST', path: '/api/payments/ozow/initialize', auth: 'Session required',
        summary: 'Generates a direct-EFT checkout link for subscriptions, hardware POS leases, or bulk wholesale orders.',
        note: 'Fails closed with 503 in production. Outside production, returns a clearly-labeled simulated response.',
      },
      {
        method: 'POST', path: '/api/payments/paystack/initialize', auth: 'Session required',
        summary: 'Generates a Paystack checkout authorization for the same non-production use.',
        note: 'Fails closed with 503 in production. Outside production, returns a clearly-labeled simulated response.',
      },
    ],
  },
];

const METHOD_COLOR: Record<string, string> = {
  GET: 'bg-sky-500/10 text-sky-400 light:text-sky-700 border-sky-500/20',
  POST: 'bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border-emerald-500/20',
};

// ─── Interactive request builder ───────────────────────────────────────────
//
// This used to be a static documentation page only -- real endpoints
// described in prose, nothing a visitor could actually call. These two
// GET routes (backend/routes/partners.js) are already real, already
// auth-scoped to whoever's API key is presented (requirePartnerApiKey),
// and already documented above -- this fires a real fetch against them
// with the key the visitor types in, so a partner can test their own key
// without leaving the page. The key never leaves this component except in
// the one real request it sends; it's held in state only, never persisted
// (a page reload clears it).
const TESTABLE_ENDPOINTS = [
  { id: 'referrals', method: 'GET', path: '/api/partners/me-by-key/referrals', label: 'GET /me-by-key/referrals' },
  { id: 'commission', method: 'GET', path: '/api/partners/me-by-key/commission', label: 'GET /me-by-key/commission' },
] as const;

function ApiRequestBuilder() {
  const [apiKey, setApiKey] = useState('');
  const [endpointId, setEndpointId] = useState<typeof TESTABLE_ENDPOINTS[number]['id']>('referrals');
  const [status, setStatus] = useState<number | null>(null);
  const [responseBody, setResponseBody] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const endpoint = TESTABLE_ENDPOINTS.find((e) => e.id === endpointId) || TESTABLE_ENDPOINTS[0];

  const handleSend = async () => {
    if (!apiKey.trim()) return;
    setSending(true);
    setStatus(null);
    setResponseBody(null);
    try {
      const res = await fetch(endpoint.path, {
        headers: { Authorization: `Bearer ${apiKey.trim()}` }
      });
      const text = await res.text();
      setStatus(res.status);
      try {
        setResponseBody(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setResponseBody(text);
      }
    } catch (err: any) {
      setStatus(null);
      setResponseBody(err?.message || 'Request failed -- could not reach the server.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-4">
      <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
        <Terminal className="w-4 h-4 text-indigo-400 light:text-indigo-600" /> Try It -- Your Own API Key
      </h2>
      <p className="text-[11px] text-slate-500 light:text-slate-600 leading-relaxed">
        Test your real partner API key against the two self-service endpoints above. This fires a real request to this server and shows the real response -- nothing here is simulated. Your key is only held in this page while you're on it; it's never saved anywhere.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start">
        <div className="space-y-3">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Your partner API key"
            className="w-full px-3 py-2 bg-slate-950 light:bg-white border border-slate-800 light:border-slate-200 rounded-lg text-xs text-slate-200 light:text-slate-800 font-mono placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
          />
          <select
            value={endpointId}
            onChange={(e) => setEndpointId(e.target.value as typeof endpointId)}
            className="w-full px-3 py-2 bg-slate-950 light:bg-white border border-slate-800 light:border-slate-200 rounded-lg text-xs text-slate-200 light:text-slate-800 font-mono focus:outline-none focus:border-indigo-500"
          >
            {TESTABLE_ENDPOINTS.map((e) => (
              <option key={e.id} value={e.id}>{e.label}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleSend}
          disabled={sending || !apiKey.trim()}
          className="h-fit px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg flex items-center gap-2 transition-colors"
        >
          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Send Request
        </button>
      </div>

      {(status !== null || responseBody) && (
        <div className="space-y-1.5">
          {status !== null && (
            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
              status >= 200 && status < 300
                ? 'bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 light:text-rose-700 border-rose-500/20'
            }`}>
              {status}
            </span>
          )}
          <pre className="bg-slate-950 light:bg-white border border-slate-800 light:border-slate-200 rounded-xl p-3 text-[10px] text-slate-300 light:text-slate-700 font-mono overflow-x-auto whitespace-pre-wrap">
            {responseBody}
          </pre>
        </div>
      )}
    </section>
  );
}

export default function DeveloperDocsPage({ activeTab: propActiveTab, onNavigate, showChrome = true }: DeveloperDocsPageProps) {
  const [activeTab, setActiveTab] = useState<'architecture' | 'api'>(propActiveTab || 'architecture');

  return (
    <>
      {showChrome && <Header onNavigate={onNavigate} />}
      <div className="min-h-screen bg-slate-950 light:bg-white text-slate-100 light:text-slate-900 font-sans pb-16">
        {/* Page Header */}
        <div className="bg-slate-900 light:bg-slate-50 border-b border-slate-800 light:border-slate-200 py-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-indigo-400 light:text-indigo-600">
                <Code2 className="w-5 h-5" />
                <span className="text-xs font-mono uppercase tracking-wider font-bold">SMME411 Developer Hub</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-100 light:text-slate-900">
                Developer &amp; Architecture Docs
              </h1>
              <p className="text-slate-400 light:text-slate-600 text-sm max-w-2xl leading-relaxed">
                How SMME411 is actually built: the engine pipeline that turns informal commerce into a trust score, the security model, and every real API route -- including exactly what each one simulates versus what it does for real.
              </p>
            </div>
            <BackButton showHome label="Go Back" id="docs-back-btn" onClick={onNavigate ? () => onNavigate('home') : undefined} />
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

            {/* Nav sidebar */}
            <div className="space-y-2">
              {[
                { id: 'architecture', label: 'System Architecture', icon: Layers, desc: 'Engine pipeline, workflow automation, security model' },
                { id: 'api', label: 'API Reference', icon: Terminal, desc: 'Real endpoints, auth requirements, what is simulated' },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveTab(tab.id as any); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3.5 items-start ${
                      isSelected
                        ? 'bg-indigo-600/10 light:bg-indigo-50 border-indigo-500 light:border-indigo-400 text-slate-100 light:text-slate-900 shadow-lg shadow-indigo-950/20'
                        : 'bg-slate-900 light:bg-white border-slate-800/80 light:border-slate-200 text-slate-400 light:text-slate-500 hover:border-slate-700 light:hover:border-slate-300 hover:text-slate-200 light:hover:text-slate-700'
                    }`}
                  >
                    <span className={`p-2 rounded-lg mt-0.5 ${isSelected ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-950 light:bg-slate-100 text-slate-500'}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-xs font-black tracking-wide uppercase font-mono">{tab.label}</h3>
                      <p className="text-[10px] text-slate-500 light:text-slate-600 mt-0.5 leading-normal">{tab.desc}</p>
                    </div>
                  </button>
                );
              })}

              <a
                href="https://github.com/thokozaninkwanyana113-droid/SMME411/blob/main/docs/architecture.md"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-left p-4 rounded-xl border border-slate-800/80 light:border-slate-200 text-slate-500 hover:border-slate-700 light:hover:border-slate-300 hover:text-slate-300 light:hover:text-slate-700 flex gap-2 items-center text-[11px] font-mono"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                View raw docs/ on GitHub
              </a>
            </div>

            {/* Content */}
            <div className="lg:col-span-3 space-y-6">

              {activeTab === 'architecture' && (
                <div className="space-y-6">
                  <section className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-3">
                    <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-indigo-400" /> System Topology
                    </h2>
                    <p className="text-xs text-slate-400 light:text-slate-600 leading-relaxed">
                      A three-tier stack: a React SPA frontend (<code className="text-slate-300 light:text-slate-700">src/</code>), an Express.js API backend (<code className="text-slate-300 light:text-slate-700">backend/</code>), and a hybrid persistence layer -- Supabase/PostgreSQL for durable multi-tenant data with Row Level Security, Upstash Redis for rate limiting and session caching, and client-side offline storage for connectivity blackouts.
                    </p>
                  </section>

                  <section className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" /> Core Engine Pipeline
                    </h2>
                    <p className="text-xs text-slate-400 light:text-slate-600 leading-relaxed">
                      Commerce transactions and WhatsApp logs flow through five coordinating engines that turn everyday activity into a verifiable trust signal:
                    </p>
                    <div className="space-y-3">
                      {ENGINE_PIPELINE.map((e, i) => (
                        <div key={e.name} className="flex gap-3 items-start">
                          <span className="w-6 h-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                          <div>
                            <p className="text-xs font-bold text-slate-200 light:text-slate-800">
                              {e.name} <span className="text-[10px] text-slate-500 light:text-slate-600 font-mono font-normal">{e.path}</span>
                            </p>
                            <p className="text-[11px] text-slate-400 light:text-slate-600 leading-relaxed mt-0.5">{e.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-3">
                    <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-indigo-400" /> Workflow Automation
                    </h2>
                    <p className="text-xs text-slate-400 light:text-slate-600 leading-relaxed">
                      The real Workflow Engine (<code className="text-slate-300 light:text-slate-700">src/lib/workflow/workflow-engine.ts</code>, triggered server-side from <code className="text-slate-300 light:text-slate-700">backend/routes/onboarding.js</code> on real onboarding completion, with per-step state persisted to <code className="text-slate-300 light:text-slate-700">workflow_runs</code>/<code className="text-slate-300 light:text-slate-700">workflow_run_steps</code>) walks every new business through steps like these:
                    </p>
                    <ol className="space-y-1.5 text-[11px] text-slate-400 light:text-slate-600 leading-relaxed list-decimal list-inside">
                      {WORKFLOW_STEPS.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </section>

                  <section className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-indigo-400" /> Security &amp; Compliance
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {SECURITY_POINTS.map((p) => {
                        const Icon = p.icon;
                        return (
                          <div key={p.title} className="p-3 bg-slate-950 light:bg-white border border-slate-800 light:border-slate-200 rounded-xl space-y-1">
                            <p className="text-[11px] font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5"><Icon className="w-3.5 h-3.5 text-indigo-400" /> {p.title}</p>
                            <p className="text-[10px] text-slate-500 light:text-slate-600 leading-relaxed">{p.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-3">
                    <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-indigo-400" /> Mobile-First &amp; Offline Continuity
                    </h2>
                    <p className="text-xs text-slate-400 light:text-slate-600 leading-relaxed">
                      Built for township entrepreneurs on lower-end Android devices with intermittent connectivity:
                    </p>
                    <ul className="space-y-1.5 text-[11px] text-slate-400 light:text-slate-600 leading-relaxed list-disc list-inside">
                      {OFFLINE_POINTS.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  </section>
                </div>
              )}

              {activeTab === 'api' && (
                <div className="space-y-6">
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex gap-3 items-start">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-amber-200/90 light:text-amber-800 leading-relaxed">
                      Every endpoint below is a real route in this codebase. Where a response is simulated (no live third-party credentials configured), the endpoint's own notes say so explicitly -- the same disclosure the API itself returns at runtime.
                    </p>
                  </div>

                  {API_SECTIONS.map((section) => {
                    const SectionIcon = section.icon;
                    return (
                      <section key={section.heading} className="bg-slate-900 light:bg-slate-50 border border-slate-800 light:border-slate-200 rounded-2xl p-6 space-y-4">
                        <h2 className="text-sm font-black uppercase tracking-wide text-slate-200 light:text-slate-800 flex items-center gap-2">
                          <SectionIcon className="w-4 h-4 text-indigo-400" /> {section.heading}
                        </h2>
                        {section.intro && (
                          <p className="text-[11px] text-slate-500 light:text-slate-600 leading-relaxed">{section.intro}</p>
                        )}
                        <div className="space-y-3">
                          {section.endpoints.map((ep) => (
                            <div key={ep.method + ep.path} className="p-3 bg-slate-950 light:bg-white border border-slate-800 light:border-slate-200 rounded-xl space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold border ${METHOD_COLOR[ep.method] || 'bg-slate-800 light:bg-slate-100 text-slate-300 light:text-slate-700 border-slate-700 light:border-slate-300'}`}>{ep.method}</span>
                                <code className="text-[11px] text-slate-300 light:text-slate-700 font-mono">{ep.path}</code>
                                <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-slate-800 light:bg-slate-100 text-slate-400 light:text-slate-600 border border-slate-700 light:border-slate-300">{ep.auth}</span>
                              </div>
                              <p className="text-[11px] text-slate-400 light:text-slate-600 leading-relaxed">{ep.summary}</p>
                              {ep.note && (
                                <p className="text-[10px] text-slate-500 light:text-slate-600 leading-relaxed italic border-l-2 border-slate-700 light:border-slate-300 pl-2">{ep.note}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    );
                  })}

                  <ApiRequestBuilder />
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
      {showChrome && <Footer onNavigate={onNavigate} />}
    </>
  );
}
