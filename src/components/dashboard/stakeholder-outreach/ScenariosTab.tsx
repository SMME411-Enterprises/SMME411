// src/components/dashboard/stakeholder-outreach/ScenariosTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- see CrmTab.tsx for context.
// Scenario simulation itself mutates parent state (leads/logs via
// setTimeout-staged log entries), so onSimulateScenario stays in the
// parent; this only renders the static visual diagram + the tail of
// the real logs state.
import React from 'react';
import { Play, Check } from 'lucide-react';
import { StatusBadge } from '../../ui/StatusBadge';

interface ScenariosTabProps {
  activeScenarioId: string;
  onSimulateScenario: (scenarioId: string) => void;
  logs: string[];
}

const SCENARIOS = [
  { id: 'scenario-1', name: 'Scenario 1: Onboard SMMEs', desc: 'Runs on new SMME signup: Scores, routes to Zone Captain and sends WhatsApp.' },
  { id: 'scenario-2', name: 'Scenario 2: Supplier Funnel', desc: 'Prepares personalized B2B CEO pitch and files in supplier review pipeline.' },
  { id: 'scenario-3', name: 'Scenario 3: Nurture Captains', desc: 'Triggers when user trust score is high. Delivers 8-day WhatsApp sequence.' },
  { id: 'scenario-4', name: 'Scenario 4: Investor Updates', desc: 'Monthly cron pulls GMV logs from Postgres and emails markdown reports.' },
  { id: 'scenario-5', name: 'Scenario 5: Partner Promotion', desc: 'Co-marketing webhooks proposing banking widgets to active partners.' }
];

export function ScenariosTab({ activeScenarioId, onSimulateScenario, logs }: ScenariosTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

      {/* FLOW SELECTION */}
      <div className="lg:col-span-5 space-y-3">
        <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">Core Integration Scenarios</span>

        {SCENARIOS.map((scen) => (
          <div
            key={scen.id}
            className={`p-4 rounded-xl border transition-all relative group text-left ${
              activeScenarioId === scen.id
                ? 'bg-slate-950 border-emerald-500/50 shadow-md'
                : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
            }`}
          >
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="text-white text-xs font-extrabold block">{scen.name}</span>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-normal pr-12">{scen.desc}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSimulateScenario(scen.id)}
              className="mt-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[9px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
            >
              <Play className="w-3 h-3 fill-current" /> Trigger Scenario
            </button>
          </div>
        ))}
      </div>

      {/* SIMULATION VISUAL DIAGRAM & PIPELINE */}
      <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 text-left">
        <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
          <h4 className="font-extrabold text-white text-sm">Make.com Live Sandbox Canvas</h4>
          <StatusBadge tone="success" size="xs" label="SUBSCRIBER ACTIVE" className="animate-pulse" />
        </div>

        {activeScenarioId === 'scenario-1' && (
          <div className="space-y-4">
            <span className="text-xxs text-indigo-400 font-mono font-bold block uppercase bg-indigo-500/10 px-2 py-1 rounded inline-block">Trigger Module: Supabase INSERTS on users</span>
            <p className="text-xs text-slate-300">Provides immediate multi-step routing on new informal trader signups:</p>

            {/* FLOW BLOCKS VISUAL DIAGRAM */}
            <div className="space-y-2.5 font-mono text-xxs">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center gap-3">
                <div className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center font-black text-[9px] text-white">1</div>
                <div>
                  <span className="text-emerald-400 font-bold block">Webhook Receiver</span>
                  <span className="text-slate-500 block">Payload: stakeholder_id, location, cell info</span>
                </div>
              </div>

              <div className="w-0.5 h-3 bg-slate-700 ml-5" />

              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center gap-3">
                <div className="w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center font-black text-[9px] text-white">2</div>
                <div>
                  <span className="text-indigo-400 font-bold block">Run Agency-In-A-BOX Qualifier</span>
                  <span className="text-slate-500 block">Calculates lead score & predicts monthly savings index.</span>
                </div>
              </div>

              <div className="w-0.5 h-3 bg-slate-700 ml-5" />

              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center gap-3">
                <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center font-black text-[9px] text-white">3</div>
                <div>
                  <span className="text-purple-400 font-bold block">Router Branch Block</span>
                  <span className="text-slate-500">If Score &gt; 70 → Assign Top Ward Captain • If Score &lt; 40 → Send basic SMS digest.</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeScenarioId === 'scenario-2' && (
          <div className="space-y-4">
            <span className="text-xxs text-indigo-400 font-mono font-bold block uppercase bg-indigo-500/10 px-2 py-1 rounded inline-block">Trigger: New Supplier Prospect Entry</span>

            <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <span className="text-teal-400 block font-bold font-mono text-xxs">AUTOMATED WORKFLOW CHECKLIST:</span>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Run B2B strategy analyst pitch prompts (Version A, B, and C).</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Log customized draft payloads inside Supabase <code>outreach_queue</code>.</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Schedule automated Mail dispatch interval constraints (e.g. CEO today, VP sales in 3 days).</span>
              </div>
            </div>
          </div>
        )}

        {activeScenarioId === 'scenario-3' && (
          <div className="space-y-4 font-sans text-xs">
            <span className="text-xxs text-indigo-400 font-mono font-bold block uppercase bg-indigo-500/10 px-2 py-1 rounded inline-block">Trigger: Leaderboard order value limits exceeded</span>
            <p className="text-slate-300">We recruit our best-performing spaza buyers to act as local Ward Captains. Saves massive marketing costs by mobilizing localized street networks:</p>
            <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-2">
              <span className="text-purple-400 font-mono text-[10px] block font-black">RECRUITMENT DRIP STATUS TRACKER:</span>
              <p className="text-xxs leading-relaxed">System logs continuous responses based on answers: If contact replies <b>"YES"</b> → auto-assign training course links. If candidate clicks <b>"NO"</b> → set safety lock cool-down 180 days.</p>
            </div>
          </div>
        )}

        {activeScenarioId === 'scenario-4' && (
          <div className="space-y-4 text-xs">
            <span className="text-xxs text-amber-400 font-mono font-bold block uppercase bg-amber-500/10 px-2 py-1 rounded inline-block">Schedule: Monthly 1st at 09:00 SAST</span>

            <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-2">
              <span className="text-amber-400 font-mono text-[9px] block">CRON DATABASE ROUTINE:</span>
              <p className="text-xxs text-slate-400 leading-normal">
                Queries dynamic consolidated spaza transactions, calculates average co-op savings, stores structured results, feeds the LLM broker and delivers formatted updates directly to registered Seed Investor list.
              </p>
            </div>
          </div>
        )}

        {activeScenarioId === 'scenario-5' && (
          <div className="space-y-4">
            <span className="text-xxs text-pink-400 font-mono font-bold block uppercase bg-pink-500/10 px-2 py-1 rounded inline-block">Trigger: Active Corporate Partner Registered</span>
            <p className="text-xs text-slate-300">Creates mutual win integrations with corporate supporters (Banks, Mobile Operators) to push community co-branding campaigns.</p>
          </div>
        )}

        {/* LIVE CONSOLE LOGS SUB-SECTION */}
        <div className="border-t border-slate-900 pt-4 space-y-2">
          <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">Live Sandbox Console Output</span>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 font-mono text-[9px] leading-relaxed max-h-[150px] overflow-y-auto text-slate-400 space-y-1 select-text">
            {logs.slice(-6).map((logLine, idx) => (
              <div key={idx} className={`${logLine.includes('Successfully') || logLine.includes('Succeeded') ? 'text-emerald-400' : logLine.includes('❌') ? 'text-orange-400' : 'text-slate-400'}`}>
                {logLine}
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
