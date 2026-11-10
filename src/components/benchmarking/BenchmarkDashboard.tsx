// src/components/benchmarking/BenchmarkDashboard.tsx

import React, { useState, useEffect } from 'react';
import {
  benchmarkingEngine,
  IndustryBenchmark,
  BenchmarkData,
  PercentileTrendPoint
} from '../../lib/benchmarking/IndustryBenchmarks';
import {
  TrendingUp,
  Coins,
  Scale,
  Award,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Info
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Card } from '../ui/Card';

export function BenchmarkDashboard({ businessId }: { businessId: string }) {
  const [benchmarks, setBenchmarks] = useState<IndustryBenchmark | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<string>('trustScore');
  const [loading, setLoading] = useState<boolean>(true);
  const [improvementAction, setImprovementAction] = useState<string | null>(null);
  const [trend, setTrend] = useState<PercentileTrendPoint[]>([]);

  useEffect(() => {
    async function fetchBenchmarks() {
      try {
        setLoading(true);
        const data = await benchmarkingEngine.getBenchmarks(businessId);
        setBenchmarks(data);
      } catch (err) {
        console.error('Error fetching industry benchmarks:', err);
      } finally {
        setLoading(false);
      }
    }
    async function fetchTrend() {
      try {
        const points = await benchmarkingEngine.getPercentileTrend(businessId);
        setTrend(points);
      } catch (err) {
        console.error('Error fetching percentile trend:', err);
      }
    }
    fetchBenchmarks();
    fetchTrend();

    // Listen for general database changes to auto-update
    window.addEventListener('db_updated', fetchBenchmarks);
    return () => window.removeEventListener('db_updated', fetchBenchmarks);
  }, [businessId]);

  // fundingReadiness, inventoryTurnover, and customerRetention used to be
  // shown here too, each backed by a fully synthetic peer array (see the
  // old getPeerGroup() in IndustryBenchmarks.ts). SMME411 has no real data
  // source for funding readiness, stock turnover, or customer retention for
  // any business, so rather than compute real peer stats for two metrics
  // and keep fabricating the other three, those three are removed. Only
  // metrics backed by real businesses.* columns (trust_score,
  // monthly_turnover, cipc_active) remain.
  const metrics = [
    { key: 'trustScore', label: 'Trust Score', icon: Award, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25', target: 'Top 25% of peers', unit: '%' },
    { key: 'monthlyRevenue', label: 'Monthly Revenue', icon: Coins, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/25', target: 'Top 25% of peers', unit: 'R' },
    { key: 'complianceScore', label: 'Compliance Level', icon: Scale, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25', target: '100% Complete', unit: '%' }
  ];

  const handleImproveActionClick = (key: string) => {
    switch(key) {
      case 'trustScore':
        setImprovementAction("To improve your Trust Score: keep completing real actions on your dashboard (CIPC registration, bank account linking, consistent activity) -- see the Trust Centre for what's contributing to your score.");
        break;
      case 'monthlyRevenue':
        setImprovementAction("To improve Monthly Revenue: log your sales consistently so your recorded turnover reflects your real trading activity.");
        break;
      case 'complianceScore':
        setImprovementAction("To complete Compliance: register with CIPC if you haven't yet -- see the Compliance tab for the current status of your filings.");
        break;
      default:
        setImprovementAction("See the relevant workspace tab for actions that affect this metric.");
    }
  };

  if (loading) {
    return (
      <Card radius="3xl" padding="lg" className="flex flex-col items-center justify-center space-y-4 h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        <span className="text-xs text-slate-400 font-mono">Computing peer comparison matrices...</span>
      </Card>
    );
  }

  const activeMetricObj = metrics.find(m => m.key === selectedMetric) || metrics[0];
  const activeBenchmarkData = benchmarks?.benchmarks ? benchmarks.benchmarks[selectedMetric as keyof typeof benchmarks.benchmarks] : undefined;

  return (
    <Card radius="3xl" padding="md" className="shadow-xl space-y-6" id="benchmarking-dashboard-root">

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-500/15 p-2 rounded-xl text-indigo-400 border border-indigo-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-black text-slate-100 tracking-tight">Kasi Business Benchmarking</h2>
          </div>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            Your real business metrics compared against {benchmarks?.peerGroupSize ?? 0} other real registered businesses in the {benchmarks?.industry || 'same'} industry.
          </p>
        </div>

        {benchmarks && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-950/40 border border-indigo-800/50 px-3 py-1 rounded-full">
              Region: {benchmarks.region}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 bg-slate-950 px-3 py-1 rounded-full border border-slate-800">
              Size: {benchmarks.businessSize}
            </span>
          </div>
        )}
      </div>

      {benchmarks?.insufficientData && (
        <div className="p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-200/90 leading-relaxed font-sans">
            Only {benchmarks.peerGroupSize} other {benchmarks.peerGroupSize === 1 ? 'business is' : 'businesses are'} registered in this industry so far, so these comparisons are low-confidence. They'll get more accurate as more businesses join SMME411.
          </p>
        </div>
      )}

      {/* BENCHMARK GRID METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map(metric => {
          const data = benchmarks?.benchmarks ? benchmarks.benchmarks[metric.key as keyof typeof benchmarks.benchmarks] : undefined;
          if (!data) return null;
          
          const MetricIcon = metric.icon;
          const isSelected = selectedMetric === metric.key;
          const isUserBelowBase = data.userValue < data.peerAverage;

          return (
            <button
              key={metric.key}
              onClick={() => {
                setSelectedMetric(metric.key);
                setImprovementAction(null);
              }}
              className={`text-left p-4 rounded-2xl border transition-all relative cursor-pointer group flex flex-col justify-between h-[155px] ${
                isSelected 
                  ? 'bg-slate-950/60 border-indigo-500/55 shadow-indigo-950/20 shadow-md' 
                  : 'bg-slate-950/30 border-slate-800 hover:bg-slate-950/50 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between w-full">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl border ${metric.color}`}>
                    <MetricIcon className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-xs text-slate-100 group-hover:text-indigo-300 transition-colors">
                    {metric.label}
                  </span>
                </div>
                
                {data.userValue >= data.top25Percent ? (
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-emerald-400 bg-emerald-950/40 border border-emerald-900/60 px-2 py-0.5 rounded-full">
                    Top 25%
                  </span>
                ) : isUserBelowBase ? (
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-rose-400 bg-rose-950/40 border border-rose-900/60 px-2 py-0.5 rounded-full">
                    Under Peer
                  </span>
                ) : (
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-yellow-400 bg-yellow-950/40 border border-yellow-900/60 px-2 py-0.5 rounded-full">
                    Average
                  </span>
                )}
              </div>

              <div className="my-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-black text-slate-100 tracking-tight">
                    {metric.unit === 'R' ? `R${data.userValue.toLocaleString()}` : `${data.userValue}${metric.unit}`}
                  </span>
                  <span className="text-[10px] text-slate-500 font-sans">
                    vs peer R{Math.round(data.peerAverage).toLocaleString()}{metric.unit === '%' ? '%' : ''}
                  </span>
                </div>
              </div>

              {/* Progress visual mini-bar */}
              <div className="w-full space-y-1">
                <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
                  <span>Percentile</span>
                  <span>{Math.round(data.percentile)}%</span>
                </div>
                <div className="h-1 bg-slate-900 rounded-full overflow-hidden w-full">
                  <div 
                    className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, (data.userValue / (data.top10Percent || 100)) * 100))}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* FOCUS COMPARISON PANEL */}
      {activeBenchmarkData && (
        <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-5 gap-6" id="benchmark-active-focus">
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Comparative Diagnostics: {activeMetricObj.label}
            </h3>

            {/* Benchmark bars detailed layout */}
            <div className="space-y-3 pt-2">
              {/* You */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-sans font-extrabold text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-indigo-400" /> You
                  </span>
                  <span>
                    {activeMetricObj.unit === 'R' ? `R${activeBenchmarkData.userValue.toLocaleString()}` : `${activeBenchmarkData.userValue}${activeMetricObj.unit}`}
                  </span>
                </div>
                <div className="h-3 bg-slate-900/80 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-lg transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(8, (activeBenchmarkData.userValue / (activeBenchmarkData.top10Percent || 1)) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Peer Average */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-sans font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-slate-500" /> Peer Average
                  </span>
                  <span>
                    {activeMetricObj.unit === 'R' ? `R${Math.round(activeBenchmarkData.peerAverage).toLocaleString()}` : `${Math.round(activeBenchmarkData.peerAverage)}${activeMetricObj.unit}`}
                  </span>
                </div>
                <div className="h-2.5 bg-slate-900/80 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-slate-600 rounded-lg transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(8, (activeBenchmarkData.peerAverage / (activeBenchmarkData.top10Percent || 1)) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Top 25% (Target) */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-sans font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500/60" /> Top 25% (Target Pool)
                  </span>
                  <span>
                    {activeMetricObj.unit === 'R' ? `R${Math.round(activeBenchmarkData.top25Percent).toLocaleString()}` : `${Math.round(activeBenchmarkData.top25Percent)}${activeMetricObj.unit}`}
                  </span>
                </div>
                <div className="h-2.5 bg-slate-900/80 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-amber-500/50 rounded-lg transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(8, (activeBenchmarkData.top25Percent / (activeBenchmarkData.top10Percent || 1)) * 100))}%` }}
                  />
                </div>
              </div>

              {/* Top 10% */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-sans font-bold text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Top 10% (Champions)
                  </span>
                  <span>
                    {activeMetricObj.unit === 'R' ? `R${Math.round(activeBenchmarkData.top10Percent).toLocaleString()}` : `${Math.round(activeBenchmarkData.top10Percent)}${activeMetricObj.unit}`}
                  </span>
                </div>
                <div className="h-2.5 bg-slate-900/80 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-emerald-500/80 rounded-lg transition-all duration-500" 
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="text-[9px] uppercase font-black text-slate-500 block tracking-widest">
                Actionable Insights
              </span>
              
              {activeBenchmarkData.userValue < activeBenchmarkData.targetValue ? (
                <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-rose-200/90 leading-relaxed font-sans">
                    You're **{Math.round(activeBenchmarkData.gap).toLocaleString()}{activeMetricObj.unit === '%' ? '%' : ''}** below the top 25% of peer businesses in your industry for this metric.
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-lg flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-emerald-300 leading-relaxed font-sans">
                    You're performing in the **Top 25%** of peer businesses in your industry for this metric.
                  </p>
                </div>
              )}

              <div className="bg-slate-950 p-2 border border-slate-800 rounded text-[9px] font-mono flex justify-between">
                <span className="text-slate-500">Milestone Target:</span>
                <span className="text-slate-300">{activeMetricObj.target}</span>
              </div>
            </div>

            <button
              onClick={() => handleImproveActionClick(selectedMetric)}
              className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-[10px] text-center rounded-lg transition-colors border border-indigo-500 cursor-pointer uppercase flex items-center justify-center gap-1.5"
            >
              See how to improve <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* HISTORICAL PERCENTILE TREND -- real benchmark_snapshots rows captured
          monthly by capture_benchmark_snapshots() (supabase/migrations/456_
          benchmark_snapshots_and_region_scoping.sql); an empty array here
          means no snapshot has been captured yet for this business, not a
          fabricated flat line, so the chart is simply omitted. */}
      {trend.length > 0 && (
        <div className="p-5 bg-slate-950/60 border border-slate-900 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-slate-400">Percentile Trend (Monthly Snapshots)</h3>
            <span className="text-[8px] font-mono font-bold bg-indigo-950/45 text-indigo-400 px-2 py-0.5 rounded border border-indigo-900/40 uppercase">Real data</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTrustPct" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                <XAxis dataKey="date" stroke="#475569" fontSize={9} fontFamily="JetBrains Mono" />
                <YAxis stroke="#475569" fontSize={9} fontFamily="JetBrains Mono" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#090a10', borderColor: '#1e293b', borderRadius: '12px' }}
                  labelStyle={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: '#94a3b8' }}
                  itemStyle={{ fontFamily: 'JetBrains Mono', fontSize: '9px' }}
                />
                <Area name="Trust Score Percentile" type="monotone" dataKey="trustScorePercentile" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorTrustPct)" connectNulls />
                <Area name="Revenue Percentile" type="monotone" dataKey="revenuePercentile" stroke="#f59e0b" strokeWidth={1.5} fillOpacity={0} connectNulls />
                <Area name="Compliance Percentile" type="monotone" dataKey="compliancePercentile" stroke="#10b981" strokeWidth={1.5} fillOpacity={0} connectNulls />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* IMPROVEMENTS DETAILS TEXT */}
      {improvementAction && (
        <div className="p-4 bg-indigo-950/20 border border-indigo-900/40 rounded-2xl flex items-start gap-3 animate-fade-in">
          <HelpCircle className="w-4.5 h-4.5 text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-indigo-300 uppercase">Growth Action Matrix</h4>
            <p className="text-[10.5px] text-slate-300 font-sans leading-relaxed">{improvementAction}</p>
          </div>
        </div>
      )}

      {/* FOOTER METADATA */}
      {benchmarks && (
        <div className="text-center">
          <span className="text-[9.5px] text-slate-500 font-mono">
            Computed from {benchmarks.peerGroupSize} other real registered {benchmarks.industry} {benchmarks.peerGroupSize === 1 ? 'business' : 'businesses'} on SMME411.
          </span>
        </div>
      )}
    </Card>
  );
}
