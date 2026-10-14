import React, { useState } from 'react';
import { FileText, Download, Upload, Trash2, Search, FileSpreadsheet, FileCode } from 'lucide-react';

export interface FileRecord {
  id: number | string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  url?: string;
}

export interface FileManagerProps {
  files: FileRecord[];
  onUpload?: () => void;
}

export function FileManager({ files, onUpload }: FileManagerProps) {
  const [search, setSearch] = useState('');

  const filtered = files.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));

  const getFileIcon = (name: string) => {
    if (name.endsWith('.xlsx') || name.endsWith('.csv')) {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-500 shrink-0" />;
    }
    if (name.endsWith('.pdf')) {
      return <FileText className="w-5 h-5 text-rose-500 shrink-0" />;
    }
    return <FileCode className="w-5 h-5 text-blue-500 shrink-0" />;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Project Files & Docs</h3>
          <p className="text-xs text-slate-500">Shared executive and technical assets</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onUpload || (() => alert('File upload simulated successfully'))}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/60 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.map((file) => (
          <div
            key={file.id}
            className="p-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {getFileIcon(file.name)}
              <div className="truncate">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{file.name}</p>
                <p className="text-[10px] text-slate-400 font-mono">
                  {file.size} • Uploaded by {file.uploadedBy} on {file.uploadedAt}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (file.url) {
                    const a = document.createElement('a');
                    a.href = file.url;
                    a.download = file.name;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.click();
                    return;
                  }
                  // No real file URL on record -- this file was never actually
                  // uploaded anywhere, so there is nothing real to download.
                  window.dispatchEvent(new CustomEvent('toast_notification', {
                    detail: { title: 'No file available', desc: `"${file.name}" has no stored file to download.`, type: 'alert' }
                  }));
                }}
                className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Download file"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
