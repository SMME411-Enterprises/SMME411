// src/components/agent/PerformanceDashboard.tsx
import React, { useState } from 'react';
import {
  BarChart3,
  Zap,
  Trash2,
  AlertTriangle,
  Database,
  RefreshCw
} from 'lucide-react';
import { offlineFirstEngine, SuperAppOffline } from '../../lib/offline-first';
import { useOfflineQueue } from '../../hooks/useOfflineSync';
import { GeographicComplianceHeatmap, ZoneComplianceData } from './GeographicComplianceHeatmap';
import { Card } from '../ui/Card';
import { ModalShell } from '../ui/ModalShell';
import { OfflineSyncD3Chart } from './OfflineSyncD3Chart';
import { SyncQueueReduction30DayChart } from './SyncQueueReduction30DayChart';
import { ShiftProductivityCard } from './ShiftProductivityCard';


interface PerformanceDashboardProps {
  territory?: string;
  agentName?: string;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

export function PerformanceDashboard({
  territory = 'Soweto',
  agentName = 'Field Agent',
  onTriggerNotification
}: PerformanceDashboardProps) {
  const queueRecords = useOfflineQueue();
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncFilterTab, setSyncFilterTab] = useState<'all' | 'synced' | 'pending' | 'failed'>('all');

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await SuperAppOffline.syncNow({ force: true });
      if (onTriggerNotification) {
        onTriggerNotification(
          `Manual sync executed via SuperAppOffline! ${res.syncedCount} items synced, ${res.failedCount} failed retries.`,
          res.failedCount > 0 ? 'alert' : 'success'
        );
      }
    } catch (err: any) {
      console.error('SuperAppOffline.syncNow execution error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <Card radius="2xl" padding="sm" className="performance-dashboard space-y-6 font-mono text-slate-100 shadow-xl">
      
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-950/80 border border-indigo-800/60 rounded-xl text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-100 tracking-wide uppercase flex items-center gap-2">
                Field Agent Performance Dashboard
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                Shift productivity, compliance coverage, and offline sync status for {territory}.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Visit volume, onboarding counts, conversion rate and territory breakdown used to come from
          a dailyData/weeklyData/territoryData set of fixed arrays (a week of "Mon"-"Sun" visit/onboarding
          counts, 4 weeks of trend numbers, and 4 fixed territory rows) presented under an "ACTIVE SHIFT
          METRICS" / "Real-time tracking" banner -- none of it backed by any visit log, onboarding-count
          table or per-territory aggregation in this codebase. The only real, live data this dashboard has
          is the offline sync queue below (via useOfflineQueue()), which reflects actual queued submissions,
          not a field-visit or territory breakdown. Shown honestly instead of fabricated KPI cards and charts. */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
        <div>
          <h5 className="text-sm font-bold text-slate-100">Visit, onboarding and territory trends not yet tracked</h5>
          <p className="text-xs text-slate-400 font-sans mt-1 leading-relaxed">
            This codebase doesn't yet persist a log of field visits, daily/weekly onboarding counts, or
            per-territory onboarding breakdowns. This panel will populate once that data is tracked; it will
            not show placeholder numbers in the meantime. The offline sync queue below reflects real queued
            submissions.
          </p>
        </div>
      </div>

      {/* SHIFT PRODUCTIVITY & GEOGRAPHIC COVERAGE CARD */}
      <ShiftProductivityCard 
        territory={territory} 
        agentName={agentName} 
        onTriggerNotification={onTriggerNotification} 
      />

      {/* D3 Geographic Compliance Heatmap Section */}
      <GeographicComplianceHeatmap 
        territoryName={territory} 
        onSelectZone={(zone: ZoneComplianceData) => {
          if (onTriggerNotification) {
            onTriggerNotification(`Inspecting ${zone.name}: ${zone.complianceDensity}% ELITE compliance density`, "info");
          }
        }}
      />

      {/* D3 Offline Queue Sync Success Rate Visualizer Component */}
      <OfflineSyncD3Chart onTriggerNotification={onTriggerNotification} />

      {/* 30-Day Daily Sync Queue Length Reduction Trend Visualization */}
      <SyncQueueReduction30DayChart onTriggerNotification={onTriggerNotification} />

      {/* Offline Queue Record Rows & Maintenance Table with Dedicated Delete Button & Manual Sync */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-950/80 border border-rose-800/60 rounded-xl text-rose-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-slate-100 uppercase tracking-wide flex items-center gap-2 font-mono">
                Offline Sync Queue Management
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-indigo-300 font-bold">
                  DATABASE ROWS ({queueRecords.length})
                </span>
              </h4>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                Manage cached transaction payloads, review sync statuses, filter diagnostic records, and trigger manual synchronization via SuperAppOffline.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Sync Now Button invoking SuperAppOffline.syncNow() */}
            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncing}
              className={`px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-950 ${
                isSyncing ? 'opacity-75 cursor-not-allowed' : ''
              }`}
              title="Manually trigger SuperAppOffline.syncNow() engine execution"
            >
              <Zap className={`w-3.5 h-3.5 text-emerald-200 ${isSyncing ? 'animate-bounce' : ''}`} />
              <span>{isSyncing ? 'Syncing Now...' : 'Sync Now'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('offline_queue_updated'))}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-mono rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Refresh Queue</span>
            </button>
          </div>
        </div>

        {/* Tab-based UI Filter for Sync Diagnostic Panel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800 font-mono text-xs">
          {[
            { id: 'all', label: 'All Records', count: queueRecords.length },
            { id: 'synced', label: 'Synced', count: queueRecords.filter(i => i.synced).length },
            { id: 'pending', label: 'Pending', count: queueRecords.filter(i => !i.synced && !i.failed).length },
            { id: 'failed', label: 'Failed', count: queueRecords.filter(i => i.failed).length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSyncFilterTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                syncFilterTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-100 border border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                syncFilterTab === tab.id ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-800 text-slate-300'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {queueRecords.length === 0 ? (
          <div className="py-8 text-center text-slate-500 font-mono text-xs border border-dashed border-slate-800 rounded-xl bg-slate-900/30">
            No active queue records found in offline database cache.
          </div>
        ) : (
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {queueRecords
              .filter(item => {
                if (syncFilterTab === 'synced') return item.synced;
                if (syncFilterTab === 'pending') return !item.synced && !item.failed;
                if (syncFilterTab === 'failed') return item.failed;
                return true;
              })
              .map((item) => (
              <Card
                key={item.id}
                radius="xl"
                padding="none"
                className="p-3 hover:border-slate-700 flex items-center justify-between gap-3 transition-colors font-mono text-xs"
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-100 truncate max-w-[220px]">
                      {item.data?.businessName || item.data?.product || item.id}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-950 border border-indigo-800/60 text-indigo-300 uppercase font-bold">
                      {item.action || 'TRANSACTION'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-3">
                    <span>ID: <strong className="text-slate-300">{item.id}</strong></span>
                    <span>Time: <strong className="text-slate-400">{new Date(item.timestamp).toLocaleTimeString()}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {item.synced ? (
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-950/60 border border-emerald-500/50 text-emerald-400 rounded-full uppercase tracking-wider">
                      ✓ Synced
                    </span>
                  ) : item.failed ? (
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-rose-950/60 border border-rose-500/50 text-rose-400 rounded-full uppercase tracking-wider animate-pulse">
                      ⚠️ Failed
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-amber-950/60 border border-amber-500/50 text-amber-400 rounded-full uppercase tracking-wider">
                      ⏳ Pending
                    </span>
                  )}

                  {/* Dedicated Delete Button */}
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="px-2.5 py-1 bg-rose-950/40 hover:bg-rose-900/80 border border-rose-800/50 hover:border-rose-500 text-rose-400 hover:text-rose-200 font-mono text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    title="Delete record from offline queue database"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Delete</span>
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal for Deleting Queue Record in Performance Dashboard */}
      {itemToDelete && (
        <ModalShell
          isOpen={!!itemToDelete}
          onClose={() => setItemToDelete(null)}
          closeOnBackdropClick={false}
          maxWidth="md"
          panelClassName="p-6 space-y-4 font-mono"
        >
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 bg-rose-950 border border-rose-800 rounded-xl text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wide">
                  Confirm Delete Queue Record
                </h3>
                <p className="text-[11px] text-slate-400 font-sans">
                  Performance Dashboard Database Purge
                </p>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Record ID:</span>
                <strong className="text-indigo-400">{itemToDelete.id}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Action:</span>
                <strong className="text-slate-200 uppercase">{itemToDelete.action}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Business / Title:</span>
                <strong className="text-slate-100 truncate max-w-[200px]">
                  {itemToDelete.data?.businessName || itemToDelete.data?.product || itemToDelete.id}
                </strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Status:</span>
                <strong className={itemToDelete.synced ? 'text-emerald-400' : itemToDelete.failed ? 'text-rose-400' : 'text-amber-400'}>
                  {itemToDelete.synced ? 'Synced' : itemToDelete.failed ? 'Failed' : 'Pending'}
                </strong>
              </div>
            </div>

            <div className="bg-rose-950/20 border border-rose-900/40 p-3 rounded-xl text-xs text-rose-300 font-sans leading-relaxed">
              ⚠️ Are you sure you want to permanently delete this pending/failed queue item from the local database?
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  offlineFirstEngine.removeQueueItem(itemToDelete.id);
                  if (onTriggerNotification) {
                    onTriggerNotification(`Deleted record ${itemToDelete.id} from offline database.`, 'info');
                  }
                  setItemToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-rose-600/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Record</span>
              </button>
            </div>
        </ModalShell>
      )}

    </Card>
  );
}

export default PerformanceDashboard;
