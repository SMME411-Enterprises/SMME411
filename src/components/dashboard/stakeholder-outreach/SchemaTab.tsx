// src/components/dashboard/stakeholder-outreach/SchemaTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- see CrmTab.tsx for context.
// The reset-seeds button mutates parent state (leads/logs), so it's a
// callback prop; everything else here is static schema reference text
// plus a read-only view of the real `leads` state.
import React from 'react';
import { Code, Database, RefreshCw } from 'lucide-react';
import { Card } from '../../ui/Card';
import { StatusBadge } from '../../ui/StatusBadge';
import { MockStakeholderLead, StakeholderType } from '../StakeholderOutreach';

interface SchemaTabProps {
  leads: MockStakeholderLead[];
  selectedLeadType: 'all' | StakeholderType;
  setSelectedLeadType: (value: 'all' | StakeholderType) => void;
  onResetSeeds: () => void;
}

export function SchemaTab({ leads, selectedLeadType, setSelectedLeadType, onResetSeeds }: SchemaTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

      {/* SQL VIEW COLUMN */}
      <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 text-left">
        <div className="border-b border-white/5 pb-3 flex justify-between items-center">
          <h4 className="font-extrabold text-white text-sm">Supabase Schema Definition Scripts</h4>
          <StatusBadge tone="info" size="sm" icon={<Code className="w-3 h-3" />} label="postgresql.sql" />
        </div>

        <p className="text-xxs text-slate-400">
          The foundational tables supporting structured high-frequency lead lists, POPIA consensus records, automated queuing, and automated webhook tracking.
        </p>

        <Card radius="xl" padding="sm" className="font-mono text-[9.5px] leading-relaxed text-slate-400 max-h-[380px] overflow-y-auto select-text space-y-4">
          <div>
            <span className="text-purple-300 block font-bold">// 1. Unified Stakeholders Repository</span>
            <code>{`CREATE TABLE stakeholders (
  id SERIAL PRIMARY KEY,
  type TEXT CHECK (type IN ('smme', 'supplier', 'captain', 'investor', 'partner')),
  name TEXT,
  email TEXT,
  whatsapp TEXT,
  location TEXT,
  status TEXT DEFAULT 'lead',
  lead_score INT,
  custom_fields JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  last_contact_at TIMESTAMP
);`}</code>
          </div>

          <div>
            <span className="text-purple-300 block font-bold">// 2. Campaign Sequence Templates</span>
            <code>{`CREATE TABLE outreach_sequences (
  id SERIAL PRIMARY KEY,
  stakeholder_type TEXT,
  sequence_name TEXT,
  step_number INT,
  channel TEXT,
  content_template TEXT,
  delay_hours INT
);`}</code>
          </div>

          <div>
            <span className="text-purple-300 block font-bold">// 3. Inbound Queue & POPIA Compliance Log</span>
            <code>{`CREATE TABLE communication_consent (
  stakeholder_id INT REFERENCES stakeholders(id),
  channel TEXT, -- 'whatsapp', 'email', 'sms'
  consent_given BOOLEAN DEFAULT TRUE,
  consent_date TIMESTAMP DEFAULT NOW(),
  opt_out_date TIMESTAMP,
  opt_out_reason TEXT
);`}</code>
          </div>
        </Card>
      </div>

      {/* ACTIVE DATABASE LEADS GRID & QUERY */}
      <div className="lg:col-span-5 space-y-4 text-left">

        {/* LIVE QUERY RESULTS */}
        <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="text-white text-xs font-extrabold flex items-center gap-1.5">
              <Database className="w-4 h-4 text-teal-400" /> stakeholders Table Raw Query
            </span>

            <div className="flex gap-1">
              <button
                onClick={onResetSeeds}
                className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-500 hover:text-slate-100 transition-all cursor-pointer"
                title="Reset seeds"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* SEARCH FILTER FOR TABLE MOCK */}
          <div className="flex items-center gap-1 text-[10px] font-mono pb-1">
            <span className="text-slate-500 mr-2">Filter Stakeholder Type:</span>
            {(['all', 'smme', 'supplier', 'captain', 'investor'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setSelectedLeadType(t)}
                className={`px-2 py-0.5 rounded border uppercase text-[8px] font-black cursor-pointer ${
                  selectedLeadType === t
                    ? 'bg-slate-900 text-white border-slate-700'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* LIVE TABLE FEED */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {leads
              .filter(l => selectedLeadType === 'all' || l.type === selectedLeadType)
              .map((lead) => (
                <div key={lead.id} className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-start justify-between gap-3 text-xxs leading-normal">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-white truncate max-w-[150px] block">{lead.name}</span>
                      <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500">({lead.type})</span>
                    </div>
                    <span className="text-[9px] text-slate-400 block font-mono">{lead.whatsapp}</span>
                    <p className="text-[9.5px] text-slate-500 italic truncate max-w-[200px]" title={lead.notes}>
                      "{lead.notes}"
                    </p>
                  </div>

                  <div className="text-right flex flex-col items-end gap-1 font-mono shrink-0">
                    <span className="text-[9.5px] font-black text-indigo-400">Score: {lead.lead_score}%</span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[8px] font-black ${
                      lead.consent
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                    }`}>
                      {lead.consent ? '✓ POPIA OK' : '✕ Opted-Out'}
                    </span>
                  </div>
                </div>
              ))
            }
          </div>
        </div>

      </div>

    </div>
  );
}
