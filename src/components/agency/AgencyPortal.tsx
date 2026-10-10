// src/components/agency/AgencyPortal.tsx
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Coins, 
  TrendingUp, 
  Copy, 
  Check, 
  Layers, 
  Briefcase, 
  Link as LinkIcon, 
  ExternalLink,
  ShieldCheck,
  Award,
  Search,
  Filter
} from 'lucide-react';
import { supabase } from '../../lib/db/supabase';
import { TRUST_SCORE_BASELINE, isFundingReady, trustScorePercent } from '../../lib/score/trustScale';

interface AgencyPortalProps {
  agencyId?: string;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}

export function AgencyPortal({ agencyId = 'agency-khanya', onTriggerNotification }: AgencyPortalProps) {
  const [agency, setAgency] = useState<any>({
    name: "Khanya Development Agency",
    logo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    referralCode: "KHANYASME411",
    tier: "Preferred Partner"
  });

  const [clients, setClients] = useState<any[]>([
    { id: 'c-1', name: "Dube Grocery Mart", status: "Active (Tier 2)", trustScore: 820, fundingReceived: 120000, commission: 2400 },
    { id: 'c-2', name: "Sive's Fruits Stall", status: "Active (Tier 1)", trustScore: 610, fundingReceived: 0, commission: 100 },
    { id: 'c-3', name: "Soweto Zone 4 Braai", status: "Compliances Completed", trustScore: 780, fundingReceived: 45000, commission: 1000 },
    { id: 'c-4', name: "Lindiwe Logistics Co", status: "Onboarding Incomplete", trustScore: 400, fundingReceived: 0, commission: 0 }
  ]);

  const [leads, setLeads] = useState<any[]>([
    { id: 'l-1', name: "Thembisa Spaza & Coal", status: "new" },
    { id: 'l-2', name: "Zizamele Poultry Yard", status: "contacted" },
    { id: 'l-3', name: "Mam' Esther Bakery", status: "onboarded" },
    { id: 'l-4', name: "Chiefs Corner Cafe", status: "converted" },
    { id: 'l-5', name: "Vusimuzi Craft Hub", status: "onboarded" },
    { id: 'l-6', name: "Dlamini Barber Zone", status: "new" }
  ]);

  const [copied, setCopied] = useState(false);
  const [commission, setCommission] = useState(3500);
  const [searchTerm, setSearchTerm] = useState('');

  // Dynamically load businesses in the database to showcase full agency CRM synchronization
  useEffect(() => {
    async function loadFullDatabaseClients() {
      try {
        const { data: bList } = await supabase.from('businesses');
        if (bList && bList.length > 0) {
          // Map real DB businesses into our CRM table
          const dbClients = bList.map((b: any, idx: number) => {
            const fundingVal = b.fundingReceived || 0;
            const computedComm = Math.round(100 + (fundingVal * 0.02) + (b.registered ? 100 : 0));
            
            return {
              id: b.id || `b-${idx}`,
              name: b.name || "Unnamed Spaza",
              status: b.stage ? `Active (${b.stage.toUpperCase()})` : "Active Partner",
              trustScore: b.trustScore || TRUST_SCORE_BASELINE,
              fundingReceived: fundingVal,
              commission: computedComm
            };
          });

          // Concat or override
          setClients((prev: any[]) => {
            const existingIds = new Set(dbClients.map((c: any) => c.id));
            const filteredPrev = prev.filter((p: any) => !existingIds.has(p.id));
            const merged = [...dbClients, ...filteredPrev];
            
            // Recompute total commissions
            const totalC = merged.reduce((sum: number, item: any) => sum + item.commission, 0);
            setCommission(totalC);
            
            return merged;
          });
        }
      } catch (err) {
        console.error('Error fetching live agent clients in portal:', err);
      }
    }
    loadFullDatabaseClients();
  }, [agencyId]);

  const handleCopyLink = () => {
    const linkText = `https://smme411.biz/ref/${agency.referralCode}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(linkText).catch(err => {
          console.warn('Clipboard writing failed, falling back:', err);
          fallbackCopyText(linkText);
        });
      } else {
        fallbackCopyText(linkText);
      }
    } catch (e) {
      console.warn("Failed to copy link:", e);
    }
    setCopied(true);
    if (onTriggerNotification) {
      onTriggerNotification("Referral key copied to clipboard! Share with traders to accumulate commissions.", "success");
    }
    setTimeout(() => setCopied(false), 2000);
  };

  const fallbackCopyText = (text: string) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
    } catch (err) {
      console.warn('Fallback copying failed:', err);
    }
  };

  const filteredClients = clients.filter((c: any) => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="agency-portal bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-6 space-y-6">
      
      {/* Brand & Stats Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between border-b border-slate-800 pb-5 gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-4 agency-brand">
          {agency.logo ? (
            <img 
              referrerPolicy="no-referrer"
              src={agency.logo} 
              alt={agency.name} 
              className="w-12 h-12 rounded-xl object-cover border border-slate-700 shadow-inner"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-indigo-900 flex items-center justify-center text-indigo-300 font-extrabold text-lg border border-indigo-700">
              K
            </div>
          )}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider font-extrabold text-blue-400 uppercase bg-blue-950/60 border border-blue-900/50 px-2 py-0.5 rounded">
                {agency.tier}
              </span>
              <span className="text-[10px] font-mono font-medium text-slate-400 uppercase tracking-widest white-label-badge">
                Powered by SMME411
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">{agency.name}</h1>
          </div>
        </div>

        {/* Top summary cards */}
        <div className="flex gap-4 agency-stats">
          <div className="bg-slate-950 border border-slate-850 px-4 py-2 rounded-2xl flex items-center gap-3">
            <Coins className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-500 uppercase block font-mono">Commission Earned</span>
              <span className="text-base font-extrabold text-slate-100 font-mono">
                R {commission.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-850 px-4 py-2 rounded-2xl flex items-center gap-3">
            <Users className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-500 uppercase block font-mono">Active Clients</span>
              <span className="text-base font-extrabold text-slate-200">
                {clients.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* CRM Section */}
      <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-5 space-y-4 agency-crm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              White-Label Client Portfolio (CRM)
            </h2>
            <p className="text-xs text-slate-400">
              Authorized municipal and corporate SMEs associated with your agency portal license.
            </p>
          </div>

          {/* Search container */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-850 rounded-xl px-3 py-1.5 max-w-xs w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-500" />
            <input 
              type="text"
              placeholder="Search SME..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-xs text-slate-300 focus:outline-none placeholder-slate-500 w-full"
            />
          </div>
        </div>

        {/* CRM Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-850 grid client-table">
          <table className="w-full text-left text-xs min-w-[500px]">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-850 text-slate-400 font-mono text-[10px] uppercase">
                <th className="py-3 px-4">Business</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Trust Score</th>
                <th className="py-3 px-4">Funding Received</th>
                <th className="py-3 px-4 text-right">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-200">
                    {client.name}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-indigo-950/50 text-indigo-300 border border-indigo-900/40 status-badge">
                      {client.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-900">
                        <div 
                          className={`h-full rounded-full ${
                            isFundingReady(client.trustScore) ? 'bg-emerald-500' :
                            client.trustScore >= TRUST_SCORE_BASELINE ? 'bg-amber-400' : 'bg-red-500'
                          }`}
                          style={{ width: `${trustScorePercent(client.trustScore)}%` }}
                        ></div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono font-semibold">{client.trustScore}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {client.fundingReceived > 0 ? `R ${client.fundingReceived.toLocaleString()}` : 'R 0'}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-400 font-mono font-semibold">
                    +R {client.commission.toLocaleString()}
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 font-mono text-xs">
                    No matching SMEs registered under Khanya database yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Leads Funnel & Referrals split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Leads funnel - 7 Cols */}
        <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 agency-leads">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400 animate-pulse" />
              Lead Acquisition Funnel
            </h2>
            <p className="text-xs text-slate-400 text-slate-400">
              Track high-intent spaza leads entering your exclusive referral boundary.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lead-funnel">
            <div className="bg-slate-900 border border-slate-850 rounded-xl p-3 space-y-1 text-center">
              <span className="text-[10px] font-mono text-slate-500 uppercase">New Leads</span>
              <div className="text-lg font-bold text-slate-200">
                {leads.filter(l => l.status === 'new').length}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-850 rounded-xl p-3 space-y-1 text-center font-mono">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Contacted</span>
              <div className="text-lg font-bold text-amber-400">
                {leads.filter(l => l.status === 'contacted').length}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-850 rounded-xl p-3 space-y-1 text-center font-mono">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Onboarded</span>
              <div className="text-lg font-bold text-sky-400">
                {leads.filter(l => l.status === 'onboarded').length}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-850 rounded-xl p-3 space-y-1 text-center">
              <span className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Converted</span>
              <div className="text-lg font-bold text-emerald-400">
                {leads.filter(l => l.status === 'converted').length}
              </div>
            </div>
          </div>
          
          {/* Detailed quick scroll area of leads */}
          <div className="max-h-24 overflow-y-auto space-y-1.5 scrollbar-thin divide-y divide-slate-900">
            {leads.map((lead) => (
              <div key={lead.id} className="flex items-center justify-between text-xxs py-1.5 px-1 first:pt-0">
                <span className="text-slate-300 font-semibold">{lead.name}</span>
                <span className={`px-1.5 py-0.5 rounded font-mono uppercase font-bold ${
                  lead.status === 'new' ? 'bg-slate-900 text-slate-400' :
                  lead.status === 'contacted' ? 'bg-amber-950 text-amber-400 border border-amber-900/30' :
                  lead.status === 'onboarded' ? 'bg-blue-950 text-blue-400' :
                  'bg-emerald-950 text-emerald-400'
                }`}>
                  {lead.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Copy Referral & Commission Box - 5 Cols */}
        <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 agency-referrals">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-teal-400" />
              Referral Link Key
            </h2>
            <p className="text-xs text-slate-400">
              Copy and distribute this White-Label signup portal key to capture referrals automatically.
            </p>
          </div>

          <div className="flex bg-slate-950 border border-slate-850 rounded-xl overflow-hidden p-2 justify-between items-center referral-link-box">
            <code className="text-[10px] text-teal-300 font-mono tracking-tight font-semibold overflow-x-auto scrollbar-none whitespace-nowrap pl-1 pr-2">
              https://smme411.biz/ref/{agency.referralCode}
            </code>
            <button
              onClick={handleCopyLink}
              className="py-1.5 px-3 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[10px] font-mono rounded-lg transition-colors cursor-pointer flex items-center gap-1 min-w-[70px] justify-center"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-slate-400" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-slate-900/60 border border-slate-850 rounded-xl p-3.5 space-y-2 text-xxs font-mono text-slate-400 commission-structure">
            <h3 className="text-[11px] font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-400" />
              Exclusive Commission Structure
            </h3>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Tier 2 Monthly SaaS:</span>
                <span className="text-slate-200">10% (R 19.90 / m)</span>
              </div>
              <div className="flex justify-between">
                <span>Approved Placed Capital:</span>
                <span className="text-slate-200">2.0% volume payout</span>
              </div>
              <div className="flex justify-between">
                <span>Approved CIPC Onboarding:</span>
                <span className="text-slate-200">R 100 per conversion</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Agency Billing summary */}
      <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 agency-billing">
        <div className="space-y-1">
          <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono font-medium">
            Agency Payout Setup Active
          </span>
          <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold mt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Payout Channel Status: FNB Electronic Funds Transfer Verified
          </div>
        </div>

        <div className="text-right text-xs font-mono text-slate-400 shrink-0 space-y-0.5 billing-summary">
          <div>Estimated Monthly Commission: <span className="text-slate-200 font-bold">R {commission.toLocaleString()}</span></div>
          <div>Projected Next Payout: <span className="text-emerald-400 font-semibold">
            {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}
          </span></div>
        </div>
      </div>

    </div>
  );
}
