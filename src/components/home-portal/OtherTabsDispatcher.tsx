// src/components/home-portal/OtherTabsDispatcher.tsx
//
// Extracted from HomePortal.tsx -- see HomeTab.tsx for context on this
// split. This is every non-'home' tab's dispatch block (~30 tabs, each
// rendering one already-lazy subcomponent), previously inlined into the
// parent's single return(). The parent still does the two gating checks
// that wrap a render of this component (the "not unlocked yet" message,
// and the <React.Suspense>+isFeatureVisible check) -- this component is
// only ever rendered once that gate has already passed, so it does not
// re-check isFeatureVisible itself; moving or duplicating that check was
// explicitly out of scope for this split.
import React, { useState } from 'react';
import { Award } from 'lucide-react';
import { useAuth } from '../../lib/AuthContext';
import { BusinessInfo, BookkeepingEntry, SaleItem, InventoryItem, SLAContract, Supplier, WholesaleItem } from '../../types';
import { Card } from '../ui/Card';
import { CertificatesWidget } from '../dashboard/widgets/CertificatesWidget';
import { DirectorySearch } from '../directory/DirectorySearch';
import { getMissionsForStage } from '../../lib/onboarding/OnboardingEngine';
import { getCurrentBusinessLevel } from '../../lib/journey/business-levels';
import { BusinessJourney } from '../journey/BusinessJourney';
import { BusinessJourneyProgress } from '../journey/BusinessJourneyProgress';
import { TrustTimeline } from '../trust/TrustTimeline';

const TierComparison = React.lazy(() => import('../tiers/TierComparison').then(m => ({ default: m.TierComparison })));
const SMMECommandNode = React.lazy(() => import('../dashboard/SMMECommandNode'));
const FranchiseePortal = React.lazy(() => import('../dashboard/FranchiseePortal'));
const AcademyDashboard = React.lazy(() => import('../academy/AcademyDashboard').then(m => ({ default: m.AcademyDashboard })));
const WhatsAppOS = React.lazy(() => import('../dashboard/WhatsAppOS'));
const WhatsAppFirstDashboard = React.lazy(() => import('../dashboard/WhatsAppFirstDashboard').then(m => ({ default: m.WhatsAppFirstDashboard })));
const InvestorPitchHub = React.lazy(() => import('../investor/InvestorPitchHub').then(m => ({ default: m.InvestorPitchHub })));
const InvestorHub = React.lazy(() => import('../investor/InvestorHub').then(m => ({ default: m.InvestorHub })));
const StakeholderOutreach = React.lazy(() => import('../dashboard/StakeholderOutreach'));
const FundingPipeline = React.lazy(() => import('../dashboard/FundingPipeline'));
const PartnerPortal = React.lazy(() => import('../partners/PartnerPortal').then(m => ({ default: m.PartnerPortal })));
const CommunityHub = React.lazy(() => import('../community/CommunityHub').then(m => ({ default: m.CommunityHub })));
const AboutPage = React.lazy(() => import('../about/AboutPage'));
const BusinessIntelligenceDashboard = React.lazy(() => import('../intelligence/BusinessIntelligenceDashboard').then(m => ({ default: m.BusinessIntelligenceDashboard })));
const NetworkInsights = React.lazy(() => import('../intelligence/NetworkInsights').then(m => ({ default: m.NetworkInsights })));
const AIAdvisorDashboard = React.lazy(() => import('../ai/AIAdvisorDashboard').then(m => ({ default: m.AIAdvisorDashboard })));
const AIBusinessManager = React.lazy(() => import('../ai/AIBusinessManager').then(m => ({ default: m.AIBusinessManager })));
const ExecutiveBusinessBriefing = React.lazy(() => import('../agents/ExecutiveBusinessBriefing').then(m => ({ default: m.ExecutiveBusinessBriefing })));
const KnowledgeHub = React.lazy(() => import('../knowledge/KnowledgeHub').then(m => ({ default: m.KnowledgeHub })));
const AgentOrchestratorPanel = React.lazy(() => import('../agents/AgentOrchestratorPanel').then(m => ({ default: m.AgentOrchestratorPanel })));
const GlobalAssistant = React.lazy(() => import('../GlobalAssistant'));
const OnboardingWizard = React.lazy(() => import('../onboarding/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const JourneyPipelineTester = React.lazy(() => import('../onboarding/JourneyPipelineTester').then(m => ({ default: m.JourneyPipelineTester })));
const PregeneratedContentHub = React.lazy(() => import('../ai/PregeneratedContentHub').then(m => ({ default: m.PregeneratedContentHub })));
const ObsidianAdminHub = React.lazy(() => import('../admin/ObsidianAdminHub').then(m => ({ default: m.ObsidianAdminHub })));
const OperationalGrowthJourney = React.lazy(() => import('../growth/OperationalGrowthJourney').then(m => ({ default: m.OperationalGrowthJourney })));
const EcosystemPortsHub = React.lazy(() => import('../ecosystem/EcosystemPortsHub').then(m => ({ default: m.EcosystemPortsHub })));
const PlatformModulesHub = React.lazy(() => import('../modules/PlatformModulesHub').then(m => ({ default: m.PlatformModulesHub })));
const CRMPage = React.lazy(() => import('../crm/CRMPage').then(m => ({ default: m.CRMPage })));
const FundingReadinessDashboard = React.lazy(() => import('../funding/FundingReadinessDashboard'));
const BusinessPassport = React.lazy(() => import('../passport/BusinessPassport'));
const BusinessInventory = React.lazy(() => import('../dashboard/BusinessInventory'));
const TrustCentre = React.lazy(() => import('../trust/TrustCentre').then(m => ({ default: m.TrustCentre })));
const SupplierNetwork = React.lazy(() => import('../dashboard/SupplierNetwork'));
const ComplianceTracker = React.lazy(() => import('../compliance/ComplianceTracker'));
const BusinessAppsStore = React.lazy(() => import('../marketplace/BusinessAppsStore').then(m => ({ default: m.BusinessAppsStore })));
const SpazaDashboard = React.lazy(() => import('../spaza/SpazaDashboard').then(m => ({ default: m.SpazaDashboard })));
const FreeBenefitsHub = React.lazy(() => import('../dashboard/FreeBenefitsHub').then(m => ({ default: m.FreeBenefitsHub })));
const SMMEWorkspaceConsole = React.lazy(() => import('../dashboard/SMMEWorkspaceConsole').then(m => ({ default: m.SMMEWorkspaceConsole })));
const EnhancedMunicipalityOS = React.lazy(() => import('../municipality/EnhancedMunicipalityOS').then(m => ({ default: m.EnhancedMunicipalityOS })));
const BankConnectWorkspace = React.lazy(() => import('../banking/BankConnectWorkspace').then(m => ({ default: m.BankConnectWorkspace })));
const OwnerGovernanceHub = React.lazy(() => import('../admin/OwnerGovernanceHub').then(m => ({ default: m.OwnerGovernanceHub })));
const BusinessHealthCheck = React.lazy(() => import('../onboarding/BusinessHealthCheck').then(m => ({ default: m.BusinessHealthCheck })));
const BusinessCoachPanel = React.lazy(() => import('../dashboard/BusinessCoachPanel').then(m => ({ default: m.BusinessCoachPanel })));
const EmailDashboard = React.lazy(() => import('../email/EmailDashboard').then(m => ({ default: m.EmailDashboard })));
const QuickOnboarding = React.lazy(() => import('../onboarding/QuickOnboarding').then(m => ({ default: m.QuickOnboarding })));

export interface OtherTabsDispatcherProps {
  localActiveTab: string;
  businessInfo: BusinessInfo;
  setBusinessInfo: React.Dispatch<React.SetStateAction<BusinessInfo>>;
  salesList: SaleItem[];
  setSalesList: React.Dispatch<React.SetStateAction<SaleItem[]>>;
  inventoryList: InventoryItem[];
  bookkeepingList: BookkeepingEntry[];
  contracts: SLAContract[];
  setContracts: React.Dispatch<React.SetStateAction<SLAContract[]>>;
  initialSuppliers: Supplier[];
  initialWholesalers: WholesaleItem[];
  businessPath: 'spaza' | 'small_business';
  businessTier: 'tier1' | 'tier2' | 'tier3';
  setBusinessTier: (tier: 'tier1' | 'tier2' | 'tier3') => void;
  setActiveTab: (tab: any) => void;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onLogSale: (item: string, qty: number, price: number, type: string) => Promise<void>;
  onDeleteSale: (id: string, item: string, qty: number) => Promise<void>;
  isOnboarded: boolean;
  setIsOnboardingOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function OtherTabsDispatcher({
  localActiveTab,
  businessInfo,
  setBusinessInfo,
  salesList,
  setSalesList,
  inventoryList,
  bookkeepingList,
  contracts,
  setContracts,
  initialSuppliers,
  initialWholesalers,
  businessPath,
  businessTier,
  setBusinessTier,
  setActiveTab,
  triggerNotification,
  onLogSale,
  onDeleteSale,
  isOnboarded,
  setIsOnboardingOpen
}: OtherTabsDispatcherProps) {
  const { user } = useAuth();
  // Two genuinely distinct WhatsApp-related features share this one
  // 'whatsapp' tab slot (labeled "WhatsApp Ledger Bot" in the nav): the
  // AI advisor chat (WhatsAppOS) and the ledger-command simulator +
  // broadcast/reporting tools (WhatsAppFirstDashboard). Default to the
  // AI advisor since that's what the tab already rendered before this
  // toggle was added.
  const [whatsappMode, setWhatsappMode] = useState<'advisor' | 'ledger_bot'>('advisor');
  // MasterDashboard is already loaded eagerly by HomePortal.tsx's own
  // lazy() declaration (shared across its 'home'/'ledger' usages too) --
  // reusing the same dynamic import key here still only fetches the chunk
  // once.
  const MasterDashboard = React.lazy(() => import('../dashboard/MasterDashboard'));

  return (
    <>
      {(localActiveTab === 'growth_journey' || localActiveTab === 'growth' || localActiveTab === 'transformation') && (
        <div className="animate-slide-up w-full">
          <OperationalGrowthJourney
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
            activeMissions={getMissionsForStage(businessInfo.stage, businessInfo, salesList, bookkeepingList)}
            onTriggerMissionAction={(missionId) => {
              const mission = getMissionsForStage(businessInfo.stage, businessInfo, salesList, bookkeepingList).find(m => m.id === missionId);
              setActiveTab(mission?.type === 'compliance' ? 'compliance' : 'ledger');
            }}
            onUpdateBusinessFields={(fields) => {
              setBusinessInfo(prev => ({ ...prev, ...fields }));
            }}
            onAdvanceStage={() => {
              triggerNotification("Stage Unlocked 🚀", "Advanced to next enterprise lifecycle stage!", "success");
            }}
            onNavigateToTab={setActiveTab}
          />
        </div>
      )}

      {(localActiveTab === 'ecosystem_ports' || localActiveTab === 'ports' || localActiveTab === 'ecosystem') && (
        <div className="animate-slide-up w-full">
          <EcosystemPortsHub
            businessInfo={businessInfo}
            onNavigateToTab={setActiveTab}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {(localActiveTab === 'platform_modules' || localActiveTab === 'modules' || localActiveTab === 'pos' || localActiveTab === 'tax_calculator' || localActiveTab === 'nfc_audit' || localActiveTab === 'funder') && (
        <div className="animate-slide-up w-full">
          <PlatformModulesHub
            initialModule={localActiveTab === 'platform_modules' || localActiveTab === 'modules' ? 'pos' : localActiveTab}
            businessInfo={businessInfo}
            salesList={salesList}
            inventoryList={inventoryList}
            triggerNotification={triggerNotification}
            onNavigateToTab={setActiveTab}
            setSalesList={setSalesList}
            setBusinessInfo={setBusinessInfo}
          />
        </div>
      )}

      {localActiveTab === 'about' && (
        <div className="animate-slide-up w-full">
          <AboutPage
            onNavigate={setActiveTab}
            triggerNotification={triggerNotification}
            showChrome={false}
          />
        </div>
      )}

      {localActiveTab === 'workflows' && (
        <div className="animate-slide-up w-full">
          <FranchiseePortal
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
            onNavigateToTab={setActiveTab}
          />
        </div>
      )}

      {localActiveTab === 'academy' && (
        <div className="animate-slide-up w-full">
          <AcademyDashboard
            businessType={businessPath === 'small_business' ? 'small_business' : 'spaza'}
            tier={businessTier === 'tier1' ? 'tier1' : businessTier === 'tier2' ? 'tier2' : 'tier3'}
            onUpgradePrompt={() => setActiveTab('tiers')}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {localActiveTab === 'whatsapp' && (
        <div className="animate-slide-up w-full">
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setWhatsappMode('advisor')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${whatsappMode === 'advisor' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
            >
              🤖 AI Business Coach
            </button>
            <button
              type="button"
              onClick={() => setWhatsappMode('ledger_bot')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${whatsappMode === 'ledger_bot' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
            >
              📒 Ledger Bot & Broadcast Tools
            </button>
          </div>
          {whatsappMode === 'advisor' ? (
            <WhatsAppOS
              businessInfo={businessInfo}
              onAddMessageAction={(msg) => triggerNotification("WhatsApp Message Received", msg, "success")}
            />
          ) : (
            <WhatsAppFirstDashboard
              businessInfo={businessInfo}
              triggerNotification={triggerNotification}
            />
          )}
        </div>
      )}

      {localActiveTab === 'investor_hub' && (
        <div className="animate-slide-up w-full">
          <InvestorHub
            onTriggerNotification={triggerNotification as any}
            onNavigateToTab={setActiveTab}
          />
        </div>
      )}

      {localActiveTab === 'investor' && (
        <div className="animate-slide-up w-full">
          <InvestorPitchHub
            onTriggerNotification={triggerNotification}
          />
        </div>
      )}

      {localActiveTab === 'comms' && (
        <div className="animate-slide-up w-full">
          <StakeholderOutreach
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {localActiveTab === 'crm' && (
        <div className="animate-slide-up w-full">
          <CRMPage
            onNavigateToTab={setActiveTab}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {localActiveTab === 'community' && (
        <div className="animate-slide-up w-full">
          <CommunityHub businessInfo={businessInfo} triggerNotification={triggerNotification} />
        </div>
      )}

      {localActiveTab === 'partners' && (
        <div className="animate-slide-up w-full">
          {user?.role === 'admin' ? (
            <PartnerPortal />
          ) : (
            <Card radius="2xl" className="text-center text-sm text-slate-400">
              Partner Network management is restricted to admin accounts.
            </Card>
          )}
        </div>
      )}

      {/* The "Funding" primary nav item (id: 'funding') used to mount
          FunderHub here -- the institutional-funder-side review/
          disbursement portal (application approval, subscription
          onboarding, "Seed Opportunities" demo button), not anything a
          trader should see. FunderHub already has its own real,
          auth-guarded route (/funder/*); traders get the real SMME-side
          funding tool here instead. */}
      {localActiveTab === 'funding' && (
        <div className="animate-slide-up w-full">
          <FundingPipeline />
        </div>
      )}

      {localActiveTab === 'directory_search' && (
        <div className="animate-slide-up w-full">
          <DirectorySearch />
        </div>
      )}

      {localActiveTab === 'funder_matches' && (
        <div className="animate-slide-up w-full">
          <FundingReadinessDashboard
            businessInfo={businessInfo}
            salesList={salesList}
          />
        </div>
      )}

      {localActiveTab === 'my_passport' && (
        <div className="animate-slide-up w-full text-white">
          <BusinessPassport
            businessInfo={{
              // The real business id -- this used to send cipcNumber (or
              // the literal string 'unregistered-smme' for every business
              // without one), which gets embedded directly into this
              // passport's QR code and WhatsApp/LinkedIn share links
              // (EnhancedBusinessPassport.tsx -> https://smme411.biz/passport/{id}).
              // Every unregistered business shared the exact same dead
              // link, and even a real CIPC number doesn't resolve to
              // anything -- the businesses table is keyed by id, not by
              // registration number.
              id: businessInfo.id || '',
              name: businessInfo.name,
              cipcNumber: businessInfo.cipcNumber,
              registered: businessInfo.registered,
              established: businessInfo.established,
              employees: businessInfo.employees,
              trustScore: businessInfo.trustScore,
              location: businessInfo.location,
              sars_active: businessInfo.sars_active,
              sarsStatus: businessInfo.sarsStatus
            }}
          />
        </div>
      )}

      {localActiveTab === 'kazang' && (
        <div className="animate-slide-up w-full text-white">
          <SpazaDashboard businessId={businessInfo.id || ''} />
        </div>
      )}

      {localActiveTab === 'ledger' && (
        <div className="animate-slide-up w-full">
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading business ledger...</div>}>
            <MasterDashboard
              mode="business"
              businessInfo={businessInfo}
              salesList={salesList}
              inventoryList={inventoryList}
              onLogSale={onLogSale}
              onDeleteSale={onDeleteSale}
            />
          </React.Suspense>
        </div>
      )}

      {localActiveTab === 'procure' && (
        <div className="animate-slide-up w-full">
          <SupplierNetwork
            suppliers={initialSuppliers}
            wholesalers={initialWholesalers}
            onAddToCart={(item) => {
              triggerNotification("Cooperative Pool Add ✓", `Added ${item.item} to your Gugulethu bulk cart`, "success");
            }}
            cartCount={3}
          />
        </div>
      )}

      {localActiveTab === 'compliance' && (
        <div className="animate-slide-up w-full">
          <ComplianceTracker
            businessInfo={businessInfo}
            contracts={contracts}
            businessTier={businessTier}
            onCIPCRegister={(cipcNumber, sars, uif, coida, newTrustScore, simulated) => {
              // Prefer the real post-verification score the backend
              // returned (ComplianceTracker's handleCIPCSubmit now makes a
              // real /verification/verify/manual call) over guessing a
              // flat +35 -- that guess used to be the only signal, back
              // when this callback fired from a fully client-side fake
              // registration with no backend call at all.
              setBusinessInfo(prev => ({
                ...prev,
                cipcNumber,
                registered: true,
                stage: 'registered',
                trustScore: typeof newTrustScore === 'number' ? newTrustScore : Math.min(990, prev.trustScore + 35)
              }));
              // The backend's own response tells us when no live CIPC/SARS
              // registry is connected on this deployment -- this toast used
              // to unconditionally say "Verified"/"active" even then,
              // overriding ComplianceTracker's own honest inline
              // "format only, not live registration status" message.
              if (simulated) {
                triggerNotification("CIPC Number Recorded", `CIPC Reg Pty ${cipcNumber} saved. No live CIPC/SARS registry is connected on this deployment -- this confirms format only, not real registration status.`, "info");
              } else {
                triggerNotification("CIPC Verified ✓", `CIPC Reg Pty ${cipcNumber} added. SARS tax record matching active.`, "success");
              }
            }}
            onBankAccountOpen={(bankName, accountNum, newTrustScore) => {
              setBusinessInfo(prev => ({
                ...prev,
                bankAccountOpened: true,
                stage: 'banked',
                trustScore: typeof newTrustScore === 'number' ? newTrustScore : Math.min(990, prev.trustScore + 50)
              }));
              triggerNotification("Bank Integration Active ✓", `No-fee business portal registered at ${bankName}`, "success");
            }}
            onApplyPermit={() => {
              // This checklist is entirely self-reported (GPS geotag +
              // self-marked inspection/fee steps) with no real municipal
              // backend integration anywhere in this codebase -- it used
              // to set permitStatus: 'approved' and silently bump the
              // trust score shown everywhere else in the app by +65 with
              // zero backend verification. permitStatus === 'approved' is
              // also read by CertificateEngine, ApplicationProcessor,
              // FundingPassport, TransformationDashboard, and
              // EffortlessCompliance as a real compliance signal, so this
              // single unverified client-side click used to unlock
              // certificate eligibility and funding-application scoring
              // too. 'pending' (self-reported, not yet verified) is
              // honest; the trust score is left untouched.
              setBusinessInfo(prev => ({
                ...prev,
                permitStatus: 'pending'
              }));
              triggerNotification("Checklist Complete", "Informal trading readiness checklist marked complete. This is a self-reported checklist, not an official municipal permit -- it does not affect your trust score.", "info");
            }}
            onSaveSLA={(newContract) => {
              const contract: SLAContract = {
                id: `c-${Date.now()}`,
                partnerName: newContract.supplierName || 'System Partner',
                type: 'Delivery',
                slaParameters: newContract.terms || 'Standard contract parameters',
                status: 'active',
                lastAuditTime: new Date().toISOString().split('T')[0]
              };
              setContracts(prev => [...prev, contract]);
              // hasSLA is read by getMissionsForStage's 'm-comp-2'/'m-employ-1'
              // missions as the real completion signal -- it used to never be
              // set true anywhere real (only in mock seed data), making both
              // missions structurally unreachable regardless of how many real
              // contracts a business saved here.
              setBusinessInfo(prev => ({ ...prev, hasSLA: true }));
              triggerNotification("SLA Executed ✓", `SLA with ${contract.partnerName} has been recorded.`, "success");
            }}
            onDeleteSLA={(id) => {
              setContracts(prev => prev.filter(x => x.id !== id));
              triggerNotification("SLA De-activated", "Standard contract agreement archived", "info");
            }}
          />
        </div>
      )}

      {localActiveTab === 'inventory' && (
        <div className="animate-slide-up w-full">
          <BusinessInventory inventoryList={inventoryList} />
        </div>
      )}

      {localActiveTab === 'workspace_console' && (
        <div className="animate-slide-up w-full">
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading workspace console...</div>}>
            <SMMEWorkspaceConsole
              businessInfo={businessInfo}
              bookkeepingList={bookkeepingList}
              onNavigateToTab={setActiveTab}
            />
          </React.Suspense>
        </div>
      )}

      {localActiveTab === 'certificates' && (
        <div className="animate-slide-up w-full space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Cryptographic Credentials</span>
              <h1 className="text-2xl font-black text-white mt-1">SMME Verified Certificates Locker</h1>
              <p className="text-xs text-slate-400 mt-1">Audited, timestamped & SARS/CIPC cryptographically verified business documents.</p>
            </div>
            <Award className="w-8 h-8 text-amber-400" />
          </div>
          <CertificatesWidget onAction={(act) => triggerNotification("Certificate Export", `Action: ${act} requested`, "info")} />
          <BusinessAppsStore
            onTriggerNotification={(title, msg, type) => {
              triggerNotification(title, msg, type === 'alert' ? 'alert' : type === 'info' ? 'info' : 'success');
            }}
          />
        </div>
      )}

      {localActiveTab === 'bizstore' && (
        <div className="animate-slide-up w-full">
          <BusinessAppsStore
            onTriggerNotification={(title, msg, type) => {
              triggerNotification(title, msg, type === 'alert' ? 'alert' : type === 'info' ? 'info' : 'success');
            }}
          />
        </div>
      )}

      {localActiveTab === 'trust_centre' && (
        <div className="animate-slide-up w-full">
          <TrustCentre businessId={businessInfo.id} />
        </div>
      )}

      {localActiveTab === 'municipality' && (
        <div className="animate-slide-up w-full">
          <EnhancedMunicipalityOS />
        </div>
      )}

      {localActiveTab === 'intelligence' && (
        <div className="animate-slide-up w-full">
          <BusinessIntelligenceDashboard />
        </div>
      )}

      {localActiveTab === 'network' && (
        <div className="animate-slide-up w-full">
          <NetworkInsights />
        </div>
      )}

      {localActiveTab === 'ai_advisor' && (
        <div className="animate-slide-up w-full space-y-8">
          <AIBusinessManager
            user={{
              name: businessInfo.owner.split(' ')[0] || 'Thokozani',
              businessName: businessInfo.name,
              sector: businessInfo.industry || businessInfo.businessType || 'FMCG Retail',
              location: businessInfo.location,
              yesterdayRevenue: 1450,
              trustScore: businessInfo.trustScore,
              trustScoreChange: 15,
              hasSARSVerified: businessInfo.registered,
              hasCIPCVerified: businessInfo.registered,
              hasBankSynced: businessInfo.bankAccountOpened,
              qualifiesForSupplier: 'SAPS Regional Uniform & Provisions Procurement'
            }}
            onPrepareFunding={() => setActiveTab('funding')}
            onNavigateToTab={setActiveTab}
            triggerNotification={(title, desc, type) => triggerNotification(title, desc || '', type || 'info')}
          />
          <AIAdvisorDashboard
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
            onNavigateToTab={setActiveTab}
          />
          <PregeneratedContentHub triggerNotification={triggerNotification} />
          <div className="border-t border-slate-800 pt-6">
            <GlobalAssistant
              score={businessInfo.trustScore}
              businessName={businessInfo.name}
              onAdvanceTrustScore={(inc) => {
                setBusinessInfo(prev => ({ ...prev, trustScore: prev.trustScore + inc }));
              }}
              triggerNotification={(title, desc, type) => triggerNotification(title, desc, type === 'alert' ? 'alert' : type)}
            />
          </div>
        </div>
      )}

      {(localActiveTab === 'executive_briefing' || localActiveTab === 'briefing') && (
        <div className="animate-slide-up w-full space-y-6">
          <ExecutiveBusinessBriefing
            businessId={businessInfo.id || 'biz-soweto-001'}
            onActionClick={(task) => triggerNotification && triggerNotification("Task Actioned", task, "success")}
          />
        </div>
      )}

      {(localActiveTab === 'knowledge_hub' || localActiveTab === 'knowledge') && (
        <div className="animate-slide-up w-full bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <KnowledgeHub businessId={businessInfo.id || 'biz-soweto-001'} />
        </div>
      )}

      {(localActiveTab === 'agent_orchestrator' || localActiveTab === 'agents') && (
        <div className="animate-slide-up w-full space-y-6">
          {businessInfo.id && user?.id ? (
            <AgentOrchestratorPanel
              businessId={businessInfo.id}
              userId={user.id}
              triggerNotification={triggerNotification}
            />
          ) : (
            // Used to fall back to the fixed demo ids 'biz-soweto-001'/
            // 'usr-soweto-001' here -- every real agent request those ids
            // produced would 403 against the backend's real ownership
            // check (assertOwnsBusiness), so the panel silently broke for
            // any user whose own business/user id hadn't loaded yet
            // instead of honestly saying so.
            <Card radius="3xl" padding="lg" className="text-xs text-slate-400 font-mono">
              Loading your business profile...
            </Card>
          )}
        </div>
      )}

      {localActiveTab === 'tiers' && (
        <div className="animate-slide-up w-full">
          <TierComparison
            currentTier={businessTier}
            onSelectTier={(selectedTier) => {
              setBusinessTier(selectedTier);
              triggerNotification(
                "Subscription Plan Updated",
                `Successfully switched to ${selectedTier === 'tier2' ? 'Growth Scale (Tier 2)' : selectedTier === 'tier3' ? 'SMME Enterprise (Tier 3)' : 'Hustler Shop (Tier 1)'}`,
                "success"
              );
            }}
          />
        </div>
      )}

      {localActiveTab === 'benefits' && (
        <div className="animate-slide-up w-full">
          <FreeBenefitsHub
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
            onNavigateToTab={setActiveTab}
            isOnboarded={isOnboarded}
            onStartOnboarding={() => setIsOnboardingOpen(true)}
          />
        </div>
      )}

      {localActiveTab === 'onboarding' && (
        <div className="animate-slide-up w-full space-y-8">
          {/* Dev/QA diagnostic tool (raw endpoint health checks, telemetry
              language) -- this used to render unconditionally above the
              real onboarding content, so every new trader who clicked
              "15-Min Onboarding Guide" saw a "System Pipelines & Journey
              Diagnostic Center" before ever reaching QuickOnboarding /
              OnboardingWizard below. Admin-only now, same gate already
              used for the Environment Keys Vault link elsewhere on this
              page. */}
          {user?.role === 'admin' && (
            <JourneyPipelineTester
              onStageChange={(stage) => {
                if (triggerNotification) {
                  triggerNotification('Stage Pipeline Shifted', `Switched active journey step to: ${stage}`, 'info');
                }
              }}
              triggerNotification={triggerNotification}
            />
          )}
          <QuickOnboarding
            onNavigateToTab={setActiveTab}
            triggerNotification={(title, msg, type) => {
              triggerNotification(title, msg, type === 'warning' ? 'alert' : type);
            }}
            businessInfo={businessInfo}
            whatsappPhone={user?.phone}
          />
          <PregeneratedContentHub triggerNotification={triggerNotification} />
          <div className="border-t border-slate-800 pt-6">
            <h3 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider mb-4">
              Comprehensive Onboarding Wizard & Document Portal
            </h3>
            <OnboardingWizard />
          </div>
        </div>
      )}

      {localActiveTab === 'obsidian' && (
        <div className="animate-slide-up w-full">
          <ObsidianAdminHub />
        </div>
      )}

      {(localActiveTab === 'governance' || localActiveTab === 'stakeholders') && (
        <div className="animate-slide-up w-full">
          <OwnerGovernanceHub
            onTriggerNotification={(title, desc, type) => triggerNotification(title, desc || '', type || 'info')}
            onNavigateTab={setActiveTab}
          />
        </div>
      )}

      {localActiveTab === 'levels' && (
        <div className="animate-slide-up w-full space-y-8">
          <BusinessJourney currentLevel={getCurrentBusinessLevel(businessInfo.trustScore)} currentTrustScore={businessInfo.trustScore} />
          <BusinessJourneyProgress currentLevel={getCurrentBusinessLevel(businessInfo.trustScore)} onNavigateToTab={setActiveTab} />
          <TrustTimeline />
        </div>
      )}

      {localActiveTab === 'health' && (
        <div className="animate-slide-up w-full space-y-6">
          <BusinessHealthCheck businessId={businessInfo.id} />
          <BusinessCoachPanel businessId={businessInfo.id} />
        </div>
      )}

      {localActiveTab === 'email' && (
        <div className="animate-slide-up w-full">
          <EmailDashboard />
        </div>
      )}

      {(localActiveTab === 'banking' || localActiveTab === 'banking/connect' || localActiveTab === 'bank_connect') && (
        <div className="animate-slide-up w-full">
          <BankConnectWorkspace
            businessId={businessInfo.id || 'b-gugulethu-trader'}
            businessName={businessInfo.name || 'My Business'}
            trustScore={businessInfo.trustScore ?? 0}
            onNavigateTab={setActiveTab}
            triggerNotification={triggerNotification}
          />
        </div>
      )}
    </>
  );
}
