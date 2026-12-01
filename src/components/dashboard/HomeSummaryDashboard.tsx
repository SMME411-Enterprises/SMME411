// src/components/dashboard/HomeSummaryDashboard.tsx
//
// Replaces SimplifiedPrimaryDashboard.tsx + MobileDashboard.tsx (and the
// duplicated stats grid/trust chart that used to live inside
// WhatsAppFirstDashboard.tsx) with one responsive "home summary" card grid.
// Those three surfaces showed overlapping trust score / sales figures with
// slightly different numbers depending on which one happened to be mounted
// -- consolidated here onto real BusinessInfo/SaleItem data instead of the
// untyped, often-unwired `user` prop the old SimplifiedPrimaryDashboard took.
import React from 'react';
import { ShieldCheck, TrendingUp, Sparkles, ArrowRight, Wallet, Compass, Building, Landmark } from 'lucide-react';
import { BusinessInfo, SaleItem } from '../../types';
import { TRUST_SCORE_BASELINE, getTrustTier, trustScorePercent } from '../../lib/score/trustScale';
import TrustBadge from '../trust/TrustBadge';
import { Card } from '../ui/Card';

interface HomeSummaryDashboardProps {
  businessInfo?: BusinessInfo | any;
  salesList?: SaleItem[];
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function HomeSummaryDashboard({ businessInfo, salesList = [], onNavigateToTab, triggerNotification }: HomeSummaryDashboardProps) {
  const trustScore = typeof businessInfo?.trustScore === 'number' ? businessInfo.trustScore : TRUST_SCORE_BASELINE;
  const tier = getTrustTier(trustScore);
  const monthlyRevenue = salesList.reduce((sum, s) => sum + (s.price * s.quantity), 0);
  const ownerName = businessInfo?.owner || businessInfo?.name || 'Your Business';

  const quickActions = [
    { label: 'Directory', icon: Building, tab: 'directory_search' },
    { label: 'Funding', icon: Landmark, tab: 'funding' },
    { label: 'Trust Centre', icon: ShieldCheck, tab: 'trust_centre' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <Card radius="2xl" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-emerald-400 uppercase tracking-widest mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Business Hub
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Welcome back, {ownerName} 👋
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Here's where your business stands today.
          </p>
        </div>
        <TrustBadge level={tier.name.toUpperCase()} trustScore={trustScore} size="sm" />
      </Card>

      {/* Quick Actions -- compact row, equally usable on phone or desktop */}
      <div className="flex flex-wrap gap-2.5">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              onClick={() => onNavigateToTab?.(action.tab)}
              className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-3.5 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-bold text-slate-200 transition-all cursor-pointer"
            >
              <Icon className="w-4 h-4 text-indigo-400" />
              {action.label}
            </button>
          );
        })}
      </div>

      {/* Core Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Trust Score */}
        <Card radius="2xl" padding="sm" hover className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">Trust Score</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-slate-100 font-mono tracking-tight">
              {trustScore} <span className="text-xs text-slate-400 font-sans">/ 1000 PTS</span>
            </div>
            <div className="text-xs text-indigo-400 mt-1 flex items-center gap-1 font-medium">
              {tier.name} Tier &middot; {trustScorePercent(trustScore)}th percentile
            </div>
          </div>
          <button
            onClick={() => onNavigateToTab?.('trust')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            View Trust Details <ArrowRight className="w-3 h-3" />
          </button>
        </Card>

        {/* Onboarding / Getting Started */}
        <Card radius="2xl" padding="sm" hover className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">Daily Focus</span>
              <Compass className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-xs text-slate-200 font-medium leading-relaxed bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
              Complete your business profile and verification steps to see personalized priorities here.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('onboarding')}
            className="mt-4 text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Open Onboarding Wizard <ArrowRight className="w-3 h-3" />
          </button>
        </Card>

        {/* Funding Readiness */}
        <Card radius="2xl" padding="sm" hover className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">Funding Readiness</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-slate-100 tracking-tight">
              Not yet assessed
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Check your real-time eligibility across SEFA, SEDA and partner funding programmes.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('funding')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Review Grant Eligibility <ArrowRight className="w-3 h-3" />
          </button>
        </Card>

        {/* Sales & Cash Velocity */}
        <Card radius="2xl" padding="sm" hover className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">Monthly Sales</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-bold text-slate-100 tracking-tight">
              {monthlyRevenue > 0 ? `R${monthlyRevenue.toFixed(2)}` : 'No sales logged yet'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              From {salesList.length} logged sale{salesList.length === 1 ? '' : 's'} this month.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('ledger')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Open Sales Ledger <ArrowRight className="w-3 h-3" />
          </button>
        </Card>

        {/* AI Advisor teaser */}
        <Card radius="2xl" padding="sm" className="bg-gradient-to-br from-indigo-950/80 to-slate-900 border-indigo-500/30 hover:border-indigo-500/50 transition flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-indigo-300 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">AI Advisor</span>
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            </div>
            <p className="text-xs text-indigo-100 font-medium leading-relaxed">
              Coach Thokozani is ready to analyze your SARS compliance and draft your SEFA grant proposal.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('advisor')}
            className="mt-4 text-xs font-medium text-indigo-300 hover:text-white flex items-center gap-1 cursor-pointer pt-3 border-t border-indigo-900/50"
          >
            Ask Coach Thokozani <ArrowRight className="w-3 h-3" />
          </button>
        </Card>
      </div>

      {/* Module Directory Shortcut */}
      <div className="text-center pt-2">
        <button
          onClick={() => {
            triggerNotification?.('Business Tools', 'Browse all specialised modules.', 'info');
            onNavigateToTab?.('tools');
          }}
          className="text-xs font-mono text-slate-400 hover:text-slate-200 transition inline-flex items-center gap-2 cursor-pointer"
        >
          View all specialised business modules →
        </button>
      </div>
    </div>
  );
}

export default HomeSummaryDashboard;
