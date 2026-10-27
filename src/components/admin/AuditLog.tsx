import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Search, 
  RefreshCw, 
  Info, 
  Server,
  FileText
} from 'lucide-react';

export interface VerificationLog {
  id: string;
  request_id: string;
  action: string;
  status_before: string | null;
  status_after: string | null;
  message: string;
  metadata?: Record<string, any>;
  created_at: string;
}

interface AuditLogProps {
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

export function AuditLog({ triggerNotification }: AuditLogProps) {
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'success' | 'failed' | 'timeout' | 'invalid'>('all');
  const [search, setSearch] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchLogs = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch('/api/verification/logs');
      const data = await response.json();
      if (data && data.success) {
        setLogs(data.logs || []);
        setError(null);
      } else {
        setError('Failed to fetch verification logs');
      }
    } catch (err: any) {
      console.error('Error fetching verification logs:', err);
      setError('Connection error fetching logs');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Real-time polling loop
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchLogs(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const handleRefresh = async () => {
    await fetchLogs();
    if (triggerNotification) {
      triggerNotification("Audit Logs Synced", "Real-time verification logs have been re-tabulated from the ledger database.", "success");
    }
  };

  const getLogStatusType = (log: VerificationLog): 'success' | 'failed' | 'timeout' | 'invalid' | 'info' => {
    const action = (log.action || '').toUpperCase();
    if (action.includes('SUCCESS') || log.status_after === 'verified') return 'success';
    if (action.includes('TIMEOUT')) return 'timeout';
    if (action.includes('INVALID')) return 'invalid';
    if (action.includes('FAILED') || log.status_after === 'failed') return 'failed';
    return 'info';
  };

  const filteredLogs = logs.filter(log => {
    const type = getLogStatusType(log);
    
    // Status Filter Matching
    if (filter === 'success' && type !== 'success') return false;
    if (filter === 'failed' && type !== 'failed') return false;
    if (filter === 'timeout' && type !== 'timeout') return false;
    if (filter === 'invalid' && type !== 'invalid') return false;

    // Search Query Matching
    if (search) {
      const query = search.toLowerCase();
      const messageMatch = (log.message || '').toLowerCase().includes(query);
      const actionMatch = (log.action || '').toLowerCase().includes(query);
      const idMatch = (log.id || '').toLowerCase().includes(query);
      const reqIdMatch = (log.request_id || '').toLowerCase().includes(query);
      return messageMatch || actionMatch || idMatch || reqIdMatch;
    }

    return true;
  });

  return (
    <div className="space-y-4 font-mono text-slate-200" id="audit-logs-component">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div className="space-y-1 font-sans">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${autoRefresh ? 'bg-emerald-400' : 'bg-slate-500'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${autoRefresh ? 'bg-emerald-500' : 'bg-slate-600'}`}></span>
            </span>
            <span className="text-[9px] font-bold font-mono uppercase tracking-widest text-slate-400">
              LEDGER VERIFICATION AUDIT TRAIL
            </span>
          </div>
          <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <Server className="w-4 h-4 text-indigo-400" />
            Verification Pipeline Logs
          </h2>
          <p className="text-xxs text-slate-400 leading-relaxed max-w-xl">
            Real-time auditable stream tracking digital certificate searches, CIPC registration checks, SARS tax status validation, and automated platform KYC verifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xxs">
          <label className="flex items-center gap-1.5 cursor-pointer select-none bg-slate-950/60 border border-slate-800 px-3 py-1.5 rounded-lg text-slate-400 font-bold">
            <input 
              type="checkbox" 
              checked={autoRefresh} 
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-indigo-500"
            />
            <span>AUTO-REFRESH (5S)</span>
          </label>

          <button 
            onClick={handleRefresh}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-lg border border-indigo-500/20 transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/10 uppercase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>SYNC LOGS</span>
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute top-3.5 left-3.5" />
          <input 
            type="text"
            placeholder="Filter by message text, action identifier, log ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xxs text-slate-100 focus:outline-none focus:border-slate-700"
          />
        </div>

        {/* Level Selector */}
        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl text-[9px] select-none shrink-0 font-bold uppercase overflow-x-auto">
          {(['all', 'success', 'failed', 'timeout', 'invalid'] as const).map(f => (
            <button 
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 text-center py-1.5 px-2 rounded-lg transition-all capitalize ${filter === f ? 'bg-indigo-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-100'}`}
            >
              {f === 'all' ? 'All Trace' : f}
            </button>
          ))}
        </div>
      </div>

      {/* ERROR DISPLAY */}
      {error && (
        <div className="p-4 bg-rose-950/20 border border-rose-500/20 rounded-2xl flex items-center gap-3 text-rose-400 text-xxs leading-relaxed">
          <AlertTriangle className="text-rose-500 shrink-0 w-4 h-4" />
          <div>
            <strong>Database Ledger Warning:</strong> {error}. System continues in offline fallback state.
          </div>
        </div>
      )}

      {/* LOGS CONTAINER */}
      <div className="border border-slate-800/80 bg-slate-950/45 rounded-2xl overflow-hidden" id="audit-logs-table-view">
        <div className="bg-slate-900/60 border-b border-slate-800 px-4 py-3 grid grid-cols-12 gap-3 text-[9px] font-black uppercase tracking-wider text-slate-400">
          <div className="col-span-3 sm:col-span-2">Timestamp</div>
          <div className="col-span-3 sm:col-span-3">Action Trace</div>
          <div className="col-span-4 sm:col-span-5">Message / Details</div>
          <div className="col-span-2 sm:col-span-2 text-right">Status</div>
        </div>

        <div className="divide-y divide-slate-900 max-h-[460px] overflow-y-auto pr-0.5">
          {loading && logs.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin mx-auto" />
              <p className="text-xxs text-slate-500 uppercase tracking-widest animate-pulse">Consulting digital audit ledger records...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <p className="p-8 text-slate-500 text-center italic text-xxs leading-relaxed">No matching real-time verification logs detected in the active ledger audit queue.</p>
          ) : (
            filteredLogs.map((log) => {
              const statusType = getLogStatusType(log);
              const formattedTime = new Date(log.created_at).toLocaleTimeString('en-ZA', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
              });
              const formattedDate = new Date(log.created_at).toLocaleDateString('en-ZA', {
                month: 'short',
                day: 'numeric'
              });

              return (
                <div key={log.id} className="px-4 py-3.5 hover:bg-slate-900/35 transition grid grid-cols-12 gap-3 text-[10px] items-start select-none">
                  {/* Timestamp */}
                  <div className="col-span-3 sm:col-span-2 text-slate-500 font-sans text-xxs font-semibold">
                    <span className="block font-mono font-bold text-slate-400">{formattedTime}</span>
                    <span className="block text-[9px] tracking-wide mt-0.5">{formattedDate}</span>
                  </div>

                  {/* Action */}
                  <div className="col-span-3 sm:col-span-3">
                    <span className="block font-mono font-bold text-indigo-400 break-all bg-indigo-500/5 px-2 py-1 rounded border border-indigo-500/10 text-center text-[9px]">
                      {log.action}
                    </span>
                    <span className="block text-[8px] text-slate-500 mt-1 font-mono tracking-widest uppercase">ID: {log.id}</span>
                  </div>

                  {/* Message */}
                  <div className="col-span-4 sm:col-span-5 space-y-1">
                    <p className="text-slate-200 font-sans font-medium leading-relaxed">{log.message}</p>
                    {log.request_id && (
                      <span className="inline-block text-[8px] font-mono bg-slate-900 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                        Request UUID: {log.request_id}
                      </span>
                    )}

                    {/* Metadata details */}
                    {log.metadata && Object.keys(log.metadata).length > 2 && (
                      <details className="mt-1">
                        <summary className="text-[8px] text-slate-500 hover:text-indigo-400 cursor-pointer focus:outline-none uppercase font-bold tracking-widest list-none">
                          👉 inspect trace payload
                        </summary>
                        <pre className="bg-slate-950 p-2 border border-slate-800 rounded-lg mt-1 text-[8px] text-emerald-400 overflow-x-auto font-mono max-w-full leading-normal">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div className="col-span-2 sm:col-span-2 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-widest ${
                      statusType === 'success' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                      statusType === 'failed' ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20' :
                      statusType === 'timeout' ? 'bg-amber-500/15 text-amber-500 border border-amber-500/20' :
                      statusType === 'invalid' ? 'bg-orange-500/15 text-orange-400 border border-orange-500/20' :
                      'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}>
                      {statusType === 'success' ? 'VERIFIED' :
                       statusType === 'failed' ? 'FAILED' :
                       statusType === 'timeout' ? 'TIMEOUT' :
                       statusType === 'invalid' ? 'INVALID' : 'TRACE'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
