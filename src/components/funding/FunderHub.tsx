// src/components/funder/FunderHub.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import {
  Shield,
  FileText,
  CreditCard,
  CheckCircle,
  Building2,
  Banknote,
  TrendingUp,
  Sparkles,
  HelpCircle,
  ArrowRight,
  SlidersHorizontal,
  RefreshCw,
  Clock,
  Briefcase,
  AlertTriangle,
  User,
  Activity,
  Layers,
  MapPin,
  Percent,
  ArrowLeft,
  X,
  Lock
} from 'lucide-react';
import { getInvestorTier } from '../../lib/journey/roleProgress';
import { supabase } from '../../lib/db/supabase';
import { FunderTier, FunderProfile, FunderApplication, funderTierPricing } from '../../lib/funders/FunderTypes';
import FundingPipeline from '../dashboard/FundingPipeline';
import FundingPassport from './FundingPassport';
import { automatedApplicationProcessor, fromFunderProfileRow, fromApplicationRow } from '../../lib/funders/ApplicationProcessor';
import { TRUST_SCORE_BASELINE, formatTrustScore, isFundingReady } from '../../lib/score/trustScale';
import { Card } from '../ui/Card';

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

export function FunderHub({ onTriggerNotification, showChrome = true }: FunderHubProps) {
  const navigate = useNavigate();
  // Global Funder Active State
  const [activeFunder, setActiveFunder] = useState<FunderProfile | null>(null);
  
  // Onboarding Wizard steps: 1(Select Tier), 2(Details Form), 3(Subscription Pay), 4(Welcome Success)
  const [onboardStep, setOnboardStep] = useState(1);
  const [selectedTier, setSelectedTier] = useState<FunderTier | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<'card' | 'ozow'>('card');
  
  // Form parameters
  const [formData, setFormData] = useState({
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
  const [dashboardTab, setDashboardTab] = useState<'pipeline' | 'portfolio' | 'transacting'>('pipeline');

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
  const [reviewDecision, setReviewDecision] = useState({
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

  // Pricing plans reference list
  const pricingPlans = [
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

  function ShareIcon(props: any) {
    return <Layers {...props} />;
  }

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
    // If not our funder's application (mocking multitenancy) filter based on size if active
    if (activeFunder) {
      // Allow viewing all to show ecosystem pipeline power
    }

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
        <Card radius="3xl" padding="md" className="space-y-8 shadow-2xl relative lg:p-8">
          
          {/* HEADER HERO */}
          <div className="relative z-10 space-y-2 text-center max-w-2xl mx-auto">
            <h1 className="text-2xl lg:text-3xl font-black text-slate-100 tracking-tight uppercase">Become an SMME411 Funding Partner</h1>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Access pre-screened, credit-underwritten, and compliance-certified South African township enterprises backed by continuous digital ledger histories.
            </p>
          </div>

          {/* STEP INDICATORS */}
          <div className="grid grid-cols-4 max-w-xl mx-auto gap-1 relative z-10">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex flex-col items-center gap-1.5">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                  onboardStep === s 
                    ? 'bg-blue-600 border-2 border-white text-white scale-110 shadow-lg' 
                    : onboardStep > s 
                      ? 'bg-emerald-500 text-slate-950 font-sans' 
                      : 'bg-slate-950 border border-slate-800 text-slate-500'
                }`}>
                  {onboardStep > s ? '✓' : s}
                </div>
                <span className={`text-[9px] font-bold tracking-widest uppercase block ${
                  onboardStep === s ? 'text-blue-400' : 'text-slate-500'
                }`}>
                  {s === 1 ? 'Tier' : s === 2 ? 'Details' : s === 3 ? 'Payment' : 'Access'}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-800/50 pt-3 relative z-10">
            
            {/* STEP 1: SELECT TIER */}
            {onboardStep === 1 && (
              <div className="space-y-6 animate-fade-in">
                <div className="text-center space-y-1">
                  <h2 className="text-base font-bold text-slate-100 uppercase tracking-wide">Select Your Institutional Tier</h2>
                  <p className="text-xxs text-slate-400">Classified under standard SMME411 volume margins & compliance fee splits</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {pricingPlans.map((plan) => {
                    const PlanIcon = plan.icon;
                    return (
                      <button
                        key={plan.tier}
                        onClick={() => handleTierSelect(plan.tier)}
                        className="p-5 bg-slate-950/80 border border-slate-800 hover:border-blue-500/50 rounded-2xl text-left flex flex-col justify-between hover:bg-slate-950 transition-all gap-4 group cursor-pointer"
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <div className="p-2 bg-slate-900 border border-slate-800 group-hover:border-slate-700 text-blue-400 rounded-xl">
                              <PlanIcon className="w-5 h-5" />
                            </div>
                            <span className="text-[9px] font-mono uppercase bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                              {plan.badge}
                            </span>
                          </div>
                          
                          <div>
                            <h3 className="font-extrabold text-xs text-slate-100 group-hover:text-blue-400 transition-colors leading-tight">{plan.name}</h3>
                            <p className="text-[10px] text-slate-500 mt-1 leading-snug">{plan.desc}</p>
                          </div>
                        </div>

                        <div className="border-t border-slate-900 pt-3 mt-1 w-full space-y-1">
                          <div className="flex justify-between items-baseline">
                            <span className="text-[9px] text-slate-500">Target Range:</span>
                            <span className="text-[10px] font-black text-emerald-400 font-mono">{plan.borrowLimit}</span>
                          </div>
                          <div className="flex justify-between items-baseline">
                            <span className="text-[9px] text-slate-500">Annual Fee:</span>
                            <span className="text-[10px] font-mono text-slate-200">R {plan.pricing.annualFee.toLocaleString()}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: DETAILS FORM */}
            {onboardStep === 2 && selectedTier && (
              <form onSubmit={handleProfileSubmit} className="max-w-3xl mx-auto space-y-6 animate-fade-in bg-slate-950 border border-slate-800 p-6 rounded-2xl">
                <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
                  <div>
                    <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider">Organizational Credentials & Lending parameters</h2>
                    <p className="text-xxs text-slate-400">Pre-populate compliance tokens used for standard NCR risk-score cards</p>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setOnboardStep(1)} 
                    className="text-xxs text-slate-400 hover:text-slate-100"
                  >
                    ← Back
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                  
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">Registered Business Name *</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none placeholder-slate-600"
                      placeholder="e.g. township micro capital ltd"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">CIPC Registration Number *</label>
                    <input 
                      type="text" 
                      required
                      value={formData.registrationNumber}
                      onChange={e => setFormData({...formData, registrationNumber: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none placeholder-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">National Credit Regulator ID (NCR) *</label>
                    <input 
                      type="text" 
                      required
                      value={formData.ncrRegistration}
                      onChange={e => setFormData({...formData, ncrRegistration: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none placeholder-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">Managing Officer Full Name *</label>
                    <input 
                      type="text" 
                      required
                      value={formData.contactPerson}
                      onChange={e => setFormData({...formData, contactPerson: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">Official Email Address *</label>
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">Secure Mobile Contact *</label>
                    <input 
                      type="tel" 
                      required
                      value={formData.phone}
                      onChange={e => setFormData({...formData, phone: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none"
                    />
                  </div>

                </div>

                <div className="border-t border-slate-900 pt-5 space-y-4">
                  <h3 className="text-xs font-black text-slate-200 uppercase tracking-wider block">Defined Underwriting Parameters</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-sans">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 block">Min Loan Threshold (R)</label>
                      <input 
                        type="number"
                        value={formData.minLoan}
                        onChange={e => setFormData({...formData, minLoan: Number(e.target.value)})}
                        className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 block">Max loan threshold (r)</label>
                      <input 
                        type="number" 
                        value={formData.maxLoan}
                        onChange={e => setFormData({...formData, maxLoan: Number(e.target.value)})}
                        className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 block">Base interest rate range (%)</label>
                      <div className="flex items-center gap-1">
                        <input 
                          type="number" 
                          step="0.1" 
                          value={formData.minInterestRate}
                          onChange={e => setFormData({...formData, minInterestRate: Number(e.target.value)})}
                          className="w-full bg-slate-900 border border-slate-800 px-2.5 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                        />
                        <span className="text-slate-500 text-xs font-sans">to</span>
                        <input 
                          type="number" 
                          step="0.1" 
                          value={formData.maxInterestRate}
                          onChange={e => setFormData({...formData, maxInterestRate: Number(e.target.value)})}
                          className="w-full bg-slate-900 border border-slate-800 px-2.5 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Continue to Payment Setup
                    <ArrowRight className="w-4 h-4 animate-pulse" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: SUBSCRIPTION PAYMENT */}
            {onboardStep === 3 && selectedTier && (
              <div className="max-w-lg mx-auto space-y-6 animate-fade-in bg-slate-950 border border-slate-800 p-6 rounded-2xl relative">
                <div className="text-center space-y-2">
                  <CreditCard className="w-8 h-8 text-indigo-400 mx-auto animate-bounce" />
                  <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider">Commit Institutional Subscription</h2>
                  {!isProductionEnv && (
                    <p className="text-xxs text-amber-400 font-bold uppercase">Demo mode -- no real payment gateway is connected; nothing is actually charged</p>
                  )}
                </div>

                <Card padding="sm" className="space-y-3 Divide-y divide-slate-800 text-xs font-sans">
                  <div className="flex justify-between pb-2 text-slate-300">
                    <span>Selected Plan:</span>
                    <strong className="text-slate-100">{pricingPlans.find(p => p.tier === selectedTier)?.name}</strong>
                  </div>
                  <div className="flex justify-between py-2 text-slate-300">
                    <span>Base Subscription Cycle:</span>
                    <strong className="text-slate-100">12 Months (Prorated)</strong>
                  </div>
                  <div className="flex justify-between py-2 text-slate-300">
                    <span>Per Application Audit Fee:</span>
                    <strong className="text-slate-100">R {funderTierPricing[selectedTier].perApplicationFee} / check</strong>
                  </div>
                  <div className="flex justify-between py-2 text-slate-300">
                    <span>Success Fee Rate:</span>
                    <strong className="text-slate-100">{(funderTierPricing[selectedTier].successFee * 100).toFixed(1)}% of approval volume</strong>
                  </div>
                  <div className="flex justify-between pt-2.5 items-baseline border-t border-slate-800">
                    <span className="font-extrabold text-slate-100 text-[11px] uppercase">Immediate Due:</span>
                    <strong className="text-lg text-emerald-400 font-mono font-black">
                      R {funderTierPricing[selectedTier].annualFee.toLocaleString()}
                    </strong>
                  </div>
                </Card>

                <div className="space-y-3">
                  <h3 className="text-xxs font-black text-slate-400 uppercase tracking-widest block">Choose Clearing Channel</h3>
                  <div className="grid grid-cols-2 gap-2 text-xxs font-mono">
                    <button
                      onClick={() => setSelectedChannel('card')}
                      className={`p-3 bg-slate-900 rounded-xl flex items-center gap-1.5 text-left ${selectedChannel === 'card' ? 'border border-blue-500/40 text-slate-100' : 'border border-slate-800 hover:border-slate-700 text-slate-400'}`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${selectedChannel === 'card' ? 'bg-blue-500' : 'bg-slate-700'}`}></span>
                      RSA Credit Card
                    </button>
                    <button
                      onClick={() => setSelectedChannel('ozow')}
                      className={`p-3 bg-slate-900 rounded-xl flex items-center gap-1.5 text-left ${selectedChannel === 'ozow' ? 'border border-blue-500/40 text-slate-100' : 'border border-slate-800 hover:border-slate-700 text-slate-400'}`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${selectedChannel === 'ozow' ? 'bg-blue-500' : 'bg-slate-700'}`}></span>
                      Ozow Instant EFT
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleSimulatePayment}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs py-3 rounded-xl transition-all cursor-pointer block text-center"
                >
                  Pay R {funderTierPricing[selectedTier].annualFee.toLocaleString()} & Access Pipeline
                </button>

                <p className="text-[10px] text-slate-500 text-center font-sans">
                  🔐 Over The Air encryption standards active. Access criteria subject to standard compliance checks.
                </p>
              </div>
            )}

          </div>

          <div className="border-t border-slate-800/50 pt-5 mt-5 flex justify-center gap-6 text-slate-500 text-xxs font-mono max-w-lg mx-auto">
            <span>Annual Fee: R5k - R50k</span>
            <span>•</span>
            <span>Application check: R50 - R500</span>
            <span>•</span>
            <span>Success fee rate: 0.5% - 2%</span>
          </div>

        </Card>
      )}

      {/* PERSPECTIVE B: COMPREHENSIVE CONTROL DASHBOARD */}
      {activeFunder && (
        <div className="space-y-6">
          
          {/* TOP CORE STATISTICS PANEL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
            <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Ready Opportunities</span>
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
              </div>
              <strong className="text-2xl text-slate-100 font-black block font-mono">
                {filteredApps.filter(a => a.status === 'pending').length} SMMES
              </strong>
              <span className="text-[10px] text-slate-400 block font-sans">Vetted & pending underwriting</span>
            </Card>

            <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Active Outstanding</span>
                <Banknote className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <strong className="text-2xl text-slate-100 font-black block font-mono">
                R {outstandingSum.toLocaleString()}
              </strong>
              <span className="text-[10px] text-slate-400 block font-sans">Accumulated active capital</span>
            </Card>

            <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">SMME Portfolio Success</span>
                <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <strong className="text-2xl text-slate-100 font-black block font-mono">
                {activeLoans.length} Loans
              </strong>
              <span className="text-[10px] text-slate-400 block font-sans">Disbursed with active schedules</span>
            </Card>

            <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Success Fees Paid</span>
                <Clock className="w-3.5 h-3.5 text-pink-400" />
              </div>
              <strong className="text-2xl text-emerald-400 font-black block font-mono">
                R {totalRepaidSum.toLocaleString()}
              </strong>
              <span className="text-[10px] text-slate-400 block font-sans">Success revenue shares</span>
            </Card>
          </div>

          {/* DUAL CORE CONTROLLER: PIPELINE vs PORTFOLIO MAP */}
          <Card radius="3xl" padding="none" className="shadow-xl" id="funder-portal-tabs-system">
            
            {/* SUBTABS BAR */}
            <div className="border-b border-slate-800/80 bg-slate-950 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex gap-2">
                <button
                  onClick={() => setDashboardTab('pipeline')}
                  className={`text-xxs font-black px-4.5 py-2 rounded-xl uppercase tracking-wider border cursor-pointer transition-all ${
                    dashboardTab === 'pipeline'
                      ? 'bg-blue-600/10 border-blue-600 text-blue-400 shadow-sm'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-400'
                  }`}
                >
                  Verified pipeline ({filteredApps.filter(a => a.status === 'pending').length})
                </button>

                <button
                  onClick={() => !portfolioLocked && setDashboardTab('portfolio')}
                  disabled={portfolioLocked}
                  title={portfolioLocked ? 'Unlocks once you have approved your first application' : undefined}
                  className={`text-xxs font-black px-4.5 py-2 rounded-xl uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                    portfolioLocked
                      ? 'border-slate-800 text-slate-600 cursor-not-allowed opacity-60'
                      : dashboardTab === 'portfolio'
                      ? 'bg-emerald-600/10 border-emerald-600 text-emerald-400 shadow-sm cursor-pointer'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-400 cursor-pointer'
                  }`}
                >
                  {portfolioLocked && <Lock className="w-3 h-3" />}
                  Active SMME Portfolio ({activeLoans.length})
                </button>

                <button
                  onClick={() => !transactingLocked && setDashboardTab('transacting')}
                  disabled={transactingLocked}
                  title={transactingLocked ? 'Unlocks once a real disbursement has been confirmed' : undefined}
                  className={`text-xxs font-black px-4.5 py-2 rounded-xl uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                    transactingLocked
                      ? 'border-slate-800 text-slate-600 cursor-not-allowed opacity-60'
                      : dashboardTab === 'transacting'
                      ? 'bg-indigo-600/10 border-indigo-600 text-indigo-400 shadow-sm cursor-pointer'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-400 cursor-pointer'
                  }`}
                >
                  {transactingLocked && <Lock className="w-3 h-3" />}
                  Fee Transactions ({transactions.length})
                </button>
              </div>

              {dashboardTab === 'pipeline' && (
                <div className="flex flex-wrap items-center gap-2 text-xxs font-sans font-medium text-slate-400">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-black">Filter Queue:</span>
                  
                  <select 
                    value={filters.minScore} 
                    onChange={e => setFilters({...filters, minScore: Number(e.target.value)})}
                    className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg focus:outline-none"
                  >
                    <option value="400">Min Score: 400</option>
                    <option value="600">Min Score: 600 (Silver)</option>
                    <option value="700">Min Score: 700 (Funding Ready)</option>
                  </select>

                  <select 
                    value={filters.loanSizeRange} 
                    onChange={e => setFilters({...filters, loanSizeRange: e.target.value})}
                    className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg focus:outline-none"
                  >
                    <option value="all">Capital Size: Any</option>
                    <option value="small">Under R 30,000</option>
                    <option value="medium">R 30,000 - R 100,000</option>
                    <option value="large">Above R 100,000</option>
                  </select>
                </div>
              )}
            </div>

            <div className="p-6">
              
              {/* TAB 1: VERIFIED PIPELINE */}
              {dashboardTab === 'pipeline' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Specialized Lending Pipelines Section */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <button
                      onClick={() => setChannelFilter('all')}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        channelFilter === 'all'
                          ? 'bg-slate-900 border-slate-700 shadow-lg ring-1 ring-blue-500/20'
                          : 'bg-slate-950 hover:bg-slate-900/50 border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">All Pipelines</span>
                        <span className="font-mono text-xs font-black text-slate-100">
                          {applications.filter(a => a.status === 'pending').length}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-slate-100 text-xs mt-1.5 font-sans">Ecosystem Queue</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">Unified micro-lending and bank-tier expansion applications review matrix.</p>
                    </button>

                    <button
                      onClick={() => setChannelFilter('spaza')}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        channelFilter === 'spaza'
                          ? 'bg-amber-950/25 border-amber-500/50 shadow-lg ring-1 ring-amber-500/20'
                          : 'bg-slate-950 hover:bg-slate-900/50 border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400">🏪 Spaza Restocking</span>
                        <span className="font-mono text-xs font-black text-amber-400">
                          {applications.filter(a => {
                            const nameLower = a.businessName.toLowerCase();
                            const isSpaza = nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || a.businessSnapshot?.registrationStatus !== 'registered';
                            return a.status === 'pending' && isSpaza;
                          }).length}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-slate-100 text-xs mt-1.5 font-sans">Township Spaza Channel</h4>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">Tailored R2k - R15k micro-capital underwritten on alternative POS restock scorecards with 4.5% APR.</p>
                    </button>

                    <button
                      onClick={() => setChannelFilter('smme')}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        channelFilter === 'smme'
                          ? 'bg-blue-950/25 border-blue-500/50 shadow-lg ring-1 ring-blue-500/20'
                          : 'bg-slate-950 hover:bg-slate-900/50 border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">🏢 Formal Growth</span>
                        <span className="font-mono text-xs font-black text-blue-400">
                          {applications.filter(a => {
                            const nameLower = a.businessName.toLowerCase();
                            const isSpaza = nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || a.businessSnapshot?.registrationStatus !== 'registered';
                            return a.status === 'pending' && !isSpaza;
                          }).length}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-slate-100 text-xs mt-1.5 font-sans">SMME Expansion Scheme</h4>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">Pre-qualified CIPC formal businesses claiming R50k - R500k capital under commercial DFI regulations.</p>
                    </button>
                  </div>

                  <div className="mb-6">
                    <FundingPipeline />
                  </div>

                  {filteredApps.filter(a => a.status === 'pending').length === 0 ? (

                    <div className="text-center py-10 space-y-3 bg-slate-950 rounded-2xl border border-slate-800">
                      <HelpCircle className="w-8 h-8 text-slate-600 mx-auto" />
                      <div>
                        <h4 className="text-slate-300 font-bold text-xs uppercase tracking-wide">No pending applications found in region</h4>
                        <p className="text-xxs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                          {isProductionEnv
                            ? 'Your criteria parameters match no outstanding SMME capital pipelines. Try widening your filters.'
                            : 'Your criteria parameters match no outstanding SMME capital pipelines. Use the "Seed Demo Pipeline" button on the top right to instantiate sample applications for testing.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xxs font-sans">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-500 text-[10px] font-black uppercase tracking-wider pb-3">
                            <th className="py-3 px-4">Business & sector</th>
                            <th className="py-3 px-4">trust Score</th>
                            <th className="py-3 px-4 font-mono">Monthly Rev</th>
                            <th className="py-3 px-4 font-mono">Capital Request</th>
                            <th className="py-3 px-4">Operational Age</th>
                            <th className="py-3 px-4">SMME Status</th>
                            <th className="py-3 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {filteredApps.filter(a => a.status === 'pending').map((app) => (
                            <tr key={app.id} className="hover:bg-slate-950/40 text-slate-300 transition-colors">
                              <td className="py-3.5 px-4">
                                <div className="font-extrabold text-slate-100 text-xs flex items-center gap-1.5 flex-wrap">
                                  <span>{app.businessName}</span>
                                  {(() => {
                                    const nLower = app.businessName.toLowerCase();
                                    const isSpaza = nLower.includes('spaza') || nLower.includes('tuckshop') || nLower.includes('trader') || nLower.includes('stall') || app.businessSnapshot?.registrationStatus !== 'registered';
                                    const coursesFinished = app.businessSnapshot?.coursesFinished || 0;
                                    return (
                                      <>
                                        {isSpaza ? (
                                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-sans uppercase">🏪 Spaza</span>
                                        ) : (
                                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-sans uppercase">🏢 Formal SMME</span>
                                        )}
                                        {!isSpaza && (
                                          coursesFinished >= 2 ? (
                                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-sans uppercase">📚 Academy Completed ({coursesFinished}/2)</span>
                                          ) : (
                                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-rose-500/15 text-rose-400 border border-rose-500/35 font-sans uppercase">📚 Academy Incomplete ({coursesFinished}/2)</span>
                                          )
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                                <div className="text-[10px] text-slate-500 mt-0.5 font-mono">{app.businessSnapshot?.registrationStatus === 'registered' ? 'CIPC Ply Ltd' : 'Sole Proprietorship'}</div>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1.5">
                                  <span className={`w-2 h-2 rounded-full ${
                                    isFundingReady(app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE) ? 'bg-emerald-400' : (app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE) >= 500 ? 'bg-indigo-400' : 'bg-amber-500'
                                  }`}></span>
                                  <span className="font-mono text-slate-100 font-extrabold">{formatTrustScore(app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE)}</span>
                                </div>
                                {/* This is a snapshot frozen at submission time (ApplicationSnapshot.ts), not the business's current score -- it can drift from what the trader's own dashboard shows the longer this application sits in the queue. */}
                                <div className="text-[9px] text-slate-600 mt-0.5">as of {new Date(app.createdAt).toLocaleDateString()}</div>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-200">
                                R {(app.businessSnapshot?.monthlyRevenue || 15000).toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 font-mono font-black text-emerald-400">
                                R {app.amount.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4">
                                {app.businessSnapshot?.businessAge || 2} Years
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px]">
                                  {app.status.toUpperCase()}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {app.status === 'approved' ? (
                                  <button
                                    onClick={() => handleGenerateBatch(app)}
                                    disabled={disbursementBusy}
                                    className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-[10px] font-black px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 uppercase disabled:opacity-50"
                                  >
                                    Generate Disbursement Batch
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleOpenReview(app)}
                                    className="bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-[10px] font-black px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 uppercase"
                                  >
                                    Process Underwrite
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* REAL DISBURSEMENT CONFIRMATION PANEL -- appears after a
                      batch file has been generated and downloaded; nothing
                      is credited until a real bank reference is entered
                      here. */}
                  {disbursingApp && (
                    <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-5 space-y-3 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <h4 className="font-black text-slate-100 uppercase tracking-wider text-xs flex items-center gap-2">
                          <Activity className="w-4 h-4 text-emerald-400" />
                          Confirm Real Disbursement: {disbursingApp.businessName}
                        </h4>
                        <button
                          onClick={() => { setDisbursingApp(null); setPendingDisbursementId(null); }}
                          className="text-slate-500 hover:text-slate-100 font-mono text-xs cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        A bulk-EFT batch CSV was downloaded for R {disbursingApp.amount.toLocaleString()}. Run it through your bank's bulk payment portal, then enter the real reference number your bank gives back -- only then does this actually mark the loan disbursed and update funding totals.
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={bankReferenceInput}
                          onChange={(e) => setBankReferenceInput(e.target.value)}
                          placeholder="Real bank confirmation reference (e.g. FNB-EFT-88213421)"
                          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          onClick={handleConfirmDisbursement}
                          disabled={disbursementBusy || !bankReferenceInput.trim()}
                          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-black px-4 py-2 rounded-lg transition-all cursor-pointer uppercase shrink-0"
                        >
                          Confirm Disbursed
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ACTIVE DETAILED UNDERWRITING APPLICATION CONSOLE */}
                  {reviewApplication && (
                    <div className="bg-slate-950 border border-blue-500/20 rounded-2xl p-5 space-y-4 animate-fade-in relative">
                      <div className="border-b border-slate-900 pb-3 flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-blue-400 animate-pulse" />
                          <div>
                            <h4 className="font-black text-slate-100 uppercase tracking-wider">Dynamic Score-Card Valuation: {reviewApplication.businessName}</h4>
                            <p className="text-xxs text-slate-400">Reviewing Snapshot taken on: {new Date(reviewApplication.createdAt).toLocaleString()}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setReviewApplication(null)}
                          className="text-slate-500 hover:text-slate-100 font-mono text-xs cursor-pointer"
                        >
                          [Cancel]
                        </button>
                      </div>

                      <form onSubmit={handleReviewAction} className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-sans">
                        
                        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-3">
                          <h5 className="font-bold text-slate-200 border-b border-slate-800 pb-1 text-center">Locked Telemetry Snapshot</h5>
                          {/* This panel is frozen at the moment the trader submitted (ApplicationSnapshot.ts) -- it can drift from the business's current score the longer an application sits in the review queue, with nothing elsewhere in this panel saying so. */}
                          <div className="text-center text-[9px] text-slate-500">
                            Captured {new Date(reviewApplication.createdAt).toLocaleDateString()} -- not live
                          </div>
                          <div className="space-y-2 font-mono text-xxs">
                            {(() => {
                              const nLower = reviewApplication.businessName.toLowerCase();
                              const isSpaza = nLower.includes('spaza') || nLower.includes('tuckshop') || nLower.includes('trader') || nLower.includes('stall') || reviewApplication.businessSnapshot?.registrationStatus !== 'registered';
                              return (
                                <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl mb-1.5 text-center text-xxs">
                                  <span className="text-slate-500 uppercase font-bold tracking-wider block text-[8px] mb-1">Target Lending Channel</span>
                                  {isSpaza ? (
                                    <strong className="text-amber-400 text-[9px] uppercase">🏪 Township Spaza Reordering</strong>
                                  ) : (
                                    <strong className="text-blue-400 text-[9px] uppercase">🏢 Formal SMME Growth Campaign</strong>
                                  )}
                                </div>
                              );
                            })()}
                            <div className="flex justify-between">
                              <span className="text-slate-500">Trust Score (at submission):</span>
                              <strong className="text-slate-100">{formatTrustScore(reviewApplication.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE)}</strong>
                            </div>
                            {(() => {
                              const currentScore = businesses.find((b: any) => b.id === reviewApplication.businessId)?.trust_score;
                              const snapshotScore = reviewApplication.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE;
                              if (currentScore === undefined || currentScore === null) return null;
                              const delta = Number(currentScore) - snapshotScore;
                              return (
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Trust Score (current):</span>
                                  <strong className={delta === 0 ? 'text-slate-100' : delta > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                    {formatTrustScore(Number(currentScore))} {delta !== 0 && `(${delta > 0 ? '+' : ''}${delta} since submission)`}
                                  </strong>
                                </div>
                              );
                            })()}
                            <div className="flex justify-between">
                              <span className="text-slate-500">Monthly Rev:</span>
                              <strong className="text-slate-100">R {(reviewApplication.businessSnapshot?.monthlyRevenue || 15000).toLocaleString()}</strong>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Compliance Score:</span>
                              <strong className="text-slate-100">{reviewApplication.businessSnapshot?.complianceScore || 15}%</strong>
                            </div>

                            {(() => {
                              const nLower = reviewApplication.businessName.toLowerCase();
                              const isSpaza = nLower.includes('spaza') || nLower.includes('tuckshop') || nLower.includes('trader') || nLower.includes('stall') || reviewApplication.businessSnapshot?.registrationStatus !== 'registered';
                              const coursesFinished = reviewApplication.businessSnapshot?.coursesFinished || 0;
                              return (
                                <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-2">
                                  <div className="flex justify-between items-center text-[10px]">
                                    <span className="text-slate-500">Academy Training:</span>
                                    <strong className={coursesFinished >= 2 ? "text-emerald-400 font-bold" : isSpaza ? "text-yellow-400 font-bold" : "text-rose-400 font-bold"}>
                                      {coursesFinished >= 2 ? "Qualified (✓)" : isSpaza ? "Optional (!)" : "Required (✗)"}
                                    </strong>
                                  </div>
                                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/50 flex justify-between items-center text-left">
                                    <div>
                                      <span className="text-[9px] text-slate-500 block">Course Modules</span>
                                      <strong className="text-[10px] text-slate-200 block font-bold">{coursesFinished} / 2 Done</strong>
                                    </div>
                                    <button
                                      type="button"
                                      id="btn-academy-simulation-toggle"
                                      disabled={isProductionEnv}
                                      title={isProductionEnv ? 'Development/demo only -- overwrites this applicant\'s real academy record' : undefined}
                                      onClick={async () => {
                                        // Overwrites the REAL applicant business's real
                                        // coursesFinished count in the shared businesses
                                        // table -- the same class of issue as Seed Ledger
                                        // Pipelines and simulateDefaultPayment above, just
                                        // reached from inside the review modal instead of
                                        // the header toolbar.
                                        if (isProductionEnv) return;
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
                                      }}
                                      className="px-2 py-0.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 text-slate-300 font-sans text-[8.5px] uppercase tracking-wide font-extrabold rounded-md select-none cursor-pointer"
                                    >
                                      {coursesFinished >= 2 ? "Reset" : "Complete"}
                                    </button>
                                  </div>
                                  {!isSpaza && coursesFinished < 2 && (
                                    <div className="bg-rose-950/10 border border-rose-500/10 p-2 rounded-lg text-rose-400 font-sans text-[9px] select-none leading-normal">
                                      ⚠️ Enforced condition failed: formal SMMES must complete academy courses before funding approval.
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-3">
                          <h5 className="font-bold text-slate-200 border-b border-slate-800 pb-1 text-center font-sans">Verification Matrix Decision</h5>
                          <div className="space-y-2">
                            <div className="flex justify-around">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input 
                                  type="radio" 
                                  checked={reviewDecision.approved} 
                                  onChange={() => setReviewDecision({...reviewDecision, approved: true})}
                                />
                                <span className="font-black text-emerald-400 uppercase">Approve</span>
                              </label>

                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input 
                                  type="radio" 
                                  checked={!reviewDecision.approved} 
                                  onChange={() => setReviewDecision({...reviewDecision, approved: false})}
                                />
                                <span className="font-black text-rose-400 uppercase">Decline</span>
                              </label>
                            </div>

                            {reviewDecision.approved ? (
                              <div className="space-y-2 border-t border-slate-800/50 pt-2 text-[11px] space-y-2">
                                <div className="space-y-1">
                                  <label className="font-bold text-slate-400 block">Approved Capital (R):</label>
                                  <input 
                                    type="number"
                                    value={reviewDecision.approvedAmount}
                                    onChange={e => setReviewDecision({...reviewDecision, approvedAmount: Number(e.target.value)})}
                                    className="w-full bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-lg text-slate-200 font-mono"
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <div className="space-y-1 w-1/2">
                                    <label className="font-bold text-slate-400 block">Rate (%):</label>
                                    <input 
                                      type="number" 
                                      step="0.1" 
                                      value={reviewDecision.approvedRate}
                                      onChange={e => setReviewDecision({...reviewDecision, approvedRate: Number(e.target.value)})}
                                      className="w-full bg-slate-950 border border-slate-800 px-2 rounded-lg text-slate-200 font-mono"
                                    />
                                  </div>
                                  <div className="space-y-1 w-1/2">
                                    <label className="font-bold text-slate-400 block">Term (months):</label>
                                    <input 
                                      type="number" 
                                      value={reviewDecision.approvedTerm}
                                      onChange={e => setReviewDecision({...reviewDecision, approvedTerm: Number(e.target.value)})}
                                      className="w-full bg-slate-950 border border-slate-800 px-2 rounded-lg text-slate-200 font-mono"
                                    />
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1 border-t border-slate-800/50 pt-2 text-[11px]">
                                <label className="font-bold text-slate-400 block">Rejection Reason Directive:</label>
                                <textarea
                                  value={reviewDecision.rejectionReason}
                                  onChange={e => setReviewDecision({...reviewDecision, rejectionReason: e.target.value})}
                                  className="w-full bg-slate-950 border border-slate-800 px-2.5 py-2 rounded-lg text-slate-200 font-sans text-xxs h-16 resize-none focus:outline-none"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col justify-between">
                          <div className="space-y-1.5 text-slate-400 leading-snug">
                            <div className="flex items-center gap-1 font-bold text-slate-200">
                              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                              <span>Automated Guidance</span>
                            </div>
                            <p className="text-[10px] font-sans">
                              SMME scorecard recommendation: 
                              <strong className="text-slate-100 block mt-0.5">
                                {isFundingReady(reviewApplication.businessSnapshot?.trustScore || 0) 
                                  ? '⭐️ Subsidized tier qualifying (7.5% simple APR recommended).' 
                                  : '⚠️ Standard risk bracket tier (12.0% annual recommended).'}
                              </strong>
                            </p>
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full bg-blue-600 hover:bg-blue-500 font-extrabold text-xs py-2 rounded-xl text-white transition-colors cursor-pointer text-center uppercase inline-block font-mono"
                            >
                              Dispatch Decision Now
                            </button>
                          </div>
                        </div>

                      </form>
                    </div>
                  )}

                </div>
              )}

              {/* TAB 2: ACTIVE PORTFOLIO */}
              {dashboardTab === 'portfolio' && portfolioLocked && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3 max-w-md mx-auto">
                  <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5 text-slate-500" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">Portfolio isn't unlocked yet</h3>
                  <p className="text-xs text-slate-400">Approve your first application to see it appear here as an active SMME portfolio account.</p>
                </div>
              )}
              {dashboardTab === 'portfolio' && !portfolioLocked && (
                <div className="space-y-6 animate-fade-in">

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* LEFT PANEL: ACTIVE LOANS LISTING */}
                    <div className="lg:col-span-2 space-y-4">
                      <div className="border-b border-slate-800 pb-2 flex justify-between items-center">
                        <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide">Active Capital Outlays</h4>
                        <span className="text-slate-500 text-xxs font-mono">{activeLoans.length} Active Accounts</span>
                      </div>

                      {activeLoans.length === 0 ? (
                        <div className="text-center py-10 bg-slate-950 border border-slate-800 rounded-2xl">
                          <p className="text-xxs text-slate-500">No active outlays currently running in SMME portfolio.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xxs font-sans text-slate-300">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-500 text-[10px] uppercase font-black tracking-wider pb-2">
                                <th className="py-2 px-3">Business</th>
                                <th className="py-2 px-3 font-mono text-center">Remaining Balance</th>
                                <th className="py-2 px-3 font-mono text-center">Interest</th>
                                <th className="py-2 px-3 text-center">Due date</th>
                                <th className="py-2 px-3 text-right">Repayment Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeLoans.map((loan) => {
                                const isOverdue = loan.nextPaymentDate && new Date(loan.nextPaymentDate).getTime() < Date.now();
                                return (
                                  <tr key={loan.id} className="border-b border-slate-800/40 hover:bg-slate-950/20">
                                    <td className="py-3 px-3">
                                      <div className="font-extrabold text-slate-100 text-xs">{loan.businessName}</div>
                                      <div className="text-[10px] text-slate-500 italic font-sans">Account: {loan.id}</div>
                                    </td>
                                    <td className="py-3 px-3 font-mono font-bold text-slate-200 text-center text-xs">
                                      R {(loan.totalRemaining || loan.amount).toLocaleString()}
                                    </td>
                                    <td className="py-3 px-3 font-mono text-slate-400 text-center">
                                      {loan.funderDecision?.approvedRate || loan.interestRate}%
                                    </td>
                                    <td className="py-3 px-3 font-mono text-slate-300 text-center">
                                      {loan.nextPaymentDate || 'N/A'}
                                    </td>
                                    <td className="py-3 px-3 text-right">
                                      <div className="flex flex-col items-end gap-1.5">
                                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                                          isOverdue 
                                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse' 
                                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                                        }`}>
                                          {isOverdue ? '⚠️ Overdue default' : '✅ Compliant current'}
                                        </span>
                                        
                                        {!isOverdue && !isProductionEnv && (
                                          <button
                                            onClick={() => simulateDefaultPayment(loan.id)}
                                            className="text-[9px] font-bold text-slate-500 hover:text-rose-400 transition-colors"
                                            title="Development/demo only -- overwrites this loan's real balance and due date"
                                          >
                                            [Simulate Due Delay (Dev Only)]
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* RIGHT PANEL: OVERDUE / DEFAULT MITIGATION PROCESS */}
                    <div className="space-y-4">
                      <div className="border-b border-slate-800 pb-2">
                        <h4 className="text-xs font-black text-rose-400 uppercase tracking-wide flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                          Default Risk Overdue Alerts
                        </h4>
                      </div>

                      {atRiskLoans.length === 0 ? (
                        <div className="p-5 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 text-center space-y-1.5">
                          <CheckCircle className="w-6 h-6 text-emerald-400 mx-auto" />
                          <h5 className="font-bold text-slate-200 text-xxs uppercase">All loans inside parameters</h5>
                          <p className="text-[10px] text-slate-500 font-sans">
                            0% default risk triggered this week. Ledger velocities matched SLA repayment parameters seamlessly.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3 font-sans">
                          {atRiskLoans.map((node) => {
                            return (
                              <div key={node.id} className="p-4 bg-slate-950 border border-rose-500/20 rounded-2xl space-y-3 hover:border-rose-500/40 transition-colors">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <strong className="text-slate-100 text-xs block">{node.businessName}</strong>
                                    <span className="text-[9px] font-mono text-slate-500 block mt-0.5">SMME credit rating warning</span>
                                  </div>
                                  <span className="text-xxs font-black text-rose-400 font-mono">
                                    Overdue 5+ Days
                                  </span>
                                </div>

                                <p className="text-[10px] text-slate-400 leading-normal font-sans">
                                  Trust scorecard decreased by -2 penalty points. No field agent has been notified yet -- there is no automated dispatch pipeline for this.
                                </p>

                                <div className="border-t border-slate-900 pt-3 flex justify-between items-center text-xxs font-mono">
                                  <span className="text-slate-500">Overdue Repaying:</span>
                                  <strong className="text-slate-200">R {((node.totalRemaining || node.amount) / 12).toFixed(2)}</strong>
                                </div>

                                <button
                                  type="button"
                                  disabled={isProductionEnv}
                                  title={isProductionEnv ? 'Not live yet -- there is no real field-agent dispatch pipeline behind this button' : undefined}
                                  onClick={() => {
                                    if (isProductionEnv) return;
                                    if (onTriggerNotification) {
                                      onTriggerNotification(`[Simulated] No real dispatch pipeline exists yet -- ${node.businessName} was not actually contacted.`, 'info');
                                    }
                                  }}
                                  className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-rose-400 font-mono py-1.5 rounded-xl text-xxs text-center transition-all cursor-pointer"
                                >
                                  Dispatch Captain Mediation SLA {isProductionEnv ? '(Not Live Yet)' : '(Simulated)'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                  </div>

                </div>
              )}

              {/* TAB 3: FEE TRANSACTIONS */}
              {dashboardTab === 'transacting' && transactingLocked && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3 max-w-md mx-auto">
                  <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5 text-slate-500" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">Fee Transactions isn't unlocked yet</h3>
                  <p className="text-xs text-slate-400">Unlocks once a real disbursement has been confirmed against one of your approved applications.</p>
                </div>
              )}
              {dashboardTab === 'transacting' && !transactingLocked && (
                <div className="space-y-4 animate-fade-in">
                  <div className="border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide">Ecosystem Capital Movements log</h4>
                  </div>

                  {transactions.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-xxs text-slate-500">No registered commission transactions recorded.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 font-mono text-xxs text-slate-400">
                      {transactions.map((tx) => (
                        <div key={tx.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-center gap-1.5">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`w-1.5 h-1.5 rounded-full ${tx.type === 'subscription' ? 'bg-indigo-400' : 'bg-emerald-400'}`}></span>
                              <strong className="text-slate-100 text-xs">{tx.description}</strong>
                            </div>
                            <span className="text-slate-500 text-[10px] block">{new Date(tx.createdAt).toLocaleString()}</span>
                          </div>
                          
                          <div className="text-right">
                            <span className={`text-sm font-black font-mono ${tx.type === 'subscription' ? 'text-indigo-400' : 'text-emerald-400'}`}>
                              -R {tx.amount.toLocaleString()}
                            </span>
                            <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-wider">{tx.type}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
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
