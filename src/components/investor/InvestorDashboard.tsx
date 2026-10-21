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
import { submitInvestorCommitment, getInvestorEvidence, listInvestorCommitments, confirmInvestorCommitment, declineInvestorCommitment, InvestorEvidence, InvestorCommitment } from '../../lib/investor/InvestorCommitments';
import { api, parseApiErrorMessage } from '../../lib/api/APIClient';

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

  // Real traction data -- replaces the previously 100% hardcoded
  // "Live Traction" telemetry (fake weekly revenue ticker, fake sector
  // breakdown, five fabricated named businesses) with real aggregate
  // evidence (GET /api/impact/investor-evidence, backed by the real
  // fact_business_funding/fact_jobs_created tables) and the real business
  // directory (GET /api/business).
  const [evidence, setEvidence] = useState<InvestorEvidence | null>(null);
  const [realBusinesses, setRealBusinesses] = useState<any[]>([]);
  const [telemetryLoading, setTelemetryLoading] = useState(false);

  const loadRealTelemetry = async () => {
    setTelemetryLoading(true);
    try {
      const [ev, bizRes] = await Promise.all([
        getInvestorEvidence().catch(() => null),
        api.get<{ success: boolean; businesses: any[] }>('/business').catch(() => ({ success: false, businesses: [] }))
      ]);
      setEvidence(ev);
      setRealBusinesses(bizRes.businesses || []);
    } finally {
      setTelemetryLoading(false);
    }
    // Admin-only: 403s silently for a non-admin viewer, which is fine --
    // this panel only ever renders rows if the caller could actually see them.
    listInvestorCommitments().then(setPendingCommitments).catch(() => setPendingCommitments([]));
  };

  // Admin-only confirm/decline panel for real capital commitments -- the
  // backend enforces the admin role; a non-admin viewer just sees an empty
  // panel (the list call above fails silently for them).
  const [pendingCommitments, setPendingCommitments] = useState<InvestorCommitment[]>([]);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [bankRefInput, setBankRefInput] = useState('');
  const [adminActionBusy, setAdminActionBusy] = useState(false);

  const handleAdminConfirm = async (id: string) => {
    if (!bankRefInput.trim()) return;
    setAdminActionBusy(true);
    try {
      const result = await confirmInvestorCommitment(id, bankRefInput.trim());
      if (result.success) {
        if (onTriggerNotification) onTriggerNotification("Commitment Confirmed ✓", `R${(result.amount || 0).toLocaleString()} credited to the business's real funding total.`, "success");
        setConfirmingId(null);
        setBankRefInput('');
        await loadRealTelemetry();
      } else if (onTriggerNotification) {
        onTriggerNotification("Could Not Confirm", result.error || 'Unknown error', "alert");
      }
    } finally {
      setAdminActionBusy(false);
    }
  };

  const handleAdminDecline = async (id: string) => {
    setAdminActionBusy(true);
    try {
      await declineInvestorCommitment(id, 'Declined by admin review');
      await loadRealTelemetry();
    } catch (err: any) {
      if (onTriggerNotification) onTriggerNotification("Could Not Decline", err?.message, "alert");
    } finally {
      setAdminActionBusy(false);
    }
  };

  // Investment interest form (real, backend-recorded expression of
  // interest -- see submitInvestorCommitment)
  const [interestBusinessId, setInterestBusinessId] = useState<string | null>(null);
  const [commitmentAmount, setCommitmentAmount] = useState<number>(250000);
  const [commitmentInstrument, setCommitmentInstrument] = useState<'equity' | 'debt' | 'revenue_share'>('equity');
  const [commitmentNote, setCommitmentNote] = useState('');
  const [commitmentSubmitting, setCommitmentSubmitting] = useState(false);
  const [commitmentSuccessId, setCommitmentSuccessId] = useState<string | null>(null);

  const handleSubmitCommitment = async () => {
    if (!interestBusinessId) return;
    setCommitmentSubmitting(true);
    try {
      const commitment = await submitInvestorCommitment({
        investorName: ndaForm.name || 'Prospective Investor',
        investorEmail: ndaForm.email || '',
        investorCompany: ndaForm.company || '',
        amount: commitmentAmount,
        instrument: commitmentInstrument,
        businessId: interestBusinessId,
        note: commitmentNote || undefined
      });
      setCommitmentSuccessId(commitment.id);
      if (onTriggerNotification) {
        onTriggerNotification(
          "Interest Recorded ✓",
          `Your ${commitmentInstrument} interest of R${commitmentAmount.toLocaleString()} is pending -- no funds have moved. Our team will follow up to arrange the real transfer.`,
          "success"
        );
      }
    } catch (err: any) {
      if (onTriggerNotification) onTriggerNotification("Could Not Submit", err?.message || 'Please try again.', "alert");
    } finally {
      setCommitmentSubmitting(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ndaStatus === 'signed' && activeView === 'telemetry') {
      loadRealTelemetry();
    }
  }, [ndaStatus, activeView]);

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
    // with a fabricated envelope ID. Uses the shared `api` client (not a
    // plain fetch) so the real CSRF token this global middleware requires
    // on every mutating request is actually attached.
    try {
      const data: any = await api.post('/investor/nda', ndaForm);

      setEnvelopeId(data.envelopeId);
      setNdaSimulated(!!data.simulated);
      setNdaStatus('envelope_created');
      if (onTriggerNotification) {
        onTriggerNotification(
          data.simulated ? "Envelope Recorded (Simulated) ✓" : "Envelope Dispatched ✓",
          data.simulated
            ? "No real e-signature provider is connected yet, so no legal envelope was actually dispatched."
            : `A real DocuSign signing request has been emailed to ${ndaForm.email}.`,
          "success"
        );
      }
    } catch (err: any) {
      setNdaStatus('unsigned');
      const message = parseApiErrorMessage(err, 'NDA e-signature is not available right now.');
      setNdaError(message);
      if (onTriggerNotification) {
        onTriggerNotification("NDA Unavailable", message, "alert");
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
        onTriggerNotification("NDA Signature Recorded (Simulated) ✓", "Institutional portfolio pools unlocked for this preview. No real e-signature provider is connected, so no legal envelope was dispatched.", "success");
      }
    }, 1500);
  };

  // Real DocuSign envelopes are signed remotely -- DocuSign emails the
  // signer a real signing link, which they open and complete outside this
  // app. This never trusts a client-side "I signed it" claim: it asks the
  // backend to check the REAL envelope status against DocuSign's own API
  // (backend/lib/docusign.js), and only unlocks the gated dashboard when
  // DocuSign itself reports the envelope as completed.
  const handleCheckRealNdaStatus = async () => {
    if (!envelopeId) return;
    setNdaStatus('signing');
    try {
      const response = await fetch(`/api/investor/nda/${envelopeId}/status`);
      const data = await response.json();

      if (data.success && data.status === 'completed') {
        setNdaStatus('signed');
        try {
          localStorage.setItem('docusign_nda_status', 'signed');
          localStorage.setItem('trader_os_nda_signed', 'true');
        } catch (e) {}
        if (onTriggerNotification) {
          onTriggerNotification("NDA Signature Confirmed ✓", "DocuSign confirms this envelope is fully executed. Institutional portfolio pools are now unlocked.", "success");
        }
      } else {
        setNdaStatus('envelope_created');
        if (onTriggerNotification) {
          onTriggerNotification(
            "Not Yet Signed",
            data.success
              ? `DocuSign reports this envelope's status as "${data.status}" -- check your email (${ndaForm.email}) for the signing link and try again once you've completed it.`
              : (data.message || 'Could not check the envelope status right now.'),
            "alert"
          );
        }
      }
    } catch (err: any) {
      setNdaStatus('envelope_created');
      if (onTriggerNotification) {
        onTriggerNotification("Status Check Failed", err?.message || 'Could not reach the NDA status service. Please try again.', "alert");
      }
    }
  };

  // Real aggregated portfolio numbers -- computed from evidence (real
  // fact-table aggregates) and the real business directory, never
  // hardcoded. A funding rate needs at least one real business to be
  // meaningful.
  const avgTrustScore = realBusinesses.length > 0
    ? Math.round(realBusinesses.reduce((sum, b) => sum + Number(b.trust_score || 0), 0) / realBusinesses.length)
    : 0;

  const tractionSummary = [
    { label: 'Real Capital Unlocked', amt: `R ${(evidence?.total_funding_unlocked || 0).toLocaleString()}`, change: 'Confirmed loan disbursements + investor commitments', trend: 'up', icon: DollarSign, color: 'text-emerald-400 bg-emerald-500/10' },
    { label: 'Registered Businesses', amt: `${evidence?.total_businesses ?? realBusinesses.length}`, change: `${evidence?.new_businesses_30d || 0} new in last 30 days`, trend: 'up', icon: Users, color: 'text-[#006A4E] bg-[#006A4E]/10' },
    { label: 'Avg Trust Score (Real)', amt: `${avgTrustScore} / 100`, change: `Across ${realBusinesses.length} real businesses`, trend: 'stable', icon: Award, color: 'text-indigo-400 bg-indigo-500/10' },
    { label: 'Businesses Funded', amt: `${evidence?.businesses_funded ?? 0}`, change: `${evidence?.jobs_created ?? 0} real jobs created`, trend: 'up', icon: TrendingUp, color: 'text-amber-400 bg-amber-500/10' }
  ];

  // Real trust-score distribution across actual businesses -- replaces the
  // previous fake weekly revenue ticker with something genuinely derivable
  // from real data.
  const trustScoreBuckets = [
    { label: '0-25', min: 0, max: 25 },
    { label: '25-50', min: 25, max: 50 },
    { label: '50-75', min: 50, max: 75 },
    { label: '75-100', min: 75, max: 101 }
  ];
  const trustDistributionData = trustScoreBuckets.map(bucket => ({
    date: bucket.label,
    revenue: realBusinesses.filter(b => {
      const s = Number(b.trust_score || 0);
      return s >= bucket.min && s < bucket.max;
    }).length
  }));

  const sectorColors = ['#006A4E', '#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899'];
  const sectorCounts = realBusinesses.reduce((acc: Record<string, number>, b) => {
    const sector = b.industry || 'Uncategorized';
    acc[sector] = (acc[sector] || 0) + 1;
    return acc;
  }, {});
  const sectorDistribution = Object.entries(sectorCounts).map(([name, value], idx) => ({
    name,
    value: value as number,
    color: sectorColors[idx % sectorColors.length]
  }));

  const filteredMerchants = realBusinesses.filter(b => {
    const name = b.business_name || b.name || '';
    const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSector = selectedSector === 'All' || b.industry === selectedSector;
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
                  ? 'bg-indigo-600 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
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
              <span className="text-[9px] uppercase font-mono bg-indigo-500/15 border border-indigo-500/25 text-indigo-300 px-2 py-0.5 rounded-full inline-block">
                {ndaSimulated ? 'Envelope Recorded (Simulated)' : 'Envelope Dispatched'}
              </span>
              <h4 className="text-sm font-bold text-white uppercase font-mono">Mutual NDA Ready for Electronic Signature</h4>
              <p className="text-xxs text-indigo-300 font-mono">Envelope Reference: <span className="text-white font-semibold">{envelopeId}</span></p>
            </div>
            {ndaSimulated ? (
              <>
                <p className="text-xs text-amber-300/90 leading-normal">No real e-signature provider is connected yet, so no legal envelope was actually dispatched to your inbox. Continue below to unlock this preview.</p>
                <button
                  type="button"
                  onClick={handleSimulatedSign}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-mono px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5 mx-auto"
                >
                  🖋️ Click to Complete Visual Signing
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-400 leading-normal">A real DocuSign signing request has been emailed to <span className="text-white font-semibold">{ndaForm.email}</span>. Open it, complete the signature there, then come back and check your status below.</p>
                <button
                  type="button"
                  onClick={handleCheckRealNdaStatus}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-mono px-5 py-2.5 rounded-xl shadow-md cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5 mx-auto"
                >
                  🔄 I've Signed -- Check Status
                </button>
              </>
            )}
          </div>
        )}

        {ndaStatus === 'signing' && (
          <div className="py-12 flex flex-col items-center space-y-4">
            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[11px] font-mono text-emerald-400 animate-pulse">{ndaSimulated ? 'Recording signature...' : 'Checking DocuSign status...'}</p>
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
              Real Trust Score Distribution
            </h4>
            <span className="text-[9px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded font-mono">
              {telemetryLoading ? 'Loading...' : `${realBusinesses.length} businesses`}
            </span>
          </div>

          <div className="h-[210px] w-full font-mono text-[9px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trustDistributionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006A4E" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#006A4E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                <XAxis dataKey="date" stroke="#4b5563" />
                <YAxis stroke="#4b5563" allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                <Area type="monotone" dataKey="revenue" name="Businesses" stroke="#006A4E" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sector and industry breakdown */}
        <div className="bg-slate-950 p-5 border border-slate-900 rounded-2xl space-y-4">
          <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-400" />
            Real Industry Breakdown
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
              <span className="text-[15px] font-bold text-white">{realBusinesses.length}</span>
              <span className="text-[7.5px] text-slate-500 uppercase font-mono">Businesses</span>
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

      {/* Admin-only: pending real capital commitments awaiting confirmation.
          Renders empty for a non-admin viewer (the list call 403s silently). */}
      {pendingCommitments.filter(c => c.status === 'pending').length > 0 && (
        <div className="bg-slate-950 border border-amber-900/30 rounded-2xl p-5 space-y-3">
          <h4 className="text-[11px] text-amber-300 uppercase tracking-wider font-extrabold font-mono flex items-center gap-1.5">
            ⏳ Pending Capital Commitments (Admin Review)
          </h4>
          <div className="space-y-2">
            {pendingCommitments.filter(c => c.status === 'pending').map(c => (
              <div key={c.id} className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-white font-bold">{c.investorCompany}</span>
                    <span className="text-slate-500 font-mono text-[10px] block">{c.investorName} · {c.investorEmail}</span>
                  </div>
                  <span className="text-emerald-400 font-mono font-bold">R {c.amount.toLocaleString()} ({c.instrument})</span>
                </div>
                {c.note && <p className="text-[10.5px] text-slate-400">{c.note}</p>}
                {confirmingId === c.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Real bank confirmation reference"
                      value={bankRefInput}
                      onChange={(e) => setBankRefInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                    <button onClick={() => handleAdminConfirm(c.id)} disabled={adminActionBusy || !bankRefInput.trim()} className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white text-xxs font-mono font-bold uppercase px-3 rounded-lg cursor-pointer">Confirm</button>
                    <button onClick={() => setConfirmingId(null)} className="text-slate-500 hover:text-slate-300 text-xxs px-2">Cancel</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmingId(c.id)} className="bg-amber-600 hover:bg-amber-500 text-white text-xxs font-mono font-bold uppercase px-3 py-1 rounded-lg cursor-pointer">Confirm Received</button>
                    <button onClick={() => handleAdminDecline(c.id)} disabled={adminActionBusy} className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xxs font-mono font-bold uppercase px-3 py-1 rounded-lg cursor-pointer">Decline</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Underwritten Enterprise registers tracker */}
      <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="space-y-1 text-left">
            <h4 className="text-[11px] text-slate-300 uppercase tracking-wider font-extrabold font-mono flex items-center gap-1.5">
              📋 Real Business Directory
            </h4>
            <p className="text-[10px] text-slate-500">Search real registered businesses by name and industry.</p>
          </div>

          <div className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search business name..."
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
              {Object.keys(sectorCounts).map(sector => (
                <option key={sector} value={sector}>{sector}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xxs font-mono">
            <thead>
              <tr className="border-b border-slate-900 text-slate-500 py-2">
                <th className="pb-2.5 font-bold">Business Name</th>
                <th className="pb-2.5 font-bold">Sector</th>
                <th className="pb-2.5 font-bold text-center">Trust Rating</th>
                <th className="pb-2.5 font-bold text-center">Staff</th>
                <th className="pb-2.5 font-bold text-right">Funding Received</th>
                <th className="pb-2.5 font-bold text-right">Verification</th>
                <th className="pb-2.5 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60 text-slate-300">
              {filteredMerchants.map((biz) => {
                const trustScore = Number(biz.trust_score || 0);
                const verification = biz.verification_state || 'unverified';
                return (
                <tr key={biz.id} className="hover:bg-slate-900/25 duration-100">
                  <td className="py-3 font-semibold text-white">{biz.business_name || biz.name}</td>
                  <td className="py-3">{biz.industry || 'Uncategorized'}</td>
                  <td className="py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                      trustScore >= 80 ? 'bg-emerald-500/10 text-emerald-400' :
                      trustScore >= 60 ? 'bg-indigo-500/10 text-indigo-400' :
                      'bg-amber-500/10 text-amber-400'
                    }`}>
                      {trustScore} / 100
                    </span>
                  </td>
                  <td className="py-3 text-center">{biz.employee_count ?? '—'}</td>
                  <td className="py-3 text-right font-semibold">R {Number(biz.funding_received || 0).toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-md text-[8.5px] font-bold ${
                      verification === 'verified' ? 'bg-[#006A4E]/15 text-[#006A4E]' :
                      verification === 'pending' ? 'bg-amber-500/15 text-amber-500' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {verification}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => setInterestBusinessId(biz.id)}
                      className="text-[9px] font-mono font-bold text-indigo-400 hover:text-indigo-300 uppercase cursor-pointer"
                    >
                      Express Interest
                    </button>
                  </td>
                </tr>
                );
              })}
              {filteredMerchants.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    {telemetryLoading ? 'Loading real business directory...' : 'No businesses matched your filter metrics.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* REAL CAPITAL COMMITMENT MODAL -- records a real, admin-confirmed
          expression of interest (backend/routes/investor-commitments.js).
          Submitting this never moves money by itself. */}
      {interestBusinessId && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-left">
            {commitmentSuccessId ? (
              <div className="text-center space-y-3 py-4">
                <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto" />
                <h3 className="text-sm font-bold text-white uppercase font-mono">Interest Recorded</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Your expression of interest is pending -- no funds have moved. Our team will follow up to arrange the real transfer before anything is credited.
                </p>
                <button
                  onClick={() => { setInterestBusinessId(null); setCommitmentSuccessId(null); setCommitmentNote(''); }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-mono px-5 py-2 rounded-xl cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white uppercase font-mono">Express Investment Interest</h3>
                  <button onClick={() => setInterestBusinessId(null)} className="text-slate-500 hover:text-white text-xs font-bold cursor-pointer">✕</button>
                </div>
                <p className="text-[10.5px] text-slate-400 leading-relaxed">
                  This records a real expression of interest for our team to follow up on -- it is not a binding commitment and no money moves until a real bank transfer is confirmed.
                </p>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase text-slate-400 font-mono block">Ticket Size (ZAR)</label>
                  <input
                    type="number"
                    min={1000}
                    value={commitmentAmount}
                    onChange={(e) => setCommitmentAmount(Number(e.target.value))}
                    className="w-full text-xs font-mono bg-slate-950 border border-slate-800 text-white p-2.5 rounded-lg focus:border-indigo-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase text-slate-400 font-mono block">Instrument</label>
                  <select
                    value={commitmentInstrument}
                    onChange={(e: any) => setCommitmentInstrument(e.target.value)}
                    className="w-full text-xs font-mono bg-slate-950 border border-slate-800 text-slate-200 p-2.5 rounded-lg focus:border-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="equity">Equity</option>
                    <option value="debt">Debt</option>
                    <option value="revenue_share">Revenue Share</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase text-slate-400 font-mono block">Note (optional)</label>
                  <textarea
                    value={commitmentNote}
                    onChange={(e) => setCommitmentNote(e.target.value)}
                    rows={2}
                    className="w-full text-xs font-mono bg-slate-950 border border-slate-800 text-white p-2.5 rounded-lg focus:border-indigo-500 outline-none resize-none"
                  />
                </div>
                <button
                  onClick={handleSubmitCommitment}
                  disabled={commitmentSubmitting || commitmentAmount <= 0}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white text-xs font-bold font-mono py-3 rounded-xl cursor-pointer"
                >
                  {commitmentSubmitting ? 'Submitting...' : 'Submit Expression of Interest'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
