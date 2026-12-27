// src/components/progress/ProgressTimeline.tsx
import React, { useState } from 'react';
import { CalendarRange, Sparkles, Trophy, CheckCircle, ArrowRight, Hourglass } from 'lucide-react';
import { Card } from '../ui/Card';

export function ProgressTimeline({ businessId, onTriggerNotification }: { businessId?: string; onTriggerNotification?: (msg: string, type: 'success' | 'info') => void }) {
  const [activeCycle, setActiveCycle] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const dailyTasks = [
    { title: "Log Today's Spaza Sales", points: "+2 Trust Score", status: true, actionLabel: "Completed" },
    { title: "Query Joint Wholesaler Pool", points: "+5 Trust Score", status: false, actionLabel: "Browse Pools" },
    { title: "Verify Customer Payments", points: "+2 Trust Score", status: false, actionLabel: "Check Wallet" }
  ];

  const weeklyMilestones = [
    { title: "Run 3 Joint Procurement Orders", status: true, detail: "Your local Soweto buying pool achieved 15% off" },
    { title: "File Bookkeeping Ledger Review", status: true, detail: "Automatic sync sent to Capetown Zone Captain Sipho" },
    { title: "Compliance Audit Prep", status: false, detail: "Upload CIPC/SARS PIN to unlock pre-vetting rank" }
  ];

  const monthlyGoals = [
    { title: "Achieve Platinum Score Threshold", status: true, target: "Score >= 70 reached", reward: "Unlock R 25,000 credit limit" },
    { title: "Secure First DFI Expansion Grant", status: false, target: "Requires 30 continuous log-days", reward: "Cooperative grant matching" },
    { title: "Onboard 5 Referrals as Ambassador", status: false, target: "Earn R 1,750 bonuses", reward: "Ambassador Cash Bonus" }
  ];

  const handleAction = (label: string) => {
    if (onTriggerNotification) {
      onTriggerNotification(`Opening ${label} dashboard route...`, 'info');
    }
  };

  return (
    <Card radius="3xl" padding="md" className="overflow-hidden shadow-2xl space-y-6">
      {/* Tracker Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-400 font-bold flex items-center gap-1">
            <Trophy className="w-3 h-3 text-yellow-400" />
            Progression loop
          </span>
          <h3 className="text-xl font-extrabold text-slate-100">Your Business Journey</h3>
          <p className="text-xs text-slate-400 mt-1">
            Build your credibility, climb the credit scoring ladder, and unlock real financial opportunities.
          </p>
        </div>
        
        {/* Toggle Controls */}
        <div className="grid grid-cols-3 bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-xs">
          <button
            onClick={() => setActiveCycle('daily')}
            className={`px-3 py-2 rounded-lg transition-colors font-semibold ${
              activeCycle === 'daily' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            Daily Hook
          </button>
          <button
            onClick={() => setActiveCycle('weekly')}
            className={`px-3 py-2 rounded-lg transition-colors font-semibold ${
              activeCycle === 'weekly' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            Weekly Goal
          </button>
          <button
            onClick={() => setActiveCycle('monthly')}
            className={`px-3 py-2 rounded-lg transition-colors font-semibold ${
              activeCycle === 'monthly' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            Monthly Moat
          </button>
        </div>
      </div>

      {/* Render Cycles */}
      {activeCycle === 'daily' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>📅 DAILY REINFORCEMENTS (5 MIN HOOK)</span>
            <span className="text-emerald-400 font-mono font-bold">You saved R 47 in co-ops today!</span>
          </div>

          <div className="space-y-3">
            {dailyTasks.map((t, idx) => (
              <div key={idx} className="bg-slate-950/60 border border-slate-800/60 p-4 rounded-xl flex items-center justify-between gap-4 font-mono text-xs">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-full ${t.status ? 'bg-emerald-900/30 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className={`text-slate-200 font-semibold ${t.status ? 'line-through text-slate-500' : ''}`}>{t.title}</h4>
                    <span className="text-[10px] text-indigo-400 mt-0.5 block">{t.points}</span>
                  </div>
                </div>
                {!t.status ? (
                  <button
                    onClick={() => handleAction(t.actionLabel)}
                    className="px-3 py-1 bg-indigo-900/40 border border-indigo-500/30 text-indigo-300 hover:bg-slate-800 rounded transition-colors text-[10px] font-semibold"
                  >
                    {t.actionLabel}
                  </button>
                ) : (
                  <span className="text-[10px] text-emerald-500">Done</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeCycle === 'weekly' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>📋 WEEKLY MILESTONES (15 MIN AUDIT)</span>
            <span className="text-indigo-400 font-mono font-bold">Streak length: 3 weeks active</span>
          </div>

          <div className="space-y-3">
            {weeklyMilestones.map((m, idx) => (
              <div key={idx} className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl flex items-start gap-3">
                <div className={`p-1.5 rounded-full mt-0.5 ${m.status ? 'bg-emerald-900/30 text-emerald-400' : 'bg-amber-900/30 text-amber-500'}`}>
                  {m.status ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <Hourglass className="w-4 h-4 animate-pulse" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-slate-200">{m.title}</h4>
                  <p className="text-[11px] text-slate-400">{m.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeCycle === 'monthly' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>🚀 MONTHLY GROWTH LOOPS (30 MIN APPLICATION)</span>
            <span className="text-amber-400 font-mono font-bold">Unlocks sEFA matching grants</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {monthlyGoals.map((g, idx) => (
              <div key={idx} className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col justify-between hover:border-slate-800 transition-all">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-500">Goal {idx + 1}</span>
                    <span className={g.status ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                      {g.status ? '✔ Met' : 'Pending'}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-200 mt-2 leading-snug">{g.title}</h4>
                  <p className="text-[10px] text-slate-400 italic">Requirement: {g.target}</p>
                </div>
                
                <div className="mt-4 pt-3 border-t border-slate-900 font-mono text-[10px] text-indigo-400">
                  🎁 Reward: {g.reward}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
