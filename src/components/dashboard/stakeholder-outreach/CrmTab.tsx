// src/components/dashboard/stakeholder-outreach/CrmTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- a local-only CRM board
// simulator (no Supabase/API calls anywhere in this feature; leads and
// logs are plain React state in the parent). Pure presentation here;
// every state mutation stays in the parent via the callback props below.
import React from 'react';
import { Search, Users, Check, Send, Sparkles } from 'lucide-react';
import { MockStakeholderLead, StakeholderType } from '../StakeholderOutreach';

interface CrmTabProps {
  leads: MockStakeholderLead[];
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  selectedLeadType: 'all' | StakeholderType;
  setSelectedLeadType: (value: 'all' | StakeholderType) => void;
  onSendManual: (leadId: number, channel: 'WhatsApp' | 'Email') => void;
  onChangeStatus: (leadId: number, nextStatus: MockStakeholderLead['status']) => void;
}

const STAGES = [
  { key: 'lead', title: '1. Prospective Leads', desc: 'New outreach list' },
  { key: 'nurturing', title: '2. Nurturer Drips', desc: 'WhatsApp / mail sequence' },
  { key: 'negotiation', title: '3. Custom Terms', desc: 'SLA validation stage' },
  { key: 'active', title: '4. Onboarded Active', desc: 'Auto-sent manuals active' },
  { key: 'opt_out', title: '5. POPIA Unsubscribed', desc: 'Opted-Out / Do not call' }
] as const;

export function CrmTab({ leads, searchQuery, setSearchQuery, selectedLeadType, setSelectedLeadType, onSendManual, onChangeStatus }: CrmTabProps) {
  return (
    <div className="space-y-6">
      {/* SEARCH & FILTER CONTROLS */}
      <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4 text-left font-sans">
        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by contact name, territory, location..."
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-slate-700 font-mono"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 items-center w-full md:w-auto">
          <span className="text-[9px] font-mono text-slate-500 uppercase font-black mr-2">Filter Stakeholder Type:</span>
          {(['all', 'smme', 'supplier', 'captain', 'investor', 'partner'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setSelectedLeadType(t)}
              className={`px-3 py-1.5 rounded-lg border uppercase text-[8px] font-mono font-black tracking-wider transition-all cursor-pointer ${
                selectedLeadType === t
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-500/20'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* PIPELINE COLUMNS BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {STAGES.map((stage) => {
          const stageLeads = leads.filter(l =>
            l.status === stage.key &&
            (selectedLeadType === 'all' || l.type === selectedLeadType) &&
            (l.name.toLowerCase().includes(searchQuery.toLowerCase()) || l.location.toLowerCase().includes(searchQuery.toLowerCase()))
          );

          return (
            <div key={stage.key} className="bg-slate-950/40 p-3 rounded-2xl border border-slate-800 flex flex-col min-h-[500px] text-left">
              <div className="pb-2 border-b border-slate-900 mb-3 flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-xs text-slate-100 truncate max-w-[130px]" title={stage.title}>{stage.title}</h4>
                  <p className="text-[8px] text-slate-500 font-sans tracking-tight">{stage.desc}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[8.5px] font-mono font-black ${
                  stage.key === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
                  stage.key === 'opt_out' ? 'bg-orange-500/10 text-orange-400' :
                  'bg-slate-800 text-slate-400'
                }`}>
                  {stageLeads.length}
                </span>
              </div>

              <div className="space-y-3.5 overflow-y-auto flex-1 pr-1 max-h-[600px] scrollbar-none">
                {stageLeads.length === 0 ? (
                  <div className="border border-dashed border-slate-900 rounded-xl p-8 text-center flex flex-col items-center justify-center h-48">
                    <Users className="w-5 h-5 text-slate-800 mb-2" />
                    <span className="text-[9px] text-slate-600 font-mono uppercase font-black">LANE EMPTY</span>
                  </div>
                ) : (
                  stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className={`p-3 bg-slate-950 border rounded-xl space-y-3 relative group transition-all ${
                        lead.status === 'active'
                          ? 'border-emerald-500/20 hover:border-emerald-500/40 shadow-sm shadow-emerald-950/10'
                          : 'border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* CARD HEADER */}
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-xxs font-extrabold text-slate-100 leading-snug truncate max-w-[110px]" title={lead.name}>
                            {lead.name}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[7px] font-mono tracking-wider font-extrabold uppercase shrink-0 ${
                            lead.type === 'smme' ? 'bg-teal-500/15 text-teal-400 border border-teal-500/10' :
                            lead.type === 'supplier' ? 'bg-blue-500/15 text-blue-400 border border-blue-500/10' :
                            lead.type === 'captain' ? 'bg-purple-500/15 text-purple-400 border border-purple-500/10' :
                            lead.type === 'investor' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/10' :
                            'bg-pink-500/15 text-pink-400 border border-pink-500/10'
                          }`}>
                            {lead.type}
                          </span>
                        </div>
                        <span className="text-[8px] text-slate-500 font-mono block truncate">{lead.location}</span>
                      </div>

                      {/* CONTACT META */}
                      <div className="text-[9px] text-slate-400 font-mono space-y-0.5">
                        <p className="truncate block" title={lead.whatsapp}>📱 {lead.whatsapp}</p>
                        <p className="truncate block text-slate-500" title={lead.email}>✉️ {lead.email}</p>
                      </div>

                      {/* DYNAMIC METRICS GAUGE */}
                      <div className="flex items-center justify-between text-[8px] font-mono pt-1 text-slate-500">
                        <span>LLM Lead Score:</span>
                        <span className={`font-black ${
                          lead.lead_score >= 80 ? 'text-emerald-400' :
                          lead.lead_score >= 60 ? 'text-amber-400' :
                          'text-rose-400'
                        }`}>{lead.lead_score}%</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            lead.lead_score >= 80 ? 'bg-emerald-500' :
                            lead.lead_score >= 60 ? 'bg-amber-500' :
                            'bg-rose-500'
                          }`}
                          style={{ width: `${lead.lead_score}%` }}
                        />
                      </div>

                      {/* NOTES BLURB */}
                      <p className="text-[9px] text-slate-500 italic leading-normal border-t border-slate-900/50 pt-2 font-serif text-slate-400">
                        "{lead.notes}"
                      </p>

                      {/* AUTO SENT HANDBOOK SUCCESS BADGE */}
                      {lead.status === 'active' && lead.manualSent && (
                        <div className="bg-emerald-500/10 border border-emerald-500/15 rounded-lg p-2 space-y-1">
                          <span className="text-[7.5px] text-emerald-400 text-emerald-400 font-mono font-black uppercase flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-400 font-extrabold" /> Playbook Auto-Sent
                          </span>
                          <div className="text-[8px] text-slate-400 text-slate-300 leading-tight space-y-0.5">
                            <p className="truncate font-sans font-semibold">📄 {lead.manualSent.version}</p>
                            <p className="font-mono text-slate-500 text-[7px]">🕒 {lead.manualSent.sentAt} • {lead.manualSent.channel}</p>
                          </div>
                        </div>
                      )}

                      {lead.status === 'active' && !lead.manualSent && (
                        <button
                          type="button"
                          onClick={() => {
                            const channelChoice = lead.type === 'supplier' || lead.type === 'partner' || lead.type === 'investor' ? 'Email' : 'WhatsApp';
                            onSendManual(lead.id, channelChoice);
                          }}
                          className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[8px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Send className="w-2.5 h-2.5" /> Forcibly Dispatch Manual
                        </button>
                      )}

                      {/* MANUAL TRIGGER ACTION IF NOT ONBOARDED */}
                      {lead.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => onChangeStatus(lead.id, 'active')}
                          className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[8px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-emerald-300" /> Complete Onboarding
                        </button>
                      )}

                      {/* CRM DROPDOWN STAGE CHANGER */}
                      <div className="space-y-1 pt-1 border-t border-slate-900/50">
                        <label className="text-[7.5px] font-mono uppercase font-black text-slate-500 block">Move CRM Pipeline Phase:</label>
                        <select
                          value={lead.status}
                          onChange={(e) => onChangeStatus(lead.id, e.target.value as any)}
                          className="w-full bg-slate-900 border border-slate-800 text-[9px] text-slate-300 font-mono tracking-tight rounded px-2 py-1 outline-none focus:border-slate-700 cursor-pointer text-slate-300"
                        >
                          <option value="lead">1. Prospective Lead</option>
                          <option value="nurturing">2. Nurturing Drips</option>
                          <option value="negotiation">3. Custom Terms</option>
                          <option value="active">4. Active Onboarded (Sends Manual)</option>
                          <option value="opt_out">5. POPIA Blocked / Opt-Out</option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
