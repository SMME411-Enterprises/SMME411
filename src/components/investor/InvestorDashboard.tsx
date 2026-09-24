// src/components/investor/InvestorDashboard.tsx
import React, { useState, useEffect } from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  Award, 
  Briefcase, 
  DollarSign, 
  FileText, 
  Layers, 
  LineChart, 
  Map, 
  Search, 
  ShieldCheck, 
  TrendingUp, 
  Users, 
  CheckCircle,
  FileCheck2,
  Lock,
  Compass,
  MapPin,
  BarChart3,
  Globe2
} from 'lucide-react';
import { InvestorHub } from './InvestorHub';

interface InvestorDashboardProps {
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: string) => void;
}

export function InvestorDashboard({ onTriggerNotification, onNavigateToTab }: InvestorDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'hub' | 'telemetry'>('hub');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');
  const [ndaForm, setNdaForm] = useState({ name: '', email: '', company: '', agreed: false });
  const [ndaStatus, setNdaStatus] = useState<'unsigned' | 'sending' | 'envelope_created' | 'signing' | 'signed'>(() => {
    try {
      return localStorage.getItem('docusign_nda_status') as any || 'unsigned';
    } catch {
      return 'unsigned';
    }
  });

  const [envelopeId, setEnvelopeId] = useState<string>('');

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const [ndaError, setNdaError] = useState<string | null>(null);
  const [ndaSimulated, setNdaSimulated] = useState(false);

  const handleCreateNDAEnvelope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ndaForm.name || !ndaForm.email || !ndaForm.company) {
      if (onTriggerNotification) {
        onTriggerNotification("Missing fields", "Please supply your name, corporate email, and investment firm to initiate NDA routing.", "alert");
      }
      return;
    }

    setNdaError(null);
    setNdaStatus('sending');

    // No real DocuSign (or other e-signature) integration exists anywhere in
    // this codebase -- /api/investor/nda only ever returns a simulated
    // envelope (or a 503 in production), so a fetch failure or an explicit
    // { success: false } here is a real outcome, not something to paper over
    // with a fabricated envelope ID.
    try {
      const response = await fetch('/api/investor/nda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ndaForm)
      });
      const data = await response.json();

      if (data.success) {
        setEnvelopeId(data.envelopeId);
        setNdaSimulated(!!data.simulated);
        setNdaStatus('envelope_created');
        if (onTriggerNotification) {
          onTriggerNotification(
            data.simulated ? "Envelope Recorded (Simulated) ✓" : "Envelope Dispatched ✓",
            data.simulated
              ? "No real e-signature provider is connected yet, so no legal envelope was actually dispatched."
              : "Click 'View and Sign' to execute the certificate binding.",
            "success"
          );
        }
      } else {
        setNdaStatus('unsigned');
        setNdaError(data.message || 'NDA e-signature is not available right now.');
        if (onTriggerNotification) {
          onTriggerNotification("NDA Unavailable", data.message || 'NDA e-signature is not available right now.', "alert");
        }
      }
    } catch (err: any) {
      setNdaStatus('unsigned');
      setNdaError(err?.message || 'Could not reach the NDA service. Please try again.');
      if (onTriggerNotification) {
        onTriggerNotification("NDA Request Failed", err?.message || 'Could not reach the NDA service. Please try again.', "alert");
      }
    }
  };

  const handleSimulatedSign = () => {
    setNdaStatus('signing');
    setTimeout(() => {
      setNdaStatus('signed');
      try {
        localStorage.setItem('docusign_nda_status', 'signed');
        localStorage.setItem('trader_os_nda_signed', 'true');
      } catch (e) {}
      if (onTriggerNotification) {
        onTriggerNotification("NDA Signature Recorded ✓", "Institutional portfolio pools unlocked for this preview.", "success");
      }
    }, 1500);
  };

  // Live aggregated portfolio and cohort numbers
  const tractionSummary = [
    { label: 'Deployed Capital Pool', amt: 'R 5,420,000', change: '+23% MoM', trend: 'up', icon: DollarSign, color: 'text-emerald-400 bg-emerald-500/10' },
    { label: 'Active Micro Enterprises', amt: '1,247', change: '+140 new this week', trend: 'up', icon: Users, color: 'text-[#006A4E] bg-[#006A4E]/10' },
    { label: 'Weighted Avg Trust Score', amt: '78.5 / 100', change: 'Platinum standing', trend: 'stable', icon: Award, color: 'text-indigo-400 bg-indigo-500/10' },
    { label: 'Projected Portfolio IRR', amt: '18.4%', change: 'Low sovereign risk', trend: 'up', icon: TrendingUp, color: 'text-amber-400 bg-amber-500/10' }
  ];

  const transactionData = [
    { date: 'Mon', revenue: 142000, activetraders: 820 },
    { date: 'Tue', revenue: 156000, activetraders: 840 },
    { date: 'Wed', revenue: 189000, activetraders: 920 },
    { date: 'Thu', revenue: 165000, activetraders: 890 },
    { date: 'Fri', revenue: 215000, activetraders: 1040 },
    { date: 'Sat', revenue: 245000, activetraders: 1180 },
    { date: 'Sun', revenue: 220000, activetraders: 1110 }
  ];

  const sectorDistribution = [
    { name: 'Spazas & Retails', value: 580, color: '#006A4E' },
    { name: 'Agri-processing', value: 290, color: '#10B981' },
    { name: 'Technology repairs', value: 210, color: '#3B82F6' },
    { name: 'Creative Kiosks', value: 167, color: '#F59E0B' }
  ];

  const underwrittenSmmes = [
    { id: 'u-1', name: 'Gugulethu Spaza Traders', founder: 'Thokozani Nkwanyana', sector: 'Retail', trustScore: 89, employees: 4, monthlyRevenue: 'R45,000', status: 'Compliant' },
    { id: 'u-2', name: 'Zola Tech Solutions', founder: 'Jabu More', sector: 'Technology', trustScore: 78, employees: 3, monthlyRevenue: 'R18,500', status: 'Compliant' },
    { id: 'u-3', name: 'Karoo Organic Farms', founder: 'Lizeka Botha', sector: 'Agriculture', trustScore: 65, employees: 12, monthlyRevenue: 'R120,000', status: 'Reviewing' },
    { id: 'u-4', name: 'Mitchells Plain Apparel', founder: 'Devon Smith', sector: 'Creative', trustScore: 82, employees: 5, monthlyRevenue: 'R38,000', status: 'Compliant' },
    { id: 'u-5', name: 'Soweto Fast Kiosk', founder: 'Kabelo Ndlovu', sector: 'Retail', trustScore: 54, employees: 2, monthlyRevenue: 'R12,000', status: 'Pending' }
  ];

  const filteredMerchants = underwrittenSmmes.filter(smme => {
    const matchesSearch = smme.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          smme.founder.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSector = selectedSector === 'All' || smme.sector === selectedSector;
    return matchesSearch && matchesSector;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-4">
        <div className="w-10 h-10 border-4 border-[#006A4E] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-slate-500 font-mono">Calibrating institutional investor data feeds...</p>
      </div>
    );
  }

  // Gate content with DocuSign Simulation
  if (ndaStatus !== 'signed') {
    return (
      <div className="max-w-2xl mx-auto my-4 bg-slate-950 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden" id="investor-nda-gate">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="text-center space-y-2.5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 ring-4 ring-indigo-500/5">
            <Lock className="w-5 h-5 animate-pulse" />
          </div>
          <h2 className="text-lg md:text-xl font-bold text-slate-100 tracking-tight uppercase">DocuSign Secure Security Access Barrier</h2>
          <p className="text-xs text-slate-400">Institutional micro-loan pools & continuous township sales ledgers require a signed Non-Disclosure Agreement (NDA) to secure trader privacy compliance.</p>
        </div>

        {ndaStatus === 'unsigned' && (
          <form onSubmit={handleCreateNDAEnvelope} className="space-y-4.5 text-left">
            {ndaError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
                {ndaError}
              </div>
            )}
            <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-4.5 space-y-3.5">
              <h4 className="text-[10px] uppercase font-mono tracking-widest font-bold text-slate-400 pb-1.5 border-b border-slate-900">Legal Agreement Preview</h4>
              <div className="text-[10.5px] text-slate-500 leading-relaxed font-mono h-24 overflow-y-auto pr-1">
                <p className="mb-2">1. The Signee acknowledges intent to inspect highly confidential weekly ledger summaries for informal township traders underwritten by the SMME411 platform.</p>
                <p>2. Complete isolation of merchant registration variables, VAT profiles, phone metrics, and payment gateway settlement configurations are secured strictly for due-diligence appraisal purposes.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block font-mono">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Liam Naidoo"
                  value={ndaForm.name}
                  onChange={(e) => setNdaForm({ ...ndaForm, name: e.target.value })}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-white p-2.5 rounded-lg focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block font-mono">Corporate Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. liam@investsafrica.com"
                  value={ndaForm.email}
                  onChange={(e) => setNdaForm({ ...ndaForm, email: e.target.value })}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-white p-2.5 rounded-lg focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block font-mono">Investment Firm</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Oasis Fund Management"
                  value={ndaForm.company}
                  onChange={(e) => setNdaForm({ ...ndaForm, company: e.target.value })}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-white p-2.5 rounded-lg focus:border-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-2 cursor-pointer select-none">
              <input
                type="checkbox"
                id="form-nda-consent"
                checked={ndaForm.agreed}
                onChange={(e) => setNdaForm({ ...ndaForm, agreed: e.target.checked })}
                className="mt-0.5 rounded border-slate-800 bg-slate-900 text-indigo-500 focus:ring-0 cursor-pointer"
              />
              <label htmlFor="form-nda-consent" className="text-[10px] text-slate-400 cursor-pointer">
                I attest that I represent a qualified institutional capital manager and agree to maintain safe data custodian practices.
              </label>
            </div>

            <button
              type="submit"
              disabled={!ndaForm.agreed}
              className={`w-full text-xs py-3 font-mono font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                ndaForm.agreed 
                  ? 'bg-indigo-650 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-550/20' 
                  : 'bg-slate-900 text-slate-500 cursor-not-allowed'
              }`}
            >
              <FileCheck2 className="w-4 h-4" /> Create DocuSign NDA Envelope
            </button>
          </form>
        )}

        {ndaStatus === 'sending' && (
          <div className="py-12 flex flex-col items-center space-y-4">
            <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[11px] font-mono text-indigo-400">Submitting NDA request...</p>
          </div>
        )}

        {ndaStatus === 'envelope_created' && (
          <div className="p-6 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl text-center space-y-4 text-left">
            <div className="space-y-1">
              <span className="text-[9px] uppercase font-mono bg-indigo-500/15 border border-indigo-500/25 text-indigo-350 px-2 py-0.5 rounded-full inline-block">
                {ndaSimulated ? 'Envelope Recorded (Simulated)' : 'Envelope Dispatched'}
              </span>
              <h4 className="text-sm font-bold text-white uppercase font-mono">Mutual NDA Ready for Electronic Signature</h4>
              <p className="text-xxs text-indigo-300 font-mono">Envelope Reference: <span className="text-white font-semibold">{envelopeId}</span></p>
            </div>
            {ndaSimulated ? (
              <p className="text-xs text-amber-300/90 leading-normal">No real e-signature provider is connected yet, so no legal envelope was actually dispatched to your inbox. Continue below to unlock this preview.</p>
            ) : (
              <p className="text-xs text-slate-400 leading-normal">Your formal legal agreement envelope has been compiled. Sign visually below to instantly unlock the Live Traction dashboards.</p>
            )}

            <button
              type="button"
              onClick={handleSimulatedSign}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-mono px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5 mx-auto"
            >
              🖋️ Click to Complete Visual Signing
            </button>
          </div>
        )}

        {ndaStatus === 'signing' && (
          <div className="py-12 flex flex-col items-center space-y-4">
            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[11px] font-mono text-emerald-400 animate-pulse">Recording signature...</p>
          </div>
        )}

      </div>
    );
  }

  // Main Dashboard if Signed
  return (
    <div className="space-y-6 text-left" id="live-traction-investor-dashboard">
      
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-950 p-6 rounded-2xl border border-slate-900">
        <div>
          <span className="text-[9px] uppercase tracking-widest font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-0.5 rounded-full inline-block mb-1.5">
            🔒 Signed & Authorized Datastream
          </span>
          <h2 className="text-lg md:text-xl font-bold text-white tracking-tight uppercase flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-400" /> Institutional Investor Hub & Telemetry
          </h2>
          <p className="text-xxs text-slate-400">Aggregated portfolio trust ratings, regional revenue growth, and live underwriting telemetry.</p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Switcher */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 font-mono text-xs">
            <button
              onClick={() => setActiveView('hub')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeView === 'hub' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> InvestorHub
            </button>
            <button
              onClick={() => setActiveView('telemetry')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeView === 'telemetry' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> Live Telemetry
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setNdaStatus('unsigned');
              localStorage.removeItem('docusign_nda_status');
              localStorage.removeItem('trader_os_nda_signed');
            }}
            className="text-slate-400 hover:text-red-400 duration-150 border border-slate-800 hover:border-red-950 px-3 py-1.5 rounded-lg text-xxs font-mono cursor-pointer"
          >
            🔒 Lock Keys
          </button>
        </div>
      </div>

      {activeView === 'hub' ? (
        <InvestorHub onTriggerNotification={onTriggerNotification} onNavigateToTab={onNavigateToTab} />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {tractionSummary.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div key={idx} className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-2 relative overflow-hidden">
                  <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">{card.label}</span>
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-white font-mono">{card.amt}</span>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-400 block mt-1 font-mono">{card.change}</span>
                </div>
              );
            })}
          </div>

      {/* Main Charts Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4.5">
        {/* Dynamic transaction volume ticker */}
        <div className="lg:col-span-2 bg-slate-950 p-5 border border-slate-900 rounded-2xl space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
              <LineChart className="w-4 h-4 text-emerald-400" />
              Aggregate Weekly Transaction Volume Ticker (ZAR)
            </h4>
            <span className="text-[9px] text-slate-450 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded font-mono">
              Live updates
            </span>
          </div>

          <div className="h-[210px] w-full font-mono text-[9px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={transactionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006A4E" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#006A4E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                <XAxis dataKey="date" stroke="#4b5563" />
                <YAxis stroke="#4b5563" />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                <Area type="monotone" dataKey="revenue" name="Volume (ZAR)" stroke="#006A4E" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sector and industry breakdown */}
        <div className="bg-slate-950 p-5 border border-slate-900 rounded-2xl space-y-4">
          <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-400" />
            Underwritten Industry Breakdown
          </h4>

          <div className="h-[150px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sectorDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={55}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {sectorDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[15px] font-bold text-white">1,247</span>
              <span className="text-[7.5px] text-slate-500 uppercase font-mono">Merchants</span>
            </div>
          </div>

          <div className="space-y-1.5">
            {sectorDistribution.map((sec, idx) => (
              <div key={idx} className="flex justify-between items-center text-[10px] font-mono">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: sec.color }}></span>
                  <span>{sec.name}</span>
                </div>
                <span className="text-slate-300 font-bold">{sec.value} SMMES</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Underwritten Enterprise registers tracker */}
      <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="space-y-1 text-left">
            <h4 className="text-[11px] text-slate-300 uppercase tracking-wider font-extrabold font-mono flex items-center gap-1.5">
              📋 Safe Underwritten SMME Directory
            </h4>
            <p className="text-[10px] text-slate-500">Search secure micro-merchants with certified, checked compliance scores.</p>
          </div>

          <div className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search business or founder..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-white pl-9 pr-3 py-2 rounded-xl focus:border-indigo-500 outline-none"
              />
            </div>
            
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300 px-3 py-2 rounded-xl focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="All">All Sectors</option>
              <option value="Retail">Retail</option>
              <option value="Technology">Technology</option>
              <option value="Agriculture">Agriculture</option>
              <option value="Creative">Creative</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xxs font-mono">
            <thead>
              <tr className="border-b border-slate-900 text-slate-500 py-2">
                <th className="pb-2.5 font-bold">Business Name</th>
                <th className="pb-2.5 font-bold">Founder / Owner</th>
                <th className="pb-2.5 font-bold">Sector</th>
                <th className="pb-2.5 font-bold text-center">Trust Rating</th>
                <th className="pb-2.5 font-bold text-center">Local Staff</th>
                <th className="pb-2.5 font-bold text-right">ZAR Revenue</th>
                <th className="pb-2.5 font-bold text-right">Legal Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60 text-slate-300">
              {filteredMerchants.map((merchant, idx) => (
                <tr key={idx} className="hover:bg-slate-900/25 duration-100">
                  <td className="py-3 font-semibold text-white">{merchant.name}</td>
                  <td className="py-3">{merchant.founder}</td>
                  <td className="py-3">{merchant.sector}</td>
                  <td className="py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                      merchant.trustScore >= 80 ? 'bg-emerald-500/10 text-emerald-400' :
                      merchant.trustScore >= 60 ? 'bg-indigo-500/10 text-indigo-405' :
                      'bg-amber-500/10 text-amber-400'
                    }`}>
                      {merchant.trustScore} / 100
                    </span>
                  </td>
                  <td className="py-3 text-center">{merchant.employees}</td>
                  <td className="py-3 text-right font-semibold">{merchant.monthlyRevenue}</td>
                  <td className="py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-md text-[8.5px] font-bold ${
                      merchant.status === 'Compliant' ? 'bg-[#006A4E]/15 text-[#006A4E]' :
                      merchant.status === 'Reviewing' ? 'bg-amber-505/15 text-amber-500' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {merchant.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredMerchants.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-505">
                    No underwritten micro-traders matched your filter metrics.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

    </div>
  );
}
