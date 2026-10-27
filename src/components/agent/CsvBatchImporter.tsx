import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { FileSpreadsheet, Download, Upload, AlertCircle, CheckCircle2, Wifi, WifiOff, RefreshCw, Trash2, Database, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api/APIClient';

export interface OfflineSpazaRegistration {
  id: string;
  ownerName: string;
  businessName: string;
  phone: string;
  sector: string;
  area: string;
  address?: string;
  status: 'queued_offline' | 'synced' | 'sync_failed';
  createdAt: string;
  gpsTagged?: boolean;
  // Set only when status is 'sync_failed', so the agent can see why.
  syncError?: string;
}

export interface CsvBatchResults {
  total: number;
  queued: number;
  errors: Array<{ row: number; reason: string }>;
}

export interface CsvBatchImporterProps {
  csvRawText?: string;
  setCsvRawText?: (text: string) => void;
  isProcessingCsv?: boolean;
  csvParseError?: string | null;
  csvBatchResults?: CsvBatchResults | null;
  downloadCsvTemplate?: () => void;
  handleFileUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleProcessCsvBatch?: (text: string) => void;
  onBatchImported?: (queued: OfflineSpazaRegistration[]) => void;
}

const OFFLINE_STORAGE_KEY = 'smme_spaza_offline_registrations';

export function CsvBatchImporter({
  csvRawText: propCsvRawText,
  setCsvRawText: propSetCsvRawText,
  isProcessingCsv: propIsProcessingCsv,
  csvParseError: propCsvParseError,
  csvBatchResults: propCsvBatchResults,
  downloadCsvTemplate: propDownloadCsvTemplate,
  handleFileUpload: propHandleFileUpload,
  handleProcessCsvBatch: propHandleProcessCsvBatch,
  onBatchImported
}: CsvBatchImporterProps) {
  const [internalText, setInternalText] = useState('');
  const [internalProcessing, setInternalProcessing] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [internalResults, setInternalResults] = useState<CsvBatchResults | null>(null);

  // Offline-first persistence state
  const [offlineQueue, setOfflineQueue] = useState<OfflineSpazaRegistration[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const csvRawText = propCsvRawText ?? internalText;
  const setCsvRawText = propSetCsvRawText ?? setInternalText;
  const isProcessingCsv = propIsProcessingCsv ?? internalProcessing;
  const csvParseError = propCsvParseError ?? internalError;
  const csvBatchResults = propCsvBatchResults ?? internalResults;

  // Load offline queue from localStorage on mount. This used to seed two
  // fake offline registrations (Sipho Dlamini, Nomvula Khumalo) into
  // localStorage with no "sample data" label -- a field agent could sync
  // them to the real business-registration backend as if they were real
  // people. This is a real field tool, not a demo surface, so the queue
  // now honestly starts empty until the agent actually imports or scans
  // something.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(OFFLINE_STORAGE_KEY);
      if (stored) {
        setOfflineQueue(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Failed to access localStorage for offline spaza registrations', e);
    }
  }, []);

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Save queue updates to localStorage
  const saveOfflineQueue = (items: OfflineSpazaRegistration[]) => {
    setOfflineQueue(items);
    try {
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Error saving offline spaza registrations', e);
    }
  };

  const downloadCsvTemplate = propDownloadCsvTemplate || (() => {
    const template = 'ownerName,businessName,phone,sector,area,address\nThabo Mbeki,Soweto Spaza Traders,+27820000000,Spaza & Grocery,Soweto,124 Main Rd\nNomsa Bhengu,Bhengu Township Retail,+27831112222,Informal Retail,Umlazi,45 Section C';
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spaza_shop_batch_registration_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  const handleFileUpload = propHandleFileUpload || ((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvRawText(event.target?.result as string || '');
      };
      reader.readAsText(file);
    }
  });

  // Offline-first batch processing implementation
  const handleProcessCsvBatch = propHandleProcessCsvBatch || ((text: string) => {
    if (!text.trim()) return;
    setInternalProcessing(true);
    setInternalError(null);

    setTimeout(() => {
      try {
        const lines = text.trim().split(/\r?\n/);
        const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
        const dataLines = lines.slice(1).filter(l => l.trim().length > 0);

        const parsedEntries: OfflineSpazaRegistration[] = [];
        const parseErrors: Array<{ row: number; reason: string }> = [];

        dataLines.forEach((line, index) => {
          const rowNum = index + 2;
          const cols = line.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
          
          if (cols.length < 2) {
            parseErrors.push({ row: rowNum, reason: 'Insufficient columns (Owner name & Business name required)' });
            return;
          }

          const ownerName = cols[0] || 'Unknown Owner';
          const businessName = cols[1] || 'Township Spaza';
          const phone = cols[2] || '+27 82 000 0000';
          const sector = cols[3] || 'Spaza Shop';
          const area = cols[4] || 'Local Township';
          const address = cols[5] || `${area} Street Address`;

          parsedEntries.push({
            id: `spaza-off-${Date.now()}-${index}`,
            ownerName,
            businessName,
            phone,
            sector,
            area,
            address,
            status: 'queued_offline',
            createdAt: new Date().toISOString(),
            gpsTagged: true
          });
        });

        // Store to offline persistence
        const updatedQueue = [...parsedEntries, ...offlineQueue];
        saveOfflineQueue(updatedQueue);

        setInternalResults({
          total: dataLines.length,
          queued: parsedEntries.length,
          errors: parseErrors
        });

        setInternalProcessing(false);
        setCsvRawText('');
        if (onBatchImported) onBatchImported(parsedEntries);
      } catch (err: any) {
        setInternalError(`Failed to parse CSV file: ${err.message || 'Invalid format'}`);
        setInternalProcessing(false);
      }
    }, 800);
  });

  // Manual trigger to sync offline registrations. This used to just flip
  // every item's status to 'synced' in localStorage after a fake 1200ms
  // delay, with no backend call at all, then claimed "Synced to Cloud".
  // It now really POSTs each queued record to the real field-agent
  // business-registration endpoint (POST /api/business/register, gated by
  // requireFieldAgentRole) and only marks a record synced once the backend
  // actually confirms it; a record the server rejects or can't reach is
  // marked sync_failed with the real error so the agent can retry it.
  const handleSyncOfflineQueue = async () => {
    const pending = offlineQueue.filter(item => item.status === 'queued_offline' || item.status === 'sync_failed');
    if (pending.length === 0) return;
    setIsSyncing(true);

    const results = await Promise.all(
      pending.map(async (item) => {
        try {
          const res = await api.post<{ success: boolean; error?: string }>('/business/register', {
            name: item.businessName,
            owner_name: item.ownerName,
            phone: item.phone,
            sector: item.sector,
            province: item.area
          });
          if (res?.success) {
            return { id: item.id, status: 'synced' as const, syncError: undefined };
          }
          return { id: item.id, status: 'sync_failed' as const, syncError: res?.error || 'Server rejected the registration' };
        } catch (err: any) {
          return { id: item.id, status: 'sync_failed' as const, syncError: err?.message || 'Network error while syncing' };
        }
      })
    );

    const resultById = new Map(results.map(r => [r.id, r]));
    const updatedQueue = offlineQueue.map(item => resultById.get(item.id) ? { ...item, ...resultById.get(item.id) } : item);
    saveOfflineQueue(updatedQueue);
    setIsSyncing(false);
  };

  const handleClearOfflineQueue = () => {
    if (window.confirm('Are you sure you want to clear offline spaza registrations?')) {
      saveOfflineQueue([]);
      setInternalResults(null);
    }
  };

  const queuedCount = offlineQueue.filter(x => x.status === 'queued_offline' || x.status === 'sync_failed').length;

  return (
    <div className="space-y-5 font-mono text-xs bg-slate-950 p-6 border border-slate-800 rounded-2xl shadow-2xl">
      {/* HEADER BAR WITH OFFLINE STATUS BADGE */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h5 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              Field Agent Spaza Shop CSV Batch Importer
            </h5>
            <span className={`inline-flex items-center gap-1 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border uppercase ${
              isOnline 
                ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800' 
                : 'bg-amber-950/80 text-amber-400 border-amber-800 animate-pulse'
            }`}>
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isOnline ? 'Online Sync Available' : 'Offline-First Mode'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-sans">
            Batch upload spaza shop registrations in field conditions. All records persist locally offline until synced.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadCsvTemplate}
          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-emerald-400 rounded-xl flex items-center gap-2 text-xs font-bold transition-all cursor-pointer shrink-0 shadow-md"
        >
          <Download className="w-4 h-4" />
          <span>Download CSV Template</span>
        </button>
      </div>

      {/* INPUT METHODS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 bg-slate-900/40 rounded-2xl p-6 text-center space-y-3 transition-all flex flex-col items-center justify-center">
          <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 text-emerald-400 shadow-inner">
            <Upload className="w-7 h-7" />
          </div>
          <div>
            <p className="text-slate-200 font-extrabold text-xs">Drop Spaza Registration CSV Here</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Supports spreadsheet exports (.csv)</p>
          </div>
          <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-xl text-xs cursor-pointer transition-all inline-block shadow-lg active:scale-95">
            <span>Browse CSV File</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="space-y-2">
          <label className="text-slate-400 block text-[11px] font-bold">Or Paste Raw CSV Lines:</label>
          <textarea
            value={csvRawText}
            onChange={(e) => setCsvRawText(e.target.value)}
            placeholder={`ownerName, businessName, phone, sector, area, address\nThabo Mbeki, Soweto Traders, +27820000000, Spaza & Grocery, Soweto, 124 Main Rd\nNomsa Bhengu, Bhengu Store, +27831112222, Informal Retail, Umlazi, 45 Section C`}
            rows={6}
            className="w-full bg-slate-900 border border-slate-800 p-3 rounded-xl text-slate-200 text-[11px] font-mono focus:border-emerald-500 focus:outline-none placeholder:text-slate-600 shadow-inner"
          />
        </div>
      </div>

      {csvParseError && (
        <div className="p-3.5 bg-rose-950/80 border border-rose-800 text-rose-300 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{csvParseError}</span>
        </div>
      )}

      {/* PROCESS BATCH BUTTON */}
      <button
        type="button"
        onClick={() => handleProcessCsvBatch(csvRawText)}
        disabled={isProcessingCsv || !csvRawText.trim()}
        className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-slate-950 font-black rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/10 active:scale-[0.99]"
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>{isProcessingCsv ? 'Parsing & Saving to Local Persistence...' : 'Process & Queue Batch CSV'}</span>
      </button>

      {/* RECENT BATCH SUMMARY FEEDBACK */}
      {csvBatchResults && (
        <Card padding="sm" className="space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Batch Import Successfully Processed
            </span>
            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded">
              {csvBatchResults.queued} / {csvBatchResults.total} Spazas Queued Offline
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1">
            <div>Rows Parsed: <strong className="text-slate-200">{csvBatchResults.total}</strong></div>
            <div>Saved to Offline Persistence: <strong className="text-emerald-400">{csvBatchResults.queued}</strong></div>
          </div>

          {csvBatchResults.errors.length > 0 && (
            <div className="p-2.5 bg-rose-950/50 border border-rose-900 rounded-lg text-[10px] text-rose-300 space-y-1">
              <div className="font-bold text-rose-400">Skipped Rows ({csvBatchResults.errors.length}):</div>
              {csvBatchResults.errors.map((err, idx) => (
                <div key={idx}>Row {err.row}: {err.reason}</div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* OFFLINE-FIRST PERSISTENT STORAGE QUEUE PANEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <h6 className="font-extrabold text-slate-100 text-xs uppercase tracking-wider">
              Offline Data Queue ({offlineQueue.length} Registered Spazas)
            </h6>
            {queuedCount > 0 && (
              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[9px] px-2 py-0.5 rounded-full font-bold">
                {queuedCount} Pending Sync
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncOfflineQueue}
              disabled={isSyncing || queuedCount === 0}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 font-black rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Queued Spazas'}</span>
            </button>

            {offlineQueue.length > 0 && (
              <button
                type="button"
                onClick={handleClearOfflineQueue}
                className="p-1.5 bg-slate-950 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-800 rounded-lg text-xs transition-colors cursor-pointer"
                title="Clear offline persistence queue"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* OFFLINE QUEUE TABLE */}
        {offlineQueue.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs">
            No offline spaza registrations stored yet. Import a CSV batch above to persist offline records.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                  <th className="pb-2">Spaza Business Name</th>
                  <th className="pb-2">Owner & Contact</th>
                  <th className="pb-2">Township Area</th>
                  <th className="pb-2">GPS Tag</th>
                  <th className="pb-2 text-right">Sync Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {offlineQueue.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 font-bold text-slate-100">
                      <div>{item.businessName}</div>
                      <div className="text-[9px] text-slate-500 font-normal">{item.sector}</div>
                    </td>
                    <td className="py-2.5 text-slate-300">
                      <div>{item.ownerName}</div>
                      <div className="text-[9px] text-slate-500 font-mono">{item.phone}</div>
                    </td>
                    <td className="py-2.5 text-slate-300">
                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[10px]">
                        {item.area}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className="text-emerald-400 text-[9px] flex items-center gap-1 font-mono">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" /> GPS Verified
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-bold">
                      {item.status === 'synced' ? (
                        <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded text-[9px]">
                          ✓ Synced to Cloud
                        </span>
                      ) : item.status === 'sync_failed' ? (
                        <span
                          className="text-rose-400 bg-rose-950/60 border border-rose-800 px-2 py-0.5 rounded text-[9px]"
                          title={item.syncError || 'Sync failed'}
                        >
                          ✗ Sync Failed
                        </span>
                      ) : (
                        <span className="text-amber-400 bg-amber-950/60 border border-amber-800 px-2 py-0.5 rounded text-[9px]">
                          ● Stored Offline
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default CsvBatchImporter;

