import React from 'react';
import { Layers, ArrowUpRight, Clock, CheckCircle2 } from 'lucide-react';

export interface ProjectItem {
  id: number | string;
  name: string;
  budget: number;
  spent: number;
  status: 'active' | 'pending' | 'completed' | string;
}

export interface ProjectTrackerProps {
  projects: ProjectItem[];
}

export function ProjectTracker({ projects }: ProjectTrackerProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm h-full flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Active Projects</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Budget allocation & progress</p>
        </div>
        <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {projects.length} Total
        </span>
      </div>

      <div className="space-y-4">
        {projects.map((proj) => {
          const percent = proj.budget > 0 ? Math.min(100, Math.round((proj.spent / proj.budget) * 100)) : 0;
          return (
            <div key={proj.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{proj.name}</span>
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded capitalize ${
                    proj.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : proj.status === 'pending'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                  }`}
                >
                  {proj.status}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mb-1.5">
                <div
                  className={`h-full rounded-full ${
                    percent > 90 ? 'bg-rose-500' : percent > 70 ? 'bg-amber-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                <span>Spent: R{proj.spent.toLocaleString()}</span>
                <span>Budget: R{proj.budget.toLocaleString()} ({percent}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
