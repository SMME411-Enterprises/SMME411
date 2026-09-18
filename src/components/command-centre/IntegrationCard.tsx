import React, { useState } from 'react';
import { Check, ExternalLink, RefreshCw, Power } from 'lucide-react';

export interface IntegrationItem {
  id: string;
  name: string;
  status: 'connected' | 'available' | 'syncing' | string;
  icon: string;
  description: string;
}

export interface IntegrationCardProps {
  integration: IntegrationItem;
  onToggle?: (id: string) => void;
}

export function IntegrationCard({ integration, onToggle }: IntegrationCardProps) {
  const [status, setStatus] = useState(integration.status);
  const [loading, setLoading] = useState(false);

  const isConnected = status === 'connected';

  const handleAction = () => {
    setLoading(true);
    setTimeout(() => {
      setStatus(isConnected ? 'available' : 'connected');
      setLoading(false);
      window.dispatchEvent(new CustomEvent('toast_notification', {
        detail: {
          title: isConnected ? 'Integration Paused' : 'Integration Connected',
          desc: `${integration.name} state updated.`,
          type: isConnected ? 'info' : 'success'
        }
      }));
    }, 600);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-3">
            <span className="text-2xl p-2 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              {integration.icon}
            </span>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">{integration.name}</h4>
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded capitalize ${
                  isConnected
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {status}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAction}
            disabled={loading}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
              isConnected
                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
            }`}
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : isConnected ? (
              <>
                <Power className="w-3.5 h-3.5" />
                Disconnect
              </>
            ) : (
              'Connect'
            )}
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{integration.description}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span>Webhook Health: 99.98%</span>
        <span className="text-blue-500 hover:underline flex items-center gap-0.5 cursor-pointer">
          Docs & API Keys <ExternalLink className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
}
