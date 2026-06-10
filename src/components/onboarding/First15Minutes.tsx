// src/components/onboarding/First15Minutes.tsx
import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  HelpCircle, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  Briefcase, 
  Activity, 
  ArrowRight, 
  ShieldCheck,
  Award,
  Smartphone,
  Check,
  ChevronRight,
  ChevronLeft,
  Building2,
  Users,
  Coins,
  Store,
  Scissors,
  Utensils,
  Wrench,
  Baby,
  Shirt,
  Info,
  Zap
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { eventStream, AllEvents } from '../../lib/events/AllEvents';
import { BusinessInfo } from '../../types';

interface First15MinutesProps {
  businessId?: string;
  onGoToDashboard?: () => void;
  triggerNotification?: (msg: string, type: 'success' | 'alert' | 'info') => void;
  businessInfo?: BusinessInfo;
  onUpdateBusinessInfo?: React.Dispatch<React.SetStateAction<BusinessInfo>>;
}

export function First15Minutes({ 
  businessId = 'b-gugulethu-trader', 
  onGoToDashboard, 
  triggerNotification,
  businessInfo,
  onUpdateBusinessInfo
}: First15MinutesProps) {
  const [loading, setLoading] = useState(true);
  const [loadingStep, setLoadingStep] = useState(0);
  const [wizardStep, setWizardStep] = useState(0); // 0: Setup Business Type/SMME, 1: DNA & Quick Wins, 2: Grants Matching, 3: Finale
  
  // SMME Form Selections
  const [exactBusinessType, setExactBusinessType] = useState(businessInfo?.businessType || 'Spaza Grocery Shop / Tuckshop');
  const [customType, setCustomType] = useState('');
  const [isCustomTypeActive, setIsCustomTypeActive] = useState(false);
  const [employeeCount, setEmployeeCount] = useState(businessInfo?.employees || 4);
  const [annualRevenue, setAnnualRevenue] = useState(businessInfo?.monthlyRevenue ? businessInfo.monthlyRevenue * 12 : 120000);
  
  // Dynamic state for interactive onboarding
  const [score, setScore] = useState(450);
  const [readiness, setReadiness] = useState(35);
  const [quickWins, setQuickWins] = useState([
    { id: 'w1', icon: '📝', title: 'Upload CIPC Certificate copy', points: 150, completed: false },
    { id: 'w2', icon: '🏦', title: 'Link SME Corporate bank account', points: 200, completed: false },
    { id: 'w3', icon: '📱', title: 'Verify active business WhatsApp number', points: 100, completed: false },
  ]);
  const [appliedFundings, setAppliedFundings] = useState<string[]>([]);
  const [compliance, setCompliance] = useState({
    cipc: false,
    tax: false,
    bank: false
  });

  // Simulated analysis steps
  const loadingMessages = [
    "Analyzing location and geo-boundaries...",
    "Querying CIPC company registration databases...",
    "Validating bookkeeping history logs & transaction health...",
    "Building your custom Verified Business DNA™ report..."
  ];

  useEffect(() => {
    let stepTimer: NodeJS.Timeout;
    if (loading) {
      if (loadingStep < loadingMessages.length - 1) {
        stepTimer = setTimeout(() => {
          setLoadingStep(prev => prev + 1);
        }, 800);
      } else {
        stepTimer = setTimeout(() => {
          setLoading(false);
          if (triggerNotification) {
            triggerNotification("WOW Analysis Complete! Your preliminary trust passport is ready.", "success");
          }
        }, 900);
      }
    }
    return () => clearTimeout(stepTimer);
  }, [loading, loadingStep]);

  // Sync state if businessInfo is passed
  useEffect(() => {
    if (businessInfo) {
      if (businessInfo.businessType) {
        setExactBusinessType(businessInfo.businessType);
      }
      if (businessInfo.employees) {
        setEmployeeCount(businessInfo.employees);
      }
      if (businessInfo.monthlyRevenue) {
        setAnnualRevenue(businessInfo.monthlyRevenue * 12);
      }
    }
  }, [businessInfo]);

  // Determine South African SMME size classification
  const getSMMETier = () => {
    if (employeeCount <= 5 && annualRevenue <= 1000000) {
      return {
        tier: 'Micro Enterprise',
        desc: 'SMME Level: Micro. Fits informal/micro-trader criteria. Eligible for priority seed grants and lower CIPC/compliance caps.',
        color: 'text-indigo-400 border-indigo-900 bg-indigo-950/20'
      };
    } else if (employeeCount <= 20 && annualRevenue <= 5000000) {
      return {
        tier: 'Very Small Enterprise',
        desc: 'SMME Level: Very Small. Operates in formalizing commercial setups. Eligible for customized business-linkage financing.',
        color: 'text-cyan-400 border-cyan-900 bg-cyan-950/20'
      };
    } else if (employeeCount <= 50 && annualRevenue <= 15000000) {
      return {
        tier: 'Small Enterprise',
        desc: 'SMME Level: Small. High compliance and payroll scale. Eligible for full commercial and regional growth loans.',
        color: 'text-amber-400 border-amber-900 bg-amber-950/20'
      };
    } else {
      return {
        tier: 'Medium Enterprise',
        desc: 'SMME Level: Medium. Mid-tier industrial or bulk retail. Handled by custom credit/equity facilities.',
        color: 'text-purple-400 border-purple-900 bg-purple-950/20'
      };
    }
  };

  const smmeInfo = getSMMETier();

  // Save profile setup and advance
  const handleSaveProfile = () => {
    const finalType = isCustomTypeActive ? customType || 'Custom Trade' : exactBusinessType;
    
    if (onUpdateBusinessInfo) {
      onUpdateBusinessInfo(prev => ({
        ...prev,
        businessType: finalType,
        employees: employeeCount,
        monthlyRevenue: Math.floor(annualRevenue / 12),
        // Update stage dynamically too!
        stage: employeeCount > 20 ? 'employing' : prev.stage || 'informal'
      }));
    }

    if (triggerNotification) {
      triggerNotification(`SME Profile Saved! Classed as [${smmeInfo.tier}] - Type: ${finalType}`, "success");
    }

    setWizardStep(1);
    
    // Track event
    eventStream.record(
      'profile_updated', 
      businessId, 
      { businessType: finalType, size: smmeInfo.tier, employees: employeeCount, revenue: annualRevenue }
    );
  };

  // Popular business types
  const popularBusinessTypes = [
    { title: 'Spaza Grocery Shop / Tuckshop', icon: <Store className="w-4 h-4" /> },
    { title: 'Shisanyama / Fast Food Tavern', icon: <Utensils className="w-4 h-4" /> },
    { title: 'Hair, Barber & Beauty Salon', icon: <Scissors className="w-4 h-4" /> },
    { title: 'Automotive Repair & Tire Service', icon: <Wrench className="w-4 h-4" /> },
    { title: 'Clothing Boutique & Sewing', icon: <Shirt className="w-4 h-4" /> },
    { title: 'Daycare & Early Child Centre', icon: <Baby className="w-4 h-4" /> },
  ];

  // Dynamic grant opportunities based on business type and SMME tier
  const getDynamicFundingMatches = () => {
    const bTypeLow = exactBusinessType.toLowerCase();
    const isMicro = smmeInfo.tier === 'Micro Enterprise';

    const matches = [
      {
        id: 'f-sefa-spaza',
        provider: 'Sefa Spaza Support & Booster Grant',
        amount: isMicro ? 35000 : 75000,
        desc: 'Provides direct machinery & merchandise funding for grocery micro-retailers.',
        relevant: bTypeLow.includes('spaza') || bTypeLow.includes('grocery') || bTypeLow.includes('tuckshop') || isMicro
      },
      {
        id: 'f-seda-tool',
        provider: 'Seda Technical Salon Equipment Fund',
        amount: 45000,
        desc: 'Assists hair, beauty, and barber businesses in procuring high-end styling material.',
        relevant: bTypeLow.includes('hair') || bTypeLow.includes('beauty') || bTypeLow.includes('salon') || bTypeLow.includes('barber')
      },
      {
        id: 'f-township-food',
        provider: 'NYDA Township Catering & Fast Food Fund',
        amount: 50000,
        desc: 'Micro-grants for community food, barbecue, and local cafe vendors.',
        relevant: bTypeLow.includes('shisanyama') || bTypeLow.includes('fast food') || bTypeLow.includes('catering') || bTypeLow.includes('restaurant') || bTypeLow.includes('utensils')
      },
      {
        id: 'f-industrial',
        provider: 'SMME Revitalization Machinery Loan',
        amount: 250000,
        desc: 'Capital injection with highly relaxed repayment terms for formalizing operators.',
        relevant: !isMicro || bTypeLow.includes('repair') || bTypeLow.includes('sewing') || bTypeLow.includes('boutique') || employeeCount > 10
      }
    ];

    return matches.filter(m => m.relevant);
  };

  const matchedFunding = getDynamicFundingMatches();

  // Handle Quick Win click (interactive wow factor!)
  const handleStartWin = async (winId: string, points: number, title: string) => {
    setQuickWins(prev => prev.map(w => w.id === winId ? { ...w, completed: true } : w));
    
    // Increment stats
    setScore(prev => prev + points);
    setReadiness(prev => Math.min(100, prev + 15));
    
    // Update compliance status depending on which win was cleared
    if (winId === 'w1') {
      setCompliance(prev => ({ ...prev, cipc: true }));
      if (onUpdateBusinessInfo) {
        onUpdateBusinessInfo(prev => ({ ...prev, registered: true, cipcNumber: "K2021/654877/07" }));
      }
    }
    if (winId === 'w2') {
      setCompliance(prev => ({ ...prev, bank: true }));
      if (onUpdateBusinessInfo) {
        onUpdateBusinessInfo(prev => ({ ...prev, bankAccountOpened: true, bankName: "Standard Bank", bankAccountNumber: "1015487432" }));
      }
    }
    if (winId === 'w3') setCompliance(prev => ({ ...prev, tax: true }));

    // Record Event in real-time stream!
    await eventStream.record(
      AllEvents.SCORE_UPDATED, 
      businessId, 
      { winId, pointsAdded: points, description: `Completed Quick Win: ${title}` }
    );

    if (triggerNotification) {
      triggerNotification(`🎉 Completed! +${points} Trust Score added. ${title} loaded.`, "success");
    }
  };

  // Handle funding apply
  const handleApplyFunding = async (oppId: string, provider: string, amount: number) => {
    if (appliedFundings.includes(oppId)) return;
    setAppliedFundings(prev => [...prev, oppId]);
    
    // Record Event in stream!
    await eventStream.record(
      AllEvents.FUNDING_APPLIED, 
      businessId, 
      { oppId, provider, amount }
    );

    if (triggerNotification) {
      triggerNotification(`Direct entry submitted to ${provider} for R${amount.toLocaleString()}!`, "success");
    }
  };

  // DNA Chart dataset
  const dnaChartData = [
    { metric: 'KYC Geo-stamp', score: statusCompletedCount(compliance) >= 1 ? 95 : 60 },
    { metric: 'Ledger Audit trail', score: statusCompletedCount(compliance) >= 2 ? 88 : 45 },
    { metric: 'CIPC Verification', score: compliance.cipc ? 100 : 20 },
    { metric: 'Tax Compliance', score: compliance.tax ? 100 : 15 },
    { metric: 'SME Bank Link', score: compliance.bank ? 100 : 10 },
    { metric: 'Dynamic Cashflow', score: 55 }
  ];

  function statusCompletedCount(obj: any) {
    return Object.values(obj).filter(Boolean).length;
  }

  if (loading) {
    return (
      <div id="onboarding-loader" className="flex flex-col items-center justify-center p-12 bg-slate-950 border border-slate-900 rounded-3xl space-y-6 font-mono text-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-2 border-slate-800 border-t-indigo-500 animate-spin"></div>
          <Sparkles className="w-6 h-6 text-indigo-400 absolute top-5 left-5 animate-pulse" />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <h3 className="text-sm font-black text-white uppercase tracking-wider">Compiling SME Verification DNA...</h3>
          <p className="text-[10px] text-slate-400 leading-relaxed font-sans">{loadingMessages[loadingStep]}</p>
          <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden mt-3">
            <div 
              className="bg-indigo-500 h-full transition-all duration-1000" 
              style={{ width: `${((loadingStep + 1) / loadingMessages.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="onboarding-wizard-container" className="bg-slate-950 border border-slate-900 rounded-3xl p-5 md:p-6 lg:p-8 space-y-6 text-slate-200 shadow-2xl relative overflow-hidden max-w-5xl mx-auto">
      {/* Background glow elements */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Modern Compact Step Indicator */}
      <div className="flex items-center justify-between border-b border-slate-900 pb-4">
        <div>
          <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-indigo-400">Onboarding Workspace</span>
          <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5 uppercase tracking-tight mt-0.5">
            <Building2 className="w-4 h-4 text-indigo-400" />
            {businessInfo?.name || "Gugulethu Spaza Traders"} • Setup
          </h2>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[9px] shrink-0">
          {[0, 1, 2, 3].map((s) => (
            <div 
              key={s} 
              className={`w-5 h-5 rounded-md flex items-center justify-center font-bold transition-all ${
                wizardStep === s 
                  ? 'bg-indigo-600 text-white shadow shadow-indigo-600/30' 
                  : wizardStep > s 
                    ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-900/50' 
                    : 'bg-slate-900 text-slate-500 border border-slate-850'
              }`}
            >
              {s + 1}
            </div>
          ))}
        </div>
      </div>

      {/* STEP 0: SMME CLASSIFICATION AND SPECIFY BUSINESS TYPE */}
      {wizardStep === 0 && (
        <div id="step-smme-setup" className="space-y-6 animate-fadeIn">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Zap className="w-5 h-5 text-indigo-400" /> Specify Your Small Business (SMME) Classification
            </h3>
            <p className="text-xxs text-slate-400 max-w-2xl font-sans">
              Enter your enterprise scale configuration according to South African SMME standards. We will instantly load pre-qualified government development packages.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left side: Business type and details */}
            <div className="md:col-span-7 space-y-5">
              
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 block">
                  Select Quick Business Category:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {popularBusinessTypes.map((t) => (
                    <button
                      key={t.title}
                      type="button"
                      onClick={() => {
                        setExactBusinessType(t.title);
                        setIsCustomTypeActive(false);
                      }}
                      className={`p-3 rounded-xl border text-left text-xxs transition-all flex items-center gap-3 font-medium select-none ${
                        !isCustomTypeActive && exactBusinessType === t.title
                          ? 'border-indigo-500 bg-indigo-950/20 text-white shadow-lg shadow-indigo-500/5'
                          : 'border-slate-900 bg-slate-950/50 hover:bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg ${!isCustomTypeActive && exactBusinessType === t.title ? 'bg-indigo-600/30 text-indigo-400' : 'bg-slate-900 text-slate-400'}`}>
                        {t.icon}
                      </div>
                      <span className="truncate">{t.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom type block */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">
                    Or Declare Custom Business Type:
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomTypeActive(true)}
                    className={`text-[9px] font-mono uppercase bg-slate-900 px-2 py-0.5 rounded border transition-colors ${isCustomTypeActive ? 'border-indigo-500 text-indigo-400' : 'border-slate-800 text-slate-500 hover:text-slate-300'}`}
                  >
                    Use Custom Type
                  </button>
                </div>
                
                {isCustomTypeActive ? (
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bulk Poultry Logistics / Recycling Service"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    className="w-full bg-slate-900 border border-indigo-900/50 rounded-xl px-4 py-2.5 text-xxs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                ) : (
                  <div className="bg-slate-900/40 border border-slate-900 p-2.5 rounded-xl text-slate-500 text-[10px] font-mono">
                    Currently selected: <span className="text-indigo-400 font-bold">{exactBusinessType}</span>
                  </div>
                )}
              </div>

              {/* Employees and Revenue Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] uppercase font-mono font-bold text-slate-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-indigo-400" /> Employees
                    </span>
                    <span className="text-xs font-mono font-extrabold text-indigo-400">{employeeCount} staff</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={employeeCount}
                    onChange={(e) => setEmployeeCount(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-slate-600">
                    <span>1 (Micro)</span>
                    <span>100+ (Medium)</span>
                  </div>
                </div>

                <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] uppercase font-mono font-bold text-slate-400 flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-indigo-400" /> Annual Umsatz
                    </span>
                    <span className="text-xs font-mono font-extrabold text-indigo-400">R {(annualRevenue/1000).toFixed(0)}k</span>
                  </div>
                  <input
                    type="range"
                    min="10000"
                    max="2000000"
                    step="10000"
                    value={annualRevenue}
                    onChange={(e) => setAnnualRevenue(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-slate-600">
                    <span>R10k</span>
                    <span>R2M+</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Right side: Interactive evaluation result */}
            <div className="md:col-span-5 flex flex-col justify-between bg-slate-900/30 border border-slate-900 p-5 rounded-2xl relative">
              <div className="space-y-4">
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                  Automatic SMME Evaluation
                </span>

                <div className={`border p-4 rounded-xl text-center space-y-2 transition-all ${smmeInfo.color}`}>
                  <Award className="w-8 h-8 mx-auto stroke-1 text-center" />
                  <h4 className="font-extrabold text-xs uppercase tracking-wider">{smmeInfo.tier}</h4>
                  <p className="text-[10px] font-sans leading-relaxed text-slate-300">{smmeInfo.desc}</p>
                </div>

                <div className="space-y-2 pt-2 text-xxs font-mono">
                  <div className="flex items-center justify-between border-b border-slate-900/80 pb-2">
                    <span className="text-slate-500">Target Industry:</span>
                    <span className="text-slate-300 font-bold truncate max-w-[150px]">
                      {isCustomTypeActive ? customType || 'Custom' : exactBusinessType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-900/80 pb-2">
                    <span className="text-slate-500">CIPC Standard Track:</span>
                    <span className="text-slate-300 font-bold">
                      {employeeCount <= 5 ? "Micro Waiver Exempt" : "Standard Registration Pty"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-slate-500">Municipal Permit Co:</span>
                    <span className="text-emerald-400 font-bold">Level 1 FastTrack matches</span>
                  </div>
                </div>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-3 px-5 rounded-xl text-xxs font-mono flex items-center justify-center gap-1.5 transition-all shadow-lg hover:shadow-indigo-650/20 shadow-indigo-600/10 cursor-pointer"
                >
                  <span>CONFIRM PROFILE & CONTINUE</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 1: TRUST PASSPORT & QUICK WINS */}
      {wizardStep === 1 && (
        <div id="step-dna-verification" className="space-y-6 animate-fadeIn">
          <div className="flex flex-col md:flex-row items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-400" /> Real-time Trust Passport DNA
              </h3>
              <p className="text-xxs text-slate-400 font-sans max-w-xl">
                Resolve ready-made items to build creditworthiness instantaneously. Selecting checklist items reshapes your radar chart and increases pre-qualification rates.
              </p>
            </div>
            <div className="flex items-center gap-4 divide-x divide-slate-800 bg-slate-900 p-3 rounded-xl border border-slate-850 shrink-0">
              <div className="px-1 text-center">
                <span className="text-[8px] text-slate-400 uppercase font-mono block">Trust Score</span>
                <span className="text-lg font-black text-emerald-400 block">{score}</span>
              </div>
              <div className="pl-4 pr-1 text-center">
                <span className="text-[8px] text-slate-400 uppercase font-mono block">Funding Ready</span>
                <span className="text-lg font-black text-indigo-400 block">{readiness}%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Chart Column */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-slate-905 p-4 rounded-xl flex flex-col justify-between">
              <div>
                <span className="text-[9px] uppercase font-mono font-bold text-slate-500 tracking-wider">DNA Area Projection</span>
                <p className="text-[10px] text-slate-450 mt-1 font-sans">Shows your benchmark across fundamental indicators for verified SMMEs.</p>
              </div>

              <div className="w-full h-44 -ml-4 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dnaChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dnaOnboardingGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.2} vertical={false} />
                    <XAxis dataKey="metric" stroke="#64748b" fontSize={7} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={7} tickLine={false} axisLine={false} domain={[0, 100]} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                      labelStyle={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '8px' }}
                      itemStyle={{ color: '#fff', fontSize: '8px' }}
                    />
                    <Area type="monotone" name="Indicator Score" dataKey="score" stroke="#6366f1" strokeWidth={1.5} fillOpacity={1} fill="url(#dnaOnboardingGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="border-t border-slate-900 pt-3 flex justify-between items-center text-[8px] font-mono text-slate-500">
                <span>Weighted Level-1 Passport active</span>
                <span className="text-emerald-400 bg-emerald-950/20 px-1 border border-emerald-900/50 rounded uppercase">Offline safe ledger ready</span>
              </div>
            </div>

            {/* Wins Checklist Column */}
            <div className="lg:col-span-6 space-y-3.5 flex flex-col justify-between">
              <div className="space-y-2.5">
                <span className="text-[9px] uppercase font-mono font-bold text-slate-550 block">Instant Boost Checks:</span>
                
                <div className="space-y-2.5">
                  {quickWins.map(win => (
                    <div 
                      key={win.id} 
                      className={`p-3 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                        win.completed 
                          ? 'bg-emerald-950/15 border-emerald-950/40 text-slate-200' 
                          : 'bg-slate-900/35 border-slate-900 text-slate-300 hover:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-base bg-slate-950/60 p-1.5 rounded-lg border border-slate-900 leading-none shrink-0 select-none">
                          {win.completed ? '🎉' : win.icon}
                        </span>
                        <div>
                          <h4 className={`font-mono text-xxs font-extrabold ${win.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {win.title}
                          </h4>
                          <span className="text-[8px] text-emerald-400 block mt-0.5">+{win.points} credit weight units</span>
                        </div>
                      </div>

                      {win.completed ? (
                        <span className="bg-emerald-950/40 text-emerald-400 px-2.5 py-1 rounded text-[8px] font-bold uppercase tracking-wider border border-emerald-900/50 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Linked
                        </span>
                      ) : (
                        <button 
                          type="button"
                          onClick={() => handleStartWin(win.id, win.points, win.title)}
                          className="bg-indigo-650 hover:bg-indigo-600 text-white font-extrabold text-[9px] px-2.5 py-1.5 rounded-lg uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          Activate ✓
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-900">
                <button
                  type="button"
                  onClick={() => setWizardStep(0)}
                  className="bg-slate-900 hover:bg-slate-850 text-slate-350 border border-slate-800 font-extrabold py-2.5 px-4 rounded-xl text-xxs font-mono flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="flex-grow bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-2.5 px-5 rounded-xl text-xxs font-mono flex items-center justify-center gap-1 transition-all cursor-pointer"
                >
                  <span>SEE MATCHING GRANTS</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: GRANTS & DEVELOPMENT FUND MATCHING */}
      {wizardStep === 2 && (
        <div id="step-grants-matching" className="space-y-6 animate-fadeIn">
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-400" /> Pre-Qualified Government & Agency Grants
            </h3>
            <p className="text-xxs text-slate-400 font-sans max-w-xl">
              Based on your declared <span className="text-indigo-400 font-mono text-[10px] font-bold">[{smmeInfo.tier}]</span> scale and <span className="text-indigo-400 font-mono text-[10px] font-bold">[{exactBusinessType}]</span> category, we have matched the following direct funding opportunities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matchedFunding.length > 0 ? (
              matchedFunding.map((f) => {
                const isApplied = appliedFundings.includes(f.id);
                return (
                  <div key={f.id} className="p-4 bg-slate-900/30 border border-slate-900 rounded-xl flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-extrabold text-indigo-400">{f.provider}</span>
                        <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-950/20 px-2 py-0.5 border border-emerald-900/50 rounded-md">
                          R {f.amount.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[10px] font-sans text-slate-400 leading-relaxed">{f.desc}</p>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-950/80">
                      <span className="text-[8px] font-mono text-slate-500 uppercase">Pre-entry matched</span>
                      <button
                        type="button"
                        onClick={() => handleApplyFunding(f.id, f.provider, f.amount)}
                        disabled={isApplied}
                        className={`text-[8px] font-mono font-extrabold px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all select-none ${
                          isApplied
                            ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 cursor-default'
                            : 'bg-indigo-650 hover:bg-indigo-600 text-white cursor-pointer hover:shadow-md'
                        }`}
                      >
                        {isApplied ? 'Application Placed ✓' : 'File Pre-Entry →'}
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-2 text-center p-8 bg-slate-900/10 border border-slate-900 rounded-xl space-y-2">
                <Info className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-[10px] font-mono text-slate-400">No industry-specific grants matched. Adjust scale triggers in step 1 to view general SME boosters.</p>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-900">
            <button
              type="button"
              onClick={() => setWizardStep(1)}
              className="bg-slate-900 hover:bg-slate-850 text-slate-350 border border-slate-800 font-extrabold py-2.5 px-4 rounded-xl text-xxs font-mono flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => setWizardStep(3)}
              className="flex-grow bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-2.5 px-5 rounded-xl text-xxs font-mono flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <span>FINALIZE INTEGRATION</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: FINALE recap */}
      {wizardStep === 3 && (
        <div id="step-finale-recap" className="space-y-6 text-center max-w-lg mx-auto animate-fadeIn py-4">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-950 rounded-full flex items-center justify-center mx-auto mb-4 self-center animate-bounce">
            <CheckCircle className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-100 uppercase tracking-tight">Onboarding Completed successfully</h3>
            <p className="text-xxs text-slate-400 leading-relaxed font-sans">
              Your digital enterprise environment has been configured with real-world classification parameters. Here is your final starter profile summary:
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-900 rounded-xl p-4 text-left font-mono text-xxs space-y-2.5">
            <div className="flex justify-between items-center border-b border-slate-950 pb-2">
              <span className="text-slate-500">Business Unit Name:</span>
              <span className="text-slate-200 font-bold">{businessInfo?.name || "Gugulethu Spaza Traders"}</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-950 pb-2">
              <span className="text-slate-500">Trade Domain Category:</span>
              <span className="text-indigo-400 font-bold">{exactBusinessType}</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-950 pb-2">
              <span className="text-slate-500">Declared Staff Count:</span>
              <span className="text-slate-200 font-bold">{employeeCount} registered</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-950 pb-2">
              <span className="text-slate-500">SMME Size Bracket:</span>
              <span className="text-indigo-400 font-bold">{smmeInfo.tier}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Active Trust Score Level:</span>
              <span className="text-emerald-400 font-bold">{score} / 1000</span>
            </div>
          </div>

          <div className="bg-indigo-950/20 border border-indigo-900/30 rounded-xl p-3 text-[10px] text-indigo-300 leading-relaxed">
            💡 A custom compliance roadmap has been dispatched to your linked SME database. Ready to manage trading, inventory orders, and access real-time financial tracking!
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setWizardStep(2)}
              className="bg-slate-900 hover:bg-slate-850 text-slate-350 border border-slate-800 font-extrabold py-2.5 px-4 rounded-xl text-xxs font-mono flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={onGoToDashboard}
              className="flex-grow bg-indigo-650 hover:bg-indigo-600 text-white font-mono font-black py-3 px-5 rounded-xl text-xxs uppercase tracking-wider cursor-pointer shadow-lg shadow-indigo-650/10"
            >
              <span>Proceed to System Dashboard</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
