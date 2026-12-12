// src/components/agent/SyncQueueReduction30DayChart.tsx
import React from 'react';
import { TrendingDown, AlertTriangle } from 'lucide-react';

interface Props {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

// This component used to generate 30 days of "daily sync queue length
// reduction" data from scratch on every mount (a random walk seeded at a
// fixed starting queue length of 120, re-randomized each render) and
// present it as a "QUEUE DRAIN TREND" chart. This codebase's offline sync
// queue (src/lib/offline-first.ts, read via useOfflineQueue()) only
// exposes current queue state -- it does not persist a daily history of
// queue length over time, so there is no real 30-day trend to chart.
// Replaced with an honest "not yet tracked" panel rather than fabricated
// numbers that looked like a real drain trend but changed randomly on
// every page load.
export const SyncQueueReduction30DayChart: React.FC<Props> = () => {
  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
      <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
        <div className="p-2 bg-emerald-950/80 border border-emerald-800/60 rounded-xl text-emerald-400">
          <TrendingDown className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-xs font-extrabold text-slate-100 uppercase tracking-wide font-mono">
            30-Day Daily Sync Queue Length Reduction
          </h4>
          <p className="text-[11px] text-slate-400 font-sans mt-0.5">
            Daily reduction velocity of pending offline sync items over the last 30 days.
          </p>
        </div>
      </div>

      <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
        <div>
          <h5 className="text-sm font-bold text-slate-100">Historical trend not yet tracked</h5>
          <p className="text-xs text-slate-400 font-sans mt-1 leading-relaxed">
            The offline sync queue only tracks current state, not a persisted daily history of queue
            length over time. This chart will populate once that history is recorded; it will not show
            generated data in the meantime.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SyncQueueReduction30DayChart;
