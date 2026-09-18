// src/components/agent/PerformanceDashboard.tsx
import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  UserCheck,
  MapPin,
  Calendar,
  Award,
  Target,
  Clock,
  Download,
  Filter,
  BarChart3,
  Zap,
  CheckCircle2,
  Users,
  Compass,
  FileSpreadsheet,
  PieChart as PieIcon,
  Trash2,
  AlertTriangle,
  Database,
  RefreshCw
} from 'lucide-react';
import { offlineFirstEngine, SuperAppOffline } from '../../lib/offline-first';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Cell
} from 'recharts';
import { GeographicComplianceHeatmap, ZoneComplianceData } from './GeographicComplianceHeatmap';
import { OfflineSyncD3Chart } from './OfflineSyncD3Chart';
import { SyncQueueReduction30DayChart } from './SyncQueueReduction30DayChart';
import { ShiftProductivityCard } from './ShiftProductivityCard';


export interface PerformanceMetric {
  date: string;
  day: string;
  visits: number;
  onboardings: number;
  targetVisits: number;
  targetOnboardings: number;
  conversionRate: number;
}

export interface WeeklyPerformanceData {
  week: string;
  visits: number;
  onboardings: number;
  conversionRate: number;
  territory: string;
}

interface PerformanceDashboardProps {
  territory?: string;
  agentName?: string;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

export function PerformanceDashboard({
  territory = 'Soweto',
  agentName = 'Officer Gugulethu',
  onTriggerNotification
}: PerformanceDashboardProps) {
  const [timeframe, setTimeframe] = useState<'this_week' | 'last_week' | 'this_month'>('this_week');
  const [activeChartTab, setActiveChartTab] = useState<'daily' | 'weekly' | 'conversion'>('daily');
  const [queueRecords, setQueueRecords] = useState<any[]>([]);
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncFilterTab, setSyncFilterTab] = useState<'all' | 'synced' | 'pending' | 'failed'>('all');

  const refreshQueue = () => {
    try {
      setQueueRecords(offlineFirstEngine.getQueue());
    } catch (e) {
      console.warn('Failed to load queue in PerformanceDashboard:', e);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await SuperAppOffline.syncNow({ force: true });
      refreshQueue();
      if (onTriggerNotification) {
        onTriggerNotification(
          `Manual sync executed via SuperAppOffline! ${res.syncedCount} items synced, ${res.failedCount} failed retries.`,
          res.failedCount > 0 ? 'alert' : 'success'
        );
      }
    } catch (err: any) {
      console.error('SuperAppOffline.syncNow execution error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    refreshQueue();
    window.addEventListener('offline_queue_updated', refreshQueue);
    return () => {
      window.removeEventListener('offline_queue_updated', refreshQueue);
    };
  }, []);

  // Sample Daily Activity Dataset
  const dailyData: PerformanceMetric[] = [
    { date: '2026-07-20', day: 'Mon', visits: 28, onboardings: 14, targetVisits: 25, targetOnboardings: 12, conversionRate: 50 },
    { date: '2026-07-21', day: 'Tue', visits: 34, onboardings: 19, targetVisits: 30, targetOnboardings: 15, conversionRate: 55.8 },
    { date: '2026-07-22', day: 'Wed', visits: 22, onboardings: 12, targetVisits: 25, targetOnboardings: 12, conversionRate: 54.5 },
    { date: '2026-07-23', day: 'Thu', visits: 38, onboardings: 24, targetVisits: 30, targetOnboardings: 15, conversionRate: 63.1 },
    { date: '2026-07-24', day: 'Fri', visits: 42, onboardings: 27, targetVisits: 35, targetOnboardings: 18, conversionRate: 64.2 },
    { date: '2026-07-25', day: 'Sat', visits: 31, onboardings: 18, targetVisits: 25, targetOnboardings: 12, conversionRate: 58.0 },
    { date: '2026-07-26', day: 'Sun', visits: 18, onboardings: 10, targetVisits: 15, targetOnboardings: 8, conversionRate: 55.5 }
  ];

  // Weekly Activity Trend Dataset
  const weeklyData: WeeklyPerformanceData[] = [
    { week: 'Week 1 (Jul 1-7)', visits: 145, onboardings: 78, conversionRate: 53.7, territory: 'Soweto Central' },
    { week: 'Week 2 (Jul 8-14)', visits: 168, onboardings: 92, conversionRate: 54.7, territory: 'Soweto East' },
    { week: 'Week 3 (Jul 15-21)', visits: 184, onboardings: 108, conversionRate: 58.6, territory: 'Soweto West' },
    { week: 'Week 4 (Jul 22-28)', visits: 213, onboardings: 124, conversionRate: 58.2, territory: 'Soweto Central' },
  ];

  // Territory Breakdown
  const territoryData = [
    { name: 'Soweto Central', visits: 82, onboardings: 48, rate: '58.5%' },
    { name: 'Diepkloof', visits: 64, onboardings: 36, rate: '56.2%' },
    { name: 'Orlando East', visits: 42, onboardings: 26, rate: '61.9%' },
    { name: 'Meadowlands', visits: 25, onboardings: 14, rate: '56.0%' },
  ];

  // Calculated Metrics
  const totalVisits = dailyData.reduce((acc, curr) => acc + curr.visits, 0);
  const totalOnboardings = dailyData.reduce((acc, curr) => acc + curr.onboardings, 0);
  const avgConversionRate = (totalOnboardings / totalVisits * 100).toFixed(1);
  const targetAchievement = Math.round((totalVisits / dailyData.reduce((acc, curr) => acc + curr.targetVisits, 0)) * 100);

  const handleExportPerformanceCSV = () => {
    const headers = ['Date', 'Day', 'Visits', 'Target Visits', 'Successful Onboardings', 'Target Onboardings', 'Conversion Rate (%)'];
    const rows = dailyData.map(d => [
      d.date,
      d.day,
      d.visits,
      d.targetVisits,
      d.onboardings,
      d.targetOnboardings,
      `${d.conversionRate}%`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `field_agent_performance_report_${timeframe}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (onTriggerNotification) {
      onTriggerNotification("Field agent performance data exported to CSV!", "success");
    }
  };

  return (
    <div className="performance-dashboard bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-6 font-mono text-slate-100 shadow-xl">
      
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-950/80 border border-indigo-800/60 rounded-xl text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white tracking-wide uppercase flex items-center gap-2">
                Field Agent Performance Dashboard
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-800/60 text-emerald-400 font-bold">
                  ACTIVE SHIFT METRICS
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                Real-time tracking of merchant visit volume, spaza onboardings, conversion efficiency, and territory coverage.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setTimeframe('this_week')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                timeframe === 'this_week' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => setTimeframe('last_week')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                timeframe === 'last_week' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Last Week
            </button>
            <button
              onClick={() => setTimeframe('this_month')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                timeframe === 'this_month' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              This Month
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportPerformanceCSV}
            className="px-3.5 py-2 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-emerald-400 hover:text-emerald-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        
        {/* Card 1: Total Visits */}
        <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-1.5">
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-black tracking-wider">
            <span>TOTAL VISITS</span>
            <Compass className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-white flex items-baseline gap-2">
            <span>{totalVisits}</span>
            <span className="text-xs font-semibold text-emerald-400">+{targetAchievement}% Target</span>
          </div>
          <div className="text-[10px] text-slate-500 font-sans">
            Target: {dailyData.reduce((acc, curr) => acc + curr.targetVisits, 0)} field visits
          </div>
        </div>

        {/* Card 2: Successful Onboardings */}
        <div className="bg-slate-950 p-4 border border-emerald-900/40 rounded-xl space-y-1.5">
          <div className="flex justify-between items-center text-[10px] text-emerald-400 uppercase font-black tracking-wider">
            <span>SUCCESSFUL ONBOARDINGS</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 flex items-baseline gap-2">
            <span>{totalOnboardings}</span>
            <span className="text-xs font-semibold text-slate-400">Spaza Shops</span>
          </div>
          <div className="text-[10px] text-slate-500 font-sans">
            Fully verified with CIPC & Popia
          </div>
        </div>

        {/* Card 3: Conversion Rate */}
        <div className="bg-slate-950 p-4 border border-indigo-900/40 rounded-xl space-y-1.5">
          <div className="flex justify-between items-center text-[10px] text-indigo-300 uppercase font-black tracking-wider">
            <span>CONVERSION EFFICIENCY</span>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-indigo-300 flex items-baseline gap-2">
            <span>{avgConversionRate}%</span>
            <span className="text-xs font-semibold text-emerald-400">High Yield</span>
          </div>
          <div className="text-[10px] text-slate-500 font-sans">
            Visits converted to registered merchants
          </div>
        </div>

        {/* Card 4: Territory Focus */}
        <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-1.5">
          <div className="flex justify-between items-center text-[10px] text-amber-400 uppercase font-black tracking-wider">
            <span>PRIMARY TERRITORY</span>
            <MapPin className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-lg font-black text-white truncate">
            {territory}
          </div>
          <div className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
            <Award className="w-3 h-3 text-amber-400 shrink-0" />
            <span>Top Hub: Soweto Central</span>
          </div>
        </div>

      </div>

      {/* SHIFT PRODUCTIVITY & GEOGRAPHIC COVERAGE CARD */}
      <ShiftProductivityCard 
        territory={territory} 
        agentName={agentName} 
        onTriggerNotification={onTriggerNotification} 
      />

      {/* D3 Geographic Compliance Heatmap Section */}
      <GeographicComplianceHeatmap 
        territoryName={territory} 
        onSelectZone={(zone: ZoneComplianceData) => {
          if (onTriggerNotification) {
            onTriggerNotification(`Inspecting ${zone.name}: ${zone.complianceDensity}% ELITE compliance density`, "info");
          }
        }}
      />

      {/* D3 Offline Queue Sync Success Rate Visualizer Component */}
      <OfflineSyncD3Chart onTriggerNotification={onTriggerNotification} />

      {/* 30-Day Daily Sync Queue Length Reduction Trend Visualization */}
      <SyncQueueReduction30DayChart onTriggerNotification={onTriggerNotification} />

      {/* Main Interactive Recharts Section */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-4">
        
        {/* Chart Selector Tabs */}
        <div className="flex items-center justify-between border-b border-slate-850 pb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wide">
              Activity Visualizer
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveChartTab('daily')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                activeChartTab === 'daily'
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800'
              }`}
            >
              Daily Visits vs Onboardings
            </button>
            <button
              onClick={() => setActiveChartTab('weekly')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                activeChartTab === 'weekly'
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800'
              }`}
            >
              Weekly Trend
            </button>
            <button
              onClick={() => setActiveChartTab('conversion')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                activeChartTab === 'conversion'
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800'
              }`}
            >
              Conversion Curve
            </button>
          </div>
        </div>

        {/* Render Chart Based on Tab */}
        <div className="h-[280px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {activeChartTab === 'daily' ? (
              <BarChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px', color: '#f8fafc' }}
                  itemStyle={{ color: '#cbd5e1' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="visits" name="Merchant Visits" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="onboardings" name="Successful Onboardings" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : activeChartTab === 'weekly' ? (
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorOnboardings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="week" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px', color: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="visits" name="Total Field Visits" stroke="#818cf8" fillOpacity={1} fill="url(#colorVisits)" />
                <Area type="monotone" dataKey="onboardings" name="Onboarded Spaza Merchants" stroke="#34d399" fillOpacity={1} fill="url(#colorOnboardings)" />
              </AreaChart>
            ) : (
              <LineChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} unit="%" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px', color: '#f8fafc' }}
                  formatter={(value: any) => [`${value}%`, 'Conversion Rate']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Line type="monotone" dataKey="conversionRate" name="Conversion Efficiency Rate (%)" stroke="#f59e0b" strokeWidth={3} dot={{ r: 5, fill: '#f59e0b' }} activeDot={{ r: 8 }} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Visual Card: Onboarded Businesses by Territory Area (Pie Chart) */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-850 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-950/80 border border-indigo-800/60 rounded-xl text-indigo-400">
              <PieIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wide flex items-center gap-2">
                Onboarded Businesses by Territory Area
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 border border-indigo-800/60 text-indigo-300 font-bold">
                  PIE CHART DISTRIBUTION
                </span>
              </h4>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                Proportional distribution of verified SMME registrations across assigned municipal catchment zones.
              </p>
            </div>
          </div>
          <div className="text-right font-mono hidden sm:block">
            <span className="text-xs text-slate-400 block">Total Onboarded</span>
            <span className="text-lg font-black text-emerald-400">{totalOnboardings} SMMEs</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Recharts Pie Chart Container */}
          <div className="lg:col-span-7 h-[260px] w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Soweto Central', value: 48, percentage: 38.7, color: '#6366f1' },
                    { name: 'Diepkloof', value: 36, percentage: 29.0, color: '#10b981' },
                    { name: 'Orlando East', value: 26, percentage: 21.0, color: '#f59e0b' },
                    { name: 'Meadowlands', value: 14, percentage: 11.3, color: '#ec4899' },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={5}
                  dataKey="value"
                  nameKey="name"
                  animationDuration={800}
                >
                  {[
                    { color: '#6366f1' },
                    { color: '#10b981' },
                    { color: '#f59e0b' },
                    { color: '#ec4899' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={3} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                  }}
                  formatter={(val: any, name: any, props: any) => [
                    `${val} Businesses (${props.payload.percentage}%)`,
                    name
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center donut overlay text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-white">{totalOnboardings}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">SMMEs</span>
            </div>
          </div>

          {/* Legend and Zone Statistics */}
          <div className="lg:col-span-5 space-y-2.5">
            <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              Territory Share Breakdown
            </h5>
            <div className="space-y-2">
              {[
                { name: 'Soweto Central', value: 48, percentage: 38.7, color: '#6366f1' },
                { name: 'Diepkloof', value: 36, percentage: 29.0, color: '#10b981' },
                { name: 'Orlando East', value: 26, percentage: 21.0, color: '#f59e0b' },
                { name: 'Meadowlands', value: 14, percentage: 11.3, color: '#ec4899' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-bold text-slate-200 truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs shrink-0">
                    <span className="text-slate-100 font-extrabold">{item.value}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-950 text-slate-400 border border-slate-800">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Territory Breakdown Table */}
      <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-850 pb-2.5">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            Territory Activity Breakdown
          </span>
          <span className="text-[10px] text-slate-400">Agent: {agentName}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {territoryData.map((t, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 p-3 rounded-lg space-y-1">
              <div className="text-xs font-extrabold text-white">{t.name}</div>
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Visits: <strong className="text-slate-200">{t.visits}</strong></span>
                <span>Onboarded: <strong className="text-emerald-400">{t.onboardings}</strong></span>
              </div>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800 mt-1">
                <div className="bg-emerald-500 h-full" style={{ width: t.rate }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Offline Queue Record Rows & Maintenance Table with Dedicated Delete Button & Manual Sync */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-850 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-950/80 border border-rose-800/60 rounded-xl text-rose-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wide flex items-center gap-2 font-mono">
                Offline Sync Queue Management
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-indigo-300 font-bold">
                  DATABASE ROWS ({queueRecords.length})
                </span>
              </h4>
              <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                Manage cached transaction payloads, review sync statuses, filter diagnostic records, and trigger manual synchronization via SuperAppOffline.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Sync Now Button invoking SuperAppOffline.syncNow() */}
            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncing}
              className={`px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-950 ${
                isSyncing ? 'opacity-75 cursor-not-allowed' : ''
              }`}
              title="Manually trigger SuperAppOffline.syncNow() engine execution"
            >
              <Zap className={`w-3.5 h-3.5 text-emerald-200 ${isSyncing ? 'animate-bounce' : ''}`} />
              <span>{isSyncing ? 'Syncing Now...' : 'Sync Now'}</span>
            </button>

            <button
              type="button"
              onClick={refreshQueue}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-mono rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Refresh Queue</span>
            </button>
          </div>
        </div>

        {/* Tab-based UI Filter for Sync Diagnostic Panel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-850 font-mono text-xs">
          {[
            { id: 'all', label: 'All Records', count: queueRecords.length },
            { id: 'synced', label: 'Synced', count: queueRecords.filter(i => i.synced).length },
            { id: 'pending', label: 'Pending', count: queueRecords.filter(i => !i.synced && !i.failed).length },
            { id: 'failed', label: 'Failed', count: queueRecords.filter(i => i.failed).length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSyncFilterTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                syncFilterTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                syncFilterTab === tab.id ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-800 text-slate-300'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {queueRecords.length === 0 ? (
          <div className="py-8 text-center text-slate-500 font-mono text-xs border border-dashed border-slate-850 rounded-xl bg-slate-900/30">
            No active queue records found in offline database cache.
          </div>
        ) : (
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {queueRecords
              .filter(item => {
                if (syncFilterTab === 'synced') return item.synced;
                if (syncFilterTab === 'pending') return !item.synced && !item.failed;
                if (syncFilterTab === 'failed') return item.failed;
                return true;
              })
              .map((item) => (
              <div
                key={item.id}
                className="p-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl flex items-center justify-between gap-3 transition-colors font-mono text-xs"
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white truncate max-w-[220px]">
                      {item.data?.businessName || item.data?.product || item.id}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-950 border border-indigo-800/60 text-indigo-300 uppercase font-bold">
                      {item.action || 'TRANSACTION'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-3">
                    <span>ID: <strong className="text-slate-300">{item.id}</strong></span>
                    <span>Time: <strong className="text-slate-400">{new Date(item.timestamp).toLocaleTimeString()}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {item.synced ? (
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-950/60 border border-emerald-500/50 text-emerald-400 rounded-full uppercase tracking-wider">
                      ✓ Synced
                    </span>
                  ) : item.failed ? (
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-rose-950/60 border border-rose-500/50 text-rose-400 rounded-full uppercase tracking-wider animate-pulse">
                      ⚠️ Failed
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-amber-950/60 border border-amber-500/50 text-amber-400 rounded-full uppercase tracking-wider">
                      ⏳ Pending
                    </span>
                  )}

                  {/* Dedicated Delete Button */}
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="px-2.5 py-1 bg-rose-950/40 hover:bg-rose-900/80 border border-rose-800/50 hover:border-rose-500 text-rose-400 hover:text-rose-200 font-mono text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    title="Delete record from offline queue database"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal for Deleting Queue Record in Performance Dashboard */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 font-mono">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 bg-rose-950 border border-rose-800 rounded-xl text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wide">
                  Confirm Delete Queue Record
                </h3>
                <p className="text-[11px] text-slate-400 font-sans">
                  Performance Dashboard Database Purge
                </p>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Record ID:</span>
                <strong className="text-indigo-400">{itemToDelete.id}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Action:</span>
                <strong className="text-slate-200 uppercase">{itemToDelete.action}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Business / Title:</span>
                <strong className="text-white truncate max-w-[200px]">
                  {itemToDelete.data?.businessName || itemToDelete.data?.product || itemToDelete.id}
                </strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Status:</span>
                <strong className={itemToDelete.synced ? 'text-emerald-400' : itemToDelete.failed ? 'text-rose-400' : 'text-amber-400'}>
                  {itemToDelete.synced ? 'Synced' : itemToDelete.failed ? 'Failed' : 'Pending'}
                </strong>
              </div>
            </div>

            <div className="bg-rose-950/20 border border-rose-900/40 p-3 rounded-xl text-xs text-rose-300 font-sans leading-relaxed">
              ⚠️ Are you sure you want to permanently delete this pending/failed queue item from the local database?
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  offlineFirstEngine.removeQueueItem(itemToDelete.id);
                  refreshQueue();
                  if (onTriggerNotification) {
                    onTriggerNotification(`Deleted record ${itemToDelete.id} from offline database.`, 'info');
                  }
                  setItemToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold rounded-xl transition-all cursor-pointer shadow-lg shadow-rose-600/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Record</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default PerformanceDashboard;
