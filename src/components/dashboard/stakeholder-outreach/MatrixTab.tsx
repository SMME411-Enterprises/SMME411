// src/components/dashboard/stakeholder-outreach/MatrixTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- see CrmTab.tsx for context.
// STAKEHOLDER_MATRIX moved here since this is its only consumer. The
// add-lead and opt-out forms mutate parent state (leads/logs), so their
// submit handlers stay in the parent and are passed down.
import React from 'react';
import { Layers, Target, ShieldAlert, XCircle, Sparkles } from 'lucide-react';
import { StakeholderType } from '../StakeholderOutreach';

interface StakeholderMatrixItem {
  type: string;
  label: string;
  who: string;
  goal: string;
  channel: string;
  frequency: string;
  valueProp: string;
}

const STAKEHOLDER_MATRIX: StakeholderMatrixItem[] = [
  {
    type: 'smme',
    label: 'SMMEs (End Users)',
    who: 'Spaza shops, township businesses, informal traders',
    goal: 'Convert to active buy-pool participants',
    channel: 'WhatsApp (priority), SMS, Voice Calls',
    frequency: '3-5 messages/week',
    valueProp: 'Save R 500+ this month with dynamic co-ops'
  },
  {
    type: 'supplier',
    label: 'Suppliers (Partners)',
    who: 'Komani FMCG, Delta Foods, Mzansi Foods Group, local manufacturers',
    goal: 'Sign as dynamic supply tier-1 partners',
    channel: 'B2B Email, LinkedIn, Executive Calls',
    frequency: '1-2 touches/month',
    valueProp: 'Access 10,000+ ready township SMMEs instantly'
  },
  {
    type: 'captain',
    label: 'Zone Captains (Growth)',
    who: 'Local ward entrepreneurs, community leaders, trade ambassadors',
    goal: 'Recruit, certify, train, and activate logistics pipelines',
    channel: 'WhatsApp Groups, Voice Notes, Telegram Broadcasts',
    frequency: 'Daily operational tasks, weekly strategy sync',
    valueProp: 'Become the recognized trade leader for your ward -- a paid commission structure is in design, not live yet'
  },
  {
    type: 'investor',
    label: 'Investors / Funders',
    who: 'VC funds, angel networks, development finance offices, commercial banks',
    goal: 'Secure equity/debt capital funding rounds',
    channel: 'Automated Email Digests, LinkedIn, Cloud Data Room',
    frequency: 'Monthly KPI digests, quarterly pitch sessions',
    valueProp: 'Own the township economy data distribution monopoly'
  },
  {
    type: 'partner',
    label: 'Strategic Partners',
    who: 'Banks (TymeBank), Mobile Networks (MTN), Government (SEDA)',
    goal: 'Implement programmatic APIs and customer cross-sells',
    channel: 'Enterprise Email, Regional Forums, Partner Events',
    frequency: 'Quarterly reviews',
    valueProp: 'Surpass your township SMME impact targets through us'
  }
];

interface MatrixTabProps {
  newLeadName: string;
  setNewLeadName: (value: string) => void;
  newLeadType: StakeholderType;
  setNewLeadType: (value: StakeholderType) => void;
  newLeadPhone: string;
  setNewLeadPhone: (value: string) => void;
  newLeadLocation: string;
  setNewLeadLocation: (value: string) => void;
  onAddLead: (e: React.FormEvent) => void;
  optOutQuery: string;
  setOptOutQuery: (value: string) => void;
  optOutReason: string;
  setOptOutReason: (value: string) => void;
  onSimulateOptOut: (e: React.FormEvent) => void;
}

export function MatrixTab({
  newLeadName,
  setNewLeadName,
  newLeadType,
  setNewLeadType,
  newLeadPhone,
  setNewLeadPhone,
  newLeadLocation,
  setNewLeadLocation,
  onAddLead,
  optOutQuery,
  setOptOutQuery,
  optOutReason,
  setOptOutReason,
  onSimulateOptOut
}: MatrixTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
        <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" /> Stakeholder Value Matrix
        </h3>
        <p className="text-xxs text-slate-400 max-w-3xl leading-relaxed">
          We leverage existing data to give away high-value free strategic insights, then convert leads into paying customers inside our operational software loops (expected 30-40% upgrade rate).
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xxs border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 font-mono uppercase font-black">
                <th className="py-2.5">Stakeholder</th>
                <th className="py-2.5">Target Audience</th>
                <th className="py-2.5">Channel Strategy</th>
                <th className="py-2.5">Frequency</th>
                <th className="py-2.5">Goal & Value Formula</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {STAKEHOLDER_MATRIX.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-900/40 text-slate-300">
                  <td className="py-4 pr-3">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wide font-black uppercase ${
                      item.type === 'smme' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      item.type === 'supplier' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                      item.type === 'captain' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                      item.type === 'investor' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                    }`}>
                      {item.label}
                    </span>
                  </td>
                  <td className="py-4 text-xs font-medium text-slate-100 max-w-[200px] whitespace-normal">
                    {item.who}
                  </td>
                  <td className="py-4 text-slate-400 font-mono text-[10px]">
                    {item.channel}
                  </td>
                  <td className="py-4 text-slate-400 text-xs">
                    {item.frequency}
                  </td>
                  <td className="py-4 text-slate-400 text-xxs leading-relaxed max-w-[250px] whitespace-normal">
                    <strong className="text-slate-200 block text-[10px]">{item.goal}</strong>
                    💡 Value prop: {item.valueProp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TWO PANEL SECTIONS: MOCK LEAD REGISTRATION & POPIA CONSENT BOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* REGISTER LEADS PORTAL */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
            <Target className="w-4.5 h-4.5 text-teal-400" /> Simulate High-Frequency Lead Registration
          </h3>
          <p className="text-xxs text-slate-400">
            Type details to trigger registration. Newly added entities are captured in the mock database of stakeholders and immediately scored by the qualification agent.
          </p>

          <form onSubmit={onAddLead} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Entity / Contact Name</label>
                <input
                  type="text"
                  required
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  placeholder="e.g. Sipho's Poultry Yard"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                />
              </div>
              <div>
                <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Stakeholder Type</label>
                <select
                  value={newLeadType}
                  onChange={(e) => setNewLeadType(e.target.value as StakeholderType)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                >
                  <option value="smme">SMME Trader (End User)</option>
                  <option value="supplier">Supplier Partner</option>
                  <option value="captain">Zone Captain (Onboarder)</option>
                  <option value="investor">Lender & Investor</option>
                  <option value="partner">Strategic corporate Partner</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">WhatsApp Cell (+27...)</label>
                <input
                  type="text"
                  value={newLeadPhone}
                  onChange={(e) => setNewLeadPhone(e.target.value)}
                  placeholder="e.g. +27794021182"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                />
              </div>
              <div>
                <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Territory / Location HQ</label>
                <input
                  type="text"
                  value={newLeadLocation}
                  onChange={(e) => setNewLeadLocation(e.target.value)}
                  placeholder="e.g. Soweto East Ward"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Register & Run AI Qualifier Agent
            </button>
          </form>
        </div>

        {/* POPIA PRIVACY & CONSENT HANDLER */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
            <ShieldAlert className="w-4.5 h-4.5 text-orange-400" /> POPIA Legal Consent & Opt-Out Sandbox
          </h3>
          <p className="text-xxs text-slate-400 leading-relaxed">
            South African law (POPIA Act) demands immediate termination of communication on request. Inbound messages with keywords like <b>"STOP"</b>, <b>"UNSUBSCRIBE"</b>, or <b>"NO MORE"</b> will trigger an automated database purge, removing matching targets from upcoming campaigns.
          </p>

          <form onSubmit={onSimulateOptOut} className="space-y-3">
            <div>
              <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Simulated Inbound Unsubscribe Query (e.g. "STOP info", phone or contact name)</label>
              <input
                type="text"
                required
                value={optOutQuery}
                onChange={(e) => setOptOutQuery(e.target.value)}
                placeholder="Enter phone, email or name containingSTOP"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
              />
              <span className="text-[7px] text-slate-500 block font-mono mt-1">
                TEST PRESETS: Type <code className="text-amber-400">Lerato</code>, <code className="text-amber-400">Dumisani</code>, or <code className="text-amber-400">+2782</code> to find matches.
              </span>
            </div>

            <div>
              <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Unsubscribe Reason Code</label>
              <select
                value={optOutReason}
                onChange={(e) => setOptOutReason(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
              >
                <option value="Campaign Frequency">Campaign Frequency too high</option>
                <option value="No longer trading">Business Closed / No longer trading</option>
                <option value="Prefers Manual Calls">Prefers WhatsApp manual calls only</option>
                <option value="Prefers SEDA">Linked with government supplier direct</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-mono text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-3.5 h-3.5" /> Fire Inbound Opt-Out Webhook
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
