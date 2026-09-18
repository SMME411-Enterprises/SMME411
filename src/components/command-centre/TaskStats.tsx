import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, ListTodo, Flame } from 'lucide-react';

export interface TaskStatsData {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  highPriority: number;
}

export interface TaskStatsProps {
  stats: TaskStatsData;
}

export function TaskStats({ stats }: TaskStatsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Total Tasks</span>
          <ListTodo className="w-4 h-4 text-blue-500" />
        </div>
        <span className="text-xl font-bold text-slate-900 dark:text-white mt-1 block">{stats.total}</span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Pending</span>
          <Clock className="w-4 h-4 text-amber-500" />
        </div>
        <span className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1 block">{stats.pending}</span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">In Progress</span>
          <Clock className="w-4 h-4 text-blue-500" />
        </div>
        <span className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1 block">{stats.inProgress}</span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Completed</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 block">{stats.completed}</span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">High Priority</span>
          <Flame className="w-4 h-4 text-rose-500" />
        </div>
        <span className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1 block">{stats.highPriority}</span>
      </div>
    </div>
  );
}
