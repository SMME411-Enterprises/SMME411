// src/components/trust/TrustCentre.tsx
import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api/APIClient';
import {
  Shield,
  CheckCircle,
  XCircle,
  Loader2,
  UserCheck,
  Building,
  FileCheck,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  Award,
  TrendingUp,
  Wallet,
  BadgeCheck,
  Crown,
  Gem,
  Clock,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Star,
  Users,
  Globe,
  Lock,
  RefreshCw,
  AlertCircle,
  X,
  Zap
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { FinancialTrustCentre } from '../financial/FinancialTrustCentre';
import { DownloadableBadges } from './DownloadableBadges';
import { EmptyTrustState } from './EmptyTrustState';
import { IdentityVerification } from './IdentityVerification';
import { SARSVerification } from './SARSVerification';
import { CertificationCentre } from '../education/certifications/CertificationCentre';
import { GranularTrustScore } from './GranularTrustScore';
import { VerificationCentre } from '../verification/VerificationCentre';
import { CertificatesWidget } from '../dashboard/widgets/CertificatesWidget';
import { RenewalWorkflow } from '../verification/RenewalWorkflow';
import { BankAccountLinkModal } from '../banking/BankAccountLinkModal';

const TrustGrowthD3Dashboard = React.lazy(() => import('./TrustGrowthD3Dashboard'));

// Maps the real, per-business component_scores object (see
// TrustScoreEngine.ts's TrustScoreComponents -- 7 fixed keys, each 0-100)
// into GranularTrustScore's breakdown list, so the "How Your Score is
// Built" card reflects this business's actual verification state instead
// of its own hardcoded SAMPLE_BREAKDOWN fallback.
const COMPONENT_META: Record<string, { label: string; icon: string; action: string }> = {
  identityVerification: { label: 'Identity Verification', icon: '🪪', action: 'Complete identity verification to raise your score' },
  businessVerification: { label: 'Business Registration (CIPC)', icon: '📄', action: 'Verify your CIPC business registration to raise your score' },
  compliance: { label: 'Compliance (SARS/POPIA)', icon: '📋', action: 'Complete tax and POPIA compliance checks to raise your score' },
  bankingVerification: { label: 'Bank Verified', icon: '🏦', action: 'Link and verify a business bank account to raise your score' },
  fundingReadiness: { label: 'Funding Readiness', icon: '📈', action: 'Complete your funding readiness profile to raise your score' },
  certification: { label: 'Certification Level', icon: '🎓', action: 'Earn a higher certification level to raise your score' },
  platformActivity: { label: 'Platform Activity', icon: '⚡', action: 'Stay active on the platform to raise your score' },
};

function mapComponentsToBreakdown(components: Record<string, number> | undefined | null) {
  if (!components) return undefined;
  const entries = Object.entries(components).filter(([key]) => COMPONENT_META[key]);
  if (entries.length === 0) return undefined;
  return entries.map(([key, points]) => ({
    id: key,
    label: COMPONENT_META[key].label,
    icon: COMPONENT_META[key].icon,
    points: Math.max(0, Math.min(100, Number(points) || 0)),
    maxPoints: 100,
    action: COMPONENT_META[key].action,
  }));
}

interface TrustCentreData {
  progress: {
    currentLevel: number;
    nextLevel: number;
    progressPercentage: number;
    completedSteps: Array<{ step: string; label: string; completed: boolean }>;
    pendingSteps: Array<{ step: string; label: string; action: string }>;
    verificationTimeline: Array<{
      id: string;
      eventType: string;
      description: string;
      eventDate: string;
      level?: number;
    }>;
  };
  verificationStatus: Record<string, { verified: boolean; label: string; icon: string; verifiedAt?: string }>;
  scoreSummary: { overall: number; level: string; components: any };
  passportStatus: { exists: boolean; status: string; trustLevel?: string; isVerified?: boolean };
  certificationStatus: { hasCertificate: boolean; level?: string; issuedAt?: string; expiresAt?: string };
  benefits: Array<{ id: string; name: string; description: string; minTrustLevel: number; icon: string; category: string }>;
  level: number;
  nextLevel: number;
  progressPercentage: number;
}

const LEVEL_ICONS: Record<number, any> = {
  0: UserCheck,
  1: UserCheck,
  2: Building,
  3: CreditCard,
  4: FileCheck,
  5: TrendingUp,
  6: Award,
  7: Shield
};

const LEVEL_COLORS: Record<number, string> = {
  0: 'text-slate-500 bg-slate-100 border-slate-300',
  1: 'text-blue-600 bg-blue-50 border-blue-200',
  2: 'text-indigo-600 bg-indigo-50 border-indigo-200',
  3: 'text-green-600 bg-green-50 border-green-200',
  4: 'text-teal-600 bg-teal-50 border-teal-200',
  5: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  6: 'text-amber-600 bg-amber-50 border-amber-200',
  7: 'text-purple-600 bg-purple-50 border-purple-200'
};

const VERIFICATION_ICONS: Record<string, any> = {
  UserCheck: UserCheck,
  Building: Building,
  FileCheck: FileCheck,
  CreditCard: CreditCard,
  MapPin: MapPin,
  Phone: Phone,
  Mail: Mail,
  Globe: Globe,
  Shield: Shield,
  Wallet: Wallet,
  BadgeCheck: BadgeCheck,
  TrendingUp: TrendingUp,
  Users: Users
};

const AnimatedTrustScore = ({ value }: { value: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    if (start === end) return;

    const duration = 1200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = progress * (2 - progress);
      const current = Math.floor(easedProgress * (end - start) + start);
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  return <>{count}</>;
};

interface TrustCentreProps {
  businessId?: string;
}

export function TrustCentre({ businessId = 'b-gugulethu-trader' }: TrustCentreProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TrustCentreData | null>(null);
  const [expandedTimeline, setExpandedTimeline] = useState(true);
  const [expandedBenefits, setExpandedBenefits] = useState(true);
  const [trustTab, setTrustTab] = useState<'compliance' | 'financial' | 'badges' | 'certifications' | 'growth'>('compliance');
  const [toast, setToast] = useState<{ title: string; desc: string; type: 'success' | 'alert' | 'info' } | null>(null);

  // Renew Now Workflow states
  const [isRenewing, setIsRenewing] = useState(false);
  const [isExpeditedRenewal, setIsExpeditedRenewal] = useState(false);

  // Which pending-step verification flow (identity/CIPC, SARS, bank) is open
  const [verifyStep, setVerifyStep] = useState<string | null>(null);

  useEffect(() => {
    fetchTrustCentre();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchTrustCentre = async () => {
    setLoading(true);
    try {
      const result = await api.get<{ success: boolean; data: any }>('/trust-centre/status');
      if (result.success) {
        setData(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch trust centre:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLevelColor = (level: number) => {
    return LEVEL_COLORS[level] || LEVEL_COLORS[0];
  };

  const getLevelName = (level: number) => {
    const names: Record<number, string> = {
      0: 'Registered User',
      1: 'Identity Verified',
      2: 'Business Verified',
      3: 'Bank Verified',
      4: 'SARS Verified',
      5: 'Funding Ready',
      6: 'SMME411 Certified',
      7: 'Trusted Enterprise'
    };
    return names[level] || `Level ${level}`;
  };

  const getTimelineIcon = (eventType: string) => {
    const icons: Record<string, any> = {
      business_created: Building,
      identity_verified: UserCheck,
      business_verified: Building,
      bank_verified: CreditCard,
      sars_verified: FileCheck,
      address_verified: MapPin,
      phone_verified: Phone,
      email_verified: Mail,
      passport_issued: Wallet,
      funding_ready: TrendingUp,
      badge_issued: BadgeCheck,
      certification_gold: Award,
      certification_platinum: Crown,
      certification_diamond: Gem,
      renewal_due: Clock,
      level_up: Sparkles
    };
    const Icon = icons[eventType] || Clock;
    return <Icon className="w-4 h-4" />;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px]">
        <h1 className="text-3xl font-black text-slate-100 mb-4">Business Trust System</h1>
        <div className="flex items-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <span className="ml-2 text-gray-600">Loading Trust System...</span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-16">
        <h1 className="text-3xl font-black text-slate-100 mb-4">Business Trust System</h1>
        <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900">Trust System Unavailable</h3>
        <p className="text-gray-600 mt-2">Please try again later</p>
      </div>
    );
  }

  const { progress, verificationStatus, scoreSummary, passportStatus, certificationStatus, benefits } = data;

  return (
    <div className="min-h-screen bg-transparent py-2">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-black text-slate-100 flex items-center tracking-tight">
              <Shield className="w-8 h-8 mr-2 text-blue-500" />
              Business Trust System
            </h1>
            <p className="text-slate-400 mt-1 text-sm font-medium">
              Your complete trust and verification dashboard
            </p>
          </div>
          <div className="flex items-center gap-4 self-start md:self-auto">
            <span className="text-xs text-slate-500 font-mono">Last updated: {new Date().toLocaleString()}</span>
            <Button variant="outline" size="sm" onClick={fetchTrustCentre} className="border-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-800">
              <RefreshCw className="w-4 h-4 mr-2 text-blue-400" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800 mb-6 gap-2">
          <button
            onClick={() => setTrustTab('compliance')}
            className={`px-4 py-2.5 text-xs font-mono font-black uppercase border-b-2 transition-all cursor-pointer ${
              trustTab === 'compliance'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            Corporate Compliance
          </button>
          <button
            onClick={() => setTrustTab('financial')}
            className={`px-4 py-2.5 text-xs font-mono font-black uppercase border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              trustTab === 'financial'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            <Wallet className="w-4 h-4" />
            Financial Health & Banking
          </button>
          <button
            onClick={() => setTrustTab('badges')}
            className={`px-4 py-2.5 text-xs font-mono font-black uppercase border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              trustTab === 'badges'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            <BadgeCheck className="w-4 h-4" />
            SMME Trust Badges
          </button>
          <button
            onClick={() => setTrustTab('certifications')}
            className={`px-4 py-2.5 text-xs font-mono font-black uppercase border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              trustTab === 'certifications'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            <Award className="w-4 h-4 text-amber-400" />
            Accreditation & Certifications
          </button>
          <button
            onClick={() => setTrustTab('growth')}
            className={`px-4 py-2.5 text-xs font-mono font-black uppercase border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
              trustTab === 'growth'
                ? 'border-blue-500 text-blue-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-blue-400" />
            Trust Growth (D3 Analytics)
          </button>
        </div>

        {/* Global Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-950 border border-indigo-500 p-4 rounded-xl shadow-2xl flex items-center gap-3 font-mono text-xs max-w-sm animate-fade-in">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Sparkles className="w-4 h-4 animate-spin-slow" />
            </div>
            <div>
              <h5 className="font-extrabold text-slate-100">{toast.title}</h5>
              <p className="text-[10px] text-slate-400 mt-0.5">{toast.desc}</p>
            </div>
          </div>
        )}

        {trustTab === 'growth' && (
          <div className="animate-slide-up w-full">
            <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading Trust Growth D3 Visualizer...</div>}>
              <TrustGrowthD3Dashboard />
            </React.Suspense>
          </div>
        )}
        {trustTab === 'financial' && <FinancialTrustCentre />}
        {trustTab === 'badges' && <DownloadableBadges />}
        {trustTab === 'certifications' && (
          <div className="animate-slide-up w-full">
            <CertificationCentre
              currentLevel={certificationStatus.hasCertificate ? certificationStatus.level : null}
              triggerNotification={(title, desc, type) => {
                setToast({ title, desc, type });
              }}
              onPurchaseSuccess={() => {
                fetchTrustCentre();
              }}
            />
          </div>
        )}
        {trustTab === 'compliance' && (
          <>
            {/* Overall Score Card */}
            <div className="mb-6">
              <GranularTrustScore
                score={scoreSummary.overall}
                level={scoreSummary.level}
                breakdown={mapComponentsToBreakdown(scoreSummary.components)}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left/Middle Column (Verification Status) */}
              <div className="lg:col-span-2 space-y-6">
                <VerificationCentre 
                  verifications={{
                    identity: verificationStatus.identity?.verified || false,
                    business: verificationStatus.business?.verified || false,
                    bank: verificationStatus.bank?.verified || false,
                    tax: verificationStatus.tax?.verified || false,
                    phone: verificationStatus.phone?.verified || false,
                    email: verificationStatus.email?.verified || false,
                    address: verificationStatus.address?.verified || false,
                    trading: verificationStatus.trading?.verified || false,
                    dna: verificationStatus.dna?.verified || false,
                    funding: verificationStatus.funding?.verified || false,
                  }} 
                />

                {/* Passport & Certification */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-5 border-l-4 border-l-indigo-500 bg-slate-900 border border-slate-800">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-black text-slate-100 text-sm flex items-center gap-2">
                        <Wallet className="w-5 h-5 text-indigo-400" />
                        Business Passport
                      </h4>
                      {passportStatus.exists && (
                        <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center">
                          <CheckCircle className="w-3 h-3 mr-1" /> ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                      The verified SMME411 Business Passport serves as an official document verification package ready for shareable tender & grant requests.
                    </p>
                    <div className="flex items-center justify-between p-3 bg-indigo-950/30 border border-indigo-900/30 rounded-xl">
                      <span className="text-xs font-semibold text-indigo-300">Passport Status:</span>
                      <span className="text-xs font-black text-indigo-300 bg-slate-950 px-2.5 py-1 rounded-md border border-indigo-900/40">
                        {passportStatus.status || 'Active'}
                      </span>
                    </div>
                  </Card>

                  <Card className="p-5 border-l-4 border-l-amber-500 bg-slate-900 border border-slate-800">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-black text-slate-100 text-sm flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-400" />
                        SMME Certification
                      </h4>
                      {certificationStatus.hasCertificate && (
                        <span className="text-[10px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          {certificationStatus.level} CERTIFIED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                      Certified enterprises have completed rigorous document audits, verified local bank account linkage, and maintain compliant record-keeping.
                    </p>
                    <div className="flex items-center justify-between p-3 bg-amber-950/30 border border-amber-900/30 rounded-xl">
                      <span className="text-xs font-semibold text-amber-300">Issued On:</span>
                      <span className="text-xs font-bold text-amber-300 font-mono">
                        {certificationStatus.issuedAt ? new Date(certificationStatus.issuedAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    {certificationStatus.expiresAt && (
                      <div className="flex items-center justify-between p-3 bg-amber-950/20 border border-amber-900/20 rounded-xl mt-2">
                        <span className="text-xs font-semibold text-amber-300">Expires On:</span>
                        <span className="text-xs font-bold text-amber-300 font-mono">
                          {new Date(certificationStatus.expiresAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {(() => {
                      if (!certificationStatus.expiresAt) return null;
                      const expiryDate = new Date(certificationStatus.expiresAt);
                      const now = new Date();
                      const diffTime = expiryDate.getTime() - now.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      const isUrgent = diffDays < 7;
                      if (diffDays < 30) {
                        return (
                          <div className={`mt-4 bg-amber-950/20 border ${isUrgent ? 'border-amber-500/50 ring-1 ring-amber-500/30' : 'border-amber-900/40'} p-4 rounded-xl flex flex-col justify-between gap-3 animate-pulse group relative`} id="renew-soon-alert">
                            
                            {/* Security Tooltip */}
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-72 bg-slate-950 border border-emerald-500/30 p-3 rounded-xl text-xxs text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-2xl z-50">
                              <div className="font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-1 font-mono">
                                <Shield className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                                Secured Renewal Gateway
                              </div>
                              <p className="leading-relaxed text-[10px] text-slate-400 font-sans">
                                All renewals are digitally signed and cryptographically validated against official SARS and CIPC live registries. Protected with POPIA-compliant AES-256 encryption.
                              </p>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-950"></div>
                            </div>

                            <div className="flex gap-2.5 items-start text-left">
                              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                              <div>
                                <h4 className="font-extrabold text-amber-400 text-xs uppercase tracking-wider">Renew Soon</h4>
                                <p className="text-slate-300 text-[10px] mt-1 leading-relaxed">
                                  Your certificate is expiring in {diffDays} {diffDays === 1 ? 'day' : 'days'}. Please renew your certificate soon to keep your verified status active.
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-2 w-full">
                              <button
                                type="button"
                                onClick={() => {
                                  if (typeof window !== 'undefined') {
                                    window.location.href = '/?tab=compliance';
                                  }
                                }}
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono font-bold px-3 py-1.5 rounded-lg text-[10px] transition-all whitespace-nowrap text-center cursor-pointer"
                              >
                                Instructions
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsExpeditedRenewal(true);
                                  setIsRenewing(true);
                                }}
                                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black px-3 py-1.5 rounded-lg text-[10px] transition-all whitespace-nowrap text-center cursor-pointer flex items-center justify-center gap-1 shadow-lg shadow-amber-950/30"
                                title="Pre-populates priority audit application form for express 24h SLA review"
                              >
                                <Zap className="w-3.5 h-3.5 text-slate-950 fill-slate-950" />
                                Expedited Renewal
                              </button>
                              <button
                                type="button"
                                id="renew-now-btn"
                                onClick={() => {
                                  setIsExpeditedRenewal(false);
                                  setIsRenewing(true);
                                }}
                                className={`flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold px-3 py-1.5 rounded-lg text-[10px] transition-all whitespace-nowrap text-center cursor-pointer flex items-center justify-center gap-1 shadow-lg ${
                                  isUrgent ? 'animate-pulse ring-2 ring-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.75)] border border-emerald-300 font-extrabold scale-105' : 'shadow-emerald-950/20'
                                }`}
                              >
                                Renew Now
                              </button>
                            </div>

                          </div>
                        );
                      }
                      return null;
                    })()}
                  </Card>
                </div>
              </div>

              {/* Right Column (Benefits, Certificates & Quick Actions) */}
              <div className="space-y-6">
                {/* Relocated Certificates Component */}
                <CertificatesWidget onAction={(action) => {
                  if (typeof window !== 'undefined') {
                    window.location.href = `/?tab=certificates&action=${action}`;
                  }
                }} />

                {/* Trust Benefits */}
                <Card className="p-5 bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between cursor-pointer mb-3" onClick={() => setExpandedBenefits(!expandedBenefits)}>
                    <h4 className="font-black text-slate-100 text-sm flex items-center gap-2">
                      <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                      Unlocked Trust Benefits
                    </h4>
                    <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 ${expandedBenefits ? 'rotate-180' : ''}`} />
                  </div>
                  {expandedBenefits && (
                    <div className="space-y-2.5 mt-2 transition-all">
                      {benefits.map((benefit: any) => {
                        const Icon = VERIFICATION_ICONS[benefit.icon] || Shield;
                        const isUnlocked = benefit.minTrustLevel <= progress.currentLevel;
                        return (
                          <div
                            key={benefit.id}
                            className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                              isUnlocked 
                                ? 'bg-blue-950/20 border-blue-900/30 hover:bg-blue-950/30' 
                                : 'bg-slate-950/40 border-slate-800/40 opacity-50'
                            }`}
                          >
                            <div className={`p-2 rounded-lg mt-0.5 ${
                              isUnlocked ? 'bg-blue-500/10 text-blue-400' : 'bg-slate-800 text-slate-600'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                {benefit.name}
                                {!isUnlocked && <Lock className="w-3 h-3 text-slate-500" />}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">{benefit.description}</p>
                              <p className="text-[10px] font-mono font-bold text-slate-500 mt-1">Requires Level {benefit.minTrustLevel}</p>
                            </div>
                            {isUnlocked && (
                              <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-1" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>

                {/* Quick Actions */}
                <Card className="p-5 bg-slate-900 border border-slate-800">
                  <h4 className="font-black text-slate-100 text-sm mb-3 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    Improve Trust Score
                  </h4>
                  <div className="space-y-2">
                    {progress.pendingSteps && progress.pendingSteps.length > 0 ? (
                      progress.pendingSteps.slice(0, 3).map((step: any) => (
                        <div
                          key={step.step}
                          className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-sm font-medium hover:bg-slate-950/90 transition-all"
                        >
                          <span className="text-slate-300 text-xs font-semibold">{step.label}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (['identity', 'business', 'sars', 'bank'].includes(step.step)) {
                                setVerifyStep(step.step);
                              }
                            }}
                            className="h-7 text-[10px] font-bold text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 border-blue-900/50 px-3 py-1"
                          >
                            {step.action || 'Verify'}
                            <ChevronRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg font-medium">✓ All essential verifications completed!</p>
                    )}
                  </div>
                </Card>
              </div>
            </div>

            {/* Verification Timeline */}
            <Card className="p-6 mt-6 bg-slate-900 border border-slate-800">
              <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpandedTimeline(!expandedTimeline)}>
                <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-slate-400" />
                  Verification Timeline Logs
                </h3>
                <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform duration-300 ${expandedTimeline ? 'rotate-180' : ''}`} />
              </div>
              {expandedTimeline && (
                <div className="mt-6 pl-4 border-l-2 border-slate-800 space-y-6">
                  {progress.verificationTimeline && progress.verificationTimeline.length > 0 ? (
                    progress.verificationTimeline.map((event: any, idx: number) => (
                      <div key={event.id || idx} className="relative">
                        {/* Event Circle Anchor */}
                        <div className={`absolute -left-[25px] top-1.5 p-1 rounded-full border-2 border-slate-900 shadow-sm ${
                          event.eventType?.includes('verified') ? 'bg-emerald-500 text-slate-950' : 'bg-slate-600 text-slate-950'
                        }`}>
                          {getTimelineIcon(event.eventType)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-200 text-sm">{event.description}</p>
                          <p className="text-xs text-slate-500 font-mono mt-1">
                            {new Date(event.eventDate || event.event_date).toLocaleString()}
                          </p>
                          {event.level !== undefined && (
                            <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-2 border ${getLevelColor(event.level)}`}>
                              Level {event.level}: {getLevelName(event.level)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 italic">No timeline events logged yet.</p>
                  )}
                </div>
              )}
            </Card>

            {/* Level Progression Flow */}
            <Card className="p-6 mt-6 overflow-x-auto bg-slate-900 border border-slate-800">
              <h3 className="text-lg font-black text-slate-100 mb-6 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                Your Trust Journey Path
              </h3>
              <div className="flex items-center gap-4 min-w-[900px] pb-2">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((level) => {
                  const isCompleted = level <= progress.currentLevel;
                  const isCurrent = level === progress.currentLevel;
                  const Icon = LEVEL_ICONS[level] || Shield;
                  
                  return (
                    <div key={level} className="flex items-center flex-1">
                      <div
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border flex-1 transition-all ${
                          isCompleted 
                            ? 'bg-emerald-950/25 border-emerald-900/30 text-emerald-300' 
                            : isCurrent 
                              ? 'bg-blue-950/40 border-blue-500 text-blue-200 ring-2 ring-blue-500/20 shadow-sm' 
                              : 'bg-slate-950/40 border-slate-800 text-slate-500'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg ${isCompleted ? 'bg-emerald-500/10 text-emerald-400' : isCurrent ? 'bg-blue-500/10 text-blue-400' : 'bg-slate-800 text-slate-600'}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold truncate leading-tight">{getLevelName(level)}</p>
                          <p className="text-[9px] text-slate-500 font-mono mt-0.5 leading-none">Level {level}</p>
                        </div>
                        {isCompleted && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 ml-auto" />}
                      </div>
                      {level < 7 && (
                        <div className={`w-6 h-0.5 ${level < progress.currentLevel ? 'bg-emerald-800' : 'bg-slate-800'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </>
        )}
      </div>

      {/* Renew Now Workflow Modal */}
      <RenewalWorkflow
        isOpen={isRenewing}
        isExpedited={isExpeditedRenewal}
        businessName="Gugulethu Enterprise"
        registrationNumber="2024/893012/07"
        certificateLevel={data?.certificationStatus?.level || data?.scoreSummary?.level || 'ELITE'}
        onClose={() => {
          setIsRenewing(false);
          setIsExpeditedRenewal(false);
        }}
        onRenewalComplete={() => {
          if (data?.certificationStatus) {
            setData(prev => prev ? {
              ...prev,
              certificationStatus: {
                ...prev.certificationStatus,
                expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
              }
            } : null);
          }
        }}
      />

      {/* Pending-step verification modals (Identity/CIPC BizPortal & SARS) */}
      {(verifyStep === 'identity' || verifyStep === 'business') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg relative">
            <button
              type="button"
              onClick={() => setVerifyStep(null)}
              className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 border border-slate-700 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <IdentityVerification
              businessId={businessId}
              onVerified={() => {
                setVerifyStep(null);
                fetchTrustCentre();
              }}
            />
          </div>
        </div>
      )}

      {verifyStep === 'sars' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg relative">
            <button
              type="button"
              onClick={() => setVerifyStep(null)}
              className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 border border-slate-700 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <SARSVerification
              businessId={businessId}
              onVerified={() => {
                setVerifyStep(null);
                fetchTrustCentre();
              }}
            />
          </div>
        </div>
      )}

      {verifyStep === 'bank' && (
        <BankAccountLinkModal
          businessId={businessId}
          isOpen={true}
          onClose={() => setVerifyStep(null)}
          onVerified={() => fetchTrustCentre()}
        />
      )}
    </div>
  );
}
