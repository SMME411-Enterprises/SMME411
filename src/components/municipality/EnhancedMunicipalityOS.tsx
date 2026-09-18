import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { TrendingUp, Users, Briefcase, FileCheck, DollarSign, Award, CheckSquare, BarChart3, ChevronRight, FileOutput, ClipboardList } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  change: string;
  icon: React.ReactNode;
}

function MetricCard({ label, value, change, icon }: MetricCardProps) {
  const isPositive = change.startsWith('+');
  return (
    <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl hover:border-slate-800 transition-all duration-300 relative overflow-hidden group">
      <div className="flex justify-between items-start gap-2">
        <div className="space-y-1.5">
          <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-wider block">{label}</span>
          <span className="text-xl font-black text-white font-mono tracking-tight block">{value}</span>
        </div>
        <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform duration-300 shrink-0">
          {icon}
        </div>
      </div>
      
      <div className="mt-3.5 flex items-center gap-1.5 font-mono text-[9px] font-bold">
        <span className={`px-1.5 py-0.5 rounded ${isPositive ? 'bg-emerald-950/40 border border-emerald-900/35 text-emerald-400' : 'bg-red-950/40 border border-red-900/35 text-red-400'}`}>
          {change}
        </span>
        <span className="text-slate-500 uppercase">vs last quarter</span>
      </div>
    </div>
  );
}

interface SectorData {
  name: string;
  growth: number;
}

interface TrendPoint {
  month: string;
  formalized: number;
  jobs: number;
}

interface MunicipalityData {
  name: string;
  jobsCreated: number;
  businessesFormalised: number;
  youthBusinesses: number;
  womenOwned: number;
  fundingFacilitated: string | number;
  taxCompliant: number;
  procurementReady: number;
  sectors: SectorData[];
  trends: TrendPoint[];
}

interface EnhancedMunicipalityOSProps {
  municipality?: MunicipalityData;
}

const DEFAULT_MUNICIPALITY: MunicipalityData = {
  name: 'City of Johannesburg',
  jobsCreated: 1420,
  businessesFormalised: 382,
  youthBusinesses: 184,
  womenOwned: 145,
  fundingFacilitated: '4.8M',
  taxCompliant: 72,
  procurementReady: 64,
  sectors: [
    { name: 'Spaza Shops & Retail', growth: 78 },
    { name: 'Logistics & Delivery', growth: 62 },
    { name: 'Soweto Tourism & Food', growth: 45 },
    { name: 'Agri-processing', growth: 38 },
  ],
  trends: [
    { month: 'Jan', formalized: 20, jobs: 90 },
    { month: 'Feb', formalized: 45, jobs: 180 },
    { month: 'Mar', formalized: 90, jobs: 320 },
    { month: 'Apr', formalized: 150, jobs: 580 },
    { month: 'May', formalized: 240, jobs: 890 },
    { month: 'Jun', formalized: 382, jobs: 1420 },
  ],
};

export function EnhancedMunicipalityOS({ municipality = DEFAULT_MUNICIPALITY }: EnhancedMunicipalityOSProps) {
  return (
    <div className="p-6 bg-slate-950/40 border border-slate-850/80 rounded-3xl space-y-6" id="enhanced-municipality-os-widget">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <BarChart3 size={15} />
            </div>
            <h2 className="text-sm font-black text-white font-mono uppercase tracking-wider">{municipality.name} Economic Hub</h2>
          </div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-0.5">Local enterprise formalisation & growth surveillance portal</p>
        </div>

        <div className="flex gap-2.5">
          <button 
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 rounded-xl font-mono text-xxs font-bold uppercase transition-all cursor-pointer active:scale-95"
          >
            <FileOutput size={12} /> Export CSV
          </button>
          <button 
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/30 rounded-xl font-mono text-xxs font-black uppercase transition-all cursor-pointer active:scale-95 shadow-lg shadow-indigo-950/30"
          >
            <ClipboardList size={12} /> Generate PDF
          </button>
        </div>
      </div>

      {/* Grid: Primary KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Jobs Created" value={municipality.jobsCreated} change="+14%" icon={<Briefcase size={14} />} />
        <MetricCard label="Entities Formalised" value={municipality.businessesFormalised} change="+8%" icon={<FileCheck size={14} />} />
        <MetricCard label="Youth Enterprises" value={municipality.youthBusinesses} change="+22%" icon={<Users size={14} />} />
        <MetricCard label="Women-Owned" value={municipality.womenOwned} change="+11%" icon={<Award size={14} />} />
      </div>

      {/* Grid: Secondary Advanced Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label="Funding Facilitated" value={`R${municipality.fundingFacilitated}`} change="+31%" icon={<DollarSign size={14} />} />
        <MetricCard label="Tax Compliance Rate" value={`${municipality.taxCompliant}%`} change="+4%" icon={<CheckSquare size={14} />} />
        <MetricCard label="Procurement Readiness" value={`${municipality.procurementReady}%`} change="+9%" icon={<TrendingUp size={14} />} />
      </div>

      {/* Graphs & Sectors Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        {/* Trend Area Chart (8 Columns) */}
        <div className="lg:col-span-8 p-5 bg-slate-950/60 border border-slate-900 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-slate-400">Formalisation & Employment Curves</h3>
            <span className="text-[8px] font-mono font-bold bg-indigo-950/45 text-indigo-400 px-2 py-0.5 rounded border border-indigo-900/40 uppercase">Monthly log</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={municipality.trends} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorJobs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorFormalized" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                <XAxis dataKey="month" stroke="#475569" fontSize={9} fontFamily="JetBrains Mono" />
                <YAxis stroke="#475569" fontSize={9} fontFamily="JetBrains Mono" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#090a10', borderColor: '#1e293b', borderRadius: '12px' }}
                  labelStyle={{ fontFamily: 'JetBrains Mono', fontSize: '9px', color: '#94a3b8' }}
                  itemStyle={{ fontFamily: 'JetBrains Mono', fontSize: '9px' }}
                />
                <Area name="Jobs Logged" type="monotone" dataKey="jobs" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorJobs)" />
                <Area name="Businesses Formalised" type="monotone" dataKey="formalized" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorFormalized)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Growth by Sector Progress (4 Columns) */}
        <div className="lg:col-span-4 p-5 bg-slate-950/60 border border-slate-900 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h3 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-slate-400">Growth Velocity by Sector</h3>
            
            <div className="space-y-4">
              {municipality.sectors.map((sector) => (
                <div key={sector.name} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xxs font-mono">
                    <span className="text-slate-300">{sector.name}</span>
                    <span className="text-emerald-400 font-extrabold">+{sector.growth}%</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-850/25">
                    <div 
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${sector.growth}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 flex items-center justify-between gap-2 text-xxs font-mono">
            <span className="text-slate-500">View detailed local intelligence</span>
            <ChevronRight size={14} className="text-slate-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
