// src/components/trust/TrustTimeline.tsx
import React from 'react';
import { Shield, Clock, TrendingUp, CheckCircle2, Award } from 'lucide-react';
import { Card } from '../ui/Card';

export interface TrustTimelineEntry {
  date: string;
  score: number;
  label: string;
  pointsGained?: number;
}

export interface TrustTimelineProps {
  history?: TrustTimelineEntry[];
}

export function TrustTimeline({ history }: TrustTimelineProps) {
  const defaultHistory: TrustTimelineEntry[] = [
    { date: '22 Jul 2026', score: 785, label: 'Double-entry ledger velocity + AI bank statement verification', pointsGained: 38 },
    { date: '15 Jul 2026', score: 747, label: 'SARS Tax Clearance pin verified active', pointsGained: 25 },
    { date: '01 Jul 2026', score: 722, label: 'Standard Bank 3-month statement uploaded and audited', pointsGained: 35 },
    { date: '15 Jun 2026', score: 687, label: 'CIPC COR14.3 active status confirmed', pointsGained: 40 },
    { date: '10 May 2026', score: 647, label: 'Enterprise account created and phone number verified', pointsGained: 50 },
  ];

  const data = history && history.length > 0 ? history : defaultHistory;

  return (
    <Card radius="2xl" padding="none" className="p-6 text-slate-100 shadow-xl">
      <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs uppercase tracking-wider">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span>Audit History</span>
          </div>
          <h3 className="text-lg font-bold font-sans text-slate-100 mt-1">Your Trust DNA Journey</h3>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-950/80 px-3 py-1.5 rounded-xl border border-emerald-500/30">
          <TrendingUp className="w-4 h-4" />
          <span>+138 pts in 90 days</span>
        </div>
      </div>

      <div className="relative pl-2">
        {data.map((entry, index) => (
          <div key={index} className="flex items-start gap-4 mb-5 last:mb-0 relative group">
            {/* Timeline connector line */}
            {index < data.length - 1 && (
              <div className="absolute top-4 left-2.5 w-0.5 h-12 bg-slate-800 group-hover:bg-indigo-500/50 transition-colors" />
            )}

            {/* Timeline indicator dot */}
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center z-10 flex-shrink-0 mt-0.5 ${
                index === 0
                  ? 'bg-indigo-600 border-2 border-indigo-400 text-white ring-4 ring-indigo-500/20'
                  : 'bg-slate-800 border-2 border-slate-700 text-slate-400'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
            </div>

            {/* Entry details */}
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition-all">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-100 text-base">{entry.score} pts</span>
                  {entry.pointsGained && (
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-500/30">
                      +{entry.pointsGained}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-300 mt-0.5 font-sans">{entry.label}</div>
              </div>

              <div className="text-xs font-mono text-slate-400 flex-shrink-0">{entry.date}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
