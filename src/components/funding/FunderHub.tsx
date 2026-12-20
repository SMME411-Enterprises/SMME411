// src/components/funder/FunderHub.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import {
  Building2,
  Banknote,
  TrendingUp,
  Shield,
  Layers,
  RefreshCw
} from 'lucide-react';
import { getInvestorTier } from '../../lib/journey/roleProgress';
import { supabase } from '../../lib/db/supabase';
import { FunderTier, FunderProfile, FunderApplication, funderTierPricing } from '../../lib/funders/FunderTypes';
import { automatedApplicationProcessor, fromFunderProfileRow, fromApplicationRow } from '../../lib/funders/ApplicationProcessor';
import { TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';
import { Card } from '../ui/Card';
import { OnboardingWizard, PricingPlan, FunderOnboardFormData } from './funder-hub/OnboardingWizard';
import { DashboardStatsBar } from './funder-hub/DashboardStatsBar';
import { DashboardTabsBar, FunderDashboardTab } from './funder-hub/DashboardTabsBar';
import { PipelineTab } from './funder-hub/PipelineTab';
import { ReviewDecision } from './funder-hub/ApplicationReviewPanel';
import { PortfolioTab } from './funder-hub/PortfolioTab';
import { TransactingTab } from './funder-hub/TransactingTab';

interface FunderHubProps {
  onTriggerNotification?: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  /** Set to false when embedded inside a page that already renders the site Header/Footer (e.g. HomePortal's "funding" tab). Defaults to true for the standalone /funder route. */
  showChrome?: boolean;
}

// "Seed Ledger Pipelines" (below) writes real, fictional businesses and
// funding_applications rows via automatedApplicationProcessor -- genuine
// Supabase inserts indistinguishable from a real applicant's data, mixed
// into the same shared pipeline every funder on the platform sees. Unlike
// the rest of this Hub it had no environment guard at all, unlike the
// equivalent CIPC/SARS simulation gating in
// backend/routes/trust/verification.js. import.meta.env.PROD isn't
// statically analyzable the normal way here without risking a parse error
// under ts-jest for any file that ends up importing this one, so this
// mirrors the same guarded indirection already used for the same purpose
// in src/lib/revenue/PaymentGateways.ts.
const isProductionEnv = (() => {
  try {
    return (new Function('return import.meta.env.PROD'))();
  } catch (e) {
    return false;
  }
})();

// FunderHub.tsx was 1754 lines with the onboarding wizard, dashboard
// stat bar, three dashboard tabs, and two review/disbursement panels
// all inlined -- flagged in the duplication/size audit as too large to
// navigate safely. Split into src/components/funding/funder-hub/ as
// pure presentation components; every real Supabase/
// automatedApplicationProcessor call stays here, the only place that
// talks to them.
export function FunderHub({ onTriggerNotification, showChrome = true }: FunderHubProps) {
  const navigate = useNavigate();
  // Global Funder Active State
  const [activeFunder, setActiveFunder] = useState<FunderProfile | null>(null);

  // Onboarding Wizard steps: 1(Select Tier), 2(Details Form), 3(Subscription Pay), 4(Welcome Success)
  const [onboardStep, setOnboardStep] = useState(1);
  const [selectedTier, setSelectedTier] = useState<FunderTier | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<'card' | 'ozow'>('card');

  // Form parameters
  const [formData, setFormData] = useState<FunderOnboardFormData>({
    name: 'Gauteng Micro Capital',
    registrationNumber: '2553/2024/09',
    ncrRegistration: 'NCRCP-19920',
    contactPerson: 'Zukiso Nkosi',
    email: 'zukiso@gpcapital.co.za',
    phone: '+27 76 123 4567',
    minLoan: 15000,
    maxLoan: 100000,
    minInterestRate: 8.5,
    maxInterestRate: 14.5,
    minTerm: 3,
    maxTerm: 12,
    preferredSectors: ['Spazas', 'Cooperatives', 'Retailers'],
    preferredLocations: ['Gauteng', 'Western Cape', 'KZN']
  });

  // Pipeline filter state
  const [filters, setFilters] = useState({
    minScore: 400,
    loanSizeRange: 'all',
    location: 'all'
  });

  const [channelFilter, setChannelFilter] = useState<'all' | 'spaza' | 'smme'>('all');

  // Interactive tabs inside Funder Dashboard
  const [dashboardTab, setDashboardTab] = useState<FunderDashboardTab>('pipeline');

  // Progressive disclosure: Portfolio unlocks once this funder has actually
  // had an application underwritten; Transacting unlocks once real money
  // has moved. See src/lib/journey/roleProgress.ts.
  const investorTier = getInvestorTier({
    applications_approved: activeFunder?.applicationsApproved,
    total_disbursed: activeFunder?.totalDisbursed
  });
  const portfolioLocked = investorTier === 'new';
  const transactingLocked = investorTier !== 'disbursing';

  // DB Data
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [applications, setApplications] = useState<FunderApplication[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  // Selected application to review
  const [reviewApplication, setReviewApplication] = useState<FunderApplication | null>(null);
  const [reviewDecision, setReviewDecision] = useState<ReviewDecision>({
    approved: true,
    approvedAmount: 0,
    approvedRate: 10,
    approvedTerm: 12,
    rejectionReason: 'Does not satisfy our target SMME risk margin criteria.'
  });

  // Real disbursement workflow: an approved application first gets a real,
  // bank-compatible batch file generated (downloaded, and recorded as
  // pending_confirmation); only once a real bank reference is entered here
  // does the ledger actually change and the application become 'disbursed'.
  const [disbursingApp, setDisbursingApp] = useState<FunderApplication | null>(null);
  const [pendingDisbursementId, setPendingDisbursementId] = useState<string | null>(null);
  const [bankReferenceInput, setBankReferenceInput] = useState('');
  const [disbursementBusy, setDisbursementBusy] = useState(false);

  function ShareIcon(props: any) {
    return <Layers {...props} />;
  }

  // Pricing plans reference list
  const pricingPlans: PricingPlan[] = [
    {
      tier: FunderTier.MICRO_LENDER,
      name: 'Micro-lender Partner',
      desc: 'Optimized for local micro-loans and emergency credit structures.',
      icon: Banknote,
      borrowLimit: 'R 5K - R 50K',
      pricing: funderTierPricing[FunderTier.MICRO_LENDER],
      badge: 'Tier 1'
    },
    {
      tier: FunderTier.BANK,
      name: 'Tier 2 Retail Bank',
      desc: 'Formally integrated institutional banking pipelines.',
      icon: Building2,
      borrowLimit: 'R 50K - R 500K',
      pricing: funderTierPricing[FunderTier.BANK],
      badge: 'Tier 2'
    },
    {
      tier: FunderTier.DFI,
      name: 'Development Finance (DFI)',
      desc: 'State-backed socio-economic development grants and capital pools.',
      icon: Shield,
      borrowLimit: 'R 500K - R 5M',
      pricing: funderTierPricing[FunderTier.DFI],
      badge: 'Tier 3'
    },
    {
      tier: FunderTier.IMPACT_FUND,
      name: 'Impact Investment Fund',
      desc: 'Double-bottom-line funds targeting township micro-franchises.',
      icon: TrendingUp,
      borrowLimit: 'R 1M - R 10M',
      pricing: funderTierPricing[FunderTier.IMPACT_FUND],
      badge: 'Tier 4'
    },
    {
      tier: FunderTier.CORPORATE,
      name: 'Corporate Enterprise Sponsor',
      desc: 'Strategic ESG / enterprise supplier development agreements.',
      icon: ShareIcon, // custom map below
      borrowLimit: 'Strategic Capital / JV',
      pricing: funderTierPricing[FunderTier.CORPORATE],
      badge: 'Tier 5'
    }
  ];

  // Load existing Funder profile and simulated Database entities
  useEffect(() => {
    loadDatabase();

    // Check if there is an active funder in local storage database.
    // funder_profiles is a real snake_case table; this used to cast the raw
    // row straight to the camelCase FunderProfile shape, so every field
    // read as undefined (row.registrationNumber doesn't exist -- the
    // column is registration_number) the moment this ran against a real
    // Supabase project.
    const fetchFunderProfile = async () => {
      const { data } = await supabase.from('funder_profiles').select('*');
      if (data && data.length > 0) {
        setActiveFunder(fromFunderProfileRow(data[0]));
      }
    };
    fetchFunderProfile();

    const handleUpdate = () => {
      loadDatabase();
    };
    window.addEventListener('db_updated', handleUpdate);
    return () => window.removeEventListener('db_updated', handleUpdate);
  }, []);

  const loadDatabase = async () => {
    // Businesses ready
    const { data: listData } = await supabase.from('businesses').select('*');
    setBusinesses(listData || []);

    // Applications -- funding_applications is a real snake_case table;
    // casting the raw row straight to FunderApplication left
    // businessName/businessSnapshot/funderId etc. undefined (the columns
    // are business_name/business_snapshot/funder_id) the moment this ran
    // against a real Supabase project.
    const { data: appData } = await supabase.from('funding_applications').select('*');
    if (appData) {
      setApplications(appData.map(fromApplicationRow));
    }

    // Transactions (funder_transactions.created_at, read below as tx.createdAt)
    const { data: txData } = await supabase.from('funder_transactions').select('*');
    setTransactions((txData || []).map((row: any) => ({ ...row, createdAt: row.created_at })));
  };

  // Seed simulated businesses as funding opportunities if queue empty
  const handleSeedOpportunities = async () => {
    if (isProductionEnv) {
      if (onTriggerNotification) {
        onTriggerNotification('Seeding demo pipeline data is disabled in production.', 'warning');
      }
      return;
    }
    const opportunities = [
      { id: 'b-khayelitsha-coop', name: 'Khayelitsha Farmers Bakery', owner: 'Lulama Siso', location: 'Khayelitsha, Western Cape', registered: true, trustScore: 780, bankAccountOpened: true, established: '2020', monthlyRevenue: 42000, permitStatus: 'approved', coursesFinished: 2 },
      { id: 'b-alex-tuckshop', name: 'Alex Spaza Wholesaler Hub', owner: 'Mogomotsi Mokone', location: 'Alexandra, Gauteng', registered: true, trustScore: 680, bankAccountOpened: true, established: '2022', monthlyRevenue: 28050, permitStatus: 'pending', coursesFinished: 1 },
      { id: 'b-umla-shisa', name: 'Umlazi Premium Braai Catering', owner: 'Simangele Gumede', location: 'Umlazi, KwaZulu-Natal', registered: false, trustScore: 520, bankAccountOpened: true, established: '2023', monthlyRevenue: 19500, permitStatus: 'none', coursesFinished: 0 },
      { id: 'b-soweto-salon', name: 'Soweto Youth Beauty Hive', owner: 'Lerato Phiri', location: 'Soweto, Gauteng', registered: false, trustScore: 350, bankAccountOpened: false, established: '2024', monthlyRevenue: 8400, permitStatus: 'none', coursesFinished: 0 }
    ];

    for (const opp of opportunities) {
      const existing = businesses.find(item => item.id === opp.id || item.name === opp.name);
      if (!existing) {
        await supabase.from('businesses').insert(opp);
      }
    }

    // Automatically trigger application simulations linked to these businesses to seed the pipeline
    const seedFunderId = activeFunder?.id || 'simulated-funder-id';
    const sampleApps = [
      { id: 'b-khayelitsha-coop', amt: 125000 },
      { id: 'b-alex-tuckshop', amt: 45000 },
      { id: 'b-umla-shisa', amt: 18000 }
    ];

    try {
      for (const sa of sampleApps) {
        await automatedApplicationProcessor.submitApplication(sa.id, seedFunderId, sa.amt);
      }
      if (onTriggerNotification) {
        onTriggerNotification('Township SMME funding pipeline refreshed with pre-vetted credit requests.', 'success');
      }
    } catch (err: any) {
      if (onTriggerNotification) {
        onTriggerNotification(`Failed to seed demo applications: ${err?.message || 'unknown error'}`, 'error');
      }
    }
    loadDatabase();
  };

  const handleTierSelect = (tier: FunderTier) => {
    setSelectedTier(tier);
    // set reasonable defaults relative to selected tier
    let minL = 10000;
    let maxL = 50000;
    let minRate = 12.0;
    let maxRate = 18.0;

    if (tier === FunderTier.BANK) {
      minL = 50000; maxL = 500000; minRate = 10.5; maxRate = 14.0;
    } else if (tier === FunderTier.DFI) {
      minL = 250000; maxL = 3500000; minRate = 7.0; maxRate = 9.5;
    } else if (tier === FunderTier.IMPACT_FUND) {
      minL = 100000; maxL = 1500000; minRate = 8.0; maxRate = 12.5;
    } else if (tier === FunderTier.CORPORATE) {
      minL = 50000; maxL = 1000000; minRate = 5.0; maxRate = 11.0;
    }

    setFormData(prev => ({
      ...prev,
      minLoan: minL,
      maxLoan: maxL,
      minInterestRate: minRate,
      maxInterestRate: maxRate
    }));
    setOnboardStep(2);
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.contactPerson) {
      if (onTriggerNotification) onTriggerNotification('Please populate all required fields.', 'warning');
      return;
    }
    setOnboardStep(3);
  };

  const handleSimulatePayment = async () => {
    if (!selectedTier) return;

    // No real payment gateway is wired up for funder subscriptions (unlike
    // certificates/sponsors elsewhere, which have a real Payfast
    // integration) -- this must never be reachable in production, the
    // same as Seed Ledger Pipelines / simulateDefaultPayment above.
    if (isProductionEnv) {
      if (onTriggerNotification) {
        onTriggerNotification('Funder subscription payment is not yet configured for production -- please contact SMME411 support to finish setting up your organization.', 'warning');
      }
      return;
    }

    const fee = funderTierPricing[selectedTier].annualFee;

    // Create new Funder Profile instance
    const newProfile: FunderProfile = {
      id: `funder-${Date.now()}`,
      name: formData.name,
      tier: selectedTier,
      registrationNumber: formData.registrationNumber,
      ncrRegistration: formData.ncrRegistration || undefined,
      contactPerson: formData.contactPerson,
      email: formData.email,
      phone: formData.phone,
      minLoan: formData.minLoan,
      maxLoan: formData.maxLoan,
      interestRateRange: { min: formData.minInterestRate, max: formData.maxInterestRate },
      termRange: { min: formData.minTerm, max: formData.maxTerm },
      preferredSectors: formData.preferredSectors,
      preferredLocations: formData.preferredLocations,
      kycStatus: 'verified',
      agreementSigned: true,
      subscriptionActive: true,
      subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      applicationsReceived: 0,
      applicationsApproved: 0,
      totalDisbursed: 0,
      defaultRate: 3.5, // stable baseline historical SMME rate
      avgResponseTime: 4.5,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Funder onboarding writes (funder_profiles/funder_transactions) are
    // admin-gated server-side for now -- see the comment on saveFunder in
    // ApplicationProcessor.ts. A signed-in non-admin user hits a 403 here;
    // surface that honestly instead of leaving an unhandled rejection.
    try {
      await automatedApplicationProcessor.saveFunder(newProfile);
      await automatedApplicationProcessor.logTransaction({
        id: `tx-${Date.now()}`,
        funderId: newProfile.id,
        amount: fee,
        type: 'subscription',
        description: `Annual subscription fee for ${newProfile.name} (${selectedTier.toUpperCase()})`
      });
    } catch (err: any) {
      if (onTriggerNotification) {
        onTriggerNotification(
          'Funder onboarding currently requires platform admin assistance -- please contact SMME411 support to finish setting up your organization.',
          'warning'
        );
      }
      return;
    }

    setActiveFunder(newProfile);
    setOnboardStep(4);

    if (onTriggerNotification) {
      onTriggerNotification(`Organization subscription paid successfully! Welcome aboard.`, 'success');
    }
  };

  // Process selected application review decision
  const handleReviewAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewApplication) return;

    // Enforce Training Academy courses completion for formal SMMES
    const nameLower = reviewApplication.businessName.toLowerCase();
    const isSpaza = nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || reviewApplication.businessSnapshot?.registrationStatus !== 'registered';
    const coursesFinished = reviewApplication.businessSnapshot?.coursesFinished || 0;

    if (reviewDecision.approved && !isSpaza && coursesFinished < 2) {
      if (onTriggerNotification) {
        onTriggerNotification(`Enrolled Condition Blocked: ${reviewApplication.businessName} has only completed ${coursesFinished}/2 required training academy courses. Cannot approve capital funding!`, 'warning');
      }
      return;
    }

    try {
      if (reviewDecision.approved) {
        await automatedApplicationProcessor.processApplication(reviewApplication.id, {
          approved: true,
          approvedAmount: reviewDecision.approvedAmount,
          approvedRate: reviewDecision.approvedRate,
          approvedTerm: reviewDecision.approvedTerm
        });
        if (onTriggerNotification) {
          onTriggerNotification(`Application approved for ${reviewApplication.businessName}. Generate a disbursement batch from the pipeline to actually pay it out.`, 'success');
        }
      } else {
        await automatedApplicationProcessor.processApplication(reviewApplication.id, {
          approved: false,
          rejectionReason: reviewDecision.rejectionReason
        });
        if (onTriggerNotification) {
          onTriggerNotification(`Decision updated. Application for ${reviewApplication.businessName} declined.`, 'warning');
        }
      }
      setReviewApplication(null);
      loadDatabase();
    } catch (err: any) {
      if (onTriggerNotification) onTriggerNotification(`Error: ${err.message}`, 'error');
    }
  };

  // Generates and downloads the real bulk-EFT batch file for an approved
  // application. Nothing is credited yet -- that only happens once the
  // real bank reference from actually running this batch is entered below.
  const handleGenerateBatch = async (app: FunderApplication) => {
    setDisbursementBusy(true);
    try {
      const { blob, disbursementId, filename } = await automatedApplicationProcessor.requestDisbursementBatch(app.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      setDisbursingApp(app);
      setPendingDisbursementId(disbursementId);
      setBankReferenceInput('');
      if (onTriggerNotification) {
        onTriggerNotification(`Batch file downloaded for ${app.businessName}. Run it through your bank, then confirm below with the real reference it gives back.`, 'info');
      }
    } catch (err: any) {
      if (onTriggerNotification) onTriggerNotification(`Could not generate disbursement batch: ${err.message}`, 'error');
    } finally {
      setDisbursementBusy(false);
    }
  };

  const handleConfirmDisbursement = async () => {
    if (!pendingDisbursementId || !bankReferenceInput.trim()) return;
    setDisbursementBusy(true);
    try {
      const result = await automatedApplicationProcessor.confirmDisbursement(pendingDisbursementId, bankReferenceInput.trim());
      if (result.success) {
        if (onTriggerNotification) {
          onTriggerNotification(`Disbursement confirmed for ${disbursingApp?.businessName}: R${(result.amount || 0).toLocaleString()} recorded as paid (bank ref: ${bankReferenceInput.trim()}).`, 'success');
        }
        setDisbursingApp(null);
        setPendingDisbursementId(null);
        setBankReferenceInput('');
        loadDatabase();
      } else if (onTriggerNotification) {
        onTriggerNotification(`Could not confirm disbursement: ${result.error}`, 'error');
      }
    } finally {
      setDisbursementBusy(false);
    }
  };

  const handleOpenReview = (app: FunderApplication) => {
    setReviewApplication(app);
    const nameLower = app.businessName.toLowerCase();
    const isSpaza = nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || app.businessSnapshot?.registrationStatus !== 'registered';
    const coursesFinished = app.businessSnapshot?.coursesFinished || 0;
    const isAcademyIncomplete = !isSpaza && coursesFinished < 2;

    // Highly tailored parameters for Spazas (informal, flexible, lower amount thresholds) vs Formal Small Business
    const approvedAmount = isSpaza ? Math.min(app.amount, 15000) : app.amount;
    const approvedRate = isSpaza ? 4.5 : (app.interestRate || (activeFunder?.interestRateRange.min || 10));
    const approvedTerm = isSpaza ? 3 : (app.termMonths || 12);

    setReviewDecision({
      approved: !isAcademyIncomplete,
      approvedAmount,
      approvedRate,
      approvedTerm,
      rejectionReason: isAcademyIncomplete
        ? `Mandatory onboarding requirement failed: SMME has only completed ${coursesFinished}/2 training academy courses.`
        : isSpaza
          ? 'Spaza shop POS micro-ledger margins do not support standard weekly restocks.'
          : 'Does not satisfy our target SMME formal risk margin criteria.'
    });
  };

  // Overwrites the REAL applicant business's real coursesFinished count in
  // the shared businesses table -- the same class of issue as Seed Ledger
  // Pipelines and simulateDefaultPayment, just reached from inside the
  // review panel instead of the header toolbar.
  const handleToggleAcademyCompletion = async () => {
    if (isProductionEnv || !reviewApplication) return;
    const nameLower = reviewApplication.businessName.toLowerCase();
    const isSpaza = nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || reviewApplication.businessSnapshot?.registrationStatus !== 'registered';
    const coursesFinished = reviewApplication.businessSnapshot?.coursesFinished || 0;
    const targetCompleted = coursesFinished >= 2 ? 1 : 2;
    try {
      await supabase.from('businesses').update({ coursesFinished: targetCompleted }).eq('id', reviewApplication.businessId);
      setReviewApplication({
        ...reviewApplication,
        businessSnapshot: {
          ...reviewApplication.businessSnapshot,
          coursesFinished: targetCompleted
        }
      });
      const isAcademyIncomplete = !isSpaza && targetCompleted < 2;
      setReviewDecision(prev => ({
        ...prev,
        approved: !isAcademyIncomplete,
        rejectionReason: isAcademyIncomplete
          ? `Mandatory onboarding requirement failed: SMME has only completed ${targetCompleted}/2 training academy courses.`
          : 'Does not satisfy our target SMME formal risk margin criteria.'
      }));

      if (onTriggerNotification) {
        onTriggerNotification(`Academy completion status updated to ${targetCompleted}/2 modules!`, 'success');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const simulateDefaultPayment = async (applicationId: string) => {
    // Overwrites a REAL loan's remaining balance and due date with fixed
    // fake values to demo the overdue-default UI -- this must never be
    // reachable in production, the same as Seed Ledger Pipelines above.
    if (isProductionEnv) {
      if (onTriggerNotification) {
        onTriggerNotification('Simulating loan defaults is disabled in production.', 'warning');
      }
      return;
    }
    // Simulates an SMME missing their prompt repayment timeline
    await supabase
      .from('funding_applications')
      .update({
        status: 'disbursed',
        totalRemaining: 24000,
        nextPaymentDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 5 days overdue
      })
      .eq('id', applicationId);
    loadDatabase();
    if (onTriggerNotification) {
      onTriggerNotification('Mock scenario: Simulated repayment failure triggered. Overdue alerts active.', 'info');
    }
  };

  // Filter application pipeline
  const filteredApps = applications.filter(app => {
    // Match trust score ranges
    const score = app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE;
    if (score < filters.minScore) return false;

    // Filter by capital size
    if (filters.loanSizeRange !== 'all') {
      const amt = app.amount;
      if (filters.loanSizeRange === 'small' && amt > 30000) return false;
      if (filters.loanSizeRange === 'medium' && (amt < 30000 || amt > 100000)) return false;
      if (filters.loanSizeRange === 'large' && amt < 100000) return false;
    }

    // Enhance and refine: Filter by channel (Township Spaza vs Formal Small Business)
    if (channelFilter !== 'all') {
      const nameLower = app.businessName.toLowerCase();
      const isSpaza = nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || app.businessSnapshot?.registrationStatus !== 'registered';
      if (channelFilter === 'spaza' && !isSpaza) return false;
      if (channelFilter === 'smme' && isSpaza) return false;
    }

    return true;
  });

  // Derived statistics metrics
  const activeLoans = applications.filter(app => app.status === 'disbursed');
  const outstandingSum = activeLoans.reduce((sum, app) => sum + (app.totalRemaining || app.amount), 0);
  const totalRepaidSum = transactions.filter(t => t.type === 'success_fee').reduce((sum, t) => sum + t.amount, 0); // proxy success revenues

  // Checking overdue (at risk) loans
  const atRiskLoans = activeLoans.filter(app => {
    if (!app.nextPaymentDate) return false;
    return new Date(app.nextPaymentDate).getTime() < Date.now();
  });

  const currentTrustScoreForReview = reviewApplication
    ? businesses.find((b: any) => b.id === reviewApplication.businessId)?.trust_score
    : undefined;

  return (
    <>
      {showChrome && <Header />}
      <div className="space-y-6 max-w-7xl mx-auto px-4 py-2" id="funder-ecosystem-refinement">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full mb-4 border-b border-slate-900 pb-4">
        <BackButton showClose showHome id="funder-back-btn" />
      </div>

      {/* PERSPECTIVE MANAGER BAR */}
      <Card radius="2xl" padding="sm" className="flex flex-col md:flex-row justify-between items-center gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-slate-100 text-sm">Institutional Funder Portal</h2>
            <p className="text-xxs text-slate-400">Manage CIPC authenticated business portfolios and automated underwriting assets</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeFunder ? (
            <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-1.5 rounded-xl border border-slate-800 text-xxs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-slate-400">Active Funder:</span>
              <strong className="text-slate-100 font-mono">{activeFunder.name}</strong>
              <button
                onClick={() => {
                  setActiveFunder(null);
                  setOnboardStep(1);
                  if (onTriggerNotification) onTriggerNotification('Switched into onboarding perspective.', 'info');
                }}
                className="text-blue-400 hover:text-blue-300 ml-1 underline decoration-dotted capitalize cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <span className="text-xxs text-pink-400 block px-3 py-1 bg-pink-500/5 rounded-lg border border-pink-500/10 uppercase tracking-wider font-extrabold">
              Registration Pipeline Active
            </span>
          )}

          {!isProductionEnv && (
            <button
              onClick={handleSeedOpportunities}
              className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-900 text-blue-400 hover:text-blue-300 font-mono border border-slate-800 hover:border-slate-700 px-3 py-1.5 rounded-xl text-xxs transition-all cursor-pointer"
              title="Development/demo only -- writes simulated records to the shared database"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Seed Demo Pipeline (Dev Only)
            </button>
          )}
        </div>
      </Card>

      {/* PERSPECTIVE A: ONBOARDING ENGINE */}
      {!activeFunder && (
        <OnboardingWizard
          onboardStep={onboardStep}
          setOnboardStep={setOnboardStep}
          pricingPlans={pricingPlans}
          selectedTier={selectedTier}
          handleTierSelect={handleTierSelect}
          formData={formData}
          setFormData={setFormData}
          handleProfileSubmit={handleProfileSubmit}
          selectedChannel={selectedChannel}
          setSelectedChannel={setSelectedChannel}
          handleSimulatePayment={handleSimulatePayment}
          isProductionEnv={isProductionEnv}
        />
      )}

      {/* PERSPECTIVE B: COMPREHENSIVE CONTROL DASHBOARD */}
      {activeFunder && (
        <div className="space-y-6">

          <DashboardStatsBar
            pendingCount={filteredApps.filter(a => a.status === 'pending').length}
            outstandingSum={outstandingSum}
            activeLoanCount={activeLoans.length}
            totalRepaidSum={totalRepaidSum}
          />

          {/* DUAL CORE CONTROLLER: PIPELINE vs PORTFOLIO MAP */}
          <Card radius="3xl" padding="none" className="shadow-xl" id="funder-portal-tabs-system">

            <DashboardTabsBar
              dashboardTab={dashboardTab}
              setDashboardTab={setDashboardTab}
              pendingCount={filteredApps.filter(a => a.status === 'pending').length}
              activeLoanCount={activeLoans.length}
              transactionCount={transactions.length}
              portfolioLocked={portfolioLocked}
              transactingLocked={transactingLocked}
              filters={filters}
              setFilters={setFilters}
            />

            <div className="p-6">

              {dashboardTab === 'pipeline' && (
                <PipelineTab
                  applications={applications}
                  filteredPendingApps={filteredApps.filter(a => a.status === 'pending')}
                  channelFilter={channelFilter}
                  setChannelFilter={setChannelFilter}
                  isProductionEnv={isProductionEnv}
                  disbursementBusy={disbursementBusy}
                  onGenerateBatch={handleGenerateBatch}
                  onOpenReview={handleOpenReview}
                  disbursingApp={disbursingApp}
                  bankReferenceInput={bankReferenceInput}
                  setBankReferenceInput={setBankReferenceInput}
                  onCancelDisbursement={() => { setDisbursingApp(null); setPendingDisbursementId(null); }}
                  onConfirmDisbursement={handleConfirmDisbursement}
                  reviewApplication={reviewApplication}
                  reviewDecision={reviewDecision}
                  setReviewDecision={setReviewDecision}
                  currentTrustScoreForReview={currentTrustScoreForReview}
                  onCloseReview={() => setReviewApplication(null)}
                  onSubmitReview={handleReviewAction}
                  onToggleAcademyCompletion={handleToggleAcademyCompletion}
                />
              )}

              {dashboardTab === 'portfolio' && (
                <PortfolioTab
                  portfolioLocked={portfolioLocked}
                  activeLoans={activeLoans}
                  atRiskLoans={atRiskLoans}
                  isProductionEnv={isProductionEnv}
                  onSimulateDefault={simulateDefaultPayment}
                  onTriggerNotification={onTriggerNotification}
                />
              )}

              {dashboardTab === 'transacting' && (
                <TransactingTab transactingLocked={transactingLocked} transactions={transactions} />
              )}

            </div>
          </Card>

        </div>
      )}

    </div>
      {showChrome && <Footer />}
    </>
  );
}
