// src/components/benchmarking/BenchmarkDashboard.tsx

import React, { useState, useEffect } from 'react';
import { 
  benchmarkingEngine, 
  IndustryBenchmark, 
  BenchmarkData 
} from '../../lib/benchmarking/IndustryBenchmarks';
import { 
  TrendingUp, 
  Coins, 
  Scale, 
  Landmark, 
  Package, 
  Users, 
  Award,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Sparkles
} from 'lucide-react';

export function BenchmarkDashboard({ businessId }: { businessId: string }) {
  const [benchmarks, setBenchmarks] = useState<IndustryBenchmark | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<string>('trustScore');
  const [loading, setLoading] = useState<boolean>(true);
  const [improvementAction, setImprovementAction] = useState<string | null>(null);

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
    fetchBenchmarks();

    // Listen for general database changes to auto-update
    window.addEventListener('db_updated', fetchBenchmarks);
    return () => window.removeEventListener('db_updated', fetchBenchmarks);
  }, [businessId]);

  const metrics = [
    { key: 'trustScore', label: 'Trust Score', icon: Award, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25', target: 'Funding Ready: 72+', unit: '%' },
    { key: 'monthlyRevenue', label: 'Monthly Revenue', icon: Coins, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/25', target: 'Top 25%: R25k+', unit: 'R' },
    { key: 'complianceScore', label: 'Compliance Level', icon: Scale, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25', target: '100% Complete', unit: '%' },
    { key: 'fundingReadiness', label: 'Funding Readiness', icon: Landmark, color: 'text-purple-400 bg-purple-500/10 border-purple-500/25', target: '72%+', unit: '%' },
    { key: 'inventoryTurnover', label: 'Stock Turnover', icon: Package, color: 'text-blue-400 bg-blue-500/10 border-blue-500/25', target: '4.5x / month', unit: 'x' },
    { key: 'customerRetention', label: 'Customer Retention', icon: Users, color: 'text-pink-400 bg-pink-500/10 border-pink-500/25', target: '70%+', unit: '%' }
  ];

  const handleImproveActionClick = (key: string) => {
    switch(key) {
      case 'trustScore':
        setImprovementAction("To improve your Trust Score: Log daily ledger transactions consistently, keep low stock alerts checked, and sign off peer wholesaler SLAs.");
        break;
      case 'monthlyRevenue':
        setImprovementAction("To improve Monthly Revenue: Use WhatsApp OS broadcast tools to notify regular buyers of restocking, and implement cross-selling combos.");
        break;
      case 'complianceScore':
        setImprovementAction("To complete Compliance: Engage Nassau municipal permit pipeline and complete free online CIPC registration Wizard.");
        break;
      case 'fundingReadiness':
        setImprovementAction("To raise Funding Readiness: Build a 3-month proof-of-work digital ledger, establish a dedicated business wallet, and reach trust level.");
        break;
      case 'inventoryTurnover':
        setImprovementAction("To optimize Inventory Stock: Clear slow-moving categories, procure micro-orders frequently via collaborative bulk logistics, and reduce shelf-wait.");
        break;
      case 'customerRetention':
        setImprovementAction("To guarantee Customer Retention: Initiate loyalty multipliers via WhatsApp receipt vouchers and stock core essentials consistently.");
        break;
      default:
        setImprovementAction("Follow Coach Thokozani's system directives to optimize active parameters.");
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 flex flex-col items-center justify-center space-y-4 h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        <span className="text-xs text-slate-400 font-mono">Computing peer comparison matrices...</span>
      </div>
    );
  }

  const activeMetricObj = metrics.find(m => m.key === selectedMetric) || metrics[0];
  const activeBenchmarkData = benchmarks?.benchmarks ? benchmarks.benchmarks[selectedMetric as keyof typeof benchmarks.benchmarks] : undefined;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6" id="benchmarking-dashboard-root">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-850 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-500/15 p-2 rounded-xl text-indigo-400 border border-indigo-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-black text-white tracking-tight">Kasi Business Benchmarking</h2>
          </div>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            Your real business metrics compared against a modeled peer group for your industry and size -- not live data from other specific businesses.
          </p>
        </div>

        {benchmarks && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-950/40 border border-indigo-805/50 px-3 py-1 rounded-full">
              Region: {benchmarks.region}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 bg-slate-950 px-3 py-1 rounded-full border border-slate-800">
              Size: {benchmarks.businessSize}
            </span>
          </div>
        )}
      </div>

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
                  : 'bg-slate-950/30 border-slate-850 hover:bg-slate-950/50 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between w-full">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl border ${metric.color}`}>
                    <MetricIcon className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-xs text-white group-hover:text-indigo-300 transition-colors">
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
        <div className="bg-slate-950/60 border border-slate-850 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-5 gap-6" id="benchmark-active-focus">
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
                    className="h-full bg-slate-650 rounded-lg transition-all duration-500" 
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
                    className="h-full bg-emerald-550/80 rounded-lg transition-all duration-500" 
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 bg-slate-900 p-4 rounded-xl border border-slate-805 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="text-[9px] uppercase font-black text-slate-500 block tracking-widest">
                Actionable Insights
              </span>
              
              {activeBenchmarkData.userValue < activeBenchmarkData.targetValue ? (
                <div className="p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-rose-200/90 leading-relaxed font-sans">
                    Warning: You reside **{Math.round(activeBenchmarkData.gap).toLocaleString()}{activeMetricObj.unit === '%' ? '%' : ''}** below the regional top 25% target milestone. This reduces credit eligibility on SEFA loan pools.
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-lg flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-emerald-300 leading-relaxed font-sans">
                    Outstanding status! You are performing in the regional **Top 25%** for this benchmark. This is verified on security micro-affidavits.
                  </p>
                </div>
              )}

              <div className="bg-slate-950 p-2 border border-slate-800 rounded text-[9px] font-mono flex justify-between">
                <span className="text-slate-500">Milestone Target:</span>
                <span className="text-slate-350">{activeMetricObj.target}</span>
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
            Analyzed dynamically from a sample of **{benchmarks.peerGroupSize}** peer Spazas located within the Gugulethu/Khayelitsha Cape Flats grid.
          </span>
        </div>
      )}
    </div>
  );
}
