// src/components/agent/SyncQueueReduction30DayChart.tsx
import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar
} from 'recharts';
import { TrendingDown, CheckCircle2, RefreshCw, Zap, ArrowDownRight } from 'lucide-react';

export interface DailyQueueReductionPoint {
  date: string;
  dayLabel: string;
  initialQueueLength: number;
  syncedReduction: number;
  remainingQueueLength: number;
  reductionPercentage: number;
}

interface Props {
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

export const SyncQueueReduction30DayChart: React.FC<Props> = ({ onTriggerNotification }) => {
  // Generate 30 days of daily sync queue length reduction data
  const data: DailyQueueReductionPoint[] = useMemo(() => {
    const points: DailyQueueReductionPoint[] = [];
    const now = new Date();
    
    // Simulate 30 days showing progressive reduction in pending offline queue items
    let currentQueue = 120; // Starting 30 days ago
    
    for (let i = 29; i >= 0; i--) {
      const dateObj = new Date(now.getTime() - i * 24 * 3600 * 1000);
      const date = dateObj.toISOString().split('T')[0];
      const dayLabel = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
      
      // Daily incoming items vs processed sync items
      const newIncoming = Math.floor(Math.random() * 8 + 2);
      const syncedProcessed = Math.floor(Math.random() * 12 + 6);
      
      const initialQueue = currentQueue;
      currentQueue = Math.max(2, currentQueue + newIncoming - syncedProcessed);
      const reduction = Math.max(0, initialQueue - currentQueue);
      const pct = initialQueue > 0 ? Math.round((reduction / initialQueue) * 100) : 100;

      points.push({
        date,
        dayLabel,
        initialQueueLength: initialQueue,
        syncedReduction: syncedProcessed,
        remainingQueueLength: currentQueue,
        reductionPercentage: pct
      });
    }
    return points;
  }, []);

  const totalReduction30Days = useMemo(() => {
    if (data.length === 0) return 0;
    const first = data[0].initialQueueLength;
    const last = data[data.length - 1].remainingQueueLength;
    return Math.max(0, first - last);
  }, [data]);

  const avgDailyReduction = useMemo(() => {
    const totalProcessed = data.reduce((acc, d) => acc + d.syncedReduction, 0);
    return (totalProcessed / 30).toFixed(1);
  }, [data]);

  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-950/80 border border-emerald-800/60 rounded-xl text-emerald-400">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wide flex items-center gap-2 font-mono">
              30-Day Daily Sync Queue Length Reduction
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-800/60 text-emerald-300 font-bold">
                QUEUE DRAIN TREND
              </span>
            </h4>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              Daily reduction velocity of pending offline sync items over the last 30 days.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono shrink-0">
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Drain</span>
            <span className="text-sm font-extrabold text-emerald-400 flex items-center gap-1">
              <ArrowDownRight className="w-4 h-4 text-emerald-400" />
              -{totalReduction30Days} items
            </span>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Avg Daily Processed</span>
            <span className="text-sm font-extrabold text-indigo-400">{avgDailyReduction}/day</span>
          </div>
        </div>
      </div>

      {/* Recharts Area & Bar Chart */}
      <div className="h-[280px] w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorQueueRemaining" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorReduction" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.7} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="dayLabel" stroke="#64748b" tick={{ fontSize: 10 }} />
            <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: '#334155',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#f8fafc',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
              }}
              formatter={(val: any, name: any) => [
                `${val} items`,
                name === 'remainingQueueLength'
                  ? 'Remaining Queue Length'
                  : 'Daily Synced Items (Queue Reduction)'
              ]}
              labelFormatter={(lbl: any) => `Date: ${lbl}`}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
            <Area
              type="monotone"
              dataKey="remainingQueueLength"
              name="Remaining Pending Queue Length"
              stroke="#818cf8"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorQueueRemaining)"
            />
            <Area
              type="monotone"
              dataKey="syncedReduction"
              name="Daily Synced Items (Queue Reduction)"
              stroke="#34d399"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorReduction)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SyncQueueReduction30DayChart;
