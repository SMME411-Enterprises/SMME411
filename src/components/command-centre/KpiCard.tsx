import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from '../ui/Card';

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
    <Card radius="xl" padding="none" className="shadow-sm p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</span>
        {icon && (
          <span className="p-2 bg-slate-800 rounded-lg text-lg flex items-center justify-center">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <span className="text-2xl font-black text-slate-100 tracking-tight">{value}</span>
        {change !== undefined && (
          <span
            className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/40 light:bg-emerald-50 light:text-emerald-600 light:border-emerald-200'
                : 'bg-rose-950/50 text-rose-400 border border-rose-800/40 light:bg-rose-50 light:text-rose-600 light:border-rose-200'
            }`}
          >
            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {isPositive ? `+${change}%` : `${change}%`}
          </span>
        )}
      </div>

      {target && (
        <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Target: <strong className="text-slate-300">{target}</strong></span>
          {typeof change === 'number' && (
            <span className="text-slate-400">vs prev quarter</span>
          )}
        </div>
      )}

      {description && (
        <p className="mt-1 text-[11px] text-slate-500">{description}</p>
      )}
    </Card>
  );
}
