import React from 'react';
import { Zap, Send, FilePlus, RefreshCw, Smartphone, ShieldCheck } from 'lucide-react';

export function QuickActions() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm mb-6">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
        <Zap className="w-4 h-4 text-amber-500" />
        Quick Actions
      </h4>

      <div className="space-y-2">
        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(new CustomEvent('toast_notification', {
              detail: { title: 'Broadcast Sent', desc: 'WhatsApp broadcast queued for 47 clients', type: 'success' }
            }));
          }}
          className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 border border-slate-200/60 dark:border-slate-700/60 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-emerald-500" />
          Send WhatsApp Broadcast
        </button>

        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(new CustomEvent('toast_notification', {
              detail: { title: 'Audit Triggered', desc: 'POPIA & CIPC compliance verification queued', type: 'info' }
            }));
          }}
          className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 border border-slate-200/60 dark:border-slate-700/60 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-blue-500" />
          Run Compliance Audit
        </button>

        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(new CustomEvent('toast_notification', {
              detail: { title: 'Sync Complete', desc: 'Financial ledgers synced with PayFast & Kazang', type: 'success' }
            }));
          }}
          className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-300 border border-slate-200/60 dark:border-slate-700/60 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-amber-500" />
          Sync Payment Gateways
        </button>
      </div>
    </div>
  );
}
