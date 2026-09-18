// src/components/command-centre/tabs/SyncDiagnosticsTab.tsx
import React, { useState, useEffect } from 'react';
import { 
  Database, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  MapPin, 
  Activity, 
  TrendingUp,
  Server,
  Zap,
  Clock,
  Radio,
  Layers,
  Download,
  QrCode
} from 'lucide-react';
import { ItemizedSyncQueueTracker } from '@/components/agent/field/ItemizedSyncQueueTracker';
import { SyncFailureBreakdownChart } from '@/components/agent/SyncFailureBreakdownChart';
import { SyncConflictResolver } from '@/components/agent/SyncConflictResolver';
import { BulkCertificateScannerModal } from '@/components/agent/field/BulkCertificateScannerModal';
import { offlineFirstEngine } from '@/lib/offline-first';
import { exportSyncDiagnosticsCsv } from '@/lib/reports/SyncDiagnosticsCsvExporter';

export interface SyncDiagnosticsTabProps {
  project?: string;
  onTriggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
}

export function SyncDiagnosticsTab({ project, onTriggerNotification }: SyncDiagnosticsTabProps) {
  const [isBulkScannerOpen, setIsBulkScannerOpen] = useState(false);
  const [queueSummary, setQueueSummary] = useState({
    total: 0,
    synced: 0,
    failed: 0,
    pending: 0
  });

  const loadSummary = () => {
    const q = offlineFirstEngine.getQueue();
    setQueueSummary({
      total: q.length,
      synced: q.filter(i => i.synced).length,
      failed: q.filter(i => i.failed).length,
      pending: q.filter(i => !i.synced && !i.failed).length
    });
  };

  useEffect(() => {
    loadSummary();
    const handleUpdate = () => loadSummary();
    window.addEventListener('offline_queue_updated', handleUpdate);
    window.addEventListener('db_updated', handleUpdate);
    return () => {
      window.removeEventListener('offline_queue_updated', handleUpdate);
      window.removeEventListener('db_updated', handleUpdate);
    };
  }, []);

  const handleExportCsv = () => {
    const q = offlineFirstEngine.getQueue();
    if (q.length === 0) {
      if (onTriggerNotification) {
        onTriggerNotification('Sync Diagnostics', 'No registration records in queue to export.', 'info');
      }
      return;
    }
    const result = exportSyncDiagnosticsCsv(q, {
      fileNamePrefix: 'SMME411_Sync_Diagnostics_Report'
    });
    if (onTriggerNotification) {
      onTriggerNotification('Sync Diagnostics', `Exported ${result.totalExported} registration records to CSV (${result.filename})`, 'success');
    }
  };

  // District Queue Telemetry
  const districtQueues = [
    { name: 'Soweto (Gauteng)', officers: 8, pending: 4, syncedToday: 42, health: 'Optimal (98.2%)', latency: '420ms' },
    { name: 'Khayelitsha (Western Cape)', officers: 6, pending: 2, syncedToday: 31, health: 'Optimal (99.1%)', latency: '380ms' },
    { name: 'Umlazi (KwaZulu-Natal)', officers: 5, pending: 3, syncedToday: 28, health: 'Minor Latency (95.4%)', latency: '890ms' },
    { name: 'Alexandra (Gauteng)', officers: 4, pending: 1, syncedToday: 19, health: 'Optimal (98.8%)', latency: '440ms' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-xl">📡</span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Field Synchronization Diagnostics & Telemetry</h2>
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full">
              Live Gateway Feed
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time inspection of field patrol queue queues, per-record progress bars, CIPC error resolution, and multi-district throughput.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Bulk QR Scanner Modal Trigger */}
          <button
            type="button"
            id="header-bulk-scan-qr-btn"
            onClick={() => setIsBulkScannerOpen(true)}
            className="px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-all cursor-pointer border border-indigo-500/40 hover:scale-[1.02] active:scale-95"
            title="Open continuous bulk certificate QR scanner"
          >
            <QrCode className="w-3.5 h-3.5 text-indigo-200" />
            <span>Bulk Scan QR</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            id="header-export-sync-csv-btn"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Download full CSV report of registration records with errors and timestamps"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 rounded-xl text-xs font-mono text-emerald-700 dark:text-emerald-300">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-500" />
            <span>Ingress: ONLINE</span>
          </div>
        </div>
      </div>

      {/* Regional Gateway Mesh Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {districtQueues.map((district, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                <MapPin className="w-3 h-3 text-indigo-500" /> {district.name}
              </span>
              <span className="text-[10px] font-mono text-emerald-500 font-semibold">{district.health}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] text-slate-400 block">Active Officers</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{district.officers} in field</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Synced Today</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{district.syncedToday} records</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Itemized Queue Synchronizer with Per-Item Progress Bars */}
      <ItemizedSyncQueueTracker
        onTriggerNotification={(msg, type) => {
          if (onTriggerNotification) {
            onTriggerNotification('Sync Diagnostics', msg, type);
          }
        }}
      />

      {/* Cross-Cutting Conflict Resolver & Failure Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SyncConflictResolver
          onTriggerNotification={(msg, type) => {
            if (onTriggerNotification) {
              onTriggerNotification('Sync Conflict Resolver', msg, type);
            }
          }}
        />

        <SyncFailureBreakdownChart
          onTriggerNotification={(msg, type) => {
            if (onTriggerNotification) {
              onTriggerNotification('Failure Category Breakdown', msg, type);
            }
          }}
          failedRecords={offlineFirstEngine.getQueue().filter(i => i.failed)}
        />
      </div>

      {/* Bulk Certificate Sequential QR Scanner Modal */}
      <BulkCertificateScannerModal
        isOpen={isBulkScannerOpen}
        onClose={() => {
          setIsBulkScannerOpen(false);
          loadSummary();
        }}
        onBatchProcessed={(count) => {
          loadSummary();
          if (onTriggerNotification) {
            onTriggerNotification('Bulk Scanner', `Processed ${count} certificates in bulk batch!`, 'success');
          }
        }}
        onTriggerNotification={(msg, type) => {
          if (onTriggerNotification) {
            onTriggerNotification('Bulk Scanner', msg, type);
          }
        }}
      />
    </div>
  );
}

export default SyncDiagnosticsTab;

