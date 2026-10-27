// src/components/agent/OfflineSyncD3Chart.tsx
import React, { useMemo } from 'react';
import {
  RefreshCw,
  AlertTriangle,
  Activity
} from 'lucide-react';
import { useOfflineQueue } from '../../hooks/useOfflineSync';

interface OfflineSyncD3ChartProps {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

export function OfflineSyncD3Chart({ onTriggerNotification }: OfflineSyncD3ChartProps) {
  const offlineQueue = useOfflineQueue();
  const liveQueueStats = useMemo(() => {
    const total = offlineQueue.length;
    const synced = offlineQueue.filter(i => i.synced).length;
    const failed = offlineQueue.filter(i => i.failed).length;
    const pending = total - synced - failed;
    return { total, pending, synced, failed };
  }, [offlineQueue]);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 font-mono text-slate-100 shadow-xl">
      {/* Component Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 rounded-xl">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              Offline Queue Sync Status
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
                LIVE QUEUE SNAPSHOT
              </span>
            </h4>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              Current offline sync queue standing, read live from the offline-first engine.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            window.dispatchEvent(new Event('offline_queue_updated'));
            if (onTriggerNotification) {
              onTriggerNotification('Offline queue snapshot refreshed!', 'info');
            }
          }}
          className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl transition cursor-pointer"
          title="Refresh queue snapshot"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Stats Bar -- real current-queue counts from useOfflineQueue(), not a historical series */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Queued Items</span>
          <div className="text-xl font-extrabold text-slate-100">
            {liveQueueStats.total}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Synced</span>
          <div className="text-xl font-extrabold text-emerald-400">
            {liveQueueStats.synced}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Pending</span>
          <div className="text-xl font-extrabold text-amber-400">
            {liveQueueStats.pending}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Failed</span>
          <div className={`text-xl font-extrabold ${liveQueueStats.failed > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            {liveQueueStats.failed}
          </div>
        </div>
      </div>

      {/* Historical trend -- this codebase's offline queue (src/lib/offline-first.ts via
          useOfflineQueue()) only exposes current queue state, not a persisted time series,
          so there is no real data to chart here. This used to run a D3 time-series chart off
          a generateSyncHistory() function that fabricated 24h/7d/30d success-rate and latency
          points on every mount, labeled "REAL-TIME TIME-SERIES". Shown honestly instead. */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
        <div>
          <h5 className="text-sm font-bold text-slate-100">Historical sync trend not yet tracked</h5>
          <p className="text-xs text-slate-400 font-sans mt-1 leading-relaxed">
            The offline sync queue only tracks current state, not a persisted history of past sync
            success rates or latency over time. This chart will populate once that history is
            recorded; it will not show generated data in the meantime.
          </p>
        </div>
      </div>
    </div>
  );
}
