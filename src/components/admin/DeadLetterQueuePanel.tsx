// src/components/admin/DeadLetterQueuePanel.tsx
import React, { useState } from 'react';
import { 
  Activity, 
  RotateCcw, 
  CheckCircle, 
  AlertOctagon, 
  Server, 
  Zap, 
  ShieldAlert, 
  Cpu, 
  ArrowRight,
  Database
} from 'lucide-react';
import { 
  circuitBreakerManager, 
  CircuitBreakerStatus, 
  DeadLetterQueueItem 
} from '../../lib/services/CircuitBreakerManager';

interface DeadLetterQueuePanelProps {
  triggerNotification?: (title: string, message: string, type?: 'success' | 'info' | 'alert') => void;
}

export const DeadLetterQueuePanel: React.FC<DeadLetterQueuePanelProps> = ({ triggerNotification }) => {
  const [breakers, setBreakers] = useState<CircuitBreakerStatus[]>(circuitBreakerManager.getAllBreakers());
  const [dlq, setDlq] = useState<DeadLetterQueueItem[]>(circuitBreakerManager.getDLQ());
  const [isReplayingAll, setIsReplayingAll] = useState(false);

  const handleReplaySingle = (id: string) => {
    const res = circuitBreakerManager.replayDLQItem(id);
    if (res.success) {
      setDlq(circuitBreakerManager.getDLQ());
      if (triggerNotification) {
        triggerNotification("DLQ Replay Simulated", res.message, "info");
      }
    }
  };

  const handleReplayAll = () => {
    setIsReplayingAll(true);
    setTimeout(() => {
      const res = circuitBreakerManager.replayAllPendingDLQ();
      setDlq(circuitBreakerManager.getDLQ());
      setIsReplayingAll(false);
      if (triggerNotification) {
        triggerNotification("DLQ Replay Simulated", res.message, "info");
      }
    }, 800);
  };

  const handleToggleBreaker = (serviceKey: string, currentState: string) => {
    if (currentState === 'OPEN') {
      circuitBreakerManager.resetCircuitBreaker(serviceKey);
      if (triggerNotification) {
        triggerNotification("Circuit Breaker Reset (Simulated)", `Demo state for ${serviceKey} set to CLOSED -- no real traffic is affected.`, "info");
      }
    } else {
      circuitBreakerManager.tripCircuitBreaker(serviceKey);
      if (triggerNotification) {
        triggerNotification("Circuit Breaker Tripped (Simulated)", `Demo state for ${serviceKey} set to OPEN -- no real traffic is affected.`, "alert");
      }
    }
    setBreakers(circuitBreakerManager.getAllBreakers());
  };

  const pendingDlqCount = dlq.filter(i => i.status === 'pending_replay').length;

  return (
    <div className="space-y-6" id="dead-letter-queue-panel">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-md shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-100 tracking-tight">Statutory Circuit Breakers & Dead-Letter Queue (DLQ)</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Demo / Simulated
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Sample data only -- this panel is not wired to the real CIPC, SARS eFiling, DHA Biometrics, Kazang, PayFast, or WhatsApp Cloud API integrations. No real webhook is ever called from here.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleReplayAll}
            disabled={pendingDlqCount === 0 || isReplayingAll}
            className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-purple-900/30 disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isReplayingAll ? 'animate-spin' : ''}`} />
            Replay All Pending DLQ ({pendingDlqCount})
          </button>
        </div>
      </div>

      {/* Circuit Breakers Health Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {breakers.map((breaker) => (
          <div key={breaker.serviceKey} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold truncate">
                  {breaker.serviceKey}
                </span>
                <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                  breaker.state === 'CLOSED'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse'
                }`}>
                  {breaker.state}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-100 mb-2">{breaker.serviceName}</h4>

              <div className="space-y-1 text-[11px] font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>Latency:</span>
                  <span className="text-slate-100 font-bold">{breaker.latencyMs} ms</span>
                </div>
                <div className="flex justify-between">
                  <span>24h Uptime:</span>
                  <span className="text-emerald-400 font-bold">{breaker.uptime24h}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Cached Oracles:</span>
                  <span className="text-indigo-400 font-bold">{breaker.cachedOracleRecordsCount.toLocaleString()} records</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 mt-3 flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-500">
                {breaker.fallbackActive ? '⚡ Oracle Fallback Active' : '🟢 Direct Gateway'}
              </span>
              <button
                onClick={() => handleToggleBreaker(breaker.serviceKey, breaker.state)}
                className="text-[10px] font-mono px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all"
              >
                {breaker.state === 'CLOSED' ? 'Simulate Trip' : 'Reset Breaker'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Dead-Letter Queue Table */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-rose-400" />
            Dead-Letter Event Queue ({dlq.length} Records)
          </h3>
          <span className="text-[10px] font-mono text-slate-400">
            Auto-retries with exponential jitter
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300 font-mono">
            <thead className="bg-slate-950/60 text-[10px] text-slate-400 uppercase border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Event Ref</th>
                <th className="py-3 px-4">Target Service</th>
                <th className="py-3 px-4">Event Type</th>
                <th className="py-3 px-4">Failure Reason</th>
                <th className="py-3 px-4">Retries</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {dlq.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-100">{item.id}</td>
                  <td className="py-3 px-4 text-indigo-400">{item.serviceKey}</td>
                  <td className="py-3 px-4 text-slate-200">{item.eventType}</td>
                  <td className="py-3 px-4 text-rose-400 text-[11px] max-w-xs truncate">{item.errorMessage}</td>
                  <td className="py-3 px-4 text-slate-400">{item.retryAttempts}</td>
                  <td className="py-3 px-4">
                    {item.status === 'replayed_success' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle className="w-2.5 h-2.5" /> Replayed OK
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        <RotateCcw className="w-2.5 h-2.5" /> Pending
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {item.status === 'pending_replay' && (
                      <button
                        onClick={() => handleReplaySingle(item.id)}
                        className="flex items-center gap-1 px-2 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded text-[10px] font-bold transition-all"
                      >
                        Replay
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
