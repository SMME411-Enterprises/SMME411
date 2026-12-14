// src/components/investor/InvestorHub.tsx
import React, { useState, useEffect } from 'react';
import { StatusBadge } from '../ui/StatusBadge';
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
  Cell,
  LineChart,
  Line
} from 'recharts';
import { 
  Award, 
  Briefcase, 
  DollarSign, 
  FileText, 
  Layers, 
  MapPin, 
  Search, 
  ShieldCheck, 
  TrendingUp, 
  Users, 
  CheckCircle2,
  Lock,
  Compass,
  Building2,
  PieChart as PieIcon,
  BarChart3,
  Globe2,
  HeartHandshake,
  ArrowUpRight,
  Sparkles,
  Download,
  Filter,
  CheckCircle,
  Clock,
  BriefcaseIcon,
  Info
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { CohortMetrics } from './CohortMetrics';
import { ILLUSTRATIVE_TRUST_TIERS } from '../../lib/investor/illustrativePortfolioSample';

export interface InvestorHubProps {
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: string) => void;
}

// Regional revenue growth trends data
const REGIONAL_GROWTH_DATA: Record<string, Array<{ month: string; verifiedRevenue: number; baselineRevenue: number; activeSmmes: number; avgTrustScore: number }>> = {
  'all': [
    { month: 'Jan', verifiedRevenue: 2800000, baselineRevenue: 2100000, activeSmmes: 840, avgTrustScore: 685 },
    { month: 'Feb', verifiedRevenue: 3100000, baselineRevenue: 2200000, activeSmmes: 910, avgTrustScore: 702 },
    { month: 'Mar', verifiedRevenue: 3650000, baselineRevenue: 2350000, activeSmmes: 980, avgTrustScore: 718 },
    { month: 'Apr', verifiedRevenue: 3900000, baselineRevenue: 2400000, activeSmmes: 1040, avgTrustScore: 730 },
    { month: 'May', verifiedRevenue: 4400000, baselineRevenue: 2500000, activeSmmes: 1120, avgTrustScore: 745 },
    { month: 'Jun', verifiedRevenue: 4950000, baselineRevenue: 2600000, activeSmmes: 1190, avgTrustScore: 760 },
    { month: 'Jul', verifiedRevenue: 5420000, baselineRevenue: 2700000, activeSmmes: 1247, avgTrustScore: 785 },
  ],
  'gugulethu': [
    { month: 'Jan', verifiedRevenue: 850000, baselineRevenue: 620000, activeSmmes: 240, avgTrustScore: 710 },
    { month: 'Feb', verifiedRevenue: 980000, baselineRevenue: 650000, activeSmmes: 265, avgTrustScore: 725 },
    { month: 'Mar', verifiedRevenue: 1150000, baselineRevenue: 690000, activeSmmes: 290, avgTrustScore: 740 },
    { month: 'Apr', verifiedRevenue: 1280000, baselineRevenue: 710000, activeSmmes: 310, avgTrustScore: 755 },
    { month: 'May', verifiedRevenue: 1420000, baselineRevenue: 730000, activeSmmes: 335, avgTrustScore: 770 },
    { month: 'Jun', verifiedRevenue: 1610000, baselineRevenue: 760000, activeSmmes: 360, avgTrustScore: 788 },
    { month: 'Jul', verifiedRevenue: 1820000, baselineRevenue: 780000, activeSmmes: 388, avgTrustScore: 805 },
  ],
  'soweto': [
    { month: 'Jan', verifiedRevenue: 1100000, baselineRevenue: 850000, activeSmmes: 310, avgTrustScore: 675 },
    { month: 'Feb', verifiedRevenue: 1220000, baselineRevenue: 890000, activeSmmes: 335, avgTrustScore: 690 },
    { month: 'Mar', verifiedRevenue: 1410000, baselineRevenue: 930000, activeSmmes: 365, avgTrustScore: 708 },
    { month: 'Apr', verifiedRevenue: 1520000, baselineRevenue: 950000, activeSmmes: 390, avgTrustScore: 720 },
    { month: 'May', verifiedRevenue: 1710000, baselineRevenue: 990000, activeSmmes: 420, avgTrustScore: 738 },
    { month: 'Jun', verifiedRevenue: 1890000, baselineRevenue: 1020000, activeSmmes: 445, avgTrustScore: 752 },
    { month: 'Jul', verifiedRevenue: 2050000, baselineRevenue: 1060000, activeSmmes: 472, avgTrustScore: 771 },
  ],
  'umlazi': [
    { month: 'Jan', verifiedRevenue: 520000, baselineRevenue: 410000, activeSmmes: 180, avgTrustScore: 660 },
    { month: 'Feb', verifiedRevenue: 580000, baselineRevenue: 430000, activeSmmes: 195, avgTrustScore: 678 },
    { month: 'Mar', verifiedRevenue: 670000, baselineRevenue: 460000, activeSmmes: 210, avgTrustScore: 695 },
    { month: 'Apr', verifiedRevenue: 720000, baselineRevenue: 480000, activeSmmes: 225, avgTrustScore: 710 },
    { month: 'May', verifiedRevenue: 810000, baselineRevenue: 500000, activeSmmes: 240, avgTrustScore: 725 },
    { month: 'Jun', verifiedRevenue: 920000, baselineRevenue: 520000, activeSmmes: 258, avgTrustScore: 742 },
    { month: 'Jul', verifiedRevenue: 1020000, baselineRevenue: 540000, activeSmmes: 275, avgTrustScore: 760 },
  ],
  'mdantsane': [
    { month: 'Jan', verifiedRevenue: 330000, baselineRevenue: 220000, activeSmmes: 110, avgTrustScore: 650 },
    { month: 'Feb', verifiedRevenue: 380000, baselineRevenue: 230000, activeSmmes: 115, avgTrustScore: 665 },
    { month: 'Mar', verifiedRevenue: 420000, baselineRevenue: 250000, activeSmmes: 125, avgTrustScore: 680 },
    { month: 'Apr', verifiedRevenue: 480000, baselineRevenue: 260000, activeSmmes: 135, avgTrustScore: 695 },
    { month: 'May', verifiedRevenue: 540000, baselineRevenue: 280000, activeSmmes: 145, avgTrustScore: 712 },
    { month: 'Jun', verifiedRevenue: 610000, baselineRevenue: 300000, activeSmmes: 155, avgTrustScore: 730 },
    { month: 'Jul', verifiedRevenue: 680000, baselineRevenue: 320000, activeSmmes: 162, avgTrustScore: 748 },
  ]
};

// Trust score tier distribution across portfolio -- counts sourced from
// ILLUSTRATIVE_TRUST_TIERS (shared with InvestorPitchHub.tsx's risk
// profile breakdown) so both dashboards describe the same sample
// population's tiers with the same numbers instead of drifting apart.
const TIER_COLORS = ['#10B981', '#006A4E', '#3B82F6', '#F59E0B'];
const TRUST_TIER_DISTRIBUTION = ILLUSTRATIVE_TRUST_TIERS.map((tier, idx) => ({
  ...tier,
  color: TIER_COLORS[idx % TIER_COLORS.length]
}));

// Funding readiness breakdown
const FUNDING_READINESS_STAGES = [
  { stage: 'SEFA/Seda Grant Approved', count: 342, totalValue: 'R 12.4M', avgTicket: 'R 36,200', color: '#10B981' },
  { stage: 'Bank Micro-Loan Qualified', count: 485, totalValue: 'R 18.2M', avgTicket: 'R 37,500', color: '#006A4E' },
  { stage: 'Equity/Co-Op Capital Ready', count: 188, totalValue: 'R 14.5M', avgTicket: 'R 77,100', color: '#6366F1' },
  { stage: 'In Verification Pipeline', count: 232, totalValue: 'R 6.8M', avgTicket: 'R 29,300', color: '#F59E0B' },
];

// Impact KPIs
const IMPACT_METRICS = [
  { label: 'Jobs Created / Sustained', val: '3,842', sub: '3.1 jobs / enterprise avg', icon: Users, color: 'text-emerald-400 bg-emerald-500/10' },
  { label: 'Women-Owned Enterprises', val: '64.2%', sub: '800+ female founders', icon: HeartHandshake, color: 'text-indigo-400 bg-indigo-500/10' },
  { label: 'Youth Traders (<35 Yrs)', val: '48.6%', sub: '606 young entrepreneurs', icon: Sparkles, color: 'text-amber-400 bg-amber-500/10' },
  { label: 'Township Volume Processed', val: 'R 42.8M', sub: '100% auditable ledger', icon: DollarSign, color: 'text-[#006A4E] bg-[#006A4E]/10' },
];

export function InvestorHub({ onTriggerNotification, onNavigateToTab }: InvestorHubProps) {
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'regional' | 'trust_pipeline' | 'impact_roi' | 'directory'>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');
  
  // Interactive ROI Calculator State
  const [ticketSize, setTicketSize] = useState<number>(250000);
  const [holdingPeriodMonths, setHoldingPeriodMonths] = useState<number>(24);
  const [targetTier, setTargetTier] = useState<'platinum' | 'gold' | 'blended'>('blended');

  // Calculate estimated returns
  const getRoiMetrics = () => {
    const yieldRates = { platinum: 0.215, gold: 0.182, blended: 0.194 };
    const defaultRates = { platinum: 0.008, gold: 0.015, blended: 0.012 };
    
    const annualRate = yieldRates[targetTier];
    const defaultRate = defaultRates[targetTier];
    const netRate = annualRate - defaultRate;
    
    const projectedReturn = ticketSize * Math.pow(1 + netRate, holdingPeriodMonths / 12);
    const netGain = projectedReturn - ticketSize;
    const projectedSmmesFunded = Math.floor(ticketSize / 35000);
    const estimatedJobsSustained = Math.floor(projectedSmmesFunded * 3.1);

    return {
      netGain,
      projectedReturn,
      projectedSmmesFunded,
      estimatedJobsSustained,
      netRatePercent: (netRate * 100).toFixed(1)
    };
  };

  const roiResults = getRoiMetrics();

  // Builds and downloads a real PDF from the figures currently shown on
  // screen. It used to just fire a success toast with no file ever
  // generated -- this generates one, clearly watermarked as illustrative
  // sample data since none of this portfolio's figures are backed by a
  // live database yet (see the disclaimer banner below).
  const handleExportPortfolioReport = () => {
    const doc = new jsPDF();

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 297, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('SMME411 Portfolio Trust, Impact & ROI Summary', 20, 30);

    doc.setFontSize(9);
    doc.setTextColor(251, 191, 36);
    doc.text('ILLUSTRATIVE SAMPLE DATA -- not yet backed by live portfolio figures', 20, 38);

    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}`, 20, 46);

    let y = 62;
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text('Impact Metrics', 20, y);
    y += 8;
    IMPACT_METRICS.forEach(m => {
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text(m.label, 25, y);
      doc.setTextColor(255, 255, 255);
      doc.text(String(m.val), 130, y);
      y += 8;
    });

    y += 6;
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text('Funding Readiness Pipeline', 20, y);
    y += 8;
    FUNDING_READINESS_STAGES.forEach(s => {
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text(`${s.stage} (${s.count} businesses)`, 25, y);
      doc.setTextColor(255, 255, 255);
      doc.text(s.totalValue, 155, y);
      y += 8;
    });

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('SMME411 South Africa Operating System -- Investor Hub Preview Export', 20, 285);

    doc.save(`smme411-investor-portfolio-summary-${Date.now()}.pdf`);

    if (onTriggerNotification) {
      onTriggerNotification(
        "Report Downloaded ✓",
        "Illustrative Portfolio Trust & Impact Summary PDF saved to your device.",
        "success"
      );
    }
  };

  const currentRegionalData = REGIONAL_GROWTH_DATA[selectedRegion] || REGIONAL_GROWTH_DATA['all'];
  const latestRegionalPoint = currentRegionalData[currentRegionalData.length - 1];
  const previousRegionalPoint = currentRegionalData[currentRegionalData.length - 2];

  // Derived from the selected region's own series, rather than a figure
  // fixed to the "All Townships" dataset regardless of which region is picked.
  const outperformanceAlphaPercent = (
    ((latestRegionalPoint.verifiedRevenue - latestRegionalPoint.baselineRevenue) / latestRegionalPoint.baselineRevenue) * 100
  ).toFixed(1);
  const monthlyGrowthRatePercent = previousRegionalPoint
    ? (((latestRegionalPoint.verifiedRevenue - previousRegionalPoint.verifiedRevenue) / previousRegionalPoint.verifiedRevenue) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6 text-left" id="investor-hub-master-container">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 p-6 rounded-3xl border border-slate-800/80 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute left-1/3 top-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-[9px] uppercase tracking-widest font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 font-extrabold">
                <ShieldCheck className="w-3 h-3 text-indigo-300" /> Institutional Investor Hub
              </span>
              <span className="text-[9px] uppercase font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-bold">
                South African Township Capital Engine
              </span>
            </div>

            <h1 className="text-xl md:text-2xl font-black text-slate-100 tracking-tight uppercase flex items-center gap-2.5 font-sans">
              <Compass className="w-6 h-6 text-indigo-400" /> Portfolio Trust, Impact & ROI Intelligence
            </h1>

            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Illustrative trust scoring, regional revenue growth telemetry, and funding readiness tracking across a sample of 1,200+ modeled township micro-enterprises.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportPortfolioReport}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold px-4 py-2.5 rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Export Executive Impact Report (PDF)
            </button>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('funder_matches')}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold px-4 py-2.5 rounded-xl border border-slate-700 transition-all cursor-pointer flex items-center gap-2"
              >
                <BriefcaseIcon className="w-4 h-4 text-emerald-400" /> Direct Funder Matcher
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-800/80">
          {[
            { id: 'overview', label: '📊 Executive Portfolio Overview', icon: BarChart3 },
            { id: 'regional', label: '🌍 Regional Growth Telemetry', icon: Globe2 },
            { id: 'trust_pipeline', label: '🛡️ Trust & Funding Pipeline', icon: ShieldCheck },
            { id: 'impact_roi', label: '💡 Impact & ROI Calculator', icon: TrendingUp },
            { id: 'directory', label: '📋 Underwritten Enterprise Directory', icon: Building2 },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-2 text-xs font-mono font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
                  isActive 
                    ? 'bg-gradient-to-r from-indigo-600 to-emerald-600 text-white border border-indigo-400 shadow-md' 
                    : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SAMPLE DATA DISCLAIMER -- every figure in this hub (regional revenue
          trends, trust tier distribution, funding pipeline, impact/ESG
          metrics, and the merchant directory) is a modeled illustration.
          None of it is queried from the live businesses/funding tables yet,
          so it must not be presented as an audited or real-time feed. */}
      <div className="p-3.5 bg-amber-950/20 border border-amber-600/30 rounded-2xl flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-[10px] text-amber-200/90 leading-relaxed">
          <strong className="text-amber-300 font-bold">Illustrative sample data.</strong> The figures across this hub model what a live institutional portfolio view will show once connected to real trust, revenue, and funding records. They are not yet sourced from an audited live feed.
        </p>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {IMPACT_METRICS.map((metric, idx) => {
              const Icon = metric.icon;
              return (
                <div key={idx} className="bg-slate-950 p-4 border border-slate-900 rounded-2xl space-y-2 relative overflow-hidden shadow-lg">
                  <span className="text-[9px] text-slate-500 block uppercase font-mono font-extrabold tracking-wider">{metric.label}</span>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-extrabold text-slate-100 font-mono">{metric.val}</span>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${metric.color}`}>
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-400 block font-mono">{metric.sub}</span>
                </div>
              );
            })}
          </div>

          {/* Regional Growth Chart & Trust Tier Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Collective Revenue Growth Chart */}
            <div className="lg:col-span-2 bg-slate-950 p-5 border border-slate-900 rounded-2xl space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-900">
                <div>
                  <h3 className="text-xs font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" /> Collective SMME Revenue Growth vs Baseline
                  </h3>
                  <p className="text-xxs text-slate-400 font-mono">Aggregated ZAR turnover of verified merchants with active SMME411 ledger tracking.</p>
                </div>

                {/* Region Selector */}
                <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  <select
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                    className="bg-transparent text-xs font-mono font-bold text-slate-100 outline-none cursor-pointer"
                  >
                    <option value="all" className="bg-slate-900 text-slate-100">All Townships Combined</option>
                    <option value="gugulethu" className="bg-slate-900 text-slate-100">Gugulethu & Khayelitsha (WC)</option>
                    <option value="soweto" className="bg-slate-900 text-slate-100">Soweto & Alexandra (GP)</option>
                    <option value="umlazi" className="bg-slate-900 text-slate-100">Umlazi & KwaMashu (KZN)</option>
                    <option value="mdantsane" className="bg-slate-900 text-slate-100">Mdantsane & Ibhayi (EC)</option>
                  </select>
                </div>
              </div>

              {/* Recharts Area Chart */}
              <div className="h-[250px] w-full font-mono text-[9.5px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={currentRegionalData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="verifiedRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.35}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="baselineRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366F1" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                    <XAxis dataKey="month" stroke="#64748b" />
                    <YAxis stroke="#64748b" tickFormatter={(v) => `R${(v / 1000000).toFixed(1)}M`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '0.75rem', fontSize: '10px' }}
                      formatter={(val: any, name: any) => [`R ${(Number(val)).toLocaleString()}`, name === 'verifiedRevenue' ? 'SMME411 Verified Turnover' : 'Unassisted Baseline']}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                    <Area type="monotone" dataKey="verifiedRevenue" name="SMME411 Verified SMMEs" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#verifiedRevGrad)" />
                    <Area type="monotone" dataKey="baselineRevenue" name="Unassisted Informal Baseline" stroke="#6366F1" strokeWidth={1.5} strokeDasharray="4 4" fillOpacity={1} fill="url(#baselineRevGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 text-center text-mono font-mono text-xxs border-t border-slate-900">
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Outperformance Alpha</span>
                  <span className="text-emerald-400 font-bold text-xs">+{outperformanceAlphaPercent}% vs Baseline</span>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Active Verified SMMEs</span>
                  <span className="text-slate-100 font-bold text-xs">{latestRegionalPoint.activeSmmes} Enterprises</span>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Avg Trust Score</span>
                  <span className="text-indigo-400 font-bold text-xs">{latestRegionalPoint.avgTrustScore} / 100</span>
                </div>
              </div>
            </div>

            {/* Portfolio Trust Tier Distribution */}
            <div className="bg-slate-950 p-5 border border-slate-900 rounded-2xl space-y-4 shadow-xl">
              <h3 className="text-xs font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" /> Portfolio Trust Tier Distribution
              </h3>

              <div className="h-[160px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={TRUST_TIER_DISTRIBUTION}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {TRUST_TIER_DISTRIBUTION.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', fontSize: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-lg font-bold text-slate-100 font-mono">1,247</span>
                  <span className="text-[8px] text-slate-500 uppercase font-mono font-bold">Total SMMEs</span>
                </div>
              </div>

              <div className="space-y-2">
                {TRUST_TIER_DISTRIBUTION.map((tier, idx) => (
                  <div key={idx} className="p-2 bg-slate-900/50 rounded-xl border border-slate-800 text-xxs font-mono space-y-1">
                    <div className="flex justify-between items-center font-bold">
                      <div className="flex items-center gap-1.5 text-slate-200">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tier.color }}></span>
                        <span>{tier.name}</span>
                      </div>
                      <span className="text-slate-100 font-extrabold">{tier.count} ({tier.percentage})</span>
                    </div>
                    <span className="text-[9px] text-slate-400 block truncate">{tier.readiness}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Funding Readiness Breakdown */}
          <div className="bg-slate-950 p-5 border border-slate-900 rounded-2xl space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> Capital & Grant Pipeline Readiness
                </h3>
                <p className="text-xxs text-slate-400 font-mono">Audited capital deployment capacity across governmental and private funding pools.</p>
              </div>

              <span className="text-[10px] font-mono font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-lg">
                Total Pipeline Value: R 51.9 Million
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {FUNDING_READINESS_STAGES.map((stage, idx) => (
                <div key={idx} className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-3 relative overflow-hidden">
                  <div className="w-1.5 h-full absolute left-0 top-0" style={{ backgroundColor: stage.color }}></div>
                  
                  <div className="pl-1">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">{stage.stage}</span>
                    <span className="text-lg font-bold text-slate-100 font-mono block mt-1">{stage.totalValue}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-xxs font-mono">
                    <span className="text-slate-400">{stage.count} Businesses</span>
                    <span className="text-emerald-400 font-bold">Avg {stage.avgTicket}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REGIONAL GROWTH TELEMETRY TAB */}
      {activeTab === 'regional' && (
        <div className="space-y-6">
          <div className="bg-slate-950 p-6 border border-slate-900 rounded-2xl space-y-5 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
                  <Globe2 className="w-5 h-5 text-indigo-400" /> Geographic Township Growth Performance
                </h3>
                <p className="text-xs text-slate-400 font-sans">Inspect regional economic velocity, merchant density, and average trust ratings by province.</p>
              </div>

              {/* Geographic Dropdown */}
              <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800">
                <Filter className="w-4 h-4 text-indigo-400" />
                <span className="text-xs text-slate-400 font-mono font-bold">Select Region:</span>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="bg-slate-950 text-xs font-mono font-bold text-slate-100 border border-slate-800 px-3 py-1.5 rounded-lg outline-none cursor-pointer"
                >
                  <option value="all">All South African Townships</option>
                  <option value="gugulethu">Gugulethu & Khayelitsha (Western Cape)</option>
                  <option value="soweto">Soweto & Alexandra (Gauteng)</option>
                  <option value="umlazi">Umlazi & KwaMashu (KwaZulu-Natal)</option>
                  <option value="mdantsane">Mdantsane & Ibhayi (Eastern Cape)</option>
                </select>
              </div>
            </div>

            {/* Regional Chart */}
            <div className="h-[300px] w-full font-mono text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={currentRegionalData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                  <XAxis dataKey="month" stroke="#64748b" />
                  <YAxis stroke="#64748b" tickFormatter={(v) => `R${(v / 1000).toFixed(0)}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '0.75rem' }}
                    formatter={(val: any, name: any) => [`R ${(Number(val)).toLocaleString()}`, name]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="verifiedRevenue" name="Verified SMME Volume (ZAR)" fill="#006A4E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="baselineRevenue" name="Unassisted Informal Baseline (ZAR)" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-900">
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 font-mono text-xs">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Province Hub</span>
                <span className="text-slate-100 font-bold block mt-1">
                  {selectedRegion === 'gugulethu' ? 'Western Cape' : selectedRegion === 'soweto' ? 'Gauteng' : selectedRegion === 'umlazi' ? 'KwaZulu-Natal' : selectedRegion === 'mdantsane' ? 'Eastern Cape' : 'National Aggregate'}
                </span>
              </div>
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 font-mono text-xs">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Active Underwritten SMMEs</span>
                <span className="text-emerald-400 font-bold block mt-1">
                  {latestRegionalPoint.activeSmmes} Enterprises
                </span>
              </div>
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 font-mono text-xs">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Weighted Trust Score</span>
                <span className="text-indigo-400 font-bold block mt-1">
                  {latestRegionalPoint.avgTrustScore} / 100
                </span>
              </div>
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 font-mono text-xs">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Monthly Growth Rate</span>
                <span className="text-amber-400 font-bold block mt-1">
                  {Number(monthlyGrowthRatePercent) >= 0 ? '+' : ''}{monthlyGrowthRatePercent}% MoM
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRUST & FUNDING PIPELINE TAB */}
      {activeTab === 'trust_pipeline' && (
        <div className="space-y-6">
          <div className="bg-slate-950 p-6 border border-slate-900 rounded-2xl space-y-6 shadow-xl">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" /> Underwritten Capital Deployment Pipeline
                </h3>
                <p className="text-xs text-slate-400 font-sans">Businesses categorized by compliance status, CIPC status, and micro-loan readiness.</p>
              </div>

              <span className="text-xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-xl">
                Illustrative Sample Composition
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {TRUST_TIER_DISTRIBUTION.map((tier, idx) => (
                <div key={idx} className="bg-slate-900/70 p-5 rounded-2xl border border-slate-800 space-y-3 relative overflow-hidden">
                  <div className="w-full h-1 rounded-full mb-2" style={{ backgroundColor: tier.color }}></div>
                  <h4 className="text-xs font-bold text-slate-100 font-mono uppercase">{tier.name}</h4>

                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-slate-100 font-mono">{tier.count}</span>
                    <span className="text-xs text-slate-400 font-mono">Merchants</span>
                  </div>

                  <p className="text-xxs text-slate-300 font-mono bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    {tier.readiness}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* IMPACT & ROI CALCULATOR TAB */}
      {activeTab === 'impact_roi' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Interactive ROI Calculator */}
          <div className="lg:col-span-2 bg-slate-950 p-6 border border-slate-900 rounded-2xl space-y-6 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" /> Interactive Institutional Capital ROI Model
              </h3>
              <p className="text-xs text-slate-400 font-sans">Simulate returns, default-adjusted yield, and township job creation based on capital deployment.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Capital Ticket Size (ZAR)</label>
                <input
                  type="number"
                  step={50000}
                  value={ticketSize}
                  onChange={(e) => setTicketSize(Number(e.target.value) || 0)}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-100 p-2.5 rounded-xl focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Holding Period (Months)</label>
                <select
                  value={holdingPeriodMonths}
                  onChange={(e) => setHoldingPeriodMonths(Number(e.target.value))}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-100 p-2.5 rounded-xl focus:border-emerald-500 outline-none cursor-pointer"
                >
                  <option value={12}>12 Months (1 Year)</option>
                  <option value={24}>24 Months (2 Years)</option>
                  <option value={36}>36 Months (3 Years)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">Target Trust Allocation</label>
                <select
                  value={targetTier}
                  onChange={(e) => setTargetTier(e.target.value as any)}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-100 p-2.5 rounded-xl focus:border-emerald-500 outline-none cursor-pointer"
                >
                  <option value="blended">Blended Portfolio Pool (19.4% Gross)</option>
                  <option value="platinum">Platinum Tier Only (21.5% Gross)</option>
                  <option value="gold">Gold Tier Only (18.2% Gross)</option>
                </select>
              </div>
            </div>

            {/* Projection Output Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-900">
              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Net Projected Return</span>
                <span className="text-lg font-bold text-emerald-400 font-mono block">R {Math.floor(roiResults.projectedReturn).toLocaleString()}</span>
                <span className="text-[9px] text-slate-500 font-mono block">+{roiResults.netRatePercent}% Annually</span>
              </div>

              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Net Profit Gain</span>
                <span className="text-lg font-bold text-slate-100 font-mono block">R {Math.floor(roiResults.netGain).toLocaleString()}</span>
                <span className="text-[9px] text-amber-400 font-mono block">Illustrative yield (not audited)</span>
              </div>

              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Funded SMMEs</span>
                <span className="text-lg font-bold text-indigo-400 font-mono block">{roiResults.projectedSmmesFunded} Micro Enterprises</span>
                <span className="text-[9px] text-slate-500 font-mono block">Avg R35k micro-loan</span>
              </div>

              <div className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Jobs Sustained</span>
                <span className="text-lg font-bold text-amber-400 font-mono block">{roiResults.estimatedJobsSustained} Direct Jobs</span>
                <span className="text-[9px] text-slate-500 font-mono block">Township impact</span>
              </div>
            </div>
          </div>

          {/* Social Impact Summary -- these four figures are standalone
              constants, not computed from any real portfolio data; tagged
              explicitly rather than relying only on this tab's shared
              banner further up the page. */}
          <div className="bg-slate-950 p-6 border border-slate-900 rounded-2xl space-y-4 shadow-xl">
            <h3 className="text-xs font-bold text-slate-100 uppercase font-mono flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-indigo-400" /> Township ESG & Social Uplift
              <StatusBadge label="Illustrative" tone="warning" size="xs" className="normal-case" />
            </h3>

            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Default Rate Historical</span>
                <span className="text-emerald-400 font-bold">1.2% Low Risk</span>
              </div>
              <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">On-Time Repayment Rate</span>
                <span className="text-slate-100 font-bold">97.8%</span>
              </div>
              <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Female Founder Ratio</span>
                <span className="text-indigo-400 font-bold">64.2%</span>
              </div>
              <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Township GMV Managed</span>
                <span className="text-amber-400 font-bold">R 42,800,000</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNDERWRITTEN DIRECTORY TAB */}
      {activeTab === 'directory' && (
        <div className="bg-slate-950 border border-slate-900 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs text-slate-100 uppercase tracking-wider font-extrabold font-mono flex items-center gap-2">
                📋 Sample Micro-Merchant Registry
              </h3>
              <p className="text-xxs text-slate-400 font-mono">Illustrative sample rows showing the compliance and trust ratings this registry will carry once connected to a live feed -- not real traders.</p>
            </div>

            <div className="flex items-center gap-2 max-w-sm w-full">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search merchant name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-100 pl-9 pr-3 py-2 rounded-xl focus:border-indigo-500 outline-none"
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
                  <th className="pb-3 font-bold">Business Name</th>
                  <th className="pb-3 font-bold">Founder / Owner</th>
                  <th className="pb-3 font-bold">Sector</th>
                  <th className="pb-3 font-bold text-center">Trust Score</th>
                  <th className="pb-3 font-bold text-center">Staff</th>
                  <th className="pb-3 font-bold text-right">ZAR Revenue</th>
                  <th className="pb-3 font-bold text-right">Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60 text-slate-300">
                {[
                  { name: 'Sample Retail Business A', founder: 'Sample Owner A', sector: 'Retail', trustScore: 89, employees: 4, monthlyRevenue: 'R45,000', status: 'Compliant' },
                  { name: 'Sample Technology Business B', founder: 'Sample Owner B', sector: 'Technology', trustScore: 78, employees: 3, monthlyRevenue: 'R18,500', status: 'Compliant' },
                  { name: 'Sample Agriculture Business C', founder: 'Sample Owner C', sector: 'Agriculture', trustScore: 65, employees: 12, monthlyRevenue: 'R120,000', status: 'Reviewing' },
                  { name: 'Sample Creative Business D', founder: 'Sample Owner D', sector: 'Creative', trustScore: 82, employees: 5, monthlyRevenue: 'R38,000', status: 'Compliant' },
                  { name: 'Sample Retail Business E', founder: 'Sample Owner E', sector: 'Retail', trustScore: 54, employees: 2, monthlyRevenue: 'R12,000', status: 'Pending' }
                ]
                .filter(m => 
                  (selectedSector === 'All' || m.sector === selectedSector) &&
                  (m.name.toLowerCase().includes(searchTerm.toLowerCase()) || m.founder.toLowerCase().includes(searchTerm.toLowerCase()))
                )
                .map((merchant, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/40 duration-100">
                    <td className="py-3 font-semibold text-slate-100">{merchant.name}</td>
                    <td className="py-3">{merchant.founder}</td>
                    <td className="py-3">{merchant.sector}</td>
                    <td className="py-3 text-center">
                      <StatusBadge
                        label={`${merchant.trustScore} / 100`}
                        tone={merchant.trustScore >= 80 ? 'success' : merchant.trustScore >= 60 ? 'info' : 'warning'}
                        size="xs"
                      />
                    </td>
                    <td className="py-3 text-center">{merchant.employees}</td>
                    <td className="py-3 text-right font-semibold">{merchant.monthlyRevenue}</td>
                    <td className="py-3 text-right">
                      <span className="px-2 py-0.5 rounded-md text-[8.5px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                        {merchant.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

export default InvestorHub;
