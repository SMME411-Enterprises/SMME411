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
  const errorCount = queue.filter(item => item.failed).length;

  const handleSync = async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    await offlineFirstEngine.syncNow({ force: true });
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
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-[0_0_12px_rgba(16,185,129,0.5)] animate-pulse transition-all">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />
                <span className="font-extrabold tracking-wide uppercase text-[9px]">Fully Synced</span>
              </span>
            )}

            {/* Micro Hover Explanation */}
            <span className="relative group cursor-help inline-flex items-center text-xs text-slate-400 hover:text-white transition-colors">
              ℹ️
              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-900 border border-slate-800 text-white text-xxs font-normal rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 text-left normal-case leading-relaxed font-sans">
                <span className="space-y-1.5 block">
                  <span className="font-bold text-slate-200 flex items-center gap-1 text-[11px] border-b border-slate-800 pb-0.5">
                    Sync Mechanism Info
                  </span>
                  <span className="block">
                    <strong className="text-amber-400 font-extrabold uppercase text-[8px] block">● Pending:</strong>
                    <span className="text-slate-300 block">Actions are kept in safe-backed localStorage offline, auto-synchronizing as soon as network is restored.</span>
                  </span>
                  <span className="block">
                    <strong className="text-rose-400 font-extrabold uppercase text-[8px] block">● Sync Error:</strong>
                    <span className="text-slate-300 block">Actions failed after five retry attempts. Operations remain preserved locally for retry later.</span>
                  </span>
                </span>
              </span>
            </span>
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
