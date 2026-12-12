// src/components/investor/InvestorPitchHub.tsx
import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';
import { 
  Landmark, 
  TrendingUp, 
  TrendingDown, 
  Download, 
  Calendar, 
  ShieldAlert, 
  Compass, 
  Users, 
  LineChart, 
  PieChart as LucidePie, 
  Map, 
  Search,
  CheckCircle,
  FileText,
  Briefcase,
  Layers,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Cpu,
  Tv
} from 'lucide-react';
import { Card } from '../ui/Card';

import { investmentTracks, InvestmentTrack } from '../../lib/investment/tracks';
import { SpazaFranchiseCard, PaymentGatewayCard, SpeedpointDevicesCard, FullEcosystemCard } from '../investment/InvestmentCards';
import { FourTrackComparisonTable } from '../investment/FourTrackComparison';
import { InvestmentCalculator } from '../investment/InvestmentCalculator';
import { CohortPerformanceDashboard } from './CohortPerformanceDashboard';
import { BusinessDNADisplay } from '../dna/BusinessDNADisplay';
import { InvestorDashboard } from './InvestorDashboard';
import { ILLUSTRATIVE_PORTFOLIO_TOTAL, ILLUSTRATIVE_TRUST_TIERS } from '../../lib/investor/illustrativePortfolioSample';
import { useNdaGate } from '../../lib/investor/useNdaGate';
import { api, parseApiErrorMessage } from '../../lib/api/APIClient';

interface InvestorPitchHubProps {
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function InvestorPitchHub({ onTriggerNotification }: InvestorPitchHubProps) {
  // NDA State. Previously this component maintained its own independent
  // copy of the NDA-gate logic from InvestorDashboard.tsx, and it had
  // drifted into a much more serious bug: handleSignNDA marked the NDA as
  // signed the instant an envelope was CREATED -- i.e. the moment DocuSign
  // emailed the signer a link, before they had opened it or signed
  // anything, real or simulated. Sharing one hook (src/lib/investor/
  // useNdaGate.ts) means there's exactly one place this logic can go
  // wrong, and it only ever unlocks on a verified real signature (or an
  // explicitly simulated one outside production).
  const [ndaForm, setNdaForm] = useState({ name: '', email: '', firm: '', agreed: false });
  const { ndaStatus, ndaSimulated, ndaError, createEnvelope, confirmSimulatedSign, checkRealStatus } =
    useNdaGate('trader_os_nda', onTriggerNotification);
  const ndaSigned = ndaStatus === 'signed';

  // active subtab within Pitch Hub: 'tracks' | 'telemetry' | 'cohorts' | 'dna' | 'traction_dashboard'
  const [subTab, setSubTab] = useState<'tracks' | 'telemetry' | 'cohorts' | 'dna' | 'traction_dashboard'>('tracks');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('full_ecosystem');

  // Region & Risk filter states from old Dataroom
  const [selectedRegionFilter, setSelectedRegionFilter] = useState<string>('All');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>('All');
  const [exportLoading, setExportLoading] = useState<string | null>(null);
  const [weeklyReportSubscribed, setWeeklyReportSubscribed] = useState(false);

  // Old mock dataset for the Dataroom dashboard (fully integrated).
  // portfolio.total and riskProfiles' counts are sourced from the same
  // ILLUSTRATIVE_PORTFOLIO_TOTAL/ILLUSTRATIVE_TRUST_TIERS InvestorHub.tsx
  // uses, rather than this file's own separate, non-reconciling copy of
  // "the same" population's trust-tier breakdown (previously 345/512/290/100
  // here vs 412/528/224/83 there, for what's meant to be the same 1,247
  // businesses). capitalDeployed is derived from a stated average ticket
  // size so it no longer coincidentally equals InvestorHub's unrelated
  // single-month verified-revenue figure.
  const [metrics, setMetrics] = useState({
    portfolio: { total: ILLUSTRATIVE_PORTFOLIO_TOTAL, active: 892, growth: 0.23, capitalDeployed: ILLUSTRATIVE_PORTFOLIO_TOTAL * 29500 },
    cohorts: [
      { month: 'Month 1', retentionRate: 100, activeBusinesses: ILLUSTRATIVE_PORTFOLIO_TOTAL },
      { month: 'Month 2', retentionRate: 94, activeBusinesses: 1172 },
      { month: 'Month 3', retentionRate: 88, activeBusinesses: 1097 },
      { month: 'Month 4', retentionRate: 85, activeBusinesses: 1059 },
      { month: 'Month 5', retentionRate: 83, activeBusinesses: 1035 },
      { month: 'Month 6', retentionRate: 81, activeBusinesses: 1010 }
    ],
    riskProfiles: [
      { name: ILLUSTRATIVE_TRUST_TIERS[0].name, value: ILLUSTRATIVE_TRUST_TIERS[0].count, color: '#10b981', desc: 'Pre-qualified low-coupon commercial capital' },
      { name: ILLUSTRATIVE_TRUST_TIERS[1].name, value: ILLUSTRATIVE_TRUST_TIERS[1].count, color: '#3b82f6', desc: 'Standard cooperative microcredit lines' },
      { name: ILLUSTRATIVE_TRUST_TIERS[2].name, value: ILLUSTRATIVE_TRUST_TIERS[2].count, color: '#f59e0b', desc: 'Assigned mentorship guidance' },
      { name: ILLUSTRATIVE_TRUST_TIERS[3].name, value: ILLUSTRATIVE_TRUST_TIERS[3].count, color: '#ef4444', desc: 'Restricted matching pending literacy' }
    ],
    scoreDistribution: [
      { range: '0-20', count: 18 },
      { range: '21-40', count: 82 },
      { range: '41-50', count: 195 },
      { range: '51-60', count: 320 },
      { range: '61-70', count: 285 },
      { range: '71-80', count: 210 },
      { range: '81-90', count: 98 },
      { range: '91-100', count: 39 }
    ],
    regionalHeatmaps: [
      { region: 'Gugulethu, WC', spazaCount: 342, volumeZAR: 2450000, riskLevel: 'Moderate' },
      { region: 'Khayelitsha, WC', spazaCount: 412, volumeZAR: 3210000, riskLevel: 'Pristine' },
      { region: 'Soweto, GP', spazaCount: 298, volumeZAR: 2890000, riskLevel: 'Moderate' },
      { region: 'Mitchells Plain, WC', spazaCount: 125, volumeZAR: 980000, riskLevel: 'Substandard' },
      { region: 'Alexandria, GP', spazaCount: 70, volumeZAR: 510000, riskLevel: 'High-Risk' }
    ]
  });

  const ndaSubmitting = ndaStatus === 'sending';

  const handleSignNDA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ndaForm.name || !ndaForm.email || !ndaForm.agreed) {
      if (onTriggerNotification) {
        onTriggerNotification("Missing Fields", "Please complete all fields and acknowledge the NDA terms.", "alert");
      }
      return;
    }
    // Creating the envelope is NOT the same as signing it -- the hook
    // only ever reports ndaStatus: 'signed' once a real signature is
    // verified against DocuSign (or, outside production, an explicitly
    // simulated one). This used to set ndaSigned=true right here,
    // unlocking the whole Pitch Hub before anyone had signed anything.
    await createEnvelope({ name: ndaForm.name, email: ndaForm.email, company: ndaForm.firm });
  };

  const handleExportPdf = () => {
    const doc = new jsPDF();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 297, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('SMME411 Investor Pitch Hub -- Portfolio Summary', 15, 25);

    doc.setFontSize(9);
    doc.setTextColor(251, 191, 36);
    doc.text('ILLUSTRATIVE SAMPLE DATA -- not yet backed by live portfolio figures', 15, 33);

    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}`, 15, 41);

    let y = 56;
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text('Portfolio Telemetry', 15, y);
    y += 8;
    [
      [`Total Portfolios`, `${metrics.portfolio.total.toLocaleString()}`],
      [`Active Ledgering`, `${metrics.portfolio.active.toLocaleString()}`],
      [`MoM Growth Rate`, `+${metrics.portfolio.growth * 100}%`],
      [`Total Underwriting`, `R ${(metrics.portfolio.capitalDeployed / 1000000).toFixed(2)}M`]
    ].forEach(([label, val]) => {
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text(label, 20, y);
      doc.setTextColor(255, 255, 255);
      doc.text(val, 130, y);
      y += 8;
    });

    y += 6;
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text('Regional Heatmap', 15, y);
    y += 8;
    metrics.regionalHeatmaps.forEach(h => {
      doc.setFontSize(9.5);
      doc.setTextColor(148, 163, 184);
      doc.text(`${h.region} (${h.spazaCount} stores, ${h.riskLevel})`, 20, y);
      doc.setTextColor(255, 255, 255);
      doc.text(`R ${h.volumeZAR.toLocaleString()}`, 155, y);
      y += 7;
    });

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('SMME411 South Africa Operating System -- Investor Pitch Hub Preview Export', 15, 285);

    doc.save(`smme411-investor-pitch-summary-${Date.now()}.pdf`);
  };

  const handleExport = async (type: 'PDF' | 'CSV' | 'WEEKLY') => {
    if (type === 'WEEKLY') {
      setExportLoading('WEEKLY');
      try {
        if (weeklyReportSubscribed) {
          await api.post('/investor/unsubscribe-weekly-report', { email: ndaForm.email });
          setWeeklyReportSubscribed(false);
          if (onTriggerNotification) {
            onTriggerNotification("Unsubscribed", "You will no longer receive the weekly platform report.", "info");
          }
        } else {
          await api.post('/investor/subscribe-weekly-report', {
            email: ndaForm.email,
            name: ndaForm.name,
            firm: ndaForm.firm
          });
          setWeeklyReportSubscribed(true);
          if (onTriggerNotification) {
            onTriggerNotification(
              "Subscribed ✓",
              `A real weekly platform report (live business/certification counts, sent weekly) will be emailed to ${ndaForm.email}.`,
              "success"
            );
          }
        }
      } catch (err) {
        if (onTriggerNotification) {
          onTriggerNotification("Request Failed", parseApiErrorMessage(err, 'Could not update your subscription. Please try again.'), "alert");
        }
      } finally {
        setExportLoading(null);
      }
      return;
    }

    setExportLoading(type);
    setTimeout(() => {
      setExportLoading(null);

      if (type === 'PDF') {
        handleExportPdf();
        if (onTriggerNotification) {
          onTriggerNotification("Report Downloaded ✓", "Illustrative Portfolio Summary PDF saved to your device.", "success");
        }
        return;
      }

      const headers = 'Region,Spaza Count,Volume (ZAR),Risk Level\n';
      const rows = metrics.regionalHeatmaps.map(h => `${h.region},${h.spazaCount},${h.volumeZAR},${h.riskLevel}`).join('\n');
      const blob = new Blob([headers + rows], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'investor-regional-heatmaps.csv';
      a.click();
      URL.revokeObjectURL(url);
      if (onTriggerNotification) {
        onTriggerNotification("Export Downloaded ✓", "Illustrative regional heatmap data saved as CSV.", "success");
      }
    }, 800);
  };

  // Filter heatmaps dynamically
  const filteredHeatmaps = metrics.regionalHeatmaps.filter(item => {
    const regionMatch = selectedRegionFilter === 'All' || item.region.includes(selectedRegionFilter);
    const riskMatch = selectedRiskFilter === 'All' || item.riskLevel === selectedRiskFilter;
    return regionMatch && riskMatch;
  });

  const selectedTrack = investmentTracks.find(t => t.id === selectedTrackId) || investmentTracks[3];

  // NDA signature GATE view
  if (!ndaSigned) {
    return (
      <Card radius="3xl" className="shadow-xl max-w-2xl mx-auto space-y-6" id="nda-signature-barrier">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
            <Landmark className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="font-extrabold text-slate-100 text-base tracking-tight">SMME411 Investment Hub Signature Barrier</h2>
          <p className="text-xxs text-slate-400">Please sign the mutual Non-Disclosure Agreement (NDA) to inspect formal funding tracks & B-BBEE securitized pools.</p>
        </div>

        {ndaStatus === 'unsigned' && (
        <form onSubmit={handleSignNDA} className="space-y-4">
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3.5 text-xxs">
            {ndaError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-300 text-[10px]">
                {ndaError}
              </div>
            )}
            <h4 className="font-bold text-slate-300 uppercase tracking-wider font-mono">Mutual Non-Disclosure Agreement Statement</h4>
            <div className="h-32 overflow-y-auto pr-1 text-slate-500 leading-normal space-y-2 border-b border-slate-900 pb-3">
              <p>This Non-Disclosure Agreement defines guidelines concerning the evaluation of the <strong>SMME411 OS</strong> proprietary financial assets and pilot operations data.</p>
              <p>1. <strong>Confidential Information:</strong> Disclosures include underwritten spaza merchant ledgers, custom payment gateway margins, Speedpoint device bulk rental procurement rates, and IRR model parameters.</p>
              <p>2. <strong>Restricted Usage:</strong> The recipient agrees to view this model solely for investment appraisal. Commercial adaptation or direct bypass is forbidden.</p>
              <p>3. <strong>Data Security:</strong> Simulated databases and API formats must remain protected within preview contexts.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] text-slate-400">Full Signature Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Johnathan Doe"
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-100 font-sans focus:border-indigo-500"
                  value={ndaForm.name}
                  onChange={e => setNdaForm({...ndaForm, name: e.target.value})}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] text-slate-400">Corporate Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. john@venturcapital.co.za"
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-100 font-sans focus:border-indigo-500"
                  value={ndaForm.email}
                  onChange={e => setNdaForm({...ndaForm, email: e.target.value})}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] text-slate-400">Institution / Firm Name</label>
                <input
                  type="text"
                  placeholder="e.g. Cape Venture Funds"
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-100 font-sans focus:border-indigo-500"
                  value={ndaForm.firm}
                  onChange={e => setNdaForm({...ndaForm, firm: e.target.value})}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-2">
              <input
                type="checkbox"
                id="nda-agree-check"
                className="mt-0.5 rounded border-slate-800 bg-slate-900 text-indigo-600 focus:ring-0 cursor-pointer"
                checked={ndaForm.agreed}
                onChange={e => setNdaForm({...ndaForm, agreed: e.target.checked})}
              />
              <label htmlFor="nda-agree-check" className="text-[10px] text-slate-400 cursor-pointer user-select-none">
                I attest that I represent a qualified investment delegate and accept continuous NDA security custody rules.
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={ndaSubmitting}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase text-xxs tracking-widest rounded-xl shadow-lg transition-all disabled:opacity-50"
          >
            {ndaSubmitting ? 'Submitting...' : 'Acknowledge Terms & Unlock Pitch Hub →'}
          </button>
        </form>
        )}

        {ndaStatus === 'envelope_created' && (
          <div className="p-5 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl text-center space-y-3.5">
            <span className="text-[9px] uppercase font-mono bg-indigo-500/15 border border-indigo-500/25 text-indigo-300 px-2 py-0.5 rounded-full inline-block">
              {ndaSimulated ? 'Envelope Recorded (Simulated)' : 'Envelope Dispatched'}
            </span>
            {ndaSimulated ? (
              <>
                <p className="text-xxs text-amber-300/90 leading-normal">No real e-signature provider is connected yet, so no legal envelope was actually dispatched. Continue below to unlock this preview.</p>
                <button
                  type="button"
                  onClick={confirmSimulatedSign}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-bold uppercase px-5 py-2.5 rounded-xl shadow-md cursor-pointer"
                >
                  🖋️ Click to Complete Visual Signing
                </button>
              </>
            ) : (
              <>
                <p className="text-xxs text-slate-400 leading-normal">A real DocuSign signing request has been emailed to <span className="text-slate-100 font-semibold">{ndaForm.email}</span>. Open it, complete the signature there, then come back and check your status.</p>
                <button
                  type="button"
                  onClick={checkRealStatus}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-bold uppercase px-5 py-2.5 rounded-xl shadow-md cursor-pointer"
                >
                  🔄 I've Signed -- Check Status
                </button>
              </>
            )}
          </div>
        )}

        {ndaStatus === 'signing' && (
          <div className="py-10 flex flex-col items-center space-y-3">
            <div className="w-7 h-7 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[11px] font-mono text-indigo-400 animate-pulse">{ndaSimulated ? 'Recording signature...' : 'Checking DocuSign status...'}</p>
          </div>
        )}
      </Card>
    );
  }

  // Pitch Hub MAIN view
  return (
    <Card radius="3xl" padding="sm" className="shadow-xl space-y-6" id="investor-pitch-hub-panel">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-indigo-400" />
            <h2 className="font-extrabold text-slate-100 text-base">
              Investor Pitch Hub & SMME411 Securitization
            </h2>
            <span className="text-[8px] bg-slate-950 border border-slate-800 px-2.5 py-0.5 rounded-full text-indigo-400 font-bold uppercase font-mono tracking-wider">
              NDA Validated ✓
            </span>
          </div>
          <p className="text-xxs text-slate-400 font-sans mt-0.5">Explore our four investment tracks and review continous underwritten telemetry cohorts</p>
        </div>

        {/* SUBTAB BAR SWITCH */}
        <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl text-xxs font-mono shrink-0 gap-1 overflow-x-auto max-w-full">
          <button
            onClick={() => setSubTab('tracks')}
            className={`px-3 py-1.5 rounded-lg font-black uppercase transition-all whitespace-nowrap ${
              subTab === 'tracks' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Venture Tracks
          </button>
          <button
            onClick={() => setSubTab('traction_dashboard')}
            className={`px-3 py-1.5 rounded-lg font-black uppercase transition-all whitespace-nowrap ${
              subTab === 'traction_dashboard' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            📈 Live Traction
          </button>
          <button
            onClick={() => setSubTab('telemetry')}
            className={`px-3 py-1.5 rounded-lg font-black uppercase transition-all whitespace-nowrap ${
              subTab === 'telemetry' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Auditable Telemetry
          </button>
          <button
            onClick={() => setSubTab('cohorts')}
            className={`px-3 py-1.5 rounded-lg font-black uppercase transition-all whitespace-nowrap ${
              subTab === 'cohorts' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Cohort Analytics
          </button>
          <button
            onClick={() => setSubTab('dna')}
            className={`px-3 py-1.5 rounded-lg font-black uppercase transition-all whitespace-nowrap ${
              subTab === 'dna' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Sovereign DNA™
          </button>
        </div>
      </div>

      {subTab === 'traction_dashboard' && (
        <div className="space-y-6 animate-fade-in text-left">
          <InvestorDashboard onTriggerNotification={onTriggerNotification} />
        </div>
      )}

      {subTab === 'tracks' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* TRACKS SELECTOR GRID */}
          <div className="space-y-3">
            <h4 className="text-[10px] text-indigo-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
              <Briefcase className="w-4 h-4" />
              Select Investment Venture Block
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <SpazaFranchiseCard
                selected={selectedTrackId === 'spaza_franchise'}
                onSelect={() => setSelectedTrackId('spaza_franchise')}
              />
              <PaymentGatewayCard
                selected={selectedTrackId === 'payment_gateway'}
                onSelect={() => setSelectedTrackId('payment_gateway')}
              />
              <SpeedpointDevicesCard
                selected={selectedTrackId === 'speedpoint_devices'}
                onSelect={() => setSelectedTrackId('speedpoint_devices')}
              />
              <FullEcosystemCard
                selected={selectedTrackId === 'full_ecosystem'}
                onSelect={() => setSelectedTrackId('full_ecosystem')}
              />
            </div>
          </div>

          {/* CHOSEN TRACK SPECIFIC DETAIL PANEL */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            
            {/* LEFT PROFILE (7 COLS) */}
            <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{selectedTrack.icon}</span>
                  <div>
                    <h3 className="text-sm font-black text-slate-100">{selectedTrack.name}</h3>
                    <p className="text-xxs text-indigo-400 font-mono font-bold uppercase">{selectedTrack.tagline}</p>
                  </div>
                </div>
                
                <p className="text-xxs text-slate-400 leading-relaxed pt-2.5">
                  {selectedTrack.description.trim()}
                </p>

                <div className="flex flex-wrap gap-2 text-[8px] font-mono pt-1">
                  <span className="bg-slate-900 border border-slate-800 text-slate-300 px-2 py-0.5 rounded uppercase">
                    Investment Horizon: {selectedTrack.timeHorizon} Yrs (full-term exit)
                  </span>
                  <span className="bg-slate-900 border border-slate-800 text-slate-300 px-2 py-0.5 rounded uppercase">
                    Lock-up: {selectedTrack.exitTerms.lockupYears} {selectedTrack.exitTerms.lockupYears === 1 ? 'Yr' : 'Yrs'} min. before exit
                  </span>
                </div>
              </div>

              {/* USE OF FUNDS */}
              <div className="space-y-3 pt-2">
                <span className="text-[8px] font-mono text-slate-500 uppercase block tracking-wider">Use of Funds Allocation (Sample Model)</span>
                <div className="space-y-2 text-xxs font-sans">
                  {selectedTrack.useOfFunds.map((fund, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-slate-300 font-medium">{fund.category}</span>
                        <div className="font-mono text-slate-400">
                          <span className="text-slate-500 pr-1">({fund.percentage}%)</span>
                          <span>R {fund.amount.toLocaleString('en-ZA')}</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-1">
                        <div 
                          className="bg-indigo-500 h-1 rounded-full transition-all duration-500" 
                          style={{ width: `${fund.percentage}%` }}
                        />
                      </div>
                      {fund.detail && (
                        <p className="text-[8px] text-slate-500 italic mt-0.5">{fund.detail}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* REVENUE STREAMS */}
              <div className="space-y-2 border-t border-slate-900 pt-4">
                <span className="text-[8px] font-mono text-slate-500 uppercase block tracking-wider">Underlying Cashflow Mechanics (Sample Model)</span>
                <div className="flex flex-wrap gap-2 text-[9px]">
                  {selectedTrack.revenueStreams.map((stream, idx) => (
                    <div key={idx} className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 font-mono text-slate-300">
                      <span className="text-indigo-400">⚡</span>
                      <div>
                        <strong className="text-slate-200">{stream.name}</strong>
                        {stream.amount && (
                          <span className="text-emerald-400 pl-1">
                            (R {stream.amount.toLocaleString('en-ZA')}
                            {stream.monthly ? '/mo' : ''}
                            {stream.perFranchisee ? ' per Franchisee' : ''}
                            {stream.perDevice ? ' per Device' : ''}
                            {stream.perReplacement ? ' per Swap' : ''}
                            {stream.perMerchant ? ' per Merchant' : ''}
                            )
                          </span>
                        )}
                        {stream.rate && (
                          <span className="text-emerald-400 pl-1">({stream.rate * 100}% of GMV)</span>
                        )}
                        {stream.description && (
                          <span className="text-slate-500 block text-[7.5px] font-sans mt-0.5">{stream.description}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PROJECTED ANNUAL RETURN FORECAST */}
              <div className="space-y-2 border-t border-slate-900 pt-4">
                <span className="text-[8px] font-mono text-slate-500 uppercase block tracking-wider">Projected Portfolio Cash-In Flow Metrics (Sample Model)</span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-center text-sans font-mono text-[9px] font-bold">
                  {Object.entries(selectedTrack.returns).map(([year, val]) => (
                    <div key={year} className="bg-slate-900 border border-slate-800 p-1.5 rounded-lg">
                      <span className="text-slate-500 text-[8px] block uppercase font-mono">{year}</span>
                      <strong className="text-emerald-400 block text-[10px] mt-0.5">R {(val / 1000).toFixed(0)}k</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* EXIT TERMS */}
              <div className="space-y-2 border-t border-slate-900 pt-4">
                <span className="text-[8px] font-mono text-slate-500 uppercase block tracking-wider">Exit Terms (Sample Model -- Not a Binding Term Sheet)</span>
                <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <strong className="text-[10px] text-slate-200">{selectedTrack.exitTerms.mechanism}</strong>
                    <span className="text-[8px] font-mono text-indigo-400 uppercase">From Year {selectedTrack.exitTerms.lockupYears}</span>
                  </div>
                  <p className="text-[8.5px] text-slate-400 leading-relaxed">
                    {selectedTrack.exitTerms.details}
                  </p>
                </div>
              </div>

            </div>

            {/* RIGHT MODELER (5 COLS) */}
            <div className="lg:col-span-5 flex flex-col justify-between">
              <InvestmentCalculator 
                selectedTrackId={selectedTrackId} 
                onGenerateTermSheet={(trackName, amount) => {
                  if (onTriggerNotification) {
                    onTriggerNotification(
                      "Illustrative Model Generated",
                      `Previewed an illustrative (not legally binding) term sheet model for ${trackName} at R ${amount.toLocaleString('en-ZA')}. Nothing was saved -- have a qualified advisor draft the real term sheet.`,
                      "info"
                    );
                  }
                }}
              />
            </div>

          </div>

          {/* THREE SECTION MATRIX COMPARISON WIDGET */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-purple-400" />
              <h4 className="text-[10px] text-indigo-400 uppercase tracking-widest font-extrabold font-mono">
                Compare All Four Ecosystem Tracks
              </h4>
            </div>

            <FourTrackComparisonTable />
          </div>

        </div>
      )}

      {subTab === 'cohorts' && <CohortPerformanceDashboard />}

      {subTab === 'dna' && (
        <BusinessDNADisplay 
          businessId="b-gugulethu-trader" 
          onTriggerNotification={onTriggerNotification} 
        />
      )}

      {subTab === 'telemetry' && (
        <div className="space-y-6 animate-fade-in" id="continuous-auditable-telemetry">

          {/* SAMPLE DATA DISCLAIMER -- every figure in this tab (portfolio
              totals, cohort retention, risk segmentation, trust score
              histogram, and regional heatmap) is a modeled illustration, not
              yet queried from a live businesses/funding table. */}
          <div className="p-3.5 bg-amber-950/20 border border-amber-600/30 rounded-2xl flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-200/90 leading-relaxed">
              <strong className="text-amber-300 font-bold">Illustrative sample data.</strong> The telemetry below models what this dashboard will show once connected to live trust, ledger, and underwriting records. It is not yet sourced from an audited live feed.
            </p>
          </div>

          {/* STATS SUMMARY BAR */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Total Portfolios</span>
              <span className="text-base font-black text-slate-100 block mt-0.5 font-bold font-mono">{metrics.portfolio.total.toLocaleString()}</span>
              <span className="text-[9px] text-slate-400 block mt-1">Matched spaza merchants</span>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Active Ledgering</span>
              <span className="text-base font-black text-slate-100 block mt-0.5 font-bold font-mono">{metrics.portfolio.active.toLocaleString()}</span>
              <span className="text-[9px] text-slate-400 block mt-1 flex items-center gap-0.5 text-emerald-400">
                <TrendingUp className="w-3 h-3" /> 71.5% operational velocity
              </span>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">MoM Growth Rate</span>
              <span className="text-base font-black text-indigo-400 block mt-0.5 font-bold font-mono">+{metrics.portfolio.growth * 100}%</span>
              <span className="text-[9px] text-slate-400 block mt-1">Volume increase over period</span>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-[9px] text-slate-500 block uppercase font-mono tracking-widest">Total Underwriting</span>
              <span className="text-base font-black text-sky-400 block mt-0.5 font-bold font-mono">R {(metrics.portfolio.capitalDeployed / 1000000).toFixed(2)} M</span>
              <span className="text-[9px] text-indigo-400 block mt-1">Disbursed schemes active</span>
            </div>
          </div>

          {/* TWO LAYOUT DATA VISUALIZATIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            
            {/* LEDGER RETENTION */}
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between min-h-[300px]">
              <div className="flex justify-between items-center pb-3">
                <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
                  <LineChart className="w-4 h-4 text-emerald-400" />
                  SMME Cohort Ledger Retention (%)
                </h4>
                <span className="text-[9.5px] text-slate-500 font-mono">6 Month tracking</span>
              </div>

              <div className="h-[200px] w-full font-mono text-[9px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart data={metrics.cohorts} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRetention" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#101826" />
                    <XAxis dataKey="month" stroke="#4b5563" />
                    <YAxis stroke="#4b5563" unit="%" />
                    <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                    <Area type="monotone" dataKey="retentionRate" name="Retention" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRetention)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[9.5px] text-slate-400 font-sans italic pt-2">
                *Cohort measures percentage of informal merchants maintaining continuous weekly ledgers on the platform.
              </p>
            </div>

            {/* COHORT RISK PROFILE */}
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between min-h-[300px]">
              <div className="flex justify-between items-center pb-3">
                <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
                  <LucidePie className="w-4 h-4 text-purple-400" />
                  Portfolio Risk Segmentation
                </h4>
                <span className="text-[9px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded font-mono">
                  B-BBEE Tier-Aligned
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="h-[180px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                      <Pie
                        data={metrics.riskProfiles}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {metrics.riskProfiles.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[16px] font-black font-bold text-slate-100">1.2K</span>
                    <span className="text-[8px] text-slate-500 uppercase font-mono">Portfolios</span>
                  </div>
                </div>

                <div className="space-y-2 text-[9.5px]">
                  {metrics.riskProfiles.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: item.color }} />
                      <div>
                        <span className="font-extrabold text-slate-300 block leading-tight">{item.name} ({Math.round(item.value / 12.47)}%)</span>
                        <p className="text-slate-500 font-sans leading-normal text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* BASLINE HISTOGRAM */}
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between min-h-[300px]">
              <div className="flex justify-between items-center pb-3">
                <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-400" />
                  Trust Score Decile Histogram
                </h4>
                <span className="text-[10px] text-slate-500 font-mono">Baseline 0 - 100</span>
              </div>

              <div className="h-[200px] w-full font-mono text-[9px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={metrics.scoreDistribution} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#101826" />
                    <XAxis dataKey="range" stroke="#4b5563" />
                    <YAxis stroke="#4b5563" />
                    <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid #1e293b', fontSize: '10px' }} />
                    <Bar dataKey="count" name="Merchants" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                      {metrics.scoreDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index >= 5 ? '#3b82f6' : '#64748b'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <span className="text-[9px] text-slate-500 font-sans block pt-1 leading-normal text-slate-500">
                *High density clusters around the 51-70 range. Merchants require compliance/account linking to pass the 70 point threshold.
              </span>
            </div>

            {/* HEATMAP GEOGRAPHY */}
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between min-h-[300px] space-y-3">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-1 border-b border-slate-900">
                <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono flex items-center gap-1.5">
                  <Map className="w-4 h-4 text-indigo-400" />
                  South Africa Sub-Metropolitan Heatmap
                </h4>

                <div className="flex gap-1.5 text-[9px] font-mono">
                  <select 
                    value={selectedRegionFilter}
                    onChange={e => setSelectedRegionFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-800 p-1 rounded font-mono text-slate-300"
                  >
                    <option value="All">All Regions</option>
                    <option value="WC">Western Cape (WC)</option>
                    <option value="GP">Gauteng (GP)</option>
                  </select>

                  <select 
                    value={selectedRiskFilter}
                    onChange={e => setSelectedRiskFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-800 p-1 rounded font-mono text-slate-300"
                  >
                    <option value="All">All Risks</option>
                    <option value="Pristine">Pristine</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Substandard">Substandard</option>
                    <option value="High-Risk">High-Risk</option>
                  </select>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto max-h-[170px] space-y-2 pr-1 text-xxs font-sans">
                {filteredHeatmaps.length === 0 ? (
                  <div className="text-center text-slate-500 py-8 italic font-mono">No micro-regions match active filters.</div>
                ) : (
                  filteredHeatmaps.map((item, idx) => (
                    <div key={idx} className="p-2 bg-slate-900/60 rounded-lg border border-slate-800 flex justify-between items-center text-[10.5px]">
                      <div>
                        <strong className="text-slate-100 block font-semibold">{item.region}</strong>
                        <span className="text-[9px] text-slate-500 font-mono">Active Portals: {item.spazaCount} stores</span>
                      </div>

                      <div className="text-right font-mono">
                        <span className="text-[11.5px] font-bold text-sky-400 block">R {item.volumeZAR.toLocaleString()}</span>
                        <span className={`text-[8.5px] px-1.5 py-0.5 font-black rounded uppercase ${
                          item.riskLevel === 'Pristine' ? 'bg-emerald-500/10 text-emerald-400' :
                          item.riskLevel === 'Moderate' ? 'bg-blue-500/10 text-blue-400' :
                          item.riskLevel === 'Substandard' ? 'bg-amber-500/10 text-amber-500' :
                          'bg-rose-500/10 text-rose-400'
                        }`}>
                          {item.riskLevel}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-[9px] text-indigo-400 font-medium font-sans">
                *Aggregated regional cash volume estimates mapped using municipal land-zoning permit registries.
              </div>
            </div>

          </div>

          {/* EXPORTS FOOTER */}
          <div className="flex flex-col sm:flex-row gap-3 pt-3 justify-end items-center border-t border-slate-800">
            <button
              onClick={() => handleExport('PDF')}
              disabled={exportLoading !== null}
              className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-slate-300 font-bold tracking-wide uppercase text-[10px] rounded-xl border border-slate-800 flex items-center gap-1.5 shadow transition-all active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              {exportLoading === 'PDF' ? 'Compiling PDF...' : 'Export Portfolio Report (PDF)'}
            </button>

            <button
              onClick={() => handleExport('CSV')}
              disabled={exportLoading !== null}
              className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-slate-300 font-bold tracking-wide uppercase text-[10px] rounded-xl border border-slate-800 flex items-center gap-1.5 shadow transition-all active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              {exportLoading === 'CSV' ? 'Exporting CSV...' : 'Export Cohort Data (CSV)'}
            </button>

            <button
              onClick={() => handleExport('WEEKLY')}
              disabled={exportLoading !== null}
              title={weeklyReportSubscribed ? 'Stop receiving the real weekly platform report email' : 'Get a real weekly email with live business/certification counts'}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black tracking-wide uppercase text-[10px] rounded-xl flex items-center gap-1.5 shadow transition-all active:scale-[0.98]"
            >
              <Calendar className="w-3.5 h-3.5" />
              {exportLoading === 'WEEKLY'
                ? 'Saving...'
                : weeklyReportSubscribed
                  ? 'Unsubscribe From Weekly Report'
                  : 'Subscribe to Weekly Report'}
            </button>
          </div>

        </div>
      )}

    </Card>
  );
}
export default InvestorPitchHub;
