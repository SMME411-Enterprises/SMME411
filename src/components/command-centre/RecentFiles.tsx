import React from 'react';
import { FileText, FolderArchive, ArrowUpRight } from 'lucide-react';
import { FileRecord } from './FileManager';

export interface RecentFilesProps {
  files: FileRecord[];
}

export function RecentFiles({ files }: RecentFilesProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <FolderArchive className="w-4 h-4 text-blue-500" />
          Recent Assets
        </h4>
        <span className="text-[10px] text-slate-400 font-mono">Latest 3</span>
      </div>

      <div className="space-y-2">
        {files.map((f) => (
          <div
            key={f.id}
            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs"
          >
            <div className="flex items-center gap-2 truncate pr-2">
              <FileText className="w-4 h-4 text-blue-500 shrink-0" />
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{f.name}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono shrink-0">{f.size}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
