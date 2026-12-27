// src/components/command-centre/tabs/SyncDiagnosticsTab.tsx
import React, { useMemo, useState } from 'react';
import { Card } from '../../ui/Card';
import { 
  Database, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Activity,
  TrendingUp,
  Server,
  Zap,
  Clock,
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
import { useOfflineQueue } from '@/hooks/useOfflineSync';

export interface SyncDiagnosticsTabProps {
  project?: string;
  onTriggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
}

export function SyncDiagnosticsTab({ project, onTriggerNotification }: SyncDiagnosticsTabProps) {
  const [isBulkScannerOpen, setIsBulkScannerOpen] = useState(false);
  const offlineQueue = useOfflineQueue();
  const queueSummary = useMemo(() => ({
    total: offlineQueue.length,
    synced: offlineQueue.filter(i => i.synced).length,
    failed: offlineQueue.filter(i => i.failed).length,
    pending: offlineQueue.filter(i => !i.synced && !i.failed).length
  }), [offlineQueue]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card radius="2xl" padding="none" className="p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-xl">📡</span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100">Field Synchronization Diagnostics & Telemetry</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time inspection of this device's offline sync queue: per-record progress, CIPC error resolution, and conflict/failure breakdowns.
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
            className="px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Download full CSV report of registration records with errors and timestamps"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </Card>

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
        }}
        onBatchProcessed={(count) => {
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

