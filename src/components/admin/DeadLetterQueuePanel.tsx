// src/components/admin/DeadLetterQueuePanel.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  RotateCcw,
  CheckCircle,
  AlertOctagon,
  RefreshCcw
} from 'lucide-react';
import {
  fetchIntegrationHealth,
  fetchDeadLetterQueue,
  replayDeadLetterItem,
  IntegrationHealthStatus,
  DeadLetterQueueItem
} from '../../lib/services/CircuitBreakerManager';
import { Card } from '../ui/Card';

interface DeadLetterQueuePanelProps {
  triggerNotification?: (title: string, message: string, type?: 'success' | 'info' | 'alert') => void;
}

const STATE_STYLES: Record<string, string> = {
  healthy: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  degraded: 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse',
  down: 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse',
  not_configured: 'bg-slate-700/40 text-slate-400 border border-slate-600/50',
  unknown: 'bg-slate-700/40 text-slate-400 border border-slate-600/50'
};

export const DeadLetterQueuePanel: React.FC<DeadLetterQueuePanelProps> = ({ triggerNotification }) => {
  const [integrations, setIntegrations] = useState<IntegrationHealthStatus[]>([]);
  const [scope, setScope] = useState<string>('');
  const [dlq, setDlq] = useState<DeadLetterQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replayingId, setReplayingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, dlqItems] = await Promise.all([fetchIntegrationHealth(), fetchDeadLetterQueue()]);
      setIntegrations(healthRes.integrations);
      setScope(healthRes.scope);
      setDlq(dlqItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load integration health.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReplay = async (id: string) => {
    setReplayingId(id);
    try {
      const res = await replayDeadLetterItem(id);
      if (res.success) {
        const outcome = res.result;
        if (triggerNotification) {
          triggerNotification(
            outcome?.status === 'completed' ? 'Replay Succeeded' : 'Replay Did Not Deliver',
            outcome?.status === 'completed'
              ? 'The message was resent successfully.'
              : `Still failing (attempt ${outcome?.attempts}): ${outcome?.error || 'unknown error'}`,
            outcome?.status === 'completed' ? 'success' : 'alert'
          );
        }
        await loadAll();
      } else if (triggerNotification) {
        triggerNotification('Replay Failed', res.error || 'Unknown error', 'alert');
      }
    } finally {
      setReplayingId(null);
    }
  };

  const pendingCount = dlq.filter((i) => i.status === 'pending').length;

  return (
    <div className="space-y-6" id="dead-letter-queue-panel">
      {/* Header Banner */}
      <Card radius="2xl" padding="md" className="bg-slate-900/90 backdrop-blur-md shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-100 tracking-tight">Integration Health &amp; Dead-Letter Queue (DLQ)</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Live
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real per-call outcomes for every external integration this app actually makes, plus the real queue of WhatsApp replies that failed to send.
            {scope ? ` ${scope}.` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadAll}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </Card>

      {error && (
        <div className="bg-rose-950/40 border border-rose-800/50 rounded-xl p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Integration Health Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((integ) => (
          <Card key={integ.key} radius="2xl" padding="md" className="bg-slate-900/70 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold truncate">
                  {integ.key}
                </span>
                <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${STATE_STYLES[integ.state] || STATE_STYLES.unknown}`}>
                  {integ.state.replace('_', ' ')}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-100 mb-2">{integ.label}</h4>

              <div className="space-y-1 text-[11px] font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>Avg Latency:</span>
                  <span className="text-slate-100 font-bold">{integ.avgLatencyMs != null ? `${integ.avgLatencyMs} ms` : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Successes:</span>
                  <span className="text-emerald-400 font-bold">{integ.successCount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Failures:</span>
                  <span className="text-rose-400 font-bold">{integ.failureCount.toLocaleString()}</span>
                </div>
                {integ.lastErrorMessage && (
                  <div className="truncate text-rose-400/80" title={integ.lastErrorMessage}>
                    Last error: {integ.lastErrorMessage}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 mt-3 text-[10px] font-mono text-slate-500">
              {integ.lastSuccessAt ? `Last success: ${new Date(integ.lastSuccessAt).toLocaleString()}` : 'No successful call recorded yet'}
            </div>
          </Card>
        ))}
      </div>

      {/* Dead-Letter Queue Table */}
      <Card radius="2xl" padding="none" className="bg-slate-900/70 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-rose-400" />
            WhatsApp Delivery Dead-Letter Queue ({dlq.length} Records, {pendingCount} Pending)
          </h3>
          <span className="text-[10px] font-mono text-slate-400">
            Auto-drained every 5 minutes with exponential backoff
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300 font-mono">
            <thead className="bg-slate-950/60 text-[10px] text-slate-400 uppercase border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Last Error</th>
                <th className="py-3 px-4">Attempts</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {dlq.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="py-6 px-4 text-center text-slate-500">No queued deliveries.</td>
                </tr>
              )}
              {dlq.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-100">{item.phone}</td>
                  <td className="py-3 px-4 text-indigo-400">{item.provider}</td>
                  <td className="py-3 px-4 text-slate-200 max-w-xs truncate" title={item.message_text}>{item.message_text}</td>
                  <td className="py-3 px-4 text-rose-400 text-[11px] max-w-xs truncate" title={item.last_error || ''}>{item.last_error || '—'}</td>
                  <td className="py-3 px-4 text-slate-400">{item.attempts} / {item.max_attempts}</td>
                  <td className="py-3 px-4">
                    {item.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle className="w-2.5 h-2.5" /> Delivered
                      </span>
                    ) : item.status === 'failed' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        <AlertOctagon className="w-2.5 h-2.5" /> Abandoned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        <RotateCcw className="w-2.5 h-2.5" /> Pending
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {item.status === 'pending' && (
                      <button
                        onClick={() => handleReplay(item.id)}
                        disabled={replayingId === item.id}
                        className="flex items-center gap-1 px-2 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded text-[10px] font-bold transition-all disabled:opacity-50"
                      >
                        <RotateCcw className={`w-2.5 h-2.5 ${replayingId === item.id ? 'animate-spin' : ''}`} />
                        Replay Now
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
