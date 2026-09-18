import React from 'react';
import { Filter } from 'lucide-react';

export interface TaskFiltersProps {
  filterStatus: string;
  setFilterStatus: (val: string) => void;
  filterPriority: string;
  setFilterPriority: (val: string) => void;
}

export function TaskFilters({
  filterStatus,
  setFilterStatus,
  filterPriority,
  setFilterPriority
}: TaskFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-500">
        <Filter className="w-3.5 h-3.5" />
        <span>Status:</span>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer"
        >
          <option value="all" className="dark:bg-slate-900">All</option>
          <option value="pending" className="dark:bg-slate-900">Pending</option>
          <option value="in_progress" className="dark:bg-slate-900">In Progress</option>
          <option value="completed" className="dark:bg-slate-900">Completed</option>
        </select>
      </div>

      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-500">
        <span>Priority:</span>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer"
        >
          <option value="all" className="dark:bg-slate-900">All</option>
          <option value="high" className="dark:bg-slate-900">High</option>
          <option value="medium" className="dark:bg-slate-900">Medium</option>
          <option value="low" className="dark:bg-slate-900">Low</option>
        </select>
      </div>
    </div>
  );
}
