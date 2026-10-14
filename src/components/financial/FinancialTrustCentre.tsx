// src/components/financial/FinancialTrustCentre.tsx
import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api/APIClient';
import {
  Building2,
  CreditCard,
  Shield,
  TrendingUp,
  DollarSign,
  Zap,
  BarChart3,
  PieChart,
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Clock,
  ChevronRight,
  ChevronDown,
  Star,
  Wallet,
  Send,
  Award,
  ShoppingCart,
  Users,
  RefreshCw,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Briefcase,
  Layers,
  ArrowUpRight,
  TrendingDown
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

interface FinancialHealthScore {
  overallScore: number;
  trustScore: number;
  stabilityScore: number;
  growthScore: number;
  accountAgeMonths: number;
  monthlyTurnover: number;
  avgBalance: number;
  cashFlowConsistency: number;
  revenueStability: number;
  paymentHistoryScore: number;
  monthsPositiveCashflow: number;
  growthRate: number;
  seasonalityScore: number;
  riskScore: number;
  estimatedLendingCapacity: number;
  fraudRiskScore: number;
  fraudIndicators: Array<{ indicator: string; risk: number }>;
  requiresManualReview: boolean;
  isFallback?: boolean;
}

interface FinancialTrustLevel {
  level: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  benefits: string[];
}

interface FinancialRecommendation {
  id: string;
  category: string;
  priority: string;
  title: string;
  description: string;
  action: string;
  targetMetric: string;
  targetValue: number;
  currentValue: number;
  impactScore: number;
}

interface FinancialBenefit {
  id: string;
  name: string;
  code: string;
  description: string;
  minFinancialScore: number;
  minTrustLevel: number;
  icon: string;
  category: string;
}

export function FinancialTrustCentre() {
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<FinancialHealthScore | null>(null);
  const [trustLevel, setTrustLevel] = useState<FinancialTrustLevel | null>(null);
  const [recommendations, setRecommendations] = useState<FinancialRecommendation[]>([]);
  const [benefits, setBenefits] = useState<FinancialBenefit[]>([]);
  const [expandedRecommendations, setExpandedRecommendations] = useState(true);
  const [expandedBenefits, setExpandedBenefits] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'simulation' | 'adapters'>('overview');

  // Simulation state
  const [selectedBank, setSelectedBank] = useState('Standard Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [simulating, setSimulating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchFinancialData();
  }, []);

  const fetchFinancialData = async () => {
    setLoading(true);
    try {
      const data = await api.get<any>('/financial/trust-centre');
      if (data.success) {
        setHealth(data.health);
        setTrustLevel(data.trustLevel);
        setRecommendations(data.recommendations);
        setBenefits(data.benefits);
      }
    } catch (error) {
      console.error('Failed to fetch financial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNumber || !holderName) return;

    setSimulating(true);
    setSuccessMsg('');
    try {
      // No Open Banking API integration exists in this app -- this is a
      // demo-only simulation, not a real bank link (see
      // src/components/banking/BankConnectWorkspace.tsx for the real,
      // working bank verification flow). Previously claimed
      // "Successfully linked ... via Open-Banking API Adapter!" regardless
      // of the account details entered, which were never even sent anywhere.
      await api.post('/financial/recommendations/complete', { recommendationId: 'rec-1' });

      setTimeout(async () => {
        setSimulating(false);
        setSuccessMsg(`Demo simulation complete for ${selectedBank} account ${accountNumber}. This is illustrative only -- use "Connect Bank Account" for real bank verification.`);
        await fetchFinancialData();
      }, 1500);
    } catch (error) {
      console.error(error);
      setSimulating(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getTrustLevelColor = (level: number) => {
    const colors: Record<number, string> = {
      0: 'text-slate-400 bg-slate-800/40 border-slate-700/40',
      1: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
      2: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
      3: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      4: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
      5: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      6: 'text-purple-400 bg-purple-500/10 border-purple-500/20'
    };
    return colors[level] || colors[0];
  };

  const getTrustLevelIcon = (level: number) => {
    const icons: Record<number, any> = {
      0: CreditCard,
      1: Building2,
      2: Briefcase,
      3: TrendingUp,
      4: BarChart3,
      5: DollarSign,
      6: Shield
    };
    const Icon = icons[level] || CreditCard;
    return <Icon className="w-5 h-5" />;
  };

  const getTrustLevelName = (level: number) => {
    const names: Record<number, string> = {
      0: 'Not Verified',
      1: 'Account Verified',
      2: 'Business Account',
      3: 'Financially Stable',
      4: 'Growth Confirmed',
      5: 'Funding Ready',
      6: 'Trusted Financial Partner'
    };
    return names[level] || `Level ${level}`;
  };

  const dismissRecommendation = async (recommendationId: string) => {
    try {
      await api.post('/financial/recommendations/dismiss', { recommendationId });
      setRecommendations(prev => prev.filter(r => r.id !== recommendationId));
    } catch (error) {
      console.error('Failed to dismiss recommendation:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-2" />
        <span className="text-slate-400 text-sm font-medium font-mono">Analyzing bank records and generating scores...</span>
      </div>
    );
  }

  const overallScore = health?.overallScore || 0;

  return (
    <div className="space-y-6">
      {/* Financial Health Header card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
                <Shield className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-black text-white tracking-tight">Financial Trust Centre</h2>
            </div>
            <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
              Real-time banking intelligence, automated cashflow analysis, fraud protection, and score-unlocked capital matching.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              variant={activeSubTab === 'overview' ? 'primary' : 'secondary'}
              onClick={() => setActiveSubTab('overview')}
              className="font-mono font-bold uppercase text-xs tracking-wider"
            >
              <Layers className="w-4 h-4 mr-1.5" />
              Overview
            </Button>
            <Button
              size="sm"
              variant={activeSubTab === 'simulation' ? 'primary' : 'secondary'}
              onClick={() => setActiveSubTab('simulation')}
              className="font-mono font-bold uppercase text-xs tracking-wider"
            >
              <Activity className="w-4 h-4 mr-1.5" />
              Adapter Sandbox
            </Button>
          </div>
        </div>
      </div>

      {activeSubTab === 'overview' && health && health.isFallback && (
        <div id="fc-fallback-disclosure" className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-200 leading-relaxed">
            <strong className="text-amber-300 font-bold">Not yet calculated.</strong> No real financial health score has been computed for your business yet. The figures below are an illustrative example of what this score looks like once enough banking data is linked and processed.
          </p>
        </div>
      )}

      {activeSubTab === 'overview' && health && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Scoring section */}
          <div className="lg:col-span-2 space-y-6">
            <Card id="fc-main-score-card" className="p-6 bg-slate-900 border border-slate-800">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-800">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <svg className="w-24 h-24 transform -rotate-90">
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        className="text-slate-950"
                        strokeWidth="8"
                        stroke="currentColor"
                        fill="transparent"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        className="text-indigo-500 transition-all duration-1000 ease-out"
                        strokeWidth="8"
                        strokeDasharray={251.2}
                        strokeDashoffset={251.2 - (251.2 * overallScore) / 100}
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-black text-white font-mono">{overallScore}</span>
                      <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Score</span>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">Verified Creditability</h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${getTrustLevelColor(trustLevel?.level || 0)}`}>
                        {trustLevel ? getTrustLevelName(trustLevel.level) : 'Level 0'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        Estimated capacity: R{(health.estimatedLendingCapacity).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center sm:items-end text-center sm:text-right">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Monthly Turnover</span>
                  <span className="text-xl font-black text-white font-mono mt-1">
                    R{health.monthlyTurnover.toLocaleString()}
                  </span>
                  <span className="text-xs text-emerald-400 font-medium flex items-center gap-0.5 mt-0.5 font-mono">
                    <ArrowUpRight className="w-3 h-3" />
                    +{health.growthRate}% MoM growth
                  </span>
                </div>
              </div>

              {/* Score components */}
              <div className="pt-6 space-y-4">
                <h4 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider">Scoring Performance Indicators</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: 'Banking Account Trust', value: health.trustScore, desc: 'Evaluates the age, type and verified holder name match.' },
                    { label: 'Cash Flow Stability', value: health.stabilityScore, desc: 'Measures consistency of net inflows vs monthly debt runs.' },
                    { label: 'Growth Momentum', value: health.growthScore, desc: 'Reflects sales speed and business trajectory indicators.' },
                    { label: 'Account Age & History', value: Math.min(100, health.accountAgeMonths * 8), desc: 'Considers how long primary trading records have existed.' }
                  ].map((comp, idx) => (
                    <div key={idx} className="p-4 bg-slate-950 rounded-xl border border-slate-800">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-bold text-slate-200">{comp.label}</span>
                        <span className="text-xs font-bold text-indigo-400 font-mono">{comp.value}%</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-1.5 mb-2">
                        <div
                          className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${comp.value}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 leading-normal">{comp.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* In-depth Account Metrics */}
            <Card className="p-6 bg-slate-900 border border-slate-800">
              <h3 className="text-sm font-black text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                Verified Bank Account Analytics
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Average Balance</span>
                  <span className="block text-sm font-bold text-white mt-1 font-mono">R{health.avgBalance.toLocaleString()}</span>
                </div>
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Inflow Consistency</span>
                  <span className="block text-sm font-bold text-white mt-1 font-mono">{health.cashFlowConsistency}%</span>
                </div>
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Months Positive</span>
                  <span className="block text-sm font-bold text-white mt-1 font-mono">{health.monthsPositiveCashflow} / 12</span>
                </div>
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Account Age</span>
                  <span className="block text-sm font-bold text-white mt-1 font-mono">{health.accountAgeMonths} mos</span>
                </div>
              </div>
            </Card>

            {/* Fraud Indicators alert block */}
            {health.fraudIndicators && health.fraudIndicators.length > 0 && (
              <div className="bg-amber-100/20 border border-amber-900/40 rounded-xl p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-black text-amber-300">Fraud Protection Audit</h4>
                  <div className="mt-1 space-y-1 text-xs text-slate-300 font-mono">
                    {health.fraudIndicators.map((ind, i) => (
                      <p key={i}>• {ind.indicator} (Risk weight: {ind.risk}%)</p>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar block - Recommendations & unlocked benefits */}
          <div className="space-y-6">
            {/* Smart Recommendations */}
            {recommendations.length > 0 && (
              <Card className="p-5 bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Growth Recommendations
                  </h3>
                  <button
                    onClick={() => setExpandedRecommendations(!expandedRecommendations)}
                    className="text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    <ChevronDown className={`w-4 h-4 transform transition-transform ${expandedRecommendations ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {expandedRecommendations && (
                  <div className="space-y-3">
                    {recommendations.map((rec) => (
                      <div key={rec.id} className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 relative group">
                        <div className="flex justify-between items-start gap-2">
                          <span className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md font-bold ${
                            rec.priority === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                          }`}>
                            {rec.priority} Priority
                          </span>
                          <span className="text-[10px] text-indigo-400 font-mono font-bold">+{rec.impactScore} Pts</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-200 mt-2">{rec.title}</h4>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{rec.description}</p>
                        <div className="mt-2.5 bg-slate-900 p-2 rounded-lg border border-slate-800 text-[10px] text-indigo-300 font-semibold leading-normal">
                          💡 Action: {rec.action}
                        </div>
                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            onClick={() => dismissRecommendation(rec.id)}
                            className="text-[10px] text-slate-500 hover:text-slate-300 cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {/* Unlocked & Locked Benefits */}
            {benefits.length > 0 && (
              <Card className="p-5 bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-indigo-400" />
                    Unlocked Partner Benefits
                  </h3>
                  <button
                    onClick={() => setExpandedBenefits(!expandedBenefits)}
                    className="text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    <ChevronDown className={`w-4 h-4 transform transition-transform ${expandedBenefits ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {expandedBenefits && (
                  <div className="space-y-2">
                    {benefits.map((benefit) => {
                      const isUnlocked = benefit.minFinancialScore <= overallScore;
                      return (
                        <div
                          key={benefit.id}
                          className={`flex items-start gap-3 p-3 rounded-xl border ${
                            isUnlocked ? 'bg-indigo-950/20 border-indigo-900/35' : 'bg-slate-950/40 border-slate-800/50 opacity-60 grayscale'
                          }`}
                        >
                          <span className={`p-1.5 rounded-lg ${isUnlocked ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-800 text-slate-600'}`}>
                            {benefit.code === 'fast_funding' && <Zap className="w-3.5 h-3.5" />}
                            {benefit.code === 'digital_wallet' && <Wallet className="w-3.5 h-3.5" />}
                            {benefit.code === 'instant_payments' && <Send className="w-3.5 h-3.5" />}
                            {benefit.code === 'gov_grants' && <Award className="w-3.5 h-3.5" />}
                            {benefit.code === 'procurement' && <ShoppingCart className="w-3.5 h-3.5" />}
                            {benefit.code === 'insurance_discounts' && <Shield className="w-3.5 h-3.5" />}
                          </span>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-200">{benefit.name}</span>
                              {isUnlocked ? (
                                <CheckCircle className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Lock className="w-3 h-3 text-slate-500" />
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 leading-normal">{benefit.description}</p>
                            <span className="text-[9px] block text-slate-500 font-mono">
                              Requires score: {benefit.minFinancialScore}+
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'simulation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Simulation Link-up Form */}
          <div className="lg:col-span-2">
            <Card className="p-6 bg-slate-900 border border-slate-800">
              <h3 className="text-base font-black text-white mb-2 flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-400" />
                Open-Banking API Sandbox Simulator
              </h3>
              <p className="text-slate-400 text-sm mb-6">
                Connect a test account using standardized bank secure-consent protocols to feed transaction data into the scoring engine immediately.
              </p>

              <form onSubmit={handleSimulateLink} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold font-mono uppercase tracking-wider text-slate-400 mb-1">Select Bank Provider</label>
                  <select
                    className="w-full rounded-lg bg-slate-950 text-slate-100 border border-slate-800 p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                  >
                    <option value="Standard Bank">Standard Bank</option>
                    <option value="ABSA">ABSA</option>
                    <option value="FNB">FNB</option>
                    <option value="Nedbank">Nedbank</option>
                    <option value="Capitec">Capitec</option>
                    <option value="TymeBank">TymeBank</option>
                    <option value="African Bank">African Bank</option>
                    <option value="Discovery Bank">Discovery Bank</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold font-mono uppercase tracking-wider text-slate-400 mb-1">Account Holder Name</label>
                    <input
                      type="text"
                      className="w-full rounded-lg bg-slate-950 text-slate-100 border border-slate-800 p-2.5 text-sm focus:border-indigo-500 focus:outline-none placeholder:text-slate-600"
                      placeholder="e.g. Gugulethu Traders Pty Ltd"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold font-mono uppercase tracking-wider text-slate-400 mb-1">Account Number</label>
                    <input
                      type="text"
                      className="w-full rounded-lg bg-slate-950 text-slate-100 border border-slate-800 p-2.5 text-sm focus:border-indigo-500 focus:outline-none placeholder:text-slate-600"
                      placeholder="e.g. 10189035246"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={simulating} className="w-full justify-center">
                    {simulating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin text-white" />
                        Establishing Secure Handshake via Adapter...
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4 mr-2" />
                        Simulate Bank Link-Up & Recalculate
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {successMsg && (
                <div className="mt-4 p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-lg text-emerald-400 text-xs font-medium flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  {successMsg}
                </div>
              )}
            </Card>
          </div>

          {/* Sandbox Info Sidebar */}
          <div className="space-y-4">
            <Card className="p-5 bg-slate-900 border border-slate-800">
              <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-2">How Adapters Work</h4>
              <p className="text-xs text-slate-400 leading-relaxed space-y-2">
                Our middleware utilizes standard REST and Webhook Bank Adapters to fetch statement entries without saving your master credentials. 
                The parsed transactions are instantly computed inside our isolated PostgreSQL database schema to establish a trusted risk signature.
              </p>
              <div className="mt-4 space-y-1.5 text-xs font-semibold text-indigo-300 font-mono">
                <p>✓ 100% Secure SSL handshake</p>
                <p>✓ Automated cashflow analysis</p>
                <p>✓ Real-time risk modeling</p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
