// src/components/offline/OfflineIndicator.tsx
import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle } from 'lucide-react';
import { offlineFirstEngine, OfflineQueueItem } from '../../lib/offline-first';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queue, setQueue] = useState<OfflineQueueItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncedRecently, setSyncedRecently] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-trigger sync on reconnecting
      handleSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const refreshQueue = () => {
      setQueue(offlineFirstEngine.getQueue());
    };

    refreshQueue();
    window.addEventListener('offline_queue_updated', refreshQueue);
    window.addEventListener('db_updated', refreshQueue);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('offline_queue_updated', refreshQueue);
      window.removeEventListener('db_updated', refreshQueue);
    };
  }, []);

  const pendingCount = queue.filter(item => !item.synced && !item.failed).length;

  const handleSync = async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    await offlineFirstEngine.syncNow();
    setSyncing(false);
    setSyncedRecently(true);
    setTimeout(() => setSyncedRecently(false), 3000);
  };

  const handleClearSynced = () => {
    offlineFirstEngine.clearSynced();
  };

  if (isOnline && pendingCount === 0 && !syncedRecently) return null;

  return (
    <div className={`p-4 mb-4 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4 transition-all duration-300 ${
      !isOnline 
        ? 'bg-amber-950/25 border-amber-800/50 text-amber-300' 
        : 'bg-emerald-950/25 border-emerald-800/50 text-emerald-300'
    }`}>
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${!isOnline ? 'bg-amber-900/30' : 'bg-emerald-900/30'}`}>
          {!isOnline ? (
            <WifiOff className="w-5 h-5 animate-pulse text-amber-400" />
          ) : (
            <Wifi className="w-5 h-5 text-emerald-400" />
          )}
        </div>
        <div>
          <h4 className="font-semibold text-sm flex items-center gap-2">
            {!isOnline ? '📡 Running in Offline Mode' : '📶 Connection Restored'}
            {isOnline && syncedRecently && (
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> Fully Synced
              </span>
            )}
          </h4>
          <p className="text-xs opacity-80 mt-0.5">
            {!isOnline 
              ? `Your actions are safely queued locally. ${pendingCount} trade records stored.`
              : `Successfully updated global ledger across ${queue.filter(i => i.synced).length} operations.`
            }
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {pendingCount > 0 && isOnline && (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : `Sync ${pendingCount} Actions`}
          </button>
        )}
        
        {queue.some(i => i.synced) && (
          <button
            onClick={handleClearSynced}
            className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-300 font-medium"
          >
            Clear Synced Log ({queue.filter(i => i.synced).length})
          </button>
        )}
      </div>
    </div>
  );
}
