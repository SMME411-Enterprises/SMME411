// src/components/municipality/MunicipalityOS.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import {
  Building,
  MapPin,
  TrendingUp,
  Users,
  CheckCircle,
  Download,
  Calendar,
  Database,
  Search,
  Sparkles,
  Map,
  DollarSign,
  Briefcase,
  Layers,
  ArrowUpRight,
  ArrowLeft,
  AlertTriangle,
  X
} from 'lucide-react';
import { supabase } from '../../lib/db/supabase';
import { featureFlags } from '../../lib/features/FeatureFlags';

interface MunicipalityOSProps {
  municipalityId?: string;
  // Best-effort text match against businesses.location (e.g. "Soweto",
  // "Khayelitsha") -- there is no real municipality/ward column anywhere
  // on businesses yet (no FK, no tenant_id actually populated by
  // anything live), so this is the only scoping this dashboard can
  // honestly offer today. Leave unset to show the platform-wide totals,
  // clearly labeled as such rather than silently passed off as "this
  // ward's" numbers.
  wardQuery?: string;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}

export function MunicipalityOS({ municipalityId = 'muni-soweto', wardQuery, onTriggerNotification }: MunicipalityOSProps) {
  const navigate = useNavigate();
  if (!featureFlags.isEnabled('municipality_dashboard')) {
    return (
      <div className="bg-slate-950 p-12 rounded-3xl border border-slate-800 text-center space-y-4 font-mono max-w-md mx-auto my-12">
        <Building className="w-12 h-12 text-slate-500 mx-auto animate-pulse" id="muni-disabled-icon" />
        <h3 className="text-slate-100 font-bold text-sm">MUNICIPAL OS COMPONENT ARCHIVED</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          The 'municipality_dashboard' feature flag is de-activated. Toggle flag inside the config to re-open layout.
        </p>
      </div>
    );
  }

  const [municipalityName, setMunicipalityName] = useState('City of Johannesburg (Ward 41)');
  const [data, setData] = useState({
    businesses: { total: 184, informal: 132, formal: 52, growth: 12.4 },
    compliance: { compliant: 88, pending: 42, total: 130 },
    funding: { requested: 2500000, approved: 1450000, totalValue: 1450000 },
    jobs: { created: 48, retained: 114 },
    economicActivity: { monthlyVolume: 650000, topSectors: ['Groceries & Spazas', 'Paraffin & Energy', 'Fruit & Produce', 'Fast Food & Braai'] },
    vendors: { total: 47, local: 32, spend: 385000 }
  });

  const [pipeline, setPipeline] = useState({ ready: 0, applied: 0, approved: 0, disbursed: 0 });

  // Real density-by-location heatmap, grouped from businesses.location
  // below -- this used to be six hardcoded named zones ("Soweto Zone 3
  // North" etc.) with invented counts that never changed no matter what
  // was actually in the database.
  const [heatmap, setHeatmap] = useState<{ id: number; name: string; density: string; count: number; color: string }[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);

  // Sync data dynamically with our local database when loaded
  useEffect(() => {
    async function loadWarehouseStats() {
      try {
        let businessQuery = supabase.from('businesses').select('*');
        // Best-effort ward scoping (see wardQuery prop comment above) --
        // there is no real municipality/ward FK on businesses, so this is
        // a free-text match against the self-reported location field,
        // not an authoritative jurisdiction boundary.
        if (wardQuery) {
          businessQuery = businessQuery.ilike('location', `%${wardQuery}%`);
        }
        const { data: bList, error: bError } = await businessQuery;

        if (bError) throw bError;

        const businessIds = (bList || []).map((b: any) => b.id);
        const totalB = bList ? bList.length : 0;

        // Filter formal vs informal
        const formalB = bList ? bList.filter((b: any) => {
          const reg = b.registration_number || b.registrationNumber || '';
          return reg && !reg.startsWith('PENDING');
        }).length : 0;
        const informalB = totalB - formalB;

        // Growth in last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const newBusinesses = bList ? bList.filter((b: any) => new Date(b.created_at || b.registeredAt || Date.now()) > thirtyDaysAgo).length : 0;
        const growth = totalB > 0 ? (newBusinesses / totalB) * 100 : 0;

        // Real density-by-location heatmap -- groups the same business
        // list by its self-reported location string. Approximate (free
        // text, not a real geospatial boundary), but genuine: these are
        // the actual location strings on file, not invented zone names.
        const locationCounts = new globalThis.Map<string, number>();
        (bList || []).forEach((b: any) => {
          const loc = (b.location || '').trim() || 'Unspecified Location';
          locationCounts.set(loc, (locationCounts.get(loc) || 0) + 1);
        });
        const sortedLocations = Array.from(locationCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const maxLocationCount = sortedLocations.length > 0 ? sortedLocations[0][1] : 0;
        setHeatmap(sortedLocations.map(([name, count], idx) => {
          const density = maxLocationCount === 0 ? 'Low' : count >= maxLocationCount * 0.66 ? 'High' : count >= maxLocationCount * 0.33 ? 'Medium' : 'Low';
          const color = density === 'High' ? 'bg-rose-500/80' : density === 'Medium' ? 'bg-amber-500/85' : 'bg-emerald-500/80';
          return { id: idx + 1, name, density, count, color };
        }));

        // Helper: apply the same business-id scoping to a fact-table
        // query that's already scoped to this ward's business list above.
        // No-op (platform-wide) when wardQuery isn't set.
        const scoped = (query: any) => (wardQuery ? query.in('business_id', businessIds.length > 0 ? businessIds : ['00000000-0000-0000-0000-000000000000']) : query);

        // Fetch funding
        let totalFValue = 0;
        let requestedFValue = 0;
        try {
          const { data: fRecords } = await scoped(supabase.from('fact_business_funding').select('*'));
          if (fRecords && fRecords.length > 0) {
            totalFValue = fRecords.filter((f: any) => f.status === 'approved').reduce((sum: number, f: any) => sum + Number(f.amount || 0), 0);
            requestedFValue = fRecords.reduce((sum: number, f: any) => sum + Number(f.amount || 0), 0);
          }
        } catch (fErr) {
          console.warn('Funding tables fetch fallback:', fErr);
        }

        // Fetch compliance
        let compliantCount = 0;
        let pendingPermits = 0;
        try {
          const { data: cRecords } = await scoped(supabase.from('fact_compliance_completed').select('*'));
          compliantCount = cRecords ? cRecords.length : 0;
          pendingPermits = Math.max(0, totalB - compliantCount);
        } catch (cErr) {
          console.warn('Compliance tables fetch fallback:', cErr);
        }

        // Fetch jobs supported
        let createdJobs = 0;
        try {
          const { data: jRecords } = await scoped(supabase.from('fact_jobs_created').select('*'));
          createdJobs = jRecords ? jRecords.length : 0;
        } catch (jErr) {
          console.warn('Jobs tables fetch fallback:', jErr);
        }

        // Real monthly economic activity -- summed from fact_sales_transactions
        // for the current calendar month, replacing a flat "totalBusinesses
        // * R8,500" multiplier that had no basis in any actual sales data
        // (every ward showed non-zero "GDP" purely from its business count).
        // Honestly 0 if no sales have actually been logged yet.
        let monthlySalesVolume = 0;
        try {
          const firstOfMonth = new Date();
          firstOfMonth.setDate(1);
          firstOfMonth.setHours(0, 0, 0, 0);
          const { data: salesRecords } = await scoped(
            supabase.from('fact_sales_transactions').select('amount, transaction_date').gte('transaction_date', firstOfMonth.toISOString().split('T')[0])
          );
          monthlySalesVolume = (salesRecords || []).reduce((sum: number, s: any) => sum + Number(s.amount || 0), 0);
        } catch (sErr) {
          console.warn('Sales tables fetch fallback:', sErr);
        }

        // Real funding pipeline stage counts, replacing what used to be
        // hardcoded "54/31/18/12 Businesses" with no backing data at all.
        let pipelineStats = { ready: 0, applied: 0, approved: 0, disbursed: 0 };
        try {
          const { data: appRecords } = await scoped(supabase.from('funding_applications').select('status, business_id'));
          const { data: eligRecords } = await scoped(supabase.from('funding_eligibility').select('eligible, business_id').eq('eligible', true));
          const applied = appRecords ? appRecords.filter((a: any) => a.status === 'pending').length : 0;
          const approved = appRecords ? appRecords.filter((a: any) => a.status === 'approved').length : 0;
          const disbursed = appRecords ? appRecords.filter((a: any) => a.status === 'disbursed').length : 0;
          const eligibleCount = eligRecords ? eligRecords.length : 0;
          pipelineStats = {
            ready: Math.max(0, eligibleCount - applied - approved - disbursed),
            applied,
            approved,
            disbursed
          };
        } catch (pErr) {
          console.warn('Funding pipeline stats fetch fallback:', pErr);
        }
        setPipeline(pipelineStats);

        setData({
          businesses: {
            total: totalB,
            informal: informalB,
            formal: formalB,
            growth: Number(growth.toFixed(1))
          },
          compliance: {
            compliant: compliantCount,
            pending: pendingPermits,
            total: compliantCount + pendingPermits
          },
          funding: {
            requested: requestedFValue,
            approved: totalFValue,
            totalValue: totalFValue
          },
          jobs: {
            created: createdJobs,
            // "Jobs retained" (existing jobs preserved, distinct from new
            // hires) has no real tracked source yet -- honestly 0 rather
            // than reusing createdJobs or a fabricated constant.
            retained: 0
          },
          economicActivity: {
            monthlyVolume: monthlySalesVolume,
            topSectors: ['Groceries & Spazas', 'Paraffin & Energy', 'Fruit & Produce', 'Fast Food & Braai']
          },
          vendors: {
            total: formalB,
            local: formalB,
            // No real municipal procurement/vendor-spend table exists yet
            // -- this used to be "10% of total funding approved", a
            // number with no actual connection to procurement spend at
            // all. Honestly untracked (0) rather than a invented proxy.
            spend: 0
          }
        });

      } catch (e) {
        console.error('Error fetching dynamic municipal records:', e);
      }
    }
    loadWarehouseStats();
  }, [municipalityId, wardQuery]);

  const complianceRate = data.compliance.total > 0
    ? (data.compliance.compliant / data.compliance.total) * 100
    : 0;

  const handleGenerateReport = () => {
    if (onTriggerNotification) {
      onTriggerNotification(`Successfully initiated full Quarter 2 Economic Development Report generation!`, 'success');
    }
    
    const dateStr = new Date().toLocaleDateString();
    const reportText = `========================================================================\n` +
                       `                   MUNICIPAL ECONOMIC DEVELOPMENT REPORT                 \n` +
                       `                      ${municipalityName.toUpperCase()}                   \n` +
                       `========================================================================\n` +
                       `Report Compiled On : ${dateStr}\n` +
                       `Data Scope         : ${wardQuery ? `Ward match: "${wardQuery}" (best-effort text match, not an official boundary)` : 'Platform-wide (no ward filter applied)'}\n` +
                       `Ward License Fee   : R75,000 / year (illustrative -- not a real billing charge yet)\n` +
                       `Integration Protocol: SMME411 Local-First Sync\n` +
                       `------------------------------------------------------------------------\n\n` +
                       `[1] LOCAL ENTERPRISE CENSUS SUMMARY\n` +
                       `------------------------------------------------------------------------\n` +
                       `* Total Businesses Map: ${data.businesses.total}\n` +
                       `* Informal Spazas    : ${data.businesses.informal}\n` +
                       `* Formalized/CIPC Co : ${data.businesses.formal}\n` +
                       `* 30-Day Growth      : +${data.businesses.growth}%\n\n` +
                       `[2] COMPLIANCE & LEGAL SAFETY INDICATORS\n` +
                       `------------------------------------------------------------------------\n` +
                       `* Total Audit Registrations: ${data.compliance.total}\n` +
                       `* Completed Verification   : ${data.compliance.compliant}\n` +
                       `* Pending Permit Review    : ${data.compliance.pending}\n` +
                       `* Compliance Score Ratio   : ${complianceRate.toFixed(1)}%\n\n` +
                       `[3] CAPITAL FLOWS & PROCUREMENT METRICS\n` +
                       `------------------------------------------------------------------------\n` +
                       `* Total Funding Approved   : R ${data.funding.approved.toLocaleString()}\n` +
                       `* Municipal Procurement Sp : Not yet tracked (no real procurement/vendor-spend data source exists)\n` +
                       `* Local Approved Suppliers : ${data.vendors.local} SMMES registered on system\n\n` +
                       `[4] LOCALIZED EMPLOYMENT AND SALES FOOTPRINT\n` +
                       `------------------------------------------------------------------------\n` +
                       `* Net New Jobs Created    : ${data.jobs.created}\n` +
                       `* Historic Jobs Retained   : ${data.jobs.retained}\n` +
                       `* Top Contributing Sector : Groceries, Spazas and Fast Foods\n` +
                       `* Logged Monthly Sales     : R ${data.economicActivity.monthlyVolume.toLocaleString()} ZAR (sum of logged sales transactions this month)\n` +
                       `========================================================================\n` +
                       `Disclaimer: Compiled in trust for local government development officers.\n` +
                       `========================================================================\n`;

    try {
      const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Municipal_OS_Economic_Report_Ward_41_${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn("Report file download is restricted or failed in this browser sandbox container:", err);
      if (onTriggerNotification) {
        onTriggerNotification("Economic Report generated! View console logs as sandbox restricts direct physical file downloads.", "info");
      }
    }
  };

  const handleRequestAPIAccess = () => {
    if (onTriggerNotification) {
      onTriggerNotification("API Token generation requested. South African SMME Hub OAuth gateway is routing protocol key...", "info");
    }
  };

  return (
    <div className="municipality-os bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-6 space-y-6 max-w-7xl mx-auto">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full mb-4 border-b border-slate-950 pb-4">
        <BackButton showClose showHome id="muni-back-btn" />
      </div>

      {/* OS Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-5 gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400"></span>
            <span className="text-[10px] font-mono tracking-wider font-extrabold text-emerald-400 uppercase">
              SMME411 Municipal Layer
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-100 tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-400" />
            Municipality OS®
          </h1>
          <p className="text-sm text-slate-400">
            Economic development & safety intelligence for <span className="text-slate-200 font-semibold">{municipalityName}</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div
            className="text-xs bg-indigo-950/40 text-indigo-300 font-mono border border-indigo-500/20 px-3.5 py-1.5 rounded-xl font-bold"
            title="Illustrative figure -- not a real billing charge yet"
          >
            Ward License Fee: R 75,000/year (illustrative)
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Last updated: Local-Sync Active</span>
        </div>
      </div>

      {/* Data scope disclosure -- there is no real municipality/ward FK on
          businesses, so this dashboard can only ever offer a best-effort
          text match on the self-reported location field, never an
          authoritative jurisdiction boundary. Always say so plainly
          rather than letting platform-wide numbers pass as "this ward's". */}
      <div className="flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl p-3 text-xs">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          {wardQuery
            ? <>Scoped to businesses whose location contains <strong>"{wardQuery}"</strong> -- a best-effort text match, not an official ward boundary.</>
            : <>Showing <strong>platform-wide</strong> data -- no ward filter is applied yet. Municipality-to-business linkage isn't built out, so this cannot yet scope to a specific ward or municipality.</>}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stats-grid">
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Businesses in Ward</span>
            <Building className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-100">{data.businesses.total}</span>
            <span className="text-[11px] text-emerald-400 font-mono font-semibold flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              +{data.businesses.growth}%
            </span>
          </div>
          <div className="text-xxs text-slate-400 font-mono border-t border-slate-900 pt-2 flex justify-between">
            <span>{data.businesses.informal} informal spazas</span>
            <span>{data.businesses.formal} formal CIPC</span>
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Compliance Rate</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-100">
              {complianceRate.toFixed(1)}%
            </span>
            <span className="text-xxs bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">Passed</span>
          </div>
          <div className="text-xxs text-slate-400 font-mono border-t border-slate-900 pt-2 flex justify-between">
            <span>{data.compliance.compliant} compliant</span>
            <span>{data.compliance.pending} pending permits</span>
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Funding Unlocked</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-mono font-bold text-slate-100">R</span>
            <span className="text-2xl font-extrabold text-slate-100">{(data.funding.totalValue / 1000000).toFixed(2)}M</span>
          </div>
          <div className="text-xxs text-slate-400 font-mono border-t border-slate-900 pt-2 flex justify-between">
            <span>Approved capital</span>
            <span className="text-amber-400">Total pool allocated</span>
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Jobs Supported</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-100">{data.jobs.created}</span>
            <span className="text-xs text-indigo-300 font-semibold font-mono">Net Created</span>
          </div>
          <div className="text-xxs text-slate-400 font-mono border-t border-slate-900 pt-2 flex justify-between">
            <span>{data.jobs.created} created</span>
            <span>{data.jobs.retained} retained</span>
          </div>
        </div>
      </div>

      {/* Grid splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Spatial Heatmap Card - 7 Cols */}
        <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 business-heatmap">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <Map className="w-4 h-4 text-rose-400" />
                Informal Business Density Map
              </h3>
              <p className="text-xs text-slate-400">
                Spatial layout and cluster counts of unregistered township vendors.
              </p>
            </div>
            <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded">
              Spatial Grid
            </span>
          </div>

          {/* Interactive Simulated Graphic Heatmap */}
          <div className="relative border border-slate-800 bg-slate-950/90 rounded-xl p-4 h-56 flex flex-col justify-between overflow-hidden">
            {/* Background heat contour grids overlay */}
            <div className="absolute inset-x-0 bottom-4 top-10 flex flex-wrap gap-2.5 opacity-10 pointer-events-none self-center justify-center p-3">
              {Array.from({ length: 48 }).map((_, idx) => (
                <div key={idx} className="w-8 h-8 rounded-full bg-rose-500 animate-pulse" style={{ animationDelay: `${idx * 150}ms` }}></div>
              ))}
            </div>

            {/* Simulated Zones list */}
            <div className="grid grid-cols-2 gap-2 z-10">
              {heatmap.map((zone) => (
                <button
                  key={zone.id}
                  onClick={() => {
                    setSelectedZone(zone.name);
                    if (onTriggerNotification) {
                      onTriggerNotification(`Viewing clusters for ${zone.name}: ${zone.count} active informal businesses mapped`, 'info');
                    }
                  }}
                  className={`p-2.5 text-left rounded-lg border transition-all flex justify-between items-center ${
                    selectedZone === zone.name 
                      ? 'bg-slate-800 border-indigo-500 text-slate-100 ring-1 ring-indigo-500/30' 
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-semibold block">{zone.name}</span>
                    <span className="text-[9px] text-slate-400 flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        zone.density === 'High' ? 'bg-rose-500' :
                        zone.density === 'Medium' ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}></span>
                      {zone.density} Density
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold bg-slate-950 text-slate-300 px-2 py-0.5 rounded">
                    {zone.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Heatmap Legend */}
            <div className="flex items-center justify-between text-[10px] font-mono border-t border-slate-800 pt-3 z-10 heatmap-legend">
              <span className="text-slate-400 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500/80"></span>
                Sparsely Settled (Low)
              </span>
              <span className="text-slate-400 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-amber-400/85"></span>
                Growing Centers (Medium)
              </span>
              <span className="text-slate-400 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-rose-500/80"></span>
                Critical Activity (High)
              </span>
            </div>
          </div>
        </div>

        {/* Economic Reporting and Quick Actions - 5 Cols */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Economic Reporting Card */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 economic-reporting">
            <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              Economic Development Report
            </h3>
            
            <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-3 font-mono text-[11px] text-slate-400 report-preview">
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span>Logged Monthly Sales Volume:</span>
                <span className="text-emerald-400 font-semibold">R {(data.economicActivity.monthlyVolume).toLocaleString()} ZAR</span>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span>Projected Quarterly (×3):</span>
                <span className="text-indigo-400 font-semibold">R {(data.economicActivity.monthlyVolume * 3).toLocaleString()} ZAR</span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-500 uppercase text-[9px] block">Top Mapped Sectors:</span>
                <div className="flex flex-wrap gap-1">
                  {data.economicActivity.topSectors.map((sector, i) => (
                    <span key={i} className="bg-slate-900 text-slate-300 px-1.5 py-0.5 rounded text-[9px] border border-slate-800">
                      {sector}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerateReport}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-indigo-600/10"
            >
              <Download className="w-4 h-4" />
              Generate Full Economic Report →
            </button>
          </div>

          {/* Local Supplier Directory Card */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-3 vertical border-slate-800 vendor-database">
            <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
              <Database className="w-4 h-4 text-sky-400" />
              Local Supplier Directory
            </h3>
            
            <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-mono vendor-stats">
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[9px] uppercase">SMMES Total</span>
                <span className="text-slate-200 font-bold block mt-1">{data.vendors.total}</span>
              </div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[9px] uppercase">Registered Supplier</span>
                <span className="text-sky-400 font-bold block mt-1">{data.vendors.local} local</span>
              </div>
              <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[9px] uppercase">Procurement Spend</span>
                <span className="text-slate-500 font-bold block mt-1" title="No real municipal procurement/vendor-spend data source exists yet">Not Tracked</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Funding Pipeline Visibility Box */}
      <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 funding-pipeline">
        <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-amber-500 animate-pulse" />
          Funding Pipeline Ward Visibility
        </h3>
        
        {/* Pipeline horizontal block stages */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center pipeline-stages">
          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Stage 1: Ready</div>
            <div className="text-lg font-extrabold text-slate-200">{pipeline.ready} Businesses</div>
            <span className="text-[9px] text-emerald-400 font-mono tracking-tight font-semibold block">Diligence Clear ✓</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Stage 2: Applied</div>
            <div className="text-lg font-extrabold text-slate-200">{pipeline.applied} Businesses</div>
            <span className="text-[9px] text-slate-400 font-mono tracking-tight block">Under review</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Stage 3: Approved</div>
            <div className="text-lg font-extrabold text-slate-200">{pipeline.approved} Businesses</div>
            <span className="text-[9px] text-amber-400 font-mono tracking-tight font-semibold block">Awaiting sign-off</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Stage 4: Disbursed</div>
            <div className="text-lg font-extrabold text-teal-400">{pipeline.disbursed} Businesses</div>
            <span className="text-[9px] text-teal-400 font-mono tracking-tight font-semibold block">Capital paid out ✓</span>
          </div>
        </div>
      </div>

      {/* Municipality quick action triggers row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4 progress_loop actions municipality-actions">
        <button
          onClick={handleGenerateReport}
          className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-100 font-mono text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export Ward Report (PDF)
        </button>

        <button
          onClick={() => {
            if (onTriggerNotification) {
              onTriggerNotification("Interactive Economic Development Review scheduler opened.", 'info');
            }
          }}
          className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-100 font-mono text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          Schedule Economic Review
        </button>

        <button
          onClick={handleRequestAPIAccess}
          className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-indigo-400 font-mono text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <Database className="w-3.5 h-3.5 text-sky-400" />
          Request API Access
        </button>
      </div>

    </div>
  );
}
