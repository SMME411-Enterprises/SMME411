// src/components/agent/field/ItemizedSyncQueueTracker.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldAlert,
  Edit3,
  Trash2,
  ChevronRight,
  Filter,
  Search,
  Sparkles,
  Zap,
  Check,
  X,
  AlertTriangle,
  ArrowRight,
  UserCheck,
  PhoneCall,
  FileCheck2,
  Building2,
  Lock,
  Layers,
  RotateCcw,
  Info,
  ServerCrash,
  FileWarning,
  HelpCircle,
  Download,
  QrCode,
  ArrowUpDown,
  SlidersHorizontal
} from 'lucide-react';
import { 
  offlineFirstEngine, 
  OfflineQueueItem, 
  SyncItemProgressEvent, 
  REJECTION_CODES 
} from '../../../lib/offline-first';
import { exportSyncDiagnosticsCsv } from '../../../lib/reports/SyncDiagnosticsCsvExporter';
import { BulkCertificateScannerModal } from './BulkCertificateScannerModal';

export interface ItemizedSyncQueueTrackerProps {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  onSelectFailedRecordForEdit?: (record: OfflineQueueItem) => void;
  syncState?: 'synced' | 'pending' | 'error';
}

interface ItemSyncStatus {
  step: 1 | 2 | 3 | 4;
  stepName: string;
  progressPercent: number;
  status: 'idle' | 'validating' | 'verifying_cipc' | 'transmitting' | 'synced' | 'failed' | 'skipped';
  errorCode?: string;
  errorMessage?: string;
}

export function ItemizedSyncQueueTracker({
  onTriggerNotification,
  onSelectFailedRecordForEdit,
  syncState
}: ItemizedSyncQueueTrackerProps) {
  const [queue, setQueue] = useState<OfflineQueueItem[]>([]);
  const [itemProgressMap, setItemProgressMap] = useState<Record<string, ItemSyncStatus>>({});
  const [isBatchSyncing, setIsBatchSyncing] = useState(false);
  const [isRetryingFailedOnly, setIsRetryingFailedOnly] = useState(false);
  const [activeSyncingId, setActiveSyncingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'stuck' | 'syncing' | 'pending' | 'synced'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'failed_first' | 'pending_first' | 'retries'>('newest');
  const [isBulkScannerOpen, setIsBulkScannerOpen] = useState(false);
  const [hoveredFailedItemId, setHoveredFailedItemId] = useState<string | null>(null);
  
  // Inline editing state for quick self-correction
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    businessDescription: '',
    area: 'Soweto (Gauteng)'
  });

  // Load current offline queue
  const refreshQueue = () => {
    const currentQueue = offlineFirstEngine.getQueue();
    setQueue(currentQueue);
  };

  useEffect(() => {
    refreshQueue();

    const handleQueueUpdate = () => refreshQueue();
    const handleProgress = (e: any) => {
      const detail: SyncItemProgressEvent = e.detail;
      if (!detail || !detail.itemId) return;

      setItemProgressMap(prev => ({
        ...prev,
        [detail.itemId]: {
          step: detail.step,
          stepName: detail.stepName,
          progressPercent: detail.progressPercent,
          status: detail.status,
          errorCode: detail.errorCode,
          errorMessage: detail.errorMessage
        }
      }));

      if (detail.status === 'validating' || detail.status === 'verifying_cipc' || detail.status === 'transmitting') {
        setActiveSyncingId(detail.itemId);
      } else if (detail.status === 'synced' || detail.status === 'failed') {
        setActiveSyncingId(null);
      }
    };

    window.addEventListener('offline_queue_updated', handleQueueUpdate);
    window.addEventListener('db_updated', handleQueueUpdate);
    window.addEventListener('offline_sync_item_progress', handleProgress);

    return () => {
      window.removeEventListener('offline_queue_updated', handleQueueUpdate);
      window.removeEventListener('db_updated', handleQueueUpdate);
      window.removeEventListener('offline_sync_item_progress', handleProgress);
    };
  }, []);

  // Compute itemized metrics
  const totalCount = queue.length;
  const pendingCount = queue.filter(q => !q.synced && !q.failed).length;
  const stuckCount = queue.filter(q => q.failed).length;
  const syncedCount = queue.filter(q => q.synced).length;

  // Filter & Sort queue records
  const filteredQueue = useMemo(() => {
    const list = queue.filter(item => {
      const data = item.data || {};
      const businessName = (data.businessName || data.name || '').toLowerCase();
      const ownerName = (data.ownerName || data.directorName || '').toLowerCase();
      const phone = (data.phone || data.mobile || '').toLowerCase();
      const id = (item.id || '').toLowerCase();
      const query = searchQuery.toLowerCase().trim();

      const matchesSearch = !query || businessName.includes(query) || ownerName.includes(query) || phone.includes(query) || id.includes(query);

      if (!matchesSearch) return false;

      if (filterTab === 'stuck') return item.failed;
      if (filterTab === 'pending') return !item.synced && !item.failed;
      if (filterTab === 'synced') return item.synced;
      if (filterTab === 'syncing') return activeSyncingId === item.id || itemProgressMap[item.id]?.status === 'transmitting';

      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      }
      if (sortBy === 'name_asc') {
        const nameA = (a.data?.businessName || a.data?.name || a.id).toLowerCase();
        const nameB = (b.data?.businessName || b.data?.name || b.id).toLowerCase();
        return nameA.localeCompare(nameB);
      }
      if (sortBy === 'name_desc') {
        const nameA = (a.data?.businessName || a.data?.name || a.id).toLowerCase();
        const nameB = (b.data?.businessName || b.data?.name || b.id).toLowerCase();
        return nameB.localeCompare(nameA);
      }
      if (sortBy === 'failed_first') {
        if (a.failed && !b.failed) return -1;
        if (!a.failed && b.failed) return 1;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
      if (sortBy === 'pending_first') {
        const isPendingA = !a.synced && !a.failed;
        const isPendingB = !b.synced && !b.failed;
        if (isPendingA && !isPendingB) return -1;
        if (!isPendingA && isPendingB) return 1;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
      if (sortBy === 'retries') {
        return (b.retries || 0) - (a.retries || 0);
      }
      return 0;
    });
  }, [queue, searchQuery, filterTab, sortBy, activeSyncingId, itemProgressMap]);

  // Export CSV Handler
  const handleExportCsv = () => {
    if (queue.length === 0) return;
    const result = exportSyncDiagnosticsCsv(filteredQueue, {
      fileNamePrefix: 'Sync_Queue_Report',
      filterStatus: filterTab === 'stuck' ? 'failed' : (filterTab === 'pending' || filterTab === 'synced' ? filterTab : 'all')
    });
    if (onTriggerNotification) {
      onTriggerNotification(`Exported ${result.totalExported} registration records to CSV (${result.filename})`, 'success');
    }
  };

  // Seed sample test records into offline queue for testing diagnostics
  const handleSeedTestData = () => {
    const timestamp = new Date().toISOString();
    const sample1: OfflineQueueItem = {
      id: `queue_reg_${Date.now()}_1`,
      action: 'score',
      data: {
        businessName: 'Zola Superette & Spaza',
        ownerName: 'Zola Mthembu',
        phone: '0825551234',
        area: 'Soweto (Gauteng)',
        businessDescription: 'Corner grocery retail store supplying fresh bread, milk, and prepaid airtime.',
        category: 'Spaza Shop',
        score: 84
      },
      timestamp,
      retries: 0,
      synced: false,
      priority: 'high'
    };

    // Record with intentional CIPC name discrepancy to demonstrate stuck state
    const sample2: OfflineQueueItem = {
      id: `queue_reg_${Date.now()}_2`,
      action: 'score',
      data: {
        businessName: 'Fail-Safe Bakery Holdings',
        ownerName: 'Fail Thabo Khumalo',
        phone: '0834449876',
        area: 'Alexandra (Gauteng)',
        businessDescription: 'Commercial bakery producing artisanal township buns and confectionary.',
        category: 'Manufacturing',
        score: 72
      },
      timestamp,
      retries: 2,
      synced: false,
      failed: true,
      nonRetryable: true,
      errorCode: 'ERR_CIPC_MISMATCH',
      errorMessage: 'CIPC Gateway API 422: Director legal name "Fail Thabo Khumalo" failed validation against registered CIPC enterprise record (ID 8501015800083).',
      priority: 'medium'
    };

    // Record with invalid phone format
    const sample3: OfflineQueueItem = {
      id: `queue_reg_${Date.now()}_3`,
      action: 'score',
      data: {
        businessName: 'Umlazi Quick Car Wash',
        ownerName: 'Sipho Dlamini',
        phone: '082', // Invalid short phone
        area: 'Umlazi (KwaZulu-Natal)',
        businessDescription: 'Eco water-saving automotive valet & detailing service for local commuter taxis.',
        category: 'Automotive',
        score: 68
      },
      timestamp,
      retries: 1,
      synced: false,
      failed: true,
      nonRetryable: true,
      errorCode: 'ERR_ZA_PHONE_INVALID',
      errorMessage: 'Database Ingress 400: Mobile subscriber number "082" failed South African E.164 phone format validation (minimum 9 digits required).',
      priority: 'low'
    };

    const currentQueue = offlineFirstEngine.getQueue();
    offlineFirstEngine.saveQueue([...currentQueue, sample1, sample2, sample3]);
    refreshQueue();

    if (onTriggerNotification) {
      onTriggerNotification('Added field registration test records with simulated CIPC and phone validation telemetry.', 'info');
    }
  };

  // Trigger Force Sync for all items
  const handleForceSyncBatch = async (criticalOnly = false) => {
    if (isBatchSyncing || isRetryingFailedOnly) return;
    setIsBatchSyncing(true);

    if (onTriggerNotification) {
      onTriggerNotification('Starting itemized queue force synchronization with real-time per-record progress bars...', 'info');
    }

    try {
      const result = await offlineFirstEngine.syncNow({
        force: true,
        criticalOnly,
        onItemProgress: (event) => {
          setItemProgressMap(prev => ({
            ...prev,
            [event.itemId]: {
              step: event.step,
              stepName: event.stepName,
              progressPercent: event.progressPercent,
              status: event.status,
              errorCode: event.errorCode,
              errorMessage: event.errorMessage
            }
          }));
        }
      });

      refreshQueue();

      if (result.failedCount > 0) {
        if (onTriggerNotification) {
          onTriggerNotification(`Sync complete: ${result.syncedCount} synced, ${result.failedCount} records flagged with errors. Hover over "Failed" badges for API error details.`, 'alert');
        }
      } else {
        if (onTriggerNotification) {
          onTriggerNotification(`All ${result.syncedCount} queued records successfully synchronized with the cloud ledger!`, 'success');
        }
      }
    } catch (err: any) {
      if (onTriggerNotification) {
        onTriggerNotification(`Sync encountered an issue: ${err?.message || 'Network error'}`, 'alert');
      }
    } finally {
      setIsBatchSyncing(false);
      setActiveSyncingId(null);
    }
  };

  // Trigger Retry specifically for failed syncs
  const handleRetryFailedSyncs = async () => {
    if (isBatchSyncing || isRetryingFailedOnly || stuckCount === 0) return;
    setIsRetryingFailedOnly(true);

    if (onTriggerNotification) {
      onTriggerNotification(`Initiating targeted re-sync attempt for ${stuckCount} error-flagged registration records...`, 'info');
    }

    try {
      const result = await offlineFirstEngine.syncNow({
        force: true,
        failedOnly: true,
        onItemProgress: (event) => {
          setItemProgressMap(prev => ({
            ...prev,
            [event.itemId]: {
              step: event.step,
              stepName: event.stepName,
              progressPercent: event.progressPercent,
              status: event.status,
              errorCode: event.errorCode,
              errorMessage: event.errorMessage
            }
          }));
        }
      });

      refreshQueue();

      if (result.syncedCount > 0 && result.failedCount === 0) {
        if (onTriggerNotification) {
          onTriggerNotification(`Success: All ${result.syncedCount} previously failed records reconciled successfully!`, 'success');
        }
      } else if (result.failedCount > 0) {
        if (onTriggerNotification) {
          onTriggerNotification(`Retry complete: ${result.syncedCount} recovered, ${result.failedCount} records still require field agent data correction.`, 'alert');
        }
      } else {
        if (onTriggerNotification) {
          onTriggerNotification(`Retry finished with 0 recoveries. Check hover tooltips on failed records for specific API error messages.`, 'info');
        }
      }
    } catch (err: any) {
      if (onTriggerNotification) {
        onTriggerNotification(`Failed syncs retry error: ${err?.message || 'Gateway connection issue'}`, 'alert');
      }
    } finally {
      setIsRetryingFailedOnly(false);
      setActiveSyncingId(null);
    }
  };

  // Sync single item
  const handleSyncSingleItem = async (item: OfflineQueueItem) => {
    setActiveSyncingId(item.id);
    setItemProgressMap(prev => ({
      ...prev,
      [item.id]: {
        step: 1,
        stepName: 'Validating payload & POPIA hash...',
        progressPercent: 25,
        status: 'validating'
      }
    }));

    try {
      await offlineFirstEngine.syncNow({ 
        force: true,
        onItemProgress: (event) => {
          if (event.itemId === item.id) {
            setItemProgressMap(prev => ({
              ...prev,
              [item.id]: {
                step: event.step,
                stepName: event.stepName,
                progressPercent: event.progressPercent,
                status: event.status,
                errorCode: event.errorCode,
                errorMessage: event.errorMessage
              }
            }));
          }
        }
      });
      refreshQueue();
      if (onTriggerNotification) {
        onTriggerNotification(`Processed record ${item.data?.businessName || item.id}.`, 'info');
      }
    } finally {
      setActiveSyncingId(null);
    }
  };

  // Quick Inline Self-Correction
  const startInlineEdit = (item: OfflineQueueItem) => {
    setEditingItemId(item.id);
    setEditForm({
      businessName: item.data?.businessName || '',
      ownerName: item.data?.ownerName || '',
      phone: item.data?.phone || '',
      businessDescription: item.data?.businessDescription || '',
      area: item.data?.area || 'Soweto (Gauteng)'
    });
  };

  const saveInlineCorrection = (itemId: string) => {
    const currentQueue = offlineFirstEngine.getQueue();
    const target = currentQueue.find(q => q.id === itemId);
    if (target) {
      target.data = {
        ...target.data,
        businessName: editForm.businessName,
        ownerName: editForm.ownerName,
        phone: editForm.phone,
        businessDescription: editForm.businessDescription,
        area: editForm.area
      };
      // Clear stuck flags on manual correction
      target.failed = false;
      delete target.errorCode;
      delete target.errorMessage;
      delete target.nonRetryable;

      offlineFirstEngine.saveQueue(currentQueue);
      refreshQueue();

      // Reset progress state for this item
      setItemProgressMap(prev => ({
        ...prev,
        [itemId]: {
          step: 1,
          stepName: 'Self-corrected: Ready to sync',
          progressPercent: 0,
          status: 'idle'
        }
      }));

      setEditingItemId(null);
      if (onTriggerNotification) {
        onTriggerNotification(`Record "${editForm.businessName}" self-corrected! Ready for re-sync.`, 'success');
      }
    }
  };

  // Remove single record from queue
  const handleDeleteRecord = (itemId: string) => {
    const currentQueue = offlineFirstEngine.getQueue();
    const updated = currentQueue.filter(q => q.id !== itemId);
    offlineFirstEngine.saveQueue(updated);
    refreshQueue();
    if (onTriggerNotification) {
      onTriggerNotification(`Removed record from local sync queue.`, 'info');
    }
  };

  return (
    <div id="sync-diagnostics-queue-tracker" className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl font-sans">
      {/* Header & Overall Action Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-start gap-3.5">
          <div className="p-3 bg-emerald-950/80 border border-emerald-700/60 rounded-xl text-emerald-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-slate-100">Live Itemized Queue Synchronizer</h3>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Individual Record Telemetry
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Individual per-item progress bars, hoverable API/database error diagnostics, and targeted retry for stuck registrations.
            </p>
          </div>
        </div>

        {/* Action Controls with 'Retry Failed Syncs', 'Export CSV', and 'Bulk Scan QR' Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Bulk QR Scanner Button */}
          <button
            type="button"
            id="bulk-scan-qr-btn"
            onClick={() => setIsBulkScannerOpen(true)}
            className="px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/25 flex items-center gap-2 transition-all cursor-pointer border border-indigo-500/50 hover:scale-[1.02] active:scale-95"
            title="Open continuous bulk QR code scanner for rapid field certificate capture"
          >
            <QrCode className="w-3.5 h-3.5 text-indigo-200" />
            <span>Bulk Scan QR</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            id="export-sync-csv-btn"
            onClick={handleExportCsv}
            disabled={queue.length === 0}
            className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Export detailed registration records report as CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          {/* Seed Sample Test Data Button */}
          <button
            type="button"
            id="seed-sync-queue-btn"
            onClick={handleSeedTestData}
            className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Add sample registration records with simulated CIPC and phone errors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Seed Test Queue</span>
          </button>

          {/* 'Retry Failed Syncs' Button */}
          <button
            type="button"
            id="retry-failed-syncs-btn"
            onClick={handleRetryFailedSyncs}
            disabled={isBatchSyncing || isRetryingFailedOnly || stuckCount === 0}
            className="px-3.5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-800 text-slate-950 disabled:cursor-not-allowed rounded-xl shadow-lg shadow-amber-600/20 flex items-center gap-2 transition-all cursor-pointer border border-amber-500/50"
            title={stuckCount > 0 ? `Trigger re-sync specifically for ${stuckCount} error-flagged records` : 'No failed records currently in queue'}
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRetryingFailedOnly ? 'animate-spin' : ''}`} />
            <span>{isRetryingFailedOnly ? 'Retrying Failed Records...' : `Retry Failed Syncs (${stuckCount})`}</span>
          </button>

          {/* Force Sync All Items Button */}
          <button
            type="button"
            id="force-sync-all-btn"
            onClick={() => handleForceSyncBatch(false)}
            disabled={isBatchSyncing || isRetryingFailedOnly || (pendingCount === 0 && stuckCount === 0)}
            className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white disabled:cursor-not-allowed rounded-xl shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isBatchSyncing ? 'animate-spin' : ''}`} />
            <span>{isBatchSyncing ? 'Syncing Queue Records...' : 'Force Sync All Items'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Total Queue</span>
            <Layers className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-100">{totalCount}</div>
          <span className="text-[10px] text-slate-500">Local registration records</span>
        </div>

        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-rose-900/30">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Failed / Stuck</span>
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl font-bold font-mono text-rose-400">{stuckCount}</div>
          <span className="text-[10px] text-rose-400/80">Hover badges for API errors</span>
        </div>

        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Awaiting Sync</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-400">{pendingCount}</div>
          <span className="text-[10px] text-slate-500">Ready for cloud upload</span>
        </div>

        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>Reconciled ✓</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400">{syncedCount}</div>
          <span className="text-[10px] text-slate-500">Confirmed on ledger</span>
        </div>
      </div>

      {/* Filter, Sorting & Search Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto">
          <button
            type="button"
            id="filter-tab-all"
            onClick={() => setFilterTab('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              filterTab === 'all' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({totalCount})
          </button>
          <button
            type="button"
            id="filter-tab-failed"
            onClick={() => setFilterTab('stuck')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              filterTab === 'stuck' ? 'bg-rose-950/80 text-rose-300 border border-rose-800/60' : 'text-slate-400 hover:text-rose-400'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Failed ({stuckCount})</span>
          </button>
          <button
            type="button"
            id="filter-tab-pending"
            onClick={() => setFilterTab('pending')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              filterTab === 'pending' ? 'bg-amber-950/80 text-amber-300 border border-amber-800/60' : 'text-slate-400 hover:text-amber-400'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            id="filter-tab-synced"
            onClick={() => setFilterTab('synced')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              filterTab === 'synced' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'text-slate-400 hover:text-emerald-400'
            }`}
          >
            Synced ({syncedCount})
          </button>
        </div>

        {/* Right Side: Sorting Selector & Search Input */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="text-[10px] font-mono uppercase text-slate-500 shrink-0">Sort:</span>
            <select
              id="sort-records-select"
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-transparent text-slate-200 font-semibold focus:outline-none cursor-pointer text-xs w-full sm:w-auto"
            >
              <option value="newest" className="bg-slate-900 text-slate-200">Newest First</option>
              <option value="oldest" className="bg-slate-900 text-slate-200">Oldest First</option>
              <option value="failed_first" className="bg-slate-900 text-slate-200">Failed Records First</option>
              <option value="pending_first" className="bg-slate-900 text-slate-200">Pending Records First</option>
              <option value="name_asc" className="bg-slate-900 text-slate-200">Business Name (A → Z)</option>
              <option value="name_desc" className="bg-slate-900 text-slate-200">Business Name (Z → A)</option>
              <option value="retries" className="bg-slate-900 text-slate-200">Most Retries</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              id="search-sync-queue-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search business, owner, ID..."
              className="w-full pl-8.5 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Itemized Records List with Per-Item Progress Bar */}
      {filteredQueue.length === 0 ? (
        <div className="py-12 px-4 text-center bg-slate-950/40 border border-slate-800/60 rounded-xl">
          <Database className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-300">No Queue Records Found</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery ? 'No items match your search query.' : 'Your offline synchronization queue is currently empty. Click "Seed Test Queue" to populate registration records.'}
          </p>
          {!searchQuery && (
            <button
              type="button"
              onClick={handleSeedTestData}
              className="mt-4 px-4 py-2 text-xs font-bold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Seed Test Registration Queue</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredQueue.map((item, index) => {
            const data = item.data || {};
            const progress = itemProgressMap[item.id] || {
              step: item.synced ? 4 : (item.failed ? 2 : 1),
              stepName: item.synced ? 'Reconciled & Ledger Verified' : (item.failed ? (item.errorCode || 'Stuck in Queue') : 'Ready to Sync'),
              progressPercent: item.synced ? 100 : (item.failed ? 50 : 0),
              status: item.synced ? 'synced' : (item.failed ? 'failed' : 'idle'),
              errorCode: item.errorCode,
              errorMessage: item.errorMessage
            };

            const isCurrentlySyncing = activeSyncingId === item.id || progress.status === 'validating' || progress.status === 'verifying_cipc' || progress.status === 'transmitting';
            const isEditing = editingItemId === item.id;
            const rejectionMeta = item.errorCode ? REJECTION_CODES[item.errorCode] : null;

            // Determine bar color and progress styling
            let barColor = 'bg-slate-700';
            let barBorder = 'border-slate-800';

            if (item.synced || progress.status === 'synced') {
              barColor = 'bg-emerald-500';
              barBorder = 'border-emerald-500/20';
            } else if (item.failed || progress.status === 'failed') {
              barColor = 'bg-rose-500';
              barBorder = 'border-rose-500/30';
            } else if (isCurrentlySyncing) {
              barColor = 'bg-blue-500';
              barBorder = 'border-blue-500/30';
            }

            // Failure status with Hoverable Tooltip
            const isHovered = hoveredFailedItemId === item.id;
            const specificErrorMessage = item.errorMessage || rejectionMeta?.description || 'Gateway error: payload rejected during sync verification stage.';

            return (
              <div
                key={item.id}
                id={`sync-queue-item-${item.id}`}
                className={`bg-slate-950 border rounded-xl p-4 transition-all relative ${
                  item.failed ? 'border-rose-900/60 bg-rose-950/10' : (item.synced ? 'border-slate-800/80' : 'border-slate-800')
                }`}
              >
                {/* Record Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                      item.synced ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' : (item.failed ? 'bg-rose-950 text-rose-400 border border-rose-800/60' : 'bg-slate-800 text-slate-300')
                    }`}>
                      {index + 1}
                    </div>

                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <h4 className="text-sm font-bold text-slate-100">
                          {data.businessName || `Registration ${item.id}`}
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                          {item.action === 'score' ? 'REGISTRATION_RECORD' : item.action.toUpperCase()}
                        </span>
                        {item.priority && (
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono uppercase font-bold ${
                            item.priority === 'high' ? 'bg-amber-950/60 text-amber-300 border border-amber-800/50' : 'bg-slate-800/80 text-slate-400'
                          }`}>
                            {item.priority} Priority
                          </span>
                        )}
                        {data.area && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                            📍 {data.area}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Director: <strong className="text-slate-300">{data.ownerName || 'Unknown'}</strong> · Tel: <span className="font-mono text-slate-300">{data.phone || 'N/A'}</span> · ID: <span className="font-mono text-slate-500">{item.id}</span> · Retries: <span className="font-mono text-slate-400">{item.retries || 0}</span>
                      </p>
                    </div>
                  </div>

                  {/* Status Badge with Hoverable Tooltip */}
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    {/* Hoverable Failed Status Tooltip Component */}
                    {item.failed ? (
                      <div 
                        className="relative group"
                        onMouseEnter={() => setHoveredFailedItemId(item.id)}
                        onMouseLeave={() => setHoveredFailedItemId(null)}
                      >
                        <button
                          type="button"
                          className="px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/40 flex items-center gap-1.5 hover:bg-rose-500/25 transition-all cursor-help"
                          title="Hover to view exact API / database error details"
                        >
                          <AlertCircle className="w-3 h-3 text-rose-400 animate-pulse" />
                          <span>FAILED: {item.errorCode || 'SYNC_ERROR'}</span>
                          <HelpCircle className="w-2.5 h-2.5 text-rose-400/70" />
                        </button>

                        {/* Floating Tooltip displaying specific API / Database Error Message */}
                        <div className={`absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-full mt-2 w-80 max-w-[90vw] p-3.5 bg-slate-950 border border-rose-500/60 rounded-xl shadow-2xl z-50 transition-all pointer-events-none text-left ${
                          isHovered ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-1 invisible group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible'
                        }`}>
                          {/* Tooltip Arrow */}
                          <div className="absolute -top-1.5 right-6 sm:left-1/2 sm:-translate-x-1/2 w-3 h-3 bg-slate-950 border-t border-l border-rose-500/60 rotate-45" />

                          <div className="relative z-10 space-y-2">
                            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                              <div className="flex items-center gap-1.5 text-rose-400 font-bold text-xs">
                                <ServerCrash className="w-3.5 h-3.5" />
                                <span>API / Database Error Details</span>
                              </div>
                              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 bg-rose-950 border border-rose-800 rounded text-rose-300">
                                {item.nonRetryable ? 'Non-Retryable' : 'Retryable'}
                              </span>
                            </div>

                            {/* Specific API or Database Error Message */}
                            <div>
                              <span className="text-[10px] uppercase font-mono font-bold text-slate-400 block mb-0.5">
                                Specific Error Message:
                              </span>
                              <div className="p-2 bg-rose-950/50 border border-rose-900/60 rounded-lg text-xs font-mono text-rose-200 leading-relaxed break-words">
                                {specificErrorMessage}
                              </div>
                            </div>

                            {/* Error Code & Timestamp */}
                            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-400 pt-1">
                              <div>
                                <span className="block text-slate-500">Error Code:</span>
                                <span className="text-rose-400 font-bold">{item.errorCode || 'ERR_UNKNOWN'}</span>
                              </div>
                              <div>
                                <span className="block text-slate-500">Attempt Count:</span>
                                <span className="text-slate-300">{item.retries || 1} / 5 attempts</span>
                              </div>
                            </div>

                            {/* Actionable Resolution Hint */}
                            {rejectionMeta?.resolutionHelp && (
                              <div className="pt-1.5 border-t border-slate-800 text-[10px] text-amber-300/90 leading-tight">
                                <strong className="text-amber-400">Resolution:</strong> {rejectionMeta.resolutionHelp}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : item.synced || progress.status === 'synced' ? (
                      <span className="px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Reconciled (100%)
                      </span>
                    ) : isCurrentlySyncing ? (
                      <span className="px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg bg-blue-500/15 text-blue-300 border border-blue-500/30 flex items-center gap-1 animate-pulse">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Syncing ({progress.progressPercent}%)
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 text-[10px] font-mono font-semibold rounded-lg bg-slate-800 text-slate-400">
                        Queued for Sync
                      </span>
                    )}

                    {/* Action Buttons for this item */}
                    {!item.synced && !isEditing && (
                      <div className="flex items-center gap-1.5 ml-1">
                        <button
                          type="button"
                          onClick={() => startInlineEdit(item)}
                          className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                          title="Self-Correct & Edit Record Data"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSyncSingleItem(item)}
                          disabled={isCurrentlySyncing}
                          className="p-1.5 text-slate-400 hover:text-emerald-300 hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
                          title="Retry Sync For This Record"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isCurrentlySyncing ? 'animate-spin text-blue-400' : 'text-emerald-400'}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecord(item.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          title="Remove from Sync Queue"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Granular Individual Progress Bar for Each Record */}
                <div className="space-y-1.5 my-3">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className={`font-semibold flex items-center gap-1.5 ${
                      item.failed ? 'text-rose-400' : (item.synced ? 'text-emerald-400' : 'text-slate-400')
                    }`}>
                      {isCurrentlySyncing && <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />}
                      <span>Step {progress.step}/4: {progress.stepName}</span>
                    </span>
                    <span className="font-bold text-slate-300">
                      {progress.progressPercent}%
                    </span>
                  </div>

                  {/* Visual Multi-Step Progress Track */}
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800 relative">
                    {/* 4 Multi-Stage Grid Markers */}
                    <div className="absolute inset-0 flex justify-between px-1 pointer-events-none z-10 opacity-30">
                      <div className="w-px h-full bg-slate-600" style={{ left: '25%' }} />
                      <div className="w-px h-full bg-slate-600" style={{ left: '50%' }} />
                      <div className="w-px h-full bg-slate-600" style={{ left: '75%' }} />
                    </div>

                    <div
                      className={`h-full transition-all duration-300 ${barColor} ${
                        isCurrentlySyncing ? 'bg-gradient-to-r from-blue-600 via-indigo-400 to-blue-600 animate-pulse' : ''
                      }`}
                      style={{ width: `${progress.progressPercent}%` }}
                    />
                  </div>

                  {/* 4-Step Stepper Labels */}
                  <div className="grid grid-cols-4 gap-1 text-[9px] font-mono text-slate-500 pt-0.5 text-center">
                    <span className={progress.step >= 1 ? 'text-slate-300 font-semibold' : ''}>1. POPIA Hash</span>
                    <span className={progress.step >= 2 ? 'text-slate-300 font-semibold' : ''}>2. CIPC Lookup</span>
                    <span className={progress.step >= 3 ? 'text-slate-300 font-semibold' : ''}>3. DB Ingress</span>
                    <span className={progress.step >= 4 ? 'text-emerald-400 font-bold' : ''}>4. Verified ✓</span>
                  </div>
                </div>

                {/* Specific Stuck Record Diagnosis Box */}
                {item.failed && (
                  <div className="mt-3 p-3.5 bg-rose-950/30 border border-rose-800/60 rounded-xl text-xs text-rose-200">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1.5 flex-1">
                        <div className="font-bold text-rose-300 flex items-center justify-between flex-wrap gap-2">
                          <span className="flex items-center gap-1.5">
                            <span>Failure Cause:</span>
                            <span className="text-white font-mono bg-rose-900/60 px-1.5 py-0.5 rounded text-[10px]">
                              {rejectionMeta?.title || item.errorCode || 'Validation Exception'}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 bg-rose-900/60 border border-rose-700/50 rounded text-rose-300">
                            {item.nonRetryable ? 'Non-Retryable: Requires Edit' : 'Retryable Gateway Error'}
                          </span>
                        </div>

                        {/* Exact API / Database Error Message display */}
                        <div className="p-2 bg-slate-950/80 border border-rose-900/50 rounded-lg text-[11px] font-mono text-rose-200">
                          <span className="text-slate-400 font-sans block text-[10px] font-semibold mb-0.5">API / Database Error Message:</span>
                          {specificErrorMessage}
                        </div>

                        {rejectionMeta?.resolutionHelp && (
                          <div className="text-[11px] text-amber-300/90 flex items-start gap-1 font-medium pt-0.5">
                            <span className="font-bold">Suggested Fix:</span>
                            <span>{rejectionMeta.resolutionHelp}</span>
                          </div>
                        )}

                        <div className="pt-1.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startInlineEdit(item)}
                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Quick Fix Data</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSyncSingleItem(item)}
                            className="px-2.5 py-1 bg-rose-900 hover:bg-rose-800 text-rose-100 rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Force Retry</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Inline Self-Correction Form */}
                {isEditing && (
                  <div className="mt-3 p-4 bg-slate-900 border border-amber-500/40 rounded-xl text-xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <span className="font-bold text-amber-400 flex items-center gap-1.5">
                        <Edit3 className="w-3.5 h-3.5" /> Self-Correct Registration Record
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingItemId(null)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-300 block mb-1">Business Name (CIPC Official)</label>
                        <input
                          type="text"
                          value={editForm.businessName}
                          onChange={(e) => setEditForm(prev => ({ ...prev, businessName: e.target.value }))}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-300 block mb-1">Director / Owner Legal Name</label>
                        <input
                          type="text"
                          value={editForm.ownerName}
                          onChange={(e) => setEditForm(prev => ({ ...prev, ownerName: e.target.value }))}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-300 block mb-1">Mobile Subscriber Number (+27...)</label>
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-300 block mb-1">Township / District Area</label>
                        <input
                          type="text"
                          value={editForm.area}
                          onChange={(e) => setEditForm(prev => ({ ...prev, area: e.target.value }))}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Business Description (POPIA Compliance &gt; 5 chars)</label>
                      <input
                        type="text"
                        value={editForm.businessDescription}
                        onChange={(e) => setEditForm(prev => ({ ...prev, businessDescription: e.target.value }))}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs focus:border-amber-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setEditingItemId(null)}
                        className="px-3 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveInlineCorrection(item.id)}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save & Mark Ready</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {/* Bulk Certificate Sequential QR Scanner Modal */}
      <BulkCertificateScannerModal
        isOpen={isBulkScannerOpen}
        onClose={() => {
          setIsBulkScannerOpen(false);
          refreshQueue();
        }}
        onBatchProcessed={(count) => {
          refreshQueue();
          if (onTriggerNotification) {
            onTriggerNotification(`Bulk scanning batch completed: ${count} certificate record(s) queued for sync.`, 'success');
          }
        }}
        onTriggerNotification={onTriggerNotification}
      />
    </div>
  );
}
export default ItemizedSyncQueueTracker;
