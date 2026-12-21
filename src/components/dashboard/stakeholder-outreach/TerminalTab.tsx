// src/components/dashboard/stakeholder-outreach/TerminalTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- see CrmTab.tsx for context.
// The force-run button mutates parent state (logs) and reads leads.length,
// so the whole action is a single callback prop; this is just the static
// script viewer plus the trigger button.
import React from 'react';
import { Terminal } from 'lucide-react';

interface TerminalTabProps {
  onForceRun: () => void;
}

export function TerminalTab({ onForceRun }: TerminalTabProps) {
  return (
    <div className="space-y-4 text-left">

      {/* SECTION HEADER */}
      <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
        <h4 className="font-extrabold text-white text-sm flex items-center gap-1.5">
          <Terminal className="w-5 h-5 text-teal-400" /> Python Automation Script Detail
        </h4>
        <p className="text-xxs text-slate-400 leading-relaxed">
          This automated controller operates sequentially inside our central backend processes, mapping dynamic triggers daily (leads qualify), weekly (Zone Captains nurture), and monthly (investors pitch formats). Read absolute controller code:
        </p>

        <div className="relative">
          <span className="absolute top-3 right-3 text-[8px] bg-slate-950 text-slate-500 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-widest leading-none border border-slate-800">python3</span>
          <pre className="bg-slate-900 p-4 border border-slate-800 rounded-xl font-mono text-[9.5px] leading-relaxed text-slate-300 max-h-[300px] overflow-y-auto select-text">
{`# scripts/stakeholder_outreach.py
# Executed daily, weekly, monthly under systemic cron commands

import os
import json
from supabase import create_client
from anthropic import Anthropic

supabase = create_client(os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_KEY'))
anthropic = Anthropic(api_key=os.getenv('ANTHROPIC_API_KEY'))

def run_agent(agent_name, input_data):
    """Execute an Agency-in-a-BOX agent prompt and synthesize customized markdown values"""
    with open(f'agents/stakeholder_outreach/{agent_name}.md', 'r') as f:
        agent_prompt = f.read()

    response = anthropic.messages.create(
        model="claude-3-5-sonnet-20241022",
        max_tokens=4000,
        messages=[
            {"role": "system", "content": agent_prompt},
            {"role": "user", "content": json.dumps(input_data)}
        ]
    )
    return json.loads(response.content[0].text)

def process_new_stakeholders():
    """Daily evaluation routine: scores new informal spazas and outputs dynamic email pitches"""
    new_stakeholders = supabase.table('stakeholders')\\
        .select('*')\\
        .eq('status', 'lead')\\
        .is_('last_contact_at', 'null')\\
        .execute()

    for stakeholder in new_stakeholders.data:
        if stakeholder['type'] == 'smme':
            qualification = run_agent('smme_qualifier', stakeholder)
            supabase.table('stakeholders')\\
                .update({'lead_score': qualification['lead_score']})\\
                .eq('id', stakeholder['id'])\\
                .execute()
`}
          </pre>
        </div>
      </div>

      {/* BACKEND STATUS PANEL */}
      <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="space-y-0.5">
          <span className="text-white text-xs font-black">Force Run Outreach Sync Daemon</span>
          <span className="text-[10px] text-slate-500 block leading-tight">Test all daily, weekly and monthly criteria loops instantly.</span>
        </div>

        <button
          onClick={onForceRun}
          className="bg-indigo-600 hover:bg-slate-800 hover:bg-indigo-500 text-white font-mono text-[10px] uppercase font-black tracking-widest px-4 py-2.5 rounded-xl cursor-pointer"
        >
          Force Daemon Sync run
        </button>
      </div>

    </div>
  );
}
