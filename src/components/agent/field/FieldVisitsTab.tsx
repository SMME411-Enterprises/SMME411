// src/components/agent/field/FieldVisitsTab.tsx
import React, { Suspense } from 'react';
import { Navigation, Download, RefreshCw, FileText } from 'lucide-react';
import { 
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

const PreShiftChecklist = React.lazy(() => import('../PreShiftChecklist').then(m => ({ default: m.PreShiftChecklist })));
const InteractiveVisitsMap = React.lazy(() => import('../InteractiveVisitsMap').then(m => ({ default: m.InteractiveVisitsMap })));
const ShiftSummaryDashboard = React.lazy(() => import('../ShiftSummaryDashboard').then(m => ({ default: m.ShiftSummaryDashboard })));

function LazyModuleFallback({ name }: { name: string }) {
  return (
    <div className="p-8 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col items-center justify-center space-y-3 font-mono text-xs my-4">
      <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
      <span className="text-slate-300 font-bold">Mounting {name}...</span>
      <span className="text-[10px] text-slate-500">Loading module chunk</span>
    </div>
  );
}

export interface FieldVisitsTabProps {
  agentName?: string;
  area?: string;
  currentGps?: { latitude: number; longitude: number; accuracy: number; status: 'acquiring' | 'locked' | 'fallback' };
  isAcquiringGps?: boolean;
  refreshAgentGps?: (selectedArea?: string) => void;
  shiftStarted: boolean;
  totalWeeklyCompleted: number;
  totalWeeklyTarget: number;
  weeklyProgressData: any[];
  visits: any[];
  onboardedSpazas: any[];
  handleToggleVisit: (id: any) => void;
  isGenerating: boolean;
  syncStep: string;
  handleDownloadReport: () => void;
  checklist: any;
  setChecklist: React.Dispatch<React.SetStateAction<any>>;
  scannedBadge: any;
  setScannedBadge: React.Dispatch<React.SetStateAction<any>>;
  setIsNfcModalOpen: (open: boolean) => void;
  setNfcState: (state: any) => void;
  setNfcProgress: (progress: number) => void;
  setNfcLog: (log: any) => void;
  setShiftStarted: (started: boolean) => void;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}

export function FieldVisitsTab({
  agentName = 'Field Agent',
  area,
  currentGps,
  isAcquiringGps,
  refreshAgentGps,
  shiftStarted,
  totalWeeklyCompleted,
  totalWeeklyTarget,
  weeklyProgressData,
  visits,
  onboardedSpazas,
  handleToggleVisit,
  isGenerating,
  syncStep,
  handleDownloadReport,
  checklist,
  setChecklist,
  scannedBadge,
  setScannedBadge,
  setIsNfcModalOpen,
  setNfcState,
  setNfcProgress,
  setNfcLog,
  setShiftStarted,
  onTriggerNotification
}: FieldVisitsTabProps) {
  if (!shiftStarted) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 py-4">
        <Suspense fallback={<LazyModuleFallback name="Pre-Shift Inspection Checklist" />}>
          <PreShiftChecklist
            checklist={checklist}
            setChecklist={setChecklist}
            scannedBadge={scannedBadge}
            setScannedBadge={setScannedBadge}
            setIsNfcModalOpen={setIsNfcModalOpen}
            setNfcState={setNfcState}
            setNfcProgress={setNfcProgress}
            setNfcLog={setNfcLog}
            setShiftStarted={setShiftStarted}
            onTriggerNotification={onTriggerNotification}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
        <span>🎯 Target Visits Today</span>
        <span>Online Map Synchronization ready</span>
      </div>

      {/* Visual Visit Progress Chart (using Recharts) */}
      <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3">
        <div className="flex justify-between items-center">
          <div>
            <h4 className="text-xs font-mono font-semibold text-slate-200 uppercase tracking-wider">
              {agentName} - Performance Analytics
            </h4>
            <p className="text-[10px] text-slate-400 font-mono">
              Weekly Visit Targets vs. Real-Time Completed Progress
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded">
              {Math.round((totalWeeklyCompleted / totalWeeklyTarget) * 100)}% Target Met
            </span>
          </div>
        </div>

        {/* Chart visualization */}
        <div className="w-full h-44 -ml-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyProgressData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#64748b" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#64748b" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.4} vertical={false} />
              <XAxis dataKey="day" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', borderRadius: '8px' }}
                labelStyle={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '10px' }}
                itemStyle={{ color: '#f8fafc', fontSize: '10px', padding: '1px 0' }}
              />
              <Area type="monotone" name="Completed" dataKey="completed" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorCompleted)" />
              <Area type="monotone" name="Weekly Target" dataKey="target" stroke="#64748b" strokeWidth={1} strokeDasharray="3 3" fillOpacity={1} fill="url(#colorTarget)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-900">
          <span>Completed: <strong className="text-emerald-400">{totalWeeklyCompleted}</strong> visits</span>
          <span>Weekly Target: <strong className="text-slate-300">{totalWeeklyTarget}</strong> visits</span>
        </div>
      </div>

      {/* Daily Shift Summary D3 Dashboard Component */}
      <Suspense fallback={<LazyModuleFallback name="Shift Summary Dashboard" />}>
        <ShiftSummaryDashboard
          visits={visits}
          onboardedSpazas={onboardedSpazas}
          agentName={agentName}
        />
      </Suspense>

      {/* Interactive GPS/GIS Spaza Map HUD */}
      <Suspense fallback={<LazyModuleFallback name="Interactive Territory Map" />}>
        <InteractiveVisitsMap
          visits={visits}
          onToggleVisit={handleToggleVisit}
          agentName={agentName}
          area={area}
          currentGps={currentGps}
          isAcquiringGps={isAcquiringGps}
          refreshAgentGps={refreshAgentGps}
        />
      </Suspense>

      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {visits.map(v => (
          <div key={v.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${v.status === 'visited' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                <h4 className="font-semibold text-sm text-slate-200">{v.name}</h4>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Navigation className="w-3 h-3 text-emerald-400 inline" />
                {v.location} ({v.distance})
              </p>
              <p className="text-[11px] font-mono text-indigo-400 bg-indigo-950/30 border border-indigo-900/50 px-2 py-0.5 rounded-md inline-block mt-1">
                📦 Pool recommendation: {v.recommendedStock}
              </p>
            </div>
            <button
              onClick={() => handleToggleVisit(v.id)}
              className={`px-3 py-1.5 text-xs font-mono rounded ${
                v.status === 'visited' 
                  ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' 
                  : 'bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300'
              }`}
            >
              {v.status === 'visited' ? 'Undo Check' : 'Check Visit'}
            </button>
          </div>
        ))}
      </div>

      {/* Daily Report Generator Card */}
      <div className="mt-6 border-t border-slate-800 pt-6">
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                Daily Ambassador Shift Report
              </h4>
              <p className="text-xs text-slate-400">
                Generate and fetch encrypted compliance manifest of your territory visits and new shop registrations.
              </p>
            </div>
            <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded">
              Offline Sync Enabled
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center text-xs font-mono">
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-900">
              <span className="text-slate-500 block text-[10px] uppercase">Visits Completed</span>
              <span className="text-emerald-400 font-bold font-sans text-base">
                {visits.filter(v => v.status === 'visited').length} / {visits.length}
              </span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-900">
              <span className="text-slate-500 block text-[10px] uppercase">New Onboardings</span>
              <span className="text-emerald-400 font-bold font-sans text-base">
                {onboardedSpazas.length}
              </span>
            </div>
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-900 col-span-2 sm:col-span-1">
              <span className="text-slate-500 block text-[10px] uppercase">Ref Bounty Est.</span>
              <span className="text-slate-500 font-bold font-sans text-base">
                Not Live Yet
              </span>
            </div>
          </div>

          {isGenerating && (
            <div className="bg-emerald-950/20 border border-emerald-900/50 p-4 rounded-xl space-y-3 animate-pulse">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-emerald-400 flex items-center gap-2 font-bold select-none">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  {syncStep === 'extracting' && 'Extracting secure database records...'}
                  {syncStep === 'compiling' && 'Compiling cryptographic daily summary...'}
                  {syncStep === 'signing' && 'Signing compliance report card...'}
                </span>
                <span className="text-emerald-400 text-[10px] font-bold">
                  {syncStep === 'extracting' && '30%'}
                  {syncStep === 'compiling' && '65%'}
                  {syncStep === 'signing' && '95%'}
                </span>
              </div>
              <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-1.5 rounded-full transition-all duration-700 ease-out"
                  style={{ 
                    width: syncStep === 'extracting' ? '30%' : syncStep === 'compiling' ? '65%' : syncStep === 'signing' ? '95%' : '0%' 
                  }}
                ></div>
              </div>
            </div>
          )}

          {!isGenerating && (
            <button
              onClick={handleDownloadReport}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-colors text-slate-200 hover:text-emerald-300 font-semibold text-xs font-mono rounded-xl flex items-center justify-center gap-2 shadow-sm"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              Compile & Download Summary Manifest
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
