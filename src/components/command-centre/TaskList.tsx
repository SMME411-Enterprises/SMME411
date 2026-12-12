import React from 'react';
import { CheckCircle2, Clock, Flame, Calendar, Tag, User } from 'lucide-react';

export interface TaskItem {
  id: number | string;
  title: string;
  status: string;
  priority: string;
  assignee: string;
  dueDate: string;
  category: string;
  description?: string;
}

export interface TaskListProps {
  tasks: TaskItem[];
  onToggleStatus?: (id: number | string) => void;
}

export function TaskList({ tasks, onToggleStatus }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="bg-slate-900 rounded-xl p-12 text-center border border-slate-800">
        <p className="text-sm font-semibold text-slate-300">No tasks match current filter criteria</p>
        <p className="text-xs text-slate-400 mt-1">Adjust filters or create a new task</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 divide-y divide-slate-800 shadow-sm overflow-hidden">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="p-4 hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onToggleStatus && onToggleStatus(task.id)}
              className="mt-0.5 text-slate-400 hover:text-emerald-500 transition-colors cursor-pointer"
            >
              {task.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-600 hover:border-emerald-500" />
              )}
            </button>

            <div>
              <h4
                className={`text-sm font-semibold ${
                  task.status === 'completed'
                    ? 'line-through text-slate-500'
                    : 'text-white light:text-slate-900'
                }`}
              >
                {task.title}
              </h4>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>{task.assignee}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{task.dueDate}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-medium text-slate-300">{task.category}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center pl-8 sm:pl-0">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                task.priority === 'high'
                  ? 'bg-rose-950 text-rose-300 border border-rose-800/60 light:bg-rose-50 light:text-rose-700 light:border-rose-200'
                  : task.priority === 'medium'
                  ? 'bg-amber-950 text-amber-300 border border-amber-800/60 light:bg-amber-50 light:text-amber-700 light:border-amber-200'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {task.priority}
            </span>

            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded capitalize ${
                task.status === 'completed'
                  ? 'bg-emerald-950 text-emerald-300 light:bg-emerald-50 light:text-emerald-700'
                  : task.status === 'in_progress'
                  ? 'bg-blue-950 text-blue-300 light:bg-blue-50 light:text-blue-700'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {task.status.replace('_', ' ')}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
