// src/components/municipality/EnhancedMunicipalityOS.tsx
//
// This used to always render with no props (PlatformModulesHub.tsx,
// HomePortal.tsx both call <EnhancedMunicipalityOS /> with nothing), so
// DEFAULT_MUNICIPALITY -- a pure hardcoded object naming a real city
// ("City of Johannesburg") with fabricated jobs-created/funding-
// facilitated/sector-growth numbers and a fabricated 6-month trend curve,
// no disclaimer -- was the only data anyone ever saw. Its real sibling,
// MunicipalityOS.tsx, already computes real platform-wide stats from
// businesses/fact_business_funding/fact_compliance_completed/
// fact_jobs_created (task #58 this session); this component now reads the
// same real sources for the subset of metrics that have a genuine data
// source, and drops the metrics that don't (youth/women-owned business
// counts, quarter-over-quarter % change, per-sector "growth") rather than
// show a fabricated or misleading-zero number for them.
import React, { useState, useEffect } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Briefcase, FileCheck, DollarSign, CheckSquare, BarChart3, ChevronRight, FileOutput, ClipboardList, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/db/supabase';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}

function MetricCard({ label, value, icon }: MetricCardProps) {
  return (
    <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl hover:border-slate-800 transition-all duration-300 relative overflow-hidden group">
      <div className="flex justify-between items-start gap-2">
        <div className="space-y-1.5">
          <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-wider block">{label}</span>
          <span className="text-xl font-black text-slate-100 font-mono tracking-tight block">{value}</span>
        </div>
        <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform duration-300 shrink-0">
          {icon}
        </div>
      </div>
    </div>
  );
}

interface IndustryShare {
  name: string;
  count: number;
  pct: number;
}

interface TrendPoint {
  month: string;
  newRegistrations: number;
}

export function EnhancedMunicipalityOS() {
  const [loading, setLoading] = useState(true);
  const [jobsCreated, setJobsCreated] = useState(0);
  const [businessesFormalised, setBusinessesFormalised] = useState(0);
  const [fundingFacilitated, setFundingFacilitated] = useState(0);
  const [taxCompliantCount, setTaxCompliantCount] = useState(0);
  const [totalBusinesses, setTotalBusinesses] = useState(0);
  const [industries, setIndustries] = useState<IndustryShare[]>([]);
  const [trends, setTrends] = useState<TrendPoint[]>([]);

  useEffect(() => {
    async function loadRealStats() {
      try {
        const { data: businesses } = await supabase.from('businesses').select('*');
        const list = businesses || [];
        setTotalBusinesses(list.length);

        const formal = list.filter((b: any) => {
          const reg = b.registration_number || '';
          return reg && !String(reg).startsWith('PENDING');
        });
        setBusinessesFormalised(formal.length);

        const compliant = list.filter((b: any) => b.cipc_active && b.sars_active);
        setTaxCompliantCount(compliant.length);

        const industryCounts = new Map<string, number>();
        for (const b of list) {
          const ind = b.industry || 'Unclassified';
          industryCounts.set(ind, (industryCounts.get(ind) || 0) + 1);
        }
        const industryList = [...industryCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([name, count]) => ({ name, count, pct: list.length > 0 ? Math.round((count / list.length) * 100) : 0 }));
        setIndustries(industryList);

        const monthBuckets: Record<string, number> = {};
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          monthBuckets[d.toLocaleString('en', { month: 'short' })] = 0;
        }
        for (const b of list) {
          const created = new Date(b.created_at || 0);
          const label = created.toLocaleString('en', { month: 'short' });
          if (label in monthBuckets) monthBuckets[label]++;
        }
        setTrends(Object.entries(monthBuckets).map(([month, newRegistrations]) => ({ month, newRegistrations })));

        try {
          const { data: jRecords } = await supabase.from('fact_jobs_created').select('*');
          setJobsCreated(jRecords ? jRecords.length : 0);
        } catch { setJobsCreated(0); }

        try {
          const { data: fRecords } = await supabase.from('fact_business_funding').select('*');
          const total = (fRecords || [])
            .filter((f: any) => f.status === 'approved')
            .reduce((sum: number, f: any) => sum + Number(f.amount || 0), 0);
          setFundingFacilitated(total);
        } catch { setFundingFacilitated(0); }
      } catch (err) {
        console.warn('[EnhancedMunicipalityOS] Failed to load real stats:', err);
      } finally {
        setLoading(false);
      }
    }
    loadRealStats();
  }, []);

  if (loading) {
    return (
      <div className="p-10 bg-slate-950/40 border border-slate-800/80 rounded-3xl flex items-center justify-center text-slate-400 text-xs">
        <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading real platform stats...
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-950/40 border border-slate-800/80 rounded-3xl space-y-6" id="enhanced-municipality-os-widget">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-900">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <BarChart3 size={15} />
            </div>
            <h2 className="text-sm font-black text-slate-100 font-mono uppercase tracking-wider">Platform-Wide Economic Impact</h2>
          </div>
          <p className="text-[10px] font-mono text-slate-500 uppercase mt-0.5">Real, live enterprise formalisation & growth data across all registered businesses</p>
        </div>

        <div className="flex gap-2.5">
          <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl font-mono text-xxs font-bold uppercase transition-all cursor-pointer active:scale-95">
            <FileOutput size={12} /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/30 rounded-xl font-mono text-xxs font-black uppercase transition-all cursor-pointer active:scale-95 shadow-lg shadow-indigo-950/30">
            <ClipboardList size={12} /> Generate PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Jobs Logged" value={jobsCreated} icon={<Briefcase size={14} />} />
        <MetricCard label="Entities Formalised" value={businessesFormalised} icon={<FileCheck size={14} />} />
        <MetricCard label="Funding Facilitated" value={`R${fundingFacilitated.toLocaleString()}`} icon={<DollarSign size={14} />} />
        <MetricCard label="CIPC + SARS Compliant" value={totalBusinesses > 0 ? `${Math.round((taxCompliantCount / totalBusinesses) * 100)}%` : '0%'} icon={<CheckSquare size={14} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-8 p-5 bg-slate-950/60 border border-slate-900 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-slate-400">New Registrations (Last 6 Months)</h3>
            <span className="text-[8px] font-mono font-bold bg-indigo-950/45 text-indigo-400 px-2 py-0.5 rounded border border-indigo-900/40 uppercase">Real data</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorReg" x1="0" y1="0" x2="0" y2="1">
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
                <Area name="New Registrations" type="monotone" dataKey="newRegistrations" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorReg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-5 bg-slate-950/60 border border-slate-900 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h3 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-slate-400">Top Industries by Share</h3>
            <div className="space-y-4">
              {industries.length === 0 ? (
                <p className="text-xxs text-slate-500 font-mono">No businesses registered yet.</p>
              ) : industries.map((ind) => (
                <div key={ind.name} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xxs font-mono">
                    <span className="text-slate-300">{ind.name}</span>
                    <span className="text-emerald-400 font-extrabold">{ind.pct}% ({ind.count})</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800/25">
                    <div className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${ind.pct}%` }} />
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
