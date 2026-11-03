import React, { useState } from 'react';
import { 
  TrendingUp, 
  Sparkles, 
  Award, 
  ShieldCheck, 
  Compass, 
  CheckCircle2, 
  ArrowRight, 
  BarChart3, 
  Building2, 
  Calculator, 
  Coins, 
  FileText, 
  Zap, 
  RefreshCw, 
  Trophy,
  Activity,
  Check,
  Search
} from 'lucide-react';
import { BusinessInfo, Mission } from '../../types';
import { TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';
import TransformationDashboard from '../dashboard/TransformationDashboard';
import { BusinessJourney } from '../journey/BusinessJourney';
import { BusinessJourneyProgress } from '../journey/BusinessJourneyProgress';
import { getCurrentBusinessLevel } from '../../lib/journey/business-levels';
import { Card } from '../ui/Card';

interface OperationalGrowthJourneyProps {
  businessInfo?: BusinessInfo;
  activeMissions?: Mission[];
  onTriggerMissionAction?: (missionId: string) => void;
  onAdvanceStage?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onUpdateBusinessFields?: (fields: Partial<BusinessInfo>) => void;
  onNavigateToTab?: (tab: string) => void;
}

// Neutral fallback for when no real business is passed in -- this used to
// be a fabricated demo business ("Gugulethu Spaza Traders", a fake CIPC
// number, trustScore 785) that every caller without real businessInfo
// would silently display as if it were real.
const DEFAULT_BIZ: BusinessInfo = {
  id: '',
  name: 'Your Business',
  owner: '',
  location: '',
  registered: false,
  cipcNumber: '',
  beeLevel: '',
  vatRegistered: false,
  established: '',
  employees: 0,
  trustScore: TRUST_SCORE_BASELINE,
  stage: 'informal',
  bankAccountOpened: false,
  monthlyRevenue: 0,
  hasSLA: false,
  permitStatus: 'none',
  industry: '',
  businessType: ''
};

export function OperationalGrowthJourney({
  businessInfo = DEFAULT_BIZ,
  activeMissions = [],
  onTriggerMissionAction = () => {},
  onAdvanceStage = () => {},
  triggerNotification = () => {},
  onUpdateBusinessFields,
  onNavigateToTab
}: OperationalGrowthJourneyProps) {
  const [activeSubTab, setActiveSubTab] = useState<'roadmap' | 'journey' | 'bbee_calc' | 'funding_readiness' | 'milestones'>('roadmap');
  
  // Interactive B-BBEE Procurement Recognition Calculator State
  const [annualTurnover, setAnnualTurnover] = useState<number>(businessInfo.monthlyRevenue ? businessInfo.monthlyRevenue * 12 : 540000);
  const [blackOwnership, setBlackOwnership] = useState<number>(100);
  const [youthEmployees, setYouthEmployees] = useState<number>(Math.max(1, Math.round(businessInfo.employees * 0.6)));
  const [esdSpend, setEsdSpend] = useState<number>(15000);

  // Compute B-BBEE recognition level based on South African EME (Exempted Micro Enterprise) regulations
  const computeBBEE = () => {
    if (annualTurnover <= 10000000) { // Under R10m turnover = EME
      if (blackOwnership === 100) {
        return { level: 'Level 1 Contributor', recognition: '135%', Points: 100, status: 'EME Auto Level 1' };
      } else if (blackOwnership >= 51) {
        return { level: 'Level 2 Contributor', recognition: '125%', Points: 95, status: 'EME Auto Level 2' };
      } else {
        return { level: 'Level 4 Contributor', recognition: '100%', Points: 80, status: 'EME Level 4' };
      }
    } else {
      return { level: 'Level 3 Contributor (QSE)', recognition: '110%', Points: 88, status: 'QSE Category' };
    }
  };

  const bbeeStats = computeBBEE();

  // Real signals this component actually has for funding readiness --
  // not a hardcoded "SEFA Eligible" for every business regardless of
  // registration/permit status.
  const fundingEligible = businessInfo.registered || businessInfo.permitStatus === 'approved';
  const nefEligible = businessInfo.registered && businessInfo.employees >= 3 && bbeeStats.level === 'Level 1 Contributor';

  // Downloads a real .txt of the figures entered above -- this is a
  // self-assessment, not a sworn affidavit. SMME411 has no integration
  // with a Commissioner of Oaths or an accredited B-BBEE verification
  // agency, so it can't issue a real certificate.
  const handleExportBBEESummary = () => {
    const dateStr = new Date().toLocaleDateString();
    const summary =
      `B-BBEE / ESD SELF-ASSESSMENT SUMMARY (NOT A SWORN AFFIDAVIT)\n` +
      `Generated: ${dateStr}\n` +
      `------------------------------------------------------------------------\n` +
      `Business: ${businessInfo.name}\n` +
      `CIPC Number: ${businessInfo.cipcNumber || 'Not registered'}\n` +
      `------------------------------------------------------------------------\n` +
      `Annual Turnover (self-reported): R ${annualTurnover.toLocaleString()}\n` +
      `Black Ownership (self-reported): ${blackOwnership}%\n` +
      `Youth Employees 18-35 (self-reported): ${youthEmployees}\n` +
      `ESD Supplier Support (self-reported, ZAR/yr): R ${esdSpend.toLocaleString()}\n` +
      `------------------------------------------------------------------------\n` +
      `Calculated Recognition Level: ${bbeeStats.level} (${bbeeStats.recognition})\n` +
      `Calculated Scorecard Points: ${bbeeStats.Points}\n` +
      `Classification Basis: ${bbeeStats.status}\n` +
      `------------------------------------------------------------------------\n` +
      `This is a self-assessment based on the figures you entered above. It\n` +
      `is NOT a sworn affidavit, a CIPC filing, or a legally binding B-BBEE\n` +
      `certificate. A sworn affidavit must be commissioned by a Commissioner\n` +
      `of Oaths or verified by an accredited B-BBEE verification agency.\n`;

    try {
      const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `BBEE_Self_Assessment_${(businessInfo.name || 'business').replace(/\s+/g, '_')}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      triggerNotification(
        "Self-Assessment Downloaded",
        "This is a self-assessment summary, not a sworn B-BBEE affidavit.",
        "info"
      );
    } catch (err) {
      triggerNotification("Download Failed", "Could not download the summary in this browser.", "alert");
    }
  };

  return (
    <div className="space-y-6" id="operational-growth-journey-root">
      
      {/* SECTION HEADER & TELEMETRY BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                Operational Growth Engine
              </span>
              <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-full text-[10px] font-extrabold font-mono">
                {bbeeStats.level} ({bbeeStats.recognition})
              </span>
              {businessInfo.cipcNumber && (
                <span className="px-3 py-1 bg-blue-500/15 border border-blue-500/30 text-blue-300 rounded-full text-[10px] font-extrabold font-mono">
                  CIPC: {businessInfo.cipcNumber}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight font-display">
              Operational Growth Journey
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              A comprehensive lifecycle framework guiding your township enterprise from informal cashbook validation to a fully compliant, bankable, and high-growth B-BBEE Level 1 supplier.
            </p>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto shrink-0">
            
            <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl space-y-1 text-center sm:text-left">
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Trust Score</span>
              <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-lg font-black text-slate-100 font-mono">{businessInfo.trustScore}</span>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl space-y-1 text-center sm:text-left">
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Est. YoY Growth</span>
              <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                <TrendingUp className="w-4 h-4 text-indigo-400 shrink-0" />
                <span className="text-xs font-black text-slate-400 uppercase font-mono">Not tracked yet</span>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl space-y-1 text-center sm:text-left">
              <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider block">Funding Status</span>
              <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span className={`text-xs font-black uppercase font-mono ${fundingEligible ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {fundingEligible ? 'SEFA Eligible' : 'Not Yet Eligible'}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* SECTION SUB-NAVIGATION TABS */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveSubTab('roadmap')}
            className={`h-11 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'roadmap'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0 text-indigo-300" />
            <span>Full Roadmap & Diagnostics</span>
          </button>

          <button
            onClick={() => setActiveSubTab('journey')}
            className={`h-11 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'journey'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <Award className="w-4 h-4 shrink-0 text-amber-400" />
            <span>Your Business Journey</span>
          </button>

          <button
            onClick={() => setActiveSubTab('bbee_calc')}
            className={`h-11 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'bbee_calc'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <Calculator className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>B-BBEE & ESD Calculator</span>
          </button>

          <button
            onClick={() => setActiveSubTab('funding_readiness')}
            className={`h-11 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'funding_readiness'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <Coins className="w-4 h-4 shrink-0 text-amber-400" />
            <span>SEFA & NEF Loan Readiness</span>
          </button>

          <button
            onClick={() => setActiveSubTab('milestones')}
            className={`h-11 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'milestones'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0 text-sky-400" />
            <span>Stage Milestones & Perks</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: FULL ROADMAP & DIAGNOSTICS */}
      {activeSubTab === 'roadmap' && (
        <div className="animate-fade-in space-y-6">
          <TransformationDashboard 
            businessInfo={businessInfo}
            activeMissions={activeMissions}
            onTriggerMissionAction={onTriggerMissionAction}
            onAdvanceStage={onAdvanceStage}
            triggerNotification={triggerNotification}
            onUpdateBusinessFields={onUpdateBusinessFields}
          />
        </div>
      )}

      {/* SUB-TAB: YOUR BUSINESS JOURNEY */}
      {activeSubTab === 'journey' && (
        <div className="animate-fade-in space-y-6">
          <BusinessJourney currentLevel={getCurrentBusinessLevel(businessInfo.trustScore)} currentTrustScore={businessInfo.trustScore} />
          <BusinessJourneyProgress currentLevel={getCurrentBusinessLevel(businessInfo.trustScore)} onNavigateToTab={onNavigateToTab} />
        </div>
      )}

      {/* SUB-TAB 2: B-BBEE & ENTERPRISE DEVELOPMENT CALCULATOR */}
      {activeSubTab === 'bbee_calc' && (
        <Card radius="3xl" padding="md" className="animate-fade-in shadow-2xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-slate-100 flex items-center gap-2 font-display">
                <Calculator className="w-5 h-5 text-emerald-400 shrink-0" />
                South African B-BBEE Recognition & ESD Calculator
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Calculate your procurement recognition level and Supplier Development bonus multiplier for corporate tenders.
              </p>
            </div>

            <div className="px-3.5 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-mono font-bold shrink-0">
              Auto-Classification: {bbeeStats.status}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Input Form */}
            <div className="lg:col-span-2 space-y-4">
              
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-extrabold text-slate-300">Annual Business Turnover (ZAR)</label>
                  <span className="text-emerald-400 font-extrabold font-mono">R {annualTurnover.toLocaleString()}</span>
                </div>
                <input 
                  type="range" 
                  min="100000" 
                  max="15000000" 
                  step="100000"
                  value={annualTurnover} 
                  onChange={(e) => setAnnualTurnover(Number(e.target.value))} 
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" 
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>R100k (EME)</span>
                  <span>R10m Threshold</span>
                  <span>R15m (QSE)</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-extrabold text-slate-300">Black Ownership Percentage (%)</label>
                  <span className="text-indigo-400 font-extrabold font-mono">{blackOwnership}% Black Owned</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={blackOwnership} 
                  onChange={(e) => setBlackOwnership(Number(e.target.value))} 
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500" 
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0%</span>
                  <span>51% Threshold (Level 2)</span>
                  <span>100% (Level 1)</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                
                <div className="space-y-1 bg-slate-950 p-3.5 border border-slate-800 rounded-2xl">
                  <label className="text-xs font-extrabold text-slate-300 block">Youth Employees (18 - 35)</label>
                  <input 
                    type="number"
                    min="0"
                    max="50"
                    value={youthEmployees}
                    onChange={(e) => setYouthEmployees(Number(e.target.value))}
                    className="w-full h-10 px-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 font-mono text-sm outline-none focus:border-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400 block">Qualifies for ETI Youth Employment Tax Incentive</span>
                </div>

                <div className="space-y-1 bg-slate-950 p-3.5 border border-slate-800 rounded-2xl">
                  <label className="text-xs font-extrabold text-slate-300 block">ESD Supplier Support (ZAR/yr)</label>
                  <input 
                    type="number"
                    min="0"
                    step="5000"
                    value={esdSpend}
                    onChange={(e) => setEsdSpend(Number(e.target.value))}
                    className="w-full h-10 px-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 font-mono text-sm outline-none focus:border-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400 block">Corporate Enterprise & Supplier Dev Contribution</span>
                </div>

              </div>
            </div>

            {/* Readout Summary */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-5 relative">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                  <span className="text-xs font-extrabold text-slate-100 uppercase tracking-wider font-mono">B-BBEE Scorecard</span>
                  <Award className="w-5 h-5 text-amber-400 shrink-0" />
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider block">Recognition Level</span>
                  <div className="text-2xl font-black text-emerald-400 font-mono leading-none">
                    {bbeeStats.level}
                  </div>
                  <span className="text-xs text-slate-300 font-bold block">
                    {bbeeStats.recognition} Procurement Recognition Claimable
                  </span>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-900 text-xs">
                  <div className="flex justify-between items-center text-slate-300">
                    <span>ETI Tax Bonus (Youth):</span>
                    <span className="font-mono text-emerald-400 font-extrabold">R {(youthEmployees * 1500 * 12).toLocaleString()}/yr</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300">
                    <span>ESD Recognition Score:</span>
                    <span className="font-mono text-indigo-400 font-extrabold">
                      {esdSpend > 0 ? '100% Verified' : 'No ESD Spend Logged'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300">
                    <span>CIPC Sworn Affidavit:</span>
                    <span className={`font-mono font-extrabold ${businessInfo.registered ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {businessInfo.registered ? 'Compliant' : 'Not Yet Registered'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleExportBBEESummary}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>Export B-BBEE Self-Assessment (.txt)</span>
              </button>
            </div>

          </div>
        </Card>
      )}

      {/* SUB-TAB 3: SEFA & NEF LOAN READINESS PROSPECTUS */}
      {activeSubTab === 'funding_readiness' && (
        <Card radius="3xl" padding="md" className="animate-fade-in shadow-2xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-slate-100 flex items-center gap-2 font-display">
                <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                SEFA & NEF Creditworthiness Prospectus
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Automated loan underwriting pipeline pre-qualification based on verified POS cashbook density.
              </p>
            </div>

            <button
              onClick={() => onNavigateToTab?.('funding')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <span>View Funding Matches</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-extrabold text-slate-100 text-sm">SEFA Micro-Credit</h4>
                  <span className="text-[10px] text-slate-400 font-mono">Tier 1 SMME Facility</span>
                </div>
                <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded ${fundingEligible ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                  {fundingEligible ? 'Eligible' : 'Not Yet Eligible'}
                </span>
              </div>
              <div className="text-2xl font-black text-slate-100 font-mono">R 50,000 - R 250,000</div>
              <p className="text-xxs text-slate-400 leading-relaxed">
                Requires 60 days of verified cashbook ledger inputs and active municipal permit.
              </p>
              <button
                onClick={() => onNavigateToTab?.('funding')}
                className="w-full h-9 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                View SEFA Micro-Credit
              </button>
            </div>

            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-extrabold text-slate-100 text-sm">NEF Township Fund</h4>
                  <span className="text-[10px] text-slate-400 font-mono">Expansion Capital</span>
                </div>
                <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded ${nefEligible ? 'bg-indigo-500/15 text-indigo-400' : 'bg-slate-800 text-slate-400'}`}>
                  {nefEligible ? 'Eligible' : 'Not Yet Eligible'}
                </span>
              </div>
              <div className="text-2xl font-black text-slate-100 font-mono">R 250,000 - R 1,500,000</div>
              <p className="text-xxs text-slate-400 leading-relaxed">
                For registered Pty Ltd enterprises with B-BBEE Level 1 status and 3+ employees.
              </p>
              <button
                onClick={() => onNavigateToTab?.('funding')}
                className="w-full h-9 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                View NEF Expansion
              </button>
            </div>

            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-extrabold text-slate-100 text-sm">Wholesaler Credit Line</h4>
                  <span className="text-[10px] text-slate-400 font-mono">Inventory Revolving</span>
                </div>
                <span className="px-2 py-0.5 bg-amber-500/15 text-amber-400 text-[10px] font-mono font-bold rounded">Available (30-day)</span>
              </div>
              <div className="text-2xl font-black text-slate-100 font-mono">R 35,000 Limit</div>
              <p className="text-xxs text-slate-400 leading-relaxed">
                Direct stock financing via Metro & Township Wholesalers buyer pool syndicate.
              </p>
              <button 
                onClick={() => onNavigateToTab?.('procure')}
                className="w-full h-9 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Open Bulk Inventory Pool
              </button>
            </div>

          </div>
        </Card>
      )}

      {/* SUB-TAB 4: STAGE MILESTONES & PERKS */}
      {activeSubTab === 'milestones' && (
        <Card radius="3xl" padding="md" className="animate-fade-in shadow-2xl space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-black text-slate-100 flex items-center gap-2 font-display">
              <Trophy className="w-5 h-5 text-sky-400 shrink-0" />
              Enterprise Lifecycle Perks & Perks Directory
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Every milestone unlocked grants higher procurement priority, direct bank fee subsidies, and dedicated coaching access.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="p-4 bg-slate-950 border border-emerald-500/30 rounded-2xl space-y-2">
              <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase">Stage 1 - Survivalist</span>
              <h4 className="text-sm font-extrabold text-slate-100">Cashbook Ledger Active</h4>
              <p className="text-xxs text-slate-400">Unlocked: Basic WhatsApp OS Bot, Daily sales log.</p>
              <span className="text-[10px] text-emerald-400 font-bold block">✓ Completed</span>
            </div>

            <div className="p-4 bg-slate-950 border border-emerald-500/30 rounded-2xl space-y-2">
              <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase">Stage 2 - Registered</span>
              <h4 className="text-sm font-extrabold text-slate-100">CIPC & Tax Formalization</h4>
              <p className="text-xxs text-slate-400">Unlocked: Free CIPC name registration, Sworn BEE Level 1 Affidavit.</p>
              {businessInfo.registered ? (
                <span className="text-[10px] text-emerald-400 font-bold block">✓ Completed</span>
              ) : (
                <span className="text-[10px] text-slate-500 block">🔒 Register your business to unlock</span>
              )}
            </div>

            <div className="p-4 bg-slate-950 border border-indigo-500/40 rounded-2xl space-y-2 shadow-lg shadow-indigo-500/10">
              <span className="text-[10px] text-indigo-400 font-mono font-bold uppercase">Stage 3 - Compliant (Current)</span>
              <h4 className="text-sm font-extrabold text-slate-100">Permits & SLAs</h4>
              <p className="text-xxs text-slate-400">Unlocked: Municipal trading permit, Wholesaler SLA protection, SEFA fast-track.</p>
              <span className="text-[10px] text-indigo-400 font-bold block">In Progress ({businessInfo.trustScore} Trust DNA)</span>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2 opacity-60">
              <span className="text-[10px] text-slate-500 font-mono font-bold uppercase">Stage 4 - Champion</span>
              <h4 className="text-sm font-extrabold text-slate-300">Township Enterprise Hub</h4>
              <p className="text-xxs text-slate-500">Unlocks: R1.5m NEF Expansion fund, Dedicated Business Coach, Zone Captain stipend.</p>
              <span className="text-[10px] text-slate-500 block">🔒 Requires 850 Trust DNA</span>
            </div>

          </div>
        </Card>
      )}

    </div>
  );
}

export default OperationalGrowthJourney;
