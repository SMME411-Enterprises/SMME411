// src/components/dashboard/SMMECommandNode.tsx
import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  CheckSquare, 
  Users, 
  UserPlus, 
  Trash2, 
  TrendingUp, 
  Zap, 
  Droplet, 
  AlertTriangle, 
  Activity, 
  Clock, 
  CircleDollarSign, 
  PiggyBank, 
  ShieldAlert, 
  HelpCircle,
  Sparkles,
  ArrowRight,
  BookmarkCheck,
  Briefcase,
  Mail
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { Card } from '../ui/Card';

const EmailDashboard = React.lazy(() => import('../email/EmailDashboard').then(m => ({ default: m.EmailDashboard })));

interface SMMECommandNodeProps {
  businessInfo: BusinessInfo;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: string) => void;
}

interface Worker {
  id: string;
  name: string;
  role: string;
  rate: number;
  hours: number;
  isPresent: boolean;
}

interface Incident {
  id: string;
  type: 'load_shedding' | 'water_outage' | 'transport_strike' | 'internet_down';
  severity: 'low' | 'medium' | 'high';
  estimatedLoss: number; // ZAR per hour
  resolvedWithMitigation: boolean;
}

export default function SMMECommandNode({
  businessInfo,
  triggerNotification,
  onNavigateToTab
}: SMMECommandNodeProps) {

  // 1. Daily Checklist State
  const [checklist, setChecklist] = useState([
    { id: 'chk-1', label: 'EOD POS Reconcile & Drawer Cashup', category: 'Financial', done: false },
    { id: 'chk-2', label: 'BEE Level 1 Certificate compliance check', category: 'Compliance', done: false },
    { id: 'chk-3', label: 'Pre-shift temperature logs on coolers (Cold-chain)', category: 'Operational', done: false },
    { id: 'chk-4', label: 'Local supplier dispatch order collation', category: 'Logistics', done: false },
    { id: 'chk-5', label: 'Municipal trading bylaws permit clearance validation', category: 'Compliance', done: false },
    { id: 'chk-6', label: 'Post-shift sanitation & municipal waste sorting', category: 'Operational', done: false },
  ]);

  const toggleChecklistItem = (id: string) => {
    setChecklist(prev => prev.map(item => {
      if (item.id === id) {
        const newStatus = !item.done;
        if (newStatus) {
          triggerNotification("Task Cleared ✓", `Operational protocol "${item.label}" logged successfully.`, "success");
        }
        return { ...item, done: newStatus };
      }
      return item;
    }));
  };

  const checklistCompletionRate = Math.round(
    (checklist.filter(x => x.done).length / checklist.length) * 100
  );

  // 2. Worker/Staff Shift Logs State
  const [workers, setWorkers] = useState<Worker[]>([
    { id: 'w-1', name: 'Sipho Khumalo', role: 'Couriers Driver', rate: 45, hours: 8, isPresent: true },
    { id: 'w-2', name: 'Zanele Sizani', role: 'Lead Cashier', rate: 38, hours: 8, isPresent: true },
    { id: 'w-3', name: 'Thabo Dlangamandla', role: 'Store Supervisor', rate: 52, hours: 9, isPresent: false },
  ]);

  const [newWorker, setNewWorker] = useState({ name: '', role: 'General Assistant', rate: 35 });
  const [isAddingWorker, setIsAddingWorker] = useState(false);

  const handleAddWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorker.name || newWorker.rate <= 0) {
      triggerNotification("Error", "Please provide a valid name and hourly wage rate.", "alert");
      return;
    }
    const worker: Worker = {
      id: `w-${Date.now()}`,
      name: newWorker.name,
      role: newWorker.role,
      rate: Number(newWorker.rate),
      hours: 8,
      isPresent: true
    };
    setWorkers(prev => [...prev, worker]);
    setNewWorker({ name: '', role: 'General Assistant', rate: 35 });
    setIsAddingWorker(false);
    triggerNotification("Employee Enrolled ✓", `${worker.name} registered under ${worker.role} duty roster.`, "success");
  };

  const handleToggleAttendance = (id: string) => {
    setWorkers(prev => prev.map(w => {
      if (w.id === id) {
        const nextState = !w.isPresent;
        return { ...w, isPresent: nextState, hours: nextState ? 8 : 0 };
      }
      return w;
    }));
  };

  const handleChangeHours = (id: string, hrs: number) => {
    setWorkers(prev => prev.map(w => {
      if (w.id === id) {
        return { ...w, hours: Math.max(0, Math.min(24, hrs)) };
      }
      return w;
    }));
  };

  const handleRemoveWorker = (id: string, name: string) => {
    setWorkers(prev => prev.filter(w => w.id !== id));
    triggerNotification("Staff Discharged", `${name} removed from roster.`, "info");
  };

  const totalShiftCost = workers.reduce((sum, w) => {
    if (!w.isPresent) return sum;
    return sum + (w.rate * w.hours);
  }, 0);

  const handlePayoutWages = () => {
    if (totalShiftCost === 0) {
      triggerNotification("No Wages Calculated", "Mark workers present and allocate duty hours first.", "alert");
      return;
    }
    triggerNotification(
      "Shift Wages Paid Out! 💵", 
      `Disbursed R ${totalShiftCost.toFixed(2)} to ${workers.filter(w => w.isPresent).length} employees via Kasi Pay. Linked ledger voucher automatically.`, 
      "success"
    );
  };

  // 3. Environmental Incidents State
  const [activeIncident, setActiveIncident] = useState<IncomingIncident | null>(null);
  const [useSolarBattery, setUseSolarBattery] = useState(false);
  const [useAlternativeCourier, setUseAlternativeCourier] = useState(false);
  const [useWaterTanks, setUseWaterTanks] = useState(false);

  type IncomingIncident = 'load_shedding' | 'water_outage' | 'transport_strike' | 'internet_down';

  const simulateIncident = (type: IncomingIncident) => {
    setActiveIncident(type);
    let desc = '';
    if (type === 'load_shedding') desc = 'Stage 6 rotational blackout triggered for Cape Town Grid Block B.';
    if (type === 'water_outage') desc = 'Municipal pipeline repair. Critical dry warning for Gugulethu commercial nodes.';
    if (type === 'transport_strike') desc = 'Regional taxi dispute. Freight trucks and shift workers experiencing severe transit blocks.';
    if (type === 'internet_down') desc = 'Undersea fiber cable outage. Mobile money payment terminals offline.';
    
    triggerNotification("Infrastructure Alert!", desc, "alert");
  };

  const resolveIncident = () => {
    setActiveIncident(null);
    setUseSolarBattery(false);
    setUseWaterTanks(false);
    setUseAlternativeCourier(false);
    triggerNotification("Incident Remediation Clear ✓", "Township operational systems restored to baseline efficiency.", "success");
  };

  // Calculate efficiency degradation & loss
  let baseLossPerHour = 0;
  let activeMitigationCost = 0;
  let mitigationsActive = 0;

  if (activeIncident === 'load_shedding') {
    baseLossPerHour = 140; // Loss per hour
    if (useSolarBattery) {
      baseLossPerHour = 15; // heavily reduced
      activeMitigationCost = 35; // Solar battery wear & depreciation cost
      mitigationsActive++;
    }
  } else if (activeIncident === 'water_outage') {
    baseLossPerHour = 180;
    if (useWaterTanks) {
      baseLossPerHour = 20;
      activeMitigationCost = 45;
      mitigationsActive++;
    }
  } else if (activeIncident === 'transport_strike') {
    baseLossPerHour = 220;
    if (useAlternativeCourier) {
      baseLossPerHour = 40;
      activeMitigationCost = 60;
      mitigationsActive++;
    }
  } else if (activeIncident === 'internet_down') {
    baseLossPerHour = 160;
    // can resolve with mesh or hotspots which runs for free
  }

  const effectiveLossPct = activeIncident 
    ? Math.max(0, Math.round((baseLossPerHour / 200) * 100)) 
    : 0;

  // 4. Runway and Cash Health state
  const [cashOnHand, setCashOnHand] = useState<number>(18500);
  const [monthlyFixedExpenses, setMonthlyFixedExpenses] = useState<number>(6200);
  const [inventoryOrderCost, setInventoryOrderCost] = useState<number>(4500);

  // Runway calculation: Cash on Hand minus current order divided by daily fixed cost rate.
  const dailyFixedRate = monthlyFixedExpenses / 30;
  const netCashForRunway = Math.max(0, cashOnHand - inventoryOrderCost);
  const runwayDays = dailyFixedRate > 0 ? Math.round(netCashForRunway / dailyFixedRate) : 999;

  let runwayRating = "Liquidity Squeeze";
  let runwayColor = "text-rose-500";
  let bgBadge = "bg-rose-500/10 border-rose-500/20";

  if (runwayDays >= 60) {
    runwayRating = "Sovereign Growth";
    runwayColor = "text-emerald-400";
    bgBadge = "bg-emerald-500/10 border-emerald-500/20";
  } else if (runwayDays >= 30) {
    runwayRating = "Stable Cash Buffer";
    runwayColor = "text-sky-400";
    bgBadge = "bg-sky-500/10 border-sky-500/20";
  } else if (runwayDays >= 14) {
    runwayRating = "Exposed / Tight";
    runwayColor = "text-amber-400";
    bgBadge = "bg-amber-500/10 border-amber-500/20";
  }

  return (
    <div className="space-y-6" id="smme-workspace-operational-node">
      
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-[10px] bg-blue-500/10 text-blue-300 font-mono font-black uppercase tracking-widest px-2.5 py-1 rounded-full border border-blue-500/20">
            SMME OPERATIONS COMMAND
          </span>
          <h2 className="text-lg font-black text-slate-100 mt-1">Daily Operations & Basic Management Desk</h2>
          <p className="text-xxs text-slate-400">Manage township rosters, mitigate environmental micro-risks, and review cash book metrics.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl text-right font-mono text-xs">
            <span className="text-[9.5px] text-slate-500 uppercase block font-sans tracking-wider font-extrabold">Active Sector Model</span>
            <span className="text-slate-200 font-bold">{businessInfo.businessType || "Small Business SMME"} ({businessInfo.industry || "General Retail"})</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUMN 1: INTERACTIVE OPERATIONAL PROTOCOLS & ROTATIONAL RISK COMPLIANCE */}
        <div className="space-y-6 lg:col-span-2">
          
          {/* DAILY COMPLIANCE CHECKLIST */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="smme-daily-protocols">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">EOD Operational Quality Gate</h3>
                  <p className="text-[10px] text-slate-400 leading-none">Complete core protocols daily to bolster Trust Passport consistency</p>
                </div>
              </div>
              
              <div className="text-right">
                <span className="text-xs font-black text-blue-400 font-mono">{checklistCompletionRate}% Code Ready</span>
                <div className="w-24 bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800 mt-1">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-305"
                    style={{ width: `${checklistCompletionRate}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="smme-checklist-grid">
              {checklist.map(item => (
                <div 
                  key={item.id}
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 hover:scale-[1.01] ${
                    item.done 
                      ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-100/90' 
                      : 'bg-slate-950 border-slate-800 hover:border-slate-800 text-slate-300'
                  }`}
                >
                  <div className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border font-sans text-xs ${
                    item.done 
                      ? 'bg-emerald-500 border-emerald-500 text-slate-950' 
                      : 'border-slate-700 bg-slate-900'
                  }`}>
                    {item.done && '✓'}
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-semibold leading-normal block">{item.label}</span>
                    <span className={`text-[8.5px] font-mono font-bold uppercase ${
                      item.done ? 'text-emerald-400/90' : 'text-slate-500'
                    }`}>
                      {item.category} Protocol
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between text-xxs leading-relaxed">
              <span className="text-slate-400 font-sans">
                💡 Completed checks feed automatically into your **CIPC trust verification** profile!
              </span>
              <button 
                onClick={() => onNavigateToTab && onNavigateToTab('compliance')}
                className="text-blue-400 hover:underline font-bold shrink-0 font-sans"
              >
                Access File Room →
              </button>
            </div>
          </div>

          {/* TOWNSHIP INCIDENTS & ROTATIONAL RISK MITIGATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="smme-incident-mitigator">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-400 animate-pulse" />
                <div>
                  <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Kasi Rotational Infrastructure Risk Desk</h3>
                  <p className="text-[10px] text-slate-400 leading-none">Simulate load shedding, transport blockades & apply microgrid solutions</p>
                </div>
              </div>

              {activeIncident && (
                <span className="text-[8.5px] font-mono uppercase bg-rose-500/10 text-rose-400 border border-rose-500/25 px-2.5 py-0.5 rounded-full font-bold animate-pulse">
                  Productivity Blocked
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              
              {/* TRIGGER PANEL */}
              <div className="md:col-span-1 bg-slate-950 p-3.5 border border-slate-800 rounded-xl space-y-3">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono block">Simulate Threat</span>
                <div className="space-y-1.5">
                  <button 
                    onClick={() => simulateIncident('load_shedding')}
                    disabled={activeIncident !== null}
                    className="w-full text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 disabled:opacity-50 text-[10.5px] font-bold text-slate-300 hover:text-slate-100 flex items-center justify-between"
                  >
                    Load Shedding <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  </button>

                  <button 
                    onClick={() => simulateIncident('water_outage')}
                    disabled={activeIncident !== null}
                    className="w-full text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 disabled:opacity-50 text-[10.5px] font-bold text-slate-300 hover:text-slate-100 flex items-center justify-between"
                  >
                    Water Interruption <Droplet className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  </button>

                  <button 
                    onClick={() => simulateIncident('transport_strike')}
                    disabled={activeIncident !== null}
                    className="w-full text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 disabled:opacity-50 text-[10.5px] font-bold text-slate-300 hover:text-slate-100 flex items-center justify-between"
                  >
                    Logistics Strike <Briefcase className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  </button>

                  <button 
                    onClick={() => simulateIncident('internet_down')}
                    disabled={activeIncident !== null}
                    className="w-full text-left p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 disabled:opacity-50 text-[10.5px] font-bold text-slate-300 hover:text-slate-100 flex items-center justify-between"
                  >
                    Fiber Cable Break <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  </button>
                </div>
              </div>

              {/* OUTCOME / MITIGATION SELECTION PORT */}
              <div className="md:col-span-3 bg-slate-950 p-4 border border-slate-800 rounded-xl flex flex-col justify-between whitespace-normal font-sans gap-4 min-h-[160px]">
                
                {activeIncident ? (
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-[9px] bg-red-500/10 border border-red-500/15 text-red-400 px-2 py-0.5 rounded uppercase font-mono tracking-wider font-extrabold block w-fit">
                          {activeIncident.replace('_', ' ').toUpperCase()} ACTIVE
                        </span>
                        <p className="text-[11px] text-slate-300 max-w-md font-sans">
                          Your standard township operating throughput is suffering due to municipal network bottlenecks.
                        </p>
                      </div>

                      <div className="text-right whitespace-nowrap">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase font-mono block">Revenue Bleed</span>
                        <span className="text-xs text-rose-400 font-bold block"> - R {baseLossPerHour} / hr</span>
                      </div>
                    </div>

                    {/* DECISION-BASED COMPLIANCE TRIGGERS */}
                    <div className="border-t border-slate-900 pt-3 space-y-2">
                      <span className="text-[8.5px] font-extrabold text-slate-400 uppercase font-mono tracking-wider block">Deploy Grid-Resilience Mitigators</span>
                      
                      {activeIncident === 'load_shedding' && (
                        <div className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                          <label className="flex items-center gap-2 cursor-pointer font-sans text-xs">
                            <input 
                              type="checkbox" 
                              checked={useSolarBattery}
                              onChange={(e) => {
                                setUseSolarBattery(e.target.checked);
                                triggerNotification(
                                  e.target.checked ? "Solar Inverter Triggered!" : "Inverter Switched Off",
                                  e.target.checked ? "Switched spaza power backup loop on. Restored 90% store throughput." : "Returned to main grid dependency.",
                                  e.target.checked ? "success" : "info"
                                );
                              }}
                              className="rounded bg-slate-900 border-slate-800"
                            />
                            <div>
                              <span className="font-bold text-slate-200 block">Deploy Township Photovoltaic Inverter</span>
                              <span className="text-[9.5px] text-slate-500">Capex amortization: R 35/hr. Redeems 92% layout efficiency.</span>
                            </div>
                          </label>
                        </div>
                      )}

                      {activeIncident === 'water_outage' && (
                        <div className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                          <label className="flex items-center gap-2 cursor-pointer font-sans text-xs">
                            <input 
                              type="checkbox" 
                              checked={useWaterTanks}
                              onChange={(e) => {
                                setUseWaterTanks(e.target.checked);
                                triggerNotification(
                                  e.target.checked ? "Sub-letted Tanks Active" : "Tanks Isolated",
                                  e.target.checked ? "Rerouted water supply lines to secondary backup storage nodes." : "Closed secondary lines.",
                                  "success"
                                );
                              }}
                              className="rounded bg-slate-900 border-slate-800"
                            />
                            <div>
                              <span className="font-bold text-slate-200 block">Sublet Local Greywater Tank Cluster</span>
                              <span className="text-[9.5px] text-slate-500">Resource cost: R 45/hr. Restores mandatory hygiene clearance check.</span>
                            </div>
                          </label>
                        </div>
                      )}

                      {activeIncident === 'transport_strike' && (
                        <div className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                          <label className="flex items-center gap-2 cursor-pointer font-sans text-xs">
                            <input 
                              type="checkbox" 
                              checked={useAlternativeCourier}
                              onChange={(e) => {
                                setUseAlternativeCourier(e.target.checked);
                                triggerNotification(
                                  e.target.checked ? "Courier Syndicate Selected" : "Alternative Route Closed",
                                  e.target.checked ? "Commenced emergency bicycle pooling hub." : "Bicycle pooling idle.",
                                  "success"
                                );
                              }}
                              className="rounded bg-slate-900 border-slate-800"
                            />
                            <div>
                              <span className="font-bold text-slate-200 block">Activate Bicycle-rider Delivery Nodes</span>
                              <span className="text-[9.5px] text-slate-500">Labor premium: R 60/hr. Localizes freight movement and saves SLAs.</span>
                            </div>
                          </label>
                        </div>
                      )}

                      {activeIncident === 'internet_down' && (
                        <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xxs leading-relaxed text-slate-300 flex items-center justify-between gap-4">
                          <span>
                            📲 **No cost mesh wifi hotspot bypass active!** Seamlessly switched POS ledger endpoints to Kasi Mesh secondary wireless relay node (Ward 39 backhaul loop).
                          </span>
                          <span className="text-emerald-400 font-bold">100% Secure Bypass</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between bg-slate-950/40 p-2 border-t border-slate-800 text-xxs font-mono">
                      <div>
                        <span className="text-slate-400">Mitigation active: </span>
                        <span className="font-bold text-emerald-400">{mitigationsActive > 0 ? `${mitigationsActive} Active` : "None"}</span>
                      </div>
                      
                      <button 
                        onClick={resolveIncident}
                        className="bg-emerald-600 hover:bg-emerald-500 font-extrabold text-[10px] px-3 py-1 text-white rounded font-mono uppercase"
                      >
                        Clear Threat Desk
                      </button>
                    </div>

                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center space-y-2 select-none h-full">
                    <Activity className="w-8 h-8 text-emerald-500/40" />
                    <h4 className="text-xs font-extrabold text-slate-200 uppercase font-sans tracking-wide">Township Operational Grid Normal</h4>
                    <p className="text-[10px] text-slate-400 leading-relaxed max-w-sm font-sans mx-auto">
                      All municipal systems, fiber networks, water, and transport loops operating at 100% capacity. Run mock blackouts or transport delays on the left to verify contingency setups.
                    </p>
                  </div>
                )}

              </div>

            </div>

          </div>

        </div>

        {/* COLUMN 2: STAFF LIST Roster, WAGES CALCULATOR & RUNWAY HEALTH */}
        <div className="space-y-6">
          
          {/* STAFF MANAGEMENTS & SHIFTS DESK */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="smme-employees-panel">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-1.5">
                <Users className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Township Staff & Shifts</h3>
                  <p className="text-[10px] text-slate-400">Calculate daily wages and log check-in metrics</p>
                </div>
              </div>

              <button 
                onClick={() => setIsAddingWorker(!isAddingWorker)}
                className="bg-indigo-600/15 text-indigo-400 border border-indigo-500/20 text-xxs hover:bg-indigo-600 hover:text-white px-2 py-1 rounded-xl transition-all"
              >
                {isAddingWorker ? "Cancel" : "Add Staff"}
              </button>
            </div>

            {isAddingWorker && (
              <form onSubmit={handleAddWorker} className="bg-slate-950 p-3.5 border border-slate-800 rounded-xl space-y-3 font-sans text-xxs" id="smme-add-staff-form">
                <div className="space-y-2">
                  <div>
                    <label className="block text-slate-400 text-[10px] font-bold mb-1">Employee Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Sipho Khumalo" 
                      required
                      value={newWorker.name}
                      onChange={(e) => setNewWorker({...newWorker, name: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 text-slate-200 p-2 rounded-xl outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 text-[10px] font-bold mb-1">Roster Role</label>
                      <select
                        value={newWorker.role}
                        onChange={(e) => setNewWorker({...newWorker, role: e.target.value})}
                        className="w-full bg-slate-900 border border-slate-800 text-slate-300 p-2 rounded-xl outline-none"
                      >
                        <option value="Lead Cashier">Lead Cashier</option>
                        <option value="Couriers Driver">Couriers Driver</option>
                        <option value="Store Supervisor">Store Supervisor</option>
                        <option value="General Assistant">General Assistant</option>
                        <option value="Baa-Baa Braai Assistant">Shisanyama / Grill Asst</option>
                        <option value="Cleanliness Steward">Cleanliness Steward</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-400 text-[10px] font-bold mb-1">Wage Rate (ZAR/hr)</label>
                      <input 
                        type="number" 
                        min="25" 
                        max="200"
                        required
                        value={newWorker.rate}
                        onChange={(e) => setNewWorker({...newWorker, rate: Number(e.target.value)})}
                        className="w-full bg-slate-900 border border-slate-800 text-slate-200 p-2 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 font-extrabold p-2 text-white rounded-xl uppercase tracking-wider text-[9px]"
                >
                  Onboard to Duty List
                </button>
              </form>
            )}

            <div className="space-y-3 font-sans max-h-[220px] overflow-y-auto pr-1" id="staff-workers-list">
              {workers.map(w => (
                <div key={w.id} className="bg-slate-950 p-3 border border-slate-800 rounded-xl flex flex-col gap-2 relative">
                  
                  {/* UPPER STATE */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        onClick={() => handleToggleAttendance(w.id)}
                        title="Click to toggle daily attendance check"
                        className={`w-3 h-3 rounded-full cursor-pointer border ${
                          w.isPresent 
                            ? 'bg-emerald-500 border-emerald-400 shadow-md shadow-emerald-500/25' 
                            : 'bg-slate-800 border-slate-700'
                        }`}
                      />
                      <div>
                        <span className="font-extrabold text-[11.5px] text-slate-200 leading-none block">{w.name}</span>
                        <span className="text-[9.5px] text-slate-500">{w.role}</span>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-300 font-black">
                        {w.isPresent ? `R ${(w.rate * w.hours).toFixed(0)} est` : "Absent"}
                      </span>
                      
                      <button 
                        onClick={() => handleRemoveWorker(w.id, w.name)}
                        className="text-rose-500 hover:text-rose-400 p-0.5 rounded hover:bg-rose-500/10"
                        title="Dismantle record"
                      >
                        <Trash2 className="w-3 h-3 block" />
                      </button>
                    </div>
                  </div>

                  {/* HOURS ADJUSTMENT FOR ACTIVE SHIFT */}
                  {w.isPresent && (
                    <div className="border-t border-slate-900/80 pt-2 flex items-center justify-between gap-3 text-xxs font-mono">
                      <span className="text-slate-500 shrink-0">Shift Duration:</span>
                      <input 
                        type="range"
                        min="2"
                        max="12"
                        value={w.hours}
                        onChange={(e) => handleChangeHours(w.id, Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-indigo-500"
                      />
                      <span className="text-indigo-400 font-bold shrink-0 whitespace-nowrap">{w.hours} hrs @ R{w.rate}/hr</span>
                    </div>
                  )}

                </div>
              ))}
            </div>

            {/* Shift Payroll Action Summary bar for SMME */}
            <div className="bg-slate-950 p-3.5 border border-slate-800 rounded-xl space-y-2.5 font-mono text-xxs text-left whitespace-normal">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-sans font-bold">Estimated Daily Shift Payroll:</span>
                <span className="text-slate-100 font-extrabold">ZAR {totalShiftCost.toFixed(2)}</span>
              </div>
              
              <button 
                onClick={handlePayoutWages}
                className="w-full bg-emerald-600 hover:bg-emerald-500 font-extrabold text-slate-950 uppercase p-2 rounded-xl text-[9px] tracking-wider transition-all flex items-center justify-center gap-1.5"
              >
                <CircleDollarSign className="w-3.5 h-3.5" /> Direct Pay Daily Shift Wages
              </button>
            </div>
          </div>

          {/* DYNAMIC WORKING CAPITAL & CASH RUNWAY HEALTH PLANNER */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="smme-runway-desk">
            <div className="flex items-center gap-1.5 border-b border-slate-800 pb-3">
              <PiggyBank className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Continuous Capital Runway Tracker</h3>
                <p className="text-[10px] text-slate-400">Benchmark cash on hand vs immediate trading liabilities</p>
              </div>
            </div>

            <div className="space-y-3 text-xxxs font-sans text-xs">
              
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10.5px] text-slate-300 font-bold block">Liquid Cash on Hand (ZAR Cashbook)</label>
                  <span className="text-blue-400 font-bold font-mono">R {cashOnHand.toLocaleString()}</span>
                </div>
                <input 
                  type="range"
                  min="2000"
                  max="100000"
                  step="500"
                  value={cashOnHand}
                  onChange={(e) => setCashOnHand(Number(e.target.value))}
                  className="w-full h-1 bg-slate-800 accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <label className="text-slate-400 font-medium block">Monthly Rent & Fixed</label>
                    <span className="text-slate-300 font-bold font-mono">R {monthlyFixedExpenses}</span>
                  </div>
                  <input 
                    type="range"
                    min="1000"
                    max="30000"
                    step="250"
                    value={monthlyFixedExpenses}
                    onChange={(e) => setMonthlyFixedExpenses(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 accent-slate-400 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <label className="text-slate-400 font-medium block">Weekly Warehousing Order</label>
                    <span className="text-slate-300 font-bold font-mono">R {inventoryOrderCost}</span>
                  </div>
                  <input 
                    type="range"
                    min="500"
                    max="20000"
                    step="100"
                    value={inventoryOrderCost}
                    onChange={(e) => setInventoryOrderCost(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 accent-slate-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* FORECASTER PANEL READOUT */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 pt-3.5">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase font-mono block">Estimated Reserve Runway</span>
                    <span className="text-2xl font-black text-slate-100 font-mono">{runwayDays} Days</span>
                  </div>

                  <div className="text-right">
                    <span className="text-[9px] text-slate-400 uppercase font-mono block">Liquidity Rating</span>
                    <span className={`text-[10.5px] font-black uppercase font-mono px-2 py-0.5 rounded border ${bgBadge} ${runwayColor}`}>
                      {runwayRating}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-normal font-sans">
                  {runwayDays < 15 ? (
                    <span className="text-rose-400 font-medium">
                      ⚠️ **Critical warning:** Your working capital buffer lasts less than 2 weeks. Post bookkeeping entries to unlock **Trust Score matching loans** below!
                    </span>
                  ) : runwayDays < 45 ? (
                    <span className="text-amber-400">
                      ⚖️ **Stable township buffer:** Rent-to-capital ratio is manageable. Proceed to collective bulk buying ordering to minimize overhead cost leakage by R 1,200/wk.
                    </span>
                  ) : (
                    <span className="text-emerald-400">
                      👑 **Strong cash positions validated:** Your entity qualifies for premium **SLA-backed B2B financing** up to R 25,000 immediately.
                    </span>
                  )}
                </p>

                {runwayDays < 30 && (
                  <button 
                    onClick={() => onNavigateToTab && onNavigateToTab('funding')}
                    className="w-full bg-blue-600 hover:bg-blue-600 font-extrabold text-white text-[10px] p-2 rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-1"
                  >
                    Match Micro-Bridges in Capital Portal →
                  </button>
                )}
              </div>

            </div>

          </div>

        </div>

      </div>

      {/* SYSTEM COMMUNICATIONS & SMTP GATEWAY INTEGRATED INTO COMMAND CENTRE */}
      <Card radius="2xl" className="shadow-xl space-y-5" id="smme-email-smtp-desk">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <Mail className="w-5.5 h-5.5 text-indigo-400" />
          <div>
            <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">System Communications & SMTP Gateway</h3>
            <p className="text-[10px] text-slate-400">Configure transactional triggers, monitor delivery health logs, and verify SMTP connectivity for regional notifications.</p>
          </div>
        </div>
        <React.Suspense fallback={<div className="p-6 text-center text-xs text-slate-400">Loading SMTP Gateway...</div>}>
          <EmailDashboard />
        </React.Suspense>
      </Card>

    </div>
  );
}
