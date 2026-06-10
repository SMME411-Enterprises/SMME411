// src/components/scalability/AutomationRate.tsx

import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  UserCheck, 
  HelpCircle, 
  CheckCircle2, 
  Sparkles, 
  Compass, 
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ZoneCaptainNetwork } from '../../lib/scalability/ZoneCaptainNetwork';

export function AutomationRate() {
  const [metrics, setMetrics] = useState({
    ticketsAutomated: 87,
    onboardingAutomated: 92,
    scoreUpdatesAutomatic: 100,
    humanInterventionRate: 13
  });

  const [capacity, setCapacity] = useState({
    currentCapacity: 200,
    maxCapacity: 400,
    requiredCaptains: 25
  });

  const [recruitStats, setRecruitStats] = useState<any[]>([]);
  const [isRecruiting, setIsRecruiting] = useState(false);

  const mockTimeline = [
    { name: 'Jan', automated: 70, tickets: 400 },
    { name: 'Feb', automated: 74, tickets: 550 },
    { name: 'Mar', automated: 81, tickets: 680 },
    { name: 'Apr', automated: 85, tickets: 740 },
    { name: 'May', automated: 87, tickets: 820 },
    { name: 'Jun', automated: 89, tickets: 910 }
  ];

  const zcNetwork = new ZoneCaptainNetwork();

  useEffect(() => {
    loadCapacity();
  }, []);

  const loadCapacity = async () => {
    const cap = await zcNetwork.calculateCapacity();
    setCapacity(cap);
  };

  const handleTriggerRecruitment = async () => {
    setIsRecruiting(true);
    // Simulating delay for WhatsApp dispatch alerts
    setTimeout(async () => {
      const topRecruits = await zcNetwork.autoRecruitCaptains();
      setRecruitStats(topRecruits);
      setIsRecruiting(false);
      await loadCapacity();
    }, 1200);
  };

  return (
    <div className="space-y-6 pt-2" id="automation-scalability-dashboard">
      
      {/* HEADER BLOCK */}
      <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-extrabold text-white text-sm flex items-center gap-2">
            <Cpu className="w-4.5 h-4.5 text-indigo-400" />
            Automation & Capacity Scalability Hub
          </h2>
          <p className="text-xxs text-slate-400 mt-0.5">Franchise-style automated self-onboarding and localized Zone Captain agent logistics</p>
        </div>
        <button
          onClick={handleTriggerRecruitment}
          disabled={isRecruiting}
          className={`px-3.5 py-1.5 rounded-xl font-bold text-xxs font-mono uppercase tracking-wider border transition-all ${
            isRecruiting 
              ? 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-505 text-white border-indigo-700 shadow-md transform hover:-translate-y-0.5 active:translate-y-0'
          }`}
        >
          {isRecruiting ? 'AI Dispatching Comms...' : 'Auto-Recruit Zone Captains ⚡'}
        </button>
      </div>

      {/* AUTOMATION CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Ticket Automation */}
        <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl flex flex-col justify-between space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Self-Service Ratio</span>
              <strong className="text-sm font-black text-white font-mono block mt-1">{metrics.ticketsAutomated}%</strong>
            </div>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-950/20 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase font-mono">
              Optimized
            </span>
          </div>
          <div>
            <span className="text-xxs text-slate-400">Tickets Solved Automatically</span>
            <div className="w-full bg-slate-900 rounded-full h-1.5 mt-1.5">
              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${metrics.ticketsAutomated}%` }} />
            </div>
          </div>
          <span className="text-[9px] text-slate-500 block">AI WhatsApp bot pre-triages 87% of simple queries</span>
        </div>

        {/* Onboarding Automation */}
        <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl flex flex-col justify-between space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Merchant Setup Onboarding</span>
              <strong className="text-sm font-black text-white font-mono block mt-1">{metrics.onboardingAutomated}%</strong>
            </div>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-950/20 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase font-mono">
              SLA Locked
            </span>
          </div>
          <div>
            <span className="text-xxs text-slate-400">Onboarding Completed Automatically</span>
            <div className="w-full bg-slate-900 rounded-full h-1.5 mt-1.5">
              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${metrics.onboardingAutomated}%` }} />
            </div>
          </div>
          <span className="text-[9px] text-slate-500 block">Traders auto-register CIPC and permits over WhatsApp</span>
        </div>

        {/* Human Intervention Rate */}
        <div className="bg-gradient-to-br from-indigo-950/30 to-slate-950 p-4 border border-indigo-950/35 rounded-2xl flex flex-col justify-between space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] text-slate-300 block uppercase font-mono tracking-widest">Escalation Overhead</span>
              <strong className="text-sm font-black text-indigo-300 font-mono block mt-1">{metrics.humanInterventionRate}%</strong>
            </div>
            <span className="bg-indigo-500/10 text-indigo-305 border border-indigo-950/20 px-2 py-0.5 rounded-full text-[8px] font-black uppercase font-mono">
              World Class
            </span>
          </div>
          <div>
            <span className="text-xxs text-slate-300">Human Intervention Rate</span>
            <div className="w-full bg-indigo-900/60 rounded-full h-1.5 mt-1.5">
              <div className="bg-indigo-400 h-1.5 rounded-full" style={{ width: `${metrics.humanInterventionRate}%` }} />
            </div>
          </div>
          <p className="text-[9px] text-slate-400">
            Industry Average: <strong>30-40%</strong>. Trader OS reduces human touch requirement to 13%!
          </p>
        </div>
      </div>

      {/* CAPACITY & NETWORK LOGISTICS SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Recruitment Alerts Stream */}
        <div className="lg:col-span-4 bg-slate-950 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[9px] text-indigo-400 font-extrabold uppercase tracking-widest font-mono block">Recruitment Pipeline logs</span>
            <h3 className="text-xxs font-black text-slate-300 uppercase tracking-widest font-mono mt-1">Zone Captain Enlistment Status</h3>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[145px] space-y-1.5 pr-1 text-sans text-xxs">
            {recruitStats.length === 0 ? (
              <div className="text-center text-slate-500 py-6 italic font-mono">
                No recruiter dispatches logged. Click "Auto-Recruit Zone Captains" to run simulation.
              </div>
            ) : (
              recruitStats.map((r, idx) => (
                <div key={idx} className="p-2 bg-indigo-950/30 border border-indigo-900/20 rounded-lg flex items-center justify-between text-[11px]">
                  <div>
                    <strong className="text-white block">{r.name}</strong>
                    <span className="text-[9px] text-slate-400 font-mono">{r.territory}</span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-emerald-400 block font-bold">R {r.earnings} est.</span>
                    <span className="text-[8px] uppercase px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-black">{r.tier}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-2 bg-slate-900/60 border border-slate-850 rounded-lg text-[8.5px] text-slate-500 font-sans leading-relaxed">
            *Recruit logs track eligible trader profiles possessing high-scores and stable sales channels, automatically inviting them over SMS/WhatsApp campaigns.
          </div>
        </div>

        {/* Chart (8 cols) */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between min-h-[250px] space-y-4">
          <div className="flex justify-between items-center pb-1">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Operational Lead Capacity Scaling Forecast
              </span>
              <p className="text-[10px] text-slate-500 font-sans mt-0.5">Tracking automated self-service capacity relative to underwritten merchants</p>
            </div>
            
            <div className="flex gap-4 text-right font-mono text-[10px]">
              <div>
                <span className="text-slate-500 text-[8px] block uppercase font-mono">Zone Capacity</span>
                <strong className="text-white block">200 stores</strong>
              </div>
              <div className="border-l border-slate-850 pl-4">
                <span className="text-slate-500 text-[8px] block uppercase font-mono">Max Capacity</span>
                <strong className="text-emerald-400 block">400 stores</strong>
              </div>
              <div className="border-l border-slate-850 pl-4">
                <span className="text-slate-500 text-[8px] block uppercase font-mono">Captains Required</span>
                <strong className="text-indigo-400 block">{capacity.requiredCaptains} captains</strong>
              </div>
            </div>
          </div>

          <div className="h-[150px] w-full font-mono text-[9px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockTimeline} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAuto" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#101826" />
                <XAxis dataKey="name" stroke="#4b5563" />
                <YAxis stroke="#4b5563" unit="%" />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                <Area type="monotone" dataKey="automated" name="Automation Rate" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorAuto)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
}
export default AutomationRate;
