import React, { useState } from 'react';
import { Download, Database, FileSpreadsheet, FileJson, Check } from 'lucide-react';

export interface DataExportProps {
  project: string;
}

export function DataExport({ project }: DataExportProps) {
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = (format: string) => {
    setExporting(format);
    setTimeout(() => {
      const data = {
        project,
        exportedAt: new Date().toISOString(),
        kpis: { revenue: 284500, clients: 47, growth: 23, goals: 67 },
        complianceAuditScore: 98.4,
        activeTasks: 5,
        systemHealth: 'Optimal'
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: format === 'json' ? 'application/json' : 'text/csv'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `command_centre_${project}_${Date.now()}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      setExporting(null);
    }, 600);
  };

  return (
    <div className="space-y-4 text-xs">
      <p className="text-slate-600 dark:text-slate-400">
        Export full operational records, task backlogs, financial ledgers, and team audit logs for reporting or compliance.
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => handleExport('json')}
          disabled={exporting !== null}
          className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold flex items-center gap-2 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
        >
          <FileJson className="w-4 h-4 text-blue-500" />
          {exporting === 'json' ? 'Generating JSON...' : 'Export Full JSON Telemetry'}
        </button>

        <button
          type="button"
          onClick={() => handleExport('csv')}
          disabled={exporting !== null}
          className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-bold flex items-center gap-2 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
          {exporting === 'csv' ? 'Generating CSV...' : 'Export Financials & Tasks (CSV)'}
        </button>
      </div>
    </div>
  );
}
