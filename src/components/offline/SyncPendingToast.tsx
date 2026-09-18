import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, CloudOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { offlineFirstEngine, OfflineQueueItem } from '../../lib/offline-first';
import { superAppOffline } from '../../lib/offline/super-app-offline';
import { triggerGlobalToast } from '../notifications/GlobalToast';

export function SyncPendingToast() {
  const [queue, setQueue] = useState<OfflineQueueItem[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const handleNetworkChange = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);

    const refreshQueue = () => {
      setQueue(offlineFirstEngine.getQueue());
    };

    refreshQueue();
    window.addEventListener('offline_queue_updated', refreshQueue);
    window.addEventListener('db_updated', refreshQueue);

    return () => {
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
      window.removeEventListener('offline_queue_updated', refreshQueue);
      window.removeEventListener('db_updated', refreshQueue);
    };
  }, []);

  const pendingItems = queue.filter(item => !item.synced);
  const pendingCount = pendingItems.length;

  if (pendingCount === 0) {
    return null;
  }

  const handleManualSync = async () => {
    if (!isOnline) {
      triggerGlobalToast(
        'Offline Mode Active',
        'Cannot sync pending records while network connection is offline.',
        'alert'
      );
      return;
    }

    setIsSyncing(true);
    try {
      await superAppOffline.syncNow();
      const result = await offlineFirstEngine.syncNow({ force: true });
      triggerGlobalToast(
        'Sync Completed',
        `Successfully synchronized ${result.syncedCount || pendingCount} offline record(s) to live database.`,
        'success'
      );
    } catch (err) {
      triggerGlobalToast(
        'Sync Error',
        'Some offline records could not be synchronized. Retrying queued actions...',
        'error'
      );
    } finally {
      setIsSyncing(false);
      setQueue(offlineFirstEngine.getQueue());
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        id="toast-sync-pending-persistent"
        className="fixed bottom-6 right-6 z-[9999] max-w-sm w-full bg-slate-950/95 backdrop-blur-md border border-amber-500/40 rounded-2xl p-4 shadow-[0_10px_35px_rgba(245,158,11,0.2)] flex flex-col gap-3 pointer-events-auto text-white"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <CloudOff className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs uppercase tracking-wider text-amber-400">
                  Sync Pending
                </span>
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {pendingCount} {pendingCount === 1 ? 'Record' : 'Records'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-snug">
                {pendingCount} offline action{pendingCount > 1 ? 's' : ''} queued locally awaiting synchronization to the live ledger.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 gap-2">
          <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            {isOnline ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Network Online</span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                <span>Offline Mode</span>
              </>
            )}
          </span>

          <button
            type="button"
            id="btn-trigger-manual-sync"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="flex items-center gap-2 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
