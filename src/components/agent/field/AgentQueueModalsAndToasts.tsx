import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, AlertCircle, ArrowRight, Wifi, RefreshCw, X } from 'lucide-react';
import { offlineFirstEngine } from '../../../lib/offline-first';

interface AgentQueueModalsAndToastsProps {
  itemToRemove: any;
  setItemToRemove: (item: any) => void;
  checkSyncState: () => void;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  syncState: 'synced' | 'pending' | 'error';
  localQueue: any[];
  showSyncFailToast: boolean;
  setShowSyncFailToast: (val: boolean) => void;
  setActiveSegment: (seg: 'visits' | 'onboard' | 'performance' | 'training' | 'sync') => void;
  showQueueIncreaseToast: boolean;
  setShowQueueIncreaseToast: (val: boolean) => void;
  addedQueueItemsCount: number;
  runSync: (opts?: { force?: boolean }) => void;
}

export function AgentQueueModalsAndToasts({
  itemToRemove,
  setItemToRemove,
  checkSyncState,
  onTriggerNotification,
  syncState,
  localQueue,
  showSyncFailToast,
  setShowSyncFailToast,
  setActiveSegment,
  showQueueIncreaseToast,
  setShowQueueIncreaseToast,
  addedQueueItemsCount,
  runSync
}: AgentQueueModalsAndToastsProps) {
  return (
    <>
      {/* Queue Record Removal Confirmation Dialog */}
      {itemToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 font-mono">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 bg-rose-950 border border-rose-800 rounded-xl text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wide">
                  Confirm Record Removal
                </h3>
                <p className="text-[11px] text-slate-400 font-sans">
                  Offline Database Maintenance
                </p>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Record ID:</span>
                <strong className="text-indigo-400">{itemToRemove.id}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Action Type:</span>
                <strong className="text-slate-200 uppercase">{itemToRemove.action}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Business / Record:</span>
                <strong className="text-white truncate max-w-[200px]">
                  {itemToRemove.data?.businessName || itemToRemove.data?.product || itemToRemove.id}
                </strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Status:</span>
                <strong className={itemToRemove.synced ? 'text-emerald-400' : itemToRemove.failed ? 'text-rose-400' : 'text-amber-400'}>
                  {itemToRemove.synced ? 'Synced' : itemToRemove.failed ? 'Failed' : 'Pending'}
                </strong>
              </div>
            </div>

            <div className="bg-rose-950/20 border border-rose-900/40 p-3 rounded-xl text-xs text-rose-300 font-sans leading-relaxed">
              ⚠️ <strong>Confirmation Required:</strong> Are you sure you want to remove this record from the offline sync database? This action cannot be undone.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setItemToRemove(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  offlineFirstEngine.removeQueueItem(itemToRemove.id);
                  checkSyncState();
                  if (onTriggerNotification) {
                    onTriggerNotification(`Record ${itemToRemove.id} removed from offline queue database.`, 'info');
                  }
                  setItemToRemove(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-rose-600/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Confirm Removal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Visual Toast Notifications */}
      <AnimatePresence>
        {(syncState === 'error' || localQueue.some(item => item.failed)) && showSyncFailToast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 max-w-md w-full bg-slate-950 border-2 border-rose-500/80 rounded-2xl p-4 shadow-2xl text-slate-100 font-mono space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-rose-950 border border-rose-800 text-rose-400 rounded-xl shrink-0">
                  <AlertCircle className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    Background Sync Failed
                    <span className="text-[9px] px-1.5 py-0.2 bg-rose-900/60 rounded text-rose-200">ALERT</span>
                  </h4>
                  <p className="text-[11px] text-slate-300 font-sans mt-0.5">
                    {localQueue.filter(i => i.failed).length || 1} queued record(s) failed background synchronization due to network timeout or validation flags.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSyncFailToast(false)}
                className="text-slate-500 hover:text-slate-300 p-1 rounded-lg cursor-pointer"
                title="Dismiss Toast"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
              <span className="text-[10px] text-slate-400">
                Ledger diagnostics ready
              </span>
              <button
                onClick={() => {
                  setActiveSegment('sync');
                  setShowSyncFailToast(false);
                }}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-rose-950"
              >
                <span>View Sync Diagnostics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}

        {showQueueIncreaseToast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-50 max-w-md w-full bg-slate-950 border-2 border-amber-500/80 rounded-2xl p-4 shadow-2xl text-slate-100 font-mono space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-950 border border-amber-800 text-amber-400 rounded-xl shrink-0">
                  <Wifi className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    Offline Queue Increased (+{addedQueueItemsCount})
                    <span className="text-[9px] px-1.5 py-0.2 bg-amber-900/60 rounded text-amber-200">NETWORK REMINDER</span>
                  </h4>
                  <p className="text-[11px] text-slate-300 font-sans mt-0.5">
                    New transaction records stored in offline cache. Please locate cellular (4G/5G) or Wi-Fi network coverage to sync queued records with HQ.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowQueueIncreaseToast(false)}
                className="text-slate-500 hover:text-slate-300 p-1 rounded-lg cursor-pointer"
                title="Dismiss Toast"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
              <span className="text-[10px] text-slate-400">
                Queue Total: {localQueue.length} records
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowQueueIncreaseToast(false);
                    runSync({ force: true });
                  }}
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-950"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Force Sync Now</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
