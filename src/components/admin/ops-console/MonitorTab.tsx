// src/components/admin/ops-console/MonitorTab.tsx
//
// Extracted from OpsConsole.tsx -- see OverviewTab.tsx for context on
// this split. Real host metrics (CPU/memory via os.loadavg/freemem) plus
// several honestly-"not tracked" gauges where no real counter exists yet.
import React from 'react';
import { Activity, Shield } from 'lucide-react';
import { StatusBadge } from '../../ui/StatusBadge';

interface MonitorTabProps {
  metrics: {
    cpu: number | null;
    memory: number | null;
    connections: number | null;
    queriesPerSec: number | null;
    requestsPerMinute: number | null;
    errorRate: number | null;
    queueLength: number | null;
  };
}

export function MonitorTab({ metrics }: MonitorTabProps) {
  return (
    <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-monitor-tab">

      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
            <Activity className="text-emerald-400 w-5 h-5" />
            Real-Time Gauges & Sentry Stream
          </h2>
          <p className="text-xxs text-slate-400">System performance and container resources, polled from the backend every 4 seconds -- no WebSocket connection exists.</p>
        </div>
        <StatusBadge tone="success" size="md" label="● POLLING EVERY 4S" className="animate-pulse" />
      </div>

      {/* GAUGES GRID (Part 4.1 specs) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 font-mono text-center">

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">CPU Core load</span>
          <span className="text-xl font-mono font-black text-slate-100 my-3 block">{metrics.cpu != null ? `${metrics.cpu}%` : '—'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className={`h-full ${(metrics.cpu ?? 0) > 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${metrics.cpu ?? 0}%` }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">Real host metric (os.loadavg) -- threshold 80%</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">Memory Alloc</span>
          <span className="text-xl font-mono font-black text-slate-100 my-3 block">{metrics.memory != null ? `${metrics.memory}%` : '—'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className={`h-full ${(metrics.memory ?? 0) > 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${metrics.memory ?? 0}%` }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">Real host metric (os.freemem/totalmem)</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">DB Client Connections</span>
          <span className="text-xl font-mono font-black text-slate-400 my-3 block">{metrics.connections != null ? metrics.connections : 'Not tracked'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-slate-700" style={{ width: metrics.connections != null ? `${Math.min(100, (metrics.connections / 100) * 100)}%` : '0%' }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">HTTPS/REST client -- no pool to count</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">Database Queries/sec</span>
          <span className="text-xl font-mono font-black text-slate-400 my-3 block">{metrics.queriesPerSec != null ? metrics.queriesPerSec : 'Not tracked'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-slate-700" style={{ width: metrics.queriesPerSec != null ? `${Math.min(100, (metrics.queriesPerSec / 500) * 100)}%` : '0%' }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">No query-rate counter wired yet</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">API Requests/min</span>
          <span className="text-xl font-mono font-black text-slate-400 my-3 block">{metrics.requestsPerMinute != null ? metrics.requestsPerMinute : 'Not tracked'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-slate-700" style={{ width: metrics.requestsPerMinute != null ? `${Math.min(100, (metrics.requestsPerMinute / 2000) * 100)}%` : '0%' }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">No request-rate counter wired yet</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">API Error Rate</span>
          <span className="text-xl font-mono font-black text-slate-400 my-3 block">{metrics.errorRate != null ? `${metrics.errorRate.toFixed(2)}%` : 'Not tracked'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-slate-700" style={{ width: metrics.errorRate != null ? `${(metrics.errorRate / 5) * 100}%` : '0%' }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">No error-rate counter wired yet</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
          <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">Queue Length</span>
          <span className="text-xl font-mono font-black text-slate-400 my-3 block">{metrics.queueLength != null ? metrics.queueLength : 'Not tracked'}</span>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-slate-700" style={{ width: metrics.queueLength != null ? `${(metrics.queueLength / 50) * 100}%` : '0%' }}></div>
          </div>
          <span className="text-[8px] text-slate-500 mt-2 block">No job-queue depth counter wired yet</span>
        </div>

      </div>

      {/* No admin-facing API exists to query Sentry/BetterStack for real
          alert history from this backend -- this used to render static,
          invented-looking log lines (a fake exception, a fake "R148,000
          reconciled" balance) with an "Auto-refresh is active" badge, as
          if they were a live feed. Disclosing the gap instead of
          fabricating a stream. */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl font-mono space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs uppercase font-extrabold text-slate-100 flex items-center gap-1">
            <Shield className="w-4 h-4 text-slate-500" />
            Sentry Active Exception Alerts & BetterStack triggers
          </h3>
          <span className="text-[8px] text-slate-500">Not connected</span>
        </div>

        <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl text-[9px] text-slate-500 space-y-2 h-40 overflow-y-auto font-mono scrollbar-none leading-relaxed flex items-center justify-center text-center">
          <span>No live feed wired up. backend/lib/sentry.js reports exceptions to Sentry when SENTRY_DSN is configured, but this panel has no admin API to read that history back -- view alerts directly in the Sentry/BetterStack dashboards.</span>
        </div>
      </div>

    </div>
  );
}
