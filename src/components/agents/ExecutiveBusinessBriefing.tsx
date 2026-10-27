// src/components/agents/ExecutiveBusinessBriefing.tsx
import React, { useState, useEffect } from 'react';
import type { Briefing } from '../../lib/agents/executive-briefing';
import { api } from '../../lib/api/APIClient';
import { 
  TrendingUp, 
  TrendingDown, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight, 
  RefreshCw,
  Sun,
  ShieldCheck,
  DollarSign,
  Award
} from 'lucide-react';

interface ExecutiveBusinessBriefingProps {
  businessId?: string;
  onActionClick?: (task: string) => void;
}

export function ExecutiveBusinessBriefing({ businessId = 'default-biz-id', onActionClick }: ExecutiveBusinessBriefingProps) {
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBriefing = async () => {
    try {
      setRefreshing(true);
      const { success, ...data } = await api.get<{ success: boolean } & Briefing>(
        `/agents/briefing/${encodeURIComponent(businessId)}`
      );
      if (!success) throw new Error('Briefing request failed');
      setBriefing(data as Briefing);
    } catch (err) {
      console.error('[Executive Briefing] Failed to generate briefing:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBriefing();
  }, [businessId]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl animate-pulse text-slate-100">
        <div className="h-8 bg-slate-800 rounded w-2/3 mb-4"></div>
        <div className="h-4 bg-slate-800 rounded w-1/3 mb-6"></div>
        <div className="h-32 bg-slate-800 rounded-xl mb-6"></div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="h-24 bg-slate-800 rounded-xl"></div>
          <div className="h-24 bg-slate-800 rounded-xl"></div>
          <div className="h-24 bg-slate-800 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (!briefing) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-slate-900 border border-slate-800 rounded-2xl text-center text-slate-300">
        <AlertCircle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
        <p>Briefing data currently unavailable.</p>
        <button 
          onClick={fetchBriefing}
          className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg text-sm transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100">
      {/* Header & Greeting */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs tracking-wider uppercase mb-1">
            <Sun className="w-4 h-4 text-amber-400" /> Executive Daily Briefing
          </div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            Good morning, {briefing.ownerName} 👋
          </h1>
          <p className="text-xs text-slate-400 mt-1">{briefing.date}</p>
        </div>
        <button 
          onClick={fetchBriefing}
          disabled={refreshing}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-colors"
          title="Refresh Briefing"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-indigo-400' : ''}`} />
        </button>
      </div>

      {/* Business Health */}
      <div className="bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-slate-900 border border-indigo-500/30 rounded-xl p-5 mb-6 relative overflow-hidden">
        <div className="absolute top-3 right-3 p-2 bg-indigo-500/10 rounded-full text-indigo-400">
          <Sparkles className="w-5 h-5" />
        </div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1">Overall Business Health</h2>
        <div className="flex items-baseline gap-4 mt-2">
          <span className="text-4xl font-extrabold text-slate-100 tracking-tight">{briefing.healthScore}<span className="text-lg font-normal text-slate-400">/100</span></span>
          <span className={`flex items-center gap-1 text-sm font-semibold ${briefing.healthTrend > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {briefing.healthTrend > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            {Math.abs(briefing.healthTrend)}%
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-2">Calculated from verified financial, trust, and compliance telemetry.</p>
      </div>

      {/* Yesterday's Numbers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 hover:border-slate-600 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-slate-100">R{briefing.yesterday.revenue.toLocaleString()}</div>
          <div className={`text-xs mt-1 font-medium flex items-center gap-1 ${briefing.yesterday.revenueTrend > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {briefing.yesterday.revenueTrend > 0 ? '↑' : '↓'} {Math.abs(briefing.yesterday.revenueTrend)}% vs prior day
          </div>
        </div>

        <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 hover:border-slate-600 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">Est. Profit</span>
            <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-bold text-slate-100">R{briefing.yesterday.profit.toLocaleString()}</div>
          <div className="text-xs text-slate-400 mt-1">Marginal ledger estimate</div>
        </div>

        <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 hover:border-slate-600 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">Trust Score</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-slate-100">{briefing.yesterday.trustScore}</div>
          <div className={`text-xs mt-1 font-medium ${briefing.yesterday.trustScoreChange > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
            {briefing.yesterday.trustScoreChange > 0 ? `+${briefing.yesterday.trustScoreChange} points yesterday` : 'No change'}
          </div>
        </div>
      </div>

      {/* Today's Priorities */}
      <div className="bg-slate-800/40 rounded-xl p-5 border border-slate-800 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-400" /> Today's Action Priorities
          </h2>
          <span className="text-xs text-slate-500">{briefing.todaysPriorities.length} items queued</span>
        </div>
        <div className="space-y-3">
          {briefing.todaysPriorities.map((priority, index) => (
            <div key={index} className="flex items-center gap-3 p-3 bg-slate-800/80 hover:bg-slate-800 rounded-lg border border-slate-700/50 transition-all">
              <span className="text-xl">{priority.icon}</span>
              <span className="flex-1 text-sm font-medium text-slate-200">{priority.task}</span>
              {priority.urgency === 'high' && (
                <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 text-xs font-semibold rounded-full border border-rose-500/30">
                  Urgent
                </span>
              )}
              <button 
                onClick={() => onActionClick ? onActionClick(priority.task) : alert(`Actioning task: ${priority.task}`)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-md border border-indigo-500/20 transition-all"
              >
                Action <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Goal */}
      <div className="bg-indigo-950/40 rounded-xl p-5 border border-indigo-900/50">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1">Weekly Strategic Goal</h2>
        <p className="text-sm font-semibold text-white mb-3">{briefing.weeklyGoal}</p>
        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700">
          <div 
            className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2.5 rounded-full transition-all duration-500" 
            style={{ width: `${briefing.weeklyProgress}%` }} 
          />
        </div>
        <div className="flex justify-between items-center text-xs text-indigo-300 mt-2 font-medium">
          <span>{briefing.weeklyProgress}% completed</span>
          <span>Target deadline: Sunday</span>
        </div>
      </div>
    </div>
  );
}
