// src/components/dashboard/ZoneCaptainImpact.tsx
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  MapPin, 
  DollarSign, 
  ShieldCheck, 
  CheckCircle2, 
  RefreshCw, 
  Smartphone, 
  FileCheck, 
  Coins, 
  Award, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  Landmark,
  Building2,
  Lock
} from 'lucide-react';
import { zoneCaptainNetwork, ZoneCaptain } from '../../lib/captain/ZoneCaptainNetwork';
import { impactEngine, ImpactMetrics } from '../../lib/impact/ImpactEngine';
import { supabase } from '../../lib/db/supabase';
import { CaptainOnboardingPortal } from '../captain/CaptainOnboardingPortal';

interface ZoneCaptainImpactProps {
  businessId: string;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onUpdateBusinessFields?: (updatedFields: any) => void;
}

export default function ZoneCaptainImpact({ 
  businessId, 
  triggerNotification,
  onUpdateBusinessFields
}: ZoneCaptainImpactProps) {
  // Zone Captain States
  const [captainsList, setCaptainsList] = useState<ZoneCaptain[]>([]);
  const [assignedCaptain, setAssignedCaptain] = useState<ZoneCaptain | null>(null);
  const [assignLoading, setAssignLoading] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Expanded Captain Ledger & Payout States
  const [expandedCaptainId, setExpandedCaptainId] = useState<string | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [selectedBank, setSelectedBank] = useState('Capitec');
  const [accountNumber, setAccountNumber] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(false);

  // Trigger reloading ledger when expandedCaptainId changes
  useEffect(() => {
    if (expandedCaptainId) {
      zoneCaptainNetwork.getLedger(expandedCaptainId).then(setLedgerEntries);
    }
  }, [expandedCaptainId]);

  const handleRequestPayout = async (captainId: string) => {
    if (!payoutAmount || isNaN(Number(payoutAmount)) || Number(payoutAmount) <= 0) {
      if (triggerNotification) {
        triggerNotification("Invalid Amount", "Please input a valid positive cashout amount.", "alert");
      }
      return;
    }
    setPayoutLoading(true);
    try {
      const resp = await zoneCaptainNetwork.requestPayout(
        captainId,
        Number(payoutAmount),
        selectedBank,
        accountNumber || '124987102'
      );
      if (resp.success) {
        if (triggerNotification) {
          triggerNotification("Disbursed Successfully! 🇿🇦", resp.message, "success");
        }
        setPayoutAmount('');
        // Reload captains & ledger
        const updatedCaps = await zoneCaptainNetwork.getAllCaptains();
        setCaptainsList(updatedCaps);
        const updatedLedger = await zoneCaptainNetwork.getLedger(captainId);
        setLedgerEntries(updatedLedger);
      } else {
        if (triggerNotification) {
          triggerNotification("Cashout Rejected", resp.message, "alert");
        }
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setPayoutLoading(false);
    }
  };

  // Impact Engine States
  const [impact, setImpact] = useState<ImpactMetrics | null>(null);
  const [impactReport, setImpactReport] = useState<string>('');
  const [impactLoading, setImpactLoading] = useState(false);

  // Load all initial metrics
  useEffect(() => {
    loadData();
    // Listen to DB shifts
    window.addEventListener('db_updated', loadData);
    return () => window.removeEventListener('db_updated', loadData);
  }, [businessId]);

  const loadData = async () => {
    // 1. Fetch captains
    const caps = await zoneCaptainNetwork.getAllCaptains();
    setCaptainsList(caps);

    // 2. See if business has assigned captain. E.g. get from DB businesses
    const { data: bData } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (bData && bData.zone_captain_id) {
      const activeCap = caps.find(c => c.id === bData.zone_captain_id);
      setAssignedCaptain(activeCap || null);
    }

    // 3. Process impact metrics
    const metrics = await impactEngine.calculateImpact();
    setImpact(metrics);
  };

  const handleAssignCaptain = async () => {
    setAssignLoading(true);
    if (triggerNotification) {
      triggerNotification("Scanning Ward Cells...", "Locating nearest accredited local coordinate captain.", "info");
    }

    setTimeout(async () => {
      try {
        const captainJoined = await zoneCaptainNetwork.assignCaptain(businessId);
        setAssignedCaptain(captainJoined);
        
        // Push update back to main App.tsx business state structure
        if (onUpdateBusinessFields) {
          onUpdateBusinessFields({ hasSLA: true }); // Mapped to completing SLA trigger
        }

        if (triggerNotification) {
          triggerNotification(
            "Zone Captain Engaged 📱", 
            `Accredited Guide ${captainJoined.name} linked on encrypted WhatsApp corridor.`, 
            "success"
          );
        }
        await loadData();
      } catch (err: any) {
        console.error(err);
      } finally {
        setAssignLoading(false);
      }
    }, 1500);
  };

  const handleCalculateImpact = async () => {
    setImpactLoading(true);
    if (triggerNotification) {
      triggerNotification("Querying Municipal Registers...", "Aggregating jobs and capital flows inside South Africa micro-economic portals.", "info");
    }

    setTimeout(async () => {
      const activeMetrics = await impactEngine.calculateImpact();
      setImpact(activeMetrics);

      const printableText = await impactEngine.generateImpactReport();
      setImpactReport(printableText);

      setImpactLoading(false);
      if (triggerNotification) {
        triggerNotification("Impact Calculations Synced", "Historical socio-economic snapshot saved to DB.", "success");
      }
    }, 1200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="zone-captain-and-impact-wrapper">
      
      {/* LOCAL ZONE CAPTAIN PANEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-5" id="zone-captain-section">
        
        {/* BANNER HEADER */}
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="p-2 bg-blue-600/10 text-blue-400 rounded-lg">
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="font-extrabold text-white text-base">Ward Captain Network</h3>
            <p className="text-xxs text-slate-400 font-sans mt-0.5">Assigned compliance angels verifying SMME balance sheets and ledger consistency</p>
          </div>
        </div>

        {/* ASSIGNED STATE DISPLAY */}
        {assignedCaptain ? (
          <div className="bg-slate-950 p-4 border border-blue-500/25 rounded-2xl space-y-4 animate-fade-in font-sans text-xxs">
            
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[9px] bg-blue-500/20 text-blue-300 font-bold tracking-wider uppercase px-2 py-0.5 rounded-full font-mono">
                  {assignedCaptain.tier} level guide
                </span>
                <strong className="text-white text-xs block font-bold">{assignedCaptain.name}</strong>
                <p className="text-slate-400 font-sans leading-relaxed">{assignedCaptain.territory}</p>
              </div>

              <div className="text-right">
                <span className="text-slate-500 block uppercase tracking-widest text-[8px] font-mono">Commission accrued</span>
                <span className="text-xs font-black text-emerald-400 font-bold font-mono">R {assignedCaptain.commission.toLocaleString()}</span>
              </div>
            </div>

            <div className="border-t border-slate-900 pt-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-emerald-450 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-slate-350">WhatsApp Active Corridor Connected</span>
              </div>
              <span className="text-slate-400 font-mono italic">{assignedCaptain.phone}</span>
            </div>

            <p className="p-3 bg-slate-900 border border-slate-850 rounded-xl leading-relaxed text-slate-450 text-slate-400">
              ⚡ Zolani verifies your daily bread ordering pools, completes Municipal Zoning applications on your behalf, and vouches for your CIPC ledger stats to SEFA financial underwriters.
            </p>
          </div>
        ) : (
          /* UNASSIGNED/CTA STATE */
          <div className="bg-slate-950 p-5 border border-slate-850 rounded-2xl text-center space-y-4 font-sans text-xxs">
            <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/15 text-blue-400 rounded-full flex items-center justify-center mx-auto">
              <MapPin className="w-5 h-5" />
            </div>

            <div className="space-y-1.5">
              <span className="font-extrabold text-white text-xs block">Assumed Zone Captain: None Engaged</span>
              <p className="text-slate-400 leading-normal max-w-sm mx-auto">
                Ward Captains act as on-the-ground support proxies. Assign a captain to fasttrack CIPC compliance permits and unlock 5% matching fee pools.
              </p>
            </div>

            <button
              onClick={handleAssignCaptain}
              disabled={assignLoading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-2.5 rounded-xl uppercase tracking-wider text-xxs flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] shadow shadow-blue-500/10"
            >
              {assignLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Matching with Regional Captain...
                </>
              ) : (
                <>
                  Engage Nearest Ward Captain <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        )}

        {/* DEMO: CAPTAINS REGISTRY LIST */}
        <div className="space-y-3 pt-1">
          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono font-bold uppercase tracking-widest">
            <span>Active Captains Registry Portal :</span>
            <button 
              onClick={() => setShowOnboarding(!showOnboarding)}
              className="text-blue-400 hover:text-blue-300 transition-all font-bold cursor-pointer"
            >
              {showOnboarding ? '✕ Close Application' : '📥 Apply as Captain'}
            </button>
          </div>
          
          {showOnboarding ? (
            <div className="bg-slate-950 p-1 border border-slate-800 rounded-2xl overflow-hidden text-slate-900 leading-normal font-sans">
              <CaptainOnboardingPortal />
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 text-xxs leading-relaxed font-sans">
              {captainsList.map((cap) => {
                const isExpanded = expandedCaptainId === cap.id;
                // Get multiplier
                const multiplier = zoneCaptainNetwork.getTierMultiplier(cap.tier);
                return (
                  <div key={cap.id} className="bg-slate-950 rounded-xl border border-slate-850/60 overflow-hidden transition-all text-left">
                    {/* Header Summary */}
                    <div className="p-3 flex justify-between items-center gap-2">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-200 block">{cap.name}</span>
                        <span className="text-slate-500 block leading-tight text-[10px]">{cap.location || cap.territory}</span>
                        <span className="text-[9px] text-indigo-400 font-mono font-bold uppercase tracking-wider block mt-0.5">
                          {cap.tier.toUpperCase()} LEVEL Guide ({multiplier}x multiplier)
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1 font-mono text-right shrink-0">
                        <span className="text-slate-400 text-[9px]">Unpaid Balance:</span>
                        <strong className="text-emerald-400 font-bold text-xs">R {cap.unpaidBalance ?? 0}</strong>
                        <button
                          onClick={() => setExpandedCaptainId(isExpanded ? null : cap.id)}
                          className="mt-1 text-[8px] bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 px-2 py-1 rounded border border-indigo-500/20 font-bold cursor-pointer transition-colors"
                        >
                          {isExpanded ? '✕ CLOSE' : '💰 VIEW LEDGER & CASHOUT'}
                        </button>
                      </div>
                    </div>

                    {/* Expanded details containing Ledger & Cashout Form */}
                    {isExpanded && (
                      <div className="p-3 border-t border-slate-900 bg-slate-900/40 space-y-4">
                        
                        {/* Granular Commission Ledger */}
                        <div className="space-y-1.5">
                          <span className="text-[9px] text-slate-500 font-mono font-bold uppercase tracking-widest block">
                            GRANULAR COMMISSION LEDGER
                          </span>
                          <div className="bg-slate-950/70 border border-slate-850 rounded-lg overflow-hidden divide-y divide-slate-900">
                            {ledgerEntries.map((entry) => (
                              <div key={entry.id} className="p-2 flex justify-between items-center font-mono text-[9px] gap-2">
                                <div className="space-y-0.5">
                                  <span className="text-slate-300 block">{entry.description}</span>
                                  <span className="text-slate-500 text-[8px] block">
                                    {new Date(entry.timestamp).toLocaleDateString()} • {entry.type.toUpperCase()}
                                  </span>
                                </div>
                                <span className={`font-bold ${entry.amount < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                  {entry.amount < 0 ? '' : '+'} R {entry.amount}
                                </span>
                              </div>
                            ))}
                            {ledgerEntries.length === 0 && (
                              <div className="p-3 text-center text-slate-500 italic">No ledger entries found.</div>
                            )}
                          </div>
                        </div>

                        {/* Request Payout Form */}
                        <div className="space-y-2 border-t border-slate-850 pt-3">
                          <span className="text-[9px] text-slate-500 font-mono font-bold uppercase tracking-widest block">
                            REQUEST PAYOUT (DISBURSE COMMISSIONS)
                          </span>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {/* Bank Selection */}
                            <div className="space-y-1">
                              <label className="text-[8px] text-slate-400 font-mono uppercase block">Disbursement Route</label>
                              <select
                                value={selectedBank}
                                onChange={(e) => setSelectedBank(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 text-[10px] text-slate-300 rounded px-2 py-1.5 outline-none focus:border-indigo-500"
                              >
                                <option value="Capitec">Capitec Bank</option>
                                <option value="Standard Bank">Standard Bank</option>
                                <option value="FNB">First National Bank (FNB)</option>
                                <option value="ABSA">ABSA Bank</option>
                                <option value="Nedbank">Nedbank</option>
                                <option value="TymeBank">TymeBank</option>
                                <option value="MTN MoMo">MTN Mobile Money (MoMo)</option>
                                <option value="VodaPay">VodaPay Wallet</option>
                              </select>
                            </div>

                            {/* Account Number */}
                            <div className="space-y-1">
                              <label className="text-[8px] text-slate-400 font-mono uppercase block">Account / Phone No</label>
                              <input
                                type="text"
                                placeholder="e.g. 104928103"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 text-[10px] text-slate-300 rounded px-2 py-1 outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* Amount to cashout */}
                            <div className="space-y-1">
                              <label className="text-[8px] text-slate-400 font-mono uppercase block">Cashout Amount (ZAR)</label>
                              <div className="flex gap-1.5">
                                <input
                                  type="number"
                                  placeholder={`Max ${cap.unpaidBalance}`}
                                  value={payoutAmount}
                                  onChange={(e) => setPayoutAmount(e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-800 text-[10px] text-slate-300 rounded px-2 py-1 outline-none focus:border-indigo-500"
                                />
                                <button
                                  onClick={() => handleRequestPayout(cap.id)}
                                  disabled={payoutLoading || !payoutAmount}
                                  className="bg-emerald-650 hover:bg-emerald-600 disabled:opacity-50 text-white font-mono font-bold text-[9px] px-3 py-1 rounded cursor-pointer transition-colors shrink-0"
                                >
                                  {payoutLoading ? 'WAIT...' : 'CASHOUT'}
                                </button>
                              </div>
                            </div>
                          </div>
                          
                        </div>

                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* ECONOMIC IMPACT ENGINE PANEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-5" id="impact-engine-section">
        
        {/* BANNER HEADER */}
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="p-2 bg-emerald-600/10 text-emerald-400 rounded-lg">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-extrabold text-white text-base">Economic Impact Engine</h3>
            <p className="text-xxs text-slate-400 font-sans mt-0.5">Socio-economic statistics and cash multiplication auditing across cooperative systems</p>
          </div>
        </div>

        {/* IMPACT METRIC COUPLINGS */}
        {impact ? (
          <div className="grid grid-cols-2 shadow gap-3">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[8.5px] uppercase font-mono tracking-widest">Sustained Labor</span>
              <span className="font-black text-slate-200 text-xs block mt-0.5 font-bold">{impact.jobsCreated.toLocaleString()} jobs</span>
              <span className="text-xxs text-slate-500 font-sans block mt-0.5 text-slate-500">Continuous employment index</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[8.5px] uppercase font-mono tracking-widest">Formalized Registries (CIPC)</span>
              <span className="font-black text-slate-300 text-xs block mt-0.5 font-bold">{impact.businessesFormalized} stores</span>
              <span className="text-xxs text-slate-500 font-sans block mt-0.5 text-slate-500">Sworn Level 1 BBBEE entities</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[8.5px] uppercase font-mono tracking-widest">Capital Raised</span>
              <span className="font-black text-indigo-400 text-xs block mt-0.5 font-bold font-mono">R {impact.fundingUnlocked.toLocaleString()}</span>
              <span className="text-xxs text-slate-400 font-sans block mt-0.5">Approved micro-loans & sponsorships</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[8.5px] uppercase font-mono tracking-widest">Local Sourcing Flows</span>
              <span className="font-black text-emerald-400 text-xs block mt-0.5 font-sans font-bold">R {impact.localProcurement.toLocaleString()}</span>
              <span className="text-xxs text-indigo-400 font-mono block mt-0.5">SLA volume routed locally</span>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500 italic">Initiate queries to measure socio-economic impact metrics.</div>
        )}

        {/* PRINTABLE STATUTORY REPORT TEXTAREA */}
        {impactReport && (
          <div className="space-y-1.5 animate-slide-down font-mono text-[9px] text-slate-300">
            <span className="text-[10px] text-slate-500 uppercase block tracking-wider font-bold">Statutory Consolidated Impact Report:</span>
            <pre className="p-3 bg-slate-950 border border-slate-850 rounded-xl overflow-x-auto whitespace-pre leading-relaxed text-slate-400 shadow">
              {impactReport}
            </pre>
          </div>
        )}

        <button
          onClick={handleCalculateImpact}
          disabled={impactLoading}
          className="w-full bg-emerald-650 hover:bg-emerald-600 text-white font-black py-2 rounded-xl text-xxs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition-all active:scale-[0.98]"
        >
          {impactLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> Querying Impact Indexes...
            </>
          ) : (
            <>
              Generate Social Impact Ledger Report
            </>
          )}
        </button>

      </div>

    </div>
  );
}
