// src/components/common/OfflineStatusBanner.tsx
import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle, Database } from 'lucide-react';
import { offlineSyncEngine, OfflineEngineStats } from '../../lib/offline/OfflineSyncEngine';

export const OfflineStatusBanner: React.FC = () => {
  const [stats, setStats] = useState<OfflineEngineStats>({
    queuedCount: 0,
    syncedToday: 0,
    failedCount: 0,
    lastSyncTimestamp: null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    storageType: 'indexedDB'
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const unsubscribe = offlineSyncEngine.subscribe((newStats) => {
      setStats(newStats);
    });
    return () => unsubscribe();
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await offlineSyncEngine.processQueue();
    } catch (e) {
      console.warn('[OfflineStatusBanner] Manual sync trigger completed with warnings:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  // Only render if offline OR if there are queued items waiting to be synced
  if (stats.isOnline && stats.queuedCount === 0 && !expanded) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-fade-in font-sans" id="offline-edge-banner">
      <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-3 shadow-2xl backdrop-blur-md text-white flex items-center gap-3">
        <div className={`p-2 rounded-xl flex items-center justify-center ${
          stats.isOnline ? 'bg-indigo-500/20 text-indigo-400' : 'bg-amber-500/20 text-amber-400 animate-pulse'
        }`}>
          {stats.isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
        </div>

        <div className="flex flex-col text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-white">
              {stats.isOnline ? 'Edge Storage Active' : 'Offline Mode (Load-Shedding Safe)'}
            </span>
            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[9px] text-slate-400">
              {stats.storageType}
            </span>
          </div>

          <span className="text-[10px] text-slate-400">
            {stats.queuedCount > 0
              ? `${stats.queuedCount} actions queued for auto-sync`
              : 'Local encrypted database ready'}
          </span>
        </div>

        {stats.queuedCount > 0 && stats.isOnline && (
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className="flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold font-mono transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            Sync Now
          </button>
        )}
      </div>
    </div>
  );
};
