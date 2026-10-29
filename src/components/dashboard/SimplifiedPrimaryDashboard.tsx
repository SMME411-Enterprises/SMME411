import React from 'react';
import { ShieldCheck, CheckCircle2, TrendingUp, Sparkles, ArrowRight, Wallet, Target } from 'lucide-react';

interface SimplifiedDashboardProps {
  user?: {
    name?: string;
    trustScore?: number;
    trustScoreChange?: number;
    tasks?: Array<{ id: string; title: string; completed: boolean }>;
    todaysPriority?: string;
    fundingReadiness?: string;
    sales?: string;
  };
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function SimplifiedPrimaryDashboard({
  user = {
    name: 'Thokozani Nkwanyana',
    trustScore: 885,
    trustScoreChange: 12,
    tasks: [
      { id: '1', title: 'Verify SARS Tax Pin with DHA', completed: true },
      { id: '2', title: 'Upload 3-Month Bank Statement PDF', completed: true },
      { id: '3', title: 'Complete Biometric Live Selfie Scan', completed: false },
    ],
    todaysPriority: 'Complete Biometric Verification to unlock R250k SEFA Micro-Credit Tier',
    fundingReadiness: '89% (Pre-Approved)',
    sales: 'R45,200',
  },
  onNavigateToTab,
  triggerNotification
}: SimplifiedDashboardProps) {
  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-emerald-400 uppercase tracking-widest mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Verified Business Hub
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Welcome back, {user.name} 👋
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Here are the 6 core pillars driving your business growth today.
          </p>
        </div>
        <button
          onClick={() => onNavigateToTab?.('verification')}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-xl transition shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <ShieldCheck className="w-4 h-4" />
          Verify Credentials
        </button>
      </div>

      {/* Grid of 6 Core Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* 1. Trust Score Card */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">1. Trust Score</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-slate-100 font-mono tracking-tight">
              {user.trustScore} <span className="text-xs text-slate-400 font-sans">/ 1000 PTS</span>
            </div>
            <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
              <TrendingUp className="w-3 h-3" /> +{user.trustScoreChange} pts from recent CIPC verification
            </div>
          </div>
          <button
            onClick={() => onNavigateToTab?.('trust')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            View Trust Details <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 2. Outstanding Tasks */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">2. Tasks Checklist</span>
              <CheckCircle2 className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="space-y-2">
              {user.tasks?.slice(0, 3).map((task) => (
                <div key={task.id} className="flex items-center gap-2 text-xs text-slate-300">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${task.completed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500 border border-slate-700'}`}>
                    {task.completed ? '✓' : ''}
                  </span>
                  <span className={task.completed ? 'line-through text-slate-500' : 'text-slate-200'}>
                    {task.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => onNavigateToTab?.('onboarding')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Open Onboarding Wizard <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 3. Today's Priority */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">3. Daily Focus</span>
              <Target className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-xs text-slate-200 font-medium leading-relaxed bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
              {user.todaysPriority}
            </p>
          </div>
          <button
            onClick={() => {
              triggerNotification?.('Focus Activated', 'Navigating to high-priority task action.', 'info');
              onNavigateToTab?.('verification');
            }}
            className="mt-4 text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Execute Priority Task <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 4. Funding Readiness */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">4. Funding Readiness</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-slate-100 tracking-tight">
              {user.fundingReadiness}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Qualified for SEFA Micro-loans & SEDA Technical Grants.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('funding')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Review Grant Eligibility <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 5. Sales & Cash Velocity */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition">
          <div>
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">5. Monthly Sales</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-bold text-slate-100 tracking-tight">
              {user.sales}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Synchronized with verified local bank statements.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('analytics')}
            className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer pt-3 border-t border-slate-800"
          >
            Open Sales Analytics <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* 6. AI Coach Thokozani */}
        <div className="bg-gradient-to-br from-indigo-950/80 to-slate-900 border border-indigo-500/30 p-5 rounded-2xl flex flex-col justify-between hover:border-indigo-500/50 transition">
          <div>
            <div className="flex items-center justify-between text-indigo-300 text-xs font-mono mb-3">
              <span className="uppercase tracking-wider">6. AI Advisor</span>
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            </div>
            <p className="text-xs text-indigo-100 font-medium leading-relaxed">
              "Coach Thokozani is ready to analyze your SARS compliance and draft your SEFA grant proposal."
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab?.('advisor')}
            className="mt-4 text-xs font-medium text-indigo-300 hover:text-white flex items-center gap-1 cursor-pointer pt-3 border-t border-indigo-900/50"
          >
            Ask Coach Thokozani <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Module Directory Shortcut */}
      <div className="mt-8 text-center pt-4 border-t border-slate-800">
        <button
          onClick={() => onNavigateToTab?.('tools')}
          className="text-xs font-mono text-slate-400 hover:text-slate-200 transition inline-flex items-center gap-2 cursor-pointer"
        >
          View all 20+ specialised business modules →
        </button>
      </div>
    </div>
  );
}
