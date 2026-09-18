import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend 
} from 'recharts';
import { 
  AlertTriangle, 
  WifiOff, 
  CheckCircle2, 
  Lock, 
  FileCode, 
  Database, 
  RefreshCw, 
  Download, 
  Filter, 
  ShieldAlert, 
  ArrowRight,
  Activity,
  Check
} from 'lucide-react';

export interface SyncFailureCategoryData {
  id: string;
  name: string;
  count: number;
  percentage: number;
  color: string;
  borderColor: string;
  bgLight: string;
  description: string;
  topErrorCode: string;
  recommendedFix: string;
  recentErrors: Array<{
    id: string;
    code: string;
    detail: string;
    timestamp: string;
    spazaName: string;
  }>;
}

export interface SyncFailureBreakdownChartProps {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  failedRecords?: Array<{ id: string; errorMessage?: string; reason?: string }>;
}

const TIMEFRAME_DATA: Record<'24h' | '7d' | '30d', SyncFailureCategoryData[]> = {
  '24h': [
    {
      id: 'network',
      name: 'Network',
      count: 24,
      percentage: 43.6,
      color: '#3b82f6', // blue-500
      borderColor: '#1d4ed8',
      bgLight: 'rgba(59, 130, 246, 0.1)',
      description: 'Cellular disconnects, socket timeouts & gateway 503 drops in low-reception township zones.',
      topErrorCode: 'ERR_NET_SOCKET_TIMEOUT',
      recommendedFix: 'Auto-retry queue upon cellular coverage restoration (4G/5G burst sync).',
      recentErrors: [
        { id: 'ERR-101', code: 'NET_TIMEOUT_504', detail: 'HTTP 504 Gateway Timeout on /api/sync/v2', timestamp: '10 mins ago', spazaName: 'Sipho Spaza & Grocery' },
        { id: 'ERR-102', code: 'NET_DNS_FAIL', detail: 'DNS resolution failure for hq.smme411.biz', timestamp: '34 mins ago', spazaName: 'Diepkloof Corner Trader' },
        { id: 'ERR-103', code: 'NET_DISCONNECT', detail: 'Socket connection reset by peer during payload stream', timestamp: '1 hour ago', spazaName: 'Nomsa Fresh Bakery' }
      ]
    },
    {
      id: 'validation',
      name: 'Validation',
      count: 15,
      percentage: 27.3,
      color: '#f59e0b', // amber-500
      borderColor: '#b45309',
      bgLight: 'rgba(245, 158, 11, 0.1)',
      description: 'Missing CIPC numbers, invalid SARS tax PINs or geofence boundary mismatches.',
      topErrorCode: 'VAL_CIPC_NOT_FOUND',
      recommendedFix: 'Run Agent Self-Correction modal to prompt spaza owner for updated tax PIN.',
      recentErrors: [
        { id: 'ERR-201', code: 'VAL_TAX_FORMAT', detail: 'Invalid 10-digit SA SARS Tax Reference Number', timestamp: '15 mins ago', spazaName: 'Orlando East General Store' },
        { id: 'ERR-202', code: 'VAL_DUPLICATE_REG', detail: 'CIPC Enterprise Reg #2024/881204/07 already exists in ledger', timestamp: '48 mins ago', spazaName: 'Thabo Fast Foods' },
        { id: 'ERR-203', code: 'VAL_GEOFENCE_OUT', detail: 'GPS tagging distance >500m outside target ward perimeter', timestamp: '2 hours ago', spazaName: 'Gugulethu Spaza Hub' }
      ]
    },
    {
      id: 'authentication',
      name: 'Authentication',
      count: 9,
      percentage: 16.4,
      color: '#ef4444', // red-500
      borderColor: '#b91c1c',
      bgLight: 'rgba(239, 68, 68, 0.1)',
      description: 'Expired Field Officer OAuth session tokens, badge RSA key mismatch or scope denial.',
      topErrorCode: 'AUTH_TOKEN_EXPIRED',
      recommendedFix: 'Tap hardware NFC badge to re-authenticate field officer credentials.',
      recentErrors: [
        { id: 'ERR-301', code: 'AUTH_SESSION_EXPIRED', detail: 'JWT Bearer token expired at 06:45:00 UTC', timestamp: '22 mins ago', spazaName: 'Khumalo Poultry & Feed' },
        { id: 'ERR-302', code: 'AUTH_BADGE_SIGN_INVALID', detail: 'NFC Badge RSA signature verification failed', timestamp: '1 hour ago', spazaName: 'Meadowlands Spaza' }
      ]
    },
    {
      id: 'schema',
      name: 'Schema & Format',
      count: 5,
      percentage: 9.1,
      color: '#8b5cf6', // purple-500
      borderColor: '#6d28d9',
      bgLight: 'rgba(139, 92, 246, 0.1)',
      description: 'CSV batch structural errors, malformed JSON string attributes or encoding corruption.',
      topErrorCode: 'SCHEMA_MALFORMED_CSV',
      recommendedFix: 'Download standardized CSV template and re-parse field batch file.',
      recentErrors: [
        { id: 'ERR-401', code: 'SCHEMA_MISSING_COL', detail: 'CSV line missing required owner_id column', timestamp: '3 hours ago', spazaName: 'Umlazi Retail Line 4' }
      ]
    },
    {
      id: 'database',
      name: 'Database Lock',
      count: 2,
      percentage: 3.6,
      color: '#10b981', // emerald-500
      borderColor: '#047857',
      bgLight: 'rgba(16, 185, 129, 0.1)',
      description: 'Firestore concurrent document lock contention or local IndexedDB quota warnings.',
      topErrorCode: 'DB_CONCURRENT_LOCK',
      recommendedFix: 'Automatic linear backoff retry (exponential backoff strategy).',
      recentErrors: [
        { id: 'ERR-501', code: 'DB_WRITE_CONFLICT', detail: 'Transaction aborted due to concurrent lock on spaza_doc_991', timestamp: '4 hours ago', spazaName: 'Zola Superette' }
      ]
    }
  ],
  '7d': [
    {
      id: 'network',
      name: 'Network',
      count: 112,
      percentage: 45.2,
      color: '#3b82f6',
      borderColor: '#1d4ed8',
      bgLight: 'rgba(59, 130, 246, 0.1)',
      description: 'Cellular disconnects, socket timeouts & gateway 503 drops in low-reception township zones.',
      topErrorCode: 'ERR_NET_SOCKET_TIMEOUT',
      recommendedFix: 'Auto-retry queue upon cellular coverage restoration (4G/5G burst sync).',
      recentErrors: [
        { id: 'ERR-701', code: 'NET_TIMEOUT_504', detail: 'HTTP 504 Gateway Timeout', timestamp: '1 day ago', spazaName: 'Sipho Spaza' },
        { id: 'ERR-702', code: 'NET_CARRIER_DROP', detail: 'Cellular modem packet loss >60%', timestamp: '2 days ago', spazaName: 'Langa General Dealer' }
      ]
    },
    {
      id: 'validation',
      name: 'Validation',
      count: 68,
      percentage: 27.4,
      color: '#f59e0b',
      borderColor: '#b45309',
      bgLight: 'rgba(245, 158, 11, 0.1)',
      description: 'Missing CIPC numbers, invalid SARS tax PINs or geofence boundary mismatches.',
      topErrorCode: 'VAL_CIPC_NOT_FOUND',
      recommendedFix: 'Run Agent Self-Correction modal to prompt spaza owner for updated tax PIN.',
      recentErrors: [
        { id: 'ERR-703', code: 'VAL_TAX_INVALID', detail: 'SARS tax clearance verification rejected', timestamp: '1 day ago', spazaName: 'Alex Corner Mart' }
      ]
    },
    {
      id: 'authentication',
      name: 'Authentication',
      count: 38,
      percentage: 15.3,
      color: '#ef4444',
      borderColor: '#b91c1c',
      bgLight: 'rgba(239, 68, 68, 0.1)',
      description: 'Expired Field Officer OAuth session tokens, badge RSA key mismatch or scope denial.',
      topErrorCode: 'AUTH_TOKEN_EXPIRED',
      recommendedFix: 'Tap hardware NFC badge to re-authenticate field officer credentials.',
      recentErrors: [
        { id: 'ERR-704', code: 'AUTH_EXPIRED', detail: 'Session credentials invalid', timestamp: '3 days ago', spazaName: 'Khayelitsha Spaza 12' }
      ]
    },
    {
      id: 'schema',
      name: 'Schema & Format',
      count: 19,
      percentage: 7.7,
      color: '#8b5cf6',
      borderColor: '#6d28d9',
      bgLight: 'rgba(139, 92, 246, 0.1)',
      description: 'CSV batch structural errors, malformed JSON string attributes or encoding corruption.',
      topErrorCode: 'SCHEMA_MALFORMED_CSV',
      recommendedFix: 'Download standardized CSV template and re-parse field batch file.',
      recentErrors: [
        { id: 'ERR-705', code: 'SCHEMA_INVALID_JSON', detail: 'Syntax error in custom payload JSON', timestamp: '4 days ago', spazaName: 'Tembisa Store' }
      ]
    },
    {
      id: 'database',
      name: 'Database Lock',
      count: 11,
      percentage: 4.4,
      color: '#10b981',
      borderColor: '#047857',
      bgLight: 'rgba(16, 185, 129, 0.1)',
      description: 'Firestore concurrent document lock contention or local IndexedDB quota warnings.',
      topErrorCode: 'DB_CONCURRENT_LOCK',
      recommendedFix: 'Automatic linear backoff retry (exponential backoff strategy).',
      recentErrors: [
        { id: 'ERR-706', code: 'DB_LOCK_TIMEOUT', detail: 'Lock wait timeout exceeded', timestamp: '5 days ago', spazaName: 'Mamelodi Traders' }
      ]
    }
  ],
  '30d': [
    {
      id: 'network',
      name: 'Network',
      count: 420,
      percentage: 44.1,
      color: '#3b82f6',
      borderColor: '#1d4ed8',
      bgLight: 'rgba(59, 130, 246, 0.1)',
      description: 'Cellular disconnects, socket timeouts & gateway 503 drops in low-reception township zones.',
      topErrorCode: 'ERR_NET_SOCKET_TIMEOUT',
      recommendedFix: 'Auto-retry queue upon cellular coverage restoration (4G/5G burst sync).',
      recentErrors: [
        { id: 'ERR-3001', code: 'NET_TIMEOUT_504', detail: 'HTTP 504 Gateway Timeout', timestamp: '12 days ago', spazaName: 'Soweto Traders' }
      ]
    },
    {
      id: 'validation',
      name: 'Validation',
      count: 275,
      percentage: 28.9,
      color: '#f59e0b',
      borderColor: '#b45309',
      bgLight: 'rgba(245, 158, 11, 0.1)',
      description: 'Missing CIPC numbers, invalid SARS tax PINs or geofence boundary mismatches.',
      topErrorCode: 'VAL_CIPC_NOT_FOUND',
      recommendedFix: 'Run Agent Self-Correction modal to prompt spaza owner for updated tax PIN.',
      recentErrors: [
        { id: 'ERR-3002', code: 'VAL_CIPC_NOT_FOUND', detail: 'CIPC DB sync failure', timestamp: '14 days ago', spazaName: 'Diepsloot Spaza' }
      ]
    },
    {
      id: 'authentication',
      name: 'Authentication',
      count: 142,
      percentage: 14.9,
      color: '#ef4444',
      borderColor: '#b91c1c',
      bgLight: 'rgba(239, 68, 68, 0.1)',
      description: 'Expired Field Officer OAuth session tokens, badge RSA key mismatch or scope denial.',
      topErrorCode: 'AUTH_TOKEN_EXPIRED',
      recommendedFix: 'Tap hardware NFC badge to re-authenticate field officer credentials.',
      recentErrors: [
        { id: 'ERR-3003', code: 'AUTH_KEY_MISMATCH', detail: 'Crypto key exchange error', timestamp: '18 days ago', spazaName: 'Sharpeville Shop' }
      ]
    },
    {
      id: 'schema',
      name: 'Schema & Format',
      count: 72,
      percentage: 7.6,
      color: '#8b5cf6',
      borderColor: '#6d28d9',
      bgLight: 'rgba(139, 92, 246, 0.1)',
      description: 'CSV batch structural errors, malformed JSON string attributes or encoding corruption.',
      topErrorCode: 'SCHEMA_MALFORMED_CSV',
      recommendedFix: 'Download standardized CSV template and re-parse field batch file.',
      recentErrors: [
        { id: 'ERR-3004', code: 'SCHEMA_FIELD_TRUNCATED', detail: 'String attribute length exceeded', timestamp: '20 days ago', spazaName: 'Botshabelo Market' }
      ]
    },
    {
      id: 'database',
      name: 'Database Lock',
      count: 43,
      percentage: 4.5,
      color: '#10b981',
      borderColor: '#047857',
      bgLight: 'rgba(16, 185, 129, 0.1)',
      description: 'Firestore concurrent document lock contention or local IndexedDB quota warnings.',
      topErrorCode: 'DB_CONCURRENT_LOCK',
      recommendedFix: 'Automatic linear backoff retry (exponential backoff strategy).',
      recentErrors: [
        { id: 'ERR-3005', code: 'DB_QUOTA_EXCEEDED', detail: 'Local cache quota exceeded', timestamp: '22 days ago', spazaName: 'Polokwane Spaza' }
      ]
    }
  ]
};

// Custom Pie Chart Tooltip Component
const CustomPieTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data: SyncFailureCategoryData = payload[0].payload;
    return (
      <div className="bg-slate-900 border border-slate-750 p-3 rounded-xl shadow-2xl font-mono text-xs space-y-1.5 max-w-xs z-50">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5">
          <span className="font-extrabold text-white flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
            {data.name} Failures
          </span>
          <span className="text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded text-[10px] border border-emerald-800">
            {data.percentage}%
          </span>
        </div>
        <div className="text-[11px] text-slate-300 font-sans leading-tight">
          {data.description}
        </div>
        <div className="flex items-center justify-between text-[10px] pt-1 text-slate-400 border-t border-slate-850">
          <span>Total Occurrences:</span>
          <strong className="text-white font-mono">{data.count} items</strong>
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>Top Error Code:</span>
          <span className="text-amber-300 font-mono font-bold">{data.topErrorCode}</span>
        </div>
      </div>
    );
  }
  return null;
};

export function SyncFailureBreakdownChart({
  onTriggerNotification,
  failedRecords = []
}: SyncFailureBreakdownChartProps) {
  const [timeframe, setTimeframe] = useState<'24h' | '7d' | '30d'>('24h');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('network');
  const [isRecovering, setIsRecovering] = useState<boolean>(false);

  const categories = useMemo(() => {
    const base = TIMEFRAME_DATA[timeframe];
    // If props failedRecords exist, incorporate live count into validation or network
    if (failedRecords.length > 0) {
      return base.map(c => {
        if (c.id === 'validation') {
          const extra = failedRecords.length;
          const newCount = c.count + extra;
          return { ...c, count: newCount };
        }
        return c;
      });
    }
    return base;
  }, [timeframe, failedRecords]);

  const totalFailures = useMemo(() => {
    return categories.reduce((sum, item) => sum + item.count, 0);
  }, [categories]);

  const selectedCategory = useMemo(() => {
    return categories.find(c => c.id === selectedCategoryId) || categories[0];
  }, [categories, selectedCategoryId]);

  const handleSliceClick = (data: any) => {
    if (data && data.id) {
      setSelectedCategoryId(data.id);
    }
  };

  const handleAutoRecovery = () => {
    setIsRecovering(true);
    setTimeout(() => {
      setIsRecovering(false);
      if (onTriggerNotification) {
        onTriggerNotification(
          `Auto-recovery initiated for category "${selectedCategory.name}": Queued payloads scheduled for exponential retry!`,
          'success'
        );
      }
    }, 1200);
  };

  const handleExportDiagnostics = () => {
    try {
      const diagnosticPayload = {
        title: 'TraderOS Sync Diagnostics Failure Categorization Report',
        timeframe,
        generatedAt: new Date().toISOString(),
        totalFailures,
        categoriesBreakdown: categories.map(c => ({
          category: c.name,
          count: c.count,
          percentage: `${c.percentage}%`,
          topErrorCode: c.topErrorCode,
          recommendedFix: c.recommendedFix
        }))
      };

      const blob = new Blob([JSON.stringify(diagnosticPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sync_failure_diagnostics_${timeframe}_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (onTriggerNotification) {
        onTriggerNotification(`Sync Diagnostics breakdown report exported as JSON!`, 'info');
      }
    } catch (e) {
      console.error('Failed to export sync diagnostics report', e);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl font-mono space-y-6">
      
      {/* HEADER BAR WITH TIMEFRAME FILTER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-850">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Sync Diagnostics: Failures by Category
            </h4>
            <span className="bg-rose-950/80 text-rose-300 border border-rose-800 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase">
              {totalFailures} Exceptions Recorded
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-sans">
            Visual breakdown of synchronization failures categorized by Network, Validation, Authentication, Schema, and Locks.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* TIMEFRAME TOGGLE */}
          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex items-center gap-1">
            {(['24h', '7d', '30d'] as const).map(tf => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  timeframe === tf
                    ? 'bg-emerald-600 text-slate-950 font-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportDiagnostics}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Export Diagnostic JSON Report"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Export Report</span>
          </button>
        </div>
      </div>

      {/* PIE CHART & CATEGORY DETAILS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        
        {/* RECHARTS PIE CHART VISUALIZER */}
        <div className="lg:col-span-6 bg-slate-900/60 border border-slate-850 p-5 rounded-2xl flex flex-col items-center justify-center relative min-h-[300px]">
          <div className="w-full h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={98}
                  paddingAngle={4}
                  dataKey="count"
                  nameKey="name"
                  onClick={handleSliceClick}
                  cursor="pointer"
                  animationDuration={700}
                >
                  {categories.map((entry) => (
                    <Cell 
                      key={`cell-${entry.id}`} 
                      fill={entry.color} 
                      stroke={selectedCategoryId === entry.id ? '#ffffff' : 'transparent'}
                      strokeWidth={selectedCategoryId === entry.id ? 2 : 0}
                      className="transition-all hover:opacity-90"
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomPieTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* CENTER OVERLAY DONUT METRIC */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-white">{totalFailures}</span>
              <span className="text-[9px] text-slate-400 uppercase font-extrabold tracking-widest">Total Failures</span>
            </div>
          </div>

          {/* PIE CHART QUICK LEGEND PILLS */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-850/60 w-full">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? 'bg-slate-850 border-slate-600 text-white shadow'
                    : 'bg-slate-950/40 border-slate-850 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                <span>{cat.name}</span>
                <span className="font-mono text-slate-500">({cat.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* SELECTED CATEGORY DIAGNOSTIC DETAIL CARD */}
        <div className="lg:col-span-6 space-y-4">
          <div 
            className="p-5 rounded-2xl border space-y-4 shadow-xl transition-all"
            style={{ 
              backgroundColor: selectedCategory.bgLight, 
              borderColor: selectedCategory.borderColor 
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div 
                  className="p-2.5 rounded-xl text-slate-950 font-black"
                  style={{ backgroundColor: selectedCategory.color }}
                >
                  {selectedCategory.id === 'network' && <WifiOff className="w-5 h-5 text-slate-950" />}
                  {selectedCategory.id === 'validation' && <ShieldAlert className="w-5 h-5 text-slate-950" />}
                  {selectedCategory.id === 'authentication' && <Lock className="w-5 h-5 text-slate-950" />}
                  {selectedCategory.id === 'schema' && <FileCode className="w-5 h-5 text-slate-950" />}
                  {selectedCategory.id === 'database' && <Database className="w-5 h-5 text-slate-950" />}
                </div>

                <div>
                  <h5 className="text-sm font-black text-white uppercase tracking-wider">
                    {selectedCategory.name} Failures
                  </h5>
                  <span className="text-[10px] text-slate-300 font-mono">
                    Top Exception: <strong className="text-amber-300 font-bold">{selectedCategory.topErrorCode}</strong>
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xl font-black text-white block">{selectedCategory.count}</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                  {selectedCategory.percentage}% of total
                </span>
              </div>
            </div>

            {/* DESCRIPTION & RECOMMENDED FIX */}
            <div className="space-y-2 font-sans text-xs">
              <p className="text-slate-300 leading-relaxed">
                {selectedCategory.description}
              </p>
              
              <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
                <div className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Recommended Resolution Strategy:
                </div>
                <div className="text-slate-200 text-[11px] font-mono">
                  {selectedCategory.recommendedFix}
                </div>
              </div>
            </div>

            {/* RECENT FAILURE LOG STREAM */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                Recent {selectedCategory.name} Log Entries:
              </span>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {selectedCategory.recentErrors.map(err => (
                  <div key={err.id} className="p-2 bg-slate-950/90 border border-slate-850 rounded-lg text-[10px] flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-200 flex items-center gap-1.5">
                        <span className="text-amber-400 font-mono">{err.code}</span>
                        <span className="text-slate-500">•</span>
                        <span>{err.spazaName}</span>
                      </div>
                      <div className="text-slate-400 text-[9.5px] font-sans">{err.detail}</div>
                    </div>
                    <span className="text-slate-500 font-mono text-[9px] shrink-0">{err.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* AUTO RECOVERY ACTION BUTTON */}
            <button
              type="button"
              onClick={handleAutoRecovery}
              disabled={isRecovering}
              className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all active:scale-[0.99]"
            >
              <RefreshCw className={`w-4 h-4 ${isRecovering ? 'animate-spin' : ''}`} />
              <span>{isRecovering ? 'Attempting Automated Recovery...' : `Auto-Recover ${selectedCategory.name} Exceptions`}</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}

export default SyncFailureBreakdownChart;
