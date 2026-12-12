import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from 'recharts';
import {
  AlertTriangle,
  WifiOff,
  CheckCircle2,
  Download
} from 'lucide-react';

// Real failed offline-queue items, as passed by callers from
// offlineFirstEngine.getQueue().filter(i => i.failed) (see
// src/lib/offline-first.ts' OfflineQueueItem). Every field here is
// whatever that real queue item actually carries -- nothing here is
// invented.
export interface FailedSyncRecord {
  id: string;
  errorCode?: string;
  errorMessage?: string;
  reason?: string;
  timestamp?: string;
  data?: { businessName?: string; product?: string; [key: string]: any };
}

export interface SyncFailureBreakdownChartProps {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  failedRecords?: FailedSyncRecord[];
}

interface GroupedFailure {
  code: string;
  count: number;
  color: string;
  records: FailedSyncRecord[];
}

// Cycling style palette for whatever distinct error codes actually show up
// in the real failed records -- this assigns color only, it never
// invents a category, name or percentage.
const PALETTE = ['#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981', '#ec4899', '#06b6d4'];

export function SyncFailureBreakdownChart({
  onTriggerNotification,
  failedRecords = []
}: SyncFailureBreakdownChartProps) {
  // This chart used to pick from a hardcoded TIMEFRAME_DATA table (fake
  // per-category counts/percentages for 24h/7d/30d, invented error codes
  // like "ERR_NET_SOCKET_TIMEOUT", and invented spaza business names)
  // under a "Failures by Category" banner, only nudging the real
  // `failedRecords` count into one fabricated bucket. This codebase has no
  // table that persists a historical, categorized failure breakdown, so
  // that whole dataset was fictional. Replaced with a real grouping of
  // whatever `failedRecords` the caller actually passes in, grouped by
  // each item's own real `errorCode` (falling back to its real
  // `errorMessage`/`reason`, or "Uncategorized" if neither is present).
  const groupedFailures: GroupedFailure[] = useMemo(() => {
    const map = new Map<string, GroupedFailure>();
    failedRecords.forEach(record => {
      const key = record.errorCode || record.reason || 'uncategorized';
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.records.push(record);
      } else {
        map.set(key, {
          code: record.errorCode || 'Uncategorized',
          count: 1,
          color: PALETTE[map.size % PALETTE.length],
          records: [record]
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [failedRecords]);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const activeGroup = groupedFailures.find(g => g.code === selectedCode) || groupedFailures[0] || null;

  const handleExportDiagnostics = () => {
    try {
      const diagnosticPayload = {
        title: 'TraderOS Sync Failure Export (current offline queue)',
        generatedAt: new Date().toISOString(),
        totalFailures: failedRecords.length,
        failures: failedRecords.map(r => ({
          id: r.id,
          errorCode: r.errorCode || null,
          errorMessage: r.errorMessage || r.reason || null,
          timestamp: r.timestamp || null,
          businessName: r.data?.businessName || null
        }))
      };

      const blob = new Blob([JSON.stringify(diagnosticPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sync_failures_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (onTriggerNotification) {
        onTriggerNotification('Sync failure export downloaded as JSON!', 'info');
      }
    } catch (e) {
      console.error('Failed to export sync failure records', e);
    }
  };

  if (failedRecords.length === 0) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl font-mono space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <h4 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider">
            Sync Diagnostics: Failures by Category
          </h4>
        </div>
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h5 className="text-sm font-bold text-slate-100">No sync failures currently queued</h5>
          </div>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            There are no failed offline sync records right now. A historical breakdown of failures by day
            (24h/7d/30d) isn't tracked by this codebase's offline queue either -- this panel only reflects
            the real queue's current state.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl font-mono space-y-6">

      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Sync Diagnostics: Failures by Category
            </h4>
            <span className="bg-rose-950/80 text-rose-300 border border-rose-800 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase">
              {failedRecords.length} Currently Queued
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-sans">
            Real failed offline sync records, grouped by each record's own error code. Not a historical
            trend -- this codebase doesn't persist failure history over time yet.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportDiagnostics}
          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          title="Export real failed sync records as JSON"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Export Failures</span>
        </button>
      </div>

      {/* PIE CHART & DETAILS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">

        <div className="lg:col-span-6 bg-slate-900/60 border border-slate-800 p-5 rounded-2xl flex flex-col items-center justify-center relative min-h-[300px]">
          <div className="w-full h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={groupedFailures}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={98}
                  paddingAngle={4}
                  dataKey="count"
                  nameKey="code"
                  onClick={(d: any) => d && d.code && setSelectedCode(d.code)}
                  cursor="pointer"
                  animationDuration={700}
                >
                  {groupedFailures.map((entry) => (
                    <Cell
                      key={`cell-${entry.code}`}
                      fill={entry.color}
                      stroke={activeGroup?.code === entry.code ? '#ffffff' : 'transparent'}
                      strokeWidth={activeGroup?.code === entry.code ? 2 : 0}
                      className="transition-all hover:opacity-90"
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, _name: any, props: any) => [`${value} record(s)`, props?.payload?.code]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px', color: '#f8fafc' }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-100">{failedRecords.length}</span>
              <span className="text-[9px] text-slate-400 uppercase font-extrabold tracking-widest">Total Failures</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-800/60 w-full">
            {groupedFailures.map((g) => (
              <button
                key={g.code}
                type="button"
                onClick={() => setSelectedCode(g.code)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  activeGroup?.code === g.code
                    ? 'bg-slate-800 border-slate-600 text-slate-100 shadow'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                <span className="truncate max-w-[140px]">{g.code}</span>
                <span className="font-mono text-slate-500">({g.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* SELECTED GROUP: REAL RECORDS */}
        <div className="lg:col-span-6 space-y-4">
          {activeGroup && (
            <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="p-2.5 rounded-xl text-slate-950 font-black"
                    style={{ backgroundColor: activeGroup.color }}
                  >
                    <WifiOff className="w-5 h-5 text-slate-950" />
                  </div>
                  <h5 className="text-sm font-black text-slate-100 truncate max-w-[220px]" title={activeGroup.code}>
                    {activeGroup.code}
                  </h5>
                </div>
                <span className="text-xl font-black text-slate-100">{activeGroup.count}</span>
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                  Failed Records:
                </span>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {activeGroup.records.map(record => (
                    <div key={record.id} className="p-2 bg-slate-950/90 border border-slate-800 rounded-lg text-[10px] space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-200 truncate">
                          {record.data?.businessName || record.data?.product || record.id}
                        </span>
                        {record.timestamp && (
                          <span className="text-slate-500 font-mono text-[9px] shrink-0">
                            {new Date(record.timestamp).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="text-slate-400 text-[9.5px] font-sans">
                        {record.errorMessage || record.reason || 'No error detail recorded for this item.'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

export default SyncFailureBreakdownChart;
