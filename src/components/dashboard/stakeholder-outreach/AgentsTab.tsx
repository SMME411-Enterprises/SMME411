// src/components/dashboard/stakeholder-outreach/AgentsTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- see CrmTab.tsx for context.
// Entirely static reference content (no parent state read besides
// which agent is selected).
import React from 'react';
import { Sparkles, Mail, MessageSquare, FileText } from 'lucide-react';
import { StatusBadge } from '../../ui/StatusBadge';

interface AgentsTabProps {
  activeAgentId: string;
  setActiveAgentId: (id: string) => void;
}

export function AgentsTab({ activeAgentId, setActiveAgentId }: AgentsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

      {/* LEFT SIDEBAR: AGENT SELECTION (4 COLS) */}
      <div className="lg:col-span-4 space-y-2.5">
        <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">SMME411 Specific Core Agents</span>

        <button
          onClick={() => setActiveAgentId('smme_qualifier')}
          className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
            activeAgentId === 'smme_qualifier'
              ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20'
              : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
          }`}
        >
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <span className="text-slate-100 text-xs font-extrabold block">Agent 1: SMME Qualifier</span>
            <span className="text-slate-500 text-[9px] block font-mono">smme_qualifier.md</span>
          </div>
        </button>

        <button
          onClick={() => setActiveAgentId('supplier_pitcher')}
          className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
            activeAgentId === 'supplier_pitcher'
              ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20'
              : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
          }`}
        >
          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-100 text-xs font-extrabold block">Agent 2: Supplier Pitcher</span>
            <span className="text-slate-500 text-[9px] block font-mono">supplier_pitcher.md</span>
          </div>
        </button>

        <button
          onClick={() => setActiveAgentId('captain_nurture')}
          className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
            activeAgentId === 'captain_nurture'
              ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20'
              : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
          }`}
        >
          <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg border border-purple-500/20">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-100 text-xs font-extrabold block">Agent 3: Captain Nurturer</span>
            <span className="text-slate-500 text-[9px] block font-mono">captain_nurture.md</span>
          </div>
        </button>

        <button
          onClick={() => setActiveAgentId('investor_update')}
          className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
            activeAgentId === 'investor_update'
              ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20'
              : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
          }`}
        >
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/20">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-100 text-xs font-extrabold block">Agent 4: Investor Updates</span>
            <span className="text-slate-500 text-[9px] block font-mono">investor_update.md</span>
          </div>
        </button>
      </div>

      {/* RIGHT PANELS: AGENT SPEC DETAILS (8 COLS) */}
      <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
        {activeAgentId === 'smme_qualifier' && (
          <div className="space-y-4 text-left">
            <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
              <div>
                <h4 className="font-extrabold text-white text-sm">SMME Lead Qualifier Agent</h4>
                <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/smme_qualifier.md</p>
              </div>
              <StatusBadge tone="success" size="xs" label="Score Processor" />
            </div>

            <div className="space-y-3.5 text-xs text-slate-300 leading-relaxed font-sans">
              <div>
                <h5 className="font-bold text-slate-400 text-xxs uppercase tracking-wider font-mono">Role Description:</h5>
                <p className="mt-1">You are a leading-edge lead qualification analyst for SMME411. Your primary directive is to analyze informal business leads and formulate operational health scores that trigger high-value welcome packs.</p>
              </div>

              <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1 font-mono text-xxs">
                <span className="text-teal-400 font-bold block">// Expected Input JSON Schema:</span>
                <pre className="text-purple-300 text-left">{JSON.stringify({
                  business_name: "Thabo's Spaza",
                  location: "Soweto, Ward 12",
                  industry: "spaza | hair_salon | retail",
                  est_monthly_spend: "R 12,500",
                  source: "referred | direct"
                }, null, 2)}</pre>
              </div>

              <div>
                <h5 className="font-bold text-slate-400 text-xxs uppercase tracking-wider font-mono mb-1">Scoring Criteria Blueprint:</h5>
                <ul className="list-disc list-inside space-y-1.5 pl-2 text-slate-300">
                  <li>Location is in active township cluster: <span className="text-emerald-400 font-extrabold">+30 Points</span></li>
                  <li>Industry aligns with high-volume co-op inventory items: <span className="text-emerald-400 font-extrabold">+25 Points</span></li>
                  <li>Estimated purchase spend &gt; R 10,000 / month: <span className="text-emerald-400 font-extrabold">+20 Points</span></li>
                  <li>Referred by certified existing spaza owner: <span className="text-emerald-400 font-extrabold">+25 Points</span></li>
                  <li>Has active WhatsApp Business account: <span className="text-emerald-400 font-extrabold">+10 Points</span></li>
                </ul>
              </div>

              <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1 font-mono text-xxs text-amber-300">
                <span className="font-bold block text-slate-400 uppercase tracking-widest text-[8px]">// OUTPUT SCHEMA INSTANCE:</span>
                <pre className="text-left">{JSON.stringify({
                  lead_score: 85,
                  recommended_channel: "whatsapp",
                  priority: "high",
                  estimated_savings: "R 1,200",
                  objection_predictions: ["trust", "complexity"],
                  custom_message_variant: "A"
                }, null, 2)}</pre>
              </div>
            </div>
          </div>
        )}

        {activeAgentId === 'supplier_pitcher' && (
          <div className="space-y-4 text-left">
            <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
              <div>
                <h4 className="font-extrabold text-white text-sm">Supplier Pitch & Commitment Proposal Generator</h4>
                <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/supplier_pitcher.md</p>
              </div>
              <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full font-mono uppercase font-black">B2B Pitcher</span>
            </div>

            <div className="space-y-3.5 text-xs text-slate-300 leading-relaxed">
              <div>
                <p className="font-medium text-slate-400">Translates informal purchasing power of thousands of aligned spaza shops into hard commitments that force wholesale producers (Komani FMCG, Mzansi Foods Group) to grant direct bulk supply channels.</p>
              </div>

              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3 font-serif">
                <h5 className="font-mono text-[9px] font-black tracking-widest text-slate-500 uppercase">// PITCH TEMPLATE SAMPLE (B2B CEO LETTER)</h5>
                <p className="font-sans text-xs text-slate-300 leading-relaxed font-semibold">
                  Subject: Unlocking R 4.2M Unmapped Soweto Cash Volumes with SMME411
                </p>
                <p className="text-xxs text-slate-400 leading-normal font-sans">
                  Dear Chief Executive, <br/><br/>
                  The informal township retail grocery market loses over 15% margin on layered transport structures. SMME411 eliminates middlemen layers. <br/><br/>
                  Right now, 150 spaza operators within a 5km cluster inside Soweto coordinate buying pools monthly. In last 30 days we logged R 500k in consolidated maize demand. <br/><br/>
                  We propose establishing direct depot-clearance routes with your sales head, bypassing traditional wholesalers...
                </p>
              </div>
            </div>
          </div>
        )}

        {activeAgentId === 'captain_nurture' && (
          <div className="space-y-4 text-left">
            <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
              <div>
                <h4 className="font-extrabold text-white text-sm">Zone Captain Nurturer Sequence</h4>
                <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/captain_nurture.md</p>
              </div>
              <span className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-mono uppercase font-black">8-Step Sequence</span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Automatically triggers when an SMME Trader logs a <b>Trust Score &gt; 85</b> and successfully completes more than 10 cooperative group orders. Deploys an 8-message educational WhatsApp journey over 14 days:
            </p>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 1 - RECOGNITION MESSAGE:</span>
                <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                  "Hey, Thabo! You saved R 1,840 on bulk flour this month with SMME411. That's top 10% in Soweto Ward 12! Ever thought of helping neighbor shops do the same and becoming a recognized Zone Captain?"
                </p>
              </div>

              <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 2 - ZONE CAPTAIN ROLE:</span>
                <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                  "Zone Captains lead onboarding and compliance certification for their ward -- just 5 hours a week. A paid commission structure is in design and not live yet, but early captains get recognized leadership status and first access when it rolls out."
                </p>
              </div>

              <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 4 - SOCIAL PROOF STOKVEL:</span>
                <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                  "[Voice Note Attachment]: Hey guys, Sipho here from Ward 9! Onboarding neighbors is easy because they save money on day 1. Best side hustle for community builders."
                </p>
              </div>

              <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 7 - ACCREDITED TRAINING OFFER:</span>
                <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                  "Join our free 3-Day WhatsApp Academy course. No commitment, clear certificate on completion. Reply 'TRAIN' to secure your spot."
                </p>
              </div>
            </div>
          </div>
        )}

        {activeAgentId === 'investor_update' && (
          <div className="space-y-4 text-left">
            <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
              <div>
                <h4 className="font-extrabold text-white text-sm">Investor Relations Monthly Updates</h4>
                <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/investor_update.md</p>
              </div>
              <StatusBadge tone="warning" size="xs" label="Data-Driven CRM" />
            </div>

            <div className="space-y-3.5 text-xs text-slate-300">
              <p>Synthesizes real-time metrics logs (MAU growth, GMV transacted, collective user savings, loan defaults) to output a detailed investor-relations memo. Emailed on the first day of every month at 9:00 AM SAST.</p>

              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 font-mono text-xxs leading-normal text-slate-300 space-y-2">
                <span className="text-amber-300 font-bold block"># SMME411 - Monthly Investor Update</span>
                <p className="text-white font-extrabold font-sans">Headline: Soweto active buy-pools grow 47% MoM, logging R 2.4M transacted value.</p>
                <p className="pt-2 text-slate-500">// Auto-generated Supabase Metrics Table:</p>
                <div className="border border-slate-800 p-2 text-slate-400 font-mono text-[9px]">
                  | Metric | This Month | MoM Change | Target | <br/>
                  | Active SMMEs | 1,540 | +34% | 2,000 |<br/>
                  | Order Value | R 2.4M | +41% | R 3.0M |<br/>
                  | User Savings | R 843k | +18% | R 1.0M |
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
