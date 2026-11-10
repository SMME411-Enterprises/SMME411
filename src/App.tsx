import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { Footer } from './components/layout/Footer';
import { GlobalToastContainer } from './components/notifications/GlobalToast';
import { SyncPendingToast } from './components/offline/SyncPendingToast';
import { OfflineStatusBanner } from './components/common/OfflineStatusBanner';
import { SuperAppOffline } from './lib/offline-first';
import { platformOrchestrator } from './lib/platform-orchestrator';
import type { FieldAgentSession } from './components/agent/FieldAgentAccessGuard';
import { ReferralAttributionCapture } from './components/agency/ReferralAttributionCapture';

// Directly import core HomePortal to prevent dynamic import chunk failure on root route
import HomePortal from './components/HomePortal';

// Helper function to retry failed dynamic imports (e.g. stale Vite dev
// chunks, or a transient esbuild/dev-server hiccup under CPU/memory
// pressure -- observed in CI: e2e-cypress's verify-business.cy.ts spec
// hit a real, reproducible "Something went wrong" ErrorBoundary crash on
// first navigation to this lazy route, which this single 800ms retry
// wasn't giving the dev server enough time to recover from before giving
// up and reloading once). Three attempts with increasing backoff (800ms,
// 1600ms, 3200ms) give a slow/loaded dev server real room to catch up
// before falling back to a full reload.
function lazyWithRetry<T extends React.ComponentType<any>>(
  componentImport: () => Promise<any>
) {
  return lazy(async () => {
    const delaysMs = [0, 800, 1600, 3200];
    let lastError: unknown;
    for (let attempt = 0; attempt < delaysMs.length; attempt++) {
      if (delaysMs[attempt] > 0) {
        await new Promise(resolve => setTimeout(resolve, delaysMs[attempt]));
      }
      try {
        const module = await componentImport();
        return module.default ? module : { default: module };
      } catch (error) {
        lastError = error;
        console.warn(`Dynamic import failed (attempt ${attempt + 1}/${delaysMs.length}), retrying...`, error);
      }
    }
    console.error('Dynamic import retries exhausted, reloading page...', lastError);
    if (typeof window !== 'undefined' && !sessionStorage.getItem('dynamic_import_reloaded')) {
      sessionStorage.setItem('dynamic_import_reloaded', 'true');
      window.location.reload();
    }
    throw lastError;
  });
}
const FunderHub = lazyWithRetry(() => import('./components/funding/FunderHub').then(m => ({ default: m.FunderHub })));
const MunicipalityOS = lazyWithRetry(() => import('./components/municipality/MunicipalityOS').then(m => ({ default: m.MunicipalityOS })));
const AgencyPortal = lazyWithRetry(() => import('./components/agency/AgencyPortal').then(m => ({ default: m.AgencyPortal })));
const ReferralLanding = lazyWithRetry(() => import('./components/agency/ReferralLanding'));
const PartnerApplicationForm = lazyWithRetry(() => import('./components/partners/PartnerApplicationForm'));
const FieldAgentApp = lazyWithRetry(() => import('./components/agent/FieldAgentApp').then(m => ({ default: m.FieldAgentApp })));
const FieldAgentAccessGuard = lazyWithRetry(() => import('./components/agent/FieldAgentAccessGuard').then(m => ({ default: m.FieldAgentAccessGuard })));
const RequireSignedIn = lazyWithRetry(() => import('./components/auth/RequireSignedIn').then(m => ({ default: m.RequireSignedIn })));
const WhatsAppOS = lazyWithRetry(() => import('./components/dashboard/WhatsAppOS'));
const AboutPage = lazyWithRetry(() => import('./components/about/AboutPage'));
const DeveloperDocsPage = lazyWithRetry(() => import('./components/docs/DeveloperDocsPage'));
const VerifyPage = lazyWithRetry(() => import('./components/verification/VerifyPage'));
const VerifyCertificatePage = lazyWithRetry(() => import('./app/verify/certificate/[id]/page'));
const ResetPasswordPage = lazyWithRetry(() => import('./components/auth/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const PublicBusinessProfile = lazyWithRetry(() => import('./components/public/PublicBusinessProfile'));
const EnvironmentConfig = lazyWithRetry(() => import('./components/admin/EnvironmentConfig'));
const AutomationDashboard = lazyWithRetry(() => import('./components/admin/AutomationDashboard').then(m => ({ default: m.AutomationDashboard })));
const CommandCentre = lazyWithRetry(() => import('./components/command-centre/CommandCentre').then(m => ({ default: m.CommandCentre })));
// 1710 lines -- was statically imported here despite only ever rendering
// on admin routes (never the root route, unlike HomePortal above), which
// forced it into the shared/common bundle regardless of HomePortal's and
// CommandCentre's own lazy imports of it (Rollup's INEFFECTIVE_DYNAMIC_IMPORT
// warning for exactly this). This was the real blocker behind "/"'s
// Lighthouse performance score staying stuck at CI's lower bound even
// after median-of-5 sampling -- the dead weight was always in the bundle.
const OwnerGovernanceHub = lazyWithRetry(() => import('./components/admin/OwnerGovernanceHub').then(m => ({ default: m.OwnerGovernanceHub })));
// Renamed from admin/CommandCentre.tsx -- its export shared the exact name
// of the unrelated component above (command-centre/CommandCentre.tsx),
// which owns the main /admin route; this one only ever mounts at
// /admin/ops-console. Same component, distinct name at the source now
// instead of only disambiguated by this import alias.
const OpsConsole = lazyWithRetry(() => import('./components/admin/OpsConsole').then(m => ({ default: m.OpsConsole })));
const LegalHub = lazyWithRetry(() => import('./components/legal/LegalHub'));
const BlogPage = lazyWithRetry(() => import('./components/blog/BlogPage'));
const OnboardingWizard = lazyWithRetry(() => import('./components/onboarding/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const ObsidianAdminHub = lazyWithRetry(() => import('./components/admin/ObsidianAdminHub').then(m => ({ default: m.ObsidianAdminHub })));
const CentralAPIGateway = lazyWithRetry(() => import('./components/dashboard/CentralAPIGateway').then(m => ({ default: m.CentralAPIGateway })));
const CoreCommerceDashboard = lazyWithRetry(() => import('./components/commerce/CoreCommerceDashboard').then(m => ({ default: m.CoreCommerceDashboard })));
const WalletDashboard = lazyWithRetry(() => import('./components/wallet/WalletDashboard').then(m => ({ default: m.WalletDashboard })));
const BenchmarkRoute = lazyWithRetry(() => import('./components/benchmarking/BenchmarkRoute').then(m => ({ default: m.BenchmarkRoute })));
const BusinessSupportPage = lazyWithRetry(() => import('./components/support/BusinessSupportPage').then(m => ({ default: m.BusinessSupportPage })));
const BusinessDirectory = lazyWithRetry(() => import('./components/public/BusinessDirectory').then(m => ({ default: m.BusinessDirectory })));
const BackendAccessGuard = lazyWithRetry(() => import('./components/admin/BackendAccessGuard').then(m => ({ default: m.BackendAccessGuard })));
const TrustGrowthD3Dashboard = lazyWithRetry(() => import('./components/trust/TrustGrowthD3Dashboard').then(m => ({ default: m.TrustGrowthD3Dashboard })));
const WhatChimpIntegrationDashboard = lazyWithRetry(() => import('./components/admin/WhatChimpIntegrationDashboard').then(m => ({ default: m.WhatChimpIntegrationDashboard })));
const CRMPage = lazyWithRetry(() => import('./components/crm/CRMPage'));

export default function App() {
  useEffect(() => {
    // Initialize platform orchestrator
    try {
      platformOrchestrator.init();
    } catch (err) {
      console.warn('[App] Platform orchestrator init warning:', err);
    }

    // Attempt an initial sync of any queued offline actions on app load --
    // the real engine (offlineFirstEngine, aliased here as SuperAppOffline).
    // The recurring background sync itself is handled by
    // usePersistentInterval.ts's heartbeat, which self-starts on import.
    SuperAppOffline.syncNow().catch(err => {
      console.warn('[App] Initial offline sync warning:', err);
    });
  }, []);

  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <div className="flex flex-col min-h-screen bg-slate-950">
            <ReferralAttributionCapture />

            <div className="flex-grow">
              <Routes>
                <Route path="/ref/:partnerId" element={<ReferralLanding />} />
                <Route path="/partners/apply" element={<PartnerApplicationForm />} />
                <Route path="/" element={<HomePortal />} />
                {/* /growth, /growth-journey, /transformation; /ecosystem-ports,
                    /ports; /platform-modules, /modules -- each pair/triple is
                    the same tab under more than one historical URL. Keep all
                    of them: nothing breaks by having both, but removing one
                    could break an external link/bookmark that predates the
                    other name. */}
                <Route path="/growth" element={<HomePortal activeTabOverride="growth_journey" />} />
                <Route path="/growth-journey" element={<HomePortal activeTabOverride="growth_journey" />} />
                <Route path="/transformation" element={<HomePortal activeTabOverride="growth_journey" />} />
                <Route path="/ecosystem-ports" element={<HomePortal activeTabOverride="ecosystem_ports" />} />
                <Route path="/ports" element={<HomePortal activeTabOverride="ecosystem_ports" />} />
                <Route path="/platform-modules" element={<HomePortal activeTabOverride="platform_modules" />} />
                <Route path="/modules" element={<HomePortal activeTabOverride="platform_modules" />} />
                <Route path="/pos" element={<HomePortal activeTabOverride="pos" />} />
                <Route path="/tax-calculator" element={<HomePortal activeTabOverride="tax_calculator" />} />
                <Route path="/passport" element={<HomePortal activeTabOverride="my_passport" />} />
                {/* The passport's own QR code and WhatsApp/LinkedIn share
                    links (EnhancedBusinessPassport.tsx) point at
                    /passport/{businessId} -- there was no route for that
                    at all, only the exact path "/passport" (which opens
                    the signed-in user's own tab, not a public view of
                    whoever's id was shared). PublicBusinessProfile is
                    already the real public passport view (same one
                    /business/:id uses). */}
                <Route path="/passport/:id" element={<PublicBusinessProfile />} />
                <Route path="/academy" element={<HomePortal activeTabOverride="academy" />} />
                <Route path="/directory" element={<HomePortal activeTabOverride="directory_search" />} />
                <Route path="/community" element={<HomePortal activeTabOverride="community" />} />
                <Route path="/partners" element={<HomePortal activeTabOverride="partners" />} />
                <Route path="/briefing" element={<HomePortal activeTabOverride="executive_briefing" />} />
                <Route path="/knowledge" element={<HomePortal activeTabOverride="knowledge_hub" />} />
                {/* These 5 are the actual HomePortal tab ids behind AI-suggested
                    next actions (pregenerated-content.ts welcome packs/tips/FAQs,
                    AIActionButtons.tsx's default actions) which navigate(`/${target}`)
                    -- none of these had a route at all, so every one of these
                    AI-suggested buttons was a 404. */}
                <Route path="/spaza" element={<HomePortal activeTabOverride="ledger" />} />
                <Route path="/certificate" element={<HomePortal activeTabOverride="certificates" />} />
                <Route path="/trust" element={<HomePortal activeTabOverride="trust_centre" />} />
                <Route path="/compliance" element={<HomePortal activeTabOverride="compliance" />} />
                <Route path="/funding" element={<HomePortal activeTabOverride="funding" />} />
                 {/* /agents and /orchestrator used to alias the internal
                     admin Command Centre (Dashboard/Strategy/AI
                     Predictions/Tasks/Team/... -- no "agents" tab
                     anywhere), gated behind BackendAccessGuard. A trader
                     following either link landed on an unrelated ops
                     dashboard they likely couldn't even access. The real
                     AI agent workforce panel (intents, daily
                     orchestration, micro-agents, knowledge -- backed by
                     the real AgentOrchestrator/weekly-operations
                     endpoints) already exists as a normal, ungated
                     HomePortal tab; both routes now open it directly,
                     the same way /knowledge, /community etc. do. */}
                 <Route path="/agents" element={<HomePortal activeTabOverride="agents" />} />
                 <Route path="/orchestrator" element={<HomePortal activeTabOverride="agents" />} />
                 <Route
                   path="/admin/agents"
                   element={
                     <BackendAccessGuard activeComponent="command-centre">
                       <CommandCentre />
                     </BackendAccessGuard>
                   }
                 />
                {/* Same CRMPage at the bare and /admin-prefixed path -- same
                    reasoning as the growth/ports/modules aliases above. */}
                <Route path="/crm" element={<CRMPage />} />
                <Route path="/admin/crm" element={<CRMPage />} />
                <Route path="/banking" element={<HomePortal activeTabOverride="banking" />} />
                <Route path="/banking/connect" element={<HomePortal activeTabOverride="banking/connect" />} />
                <Route path="/verification" element={<VerifyPage />} />
                <Route path="/legal/popia" element={<LegalHub activeTab="popia" />} />
                <Route path="/legal/privacy" element={<LegalHub activeTab="privacy" />} />
                <Route path="/legal/terms" element={<LegalHub activeTab="terms" />} />
                <Route path="/legal/refund" element={<LegalHub activeTab="refund" />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/docs" element={<DeveloperDocsPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/verify/:id" element={<VerifyPage />} />
                <Route path="/verify/certificate/:id" element={<VerifyCertificatePage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify/u/:uuid" element={<VerifyCertificatePage />} />
                <Route path="/business/:id" element={<PublicBusinessProfile />} />
                {/* Both routes used to be fully open -- anyone, signed in
                    or not, could load the funder/municipality pipelines.
                    Funder/municipal portal writes are admin-gated
                    server-side for now (see backend/routes/funders.js),
                    so this gate is deliberately a floor (must be signed
                    in, ideally as investor/municipal/admin), not a
                    guarantee every action here will succeed. */}
                <Route
                  path="/funder/*"
                  element={
                    <RequireSignedIn
                      allowedRoles={['investor']}
                      title="Funder Sign-In Required"
                      description="This funder portal requires a signed-in account. If you're a funding partner without an account yet, contact SMME411 support to get set up."
                    >
                      <FunderHub />
                    </RequireSignedIn>
                  }
                />
                <Route
                  path="/municipality/*"
                  element={
                    <RequireSignedIn
                      allowedRoles={['municipal']}
                      title="Municipal Sign-In Required"
                      description="This municipal dashboard requires a signed-in municipal account."
                    >
                      <MunicipalityOS />
                    </RequireSignedIn>
                  }
                />
                <Route
                  path="/agency"
                  element={
                    <RequireSignedIn
                      allowedRoles={['agency']}
                      title="Agency Sign-In Required"
                      description="This agency partner dashboard requires a signed-in agency account. Admins can also inspect any partner's dashboard via /agency/:agencyId."
                    >
                      <AgencyPortal />
                    </RequireSignedIn>
                  }
                />
                <Route
                  path="/agency/:agencyId"
                  element={
                    <RequireSignedIn
                      allowedRoles={['agency']}
                      title="Agency Sign-In Required"
                      description="This agency partner dashboard requires a signed-in agency or admin account."
                    >
                      <AgencyPortal />
                    </RequireSignedIn>
                  }
                />
                <Route
                  path="/agent/*"
                  element={
                    <FieldAgentAccessGuard>
                      {(session: FieldAgentSession, onLogout: () => void) => (
                        <FieldAgentApp agentName={session.fullName} agentEmail={session.email} onLogout={onLogout} />
                      )}
                    </FieldAgentAccessGuard>
                  }
                />
                <Route path="/whatsapp/*" element={<WhatsAppOS />} />
                <Route path="/whatchimp/*" element={<WhatChimpIntegrationDashboard />} />
                <Route
                  path="/automations"
                  element={
                    <BackendAccessGuard activeComponent="automation">
                      <AutomationDashboard />
                    </BackendAccessGuard>
                  }
                />
                <Route path="/onboarding" element={<HomePortal activeTabOverride="onboarding" />} />
                <Route
                  path="/gateway"
                  element={
                    <BackendAccessGuard activeComponent="gateway">
                      <CentralAPIGateway />
                    </BackendAccessGuard>
                  }
                />
                {/* Same ObsidianAdminHub at the bare and /admin-prefixed path.
                    Only /admin/obsidian is documented (docs/user_manual.md),
                    but /obsidian predates that doc and still has no other
                    purpose -- kept as an alias rather than removed. */}
                <Route
                  path="/obsidian"
                  element={
                    <BackendAccessGuard activeComponent="obsidian">
                      <ObsidianAdminHub />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/admin/obsidian"
                  element={
                    <BackendAccessGuard activeComponent="obsidian">
                      <ObsidianAdminHub />
                    </BackendAccessGuard>
                  }
                />
                <Route path="/commerce" element={<CoreCommerceDashboard />} />
                <Route path="/wallet" element={<WalletDashboard />} />
                <Route path="/benchmark" element={<BenchmarkRoute />} />
                {/* Same TrustGrowthD3Dashboard under both names -- both are
                    documented as valid URLs in docs/user_manual.md. */}
                <Route path="/trust-growth" element={<TrustGrowthD3Dashboard />} />
                <Route path="/trust-analytics" element={<TrustGrowthD3Dashboard />} />
                <Route path="/support" element={<BusinessSupportPage />} />
                <Route path="/directory/public" element={<BusinessDirectory />} />
                <Route
                  path="/admin/env"
                  element={
                    <BackendAccessGuard activeComponent="env">
                      <EnvironmentConfig />
                    </BackendAccessGuard>
                  }
                />
                {/* Same OwnerGovernanceHub under 4 names (bare + /admin-prefixed
                    x2) -- same "keep every alias, document instead of prune"
                    reasoning as above. */}
                <Route
                  path="/admin/governance"
                  element={
                    <BackendAccessGuard activeComponent="governance">
                      <OwnerGovernanceHub />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/admin/stakeholders"
                  element={
                    <BackendAccessGuard activeComponent="governance">
                      <OwnerGovernanceHub />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/governance"
                  element={
                    <BackendAccessGuard activeComponent="governance">
                      <OwnerGovernanceHub />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/stakeholders"
                  element={
                    <BackendAccessGuard activeComponent="governance">
                      <OwnerGovernanceHub />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/admin/ops-console"
                  element={
                    <BackendAccessGuard activeComponent="ops-console">
                      <OpsConsole />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <BackendAccessGuard activeComponent="command-centre">
                      <CommandCentre />
                    </BackendAccessGuard>
                  }
                />
                <Route
                  path="/admin/command-centre"
                  element={
                    <BackendAccessGuard activeComponent="command-centre">
                      <CommandCentre />
                    </BackendAccessGuard>
                  }
                />
                {/* A third alias of /admin, kept for anyone who bookmarked
                    this name (also asserted as a valid route by
                    tests/unit/footer-audit.test.ts). BackendAccessGuard has
                    no login-specific branch -- it shows a sign-in form or
                    CommandCentre based on auth state alone, same as the other
                    two /admin* paths, so this isn't a guaranteed login
                    screen despite the name: an already-authenticated admin
                    hitting /admin/login lands straight in CommandCentre. Not
                    a security issue (same Supabase session check everywhere),
                    just a URL that promises more than it does. */}
                <Route
                  path="/admin/login"
                  element={
                    <BackendAccessGuard activeComponent="command-centre">
                      <CommandCentre />
                    </BackendAccessGuard>
                  }
                />
                <Route path="*" element={<HomePortal />} />
              </Routes>
            </div>
            <Footer />
          </div>
          <SyncPendingToast />
          <OfflineStatusBanner />
          <GlobalToastContainer />
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
