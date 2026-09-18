import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

export interface PredictionChartProps {
  title: string;
  data: Record<string, number>;
  format: 'currency' | 'number' | 'percentage';
  color?: string;
}

export function PredictionChart({ title, data, format, color = '#4F46E5' }: PredictionChartProps) {
  const chartData = Object.entries(data || {}).map(([quarter, val]) => ({
    quarter: quarter.toUpperCase(),
    value: val
  }));

  const formatValue = (val: number) => {
    if (format === 'currency') return `R${val.toLocaleString()}`;
    if (format === 'percentage') return `${val}%`;
    return val.toString();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h3>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
          2026 AI Model
        </span>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
            <XAxis dataKey="quarter" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              tickFormatter={(v) => (format === 'currency' ? `${(v / 1000).toFixed(0)}k` : v)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                borderRadius: '0.75rem',
                color: '#f8fafc',
                fontSize: '12px'
              }}
              formatter={(value: any) => [formatValue(Number(value)), title]}
            />
            <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
        <span>Q4 Target: <strong className="text-slate-800 dark:text-slate-200">{formatValue(chartData[chartData.length - 1]?.value || 0)}</strong></span>
        <span>Confidence: 94.2%</span>
      </div>
    </div>
  );
}

export interface ScenarioButtonProps {
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
  color?: 'green' | 'blue' | 'red' | string;
}

export function ScenarioButton({ label, active, onClick, color = 'blue' }: ScenarioButtonProps) {
  const colorMap = {
    green: active
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700 shadow-sm'
      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800',
    blue: active
      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-400 dark:border-blue-700 shadow-sm'
      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800',
    red: active
      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-400 dark:border-rose-700 shadow-sm'
      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
  };

  const selectedClass = colorMap[color as keyof typeof colorMap] || colorMap.blue;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${selectedClass}`}
    >
      {label}
    </button>
  );
}

export interface ScenarioPlannerProps {
  scenario: string;
  predictions: any;
}

export function ScenarioPlanner({ scenario, predictions }: ScenarioPlannerProps) {
  const scenarioNames: Record<string, { label: string; desc: string; risk: string }> = {
    best: {
      label: 'Optimistic Scenario (Fast Adoption)',
      desc: 'Assumes rapid partnership rollout with municipalities and high WhatsApp onboarding conversion.',
      risk: 'Low macro disruption, requires aggressive field agent recruitment.'
    },
    most_likely: {
      label: 'Base Case Scenario (Expected Growth)',
      desc: 'Balances standard enterprise adoption with quarterly funding tranches and regular spaza onboarding.',
      risk: 'Predictable trajectory, standard working capital requirements.'
    },
    worst: {
      label: 'Conservative / Defensive Scenario',
      desc: 'Models regulatory slowdowns or payment gateway downtime with strict budget conservation.',
      risk: 'Tight margins, prioritize cash preservation and essential core services.'
    }
  };

  const current = scenarioNames[scenario] || scenarioNames.most_likely;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2 flex items-center gap-2">
        <span>🔮</span> Strategic Scenario Assessment: {current.label}
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">{current.desc}</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Risk Profile</span>
          <p className="text-slate-500 dark:text-slate-400">{current.risk}</p>
        </div>
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Key Growth Levers</span>
          <p className="text-slate-500 dark:text-slate-400">Kazang VAS top-ups, B-BBEE corporate scorecards, SEFA grants.</p>
        </div>
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Recommended Action</span>
          <p className="text-slate-500 dark:text-slate-400">Scale verified supplier network and activate automated invoice tracking.</p>
        </div>
      </div>
    </div>
  );
}
