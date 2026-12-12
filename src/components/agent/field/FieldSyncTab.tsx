// src/components/agent/field/FieldSyncTab.tsx
import React from 'react';
import { Database, RefreshCw, CheckCircle2, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { NfcComplianceAuditTrail } from '../NfcComplianceAuditTrail';
import { RecentScanAuditTable } from '../RecentScanAuditTable';
import { SyncFailureBreakdownChart } from '../SyncFailureBreakdownChart';
import { SyncConflictResolver } from '../SyncConflictResolver';
import { ItemizedSyncQueueTracker } from './ItemizedSyncQueueTracker';

export interface FieldSyncTabProps {
  syncState: 'synced' | 'pending' | 'error';
  pendingCount: number;
  handleForceSync: () => void;
  isSyncing: boolean;
  nfcAuditLogs?: any[];
  scanAuditLogs?: any[];
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  failedRecords?: Array<{ id: string; errorMessage?: string; reason?: string }>;
}

export function FieldSyncTab({
  syncState,
  pendingCount,
  handleForceSync,
  isSyncing,
  nfcAuditLogs = [],
  scanAuditLogs = [],
  onTriggerNotification,
  failedRecords = []
}: FieldSyncTabProps) {
  return (
    <div className="space-y-6 font-mono text-xs">
      {/* ITEMIZED PROGRESS & GRANULAR RECORD STUCK DIAGNOSTICS */}
      <ItemizedSyncQueueTracker
        onTriggerNotification={onTriggerNotification}
        syncState={syncState}
      />

      {/* SYNC CONFLICT & DUPLICATE RESOLVER COMPONENT */}
      <SyncConflictResolver 
        onTriggerNotification={onTriggerNotification}
        onForceSync={handleForceSync}
        onConflictsResolved={() => {
          if (onTriggerNotification) {
            onTriggerNotification('Sync conflicts successfully resolved! You may now perform a clean force re-sync.', 'success');
          }
        }}
      />

      {/* VISUAL FAILURE BREAKDOWN BY CATEGORY PIE CHART COMPONENT */}
      <SyncFailureBreakdownChart 
        onTriggerNotification={onTriggerNotification}
        failedRecords={failedRecords}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NfcComplianceAuditTrail auditTrail={nfcAuditLogs} onTriggerNotification={onTriggerNotification} />
        <RecentScanAuditTable auditTrail={scanAuditLogs} />
      </div>
    </div>
  );
}



