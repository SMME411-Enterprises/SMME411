import React, { useState } from 'react';
import { 
  TrendingUp, 
  Award, 
  Coins, 
  Calendar, 
  Sparkles, 
  ArrowUpRight, 
  BarChart2, 
  ShieldCheck, 
  Download, 
  RefreshCw,
  Zap,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ComposedChart,
  Line
} from 'recharts';
import { TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';

interface GrowthMetricsProps {
  businessName?: string;
  currentTrustScore?: number;
  onNavigateToTab?: (tab: string) => void;
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  className?: string;
}

// Illustrative sample trend only -- this app does not yet track a real
// month-by-month trust score / revenue history anywhere, so this is shown
// explicitly labeled as a sample to demonstrate what the real chart will
// look like once that history exists. Only the "current" KPI values below
// use the real currentTrustScore/businessName props; the trend itself is
// not this business's real data.
const SIX_MONTH_DATA = [
  { month: 'Month 1', trustScore: 520, revenue: 28500, txCount: 140, milestone: 'CIPC Verified' },
  { month: 'Month 2', trustScore: 580, revenue: 34200, txCount: 175, milestone: 'SARS TCS Active' },
  { month: 'Month 3', trustScore: 630, revenue: 41000, txCount: 210, milestone: 'POS Integrated' },
  { month: 'Month 4', trustScore: 685, revenue: 48500, txCount: 260, milestone: 'SEFA Micro Match' },
  { month: 'Month 5', trustScore: 720, revenue: 56000, txCount: 310, milestone: 'Gold Trust Badge' },
  { month: 'Month 6', trustScore: 765, revenue: 64800, txCount: 380, milestone: 'Elite Capital Tier' },
];

export function GrowthMetrics({
  businessName = 'Your Business',
  currentTrustScore = TRUST_SCORE_BASELINE,
  onNavigateToTab,
  onTriggerNotification,
  className = ''
}: GrowthMetricsProps) {
  const [activeView, setActiveView] = useState<'combined' | 'trust' | 'revenue'>('combined');
  const [timeRange, setTimeRange] = useState<'3m' | '6m' | '12m'>('6m');

  const filteredData = timeRange === '3m' ? SIX_MONTH_DATA.slice(3) : SIX_MONTH_DATA;

  const totalRevenue = filteredData.reduce((acc, curr) => acc + curr.revenue, 0);
  // The real current score for this business, not the sample trend's
  // final point -- the trend/chart above is illustrative, but this is
  // this business's own real trust score. No real historical starting
  // point exists to compute a real "gain" against, so none is shown.
  const trustScoreCurrent = currentTrustScore;

  const initialRevenue = filteredData[0].revenue;
  const currentRevenue = filteredData[filteredData.length - 1].revenue;
  const revenueGrowthPct = (((currentRevenue - initialRevenue) / initialRevenue) * 100).toFixed(1);

  const formatZAR = (value: number) => {
    return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-950/95 border border-slate-800 p-3 rounded-xl shadow-2xl space-y-2 text-xs font-mono">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-1.5">
            <span className="font-bold text-slate-200">{label}</span>
            <span className="text-[9px] bg-indigo-500/15 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30">
              {data.milestone}
            </span>
          </div>
          
          <div className="space-y-1">
            <div className="flex justify-between items-center gap-6">
              <span className="text-emerald-400 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> Trust Score:
              </span>
              <strong className="text-slate-100">{data.trustScore} / 1000</strong>
            </div>

            <div className="flex justify-between items-center gap-6">
              <span className="text-cyan-400 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" /> Revenue:
              </span>
              <strong className="text-slate-100">{formatZAR(data.revenue)}</strong>
            </div>

            <div className="flex justify-between items-center gap-6">
              <span className="text-amber-400 flex items-center gap-1">
                <BarChart2 className="w-3.5 h-3.5" /> Monthly POS Orders:
              </span>
              <strong className="text-slate-100">{data.txCount} txs</strong>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const handleExportData = () => {
    // Previously claimed a CSV was downloaded with no file ever generated.
    // The chart data itself is an illustrative sample (see header), so the
    // exported file says so too rather than presenting it as real history.
    try {
      const header = 'Month,Sample Trust Score,Sample Revenue (ZAR),Sample POS Orders,Milestone\n';
      const rows = filteredData
        .map(d => `${d.month},${d.trustScore},${d.revenue},${d.txCount},${d.milestone}`)
        .join('\n');
      const csv = `# Illustrative sample data -- not ${businessName}'s real history\n${header}${rows}\n`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `growth-metrics-sample-${timeRange}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      if (onTriggerNotification) {
        onTriggerNotification("Sample CSV Downloaded", "This file contains the illustrative sample trend shown above, not your real history.", 'info');
      }
    } catch (err) {
      if (onTriggerNotification) {
        onTriggerNotification("Download Failed", "Could not download the CSV in this browser.", 'alert');
      }
    }
  };

  return (
    <div 
      className={`bg-slate-900/95 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-2xl space-y-5 text-slate-100 relative overflow-hidden ${className}`}
      id="growth-metrics-dashboard-widget"
    >
      {/* Background Accent Mesh */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-500/10 via-emerald-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Widget Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 relative z-10">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[9px] font-mono font-bold uppercase tracking-wider">
              Illustrative Sample Trend
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[9px] font-mono font-bold uppercase tracking-wider">
              6-Month Performance
            </span>
          </div>

          <h3 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2 font-display">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            Enterprise Growth Metrics & Trust Score Velocity
          </h3>
          <p className="text-xs text-slate-400 max-w-xl font-sans">
            This app doesn't yet track your real month-by-month trust score and revenue history, so the chart below shows an illustrative sample trend. The current Trust Score figure is real, for <strong className="text-slate-200">{businessName}</strong>.
          </p>
        </div>

        {/* Top Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Toggles */}
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveView('combined')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                activeView === 'combined'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Combined
            </button>
            <button
              type="button"
              onClick={() => setActiveView('trust')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                activeView === 'trust'
                  ? 'bg-emerald-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Trust Score
            </button>
            <button
              type="button"
              onClick={() => setActiveView('revenue')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                activeView === 'revenue'
                  ? 'bg-cyan-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Revenue
            </button>
          </div>

          {/* Time Range */}
          <select
            value={timeRange}
            onChange={(e: any) => setTimeRange(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-[10px] font-mono font-bold rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
          </select>

          {/* Export button */}
          <button
            type="button"
            onClick={handleExportData}
            className="p-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-slate-100 transition cursor-pointer"
            title="Download Report"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 relative z-10 font-mono">
        {/* KPI 1: Current Trust Score (real) */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-1 relative overflow-hidden group hover:border-emerald-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold">
            <span>Current Trust Score</span>
            <Award className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-100">{trustScoreCurrent}</span>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-800/60 px-1.5 py-0.5 rounded border border-slate-700">
              / 1000
            </span>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans">
            This figure is real; the chart below is an illustrative sample
          </p>
        </div>

        {/* KPI 2: Sample Period Revenue */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-1 relative overflow-hidden group hover:border-cyan-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold">
            <span>Period Revenue (Sample)</span>
            <Coins className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-100">{formatZAR(totalRevenue)}</span>
            <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
              +{revenueGrowthPct}%
            </span>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans">
            Illustrative sample, not your real revenue history
          </p>
        </div>

        {/* KPI 3: Sample Transaction Velocity */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-1 relative overflow-hidden group hover:border-amber-500/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold">
            <span>POS Orders / Month (Sample)</span>
            <BarChart2 className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-100">380 txs</span>
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans">
            Illustrative sample, not your real transaction history
          </p>
        </div>

        {/* KPI 4: Funding exploration CTA */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 space-y-1 relative overflow-hidden group hover:border-indigo-500/40 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase font-bold">
            <span>Funding</span>
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <p className="text-[9.5px] text-slate-400 font-sans">
            No real pre-approval exists yet -- explore real funding matches based on your actual profile.
          </p>
          <button
            type="button"
            onClick={() => onNavigateToTab && onNavigateToTab('funding')}
            className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-wider cursor-pointer text-left"
          >
            View Funding Matches →
          </button>
        </div>
      </div>

      {/* Main Chart Section */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3 relative z-10">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            <span>Monthly Growth Trajectory</span>
          </span>
          <div className="flex items-center gap-3 text-[10px]">
            {(activeView === 'combined' || activeView === 'trust') && (
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Trust Score (0-1000)
              </span>
            )}
            {(activeView === 'combined' || activeView === 'revenue') && (
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" /> Monthly Revenue (ZAR)
              </span>
            )}
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {activeView === 'combined' ? (
              <ComposedChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trustGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis yAxisId="trust" orientation="left" domain={[400, 1000]} stroke="#10b981" fontSize={10} tickLine={false} />
                <YAxis yAxisId="rev" orientation="right" stroke="#06b6d4" fontSize={10} tickFormatter={(v) => `R${v/1000}k`} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area yAxisId="trust" type="monotone" dataKey="trustScore" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#trustGrad)" />
                <Line yAxisId="rev" type="monotone" dataKey="revenue" stroke="#06b6d4" strokeWidth={2.5} dot={{ fill: '#06b6d4', r: 4 }} />
              </ComposedChart>
            ) : activeView === 'trust' ? (
              <AreaChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trustOnlyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis domain={[400, 1000]} stroke="#10b981" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="trustScore" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#trustOnlyGrad)" />
              </AreaChart>
            ) : (
              <BarChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#06b6d4" fontSize={10} tickFormatter={(v) => `R${v/1000}k`} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Footer Insight Bar */}
      <div className="bg-slate-950/90 border border-slate-800 p-3 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono text-slate-300 relative z-10">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>
            Your real funding eligibility is based on your actual Trust Score, registration, and banking status -- not the sample chart above.
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigateToTab && onNavigateToTab('funding')}
          className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-wider flex items-center gap-1 underline shrink-0 cursor-pointer"
        >
          <span>View Funding Matches</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default GrowthMetrics;
