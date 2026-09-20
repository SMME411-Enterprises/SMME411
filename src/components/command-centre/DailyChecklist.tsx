import React from 'react';
import { CheckSquare, Square, CheckCircle2 } from 'lucide-react';

export interface ChecklistItem {
  id: number;
  label: string;
  completed: boolean;
}

export interface DailyChecklistProps {
  items: ChecklistItem[];
  onToggle: (id: number) => void;
  completedCount: number;
}

export function DailyChecklist({ items, onToggle, completedCount }: DailyChecklistProps) {
  const percent = Math.round((completedCount / (items.length || 1)) * 100);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-emerald-500" />
          Pre-Shift & Operations Checklist
        </h3>
        <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
          {completedCount}/{items.length} Done ({percent}%)
        </span>
      </div>

      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mb-4">
        <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${percent}%` }} />
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            role="checkbox"
            aria-checked={item.completed}
            tabIndex={0}
            onClick={() => onToggle(item.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggle(item.id);
              }
            }}
            className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
              item.completed
                ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40 text-slate-400 dark:text-slate-500'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60 text-slate-800 dark:text-slate-200 hover:border-blue-300'
            }`}
          >
            {item.completed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <Square className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <span className={`text-xs font-semibold ${item.completed ? 'line-through' : ''}`}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
