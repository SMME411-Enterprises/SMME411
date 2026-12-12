// src/components/scalability/AutomationRate.tsx

import React, { useState } from 'react';
import { Cpu, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

// The Zone Captain recruitment section this component used to drive
// (capacity card, "Auto-Recruit Zone Captains" button, recruitment
// pipeline log) called src/lib/captain/ZoneCaptainNetwork.ts, which has
// been removed: no zone_captains table exists in any migration, and that
// module fabricated a commission formula that defaulted to a made-up
// number "to look rich", claimed money was disbursed when it never was,
// and seeded fake ledger transactions. The automation-rate metrics below
// (ticket/onboarding automation %, human intervention rate, and the
// monthly trend chart) are illustrative sample figures, not yet computed
// from real automation logs (agent_operations_log) -- labeled as such
// rather than presented as live operational data.
export function AutomationRate() {
  const [metrics] = useState({
    ticketsAutomated: 87,
    onboardingAutomated: 92,
    scoreUpdatesAutomatic: 100,
    humanInterventionRate: 13
  });

  const mockTimeline = [
    { name: 'Jan', automated: 70, tickets: 400 },
    { name: 'Feb', automated: 74, tickets: 550 },
    { name: 'Mar', automated: 81, tickets: 680 },
    { name: 'Apr', automated: 85, tickets: 740 },
    { name: 'May', automated: 87, tickets: 820 },
    { name: 'Jun', automated: 89, tickets: 910 }
  ];

  return (
    <div className="space-y-6 pt-2" id="automation-scalability-dashboard">

      {/* HEADER BLOCK */}
      <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-extrabold text-slate-100 text-sm flex items-center gap-2">
            <Cpu className="w-4.5 h-4.5 text-indigo-400" />
            Automation & Capacity Scalability Hub
          </h2>
          <p className="text-xxs text-slate-400 mt-0.5">Illustrative sample metrics -- not yet computed from real automation logs</p>
        </div>
      </div>

      {/* AUTOMATION CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Ticket Automation */}
        <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Self-Service Ratio</span>
              <strong className="text-sm font-black text-slate-100 font-mono block mt-1">{metrics.ticketsAutomated}%</strong>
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
        <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Merchant Setup Onboarding</span>
              <strong className="text-sm font-black text-slate-100 font-mono block mt-1">{metrics.onboardingAutomated}%</strong>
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
            <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-950/20 px-2 py-0.5 rounded-full text-[8px] font-black uppercase font-mono">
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

      {/* TREND CHART */}
      <div className="grid grid-cols-1 gap-5">
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between min-h-[250px] space-y-4">
          <div className="flex justify-between items-center pb-1">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Automation Rate Trend (Illustrative)
              </span>
              <p className="text-[10px] text-slate-500 font-sans mt-0.5">Sample monthly trend -- not yet computed from real automation logs</p>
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
