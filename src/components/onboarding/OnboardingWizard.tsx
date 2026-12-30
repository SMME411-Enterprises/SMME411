// src/components/onboarding/OnboardingWizard.tsx
import React, { useState, useEffect } from 'react';
import { StatusBadge } from '../ui/StatusBadge';
import {
  CheckCircle,
  Circle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Award,
  Shield,
  Building,
  User,
  FileCheck,
  TrendingUp,
  LogIn,
  UserPlus,
  LogOut,
  UserCheck,
  Sparkles,
  Lock,
  ShieldCheck,
  HelpCircle,
  Database,
  Banknote,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  MapPin,
  Briefcase,
  MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import BackButton from '../ui/BackButton';
import { useAuth } from '../../lib/AuthContext';
import AuthModal from '../AuthModal';
import { GoogleOAuthButton } from '../auth/GoogleOAuthButton';
import PathSelection from './PathSelection';
import { api } from '../../lib/api/APIClient';
import { EventTracker } from '../../lib/intelligence/event-tracker';

const Progress = ({ value, className = '' }: { value: number; className?: string }) => (
  <div className={`w-full bg-slate-800 rounded-full h-2.5 overflow-hidden ${className}`}>
    <div 
      className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full transition-all duration-300" 
      style={{ width: `${value}%` }}
    />
  </div>
);

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  order: number;
}

const DEFAULT_STEPS: OnboardingStep[] = [
  { id: 'profile', title: 'Business Profile', description: 'Basic business details, sector & location', status: 'in_progress', order: 1 },
  { id: 'cipc', title: 'CIPC Registration', description: 'Cross-reference CIPC enterprise registry', status: 'pending', order: 2 },
  { id: 'sars', title: 'SARS Tax Clearance', description: 'Verify SARS Tax Pin & active compliance', status: 'pending', order: 3 },
  { id: 'identity', title: 'RSA Owner ID Check', description: 'Verify South African Smart ID / DHA record', status: 'pending', order: 4 },
  { id: 'banking', title: 'Bank Account Sync', description: 'Link verified commercial banking account', status: 'pending', order: 5 },
  { id: 'passport', title: 'Business Passport & DNA', description: 'Generate signed passport & database migration', status: 'pending', order: 6 },
];

// Type-of-business options scoped to the owner type chosen on the
// PathSelection gate below -- a spaza owner and a registered SMME owner
// run genuinely different kinds of business, so the previous single
// 5-option list (a mix of both) didn't actually mean anything for either
// group. Values are free text in businesses.industry, not an enum, so
// these are a curated starting set, not an exhaustive one.
const SECTOR_OPTIONS: Record<'spaza' | 'small_business', string[]> = {
  spaza: [
    'Retail / Spaza Shop',
    'Street Vendor / Informal Trader',
    'Shisanyama / Food & Beverage Stall',
    'Hair & Beauty (Informal)',
    'Other Informal Trade',
  ],
  small_business: [
    'Manufacturing & Crafts',
    'ICT & Digital Services',
    'Agriculture & Food Production',
    'Logistics & Transport',
    'Professional & Business Services',
    'Construction & Trades',
    'Cooperative',
    'Other Registered Business',
  ],
};

export function OnboardingWizard() {
  const { user, logout } = useAuth();
  const [steps, setSteps] = useState<OnboardingStep[]>(DEFAULT_STEPS);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  // Resolved from the caller's own business record once signed in (see
  // GET /api/onboarding/business) -- previously hardcoded to a single
  // shared demo business id, so every visitor's CIPC/SARS/ID/bank
  // submissions overwrote the same Supabase row.
  const [businessId, setBusinessId] = useState<string | null>(null);

  // Auth Modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('signup');
  const [notification, setNotification] = useState<string | null>(null);

  // Form State -- left blank rather than pre-filled with realistic-looking
  // fake identity data (a real CIPC/SARS/ID/bank number format), which a
  // hurried user could previously submit unedited as if it were their own.
  const [formData, setFormData] = useState({
    businessName: '',
    businessType: '' as '' | 'spaza' | 'small_business',
    sector: '',
    province: 'Western Cape',
    city: '',
    ownerName: '',
    email: '',
    phone: '',
    cipcNumber: '',
    sarsPin: '',
    idNumber: '',
    bankName: '',
    accountNumber: '',
    accountHolder: '',
    branchCode: '',
    accountType: 'business'
  });

  // Verification Results & Logs
  const [verifyingCipc, setVerifyingCipc] = useState(false);
  const [cipcResult, setCipcResult] = useState<any>(null);

  const [verifyingSars, setVerifyingSars] = useState(false);
  const [sarsResult, setSarsResult] = useState<any>(null);

  const [verifyingId, setVerifyingId] = useState(false);
  const [idResult, setIdResult] = useState<any>(null);

  const [verifyingBank, setVerifyingBank] = useState(false);
  const [bankResult, setBankResult] = useState<any>(null);

  const [auditLogs, setAuditLogs] = useState<string[]>([]);
  const [migrationStatus, setMigrationStatus] = useState<any>(null);

  // Resolve (or create) the signed-in user's own business, then load its
  // steps. Both require a real session -- while signed out, the wizard
  // still renders (with the "Sign Up or Log In" banner) but can't save
  // anything, matching the backend's requireAuthenticatedUser gate.
  useEffect(() => {
    let isMounted = true;
    if (!user) {
      setBusinessId(null);
      return;
    }

    async function loadBusinessAndSteps() {
      try {
        const bizData = await api.get<{ success: boolean; business?: { id: string; business_name?: string; business_type?: string; industry?: string; location?: string } }>('/onboarding/business');
        if (!isMounted || !bizData.success || !bizData.business) return;
        setBusinessId(bizData.business.id);
        const loadedBusinessType: '' | 'spaza' | 'small_business' =
          bizData.business!.business_type === 'small_business' ? 'small_business' :
          bizData.business!.business_type === 'spaza' ? 'spaza' : '';
        setFormData(prev => ({
          ...prev,
          ownerName: prev.ownerName || user?.name || '',
          email: prev.email || user?.email || '',
          phone: prev.phone || user?.phone || '',
          businessName: prev.businessName || bizData.business!.business_name || '',
          businessType: prev.businessType || loadedBusinessType,
          sector: prev.sector || bizData.business!.industry || ''
        }));

        const stepsData = await api.get<{ success: boolean; steps?: typeof DEFAULT_STEPS }>(`/onboarding/steps?businessId=${bizData.business.id}`);
        if (isMounted && stepsData.success && stepsData.steps) {
          setSteps(stepsData.steps);
        }
      } catch (err) {
        console.warn('Could not load onboarding business/steps from API, using local defaults.');
      }
    }
    loadBusinessAndSteps();
    return () => { isMounted = false; };
  }, [user?.id]);

  const step = steps[currentStep] || DEFAULT_STEPS[currentStep] || DEFAULT_STEPS[0];
  const completedCount = steps.filter(s => s.status === 'completed').length;
  const progress = steps.length > 0 ? (completedCount / steps.length) * 100 : 0;

  // Every entrepreneur must say which kind of business they're registering
  // before anything else -- this used to be an optional "Path Selection"
  // mode sitting next to two other registration UIs (this wizard's own
  // Profile step, and a separate incomplete "Unified Form"), so most
  // people never saw it and the Profile step's sector field had no real
  // meaning (one fixed list mixing spaza and formal-business categories).
  // Making it the mandatory first screen also doubles as the entry point
  // for non-business stakeholders (funders, territory agents, suppliers),
  // via PathSelection's own "Stakeholder" tab.
  const needsPathSelection = !formData.businessType;

  const handleSelectBusinessType = (path: 'spaza' | 'small_business') => {
    setFormData(prev => ({
      ...prev,
      businessType: path,
      // Keep an already-chosen sector if it's still valid for the new
      // type (e.g. loaded from a saved profile); otherwise default to
      // that type's first option rather than leaving it blank.
      sector: SECTOR_OPTIONS[path].includes(prev.sector) ? prev.sector : SECTOR_OPTIONS[path][0]
    }));
    markStepComplete('profile', { businessType: path });
  };

  const getStepIcon = (id: string) => {
    switch (id) {
      case 'profile': return Building;
      case 'cipc': return Shield;
      case 'sars': return FileCheck;
      case 'identity': return User;
      case 'banking': return Banknote;
      case 'passport': return Award;
      default: return Circle;
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // 1. CIPC Verification Handler
  const runCipcCheck = async () => {
    if (!user || !businessId) {
      setNotification('Please sign in first to verify and save your CIPC registration.');
      return;
    }
    if (!formData.cipcNumber) {
      setNotification('Please enter a CIPC registration number');
      return;
    }
    setVerifyingCipc(true);
    setAuditLogs(prev => [...prev, `[CIPC] Initiating live registry lookup for ${formData.cipcNumber}...`]);

    try {
      const data = await api.post<any>('/verification/verify/manual', {
        businessId,
        type: 'CIPC',
        value: formData.cipcNumber,
        documentUrl: '/documents/CIPC_COR14.3.pdf'
      });
      setVerifyingCipc(false);

      if (data.success) {
        setCipcResult(data);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        markStepComplete('cipc');
        setNotification('✅ CIPC Enterprise verified! +40 Trust Points awarded');
      } else {
        setNotification(`❌ CIPC verification error: ${data.error || 'Check failed'}`);
      }
    } catch (err: any) {
      setVerifyingCipc(false);
      setNotification(`❌ CIPC connection error: ${err.message}`);
    }
  };

  // 2. SARS Verification Handler
  const runSarsCheck = async () => {
    if (!user || !businessId) {
      setNotification('Please sign in first to verify and save your SARS tax clearance.');
      return;
    }
    if (!formData.sarsPin) {
      setNotification('Please enter a 10-digit SARS Tax Reference PIN');
      return;
    }
    setVerifyingSars(true);
    setAuditLogs(prev => [...prev, `[SARS] Querying SARS eFiling PIN status for ${formData.sarsPin}...`]);

    try {
      const data = await api.post<any>('/verification/verify/manual', {
        businessId,
        type: 'SARS',
        value: formData.sarsPin,
        documentUrl: '/documents/SARS_Clearance.pdf'
      });
      setVerifyingSars(false);

      if (data.success) {
        setSarsResult(data);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        markStepComplete('sars');
        setNotification('✅ SARS Tax Clearance verified! +35 Trust Points awarded');
      } else {
        setNotification(`❌ SARS error: ${data.error || 'PIN check failed'}`);
      }
    } catch (err: any) {
      setVerifyingSars(false);
      setNotification(`❌ SARS connection error: ${err.message}`);
    }
  };

  // 3. ID Verification Handler
  const runIdCheck = async () => {
    if (!user || !businessId) {
      setNotification('Please sign in first to verify and save your identity.');
      return;
    }
    if (!formData.idNumber || formData.idNumber.length !== 13) {
      setNotification('Please enter a valid 13-digit South African ID number');
      return;
    }
    setVerifyingId(true);
    setAuditLogs(prev => [...prev, `[DHA / Smile ID] Validating South African Smart ID ${formData.idNumber}...`]);

    try {
      const data = await api.post<any>('/verification/verify/manual', {
        businessId,
        type: 'ID',
        value: formData.idNumber
      });
      setVerifyingId(false);

      if (data.success) {
        setIdResult(data);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        markStepComplete('identity');
        setNotification('✅ Owner Identity verified! +40 Trust Points awarded');
      } else {
        setNotification(`❌ ID verification error: ${data.error || 'ID check failed'}`);
      }
    } catch (err: any) {
      setVerifyingId(false);
      setNotification(`❌ ID check connection error: ${err.message}`);
    }
  };

  // 4. Banking Connection Handler
  const runBankCheck = async () => {
    if (!user || !businessId) {
      setNotification('Please sign in first to verify and save your banking details.');
      return;
    }
    if (!formData.accountNumber) {
      setNotification('Please enter a commercial bank account number');
      return;
    }
    setVerifyingBank(true);
    setAuditLogs(prev => [...prev, `[Banking] Verification handshake dispatched to ${formData.bankName}...`]);

    try {
      const data = await api.post<any>('/verification/banking/verify-document', {
        businessId,
        accountHolderName: formData.accountHolder,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        branchCode: formData.branchCode,
        accountType: formData.accountType
      });
      setVerifyingBank(false);

      if (data.success) {
        setBankResult(data);
        if (data.auditTrails) setAuditLogs(prev => [...prev, ...data.auditTrails]);
        markStepComplete('banking');
        setNotification('✅ Bank details submitted and queued for manual review.');
      } else {
        setNotification(`❌ Bank check error: ${data.message || 'Check failed'}`);
      }
    } catch (err: any) {
      setVerifyingBank(false);
      setNotification(`❌ Banking connection error: ${err.message}`);
    }
  };

  // Helper to mark step completed & sync API. extraAnswers merges over the
  // current formData for callers that just updated state a moment ago --
  // formData itself won't reflect that update yet inside this closure.
  const markStepComplete = async (stepId: string, extraAnswers: Record<string, any> = {}) => {
    if (!businessId) return;
    setSteps(prev => prev.map((s, idx) => s.id === stepId ? { ...s, status: 'completed' } : s));

    try {
      await api.post('/onboarding/complete', { businessId, stepId, answers: { ...formData, ...extraAnswers } });
    } catch (err) {
      console.warn(`Failed to persist step "${stepId}" completion:`, err);
    }
  };

  const completeAllAndMigrate = async () => {
    if (!user || !businessId) {
      setNotification('Please sign in first to complete onboarding.');
      return;
    }
    // The step pills allow jumping straight to this last step without
    // going through "Save & Continue" on each prior one, so re-check here
    // rather than trusting that gate alone.
    const missing = [
      !cipcResult?.success && 'CIPC Registration',
      !sarsResult?.success && 'SARS Tax Clearance',
      !idResult?.success && 'Owner ID',
      !bankResult?.success && 'Bank Account'
    ].filter(Boolean);
    if (missing.length > 0) {
      setNotification(`Please complete verification for: ${missing.join(', ')} before finishing onboarding.`);
      return;
    }

    setGenerating(true);
    setAuditLogs(prev => [...prev, `[Database Migration] Executing Supabase 038_onboarding_schema.sql migration check...`]);

    try {
      const migData = await api.post<any>('/onboarding/migrate', { businessId });
      setMigrationStatus(migData);

      await api.post('/onboarding/complete', { businessId, stepId: 'passport', answers: formData });

      // Real event-bus trigger for the 'business_registered' milestone --
      // this used to only ever fire from AutomatedJourneyEngine.runJourney(),
      // which is dead code (confirmed zero real callers, superseded by the
      // real WorkflowEngine run this same /onboarding/complete call just
      // triggered server-side). Firing it here, right where onboarding
      // genuinely completes, gives the Event Bus / AutomatedTimeline its
      // first real production trigger instead of staying fully orphaned.
      // Non-fatal: see EventTracker.track()'s own try/catch around emit().
      EventTracker.trackBusinessRegistered(businessId, { businessName: formData?.businessName }).catch(() => {});

      setSteps(prev => prev.map(s => ({ ...s, status: 'completed' })));
      setNotification('🎉 Onboarding completed & Database Schema Synced!');
    } catch (err: any) {
      setNotification(`❌ Could not complete onboarding: ${err.message || 'Please try again.'}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="pt-4 md:pt-6 pb-16 px-4 max-w-4xl mx-auto space-y-6 text-slate-100 font-sans min-h-screen bg-slate-950">
      
      {/* Header Bar */}
      <div className="flex justify-between items-center">
        <BackButton showHome id="onboarding-back-btn" />
        <div className="flex items-center gap-2">
          <span className="text-xxs font-mono text-slate-500 uppercase tracking-widest font-bold">
            SMME411 ECOSYSTEM ONBOARDING
          </span>
          <StatusBadge label="v3.5 Active" tone="success" size="xs" />
        </div>
      </div>

      {/* AUTHENTICATION HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

        {user ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-2xl shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-100">{user.name || 'Registered Account'}</h3>
                  <span className="text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    {user.role || 'Member'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  setIsAuthModalOpen(true);
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl border border-slate-700 transition cursor-pointer"
              >
                Switch Account
              </button>
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-mono font-bold rounded-xl border border-rose-500/30 flex items-center gap-1.5 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Sign Up or Log In to Save Your Business Passport
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Instant registration with Google or create a dedicated SMME account
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('login');
                    setIsAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-xl border border-slate-700 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Log In</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('signup');
                    setIsAuthModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-950/40"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
              <span className="text-xs text-slate-400 font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                Google Single Sign-On (Zero Configuration)
              </span>
              <div className="w-full sm:w-auto min-w-[220px]">
                <GoogleOAuthButton
                  label="Sign up with Google"
                  onSuccess={(user) => {
                    console.log('Google Auth success:', user);
                  }}
                  redirectTo="/onboarding"
                  className="py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STEP 0 GATE: every entrepreneur picks spaza vs. SMME owner before
          anything else; non-business stakeholders (funders, territory
          agents, suppliers) register via this same screen's "Stakeholder"
          tab instead of hunting for a separate flow. */}
      {needsPathSelection ? (
        <Card className="p-6 bg-slate-900 border-slate-800">
          <PathSelection
            currentPath={formData.businessType || null}
            onSelectPath={handleSelectBusinessType}
            onGoogleSignUp={() => setIsAuthModalOpen(true)}
          />
        </Card>
      ) : (
        <>
          {/* Progress Header */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
            <div className="flex justify-between items-center text-xs font-mono font-bold text-slate-300 mb-2">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                Step {currentStep + 1} of {steps.length}: <span className="text-slate-100 font-sans text-sm">{step.title}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                {Math.round(progress)}% Completed
              </span>
            </div>
            <Progress value={progress} />
          </div>

          {/* Step Pill Buttons */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-800">
            {steps.map((s, i) => {
              const isCompleted = s.status === 'completed';
              const isCurrent = i === currentStep;
              const StepIcon = getStepIcon(s.id);
              
              return (
                <button
                  key={s.id}
                  onClick={() => setCurrentStep(i)}
                  className={`
                    flex-shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer
                    ${isCompleted ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : ''}
                    ${isCurrent ? 'bg-indigo-600 text-white border border-indigo-400/50 shadow-md shadow-indigo-950/50' : ''}
                    ${!isCompleted && !isCurrent ? 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-100' : ''}
                  `}
                >
                  {isCompleted ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <StepIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>{s.title}</span>
                </button>
              );
            })}
          </div>

          {/* MAIN WIZARD CARD */}
          <Card className="p-6 md:p-8 bg-slate-900 border-slate-800 shadow-2xl space-y-6">
            {generating ? (
              <div className="text-center py-12 space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-indigo-400 mx-auto" />
                <h3 className="text-xl font-bold text-slate-100">Migrating Database & Generating Assets</h3>
                <p className="text-slate-400 text-sm max-w-md mx-auto">
                  Running automated schema migration `038_onboarding_schema.sql`, updating Supabase business tables, and creating your SMME Trust Passport...
                </p>
              </div>
            ) : (
              <>
                {/* Step Header */}
                <div className="flex items-start justify-between border-b border-slate-800/80 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-500/15 text-indigo-400 rounded-2xl border border-indigo-500/30">
                      {(() => {
                        const IconComponent = getStepIcon(step.id);
                        return <IconComponent className="w-6 h-6" />;
                      })()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                        {step.title}
                        {step.status === 'completed' && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Verified
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{step.description}</p>
                    </div>
                  </div>

                  <span className="text-xs font-mono text-slate-500">
                    Step {currentStep + 1}/{steps.length}
                  </span>
                </div>

                {/* STEP 1: BUSINESS PROFILE */}
                {step.id === 'profile' && (
                  <div className="space-y-4">
                    {/* Confirms the owner type chosen on the gate screen,
                        with a way back to it if it was picked wrong --
                        clearing businessType re-shows that screen instead
                        of leaving the choice silently stuck. */}
                    <div className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5">
                      <span className="text-xs font-mono text-slate-300">
                        Registering as:{' '}
                        <strong className="text-slate-100">
                          {formData.businessType === 'spaza' ? '🏪 Spaza Shop Owner' : '🏢 SMME Owner'}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, businessType: '' }))}
                        className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                      >
                        Change
                      </button>
                    </div>

                    {/* WhatsApp is the primary way SMME411 reaches a trader --
                        the funding application flow, trust-score updates and
                        certificate-expiry reminders all run over WhatsApp
                        (src/lib/whatsapp/message-processor.ts), and it's the
                        one channel almost every entrepreneur already has,
                        unlike a monitored email inbox. None of that can ever
                        reach someone whose number was never captured, so this
                        step now asks for it up front instead of leaving
                        profiles.phone to a buried post-signup settings panel. */}
                    <div className="flex items-start gap-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2.5">
                      <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-xs text-emerald-300 font-mono">
                        Add your WhatsApp number below -- it's how SMME411 reaches you with funding updates, compliance reminders, and your AI Business Advisor, no app or data required.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Business Name *</label>
                        <input
                          type="text"
                          value={formData.businessName}
                          onChange={(e) => handleInputChange('businessName', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Type of Business *</label>
                        <select
                          value={formData.sector}
                          onChange={(e) => handleInputChange('sector', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        >
                          {SECTOR_OPTIONS[formData.businessType || 'small_business'].map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Province *</label>
                        <select
                          value={formData.province}
                          onChange={(e) => handleInputChange('province', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="Western Cape">Western Cape</option>
                          <option value="Gauteng">Gauteng</option>
                          <option value="KwaZulu-Natal">KwaZulu-Natal</option>
                          <option value="Eastern Cape">Eastern Cape</option>
                          <option value="Free State">Free State</option>
                          <option value="Limpopo">Limpopo</option>
                          <option value="Mpumalanga">Mpumalanga</option>
                          <option value="North West">North West</option>
                          <option value="Northern Cape">Northern Cape</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">City / Township *</label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) => handleInputChange('city', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Owner / Founder Name *</label>
                        <input
                          type="text"
                          value={formData.ownerName}
                          onChange={(e) => handleInputChange('ownerName', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Contact Email *</label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => handleInputChange('email', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1 flex items-center gap-1.5">
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                          WhatsApp Number *
                        </label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          placeholder="e.g. 082 123 4567"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: CIPC VERIFICATION */}
                {step.id === 'cipc' && (
                  <div className="space-y-4">
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-mono font-bold text-slate-300">
                          CIPC Registration Number (Pty / CC / Enterprise ID)
                        </label>
                        <span className="text-[11px] font-mono text-indigo-400">Live CIPC Mirror</span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={formData.cipcNumber}
                          onChange={(e) => handleInputChange('cipcNumber', e.target.value)}
                          placeholder="e.g. 2023/485938/07 or K2026/194828/07"
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={runCipcCheck}
                          disabled={verifyingCipc}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          {verifyingCipc ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Querying CIPC...</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-4 h-4" />
                              <span>Verify with CIPC</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-slate-400">
                        Enter your registered South Africa enterprise number to auto-verify legal status, director profiles, and earn +40 Trust Score points.
                      </p>
                    </div>

                    {cipcResult && (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> CIPC Format Verified
                          </span>
                          <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                            +40 Trust Points
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Registration number {formData.cipcNumber} passed format validation.
                        </p>
                        {cipcResult.auditLogs?.some((l: string) => l.includes('SIMULATION MODE')) && (
                          <p className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                            ⚠️ No live CIPC registry is connected on this deployment -- this confirms the number's format only, not your actual live registration status with CIPC.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 3: SARS TAX CLEARANCE */}
                {step.id === 'sars' && (
                  <div className="space-y-4">
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-mono font-bold text-slate-300">
                          10-Digit SARS Tax Reference PIN
                        </label>
                        <span className="text-[11px] font-mono text-indigo-400">SARS eFiling Portal</span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={formData.sarsPin}
                          onChange={(e) => handleInputChange('sarsPin', e.target.value)}
                          placeholder="e.g. 9847291048"
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={runSarsCheck}
                          disabled={verifyingSars}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          {verifyingSars ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Querying SARS...</span>
                            </>
                          ) : (
                            <>
                              <FileCheck className="w-4 h-4" />
                              <span>Verify Tax PIN</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-slate-400">
                        Cross-checks tax compliance standing via SARS eFiling PIN verification (+35 Trust Points).
                      </p>
                    </div>

                    {sarsResult && (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> SARS PIN Format Verified
                          </span>
                          <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                            +35 Trust Points
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Tax Reference PIN recorded on file and passed format validation.
                        </p>
                        {sarsResult.auditLogs?.some((l: string) => l.includes('SIMULATION MODE')) && (
                          <p className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                            ⚠️ No live SARS eFiling connection is configured on this deployment -- this confirms the PIN's format only, not your actual live tax compliance status.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 4: RSA ID CHECK */}
                {step.id === 'identity' && (
                  <div className="space-y-4">
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-mono font-bold text-slate-300">
                          13-Digit South African ID Number
                        </label>
                        <span className="text-[11px] font-mono text-indigo-400">Format Check</span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          maxLength={13}
                          value={formData.idNumber}
                          onChange={(e) => handleInputChange('idNumber', e.target.value)}
                          placeholder="e.g. 8804125089083"
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={runIdCheck}
                          disabled={verifyingId}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          {verifyingId ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Validating ID...</span>
                            </>
                          ) : (
                            <>
                              <User className="w-4 h-4" />
                              <span>Verify Identity</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-slate-400">
                        ID number format check (Luhn algorithm checksum) (+40 Trust Points).
                      </p>
                    </div>

                    {idResult && (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> ID Format Verified
                          </span>
                          <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                            +40 Trust Points
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          ID number for owner <strong className="text-slate-100">{formData.ownerName}</strong> passed format validation.
                        </p>
                        {idResult.auditLogs?.some((l: string) => l.includes('SIMULATION MODE')) && (
                          <p className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                            ⚠️ No live DHA registry or biometric selfie match is configured on this deployment -- this confirms the ID number's format only, not a real biometric identity match.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 5: BANKING CONNECTION */}
                {step.id === 'banking' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Bank Name *</label>
                        <select
                          value={formData.bankName}
                          onChange={(e) => handleInputChange('bankName', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="Standard Bank South Africa">Standard Bank South Africa</option>
                          <option value="First National Bank (FNB)">First National Bank (FNB)</option>
                          <option value="ABSA Bank">ABSA Bank</option>
                          <option value="Nedbank">Nedbank</option>
                          <option value="Capitec Bank">Capitec Bank</option>
                          <option value="TymeBank">TymeBank</option>
                          <option value="African Bank">African Bank</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Account Holder Name *</label>
                        <input
                          type="text"
                          value={formData.accountHolder}
                          onChange={(e) => handleInputChange('accountHolder', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Account Number *</label>
                        <input
                          type="text"
                          value={formData.accountNumber}
                          onChange={(e) => handleInputChange('accountNumber', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">Branch Code</label>
                        <input
                          type="text"
                          value={formData.branchCode}
                          onChange={(e) => handleInputChange('branchCode', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={runBankCheck}
                        disabled={verifyingBank}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl flex items-center gap-2 transition cursor-pointer"
                      >
                        {verifyingBank ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Connecting Bank...</span>
                          </>
                        ) : (
                          <>
                            <Banknote className="w-4 h-4" />
                            <span>Verify & Connect Bank Account</span>
                          </>
                        )}
                      </button>
                    </div>

                    {bankResult && (
                      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-mono text-amber-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> Bank Details Submitted for Review
                          </span>
                          <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full">
                            Pending Review
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          Account <strong className="text-slate-100">...{formData.accountNumber.slice(-4)}</strong> at {formData.bankName} is queued for manual review; Trust Points are awarded once verified.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 6: BUSINESS PASSPORT & MIGRATION SYNC */}
                {step.id === 'passport' && (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-950 border border-indigo-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-indigo-500/20 pb-4">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold">
                            SOUTH AFRICAN SMME TRUST PASSPORT
                          </span>
                          <h2 className="text-xl font-black text-slate-100">{formData.businessName}</h2>
                          <p className="text-xs text-slate-400 font-mono">{formData.sector} • {formData.province}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-3xl font-black text-emerald-400">
                            {[cipcResult?.success, sarsResult?.success, idResult?.success, bankResult?.success].filter(Boolean).length}/4
                          </span>
                          <span className="text-xs font-mono text-slate-400 block">STEPS VERIFIED</span>
                        </div>
                      </div>

                      {/* Used to hardcode all 4 cards "Verified Active" /
                          "Good Standing" / "DHA Verified" / "Standard Bank"
                          regardless of whether the user had actually
                          completed (or even attempted) each step -- now
                          reflects the real verification result state this
                          wizard already tracks. */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 text-center">
                        <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 font-mono block">CIPC Standing</span>
                          <span className={`text-xs font-bold ${cipcResult?.success ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {cipcResult?.success ? 'Verified Active' : 'Not Yet Verified'}
                          </span>
                        </div>
                        <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 font-mono block">SARS Tax Status</span>
                          <span className={`text-xs font-bold ${sarsResult?.success ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {sarsResult?.success ? 'Good Standing' : 'Not Yet Verified'}
                          </span>
                        </div>
                        <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 font-mono block">Owner Identity</span>
                          <span className={`text-xs font-bold ${idResult?.success ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {idResult?.success ? 'Verified' : 'Not Yet Verified'}
                          </span>
                        </div>
                        <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 font-mono block">Bank Linked</span>
                          <span className={`text-xs font-bold ${bankResult?.success ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {bankResult?.success ? (formData.bankName || 'Linked') : 'Not Yet Linked'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Database Migration Status Box */}
                    {migrationStatus && (
                      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 font-mono text-xs">
                        <div className="flex items-center gap-2 text-indigo-400 font-bold">
                          <Database className="w-4 h-4" />
                          <span>Database Migration Status (`{migrationStatus.migration}`)</span>
                        </div>
                        <div className="text-slate-300 text-[11px] space-y-1">
                          <p>• Verified Tables: {migrationStatus.tablesVerified?.join(', ')}</p>
                          <p>• Schema Columns Added: {migrationStatus.columnsAdded?.join(', ')}</p>
                          <p>• Database Sync: {migrationStatus.dbConnected ? 'Connected (Supabase PostgreSQL)' : 'Active (Local Memory Cache)'}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* REAL-TIME AUDIT LOG FEEDBACK BOX */}
                {auditLogs.length > 0 && (
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                        Verification Pipeline Audit Log
                      </span>
                      <span>{auditLogs.length} events logged</span>
                    </div>

                    <div className="max-h-32 overflow-y-auto space-y-1 font-mono text-[11px] text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                      {auditLogs.map((log, idx) => (
                        <p key={idx} className={log.includes('[DONE]') ? 'text-emerald-400' : 'text-slate-300'}>
                          {log}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* BOTTOM NAVIGATION BUTTONS */}
                <div className="flex justify-between items-center pt-4 border-t border-slate-800/80">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0}
                    className="border-slate-800 text-slate-300 hover:bg-slate-800"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  
                  {currentStep < steps.length - 1 ? (
                    <Button
                      onClick={() => {
                        // Only 'profile' has no independent verification result
                        // to check -- every other step used to let a click
                        // here mark it "Verified" regardless of whether its
                        // CIPC/SARS/ID/bank check had actually succeeded (or
                        // even run at all).
                        const verificationByStep: Record<string, any> = {
                          cipc: cipcResult, sars: sarsResult, identity: idResult, banking: bankResult
                        };
                        const requiredResult = verificationByStep[step.id];
                        if (step.id !== 'profile' && !requiredResult?.success) {
                          setNotification(`Please complete and pass the "${step.title}" verification above before continuing.`);
                          return;
                        }
                        markStepComplete(step.id);
                        // markStepComplete's /onboarding/complete only writes
                        // the businesses table -- the WhatsApp lookup number
                        // lives on profiles.phone, which only PUT
                        // /onboarding/profile writes. Best-effort: a failure
                        // here shouldn't block moving to the next step.
                        if (step.id === 'profile' && formData.phone.trim()) {
                          api.put('/onboarding/profile', { phone: formData.phone.trim() }).catch(() => {});
                        }
                        setCurrentStep(prev => Math.min(steps.length - 1, prev + 1));
                      }}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold"
                    >
                      <span>Save & Continue</span>
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button
                      onClick={completeAllAndMigrate}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold shadow-lg shadow-emerald-950/40"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      <span>Complete Onboarding & Sync DB</span>
                    </Button>
                  )}
                </div>
              </>
            )}
          </Card>
        </>
      )}

      {/* Global Auth Modal Integration */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        authMode={authModalMode}
        setAuthMode={setAuthModalMode}
        triggerNotification={(title, desc) => {
          setNotification(`${title}: ${desc}`);
          setTimeout(() => setNotification(null), 4000);
        }}
      />

      {notification && (
        <div className="fixed bottom-6 right-6 z-[200] bg-slate-900 border border-emerald-500/40 text-emerald-400 text-xs font-mono px-4 py-3 rounded-2xl shadow-2xl animate-fade-in">
          {notification}
        </div>
      )}
    </div>
  );
}

export default OnboardingWizard;

