// src/components/agent/hooks/useFieldAgentOfflineSync.ts
//
// Extracted from FieldAgentApp.tsx -- see useFieldAgentGps.ts for
// context. Owns the offline action queue, its real sync lifecycle
// (offlineFirstEngine + the global sync heartbeat), the post-sync
// summary dialog, and the self-correction/re-sync flow for a record
// that failed validation. `onSwitchToSyncTab` is a one-directional
// callback so a failed manual sync can switch the parent's active
// segment to the Sync Diagnostics tab, without this hook needing to
// own tab navigation itself.
import React, { useState } from 'react';
import { offlineFirstEngine } from '../../../lib/offline-first';
import { useEventListener } from '../../../hooks/useEventListener';
import { useGlobalSyncHeartbeat } from '../../../hooks/usePersistentInterval';

export function useFieldAgentOfflineSync({
  onTriggerNotification,
  onSwitchToSyncTab,
}: {
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  onSwitchToSyncTab: () => void;
}) {
  const [syncState, setSyncState] = useState<'synced' | 'pending' | 'error'>('synced');
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncJustCompleted, setIsSyncJustCompleted] = useState(false);
  const prevSyncStateRef = React.useRef<'synced' | 'pending' | 'error'>('synced');

  React.useEffect(() => {
    if ((prevSyncStateRef.current === 'pending' || prevSyncStateRef.current === 'error') && syncState === 'synced') {
      setIsSyncJustCompleted(true);
      const timer = setTimeout(() => setIsSyncJustCompleted(false), 3000);
      return () => clearTimeout(timer);
    }
    prevSyncStateRef.current = syncState;
  }, [syncState]);

  // Successful Force Sync summary dialog state
  const [showSyncSummary, setShowSyncSummary] = useState(false);
  const [syncedRegistrations, setSyncedRegistrations] = useState<any[]>([]);
  const [failedRegistrations, setFailedRegistrations] = useState<any[]>([]);

  const [showSyncFailToast, setShowSyncFailToast] = useState(true);

  // Queue Increase Toast state
  const prevQueueLengthRef = React.useRef<number | null>(null);
  const [showQueueIncreaseToast, setShowQueueIncreaseToast] = useState(false);
  const [addedQueueItemsCount, setAddedQueueItemsCount] = useState(0);

  // Diagnostics and correction states
  const [localQueue, setLocalQueue] = useState<any[]>([]);
  const [selectedFailedRecord, setSelectedFailedRecord] = useState<any | null>(null);
  const [itemToRemove, setItemToRemove] = useState<any | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editBusinessName, setEditBusinessName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBusinessDescription, setEditBusinessDescription] = useState('');
  const [editContactNotes, setEditContactNotes] = useState('');
  const [editArea, setEditArea] = useState('Soweto');
  const [queueFilter, setQueueFilterState] = useState<'all' | 'pending' | 'synced' | 'failed'>(() => {
    try {
      const saved = localStorage.getItem('trader_os_queue_filter');
      if (saved && ['all', 'pending', 'synced', 'failed'].includes(saved)) {
        return saved as 'all' | 'pending' | 'synced' | 'failed';
      }
    } catch (e) {
      // ignore
    }
    return 'all';
  });

  const setQueueFilter = (f: 'all' | 'pending' | 'synced' | 'failed') => {
    setQueueFilterState(f);
    try {
      localStorage.setItem('trader_os_queue_filter', f);
    } catch (e) {
      // ignore
    }
  };
  const [searchQuery, setSearchQuery] = useState('');

  const exportQueueToCSV = () => {
    const filtered = localQueue.filter(qi => {
      if (queueFilter === 'pending') return !qi.synced && !qi.failed;
      if (queueFilter === 'synced') return qi.synced;
      if (queueFilter === 'failed') return qi.failed;
      return true;
    });

    const headers = ['Queue ID', 'Action', 'Timestamp', 'Synced', 'Failed', 'Error Message', 'Business Name', 'Owner Name', 'Phone', 'Area', 'Description'];
    const rows = filtered.map(item => {
      const data = item.data || {};
      return [
        item.id || '',
        item.action || '',
        item.timestamp || '',
        item.synced ? 'TRUE' : 'FALSE',
        item.failed ? 'TRUE' : 'FALSE',
        item.errorMessage || '',
        data.businessName || '',
        data.ownerName || '',
        data.phone || '',
        data.area || '',
        data.businessDescription || '',
      ].map(val => `"${String(val).replace(/"/g, '""')}"`);
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `offline_queue_export_${queueFilter}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const checkSyncState = React.useCallback(() => {
    const queue = offlineFirstEngine.getQueue();
    setLocalQueue(queue);

    if (prevQueueLengthRef.current !== null && queue.length > prevQueueLengthRef.current) {
      const added = queue.length - prevQueueLengthRef.current;
      setAddedQueueItemsCount(added);
      setShowQueueIncreaseToast(true);
      if (onTriggerNotification) {
        onTriggerNotification(
          `Offline queue increased by ${added} item(s)! Please connect to a cellular (4G/5G) or Wi-Fi network to sync queued records with HQ.`,
          'alert'
        );
      }
    }
    prevQueueLengthRef.current = queue.length;

    const hasFailed = queue.some(item => item.failed);
    const hasPending = queue.some(item => !item.synced && !item.failed);

    if (hasFailed) {
      setSyncState('error');
    } else if (hasPending) {
      setSyncState('pending');
    } else {
      setSyncState('synced');
    }
    setPendingCount(queue.filter(item => !item.synced).length);
  }, [onTriggerNotification]);

  React.useEffect(() => {
    checkSyncState();
  }, [checkSyncState]);

  useEventListener('offline_queue_updated' as any, checkSyncState);
  useEventListener('db_updated' as any, checkSyncState);
  useEventListener('online', checkSyncState);
  useEventListener('offline', checkSyncState);

  const runSync = async (opts?: { force?: boolean; isBackground?: boolean; criticalOnly?: boolean } | React.SyntheticEvent) => {
    const isEvent = opts && ('nativeEvent' in opts || 'preventDefault' in opts);
    const options = isEvent || !opts ? {} : (opts as { force?: boolean; isBackground?: boolean; criticalOnly?: boolean });

    const isBackground = options.isBackground ?? false;
    const criticalOnly = options.criticalOnly ?? false;

    if (!isBackground && onTriggerNotification) {
      onTriggerNotification('Manually triggering high-priority offline sync...', 'info');
    }

    const res = await offlineFirstEngine.syncNow({
      force: options.force ?? true,
      criticalOnly,
    });
    checkSyncState();

    const allRegs = offlineFirstEngine.getQueue().filter((item: any) => item.action === 'score');
    setSyncedRegistrations(allRegs.filter((i: any) => i.synced));
    setFailedRegistrations(allRegs.filter((i: any) => !i.synced));

    if (!isBackground && allRegs.length > 0) {
      setShowSyncSummary(true);
    }

    if (res.failedCount && res.failedCount > 0) {
      if (!isBackground && onTriggerNotification) {
        onTriggerNotification(`Batch Sync Complete with ${res.failedCount} failures! Redirecting to Sync Diagnostics for audit.`, 'alert');
      }
      if (!isBackground) onSwitchToSyncTab();
    } else {
      if (!isBackground && onTriggerNotification) {
        if (res.syncedCount > 0) {
          onTriggerNotification(`Sync complete! Successfully synchronized ${res.syncedCount} records with the ledger.`, 'success');
        } else {
          onTriggerNotification('Offline queue remains unchanged or already synced.', 'info');
        }
      } else if (isBackground && res.syncedCount > 0) {
        if (onTriggerNotification) {
          onTriggerNotification(`[Auto 5-Min Sync] Successfully synchronized ${res.syncedCount} critical registration records.`, 'success');
        }
      }
    }
  };

  // Global Singleton Sync Heartbeat subscription
  const { heartbeatState, triggerSync } = useGlobalSyncHeartbeat();

  React.useEffect(() => {
    setSyncState(heartbeatState.status);
    setPendingCount(heartbeatState.pendingCount);
  }, [heartbeatState]);

  const handleSelfCorrectionSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFailedRecord) return;

    // Update local queue with corrected values
    offlineFirstEngine.updateQueueItem(selectedFailedRecord.id, {
      ownerName: editOwnerName,
      businessName: editBusinessName,
      phone: editPhone,
      businessDescription: editBusinessDescription,
      contactNotes: editContactNotes,
      area: editArea,
    });

    if (onTriggerNotification) {
      onTriggerNotification('Record updated in local queue. Attempting re-synchronization...', 'info');
    }

    // Immediately trigger sync
    const res = await offlineFirstEngine.syncNow({ force: true });
    checkSyncState();

    // Check if it succeeded now
    const updatedQueue = offlineFirstEngine.getQueue();
    const updatedRecord = updatedQueue.find(qi => qi.id === selectedFailedRecord.id);

    if (updatedRecord && updatedRecord.synced) {
      setShowAuditModal(false);
      setSelectedFailedRecord(null);
      if (onTriggerNotification) {
        onTriggerNotification('Success! Re-queued record synchronized with ledger.', 'success');
      }
    } else {
      // It failed again! Update the selected failed record with the new errors
      setSelectedFailedRecord(updatedRecord || null);
      if (onTriggerNotification) {
        onTriggerNotification(`Sync rejected: ${updatedRecord?.errorMessage || 'Validation check failed.'}`, 'alert');
      }
    }
  };

  return {
    syncState,
    pendingCount,
    isSyncJustCompleted,
    showSyncSummary, setShowSyncSummary,
    syncedRegistrations,
    failedRegistrations,
    showSyncFailToast, setShowSyncFailToast,
    showQueueIncreaseToast, setShowQueueIncreaseToast,
    addedQueueItemsCount,
    localQueue,
    selectedFailedRecord, setSelectedFailedRecord,
    itemToRemove, setItemToRemove,
    showAuditModal, setShowAuditModal,
    editOwnerName, setEditOwnerName,
    editBusinessName, setEditBusinessName,
    editPhone, setEditPhone,
    editBusinessDescription, setEditBusinessDescription,
    editContactNotes, setEditContactNotes,
    editArea, setEditArea,
    queueFilter, setQueueFilter,
    searchQuery, setSearchQuery,
    exportQueueToCSV,
    checkSyncState,
    runSync,
    handleSelfCorrectionSave,
    heartbeatState,
    triggerSync,
  };
}
