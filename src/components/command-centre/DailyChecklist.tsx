import React, { useState } from 'react';
import { CheckSquare, Square, CheckCircle2, Plus, X } from 'lucide-react';

export interface ChecklistItem {
  id: number;
  label: string;
  completed: boolean;
}

export interface DailyChecklistProps {
  items: ChecklistItem[];
  onToggle: (id: number) => void;
  completedCount: number;
  onAdd?: (label: string) => void;
  onRemove?: (id: number) => void;
}

export function DailyChecklist({ items, onToggle, completedCount, onAdd, onRemove }: DailyChecklistProps) {
  const [newLabel, setNewLabel] = useState('');
  const percent = Math.round((completedCount / (items.length || 1)) * 100);

  const submitNewItem = () => {
    const label = newLabel.trim();
    if (!label || !onAdd) return;
    onAdd(label);
    setNewLabel('');
  };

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

      {items.length === 0 && (
        <p className="text-xs text-slate-400 italic mb-3">No checklist items yet -- add one below.</p>
      )}

      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
              item.completed
                ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40 text-slate-400 dark:text-slate-500'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60 text-slate-800 dark:text-slate-200 hover:border-blue-300'
            }`}
          >
            <div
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
              className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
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
            {onRemove && (
              <button
                type="button"
                aria-label={`Remove ${item.label}`}
                onClick={() => onRemove(item.id)}
                className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {onAdd && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitNewItem();
              }
            }}
            placeholder="Add a task for today..."
            className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
          <button
            type="button"
            onClick={submitNewItem}
            className="p-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white shrink-0 cursor-pointer"
            aria-label="Add checklist item"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
