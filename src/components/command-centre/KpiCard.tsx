import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export interface KpiCardProps {
  title: string;
  value: string | number;
  target?: string | number;
  change?: number;
  icon?: React.ReactNode | string;
  description?: string;
}

export function KpiCard({ title, value, target, change, icon, description }: KpiCardProps) {
  const isPositive = (change ?? 0) >= 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</span>
        {icon && (
          <span className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-lg flex items-center justify-center">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{value}</span>
        {change !== undefined && (
          <span
            className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40'
            }`}
          >
            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {isPositive ? `+${change}%` : `${change}%`}
          </span>
        )}
      </div>

      {target && (
        <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Target: <strong className="text-slate-700 dark:text-slate-300">{target}</strong></span>
          {typeof change === 'number' && (
            <span className="text-slate-400">vs prev quarter</span>
          )}
        </div>
      )}

      {description && (
        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{description}</p>
      )}
    </div>
  );
}
