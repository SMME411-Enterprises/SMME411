// src/components/dna/BusinessDNADisplay.tsx

import React, { useState, useEffect } from 'react';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { 
  ShieldCheck, 
  Sparkles, 
  TrendingUp, 
  FileText, 
  CheckCircle, 
  Layers, 
  Activity, 
  Download,
  Award,
  AlertCircle
} from 'lucide-react';
import { BusinessDNA, BusinessDNAEngine } from '../../lib/dna/BusinessDNA';
import { DNACentralDisplay } from './DNACentralDisplay';

interface BusinessDNADisplayProps {
  businessId: string;
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function BusinessDNADisplay({ businessId, onTriggerNotification }: BusinessDNADisplayProps) {
  const [dna, setDna] = useState<BusinessDNA | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [generatingCertificate, setGeneratingCertificate] = useState<boolean>(false);

  const engine = new BusinessDNAEngine();

  useEffect(() => {
    fetchDNA();
  }, [businessId]);

  const fetchDNA = async () => {
    setLoading(true);
    try {
      // Simulate real calculation based on engine
      const res = await engine.calculateDNA(businessId);
      setDna(res);
    } catch (e) {
      console.error('Error fetching Business DNA:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (actionName: string) => {
    if (onTriggerNotification) {
      onTriggerNotification(
        "Action Initiated",
        `Redirecting to correct modal or terminal module to complete: "${actionName}".`,
        "info"
      );
    }
  };

  // There is no real PDF export or cryptographic signing wired up here --
  // this used to claim an "official cryptographically signed... certificate"
  // was "transferred to your secure wallet... under CIPC guidelines", none
  // of which is true (no file is produced, no CIPC process is involved,
  // there is no wallet). Being honest that this is a preview-only action.
  const handleDownloadReport = () => {
    setGeneratingCertificate(true);
    if (onTriggerNotification) {
      onTriggerNotification(
        "Preparing Summary...",
        "This is a self-reported SMME411 Business DNA™ summary, not an official or cryptographically signed certificate.",
        "info"
      );
    }
    setTimeout(() => {
      setGeneratingCertificate(false);
      if (onTriggerNotification) {
        onTriggerNotification(
          "Preview Only",
          "PDF export isn't wired up yet in this demo -- nothing was saved to a wallet or filed with CIPC.",
          "info"
        );
      }
    }, 1800);
  };

  if (loading || !dna) {
    return (
      <div className="bg-slate-950 p-10 rounded-2xl border border-slate-800 text-center space-y-3">
        <Activity className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
        <p className="text-xxs text-slate-400 font-mono">CALCULATING BUSINESS DNA SCORECARD...</p>
      </div>
    );
  }

  // Format components for Recharts Radar
  const radarChartData = [
    { subject: 'Trust', score: dna.components.trust, fullMark: 200 },
    { subject: 'Compliance', score: dna.components.compliance, fullMark: 200 },
    { subject: 'Financial', score: dna.components.financial, fullMark: 200 },
    { subject: 'Growth', score: dna.components.growth, fullMark: 200 },
    { subject: 'Funding', score: dna.components.funding, fullMark: 200 },
    { subject: 'Market', score: dna.components.market, fullMark: 200 },
  ];

  const getGradingColor = (grade: string) => {
    if (grade.startsWith('A')) return 'text-emerald-400 border-emerald-950/40 bg-emerald-500/10';
    if (grade.startsWith('B')) return 'text-indigo-400 border-indigo-950/40 bg-indigo-500/10';
    if (grade.startsWith('C')) return 'text-amber-500 border-amber-950/40 bg-amber-500/10';
    return 'text-rose-400 border-rose-950/40 bg-rose-500/10';
  };

  return (
    <div className="space-y-6 pt-2" id="business-dna-outer-panel">
      
      {/* SCORECARD HERO PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Left score highlight (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-indigo-950/40 to-slate-950 p-6 rounded-2xl border border-indigo-950/40 flex flex-col justify-between text-center space-y-4">
          <div className="space-y-1">
            <h3 className="text-xxs font-extrabold text-indigo-400 uppercase tracking-widest font-mono">Sovereign Asset Rating</h3>
            <h4 className="text-sm font-black text-slate-100">Business DNA™ Profile</h4>
            <p className="text-[10px] text-slate-400">Underwritten by decentralised Kasi connected OS telemetry</p>
          </div>

          <div className="py-4 relative flex flex-col items-center justify-center">
            <div className="w-32 h-32 rounded-full border-2 border-dashed border-indigo-900/40 flex flex-col items-center justify-center bg-slate-950/80 shadow-2xl">
              <span className="text-3xl font-black text-slate-100 font-mono tracking-tighter">{dna.overall}</span>
              <span className={`text-[10px] uppercase font-mono px-2.5 py-0.5 rounded-full border mt-1.5 font-bold ${getGradingColor(dna.grade)}`}>
                Grade {dna.grade}
              </span>
            </div>
            
            <div className="absolute -bottom-1 -right-1 bg-slate-900/80 text-slate-400 text-[10px] p-2 py-1 rounded-lg border border-slate-800 font-mono flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              Self-Reported
            </div>
          </div>

          <div className="text-xxs text-slate-400 leading-normal border-t border-slate-900 pt-3">
            <strong>Single score. Complete picture.</strong> Combines this business's own verification, compliance, and financial signals -- not an independently audited rating.
          </div>
        </div>

        {/* Radar Chart (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between min-h-[280px]">
          <div className="pb-2 border-b border-slate-900">
            <h4 className="text-xxs font-black text-slate-300 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-indigo-400" />
              Sovereign Vector Radar Map
            </h4>
            <p className="text-[10px] text-slate-500">Isometric radar vector outlining operational health parameters (max 200 per node)</p>
          </div>

          <div className="h-[210px] w-full font-mono text-[9px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarChartData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="subject" stroke="#64748b" style={{ fontSize: '10px', fontWeight: 'bold' }} />
                <PolarRadiusAxis angle={30} domain={[0, 200]} stroke="#475569" style={{ fontSize: '8px' }} />
                <Radar name="Business DNA Value" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* COMPONENT BREAKDOWN PROGRESS BARS */}
      <div className="bg-slate-950 p-5 border border-slate-800 rounded-2xl space-y-4">
        <div>
          <h3 className="text-xxs font-black text-slate-300 uppercase tracking-widest font-mono">Weighted Underwriting Vector Nodes</h3>
          <p className="text-[10px] text-slate-500 mt-0.5">Continuous auditing scores mapped matching real-time micro-economic records</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DNAComponent name="Trust & Reputation Core" score={dna.components.trust} max={200} color="#10B981" desc="Credibility, background KYC checks, customer review ratios" />
          <DNAComponent name="B-BBEE & Permit Compliance" score={dna.components.compliance} max={200} color="#F59E0B" desc="CIPC status, SARS custom Tax validation, POPIA guidelines" />
          <DNAComponent name="Underwritten Cashflow Financials" score={dna.components.financial} max={200} color="#6366F1" desc="Weekly ledger logs, margins evaluation, aggregate revenues" />
          <DNAComponent name="Organic Scale Growth Score" score={dna.components.growth} max={200} color="#8B5CF6" desc="Active campaign conversions, referral ratios, mission speed" />
          <DNAComponent name="Capital Funding Readiness" score={dna.components.funding} max={200} color="#EC4899" desc="Revolving facility utilization, audit compliance clear profiles" />
          <DNAComponent name="Marketplace Aggressive Moat" score={dna.components.market} max={200} color="#14B8A6" desc="Wholesale cooperative buying spots taken, logistics scores" />
        </div>
      </div>

      {/* KEY INSIGHTS & ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Key Insights (6 cols) */}
        <div className="lg:col-span-6 bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[9px] text-emerald-400 font-extrabold uppercase tracking-widest font-mono flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> AI Engine Insights
            </span>
            <h3 className="text-xxs font-black text-slate-300 uppercase tracking-widest font-mono mt-1">Underwriting Analytics</h3>
          </div>

          <ul className="space-y-2.5 text-xxs text-slate-300 pr-1 flex-1">
            {dna.insights.map((insight, idx) => (
              <li key={idx} className="flex gap-2 items-start leading-normal">
                <span className="text-emerald-400 text-sm mt-0.5">✓</span>
                <span>{insight}</span>
              </li>
            ))}
          </ul>

          <div className="p-2 border border-slate-900 bg-slate-900/40 rounded-lg text-[8.5px] text-slate-500">
            *Insights are calculated from this business's own verification, compliance, and financial component scores above.
          </div>
        </div>

        {/* Recommended Actions (6 cols) */}
        <div className="lg:col-span-6 bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[9px] text-indigo-400 font-extrabold uppercase tracking-widest font-mono flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> High-Yield Interventions
            </span>
            <h3 className="text-xxs font-black text-slate-300 uppercase tracking-widest font-mono mt-1">Actions to Boost Grade</h3>
          </div>

          <div className="space-y-2.5 flex-1 pt-1">
            {dna.recommendedActions.map((action, idx) => (
              <button 
                key={idx} 
                onClick={() => handleActionClick(action)}
                className="w-full text-left p-2.5 bg-slate-900 border border-slate-800 hover:border-indigo-800 rounded-xl flex items-center justify-between text-xxs font-medium text-slate-300 transition-all font-sans active:scale-[0.98]"
              >
                <span>{action}</span>
                <span className="text-indigo-400 font-bold ml-2">Improve +30 pts →</span>
              </button>
            ))}
          </div>

          {/* Download certificate button */}
          <button
            onClick={handleDownloadReport}
            disabled={generatingCertificate}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-900 text-white font-extrabold text-xxs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            {generatingCertificate ? 'Preparing Summary...' : 'Preview DNA Report (Demo)'}
          </button>
        </div>

      </div>

      {/* Stakeholder Trust Badge */}
      <div className="bg-gradient-to-r from-emerald-950/20 to-teal-950/20 border border-emerald-950/30 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 text-sm">
            <Award className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <strong className="text-slate-100 text-xs block font-bold leading-none">SMME411 Business DNA™ Score</strong>
            <span className="text-[9.5px] text-slate-400 block mt-1">Self-reported, not an official B-BBEE certificate</span>
          </div>
        </div>
        <div className="text-[10px] text-emerald-400/80 font-mono text-center sm:text-right">
          Not endorsed by any municipality, bank, or funder.
        </div>
      </div>

    </div>
  );
}

// Internal reusable progress gauge component
function DNAComponent({ name, score, max, color, desc }: { name: string, score: number, max: number, color: string, desc?: string }) {
  const percentage = Math.round((score / max) * 100);
  return (
    <div className="bg-slate-900/60 border border-slate-800/60 p-3.5 rounded-xl space-y-2">
      <div className="flex justify-between items-center text-[10.5px]">
        <span className="text-slate-200 font-semibold">{name}</span>
        <span className="font-mono text-slate-300">{score} / {max} <span className="text-[9px] text-slate-500">({percentage}%)</span></span>
      </div>
      <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
        <div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${percentage}%`, backgroundColor: color }} />
      </div>
      {desc && (
        <p className="text-[9px] text-slate-500 leading-snug">{desc}</p>
      )}
    </div>
  );
}
export default BusinessDNADisplay;
