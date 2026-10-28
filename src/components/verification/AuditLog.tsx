import React, { useState, useEffect, useMemo } from 'react';
import { 
  Shield, 
  ShieldAlert, 
  ShieldCheck, 
  RefreshCw, 
  Search, 
  Clock, 
  AlertTriangle, 
  FileText, 
  ArrowRight,
  SlidersHorizontal,
  Database,
  Terminal,
  Activity,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck,
  Lock,
  TrendingUp
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';

export interface AuditLogItem {
  id: string;
  request_id: string;
  action: string;
  status_before: string;
  status_after: string;
  message: string;
  metadata: any;
  created_at: string;
}

interface AuditLogProps {
  limit?: number;
  autoRefresh?: boolean;
  refreshIntervalMs?: number;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function AuditLog({ limit = 50, autoRefresh = true, refreshIntervalMs = 5000, triggerNotification }: AuditLogProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/verification/logs');
      const data = await response.json();
      if (data && data.success) {
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Error fetching verification logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    if (autoRefresh) {
      const timer = setInterval(() => {
        fetchLogs();
      }, refreshIntervalMs);
      return () => clearInterval(timer);
    }
  }, [autoRefresh, refreshIntervalMs]);

  const toggleRow = (id: string) => {
    setExpandedId(prev => prev === id ? null : id);
  };

  // JSON export with a real SHA-256 digest of the exported bytes -- this
  // used to fall back to a hardcoded fake hash constant when
  // window.crypto.subtle was unavailable, label the digest algorithm
  // "SHA-256-ECDSA-CONSENSUS" (this is a plain hash, not an ECDSA signature,
  // and nothing here reaches any multi-party consensus), and stamp every
  // record with a "checksum" field that was just the literal string
  // "sha256-" plus the record's own id, not a hash of anything. None of
  // that makes this a cryptographically signed document -- it's a hash of
  // the file contents, which only proves the download wasn't corrupted in
  // transit, nothing about who issued it.
  const handleExportSignedJSON = async () => {
    const dataToExport = filteredLogs.length > 0 ? filteredLogs : logs;
    const jsonString = JSON.stringify(dataToExport);

    let sha256Hex: string | null = null;
    if (window.crypto && window.crypto.subtle) {
      try {
        const buffer = new TextEncoder().encode(jsonString);
        const digest = await window.crypto.subtle.digest('SHA-256', buffer);
        sha256Hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {
        console.error('SHA-256 digest error', e);
      }
    }

    const archive = {
      archive_header: {
        archive_id: `SMME411-ARCHIVE-${Date.now()}`,
        issued_at: new Date().toISOString(),
        sha256_of_verification_logs: sha256Hex,
        note: sha256Hex
          ? 'sha256_of_verification_logs is a content-integrity hash of the verification_logs array below, computed client-side. It is not a digital signature and proves nothing about who issued this file.'
          : 'SHA-256 digest unavailable in this browser (window.crypto.subtle not present).',
        record_count: dataToExport.length,
      },
      verification_logs: dataToExport
    };

    const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smme411-audit-trail-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    if (triggerNotification) {
      triggerNotification("Audit Trail Exported", `Exported ${dataToExport.length} verification log entries.`, "success");
    }
  };

  // Recharts Temporal Distribution Data Calculation -- this used to fall
  // back to six entirely invented data points (12/24/38/45/52/61 "verified"
  // counts across fixed 08:00-18:00 labels) whenever real logs produced
  // fewer than 3 time buckets, which is the common case on a quiet system,
  // while the chart stayed labeled "Real-Time Timeline Analysis". Grouping
  // only real logs now; the empty state below is shown instead of invented
  // numbers when there isn't enough real data to chart.
  const temporalData = useMemo(() => {
    const buckets: { [key: string]: { time: string; verified: number; failed: number; checks: number } } = {};

    logs.forEach((item: any) => {
      const d = new Date(item.created_at || Date.now());
      const label = `${String(d.getHours()).padStart(2, '0')}:00`;
      if (!buckets[label]) {
        buckets[label] = { time: label, verified: 0, failed: 0, checks: 0 };
      }
      buckets[label].checks += 1;
      if (item.status_after === 'verified' || (item.action && item.action.includes('SUCCESS'))) {
        buckets[label].verified += 1;
      } else {
        buckets[label].failed += 1;
      }
    });

    return Object.values(buckets);
  }, [logs]);

  // Unique actions for filters
  const uniqueActions = Array.from(new Set(logs.map(log => log.action)));

  // Filter and search logic
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.message.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.id.toLowerCase().includes(search.toLowerCase()) ||
      (log.request_id && log.request_id.toLowerCase().includes(search.toLowerCase()));
    
    const matchesAction = filterAction === 'all' || log.action === filterAction;
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'success' && log.status_after === 'verified') ||
      (filterStatus === 'failed' && log.status_after === 'failed');

    return matchesSearch && matchesAction && matchesStatus;
  }).slice(0, limit);

  const getActionStyles = (action: string) => {
    if (action.includes('SUCCESS')) {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    } else if (action.includes('TIMEOUT') || action.includes('GATEWAY')) {
      return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    } else {
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    }
  };

  const getStatusIcon = (status: string, action: string) => {
    if (status === 'verified' || action.includes('SUCCESS')) {
      return <CheckCircle className="w-4 h-4 text-emerald-500" />;
    } else if (action.includes('TIMEOUT')) {
      return <Clock className="w-4 h-4 text-amber-500" />;
    } else {
      return <XCircle className="w-4 h-4 text-rose-500" />;
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl space-y-4 p-5 font-sans">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-4.5 h-4.5 text-blue-400 fill-blue-500/10" />
            <h3 className="text-sm font-black text-slate-100 tracking-wider uppercase font-mono">
              Verification Audit Stream
            </h3>
          </div>
          <p className="text-xxs text-slate-500 font-sans leading-relaxed">
            Verification status-change log, polled from GET /api/verification/logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportSignedJSON}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-bold uppercase tracking-wider rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer"
            title="Export Audit Trail (JSON)"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:text-slate-100 text-slate-400 rounded-lg transition-all cursor-pointer"
            title="Refresh logs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {autoRefresh && (
            <span className="flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
              Polling every {Math.round(refreshIntervalMs / 1000)}s
            </span>
          )}
        </div>
      </div>

      {/* RECHARTS TEMPORAL DISTRIBUTION CHART */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold text-slate-100 uppercase font-mono tracking-wider">
              Audit Event Distribution Over Time
            </h4>
          </div>
          <span className="text-[9px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 border border-slate-800 rounded">
            From loaded logs, grouped by hour
          </span>
        </div>

        {temporalData.length > 0 ? (
          <div className="h-44 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={temporalData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="verifiedGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="failedGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', borderRadius: '8px', fontSize: '11px', color: '#f8fafc' }}
                  itemStyle={{ color: '#38bdf8' }}
                />
                <Area type="monotone" dataKey="verified" name="Verified" stroke="#10b981" fillOpacity={1} fill="url(#verifiedGradient)" strokeWidth={2} />
                <Area type="monotone" dataKey="failed" name="Failed" stroke="#f43f5e" fillOpacity={1} fill="url(#failedGradient)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-44 w-full flex items-center justify-center text-xxs text-slate-500 text-center px-6">
            No audit log entries loaded yet to chart.
          </div>
        )}
      </div>

      {/* FILTER TOOLS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search records, messages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-slate-900 border border-slate-800/80 rounded-xl text-xxs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500/60"
          />
        </div>

        {/* Action Type */}
        <div className="relative">
          <SlidersHorizontal className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-slate-900 border border-slate-800/80 rounded-xl text-xxs text-slate-300 appearance-none focus:outline-none focus:border-indigo-500/60 cursor-pointer"
          >
            <option value="all">All Action Types</option>
            {uniqueActions.map(act => (
              <option key={act} value={act}>{act}</option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="relative">
          <Activity className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-slate-900 border border-slate-800/80 rounded-xl text-xxs text-slate-300 appearance-none focus:outline-none focus:border-indigo-500/60 cursor-pointer"
          >
            <option value="all">All Outcomes</option>
            <option value="success">Verified Success</option>
            <option value="failed">Failing / Reject</option>
          </select>
        </div>
      </div>

      {/* LOG STREAM */}
      <div className="border border-slate-900 rounded-xl overflow-hidden bg-slate-950/40">
        <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-900">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Database className="w-6 h-6 text-slate-700 mx-auto" />
              <p className="text-xxs text-slate-500">No verification events match your search filters.</p>
            </div>
          ) : (
            filteredLogs.map(log => {
              const isExpanded = expandedId === log.id;
              const hasTimeout = log.action.includes('TIMEOUT');
              const isSuccess = log.action.includes('SUCCESS');
              
              return (
                <div key={log.id} className="transition-all hover:bg-slate-900/30">
                  <div 
                    onClick={() => toggleRow(log.id)}
                    className="flex items-center justify-between p-3 cursor-pointer select-none text-xxs"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="shrink-0">
                        {getStatusIcon(log.status_after, log.action)}
                      </div>
                      
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-1.5 py-0.5 rounded border text-[8px] font-mono font-bold uppercase ${getActionStyles(log.action)}`}>
                            {log.action}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500">
                            ID: {log.id || log.request_id}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300 font-sans truncate max-w-lg">
                          {log.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-right font-mono">
                      <div>
                        <div className="text-[9px] text-slate-400">
                          {new Date(log.created_at).toLocaleTimeString()}
                        </div>
                        <div className="text-[8px] text-slate-600 mt-0.5">
                          {new Date(log.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-600" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-600" />}
                    </div>
                  </div>

                  {/* EXPANDABLE ROW DETAILS */}
                  {isExpanded && (
                    <div className="px-3 pb-3 pt-1 border-t border-slate-900 bg-slate-950/60 font-mono text-xxs space-y-2 animate-fade-in">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xxs p-3 rounded-lg bg-slate-900/40 border border-slate-800/50">
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase text-slate-500 block font-black">Audit Meta Data:</span>
                          <div className="text-slate-300">
                            <strong>IP Address:</strong> {log.metadata?.ip_address || '127.0.0.1'}<br />
                            <strong>User Agent:</strong> {log.metadata?.user_agent || 'Client Broker Service'}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] uppercase text-slate-500 block font-black">Consensus Status Check:</span>
                          <div className="text-slate-300">
                            <strong>Before Transition:</strong> <span className="text-slate-500 uppercase">{log.status_before}</span><br />
                            <strong>After Transition:</strong> <span className={isSuccess ? 'text-emerald-400 uppercase font-black' : 'text-rose-400 uppercase font-black'}>{log.status_after}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[9px] uppercase text-slate-500 font-black">
                          <Terminal className="w-3.5 h-3.5 text-slate-400" />
                          <span>Raw JSON Payload Log:</span>
                        </div>
                        <pre className="p-3 bg-slate-950 border border-slate-900 rounded-lg text-slate-400 text-[9px] overflow-x-auto leading-relaxed select-text font-mono max-h-[140px]">
                          {JSON.stringify(log, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
