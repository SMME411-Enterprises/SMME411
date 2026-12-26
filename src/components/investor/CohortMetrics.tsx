// src/components/investor/CohortMetrics.tsx

import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Coins, 
  Database, 
  Users, 
  FileText, 
  ShieldCheck, 
  HelpCircle,
  Sparkles,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import { UnitEconomicsCalculator } from '../../lib/investor/UnitEconomics';
import { Card } from '../ui/Card';

interface CohortData {
  cohort: string;
  size: number;
  retention: {
    month1: number;
    month3: number;
    month6: number;
    month12: number;
  };
  scoreImprovement: number;
}

export function CohortMetrics() {
  const [cohorts, setCohorts] = useState<CohortData[]>([]);
  const [isCohortDataIllustrative, setIsCohortDataIllustrative] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState<'retention' | 'score'>('retention');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [realBusinessCount, setRealBusinessCount] = useState<number | null>(null);
  const [realCertifiedEventCount, setRealCertifiedEventCount] = useState<number | null>(null);

  // No real cohort-retention analytics pipeline exists yet (GET
  // /api/investor/cohorts honestly returns an empty list + demo: true,
  // per its own code comment). This illustrative preview is shown, openly
  // labeled as such, instead of pretending these are measured numbers.
  const staticCohortFallback: CohortData[] = [
    { cohort: 'Q1 Cohort', size: 240, retention: { month1: 98, month3: 92, month6: 86, month12: 81 }, scoreImprovement: 34 },
    { cohort: 'Q2 Cohort', size: 310, retention: { month1: 99, month3: 94, month6: 88, month12: 83 }, scoreImprovement: 38 },
    { cohort: 'Q3 Cohort', size: 420, retention: { month1: 99, month3: 95, month6: 91, month12: 85 }, scoreImprovement: 42 },
    { cohort: 'Q4 Cohort', size: 550, retention: { month1: 100, month3: 97, month6: 93, month12: 89 }, scoreImprovement: 46 }
  ];

  useEffect(() => {
    fetchCohortData();
    loadRealCounts();
  }, []);

  const fetchCohortData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/investor/cohorts');
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.cohorts) && data.cohorts.length > 0) {
          setCohorts(data.cohorts);
          setIsCohortDataIllustrative(false);
          setIsLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Using illustrative fallback for cohort data:', e);
    }
    setCohorts(staticCohortFallback);
    setIsCohortDataIllustrative(true);
    setIsLoading(false);
  };

  // GET /api/investor/platform-stats (backend/routes/investors.js) -- a real
  // server-side (service-role) read, not a direct anon-key client query.
  // `businesses` SELECT is owner-scoped under RLS since
  // supabase/migrations/402_fix_business_ownership.sql, so querying it
  // directly from this browser client (as this used to do) returned 0/1 for
  // any investor viewing this page instead of the real platform total;
  // funding_applications and business_referrals are likewise scoped to the
  // owning row, not platform totals, and there is no real
  // supplier-transaction-volume or "data moat" count tracked anywhere yet.
  const loadRealCounts = async () => {
    try {
      const res = await fetch('/api/investor/platform-stats');
      if (!res.ok) throw new Error(`platform-stats request failed: ${res.status}`);
      const data = await res.json();
      setRealBusinessCount(typeof data?.realBusinessCount === 'number' ? data.realBusinessCount : null);
      setRealCertifiedEventCount(typeof data?.realCertifiedEventCount === 'number' ? data.realCertifiedEventCount : null);
    } catch (e) {
      console.warn('Could not load real platform stats:', e);
      setRealBusinessCount(null);
      setRealCertifiedEventCount(null);
    }
  };

  // UnitEconomicsCalculator has no real revenue data to compute against --
  // `businesses` has no revenue column, and the only revenue source
  // (fact_sales_transactions) isn't aggregated anywhere. calculate([])
  // returns its documented default assumptions (R50k/mo marketing spend,
  // 1000 assumed users, etc.), not a measured result -- the UI below now
  // labels this section as modeled/illustrative rather than live metrics.
  const calculator = new UnitEconomicsCalculator();
  const eco = calculator.calculate([]);

  return (
    <div className="space-y-6 pt-2" id="cohort-metrics-container">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-950 p-5 rounded-2xl border border-slate-800">
        <div>
          <h2 className="font-extrabold text-slate-100 text-sm flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-emerald-400" />
            Investor Intelligence Dashboard
          </h2>
          <p className="text-xxs text-slate-400 mt-0.5">Auditable cohort mechanics, unit economics underwritings, and marketplace data moats</p>
        </div>
        <Card radius="xl" padding="none" className="flex p-1 text-xxs font-mono">
          <button 
            onClick={() => setSelectedMetric('retention')}
            className={`px-3.5 py-1.5 rounded-lg transition-all font-black uppercase ${
              selectedMetric === 'retention' 
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Retention Rate
          </button>
          <button 
            onClick={() => setSelectedMetric('score')}
            className={`px-3.5 py-1.5 rounded-lg transition-all font-black uppercase ${
              selectedMetric === 'score' 
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Score Improvement
          </button>
        </Card>
      </div>

      {isCohortDataIllustrative && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 p-3 rounded-2xl flex items-start gap-2.5 text-xxs">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Illustrative Preview:</strong> No real cohort-retention tracking pipeline exists yet, so the retention/score chart below shows an illustrative example of the shape that data will take, not measured results. The Unit Economics card uses the calculator's documented default assumptions rather than live revenue data.
          </p>
        </div>
      )}

      {/* Cohort Retention Chart */}
      <div className="bg-slate-950 p-5 border border-slate-800 rounded-2xl space-y-4">
        <div>
          <h3 className="text-xxs font-black text-slate-300 uppercase tracking-widest font-mono flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-emerald-400" />
            {selectedMetric === 'retention' ? 'Merchant Retention Performance by Cohort' : 'Merchant Score Growth Performance by Cohort'}
          </h3>
          <p className="text-[10px] text-slate-500 font-sans mt-0.5">
            {selectedMetric === 'retention'
              ? 'Measures of underwritten informal traders logging continuous ledgers across 1, 3, 6, and 12-month frames.'
              : 'Measures the average Business DNA™ score improvement of the cohort since setup onboarding.'}
          </p>
        </div>
        
        <div className="h-[260px] w-full font-mono text-[9px] pt-2">
          {selectedMetric === 'retention' ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cohorts} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#101826" />
                <XAxis dataKey="cohort" stroke="#4b5563" />
                <YAxis label={{ value: 'Retention %', angle: -90, position: 'insideLeft', fill: '#4b5563', style: { fontSize: '8px', textAnchor: 'middle' } }} stroke="#4b5563" domain={[50, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="retention.month1" name="Month 1" stroke="#10B981" strokeWidth={2.5} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="retention.month3" name="Month 3" stroke="#F59E0B" strokeWidth={2.5} />
                <Line type="monotone" dataKey="retention.month6" name="Month 6" stroke="#6366F1" strokeWidth={2} />
                <Line type="monotone" dataKey="retention.month12" name="Month 12" stroke="#8B5CF6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cohorts} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#101826" />
                <XAxis dataKey="cohort" stroke="#4b5563" />
                <YAxis label={{ value: 'Points Gained', angle: -90, position: 'insideLeft', fill: '#4b5563', style: { fontSize: '8px', textAnchor: 'middle' } }} stroke="#4b5563" />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="scoreImprovement" name="DNA Score Improvement (pts)" stroke="#10B981" strokeWidth={3} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
      
      {/* Unit Economics */}
      <div className="bg-slate-950 p-5 border border-slate-800 rounded-2xl space-y-4">
        <div>
          <h3 className="text-xxs font-black text-indigo-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
            <Coins className="w-4 h-4" />
            Venture Unit Economics Ledger
          </h3>
          <p className="text-[10px] text-slate-500 font-sans mt-0.5">Modeled assumptions, not live revenue data -- see note below</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800/60 p-4 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Customer Acquisition Cost</span>
              <span className="text-sm font-bold text-slate-100 block mt-1 font-mono">R {eco.cac.toFixed(2)}</span>
            </div>
            <span className="text-[9.5px] text-slate-400 mt-2">
              Assumes R50,000/mo marketing spend
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800/60 p-4 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Avg Revenue Per User</span>
              <span className="text-sm font-bold text-slate-100 block mt-1 font-mono">R {eco.arpu.toFixed(2)}</span>
            </div>
            <span className="text-[9.5px] text-slate-400 mt-2">
              Modeled on an assumed 1,000 active users
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800/60 p-4 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Payback Period</span>
              <span className="text-sm font-bold text-amber-400 block mt-1 font-mono">{eco.paybackPeriod.toFixed(1)} Months</span>
            </div>
            <span className="text-[9.5px] text-slate-400 mt-2">
              Industry average: 6-12 months
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800/60 p-4 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Customer Lifetime Value</span>
              <span className="text-sm font-bold text-emerald-400 block mt-1 font-mono">R {eco.ltv.toLocaleString()}</span>
            </div>
            <span className="text-[9.5px] text-indigo-400 font-semibold mt-2">
              LTV:CAC = {eco.ltvToCac.toFixed(1)}:1 Ratio
            </span>
          </div>
        </div>
        <p className="text-[9px] text-slate-500 italic leading-normal">
          *Modeled on a fixed set of documented assumptions (R50,000/mo marketing spend, 1,000 assumed active users, 18-month average customer lifespan) -- no real revenue-aggregation pipeline is wired up yet, so these are not computed from live platform revenue.
        </p>
      </div>

      {/* Marketplace Liquidity & Data Moat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Marketplace Liquidity (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-xxs font-black text-indigo-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-400" />
              Ecosystem & Marketplace Liquidity
            </h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Platform-wide totals where a real count exists; "Not tracked" otherwise</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-900 border border-slate-800/45 p-3 rounded-xl text-center">
              <div className="text-base text-teal-400 mb-1">🔄</div>
              <strong className="text-sm text-slate-100 font-mono block">Not Tracked</strong>
              <span className="text-[9px] text-slate-400 block mt-0.5 leading-snug">Supplier Txns (30d)</span>
            </div>

            <div className="bg-slate-900 border border-slate-800/45 p-3 rounded-xl text-center">
              <div className="text-base text-amber-500 mb-1">🏦</div>
              <strong className="text-sm text-slate-100 font-mono block">Not Tracked</strong>
              <span className="text-[9px] text-slate-400 block mt-0.5 leading-snug">Funding Applications</span>
            </div>

            <div className="bg-slate-900 border border-slate-800/45 p-3 rounded-xl text-center">
              <div className="text-base text-indigo-400 mb-1">👥</div>
              <strong className="text-sm text-slate-100 font-mono block">Not Tracked</strong>
              <span className="text-[9px] text-slate-400 block mt-0.5 leading-snug">Referrals (30d)</span>
            </div>
          </div>

          <p className="text-[9px] text-slate-500 italic leading-normal">
            *Funding applications and referrals are scoped per-business under row-level security; no platform-wide aggregate endpoint exists yet to total them across all businesses for this view.
          </p>
        </div>

        {/* Data Moat (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-indigo-950/40 to-slate-950 p-5 rounded-2xl border border-indigo-950/45 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-xxs font-black text-indigo-300 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <Database className="w-4 h-4 text-purple-400" />
              The Sovereign Data Moat
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Real platform counts, where a count can be read under current RLS policies</p>
          </div>

          <div className="space-y-2 font-mono">
            <div className="flex justify-between items-center py-1 border-b border-indigo-900/30">
              <span className="text-[10px] text-slate-400">Businesses Onboarded</span>
              <strong className="text-[11px] text-emerald-400">
                {realBusinessCount !== null ? `${realBusinessCount.toLocaleString()} businesses` : 'Loading…'}
              </strong>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-indigo-900/30">
              <span className="text-[10px] text-slate-400">Transaction Records</span>
              <strong className="text-[11px] text-slate-500">Not Tracked</strong>
            </div>
            <div className="flex justify-between items-center py-1 pb-2">
              <span className="text-[10px] text-slate-400">Compliance Audit Events</span>
              <strong className="text-[11px] text-amber-500">
                {realCertifiedEventCount !== null ? `${realCertifiedEventCount.toLocaleString()} events` : 'Loading…'}
              </strong>
            </div>
          </div>

          <div className="bg-indigo-950/50 p-2.5 rounded-lg border border-indigo-900/40 text-[9.5px] text-slate-300 leading-relaxed">
            Businesses Onboarded and Compliance Audit Events above are live counts from the <code>businesses</code> and <code>certificate_audit_logs</code> tables. There is no aggregated sales-transaction-volume pipeline yet, so that row is honestly marked "Not Tracked" rather than estimated.
          </div>
        </div>
      </div>
    </div>
  );
}
export default CohortMetrics;
