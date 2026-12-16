import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  TrendingUp, 
  ShieldCheck, 
  ShoppingCart, 
  Sparkles, 
  ArrowUpRight, 
  Check, 
  Gift, 
  Smartphone, 
  Users, 
  Calculator, 
  DollarSign, 
  CheckCircle, 
  HelpCircle,
  Play,
  Package,
  Award,
  BookOpen,
  Settings,
  Save,
  Shield,
  Menu,
  X,
  ChevronDown,
  Workflow,
  MessageSquare,
  GraduationCap,
  Briefcase,
  Coins,
  Handshake
} from 'lucide-react';
import { BusinessInfo, BusinessStage, BookkeepingEntry } from '../types';
import { useAuth } from '../lib/AuthContext';
import { CelebrationEngine } from './ui/CelebrationEngine';
import { api } from '../lib/api/APIClient';

import { SEOHead } from './seo/SEOHead';
import { UpgradePrompt } from './tiers/UpgradePrompt';
// Lazy: only rendered for localActiveTab === 'tiers', already inside the
// existing <main> Suspense boundary below.
const TierComparison = React.lazy(() => import('./tiers/TierComparison').then(m => ({ default: m.TierComparison })));
// Lazy: 797 lines, only rendered when businessPath === 'small_business'
// (see its usage below) -- was still being eagerly parsed/executed on
// every "/" load regardless of that condition.
const SMMECommandNode = React.lazy(() => import('./dashboard/SMMECommandNode'));

// Subsystems to render (lazily loaded for optimized bundle splitting)
const FranchiseePortal = React.lazy(() => import('./dashboard/FranchiseePortal'));
const AcademyDashboard = React.lazy(() => import('./academy/AcademyDashboard').then(m => ({ default: m.AcademyDashboard })));
const WhatsAppOS = React.lazy(() => import('./dashboard/WhatsAppOS'));
const InvestorPitchHub = React.lazy(() => import('./investor/InvestorPitchHub').then(m => ({ default: m.InvestorPitchHub })));
const InvestorHub = React.lazy(() => import('./investor/InvestorHub').then(m => ({ default: m.InvestorHub })));
const StakeholderOutreach = React.lazy(() => import('./dashboard/StakeholderOutreach'));
const FundingPipeline = React.lazy(() => import('./dashboard/FundingPipeline'));
const PartnerPortal = React.lazy(() => import('./partners/PartnerPortal').then(m => ({ default: m.PartnerPortal })));
const CommunityHub = React.lazy(() => import('./community/CommunityHub').then(m => ({ default: m.CommunityHub })));
const AboutPage = React.lazy(() => import('./about/AboutPage'));
const BusinessIntelligenceDashboard = React.lazy(() => import('./intelligence/BusinessIntelligenceDashboard').then(m => ({ default: m.BusinessIntelligenceDashboard })));
const NetworkInsights = React.lazy(() => import('./intelligence/NetworkInsights').then(m => ({ default: m.NetworkInsights })));
const AIAdvisorDashboard = React.lazy(() => import('./ai/AIAdvisorDashboard').then(m => ({ default: m.AIAdvisorDashboard })));
const AIBusinessManager = React.lazy(() => import('./ai/AIBusinessManager').then(m => ({ default: m.AIBusinessManager })));
const ExecutiveBusinessBriefing = React.lazy(() => import('./agents/ExecutiveBusinessBriefing').then(m => ({ default: m.ExecutiveBusinessBriefing })));
const KnowledgeHub = React.lazy(() => import('./knowledge/KnowledgeHub').then(m => ({ default: m.KnowledgeHub })));
const AgentOrchestratorPanel = React.lazy(() => import('./agents/AgentOrchestratorPanel').then(m => ({ default: m.AgentOrchestratorPanel })));
const GlobalAssistant = React.lazy(() => import('./GlobalAssistant'));
const OnboardingWizard = React.lazy(() => import('./onboarding/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const JourneyPipelineTester = React.lazy(() => import('./onboarding/JourneyPipelineTester').then(m => ({ default: m.JourneyPipelineTester })));
const PregeneratedContentHub = React.lazy(() => import('./ai/PregeneratedContentHub').then(m => ({ default: m.PregeneratedContentHub })));
const ObsidianAdminHub = React.lazy(() => import('./admin/ObsidianAdminHub').then(m => ({ default: m.ObsidianAdminHub })));
const OperationalGrowthJourney = React.lazy(() => import('./growth/OperationalGrowthJourney').then(m => ({ default: m.OperationalGrowthJourney })));
const EcosystemPortsHub = React.lazy(() => import('./ecosystem/EcosystemPortsHub').then(m => ({ default: m.EcosystemPortsHub })));
const PlatformModulesHub = React.lazy(() => import('./modules/PlatformModulesHub').then(m => ({ default: m.PlatformModulesHub })));
const CRMPage = React.lazy(() => import('./crm/CRMPage').then(m => ({ default: m.CRMPage })));

// Lazy: recharts (vendor-charts, ~536KB) has no reason to sit on the root
// route's critical path -- this was the single biggest contributor to the
// Lighthouse performance floor failure (score 0.32 on /).
const GrowthMetrics = React.lazy(() => import('./dashboard/GrowthMetrics').then(m => ({ default: m.GrowthMetrics })));

// Revised Homepage Messaging components
import { HeroSection } from './home/HeroSection';
import { BusinessTypes } from './home/BusinessTypes';
import { RegionalCoverage } from './home/RegionalCoverage';
import { FAQSection } from './home/FAQSection';
// Lazy: 909 lines, rendered unconditionally but outside <main> after all
// tab content -- not part of the critical above-the-fold render path, so
// there's no reason for its code to block "/"'s initial JS parse. (Its
// only other importer, VerifyCertificatePage, is itself inside an
// already-lazy route chunk, so this doesn't hit the same
// INEFFECTIVE_DYNAMIC_IMPORT trap OwnerGovernanceHub did above.)
const SlidingSponsorStrip = React.lazy(() => import('./sponsors/SlidingSponsorStrip').then(m => ({ default: m.SlidingSponsorStrip })));
import { QuickActionGrid } from './home/QuickActionGrid';
// Lazy: this modal's own BusinessQRCardGenerator import pulls in jspdf
// (vendor-pdf, ~608KB) -- another large, rarely-needed-on-first-paint
// dependency that had no business being on the root route's critical path.
const BusinessQRCardModal = React.lazy(() => import('./public/BusinessQRCardModal').then(m => ({ default: m.BusinessQRCardModal })));

// Navigation additions
import { NAVIGATION, getVisibleFeatures } from './navigation/SimplifiedNavigation';
import { MobileNav } from './navigation/MobileNav';
import { Card } from './ui/Card';
import { StatusBadge } from './ui/StatusBadge';

// Layout, Onboarding, and Blog components
import { Header } from './layout/Header';
import { First15Minutes } from './onboarding/First15Minutes';
import { ContextualOnboarding } from './onboarding/ContextualOnboarding';
const MasterDashboard = React.lazy(() => import('./dashboard/MasterDashboard'));
// Lazy: only rendered for localActiveTab === 'onboarding', already inside
// the existing <main> Suspense boundary below.
const QuickOnboarding = React.lazy(() => import('./onboarding/QuickOnboarding').then(m => ({ default: m.QuickOnboarding })));
import { UI_LABELS } from '../lib/design-system/language';
import { ContextualMessage } from './ui/ContextualMessage';
import { Celebration } from './ui/Celebration';
import { BusinessLevelDisplay } from './levels/BusinessLevels';
// Lazy: only rendered for localActiveTab === 'health', already inside the
// existing <main> Suspense boundary below.
const BusinessHealthCheck = React.lazy(() => import('./onboarding/BusinessHealthCheck').then(m => ({ default: m.BusinessHealthCheck })));
const BusinessCoachPanel = React.lazy(() => import('./dashboard/BusinessCoachPanel').then(m => ({ default: m.BusinessCoachPanel })));
const EmailDashboard = React.lazy(() => import('./email/EmailDashboard').then(m => ({ default: m.EmailDashboard })));
import BlogModal from './BlogModal';

// Guided Operating System imports
import { WelcomeMoment } from './onboarding/WelcomeMoment';
import { BusinessJourney } from './journey/BusinessJourney';
import { BusinessJourneyProgress } from './journey/BusinessJourneyProgress';
import { TrustTimeline } from './trust/TrustTimeline';
import { useHapticFeedback } from './ui/DelightfulAnimations';

// Interactive Central Command Sub-Tabs (Lazily loaded for performance)
const DirectorySearch = React.lazy(() => import('./directory/DirectorySearch').then(m => ({ default: m.DirectorySearch })));
const FundingReadinessDashboard = React.lazy(() => import('./funding/FundingReadinessDashboard'));
const BusinessPassport = React.lazy(() => import('./passport/BusinessPassport'));
const BusinessInventory = React.lazy(() => import('./dashboard/BusinessInventory'));
import { CertificatesWidget } from './dashboard/widgets/CertificatesWidget';
const TrustCentre = React.lazy(() => import('./trust/TrustCentre').then(m => ({ default: m.TrustCentre })));
const SupplierNetwork = React.lazy(() => import('./dashboard/SupplierNetwork'));
const ComplianceTracker = React.lazy(() => import('./compliance/ComplianceTracker'));
const BusinessAppsStore = React.lazy(() => import('./marketplace/BusinessAppsStore').then(m => ({ default: m.BusinessAppsStore })));
const SpazaDashboard = React.lazy(() => import('./spaza/SpazaDashboard').then(m => ({ default: m.SpazaDashboard })));
const FreeBenefitsHub = React.lazy(() => import('./dashboard/FreeBenefitsHub').then(m => ({ default: m.FreeBenefitsHub })));
const SMMEWorkspaceConsole = React.lazy(() => import('./dashboard/SMMEWorkspaceConsole').then(m => ({ default: m.SMMEWorkspaceConsole })));
import { JourneyNavigation } from './navigation/JourneyNavigation';
const EnhancedMunicipalityOS = React.lazy(() => import('./municipality/EnhancedMunicipalityOS').then(m => ({ default: m.EnhancedMunicipalityOS })));
const BankConnectWorkspace = React.lazy(() => import('./banking/BankConnectWorkspace').then(m => ({ default: m.BankConnectWorkspace })));
// Lazy: 1710 lines, only rendered for the 'governance'/'stakeholders' tabs
// (see its usage below, already inside an existing Suspense boundary) --
// was still being eagerly parsed/executed on every "/" load regardless.
const OwnerGovernanceHub = React.lazy(() => import('./admin/OwnerGovernanceHub').then(m => ({ default: m.OwnerGovernanceHub })));
import { SaleItem, InventoryItem, SLAContract, Supplier, WholesaleItem } from '../types';
import { getMissionsForStage, STAGES } from '../lib/onboarding/OnboardingEngine';
import { getCurrentBusinessLevel } from '../lib/journey/business-levels';
import { TRUST_SCORE_BASELINE, isFundingReady } from '../lib/score/trustScale';
import { referralNetwork } from '../lib/network/referrals';
import { getZoneCaptainApplication, submitZoneCaptainApplication } from '../lib/network/zoneCaptains';
import { Breadcrumbs } from './navigation/Breadcrumbs';

interface HomePortalProps {
  businessInfo: BusinessInfo;
  setBusinessInfo: React.Dispatch<React.SetStateAction<BusinessInfo>>;
  setActiveTab: (tab: any) => void;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  
  // Growth Tiers Refinement props
  businessTier: 'tier1' | 'tier2' | 'tier3';
  setBusinessTier: (tier: 'tier1' | 'tier2' | 'tier3') => void;
  businessPath: 'spaza' | 'small_business';
  setBusinessPath: (path: 'spaza' | 'small_business') => void;
  
  // Highlighted CTAs active states
  installedApps: string[];
  setInstalledApps: React.Dispatch<React.SetStateAction<string[]>>;
  referralsSentCount: number;
  setReferralsSentCount: React.Dispatch<React.SetStateAction<number>>;
  referralFriendName: string;
  setReferralFriendName: React.Dispatch<React.SetStateAction<string>>;
  referralFriendPhone: string;
  setReferralFriendPhone: React.Dispatch<React.SetStateAction<string>>;
  zoneCaptainStatus: 'none' | 'applied' | 'approved';
  setZoneCaptainStatus: React.Dispatch<React.SetStateAction<'none' | 'applied' | 'approved'>>;
  zoneCaptainWard: string;
  setZoneCaptainWard: React.Dispatch<React.SetStateAction<string>>;
  zoneCaptainSpace: string;
  setZoneCaptainSpace: React.Dispatch<React.SetStateAction<string>>;

  // Pricing calculator values
  calcLoaves: number;
  setCalcLoaves: (val: number) => void;
  calcMaize: number;
  setCalcMaize: (val: number) => void;
  calcOil: number;
  setCalcOil: (val: number) => void;
  activeTabOverride?: string;
}

// Derived from OnboardingEngine.ts's STAGES (the same source TransformationDashboard
// renders) instead of a separate hardcoded copy -- this used to have its own
// labels/descriptions/invented "pointBoost" flavor text ("+10 Trust", "+20
// Trust"...) that didn't match STAGES' real labels or thresholds, so the
// same business.stage value showed different wording depending on which
// screen a user was looking at.
const EVOLUTION_STAGES: { stage: BusinessStage; label: string; desc: string; pointBoost: string }[] =
  STAGES.map((s) => ({
    stage: s.id,
    label: s.label,
    desc: s.subLabel,
    pointBoost: `Unlocks at ${s.unlockedAtTrustScore} pts`
  }));

export default function HomePortal({
  businessInfo: propBusinessInfo,
  setBusinessInfo: propSetBusinessInfo,
  setActiveTab: propSetActiveTab,
  triggerNotification: propTriggerNotification,
  businessTier: propBusinessTier,
  setBusinessTier: propSetBusinessTier,
  businessPath: propBusinessPath,
  setBusinessPath: propSetBusinessPath,
  installedApps: propInstalledApps,
  setInstalledApps: propSetInstalledApps,
  referralsSentCount: propReferralsSentCount,
  setReferralsSentCount: propSetReferralsSentCount,
  referralFriendName: propReferralFriendName,
  setReferralFriendName: propSetReferralFriendName,
  referralFriendPhone: propReferralFriendPhone,
  setReferralFriendPhone: propSetReferralFriendPhone,
  zoneCaptainStatus: propZoneCaptainStatus,
  setZoneCaptainStatus: propSetZoneCaptainStatus,
  zoneCaptainWard: propZoneCaptainWard,
  setZoneCaptainWard: propSetZoneCaptainWard,
  zoneCaptainSpace: propZoneCaptainSpace,
  setZoneCaptainSpace: propSetZoneCaptainSpace,
  calcLoaves: propCalcLoaves,
  setCalcLoaves: propSetCalcLoaves,
  calcMaize: propCalcMaize,
  setCalcMaize: propSetCalcMaize,
  calcOil: propCalcOil,
  setCalcOil: propSetCalcOil,
  activeTabOverride
}: Partial<HomePortalProps> = {}) {

  const { user } = useAuth();
  const navigate = useNavigate();

  // Role-specific home: investor/municipal/agency accounts already have a
  // real, dedicated portal (/funder, /municipality, /agency) -- but landing
  // on '/' always showed them this same ~25-tab entrepreneur dashboard
  // first, none of which is relevant to their role, with no redirect
  // anywhere sending them to the portal that actually is. Scoped to the
  // bare landing route only (activeTabOverride unset) so an explicit deep
  // link like /onboarding is never hijacked by this redirect.
  useEffect(() => {
    if (activeTabOverride || !user?.role) return;
    const ROLE_HOME: Partial<Record<typeof user.role, string>> = {
      investor: '/funder',
      municipal: '/municipality',
      agency: '/agency',
      agent: '/agent',
    };
    const home = ROLE_HOME[user.role];
    if (home) navigate(home, { replace: true });
  }, [user?.role, activeTabOverride, navigate]);

  // Local state fallbacks
  const [localBusinessInfo, setLocalBusinessInfo] = useState<BusinessInfo>({
    owner: 'Sipho Zulu',
    name: 'Zulu Kasi Spaza',
    employees: 2,
    cipcNumber: 'K2023912831',
    industry: 'Retail & FMCG',
    businessType: 'Spaza Shop',
    location: 'Soweto, Johannesburg',
    registered: false,
    beeLevel: 'Level 1 B-BBEE',
    vatRegistered: false,
    established: '2022-04-15',
    trustScore: 750,
    stage: 'informal',
    bankAccountOpened: false,
    monthlyRevenue: 15000,
    hasSLA: false,
    permitStatus: 'none',
    coursesFinished: 0
  });
  // Persisted to localStorage, not just in-memory state -- these are
  // this-device printer/QR layout preferences (no real backend hardware
  // integration exists for either), but used to reset to the single
  // hardcoded default on every reload despite the success toast claiming
  // the app was "integrated seamlessly" (a real, lasting connection).
  const [localInstalledApps, setLocalInstalledApps] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('installed_pos_apps');
      return stored ? JSON.parse(stored) : ['Thermal Receipt Printer'];
    } catch {
      return ['Thermal Receipt Printer'];
    }
  });
  const [localBusinessTier, setLocalBusinessTier] = useState<'tier1' | 'tier2' | 'tier3'>('tier1');
  const [localBusinessPath, setLocalBusinessPath] = useState<'spaza' | 'small_business'>('spaza');
  const [localReferralsSentCount, setLocalReferralsSentCount] = useState(0);
  const [localReferralFriendName, setLocalReferralFriendName] = useState('');
  const [localReferralFriendPhone, setLocalReferralFriendPhone] = useState('');
  const [localZoneCaptainStatus, setLocalZoneCaptainStatus] = useState<'none' | 'applied' | 'approved'>('none');
  const [localZoneCaptainWard, setLocalZoneCaptainWard] = useState('Ward 44, Gugulethu');
  const [localZoneCaptainSpace, setLocalZoneCaptainSpace] = useState('Siyakhula Hall Complex');
  const [localCalcLoaves, setLocalCalcLoaves] = useState(20);
  const [localCalcMaize, setLocalCalcMaize] = useState(5);
  const [localCalcOil, setLocalCalcOil] = useState(10);
  const [showHomeQRCardModal, setShowHomeQRCardModal] = useState(false);

  // Local list states for sub-dashboards
  const [salesList, setSalesList] = useState<SaleItem[]>([
    { id: 's-1', item: 'White Bread', quantity: 4, price: 15, cost: 13.5, time: 'Just now', type: 'Cash', date: '2026-06-26' },
    { id: 's-2', item: 'Maize Meal 10kg', quantity: 1, price: 160, cost: 142, time: '1 hour ago', type: 'Card', date: '2026-06-26' },
    { id: 's-3', item: 'Cooking Oil 2L', quantity: 2, price: 65, cost: 58, time: '2 hours ago', type: 'WhatsApp Pay', date: '2026-06-26' }
  ]);

  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([
    { id: 'i-1', item: 'White Bread', stock: 12, minStock: 5, unit: 'Crates', cost: 13.5, price: 15, category: 'Bakery' },
    { id: 'i-2', item: 'Maize Meal 10kg', stock: 8, minStock: 3, unit: 'Pallets', cost: 142, price: 160, category: 'Dry Goods' },
    { id: 'i-3', item: 'Cooking Oil 2L', stock: 15, minStock: 4, unit: 'Boxes', cost: 58, price: 65, category: 'Groceries' },
    { id: 'i-4', item: 'Paraffin 1L', stock: 4, minStock: 5, unit: 'Liters', cost: 18, price: 25, category: 'Fuel' }
  ]);

  const [contracts, setContracts] = useState<SLAContract[]>([
    { id: 'c-1', partnerName: 'Kasi Bulk Traders', type: 'Delivery', slaParameters: 'Delivery within 24 hours of payment. Penalty of 5% per hour delay.', status: 'active', lastAuditTime: '2026-06-25' },
    { id: 'c-2', partnerName: 'Township Wholesale Ltd', type: 'Bulk Supply', slaParameters: 'Pallet pricing locked for 6 months. Minimum 98% fulfillment rate.', status: 'active', lastAuditTime: '2026-06-26' }
  ]);

  // Real bookkeeping entries (GET /business/ledger, the same endpoint
  // BookkeepingModule.tsx itself reads/writes) so getMissionsForStage's
  // 'm-fund-1' ("Create Pitch Dataroom") can actually complete -- this used
  // to always pass [] here regardless of real ledger data, making that
  // mission structurally unreachable no matter how much real bookkeeping a
  // business logged. Not imported from BookkeepingModule.tsx directly: that
  // module is only ever reached via MasterDashboard's React.lazy() chunk,
  // and a static import here would drag its whole component code (and
  // MasterDashboard's bundle) onto this root route's eager critical path --
  // the same INEFFECTIVE_DYNAMIC_IMPORT class of bug fixed elsewhere this
  // session -- so the tiny response-shape mapping is duplicated locally
  // instead.
  const [bookkeepingList, setBookkeepingList] = useState<BookkeepingEntry[]>([]);

  const initialSuppliers: Supplier[] = [
    { id: 'su-1', name: 'Kasi Bulk Traders', distance: '1.5km', minOrder: 500, deliveryTime: 'Same Day', rating: 4.8 },
    { id: 'su-2', name: 'Township Wholesale Ltd', distance: '2.8km', minOrder: 1000, deliveryTime: '1-2 Days', rating: 4.6 },
    { id: 'su-3', name: 'Solly\'s Hardware Wholesalers', distance: '4.2km', minOrder: 1500, deliveryTime: '2 Days', rating: 4.5 }
  ];

  const initialWholesalers: WholesaleItem[] = [
    { id: 'w-1', item: 'White Bread (Crate of 10)', supplier: 'Township Wholesale Ltd', price: 135, costPerUnit: 13.5, category: 'Bakery', packSize: '10 units' },
    { id: 'w-2', item: 'Maize Meal 10kg', supplier: 'Kasi Bulk Traders', price: 142, costPerUnit: 142, category: 'Dry Goods', packSize: '1 unit' },
    { id: 'w-3', item: 'Cooking Oil 2L (Box of 6)', supplier: 'Kasi Bulk Traders', price: 348, costPerUnit: 58, category: 'Groceries', packSize: '6 units' }
  ];

  // Resolved values (prop or local fallback)
  const businessInfo = propBusinessInfo || localBusinessInfo;
  const setBusinessInfo = propSetBusinessInfo || setLocalBusinessInfo;

  // Real milestones this specific business has actually reached, derived
  // from its real data -- CelebrationEngine never invents which ones are
  // done, and this list only applies to a real signed-in user's business.
  // CELEBRATIONS.milestones (src/lib/ux/celebration-engine.ts) defines 9
  // real celebrations; all 9 are now checked, including 'certificate_earned'
  // via businessInfo.hasActiveCertificate, a real certificates-table read
  // added to GET /api/onboarding/business for exactly this purpose.
  const completedMilestoneIds: string[] = [];
  if (businessInfo.id) {
    if (businessInfo.stage !== 'idea') completedMilestoneIds.push('onboarding_complete');
    if (businessInfo.trustScore >= 500) completedMilestoneIds.push('trust_500');
    if (businessInfo.trustScore >= 700) completedMilestoneIds.push('trust_700');
    if (businessInfo.cipc_verified && businessInfo.sars_active) completedMilestoneIds.push('verified');
    if (isFundingReady(businessInfo.trustScore)) completedMilestoneIds.push('funding_ready');
    if (businessInfo.hasActiveCertificate) completedMilestoneIds.push('certificate_earned');
    if (contracts.length > 0) completedMilestoneIds.push('first_supplier');
    if (businessInfo.employees >= 2) completedMilestoneIds.push('first_employee');
    if (businessInfo.established) {
      const establishedMs = new Date(businessInfo.established).getTime();
      if (!Number.isNaN(establishedMs) && (Date.now() - establishedMs) >= 100 * 24 * 60 * 60 * 1000) {
        completedMilestoneIds.push('100_days');
      }
    }
  }

  // localBusinessInfo/salesList/inventoryList/contracts above are demo
  // content for an anonymous marketing visitor -- HomePortal is rendered
  // with no props at every real route (see src/App.tsx, e.g. `<Route
  // path="/" element={<HomePortal />} />`), so without this effect every
  // signed-in real user, after a real signup and a real onboarding that
  // actually persisted their business, landed on this exact same fake
  // "Sipho Zulu / Zulu Kasi Spaza" demo business with fake sales/inventory/
  // SLA contracts and a hardcoded trust score of 750, regardless of their
  // own real (near-empty) business record. Loads the real signed-in user's
  // business (GET /onboarding/business, the same real getOrCreateOwnBusiness
  // every other real route uses) and replaces the demo state with it.
  useEffect(() => {
    if (!user) {
      // Logging out only ever called supabase.auth.signOut() -- it never
      // reset the real data this same effect loaded in on sign-in, so on a
      // shared/kiosk device the previous user's real name, CIPC number,
      // trust score, sales and ledger entries stayed fully rendered on
      // screen after "Log Out" until a hard refresh. Resets back to the
      // same anonymous-visitor demo state this component mounts with.
      setLocalBusinessInfo({
        owner: 'Sipho Zulu',
        name: 'Zulu Kasi Spaza',
        employees: 2,
        cipcNumber: 'K2023912831',
        industry: 'Retail & FMCG',
        businessType: 'Spaza Shop',
        location: 'Soweto, Johannesburg',
        registered: false,
        beeLevel: 'Level 1 B-BBEE',
        vatRegistered: false,
        established: '2022-04-15',
        trustScore: 750,
        stage: 'informal',
        bankAccountOpened: false,
        monthlyRevenue: 15000,
        hasSLA: false,
        permitStatus: 'none',
        coursesFinished: 0
      });
      setSalesList([
        { id: 's-1', item: 'White Bread', quantity: 4, price: 15, cost: 13.5, time: 'Just now', type: 'Cash', date: '2026-06-26' },
        { id: 's-2', item: 'Maize Meal 10kg', quantity: 1, price: 160, cost: 142, time: '1 hour ago', type: 'Card', date: '2026-06-26' },
        { id: 's-3', item: 'Cooking Oil 2L', quantity: 2, price: 65, cost: 58, time: '2 hours ago', type: 'WhatsApp Pay', date: '2026-06-26' }
      ]);
      setInventoryList([
        { id: 'i-1', item: 'White Bread', stock: 12, minStock: 5, unit: 'Crates', cost: 13.5, price: 15, category: 'Bakery' },
        { id: 'i-2', item: 'Maize Meal 10kg', stock: 8, minStock: 3, unit: 'Pallets', cost: 142, price: 160, category: 'Dry Goods' },
        { id: 'i-3', item: 'Cooking Oil 2L', stock: 15, minStock: 4, unit: 'Boxes', cost: 58, price: 65, category: 'Groceries' },
        { id: 'i-4', item: 'Paraffin 1L', stock: 4, minStock: 5, unit: 'Liters', cost: 18, price: 25, category: 'Fuel' }
      ]);
      setContracts([
        { id: 'c-1', partnerName: 'Kasi Bulk Traders', type: 'Delivery', slaParameters: 'Delivery within 24 hours of payment. Penalty of 5% per hour delay.', status: 'active', lastAuditTime: '2026-06-25' },
        { id: 'c-2', partnerName: 'Township Wholesale Ltd', type: 'Bulk Supply', slaParameters: 'Pallet pricing locked for 6 months. Minimum 98% fulfillment rate.', status: 'active', lastAuditTime: '2026-06-26' }
      ]);
      setBookkeepingList([]);
      return;
    }
    let cancelled = false;
    api.get<{ success: boolean; business: any }>('/onboarding/business')
      .then((res) => {
        if (cancelled || !res?.business) return;
        const b = res.business;
        setLocalBusinessInfo({
          id: b.id,
          owner: user.name || user.email || '',
          name: b.business_name || 'My Business',
          employees: Number(b.employee_count) || 1,
          cipcNumber: b.registration_number || '',
          industry: b.industry || 'Retail & FMCG',
          businessType: b.business_type || 'Spaza Shop',
          location: b.location || '',
          registered: !!b.cipc_active,
          beeLevel: b.bbbee_level ? `Level ${b.bbbee_level} B-BBEE` : 'Not yet registered',
          vatRegistered: !!b.vat_number,
          established: b.created_at || '',
          trustScore: Number(b.trust_score) || 0,
          stage: (b.cipc_active ? 'registered' : 'informal') as BusinessStage,
          bankAccountOpened: false,
          monthlyRevenue: Number(b.monthly_turnover) || 0,
          hasSLA: false,
          permitStatus: 'none',
          coursesFinished: 0,
          hasActiveCertificate: !!b.has_active_certificate,
        });
        // A real, freshly-onboarded business has no real sales/inventory/
        // SLA history yet -- honestly empty rather than the demo seed data.
        setSalesList([]);
        setInventoryList([]);
        setContracts([]);
      })
      .catch(() => {
        // No real business yet (still mid-onboarding) or the request
        // failed -- leave the demo fallback in place rather than crash.
      });
    api.get<{ success: boolean; ledger: Array<{ id: string; amount: number; type: string; description: string; category: string; date: string }> }>('/business/ledger')
      .then((res) => {
        if (cancelled) return;
        setBookkeepingList((res?.ledger || []).map((e) => ({
          id: e.id,
          date: new Date(e.date).toLocaleDateString(),
          type: e.type === 'EXPENSE' ? 'expense' : 'income',
          category: e.category,
          amount: Math.abs(e.amount),
          description: e.description
        })));
      })
      .catch(() => {
        // No real ledger yet or the request failed -- stays honestly empty.
      });
    return () => { cancelled = true; };
  }, [user]);

  const [localActiveTab, setLocalActiveTab] = useState<string>((activeTabOverride as any) || 'home');
  const [celebration, setCelebration] = useState<{ type: string; title: string; description: string } | null>(null);

  const normalizeTabName = (rawTab: string): string => {
    const tabStr = rawTab.trim();
    if (tabStr === 'marketplace') return 'bizstore';
    if (tabStr === 'passport') return 'my_passport';
    if (tabStr === 'trust') return 'trust_centre';
    if (tabStr === 'whatsapp_os') return 'whatsapp';
    if (tabStr === 'suppliers') return 'procure';
    if (tabStr === 'analytics') return 'intelligence';
    if (tabStr === 'roadmap' || tabStr === 'transformation' || tabStr === 'growth') return 'growth_journey';
    if (tabStr === 'ports' || tabStr === 'ecosystem') return 'ecosystem_ports';
    if (tabStr === 'modules') return 'platform_modules';
    if (tabStr === 'captain') return 'partners';
    if (tabStr === 'revenue') return 'pos';
    if (tabStr === 'stakeholders') return 'governance';
    if (tabStr === 'profile') return 'onboarding';
    if (tabStr === 'bank_connect' || tabStr === 'banking/connect') return 'banking';
    if (tabStr === 'briefing') return 'executive_briefing';
    if (tabStr === 'knowledge') return 'knowledge_hub';
    if (tabStr === 'agents') return 'agent_orchestrator';
    return tabStr;
  };

  const defaultSetActiveTab = (rawTab: any) => {
    if (!rawTab) return;
    const tabStr = String(rawTab).trim();

    if (tabStr === 'qr_card') {
      setShowHomeQRCardModal(true);
      return;
    }

    const tab = normalizeTabName(tabStr);
    console.log("Setting active tab to:", tab);
    setLocalActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setActiveTab = propSetActiveTab ? (rawTab: any) => {
    if (String(rawTab).trim() === 'qr_card') {
      setShowHomeQRCardModal(true);
      return;
    }
    propSetActiveTab(normalizeTabName(String(rawTab).trim()));
  } : defaultSetActiveTab;

  useEffect(() => {
    if (activeTabOverride) {
      setLocalActiveTab(normalizeTabName(activeTabOverride));
      return;
    }
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const tab = searchParams.get('tab');
      if (tab) {
        if (tab.trim() === 'qr_card') {
          setShowHomeQRCardModal(true);
        } else {
          setLocalActiveTab(normalizeTabName(tab));
        }
      }
    }
  }, [activeTabOverride]);

  const triggerNotification = propTriggerNotification || ((title, desc, type) => {
    window.dispatchEvent(new CustomEvent('toast_notification', {
      detail: { title, desc, type: type || 'success' }
    }));
  });
  const businessTier = propBusinessTier || localBusinessTier;
  const setBusinessTier = propSetBusinessTier || setLocalBusinessTier;
  const businessPath = propBusinessPath || localBusinessPath;
  const setBusinessPath = propSetBusinessPath || setLocalBusinessPath;
  const installedApps = propInstalledApps || localInstalledApps;
  const setInstalledApps = propSetInstalledApps || setLocalInstalledApps;
  const referralsSentCount = propReferralsSentCount || localReferralsSentCount;
  const setReferralsSentCount = propSetReferralsSentCount || setLocalReferralsSentCount;
  const referralFriendName = propReferralFriendName || localReferralFriendName;
  const setReferralFriendName = propSetReferralFriendName || setLocalReferralFriendName;
  const referralFriendPhone = propReferralFriendPhone || localReferralFriendPhone;
  const setReferralFriendPhone = propSetReferralFriendPhone || setLocalReferralFriendPhone;
  const zoneCaptainStatus = propZoneCaptainStatus || localZoneCaptainStatus;
  const setZoneCaptainStatus = propSetZoneCaptainStatus || setLocalZoneCaptainStatus;
  const zoneCaptainWard = propZoneCaptainWard || localZoneCaptainWard;
  const setZoneCaptainWard = propSetZoneCaptainWard || setLocalZoneCaptainWard;
  const zoneCaptainSpace = propZoneCaptainSpace || localZoneCaptainSpace;
  const setZoneCaptainSpace = propSetZoneCaptainSpace || setLocalZoneCaptainSpace;

  // Real status from GET /api/whatsapp/whatchimp/status -- the "WhatsApp OS
  // Sync" badge below used to unconditionally claim "Active" regardless of
  // whether WHATCHIMP_API_KEY is actually configured on the server (same
  // fix already applied to WhatsAppOS.tsx's own badge).
  const [whatsappOsConfigured, setWhatsappOsConfigured] = useState(false);
  useEffect(() => {
    fetch('/api/whatsapp/whatchimp/status')
      .then(res => res.json())
      .then(data => setWhatsappOsConfigured(!!data.configured))
      .catch(() => setWhatsappOsConfigured(false));
  }, []);

  // zoneCaptainStatus used to be purely local state that reset to 'none' on
  // every reload, no matter how many times someone had actually submitted
  // the form -- this loads the real, persisted application status
  // (backend/routes/zone-captains.js) once a signed-in business exists.
  useEffect(() => {
    if (!businessInfo.id) return;
    let cancelled = false;
    getZoneCaptainApplication().then(({ status, ward }) => {
      if (cancelled) return;
      setZoneCaptainStatus(status);
      if (ward) setZoneCaptainWard(ward);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessInfo.id]);
  const calcLoaves = propCalcLoaves !== undefined ? propCalcLoaves : localCalcLoaves;
  const setCalcLoaves = propSetCalcLoaves || setLocalCalcLoaves;
  const calcMaize = propCalcMaize !== undefined ? propCalcMaize : localCalcMaize;
  const setCalcMaize = propSetCalcMaize || setLocalCalcMaize;
  const calcOil = propCalcOil !== undefined ? propCalcOil : localCalcOil;
  const setCalcOil = propSetCalcOil || setLocalCalcOil;

  // Local settings/profile state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isOnboarded, setIsOnboarded] = useState<boolean>(() => {
    return localStorage.getItem('smme411_onboarded') === 'true' || (businessInfo && businessInfo.stage !== 'idea');
  });
  const [activeBlogId, setActiveBlogId] = useState<string | null>(null);
  const [editedOwner, setEditedOwner] = useState(businessInfo.owner || '');
  const [editedBusinessName, setEditedBusinessName] = useState(businessInfo.name || '');
  const [editedEmployees, setEditedEmployees] = useState(businessInfo.employees || 1);
  const [editedCipc, setEditedCipc] = useState(businessInfo.cipcNumber || '');
  const [editedIndustry, setEditedIndustry] = useState(businessInfo.industry || 'Retail & FMCG');
  const [editedBusinessType, setEditedBusinessType] = useState(businessInfo.businessType || 'Spaza Shop');
  const [editedPhone, setEditedPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // profiles.phone had no writer anywhere in the app before this -- keep
  // the field in sync if the signed-in user changes or their stored phone
  // loads after this component has already mounted.
  useEffect(() => {
    setEditedPhone(user?.phone || '');
  }, [user?.phone]);
  // Was defaulted to true "for frictionless reviewer evaluation" -- that
  // meant every real user, not just reviewers, saw every nav tab unlocked
  // on day one regardless of trust score, bypassing the real progressive-
  // disclosure gating below entirely. Defaults to real Strict Mode now;
  // the "Unlock All (Evaluation)" button still lets anyone opt into the
  // unlocked view manually.
  const [forceUnlockAll, setForceUnlockAll] = useState(false);

  // Simplify navigation (pre-launch refinement): the full 7-category +
  // sub-tab navigation below stays fully reachable -- nothing is removed --
  // but on the home landing it's collapsed behind a "More sections" toggle
  // by default, with a small always-visible Quick Access row surfacing the
  // handful of destinations traders reach for every day instead. Once a
  // trader is inside any non-home section this expands automatically so
  // switching between its sub-tabs never requires re-discovering the toggle.
  const [showMoreNav, setShowMoreNav] = useState(false);

  const INDUSTRIES_LIST = [
    "Retail & FMCG",
    "Food & Hospitality",
    "Logistics & Delivery",
    "Agro-processing & Farming",
    "Manufacturing & Fashion",
    "Personal Care & Services",
    "Tech & Digital Hub",
    "Construction & Engineering",
    "Creative & Entertainment",
    "Education & Childcare",
    "Waste & Recycling Hub",
    "Professional Security & Cleaning"
  ];

  const BUSINESS_TYPES_MAP: Record<string, string[]> = {
    "Retail & FMCG": ["Spaza Shop", "General Dealer", "Street Food Vendor", "Wholesale Node", "Cold-Chain Supplier", "Cosmetics Stall", "Mbhaco & Traditional Wear Shop"],
    "Food & Hospitality": ["Local Tavern / Shebeen", "Fast Food/Shisanyama Eatery", "Catering Service", "Beverage Depot", "Bakery & Confectionery Node", "Chaf Pozi/Social Lounge"],
    "Logistics & Delivery": ["E-Hailing Taxi", "Local Delivery Rider", "Spaza Logistics Coordinator", "Township Freight & Courier", "Tuk-Tuk Shuttle Node", "Commuter Taxi Fleet"],
    "Agro-processing & Farming": ["Poultry Farm", "Vegetables & Greens Greenhouse", "Animal Feed Supplier", "Butchery Stall", "Community Hydroponic Farm", "Egg Distribution Depot"],
    "Manufacturing & Fashion": ["Tailoring & Sewing Dressmaker", "Brick & Block Yard", "Leather Craft & Shoe Design", "Woodworker & Carpenter", "Uniform Manufacturer", "Fencing & Gate Welder"],
    "Personal Care & Services": ["Hair Salon & Barber Shop", "Laundromat Service", "Daycare / Early Creche", "Eco Car Wash Station", "Nail & Beauty Studio", "Community Funeral Parlour"],
    "Tech & Digital Hub": ["Internet Cafe & Printing Point", "Computer Support Shop", "Mobile Money Agent", "Digital Content Studio", "Solar Battery Charging Point", "Wifi Mesh Hotspot Retailer"],
    "Construction & Engineering": ["Auto Mechanic Workshop", "Welding & Steel Fabrication", "Home Electrician / Solar Installer", "Plumbing & Appliance Repair", "Panel Beating & Spray Painting", "Glazing & Window Fitting"],
    "Creative & Entertainment": ["Shisanyama DJ / Sound Hire", "Gaming & Playstation Arcade", "Local Cinema Booth", "Photography Studio", "Handmade Curio Shop", "Performing Arts Center"],
    "Education & Childcare": ["Private Homework Club", "Community Creche", "Informal Coding Academy", "Adult Literacy Center", "Music & Dance School", "Sports coaching hub"],
    "Waste & Recycling Hub": ["Scrap Metal Buyback Depot", "Plastic Reclamation Point", "Cardboard Baler Node", "E-Waste Refurbisher", "Organic Composting Site", "Glass Collector Collective"],
    "Professional Security & Cleaning": ["Commercial Office Cleaners", "Neighbourhood Watch Patrol Group", "CCTV Installer Partner", "Key Cutting & Locksmith Shop", "Residential Deep Cleaners", "Community Security Stewards"]
  };

  // This used to only call setBusinessInfo (pure local React state) and
  // then claim "Saved... Fully integrated with compliance workflows" --
  // nothing was ever written to the database, so a page refresh silently
  // discarded every edit, and profiles.phone (a real, writable column with
  // no UI anywhere populating it) stayed empty forever, which meant the
  // WhatsApp business lookup (getBusinessByPhone in
  // src/lib/whatsapp/message-processor.ts) could never match a real user.
  // This now actually persists via PUT /api/onboarding/profile.
  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await api.put('/onboarding/profile', {
        fullName: editedOwner,
        businessName: editedBusinessName,
        employees: editedEmployees,
        cipcNumber: editedCipc,
        industry: editedIndustry,
        businessType: editedBusinessType,
        phone: editedPhone
      });
      setBusinessInfo(prev => ({
        ...prev,
        owner: editedOwner,
        name: editedBusinessName,
        employees: editedEmployees,
        cipcNumber: editedCipc,
        industry: editedIndustry,
        businessType: editedBusinessType
      }));
      setIsEditingProfile(false);
      triggerNotification(
        "Profile Saved",
        `Saved workspace characteristics for: ${editedBusinessName}.`,
        "success"
      );
    } catch (err) {
      triggerNotification(
        "Save Failed",
        "Could not save your profile. Please try again.",
        "alert"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // Shared sale ledger handlers so every MasterDashboard mount site (the
  // "value" console and the "ledger" tab both render it, and the mode
  // switcher inside MasterDashboard lets a user flip to the Sales &
  // Inventory view from either) hits the same real backend-backed logic
  // instead of one of them silently using a no-op default.
  const handleLogSale = async (item: string, qty: number, price: number, type: string) => {
    try {
      const res = await api.post<{ success: boolean; entry: any; trustScoreBonus: number; newTrustScore?: number }>('/business/ledger', {
        amount: price * qty,
        type: 'SALE',
        description: `${qty}x ${item}`,
        category: 'General',
        payment_method: type,
      });
      const newSale: SaleItem = {
        id: res.entry.id,
        item,
        quantity: qty,
        price,
        cost: Number((price * 0.85).toFixed(2)),
        time: 'Just now',
        type,
        date: new Date().toISOString().split('T')[0]
      };
      setSalesList(prev => [newSale, ...prev]);
      setBusinessInfo(prev => ({
        ...prev,
        trustScore: typeof res.newTrustScore === 'number' ? res.newTrustScore : Math.min(990, prev.trustScore + (res.trustScoreBonus || 0))
      }));
      triggerNotification("Sale Logged ✓", `Successfully logged sale of ${qty}x ${item} (R ${price * qty})`, "success");
    } catch (err: any) {
      triggerNotification("Could Not Log Sale", err?.message || 'Please try again.', "alert");
    }
  };

  const handleDeleteSale = async (id: string, item: string, qty: number) => {
    setSalesList(prev => prev.filter(x => x.id !== id));
    try {
      const res = await api.request<{ success: boolean; newTrustScore?: number }>(`/business/ledger/${id}`, { method: 'DELETE' });
      if (typeof res.newTrustScore === 'number') {
        setBusinessInfo(prev => ({ ...prev, trustScore: res.newTrustScore! }));
      }
      triggerNotification("Sale Cancelled", `Archived sale transaction for ${qty}x ${item}`, "info");
    } catch (err: any) {
      triggerNotification("Could Not Fully Cancel Sale", err?.message || 'The sale was removed from view, but the server record may not have updated.', "alert");
    }
  };

  // Calculator formulas
  // Retail purchasing is typically marked up or inflated compared to collective wholesale pooling
  const breadRetailPrice = 16.5; // Rand cost buying individually
  const breadWholesalePrice = 13.5; // Rand cost buying in collective wholesale pool
  
  const maizeRetailPrice = 165; 
  const maizeWholesalePrice = 142; 

  const oilRetailPrice = 69; 
  const oilWholesalePrice = 58; 

  // calcLoaves is a "per day" quantity (per its slider label) while
  // calcMaize and calcOil are "per week" quantities -- each used to be
  // treated as daily, summed into one daily cost, then multiplied by 7
  // for the weekly readout, which multiplied the already-weekly maize/oil
  // contribution by 7 again (~7x inflated). Each term is now converted to
  // a weekly cost on its own terms first.
  const weeklyRetailCost = (calcLoaves * breadRetailPrice * 7) + (calcMaize * maizeRetailPrice) + (calcOil * oilRetailPrice);
  const weeklyWholesaleCost = (calcLoaves * breadWholesalePrice * 7) + (calcMaize * maizeWholesalePrice) + (calcOil * oilWholesalePrice);
  const weeklySavings = Math.max(0, weeklyRetailCost - weeklyWholesaleCost);
  const dailySavings = weeklySavings / 7;
  const monthlySavings = weeklySavings * (30 / 7);

  const handleNextStageDryRun = () => {
    const currentIdx = EVOLUTION_STAGES.findIndex(item => item.stage === businessInfo.stage);
    if (currentIdx < EVOLUTION_STAGES.length - 1) {
      const nextStage = EVOLUTION_STAGES[currentIdx + 1].stage;
      setBusinessInfo(prev => ({
        ...prev,
        stage: nextStage
      }));
      setCelebration({
        type: 'milestone',
        title: 'Business Phase Advanced! 🏆',
        description: `Dry-run simulation promoted the spaza to ${EVOLUTION_STAGES[currentIdx + 1].label} status. New capabilities and partner network benefits are now unlocked!`
      });
    } else {
      setBusinessInfo(prev => ({
        ...prev,
        stage: 'idea'
      }));
      triggerNotification(
        "Simulation Reset", 
        "Cycled spaza stage back to initial Idea Validator sandbox.", 
        "info"
      );
    }
  };

  const handleInstallApp = (appName: string) => {
    if (installedApps.includes(appName)) {
      triggerNotification("Already Pre-configured", `${appName} utility helper is active.`, "info");
      return;
    }
    setInstalledApps(prev => {
      const next = [...prev, appName];
      try { localStorage.setItem('installed_pos_apps', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    // No real hardware/QR provider integration exists behind either option
    // -- this is a saved layout preference for this device, not a live
    // backend sync, so the copy no longer claims one.
    triggerNotification("Layout Saved ✓", `${appName} is now set up for this device.`, "success");
  };

  // This used to only update a local counter and show a canned success
  // toast ("Sent SMME411 download link & token... R500 airtime credit
  // pending") with no backend call of any kind -- nothing was ever
  // persisted or dispatched to the friend being referred. Now goes
  // through the same real, working peer-referral pipeline
  // ReferralTab.tsx uses (src/lib/network/referrals.ts ->
  // backend/routes/peer-referrals.js -> the real business_referrals
  // table), and only shows success copy -- and only increments the
  // local sent-count -- once that real call actually succeeds. The
  // reward amount in the copy below matches the real backend default
  // (migration 425's reward_amount column, R100), not the previously
  // invented R500.
  const handleReferralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralFriendName || !referralFriendPhone) {
      triggerNotification("Verification Missing", "Please input both target trader name and phone number.", "alert");
      return;
    }

    const result = await referralNetwork.referBusiness(referralFriendName, referralFriendPhone);
    if (!result.success) {
      triggerNotification("Could Not Send Referral", result.error || "Please try again.", "alert");
      return;
    }

    setReferralsSentCount(prev => prev + 1);
    const sentName = referralFriendName;
    setReferralFriendName('');
    setReferralFriendPhone('');

    if (result.whatsappNotified) {
      triggerNotification(
        "Referral WhatsApp Sent 📲",
        `WhatsApp onboarding invite dispatched to ${sentName}. R100 credit applies once they register.`,
        "success"
      );
    } else {
      triggerNotification(
        "Referral Saved",
        `${sentName} has been added to your referrals. Share the invite with them directly -- WhatsApp auto-send isn't configured in this environment.`,
        "info"
      );
    }
  };

  const handleCaptainSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await submitZoneCaptainApplication(zoneCaptainWard, Number(zoneCaptainSpace));
    if (!result.success) {
      triggerNotification("Could Not Submit Application", result.error || "Please try again.", "alert");
      return;
    }
    setZoneCaptainStatus('applied');
    triggerNotification(
      "Application Sent 🚀",
      `Applying to manage buying pool in Gugulethu ${zoneCaptainWard}. Review period takes 24 hours.`,
      "success"
    );
  };

  const handleFooterNavigation = (tab: string) => {
    if (tab === 'about') {
      window.location.href = '/about';
    } else if (tab === 'workflows' || tab === 'comms' || tab === 'partners' || tab === 'academy' || tab === 'whatsapp' || tab === 'investor' || tab === 'home') {
      setLocalActiveTab(tab as any);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'passport') {
      const complianceEl = document.getElementById('pillar-card-compliance');
      if (complianceEl) {
        complianceEl.scrollIntoView({ behavior: 'smooth' });
        triggerNotification("Compliance Section", "Opening Legal & SLA passport check.", "info");
      }
    } else if (tab === 'procure') {
      const calcEl = document.getElementById('wholesale-savings-calc-box');
      if (calcEl) {
        calcEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (tab === 'help') {
      const ctaEl = document.getElementById('cta-card-captains');
      if (ctaEl) {
        ctaEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (tab === 'blog') {
      setActiveBlogId('post-1');
    } else {
      setActiveBlogId('post-1');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between" id="home-portal-root">
      <SEOHead 
        title="SMME411 | South Africa's SMME Operating System & Trust Stack"
        description="SMME411 is South Africa's primary SMME operating system, integrating verified DNA trust scoring, CIPC & SARS compliance checks, township spaza formalization, and institutional capital access."
        faqList={[
          {
            question: "What is SMME411?",
            answer: "SMME411 is South Africa's national SMME operating system and trust registry that enables formalization, CIPC & SARS compliance verification, and direct access to funding."
          },
          {
            question: "How does the SMME Trust Score work?",
            answer: "The SMME Trust Score (0-1000) evaluates CIPC status, SARS compliance pin, general ledger records, bank linkage, and POPIA conformity to unlock institutional credit."
          },
          {
            question: "How do township spazas and SMMEs get verified?",
            answer: "SMMEs upload CIPC certificates, tax pins, and store images to earn verified digital trust badges recognized by funders and corporate supply chains."
          }
        ]}
      />
      
      {/* GLOBAL SYSTEM HEADER */}
      <Header 
        onNavigate={setActiveTab}
        activeTab={localActiveTab}
        businessName={businessInfo.name}
        trustScore={businessInfo.trustScore}
        isAuthenticated={!!user}
        onGetStarted={() => setIsOnboardingOpen(true)}
      />

      {/* CORE BODY CONTAINER */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 w-full" id="home-portal-main" tabIndex={-1}>
        
        {/* STREAMLINED 7-ITEM PRIMARY NAVIGATION WITH PROGRESSIVE DISCLOSURE */}
        {(() => {
          const subTabsMap: Record<string, string[]> = {
            home: ['home'],
            business: ['ledger', 'inventory', 'kazang', 'procure', 'growth_journey', 'growth', 'transformation', 'compliance', 'tiers', 'banking', 'banking/connect', 'bank_connect', 'workspace_console'],
            trust: ['trust_centre', 'certificates', 'my_passport', 'bizstore', 'municipality'],
            funding: ['funder_matches', 'funding', 'intelligence', 'investor_hub', 'investor'],
            marketplace: ['directory_search', 'benefits'],
            learn: ['academy', 'health', 'ai_advisor', 'onboarding', 'levels'],
            community: ['community', 'partners', 'network', 'whatsapp', 'comms', 'about', 'workflows', 'email']
          };

          const getActiveMainTab = (tab: string): string => {
            for (const [main, subs] of Object.entries(subTabsMap)) {
              if (subs.includes(tab)) {
                return main;
              }
            }
            return 'home';
          };

          const currentMainTab = getActiveMainTab(localActiveTab);
          
          // Progressive disclosure filter by Trust Score
          const score = businessInfo.trustScore ?? 685;
          const visibleFeatures = getVisibleFeatures(score);

          const QUICK_ACCESS: Array<{ id: string; label: string; icon: string }> = [
            { id: 'workspace_console', label: 'Workspace', icon: '🧭' },
            { id: 'ledger', label: 'Ledger', icon: '📖' },
            { id: 'inventory', label: 'Inventory', icon: '📦' },
            { id: 'trust_centre', label: 'Trust Centre', icon: '🛡️' },
            { id: 'compliance', label: 'Compliance', icon: '⚖️' },
            { id: 'funder_matches', label: 'Funding', icon: '💰' },
          ];
          const navExpanded = showMoreNav || currentMainTab !== 'home';

          return (
            <div className="space-y-4 mb-6" id="central-command-pills">
              {/* Quick Access: the handful of destinations traders reach
                  for every day, always visible regardless of the toggle
                  below -- everything else stays one click away, not removed. */}
              <Card radius="2xl" padding="sm" className="shadow-lg flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {QUICK_ACCESS.map((item) => {
                    const isActive = localActiveTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`px-3.5 py-2 text-xs font-mono font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <span className="select-none">{item.icon}</span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowMoreNav(!showMoreNav)}
                  className="px-3 py-1.5 text-[10px] font-mono font-bold uppercase text-slate-400 hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  {navExpanded ? '▲ Fewer sections' : '▾ More sections'}
                </button>
              </Card>

              {navExpanded && (
              <>
              {/* Primary Navigation Row */}
              <div className="bg-slate-950/85 border border-slate-800 p-4.5 rounded-2xl shadow-2xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {NAVIGATION.primary.map((item) => {
                    const isVisible = forceUnlockAll || visibleFeatures.includes(item.id);
                    const isActive = currentMainTab === item.id;
                    
                    if (!isVisible) {
                      return (
                        <div 
                          key={item.id} 
                          className="px-3.5 py-2 text-xs font-mono font-bold uppercase rounded-xl border border-slate-900/60 bg-slate-950/50 text-slate-600 flex items-center gap-1.5 opacity-60 cursor-not-allowed select-none"
                          title={`Requires Trust Level update to unlock ${item.label}`}
                        >
                          <span>🔒</span>
                          <span>{item.label}</span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          const defaults: Record<string, string> = {
                            home: 'home',
                            business: 'ledger',
                            trust: 'trust_centre',
                            funding: 'funder_matches',
                            marketplace: 'directory_search',
                            learn: 'academy',
                            community: 'community'
                          };
                          setActiveTab(defaults[item.id] || 'home');
                        }}
                        className={`px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl border transition-all cursor-pointer flex items-center gap-2 ${
                          isActive
                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/10'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <span className="text-sm select-none">{item.icon}</span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Demo Control / Evaluation Toggles */}
                <div className="flex items-center gap-2 bg-slate-900/50 px-3 py-1.5 rounded-xl border border-slate-800/60">
                  <span className="text-[10px] font-mono font-bold text-slate-400">🛡️ TRUST LEVEL {score >= 800 ? '4' : score >= 700 ? '3' : score >= 600 ? '2' : score >= 400 ? '1' : '0'}</span>
                  <button 
                    onClick={() => {
                      setForceUnlockAll(!forceUnlockAll);
                      triggerNotification("Disclosure Override 🛡️", forceUnlockAll ? "Showing strict Trust-restricted tabs." : "Unlocked all tabs for reviewer evaluation.", "info");
                    }}
                    className={`text-[9px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded border transition-all ${
                      forceUnlockAll 
                        ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/20'
                        : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-400'
                    }`}
                  >
                    {forceUnlockAll ? 'Strict Mode' : 'Unlock All (Evaluation)'}
                  </button>
                </div>
              </div>

              {/* Secondary Navigation Bar (Sub-tabs based on Active Primary selection) */}
              {currentMainTab !== 'home' && (
                <div className="bg-slate-900/40 p-3 rounded-2xl border border-slate-800/60 flex flex-wrap gap-2 items-center">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mr-2 select-none font-bold">
                    📂 Subsections:
                  </span>

                  {currentMainTab === 'business' && (
                    <>
                      <button
                        onClick={() => setActiveTab('ledger')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'ledger' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📖 Bookkeeping Ledger
                      </button>
                      <button
                        onClick={() => setActiveTab('inventory')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'inventory' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📦 Township Inventory
                      </button>
                      <button
                        onClick={() => setActiveTab('kazang')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'kazang' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ⚡ Lesaka Terminal
                      </button>
                      <button
                        onClick={() => setActiveTab('procure')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'procure' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🛒 Impact Reports
                      </button>
                      <button
                        onClick={() => setActiveTab('compliance')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'compliance' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ⚖️ Compliance Status
                      </button>
                      <button
                        onClick={() => setActiveTab('tiers')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'tiers' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ⚙️ System Settings
                      </button>
                      <button
                        onClick={() => setActiveTab('banking/connect')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'banking' || localActiveTab === 'banking/connect' || localActiveTab === 'bank_connect' ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🏦 Bank Connect Rails
                      </button>
                    </>
                  )}

                  {currentMainTab === 'trust' && (
                    <>
                      <button
                        onClick={() => setActiveTab('trust_centre')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'trust_centre' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🛡️ Trust Matrix Dashboard
                      </button>
                      <button
                        onClick={() => setActiveTab('certificates')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'certificates' || localActiveTab === 'bizstore' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📜 Verified Certificates
                      </button>
                      <button
                        onClick={() => setActiveTab('my_passport')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'my_passport' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📋 Business Passport & Profile
                      </button>
                      <button
                        onClick={() => setActiveTab('municipality')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'municipality' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🏛️ Municipality OS
                      </button>
                    </>
                  )}

                  {currentMainTab === 'funding' && (
                    <>
                      <button
                        onClick={() => setActiveTab('funder_matches')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'funder_matches' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        💰 Funder Readiness Matches
                      </button>
                      <button
                        onClick={() => setActiveTab('funding')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'funding' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🪙 SEDA Capital Grants
                      </button>
                      <button
                        onClick={() => setActiveTab('intelligence')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'intelligence' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📊 Funder Market Intelligence
                      </button>
                      <button
                        onClick={() => setActiveTab('investor_hub')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'investor_hub' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📈 Portfolio InvestorHub & Impact
                      </button>
                      <button
                        onClick={() => setActiveTab('investor')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'investor' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🎙️ Pitch Presentation Builder
                      </button>
                    </>
                  )}

                  {currentMainTab === 'marketplace' && (
                    <>
                      <button
                        onClick={() => setActiveTab('directory_search')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'directory_search' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🛍️ Find Businesses & Spazas
                      </button>
                      <button
                        onClick={() => setActiveTab('benefits')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'benefits' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🎁 Free SMME Benefits Hub
                      </button>
                    </>
                  )}

                  {currentMainTab === 'learn' && (
                    <>
                      <button
                        onClick={() => setActiveTab('academy')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'academy' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        📚 Academy & SEDA Courses
                      </button>
                      <button
                        onClick={() => setActiveTab('health')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'health' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🩺 SMME Health Assessment
                      </button>
                      <button
                        onClick={() => setActiveTab('ai_advisor')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'ai_advisor' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🤖 Business AI Advisor
                      </button>
                      <button
                        onClick={() => setActiveTab('onboarding')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'onboarding' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🧭 15-Min Onboarding Guide
                      </button>
                    </>
                  )}

                  {currentMainTab === 'community' && (
                    <>
                      <button
                        onClick={() => setActiveTab('community')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'community' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        👥 SMME Community & Network
                      </button>
                      <button
                        onClick={() => setActiveTab('partners')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'partners' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🤝 Regional Partner Hub
                      </button>
                      <button
                        onClick={() => setActiveTab('network')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'network' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🌐 Community Network Directory
                      </button>
                      <button
                        onClick={() => setActiveTab('whatsapp')}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                          localActiveTab === 'whatsapp' ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        💬 WhatsApp Ledger Bot
                      </button>
                    </>
                  )}
                </div>
              )}
              </>
              )}
            </div>
          );
        })()}
        
        {localActiveTab !== 'home' && (() => {
          const subpageTitleMapping: Record<string, string> = {
            home: 'Main Dashboard',
            onboarding: 'Onboarding Hub',
            levels: 'SMME Levels Tracker',
            health: 'Business Health Assessment',
            directory_search: 'Find Businesses Directory',
            funder_matches: 'Funding Readiness Assessment',
            my_passport: 'Verified Business Profile',
            ledger: 'Transactional Bookkeeping Ledger',
            kazang: 'Lesaka VAS Operating Terminal',
            procure: 'Supply Chain Impact Reports',
            compliance: 'Regulatory Compliance Status',
            bizstore: 'Cryptographic Certificates Locker',
            funding: 'Funding Opportunities Finder',
            trust_centre: 'SMME411 Trust System',
            intelligence: 'B2B Funding Insights & Analytics',
            network: 'SMME411 Community & Partner Network',
            ai_advisor: 'Gemini-Powered Business AI Advisor',
            tiers: 'Ecosystem Subscriptions & Preferences',
            municipality: 'Enhanced Municipality OS & Civic Reports',
            banking: 'Bank Connect & Financial Rails',
            'banking/connect': 'Bank Connect & Financial Rails',
            bank_connect: 'Bank Connect & Financial Rails',
          };
          const subpageTitle = subpageTitleMapping[localActiveTab] || localActiveTab.replace('_', ' ');

          return (
            <>
              <Breadcrumbs path={['Main Dashboard', subpageTitle]} />
              <div id="unified-subpage-navigation-header" className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <Workflow className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[9px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded uppercase tracking-wider">Active Workspace View</span>
                    <h3 className="text-sm font-bold text-slate-100 font-sans tracking-tight uppercase mt-0.5">
                      {subpageTitle}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-xs font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 px-4 py-2 rounded-xl text-indigo-400 hover:text-white flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-indigo-950/10 active:scale-95 self-start sm:self-auto"
                >
                  ← Back to Main Dashboard
                </button>
              </div>
            </>
          );
        })()}

        {localActiveTab === 'home' && (
          <>
            <JourneyNavigation 
              user={{
                ...user,
                verified: businessInfo.registered,
                fundingReady: businessInfo.trustScore >= 750,
                marketplaceActive: businessInfo.employees > 2,
                exportReady: businessInfo.stage === 'compliant' || businessInfo.stage === 'banked'
              }} 
            />

            {/* CONTEXTUAL QUICK ACTION GRID BASED ON TRUST LEVEL */}
            <QuickActionGrid
              trustScore={businessInfo.trustScore}
              setActiveTab={setActiveTab}
              businessInfo={businessInfo}
              triggerNotification={triggerNotification}
              onOpenQRCardModal={() => setShowHomeQRCardModal(true)}
            />

            {/* Revised Homepage Messaging sections */}
        <HeroSection 
          businessScore={businessInfo.trustScore}
          onCtaClick={() => {
            triggerNotification(
              "Ecosystem Onboarding Active 🚀",
              "Begin growing by validating your Phase Step below, filing CIPC documents, or using the bulk purchase ledger!",
              "success"
            );
            const roadmapEl = document.getElementById('welcome-growth-portal');
            if (roadmapEl) {
              roadmapEl.scrollIntoView({ behavior: 'smooth' });
            }
          }} 
        />

      <BusinessTypes />

      <RegionalCoverage />
      
      {/* 1. WELCOME BANNER & ACTIVE STAGE */}
      <div className="space-y-4 mb-6">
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

        <WelcomeMoment
          user={{
            firstName: businessInfo.owner.split(' ')[0],
            lastName: businessInfo.owner.split(' ').slice(1).join(' ') || 'Trader',
            province: businessInfo.location.includes('WC') || businessInfo.location.includes('Cape') ? 'Western Cape' : 'Gauteng',
            trustScore: businessInfo.trustScore
          }}
          onNavigate={setActiveTab}
        />
        
        {/* DASHBOARD ACTION CONTROLS */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="flex flex-wrap gap-2.5">
            {user?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin/env')}
                className="px-4 py-2 bg-indigo-950 border border-indigo-800 hover:bg-indigo-900 text-indigo-300 font-extrabold text-[11px] rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                id="open-env-config-btn"
              >
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Environment Keys Vault
              </button>
            )}

            <button 
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-white font-extrabold text-[11px] rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              id="open-profile-customizer-btn"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              Configure SMME Profile
            </button>
          </div>

          <div className="flex flex-col gap-1 items-center">
            <button 
              onClick={handleNextStageDryRun}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-extrabold text-[11px] rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5"
              id="dryrun-phase-advancer"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
              Simulate Dev Cycle
            </button>
          </div>
        </div>
      </div>

      <div id="welcome-growth-portal">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-sky-500/5 rounded-full blur-2xl -z-10"></div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-yellow-400" /> Township Growth Engine Active
              </span>
              {businessInfo.registered && businessInfo.beeLevel && (
                <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-3 py-1 rounded-full text-[10px] font-bold">
                  {businessInfo.beeLevel}
                </span>
              )}
              {businessInfo.industry && (
                <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono">
                  Sector: {businessInfo.industry}
                </span>
              )}
              {businessInfo.businessType && (
                <span className="bg-teal-500/15 text-teal-400 border border-teal-500/25 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono">
                  Model: {businessInfo.businessType}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black text-slate-100 tracking-tight leading-none">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-300 light:from-blue-600 light:to-sky-600">{businessInfo.owner}</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-xl font-medium">
              You are currently viewing the <strong className="text-slate-100">{businessInfo.name}</strong> growth workspace portal. Leverage pooled logistics, dynamic bookkeeping registries, and verified Trust credentials to scale from Informal to Banked & Fundable.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full md:w-auto">
            {user?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin/env')}
                className="px-4 py-2.5 bg-indigo-950 border border-indigo-800 hover:bg-indigo-900 text-indigo-300 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                id="open-env-config-btn"
              >
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Environment Keys Vault
              </button>
            )}

            <button 
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              id="open-profile-customizer-btn"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              Configure SMME Profile
            </button>

            <div className="flex flex-col gap-1 items-center">
              <button 
                onClick={handleNextStageDryRun}
                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5"
                id="dryrun-phase-advancer"
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                Simulate Dev Cycle
              </button>
              <p className="text-[9px] text-slate-500 font-mono">Stage advance simulator</p>
            </div>
          </div>
        </div>

        {/* INLINE PROFILE CUSTOMIZER PANEL */}
        {isEditingProfile && (
          <div className="mt-5 p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4 animate-fade-in text-left text-xxs block" id="interactive-profile-customizer-grid">
            <h4 className="font-extrabold text-[#9da5b4] uppercase tracking-wider text-[10px] border-b border-slate-900 pb-2 flex items-center gap-1.5">
              <Settings className="w-4 h-4 text-indigo-400 animate-spin-slow" />
              Configure Live SMME Operational Characteristics & Business Sector
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              
              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Owner / Primary Officer:</label>
                <input
                  type="text"
                  value={editedOwner}
                  onChange={(e) => setEditedOwner(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Business Brand Name:</label>
                <input
                  type="text"
                  value={editedBusinessName}
                  onChange={(e) => setEditedBusinessName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">CIPC Reg Pty Number:</label>
                <input
                  type="text"
                  placeholder="e.g. 2026/102943/07"
                  value={editedCipc}
                  onChange={(e) => setEditedCipc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Active Labor Count:</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={editedEmployees}
                  onChange={(e) => setEditedEmployees(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Industry Sector:</label>
                <select
                  value={editedIndustry}
                  onChange={(e) => {
                    const nextIndustry = e.target.value;
                    setEditedIndustry(nextIndustry);
                    // auto pick first matching subtype
                    const subTypes = BUSINESS_TYPES_MAP[nextIndustry] || [];
                    if (subTypes.length > 0) {
                      setEditedBusinessType(subTypes[0]);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-[11px]"
                >
                  {INDUSTRIES_LIST.map(ind => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Business Sub-Classification:</label>
                <select
                  value={editedBusinessType}
                  onChange={(e) => setEditedBusinessType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-[11px]"
                >
                  {(BUSINESS_TYPES_MAP[editedIndustry] || []).map(bt => (
                    <option key={bt} value={bt}>{bt}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">WhatsApp Phone Number:</label>
                <input
                  type="tel"
                  placeholder="e.g. 0821234567"
                  value={editedPhone}
                  onChange={(e) => setEditedPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
                <p className="text-slate-600 text-[9px]">Used to match your WhatsApp messages to this business.</p>
              </div>

            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-950">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold rounded-lg transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-extrabold rounded-lg transition-all flex items-center gap-1 font-mono"
              >
                <Save className="w-3.5 h-3.5" /> {savingProfile ? 'Saving...' : 'Save SMME Details'}
              </button>
            </div>
          </div>
        )}

        {/* HIGH-VALUE CENTRALIZED VALUE DASHBOARD */}
        <div className="bg-slate-950/40 p-6 rounded-3xl border border-slate-900/60 mt-6 shadow-xl">
          <h2 className="text-sm font-mono font-black uppercase text-indigo-400 tracking-wide mb-4 flex items-center gap-2">
            <span>📊</span> Unified Performance & Health Console
          </h2>
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading performance console...</div>}>
            <MasterDashboard
              mode="value"
              businessInfo={businessInfo}
              salesList={salesList}
              inventoryList={inventoryList}
              onLogSale={handleLogSale}
              onDeleteSale={handleDeleteSale}
              onNavigateToTab={setActiveTab}
              triggerNotification={triggerNotification as any}
            />
          </React.Suspense>
        </div>

        {/* METRICS STAGE EVOLUTION STATUS BAR */}
        <div className="mt-6 border-t border-slate-800/80 pt-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xxs font-extrabold uppercase text-slate-400 tracking-wider">Kasi Business Evolution Roadmap</span>
            <span className="text-xxs text-blue-400 font-extrabold font-mono uppercase bg-blue-500/10 px-2 py-0.5 rounded border border-blue-400/20">
              Active Step: {EVOLUTION_STAGES.find(x => x.stage === businessInfo.stage)?.label || "N/A"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3" id="evolution-tracker-row">
            {EVOLUTION_STAGES.map((item, idx) => {
              const isCurrent = businessInfo.stage === item.stage;
              // determine if stage has been cleared
              const currentStageLevel = EVOLUTION_STAGES.findIndex(x => x.stage === businessInfo.stage);
              const isPassed = idx < currentStageLevel;

              return (
                <div 
                  key={item.stage}
                  className={`p-2.5 rounded-xl border transition-all relative ${
                    isCurrent 
                      ? 'bg-blue-950/90 border-blue-500/80 ring-2 ring-blue-500/20 shadow-lg shadow-blue-500/10' 
                      : isPassed
                        ? 'bg-slate-900/60 border-slate-800 text-slate-300 opacity-90'
                        : 'bg-slate-900/30 border-slate-900 text-slate-500'
                  }`}
                >
                  {isPassed && (
                    <div className="absolute top-1.5 right-1.5 bg-emerald-500 text-slate-950 rounded-full p-0.5" id={`checkpoint-passed-${item.stage}`}>
                      <Check className="w-2.5 h-2.5 stroke-[4]" />
                    </div>
                  )}
                  {isCurrent && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-400 rounded-full animate-ping"></span>
                  )}
                  <span className="text-[9px] font-black uppercase text-slate-400 font-mono block">0{idx + 1}</span>
                  <span className={`text-xs font-extrabold block truncate ${isCurrent ? 'text-blue-300' : isPassed ? 'text-slate-200' : 'text-slate-500'}`}>
                    {item.label}
                  </span>
                  <span className="text-[8.5px] text-slate-400 truncate block leading-tight">{item.desc}</span>
                  <span className={`text-[8px] font-mono mt-1 block uppercase ${isCurrent ? 'text-yellow-400 font-bold' : 'text-slate-500'}`}>
                    {item.pointBoost}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* DYNAMIC UPGRADE PROMPT */}
      <UpgradePrompt 
        currentScore={businessInfo.trustScore} 
        tier={businessTier} 
        onUpgrade={() => setActiveTab('tiers')} 
        onViewComparison={() => setActiveTab('tiers')} 
      />

      {/* FREE ECOSYSTEM BENEFITS WIDGET */}
      <div 
        onClick={() => setActiveTab('benefits')}
        className="bg-gradient-to-r from-emerald-950/45 via-indigo-950/20 to-slate-900 border border-emerald-500/30 hover:border-emerald-400/60 p-5 rounded-3xl cursor-pointer transition-all hover:scale-[1.01] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl shadow-emerald-950/10 group"
        id="home-ecosystem-benefits-promoter"
      >
        <div className="space-y-1 text-left">
          <div className="flex items-center gap-2">
            <StatusBadge tone="success" size="xs" label="SMME411 FREE ADVANTAGE" className="tracking-widest leading-none" />
            <StatusBadge tone="info" size="xs" label="R 0 Platform Cost" className="leading-none" />
          </div>
          <h3 className="text-sm font-extrabold text-white group-hover:text-emerald-300 transition-colors">
            Free Stakeholder Benefits Ecosystem Active
          </h3>
          <p className="text-xxs text-slate-400 max-w-2xl leading-relaxed">
            Gain immediate access to 40+ personalized benefits compiled by Agency-in-a-BOX: Instant Savings Estimates, Competitor Price Radars, Voice of Customer reviews, CIPC support, and investor due diligence reports. Built to trigger automatic network trust.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('benefits')}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] uppercase font-black tracking-widest px-4 py-2.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-transform active:scale-95 cursor-pointer"
        >
          <span>Claim Free Benefits</span>
          <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>

      {/*
        COMPLIANCE NOTIFICATION TOAST ALERT -- disabled. This used to render
        unconditionally with cipcExpiryDays/sarsExpiryDays hardcoded to
        26/28, so every visitor saw an urgent "26 Days Remaining" CIPC/SARS
        audit warning regardless of their actual filing status (there is no
        backend field tracking real CIPC/SARS expiry anywhere in this app).
        Re-enable once real expiry data is available to pass in.
      */}

      {/* SMME DEDICATED OPERATIONS DESK */}
      {businessPath === 'small_business' && (
        <div className="animate-fade-in" id="smme-growth-nodes-dashboard">
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading operations desk...</div>}>
            <SMMECommandNode
              businessInfo={businessInfo}
              triggerNotification={triggerNotification}
              onNavigateToTab={setActiveTab}
            />
          </React.Suspense>
        </div>
      )}

      {/* GROWTH METRICS & RECHARTS TREND VISUALIZER */}
      <div className="animate-fade-in" id="homeportal-growth-metrics-section">
        <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading growth metrics...</div>}>
          <GrowthMetrics
            businessName={businessInfo.name}
            currentTrustScore={businessInfo.trustScore || TRUST_SCORE_BASELINE}
            onNavigateToTab={setActiveTab}
            onTriggerNotification={triggerNotification}
          />
        </React.Suspense>
      </div>

      {/* 2. THE FOUR PILLARS */}
      <div className="space-y-4" id="spaza-operational-pillars">
        <div className="border-b border-slate-800 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2.5 font-display">
              <Building2 className="w-5 h-5 text-amber-400 animate-pulse" />
              The 4 Pillars of SMME411 OS
            </h3>
            <p className="text-sm text-slate-300 font-sans leading-relaxed max-w-2xl font-medium">
              Decoupled enterprise tools structured for Township SMMEs and cashbook validation
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button 
              onClick={() => { setLocalActiveTab('workflows'); }}
              className="text-[10px] uppercase font-bold tracking-wider bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Open Workflows Hub
            </button>
            <button 
              onClick={() => { setLocalActiveTab('academy'); }}
              className="text-[10px] uppercase font-bold tracking-wider bg-blue-600 hover:bg-blue-500 active:scale-95 text-white px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Open Training Academy
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Pillar 1: Financial Intelligence */}
          <div 
            onClick={() => setActiveTab('ledger')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-finance"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Award className="w-5 h-5 text-blue-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-blue-300 transition-colors">1. Daily Financial Ledger</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Maintain high-velocity double bookkeeping inputs. Validates transaction speed for automatic Trust Score updates and real-time ledger audits.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-blue-400 flex items-center gap-1 group-hover:underline">
              Launch Cashbook <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          {/* Pillar 2: Regulatory Compliance */}
          <div 
            onClick={() => setActiveTab('compliance')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-compliance"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-amber-600/10 border border-amber-500/20 text-amber-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors">2. Legal & SLAs</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Acquire CIPC company names, digital BEE Level 1 contributor certificates, write municipal trading permits, or escalate B2B wholesale contract breaches.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-amber-400 flex items-center gap-1 group-hover:underline">
              Access Wizards <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          {/* Pillar 3: Collective Bulk Procurement */}
          <div 
            onClick={() => setActiveTab('procure')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-procurement"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShoppingCart className="w-5 h-5 text-indigo-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-indigo-300 transition-colors">3. Wholesaler Logistics</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Pool order lists with surrounding Gugulethu traders to access direct pallet pricing. Cuts out heavy middlemen transit margins instantly.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-indigo-400 flex items-center gap-1 group-hover:underline">
              Browse Pool Market <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          {/* Pillar 4: Ecosystem Capital Match */}
          <div 
            onClick={() => setActiveTab('funding')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-funding"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-sky-600/10 border border-sky-500/20 text-sky-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Sparkles className="w-5 h-5 text-sky-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-sky-300 transition-colors">4. Business Passport</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Generates a digital loan-matching prospectus. Showcases trade consistency directly to verified local microfinance panels.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-sky-400 flex items-center gap-1 group-hover:underline">
              Check Loans Readiness <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

        </div>
      </div>

      {/* 3. DYNAMIC SPACER WHOLESALE SAVINGS CALCULATOR */}
      <Card radius="2xl" className="shadow-xl relative" id="wholesale-savings-calc-box">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 mb-4 gap-3">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-400" />
              Kasi Shared Buying Pool Savings Calculator
            </h3>
            <p className="text-xxs text-slate-400">Estimate your daily operating cost reduction when pooling orders collectively on our network</p>
          </div>
          <button 
            onClick={() => setActiveTab('procure')}
            className="text-[10px] bg-slate-950 font-black border border-slate-800 hover:border-slate-700 px-3 py-1.5 rounded-xl text-emerald-400 flex items-center gap-1.5 transition-all"
            id="calc-redirect-btn"
          >
            View Active Wholesale Pools <ShoppingCart className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sliders Input Area */}
          <div className="lg:col-span-2 space-y-4 font-sans">
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-extrabold text-slate-300">White Bread Loaves per day</label>
                <span className="text-blue-400 font-extrabold font-mono">{calcLoaves} Loaves</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={calcLoaves} 
                onChange={(e) => setCalcLoaves(Number(e.target.value))} 
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500" 
                id="range-input-loaves"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 Loaves</span>
                <span>Individual Retail cost: R16.50/ea • Pooled: R13.50/ea</span>
                <span>100 Loaves</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-extrabold text-slate-300">Maize Meal 10kg Bags per week</label>
                <span className="text-blue-400 font-extrabold font-mono">{calcMaize} Bags</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="50" 
                value={calcMaize} 
                onChange={(e) => setCalcMaize(Number(e.target.value))} 
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                id="range-input-maize"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 Bags</span>
                <span>Individual Retail cost: R165.00/ea • Pooled: R142.00/ea</span>
                <span>50 Bags</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-extrabold text-slate-300">Cooking Oil 2L Bottles per week</label>
                <span className="text-blue-400 font-extrabold font-mono">{calcOil} Bottles</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="80" 
                value={calcOil} 
                onChange={(e) => setCalcOil(Number(e.target.value))} 
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                id="range-input-oil"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 Bottles</span>
                <span>Individual Retail cost: R69.00/ea • Pooled: R58.00/ea</span>
                <span>80 Bottles</span>
              </div>
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 select-none relative" id="calc-readout-results">
            <div className="space-y-3">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-extrabold px-2 py-0.5 rounded uppercase font-mono tracking-widest inline-block border border-emerald-500/15">
                Savings Readout
              </span>
              
              <div className="space-y-1">
                <span className="text-xxs text-slate-400 font-bold block uppercase">Estimated Weekly Savings</span>
                <span className="text-3xl font-black text-white tracking-tight font-mono flex items-baseline gap-1" id="weekly-savings-figure">
                  <span className="text-emerald-400 text-lg">ZAR</span> {weeklySavings.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 border-t border-slate-900 pt-3 text-xxs font-mono">
                <div>
                  <span className="text-slate-400 block uppercase text-[9px]">Daily Saving</span>
                  <span className="text-emerald-400 font-bold">R {dailySavings.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[9px]">Monthly Est.</span>
                  <span className="text-emerald-400 font-bold">R {monthlySavings.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <p className="text-[9.5px] text-slate-500 leading-normal font-sans">
              *Calculated based on standard price difference averages between individual corner purchase markups and collective Gugulethu buyer syndicate discounts.
            </p>
          </div>
        </div>
      </Card>

      {/* 4. HIGHLIGHTED CTAs SECTION (APPS, REFERRAL, ZONE CAPTAINS) */}
      <div className="space-y-3" id="highlighted-ctas-panel">
        <div className="border-b border-slate-800 pb-2">
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-emerald-400" />
            Partner Ecosystem & Local Captain Programs
          </h3>
          <p className="text-xxs text-slate-400">Join collective growth programs, install active spaza utility apps or lead a township neighborhood syndicate</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* CTA 1: BUSINESS APPS STORE */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-appstore">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
                  <Smartphone className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">1. Business Apps Hub</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Equip free retail add-ons</span>
                </div>
              </div>
              
              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Claim specialized software connectors or sync hardware layouts (such as SMME411 partner POS thermo controllers).
              </p>

              <div className="space-y-1.5 pt-1 text-xxs font-sans" id="apps-claim-list">
                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="font-extrabold text-slate-200">WhatsApp OS Sync</span>
                  {whatsappOsConfigured ? (
                    <StatusBadge tone="success" size="xs" label="Active" />
                  ) : (
                    <StatusBadge tone="neutral" size="xs" label="Not Configured" />
                  )}
                </div>
                
                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="font-extrabold text-slate-200">Thermal Receipt Printer</span>
                  {installedApps.includes('Thermal Receipt Printer') ? (
                    <StatusBadge tone="success" size="xs" label="Cleared" />
                  ) : (
                    <button 
                      onClick={() => handleInstallApp('Thermal Receipt Printer')}
                      className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-0.5 rounded font-extrabold uppercase transition-all"
                    >
                      Install
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800 rounded-xl font-sans">
                  <span className="font-extrabold text-slate-200">Kasi Pay Unified QR</span>
                  {installedApps.includes('Kasi Pay QR') ? (
                    <StatusBadge tone="success" size="xs" label="Installed" />
                  ) : (
                    <button 
                      onClick={() => handleInstallApp('Kasi Pay QR')}
                      className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-0.5 rounded font-extrabold uppercase transition-all"
                    >
                      Install
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[9px] text-slate-500 font-mono italic">Powered by SMME411 Local Commerce Core</p>
          </div>

          {/* CTA 2: REFERRAL PROGRAM */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-referrals">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                  <Users className="w-5 h-5 text-indigo-500" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">2. Trader Referral Chain</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Earn R100 credit</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Refer other Gugulethu or Mitchells Plain spazas. Earn R100 credit once they register on SMME411.
              </p>

              <form onSubmit={handleReferralSubmit} className="space-y-2 text-xxs font-sans" id="referral-submission-form">
                <input 
                  type="text" 
                  placeholder="Trader Friend Name"
                  required
                  value={referralFriendName}
                  onChange={(e) => setReferralFriendName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-white outline-none font-sans"
                />
                <input 
                  type="tel" 
                  placeholder="WhatsApp Mobile (+27)"
                  required
                  value={referralFriendPhone}
                  onChange={(e) => setReferralFriendPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-white outline-none font-sans"
                />
                <button 
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold p-2 rounded-xl transition-all uppercase text-[9px] tracking-wider"
                >
                  Onboard Fellow Trader
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between text-[9px] border-t border-slate-800 pt-2 font-mono">
              <span className="text-slate-500">Your Active Referrals:</span>
              <span className="text-indigo-400 font-extrabold block">{referralsSentCount} Referrals Sent</span>
            </div>
          </div>

          {/* CTA 3: ZONE CAPTAINS RECRUITMENT */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-captains">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                  <Award className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">3. Zone Captains Registry</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Lead local buying logistics</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Captains compile buying lists, moderate group pricing, and resolve local SLA disputes. Unlocks monthly stipends up to R3,500.
              </p>

              {zoneCaptainStatus === 'none' ? (
                <form onSubmit={handleCaptainSubmit} className="space-y-2 text-xxs font-sans" id="zone-captain-form">
                  <div className="grid grid-cols-2 gap-2">
                    <select 
                      value={zoneCaptainWard} 
                      onChange={(e) => setZoneCaptainWard(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-300 outline-none font-sans"
                    >
                      <option value="Ward 39">Ward 39 (Gugu)</option>
                      <option value="Ward 40">Ward 40 (Gugu)</option>
                      <option value="Ward 89">Ward 89 (Khayel)</option>
                    </select>
                    <select
                      value={zoneCaptainSpace}
                      onChange={(e) => setZoneCaptainSpace(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-300 outline-none font-sans"
                    >
                      <option value="15">10-20 Spazas</option>
                      <option value="35">20-50 Spazas</option>
                      <option value="75">50+ Spazas</option>
                    </select>
                  </div>
                  
                  <button 
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-600 text-slate-950 font-black p-2 rounded-xl transition-all uppercase text-[9px] tracking-wider"
                  >
                    Submit Captain Application
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-2 font-sans select-none animate-pulse">
                  <span className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-2 py-0.5 rounded font-black uppercase text-[8px] tracking-widest inline-block">
                    Verification Pending
                  </span>
                  <p className="text-[9.5px] text-slate-400 leading-relaxed font-sans">
                    Regional manager in Gugulethu is reviewing your applicant details for {zoneCaptainWard}. Keep operations high.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[9px] border-t border-slate-800 pt-2 font-mono">
              <span className="text-slate-500">Kaptain Status:</span>
              <span className="text-emerald-400 font-extrabold uppercase">
                {zoneCaptainStatus === 'none' ? 'Ineligible guest' : 'Candidate'}
              </span>
            </div>
          </div>

        </div>
      </div>

      <div className="mt-12 pt-8 border-t border-slate-900">
        <ContextualMessage 
          trustScore={businessInfo.trustScore} 
          businessType={businessInfo.businessType} 
        />
        <div className="mt-6 animate-fade-in">
          <h2 className="text-sm font-mono font-black uppercase text-indigo-400 tracking-wide mb-4 flex items-center gap-2">
            <span>🧩</span> Custom Widget Grid
          </h2>
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading dashboard...</div>}>
            <MasterDashboard
              businessInfo={businessInfo}
              salesList={salesList}
              inventoryList={inventoryList}
              onLogSale={handleLogSale}
              onDeleteSale={handleDeleteSale}
              onAction={setActiveTab}
            />
          </React.Suspense>
        </div>
      </div>

      <FAQSection />
      </>
      )}

      <React.Suspense fallback={<div className="p-12 text-center text-slate-400 font-mono text-sm animate-pulse">Loading component...</div>}>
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
          <WhatsAppOS 
            businessInfo={businessInfo}
            onAddMessageAction={(msg) => triggerNotification("WhatsApp Message Received", msg, "success")}
          />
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
              onLogSale={handleLogSale}
              onDeleteSale={handleDeleteSale}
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
              <h3 className="text-lg font-black text-white mt-1">SMME Verified Certificates Locker</h3>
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

      </React.Suspense>
      </main>

      {/* DYNAMIC SPONSORS & LOGOS ADVERTISING SLIDING STRIP */}
      <React.Suspense fallback={null}>
        <SlidingSponsorStrip triggerNotification={triggerNotification} />
      </React.Suspense>

      {/* PORTABLE INTERACTIVE ONBOARDING ENGINE WIZARD */}
      {isOnboardingOpen && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 sm:p-6 pt-20 pb-10 bg-slate-950/85 backdrop-blur-md overflow-y-auto" id="interactive-onboarding-modal">
          <div className="relative w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4 my-auto max-h-[85vh] overflow-y-auto">
            <button 
              onClick={() => setIsOnboardingOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 rounded-xl transition-all z-10"
              title="Exit Onboarding"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="pt-2">
              <First15Minutes
                businessId={businessInfo.id}
                onGoToDashboard={() => {
                  setIsOnboardingOpen(false);
                  setIsOnboarded(true);
                  localStorage.setItem('smme411_onboarded', 'true');
                }}
                triggerNotification={(msg: string, type: any) => triggerNotification("Onboarding Update", msg, type)}
                businessInfo={businessInfo}
                onUpdateBusinessInfo={setBusinessInfo}
              />
            </div>
          </div>
        </div>
      )}

      {/* PORTABLE COMPREHENSIVE KNOWLEDGE AND BLOG VIEWER */}
      {activeBlogId && (
        <BlogModal 
          blogId={activeBlogId}
          onClose={() => setActiveBlogId(null)}
          triggerNotification={triggerNotification}
        />
      )}

      {/* PROGRESS MILESTONE CELEBRATION MODAL */}
      {celebration && (
        <Celebration
          type={celebration.type}
          title={celebration.title}
          description={celebration.description}
          onClose={() => setCelebration(null)}
        />
      )}

      {/* CONTEXTUAL BUSINESS QR CARD EXPORT MODAL */}
      {showHomeQRCardModal && (
        <React.Suspense fallback={null}>
          <BusinessQRCardModal
            isOpen={showHomeQRCardModal}
            onClose={() => setShowHomeQRCardModal(false)}
            businessData={{
              businessId: businessInfo.id || 'b-gugulethu-trader',
              businessName: businessInfo.name,
              ownerName: businessInfo.owner,
              sector: businessInfo.industry || businessInfo.businessType,
              location: businessInfo.location,
              cipcNumber: businessInfo.cipcNumber,
              trustScore: businessInfo.trustScore
            }}
            triggerNotification={triggerNotification}
          />
        </React.Suspense>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR & ACCESSIBLE DRAWER */}
      <MobileNav onNavigate={setActiveTab} activeTab={localActiveTab} trustScore={businessInfo.id ? businessInfo.trustScore : undefined} />

      <CelebrationEngine businessId={businessInfo.id} completedMilestoneIds={completedMilestoneIds} />

    </div>
  );
}
