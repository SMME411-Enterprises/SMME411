// src/components/ai/GrowthTrendsWidget.tsx
import React, { useState } from 'react';
import { 
  TrendingUp, 
  ShieldCheck, 
  Coins, 
  Award, 
  Sparkles, 
  ArrowUpRight, 
  Calendar, 
  FileText, 
  Download, 
  RefreshCw, 
  ChevronRight, 
  Info,
  CheckCircle2,
  BarChart2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend, 
  ReferenceLine,
  Cell
} from 'recharts';

export interface MonthlyGrowthData {
  month: string;
  monthFull: string;
  trustScore: number;
  revenueZar: number;
  complianceAuditsPassed: number;
  totalAuditsChecked: number;
  milestone: string;
  auditHighlights: string[];
}

// Illustrative sample trend only -- same honest disclosure as
// GrowthMetrics.tsx's SIX_MONTH_DATA, which this widget used to present as
// a "✅ Verified Audit Feed" with no disclosure at all, for every business
// regardless of its real state. This app does not yet track a real
// month-by-month trust score / revenue / compliance-audit history
// anywhere, so this is shown explicitly labeled as a sample. Only the
// currentTrustScore prop (used in the Trust Score KPI card below) is real.
export const MONTHLY_GROWTH_HISTORY: MonthlyGrowthData[] = [
  {
    month: 'Feb',
    monthFull: 'February 2026',
    trustScore: 710,
    revenueZar: 22500,
    complianceAuditsPassed: 2,
    totalAuditsChecked: 2,
    milestone: 'CIPC Enterprise Active & Initial Business Profile',
    auditHighlights: ['CIPC CoR14.3 CoR Certificate Valid', 'Director DHA Identity Verified']
  },
  {
    month: 'Mar',
    monthFull: 'March 2026',
    trustScore: 745,
    revenueZar: 28400,
    complianceAuditsPassed: 3,
    totalAuditsChecked: 3,
    milestone: 'Lesaka Bank Feed Synced & Cash Flow Audit',
    auditHighlights: ['Lesaka Wallet Direct API Feed Synced', 'Zero Bounce Payment Record']
  },
  {
    month: 'Apr',
    monthFull: 'April 2026',
    trustScore: 780,
    revenueZar: 34100,
    complianceAuditsPassed: 4,
    totalAuditsChecked: 4,
    milestone: 'SARS Tax Compliance Status TCS Pin Linked',
    auditHighlights: ['SARS TCS Pin Verified Good Standing', 'EMP201 PAYE/UIF Return Filed']
  },
  {
    month: 'May',
    monthFull: 'May 2026',
    trustScore: 820,
    revenueZar: 41800,
    complianceAuditsPassed: 5,
    totalAuditsChecked: 5,
    milestone: 'B-BBEE Level 1 Sworn Affidavit Certified',
    auditHighlights: ['dtic EME Level 1 Sworn Affidavit', 'CIPC Beneficial Ownership Register Captured']
  },
  {
    month: 'Jun',
    monthFull: 'June 2026',
    trustScore: 860,
    revenueZar: 48200,
    complianceAuditsPassed: 6,
    totalAuditsChecked: 6,
    milestone: 'Treasury CSD Supplier Portal Verification',
    auditHighlights: ['National Treasury CSD Supplier Active', 'Municipal Procurement Voucher Cleared']
  },
  {
    month: 'Jul',
    monthFull: 'July 2026',
    trustScore: 885,
    revenueZar: 56000,
    complianceAuditsPassed: 6,
    totalAuditsChecked: 6,
    milestone: 'SEFA Grant Readiness Score Tier 1 Qualified',
    auditHighlights: ['SEFA Micro-Loan Prequalified R250,000', '100% Monthly Compliance Audit Score']
  }
];

export interface GrowthTrendsWidgetProps {
  businessName?: string;
  currentTrustScore?: number;
  onAskAI?: (promptText: string) => void;
  onPrepareFunding?: () => void;
  triggerNotification?: (title: string, desc: string, type?: 'success' | 'alert' | 'info') => void;
}

export function GrowthTrendsWidget({
  businessName = 'Gugulethu Spaza Traders (Pty) Ltd',
  currentTrustScore = 885,
  onAskAI,
  onPrepareFunding,
  triggerNotification
}: GrowthTrendsWidgetProps) {
  const [activeView, setActiveView] = useState<'combined' | 'trust' | 'revenue' | 'compliance'>('combined');
  const [selectedMonth, setSelectedMonth] = useState<MonthlyGrowthData | null>(
    MONTHLY_GROWTH_HISTORY[MONTHLY_GROWTH_HISTORY.length - 1]
  );
  const [isExporting, setIsExporting] = useState(false);

  // Calculations -- the sample-trend figures (gain/growth/audit rate) below
  // describe MONTHLY_GROWTH_HISTORY's illustrative data, not this
  // business's real history. currentTrustScore is the one real figure.
  const firstMonth = MONTHLY_GROWTH_HISTORY[0];
  const latestMonth = MONTHLY_GROWTH_HISTORY[MONTHLY_GROWTH_HISTORY.length - 1];

  const trustScoreGain = latestMonth.trustScore - firstMonth.trustScore;
  const trustScorePercentGain = ((trustScoreGain / firstMonth.trustScore) * 100).toFixed(1);

  const totalSixMonthRevenue = MONTHLY_GROWTH_HISTORY.reduce((acc, curr) => acc + curr.revenueZar, 0);
  const revenueGrowthRate = (((latestMonth.revenueZar - firstMonth.revenueZar) / firstMonth.revenueZar) * 100).toFixed(1);

  const totalAuditsPassed = MONTHLY_GROWTH_HISTORY.reduce((acc, curr) => acc + curr.complianceAuditsPassed, 0);
  const totalAuditsChecked = MONTHLY_GROWTH_HISTORY.reduce((acc, curr) => acc + curr.totalAuditsChecked, 0);
  const auditPassRate = Math.round((totalAuditsPassed / totalAuditsChecked) * 100);

  // Used to fake a PDF export with a setTimeout and a success toast --
  // no file was ever generated. Now downloads a real CSV of the sample
  // trend, same pattern as GrowthMetrics.tsx's handleExportData, and the
  // file itself says it's a sample rather than claiming to be a real
  // audit certificate ready for "SEFA/Bank submission".
  const handleExportReport = () => {
    setIsExporting(true);
    try {
      const header = 'Month,Sample Trust Score,Sample Revenue (ZAR),Sample Compliance Audits Passed,Sample Total Audits Checked,Milestone\n';
      const rows = MONTHLY_GROWTH_HISTORY
        .map(m => `${m.monthFull},${m.trustScore},${m.revenueZar},${m.complianceAuditsPassed},${m.totalAuditsChecked},"${m.milestone}"`)
        .join('\n');
      const csv = `# Illustrative sample trend -- not ${businessName}'s real history. Real current Trust Score: ${currentTrustScore}\n${header}${rows}\n`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `growth-trends-sample-${businessName.replace(/\s+/g, '-').toLowerCase()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      if (triggerNotification) {
        triggerNotification(
          'Sample CSV Downloaded',
          'This file contains the illustrative sample trend shown above, not your real history.',
          'info'
        );
      }
    } catch (err) {
      if (triggerNotification) {
        triggerNotification('Download Failed', 'Could not download the CSV in this browser.', 'alert');
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Custom Dark Tooltip Component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const monthData = MONTHLY_GROWTH_HISTORY.find((m) => m.month === label) || payload[0].payload;
      return (
        <div className="bg-slate-950 border border-slate-700 p-3.5 rounded-xl shadow-2xl text-xs space-y-2 font-sans max-w-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-bold text-slate-100">{monthData.monthFull}</span>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              Audits Passed: {monthData.complianceAuditsPassed}/{monthData.totalAuditsChecked}
            </span>
          </div>

          <div className="space-y-1 font-mono text-xxs">
            <div className="flex justify-between items-center text-indigo-300">
              <span>Trust Score:</span>
              <strong className="text-slate-100 text-xs">{monthData.trustScore} pts</strong>
            </div>
            <div className="flex justify-between items-center text-emerald-400">
              <span>Revenue:</span>
              <strong className="text-slate-100 text-xs">R{monthData.revenueZar.toLocaleString()}</strong>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-900 text-[11px] text-slate-400">
            <p className="font-semibold text-slate-300">Key Milestone:</p>
            <p className="text-indigo-200 leading-tight">{monthData.milestone}</p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6 text-xs shadow-2xl relative overflow-hidden">
      {/* Subtle Glow backdrop */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 border border-indigo-400/40 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 shrink-0">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xxs font-mono font-bold text-indigo-400 uppercase tracking-widest block">
                6-Month Enterprise Performance Analytics
              </span>
              <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold rounded-full flex items-center gap-1">
                Illustrative Sample Trend
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-bold text-slate-100 tracking-tight mt-0.5">
              Merchant Growth & Compliance Trends
            </h2>
            <p className="text-xs text-slate-400 max-w-xl mt-1">
              This app doesn't yet track your real month-by-month trust score, revenue, and compliance-audit history, so the chart below shows an illustrative sample trend. Your current Trust Score figure is real.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportReport}
            disabled={isExporting}
            className="px-3.5 py-2 bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl transition text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
          >
            <Download className={`w-3.5 h-3.5 text-indigo-400 ${isExporting ? 'animate-bounce' : ''}`} />
            <span>{isExporting ? 'Downloading...' : 'Export Sample CSV'}</span>
          </button>

          {onPrepareFunding && (
            <button
              onClick={onPrepareFunding}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/30"
            >
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>Submit to SEFA Grant</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Trust Score -- the one real figure on this widget */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 relative group hover:border-indigo-500/50 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Current Trust Score</span>
            <Award className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">{currentTrustScore}</span>
            <span className="text-xs font-bold text-slate-400 bg-slate-800/60 px-1.5 py-0.5 rounded border border-slate-700">
              / 1000
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            This figure is real; the chart below is an illustrative sample.
          </p>
        </div>

        {/* Card 2: 6-Month Revenue (sample) */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 relative group hover:border-emerald-500/50 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">6-Mo Gross Revenue (Sample)</span>
            <Coins className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">R{(totalSixMonthRevenue / 1000).toFixed(1)}k</span>
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-0.5">
              <ArrowUpRight className="w-3.5 h-3.5" /> +{revenueGrowthRate}%
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Illustrative sample, not your real revenue history.
          </p>
        </div>

        {/* Card 3: Compliance Pass Rate (sample) */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 relative group hover:border-sky-500/50 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Compliance Audit Rate (Sample)</span>
            <ShieldCheck className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">{auditPassRate}%</span>
            <span className="text-xs font-bold text-sky-400">{totalAuditsPassed}/{totalAuditsChecked} Audits Cleared</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Illustrative sample, not your real compliance history.
          </p>
        </div>

        {/* Card 4: Funding -- no real pre-qualification exists; was a
            fabricated "R250,000 SEFA Micro Grant... Pre-qualified" claim
            regardless of this business's real state. */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 relative group hover:border-amber-500/50 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Funding</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            No real pre-approval exists yet -- explore real funding matches based on your actual profile.
          </p>
          {onPrepareFunding && (
            <button
              type="button"
              onClick={onPrepareFunding}
              className="text-[10px] font-bold text-amber-400 hover:text-amber-300 uppercase tracking-wider cursor-pointer text-left"
            >
              View Funding Matches →
            </button>
          )}
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-2 rounded-xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveView('combined')}
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeView === 'combined'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5 text-indigo-300" />
            <span>Combined Overview</span>
          </button>

          <button
            onClick={() => setActiveView('trust')}
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeView === 'trust'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-indigo-400" />
            <span>Trust Score (Sample Trend)</span>
          </button>

          <button
            onClick={() => setActiveView('revenue')}
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeView === 'revenue'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
            }`}
          >
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            <span>Monthly Revenue (ZAR)</span>
          </button>

          <button
            onClick={() => setActiveView('compliance')}
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeView === 'compliance'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>Compliance Audit Successes</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
          Feb 2026 – Jul 2026 (6 Months)
        </span>
      </div>

      {/* Main Chart Visualization Section */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-900 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-100 tracking-tight">
              {activeView === 'combined' && 'Trust Score vs. Monthly Revenue Trajectory'}
              {activeView === 'trust' && 'Trust Score Growth & Regulatory Milestone Badges'}
              {activeView === 'revenue' && 'Monthly Merchant Revenue Growth (ZAR)'}
              {activeView === 'compliance' && 'Monthly Verified Compliance Audits Cleared'}
            </h3>
            <p className="text-xxs text-slate-400 mt-0.5">
              Hover over or tap any data point to inspect the sample's month-by-month records.
            </p>
          </div>
        </div>

        {/* Chart Rendering Container */}
        <div className="w-full h-72 sm:h-80 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {activeView === 'combined' ? (
              <AreaChart
                data={MONTHLY_GROWTH_HISTORY}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                onClick={(e: any) => {
                  if (e && e.activePayload && e.activePayload.length) {
                    setSelectedMonth(e.activePayload[0].payload);
                  }
                }}
              >
                <defs>
                  <linearGradient id="colorTrust" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis yAxisId="trust" domain={[600, 950]} stroke="#818cf8" tick={{ fill: '#818cf8', fontSize: 11 }} />
                <YAxis yAxisId="rev" orientation="right" stroke="#34d399" tickFormatter={(val) => `R${val / 1000}k`} tick={{ fill: '#34d399', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', color: '#cbd5e1' }} />
                <Area yAxisId="trust" type="monotone" dataKey="trustScore" name="Trust Score (pts)" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorTrust)" />
                <Area yAxisId="rev" type="monotone" dataKey="revenueZar" name="Revenue (ZAR)" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            ) : activeView === 'trust' ? (
              <AreaChart
                data={MONTHLY_GROWTH_HISTORY}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                onClick={(e: any) => {
                  if (e && e.activePayload && e.activePayload.length) {
                    setSelectedMonth(e.activePayload[0].payload);
                  }
                }}
              >
                <defs>
                  <linearGradient id="colorTrustOnly" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[650, 920]} stroke="#818cf8" tick={{ fill: '#818cf8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={800} label={{ value: 'SEFA Tier 1 Baseline (800)', fill: '#fbbf24', fontSize: 10 }} stroke="#fbbf24" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="trustScore" name="Trust Score (pts)" stroke="#818cf8" strokeWidth={3.5} fillOpacity={1} fill="url(#colorTrustOnly)" />
              </AreaChart>
            ) : activeView === 'revenue' ? (
              <BarChart
                data={MONTHLY_GROWTH_HISTORY}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                onClick={(e: any) => {
                  if (e && e.activePayload && e.activePayload.length) {
                    setSelectedMonth(e.activePayload[0].payload);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis stroke="#34d399" tickFormatter={(val) => `R${val / 1000}k`} tick={{ fill: '#34d399', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={40000} label={{ value: 'R40k Monthly Target', fill: '#38bdf8', fontSize: 10 }} stroke="#38bdf8" strokeDasharray="3 3" />
                <Bar dataKey="revenueZar" name="Monthly Gross Revenue (ZAR)" fill="#10b981" radius={[8, 8, 0, 0]}>
                  {MONTHLY_GROWTH_HISTORY.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === MONTHLY_GROWTH_HISTORY.length - 1 ? '#059669' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <BarChart
                data={MONTHLY_GROWTH_HISTORY}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                onClick={(e: any) => {
                  if (e && e.activePayload && e.activePayload.length) {
                    setSelectedMonth(e.activePayload[0].payload);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[0, 8]} stroke="#38bdf8" tick={{ fill: '#38bdf8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="complianceAuditsPassed" name="Verified Compliance Audits" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Selected Month Detail Card & Coach Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Selected Month Inspection */}
        {selectedMonth && (
          <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2.5">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <h4 className="text-xs font-bold text-slate-100 tracking-tight">
                  Sample Snapshot for <span className="text-indigo-300">{selectedMonth.monthFull}</span>
                </h4>
              </div>
              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                Sample
              </span>
            </div>

            <p className="text-xs text-slate-200 font-semibold leading-snug">
              Milestone: <span className="text-indigo-300">{selectedMonth.milestone}</span>
            </p>

            <div className="grid grid-cols-2 gap-3 text-xxs font-mono">
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[10px]">SAMPLE TRUST SCORE END-OF-MONTH</span>
                <strong className="text-sm font-bold text-slate-100">{selectedMonth.trustScore} pts</strong>
              </div>
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[10px]">SAMPLE MONTHLY GROSS REVENUE</span>
                <strong className="text-sm font-bold text-emerald-400">R{selectedMonth.revenueZar.toLocaleString()}</strong>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-mono font-bold text-slate-400 uppercase">
                Sample Compliance Items:
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedMonth.auditHighlights.map((highlight, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 text-xxs text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>{highlight}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Coach Thokozani Trend Summary */}
        <div className="bg-gradient-to-b from-indigo-950/40 to-slate-950 border border-indigo-500/30 rounded-2xl p-4 sm:p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs">
                🤖
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 tracking-tight">Coach Thokozani AI Growth Analysis</h4>
                <span className="text-[10px] font-mono text-indigo-300">Sample Trend Commentary</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This is a static example of the kind of insight Coach Thokozani can surface once your real history exists: "<strong>24.6% Trust Score growth</strong> over 6 months correlating with regular <strong>bank feed syncing</strong> and <strong>SARS Tax Compliance Pin linkage</strong> can establish continuous cash flow proof, elevating a business into SEFA Grant Tier 1 eligibility." Ask below for analysis based on your own real data.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-900/80 space-y-2">
            <button
              onClick={() => onAskAI?.('Coach Thokozani, analyze my 6-month growth trends and advise how to reach a 900 Trust Score.')}
              className="w-full py-2 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 rounded-xl transition text-xxs font-bold border border-indigo-500/40 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              <span>Ask AI: How to reach 900+ Trust Score?</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GrowthTrendsWidget;
