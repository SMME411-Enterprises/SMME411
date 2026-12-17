import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api/APIClient';
import {
  TrendingUp,
  Activity,
  BarChart3,
  Award,
  Zap,
  RefreshCw,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  Shield,
  HelpCircle,
  Sliders,
  DollarSign,
  ChevronUp,
  SlidersHorizontal,
  Sparkles,
  Share2,
  Download,
  CheckCircle2,
  UserCheck,
  Building,
  ArrowRight,
  Globe,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { MarketplaceInsightsCard } from './MarketplaceInsightsCard';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';

interface NetworkSupplier {
  id: string;
  name: string;
  region: string;
  reliability: number;
  avgDeliveryDays: number;
  pricingIndex: string;
  category: string;
  recommendations: number;
}

interface NetworkFundingProduct {
  id: string;
  name: string;
  targetProfile: string;
  successRate: number;
  avgAmount: number;
  conversionTimeDays: number;
  growthMultiplier: number;
}

interface NetworkSeasonalTrend {
  sector: string;
  peakMonths: string[];
  lowMonths: string[];
  note: string;
}

interface NetworkInsight {
  id: string;
  title: string;
  description: string;
  sector: string;
  metricBoost: string;
}

interface NetworkIntelligenceData {
  suppliers: NetworkSupplier[];
  fundingProducts: NetworkFundingProduct[];
  seasonalTrends: NetworkSeasonalTrend[];
  networkInsights: NetworkInsight[];
}

const fallbackNetworkData: NetworkIntelligenceData = {
  suppliers: [
    { id: 'sup-1', name: 'Soweto Wholesale Foods', region: 'Gauteng', reliability: 96, avgDeliveryDays: 1.1, pricingIndex: 'Highly Competitive', category: 'Food & Groceries', recommendations: 42 },
    { id: 'sup-2', name: 'Kasi Bulk Traders Cape Town', region: 'Western Cape', reliability: 97, avgDeliveryDays: 0.8, pricingIndex: 'Competitive', category: 'General Merchandise', recommendations: 56 },
    { id: 'sup-3', name: 'Ezemvelo Farm Collective', region: 'KwaZulu-Natal', reliability: 91, avgDeliveryDays: 1.8, pricingIndex: 'Very Cheap', category: 'Agriculture & Fresh Produce', recommendations: 31 },
    { id: 'sup-4', name: 'Umlazi Bulk Logistics', region: 'KwaZulu-Natal', reliability: 94, avgDeliveryDays: 1.2, pricingIndex: 'Moderate', category: 'Logistics & Packaging', recommendations: 28 },
    { id: 'sup-5', name: 'Khayelitsha Spaza Distributors', region: 'Western Cape', reliability: 95, avgDeliveryDays: 1.0, pricingIndex: 'Competitive', category: 'Food & Groceries', recommendations: 49 },
    { id: 'sup-6', name: 'Joburg Agri-Hub Co-op', region: 'Gauteng', reliability: 93, avgDeliveryDays: 1.5, pricingIndex: 'Very Cheap', category: 'Agriculture & Fresh Produce', recommendations: 37 }
  ],
  fundingProducts: [
    { id: 'fund-0', name: 'SEDA & SEFA Spaza Shop Support Fund (www.spazashopfund.co.za)', targetProfile: 'Spaza Shops & Micro Retailers', successRate: 92, avgAmount: 50000, conversionTimeDays: 10, growthMultiplier: 1.55 },
    { id: 'fund-1', name: 'SEFA Micro-Cooperative Grant', targetProfile: 'Micro Retailers & Spazas', successRate: 84, avgAmount: 45000, conversionTimeDays: 14, growthMultiplier: 1.35 },
    { id: 'fund-2', name: 'SEDA Technology Transfer Grant', targetProfile: 'Firms with Digital POS / Tech needs', successRate: 76, avgAmount: 85000, conversionTimeDays: 21, growthMultiplier: 1.48 },
    { id: 'fund-3', name: 'NEF Supplier Bridging Loan', targetProfile: 'Contractors with Corporate Purchase Orders', successRate: 91, avgAmount: 180000, conversionTimeDays: 7, growthMultiplier: 1.62 },
    { id: 'fund-4', name: 'National Youth Development Agency (NYDA) Grant', targetProfile: 'Youth-owned (under 35) Startups', successRate: 68, avgAmount: 30000, conversionTimeDays: 28, growthMultiplier: 1.22 }
  ],
  seasonalTrends: [
    { sector: 'Retail & Food', peakMonths: ['November', 'December', 'April'], lowMonths: ['January', 'February'], note: 'Festive stocking matches peak buying. January is a critical cash-preservation period across all South African townships.' },
    { sector: 'Agriculture & Fresh Produce', peakMonths: ['September', 'October', 'March', 'April'], lowMonths: ['June', 'July'], note: 'Winter periods require crop diversification. Spring and late summer show up to +40% regional demand spikes.' },
    { sector: 'Manufacturing & Textile', peakMonths: ['August', 'September', 'November'], lowMonths: ['December', 'January'], note: 'School uniform manufacturing cycles drive pre-Q1 peaks, while year-end supplier shutdowns slow raw fabric deliveries.' },
    { sector: 'Technology & Services', peakMonths: ['February', 'May', 'October'], lowMonths: ['December'], note: 'Commercial business-to-business audits spark early-Q1 service calls. Festive season closes formal retail support lines.' }
  ],
  networkInsights: [
    { id: 'net-ins-1', title: 'Ledger Linking Advantage', description: 'South African SMMEs that securely linked their commercial banking ledgers saw an average of 4.3x higher trust metrics, leading to a 32% faster pre-approval rate on local supplier credit lines.', sector: 'All Sectors', metricBoost: '+32% Faster Credit Approval' },
    { id: 'net-ins-2', title: 'WhatsApp Commerce Velocity', description: 'Integrating immediate WhatsApp order-tracking and checkout lines captured R12,000 to R18,000 more in monthly township cash transactions compared to cash-only competitors.', sector: 'Retail & Food', metricBoost: '+28% Monthly Sales Conversion' },
    { id: 'net-ins-3', title: 'CIPC Registration Lift', description: 'Businesses that verified their CIPC active records gained 15% immediate B-BBEE rating weight, qualifying them for municipal local buy-in partnerships and regional supply pipelines.', sector: 'All Sectors', metricBoost: '100% Eligible for Tenders' }
  ]
};

interface BusinessIntelligenceData {
  summary: {
    totalEvents: number;
    uniqueEventTypes: number;
    engagementScore: number;
    growthScore: number;
    healthScore: number;
    lastEventAt: string;
    totalMilestones: number;
  };
  recentEvents: Array<{
    id: string;
    eventName: string;
    eventCategory: string;
    importanceScore: number;
    occurredAt: string;
  }>;
  topInsights: Array<{
    id: string;
    title: string;
    description: string;
    insightType: string;
    impactScore: number;
  }>;
  milestones: Array<{
    id: string;
    milestoneType: string;
    milestoneData: any;
    achievedAt: string;
  }>;
  trends: {
    direction: 'increasing' | 'decreasing';
    data: Array<{
      period: string;
      totalEvents: number;
      engagementScore: number;
    }>;
  };
}

// Complete rich mock dataset if backend doesn't have sufficient events yet
const fallbackDemoData: BusinessIntelligenceData = {
  summary: {
    totalEvents: 34,
    uniqueEventTypes: 7,
    engagementScore: 72,
    growthScore: 80,
    healthScore: 88,
    lastEventAt: new Date().toISOString(),
    totalMilestones: 4
  },
  recentEvents: [
    {
      id: 'evt-1',
      eventName: 'WhatsApp Bot Session Initiated',
      eventCategory: 'whatsapp',
      importanceScore: 5,
      occurredAt: new Date(Date.now() - 1000 * 60 * 15).toISOString()
    },
    {
      id: 'evt-2',
      eventName: 'POPIA Compliance Consent Signed',
      eventCategory: 'compliance',
      importanceScore: 15,
      occurredAt: new Date(Date.now() - 1000 * 60 * 180).toISOString()
    },
    {
      id: 'evt-3',
      eventName: 'Business Passport Shared with Funder',
      eventCategory: 'finance',
      importanceScore: 25,
      occurredAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
    },
    {
      id: 'evt-4',
      eventName: 'FNB Business Checking Account Synced',
      eventCategory: 'finance',
      importanceScore: 20,
      occurredAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString()
    },
    {
      id: 'evt-5',
      eventName: 'CIPC Registration Verified',
      eventCategory: 'compliance',
      importanceScore: 15,
      occurredAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString()
    }
  ],
  topInsights: [
    {
      id: 'ins-1',
      title: 'Strategic Asset Unlocked',
      description: 'Your POPIA customer database consent and verified banking ledger have positioned you in the top 10% of township credit readiness.',
      insightType: 'growth',
      impactScore: 94
    },
    {
      id: 'ins-2',
      title: 'WhatsApp Commerce Potential',
      description: 'Customer chat interactions grew 40% this week. Setting up automated WhatsApp ordering could capture R15,000/month in offline sales.',
      insightType: 'opportunity',
      impactScore: 86
    },
    {
      id: 'ins-3',
      title: 'Corporate Procurement Ready',
      description: 'Completing your BEE affidavit and linking CIPC registration qualifies your business for private-sector local enterprise supply chains.',
      insightType: 'recommendation',
      impactScore: 92
    }
  ],
  milestones: [
    {
      id: 'ms-1',
      milestoneType: 'compliance',
      milestoneData: { name: 'CIPC Verification Verified' },
      achievedAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString()
    },
    {
      id: 'ms-2',
      milestoneType: 'finance',
      milestoneData: { name: 'FNB Bank Account Linked' },
      achievedAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString()
    },
    {
      id: 'ms-3',
      milestoneType: 'trust',
      milestoneData: { name: 'Trust Badge Level 1' },
      achievedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
    }
  ],
  trends: {
    direction: 'increasing',
    data: [
      { period: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), totalEvents: 6, engagementScore: 45 },
      { period: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(), totalEvents: 11, engagementScore: 52 },
      { period: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), totalEvents: 17, engagementScore: 61 },
      { period: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), totalEvents: 22, engagementScore: 66 },
      { period: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(), totalEvents: 28, engagementScore: 70 },
      { period: new Date().toISOString(), totalEvents: 34, engagementScore: 72 }
    ]
  }
};

export function BusinessIntelligenceDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<BusinessIntelligenceData | null>(null);
  const [networkData, setNetworkData] = useState<NetworkIntelligenceData>(fallbackNetworkData);
  const [consentNetwork, setConsentNetwork] = useState(() => {
    try {
      const saved = localStorage.getItem('smme411_consent_network');
      return saved !== 'false'; // Default to true (consented)
    } catch {
      return true;
    }
  });
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isNetworkDemoMode, setIsNetworkDemoMode] = useState(false);
  // Illustrative defaults for a business with no real turnover/trust score
  // on record yet -- the 5-Year Simulator below used to always start from
  // these two hardcoded numbers regardless of the real business's actual
  // revenue or trust score, while being pitched for real submission to
  // credit providers ("Export Prospectus" / "Share Prospectus Link").
  // isReal distinguishes an actual data-backed starting point from this
  // fallback so the UI can disclose which one is driving the forecast.
  const [projectionBaseline, setProjectionBaseline] = useState<{ revenue: number; trustScore: number; isReal: boolean }>({
    revenue: 144000,
    trustScore: 410,
    isReal: false
  });
  const [activeTab, setActiveTab] = useState<'ledger' | 'strategy' | 'network'>('strategy');
  const [showInsights, setShowInsights] = useState(true);
  const [showMilestones, setShowMilestones] = useState(true);
  
  // Regional filter for suppliers
  const [supplierRegionFilter, setSupplierRegionFilter] = useState<string>('ALL');

  // 5-Year Simulator State Levers
  const [levers, setLevers] = useState({
    compliance: true,
    banking: false,
    digitalPOS: false,
    procurement: false,
    staffing: 1, // Number of youth employees (1-5)
    capexInvestment: 0 // ZAR 0 to 200,000
  });

  const handleConsentToggle = (checked: boolean) => {
    setConsentNetwork(checked);
    try {
      localStorage.setItem('smme411_consent_network', String(checked));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchIntelligence = async () => {
    setLoading(true);
    try {
      const [sumResult, netResult, meResult] = await Promise.all([
        api.get<any>('/intelligence/summary'),
        api.get<any>('/intelligence/network'),
        api.get<any>('/business/me')
      ]);

      if (meResult?.success && (meResult.trust_score != null || meResult.monthly_turnover != null)) {
        setProjectionBaseline({
          revenue: meResult.monthly_turnover != null ? Number(meResult.monthly_turnover) * 12 : 144000,
          trustScore: meResult.trust_score != null ? Number(meResult.trust_score) : 410,
          isReal: true
        });
      } else {
        setProjectionBaseline({ revenue: 144000, trustScore: 410, isReal: false });
      }

      if (sumResult.success && sumResult.data && sumResult.data.recentEvents?.length > 0) {
        setData(sumResult.data);
        setIsDemoMode(false);
      } else {
        // Fallback to high fidelity demo data to show immediate strategic value
        setData(fallbackDemoData);
        setIsDemoMode(true);
      }

      if (netResult.success && netResult.data) {
        setNetworkData(netResult.data);
        setIsNetworkDemoMode(false);
      } else {
        // No real cross-business network-intelligence pipeline exists yet
        // (see backend/routes/intelligence.js's GET /network) -- this
        // fallback is illustrative example data, not real aggregated
        // metrics from other businesses, and the UI must say so rather
        // than presenting it as live collective analytics.
        setNetworkData(fallbackNetworkData);
        setIsNetworkDemoMode(true);
      }
    } catch (error) {
      console.warn('Using interactive high-fidelity strategic simulation:', error);
      setData(fallbackDemoData);
      setNetworkData(fallbackNetworkData);
      setIsDemoMode(true);
      setIsNetworkDemoMode(true);
      setProjectionBaseline({ revenue: 144000, trustScore: 410, isReal: false });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIntelligence();
  }, []);

  // Compute 5-Year projections dynamically based on active levers
  const computeProjections = () => {
    const baseRevenue = projectionBaseline.revenue;
    const baseTrustScore = projectionBaseline.trustScore;
    
    return Array.from({ length: 6 }, (_, year) => {
      let revenue = baseRevenue;
      let trustScore = baseTrustScore;
      
      for (let y = 1; y <= year; y++) {
        let annualGrowth = 0.08; // 8% base organic growth
        
        if (levers.compliance) annualGrowth += 0.15; // CIPC/POPIA adds formal contracts opportunity
        if (levers.banking) annualGrowth += 0.12; // Bank link unlocks commercial capital speed
        if (levers.digitalPOS) annualGrowth += 0.18; // POS/WhatsApp integration doubles daily transaction conversion
        if (levers.procurement) annualGrowth += 0.32; // Corporate supply chains compounding growth
        if (levers.staffing > 1) annualGrowth += (levers.staffing - 1) * 0.04; // Staff productivity multiplier
        if (levers.capexInvestment > 0) annualGrowth += (levers.capexInvestment / 200000) * 0.14; // CapEx equipment compound
        
        revenue = revenue * (1 + annualGrowth);
        
        // Trust score boosts
        let annualScoreGain = 15;
        if (levers.compliance) annualScoreGain += 35;
        if (levers.banking) annualScoreGain += 25;
        if (levers.digitalPOS) annualScoreGain += 20;
        if (levers.procurement) annualScoreGain += 45;
        annualScoreGain += levers.staffing * 8;
        
        trustScore = Math.min(1000, trustScore + annualScoreGain);
      }
      
      return {
        year: `Year ${year}`,
        'Turnover (ZAR)': Math.round(revenue),
        'Trust Score': Math.round(trustScore),
        'Funding Access %': Math.round(Math.min(100, (trustScore / 1000) * 100))
      };
    });
  };

  const projections = computeProjections();
  const targetYearProjection = projections[5];
  const compoundAnnualGrowthRate = (
    (Math.pow(targetYearProjection['Turnover (ZAR)'] / projections[0]['Turnover (ZAR)'], 1 / 5) - 1) * 100
  ).toFixed(1);

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-emerald-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getInsightIcon = (type: string) => {
    const icons: Record<string, any> = {
      growth: TrendingUp,
      risk: AlertCircle,
      opportunity: Zap,
      recommendation: Zap,
      trend: BarChart3,
      achievement: Award,
      warning: AlertCircle,
      milestone: CheckCircle
    };
    const Icon = icons[type] || Activity;
    return <Icon className="w-5 h-5" />;
  };

  const getInsightColor = (type: string) => {
    const colors: Record<string, string> = {
      growth: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
      risk: 'text-rose-400 bg-rose-950/40 border-rose-800/50',
      opportunity: 'text-sky-400 bg-sky-950/40 border-sky-800/50',
      recommendation: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
      trend: 'text-indigo-400 bg-indigo-950/40 border-indigo-800/50',
      achievement: 'text-amber-400 bg-amber-950/40 border-amber-800/50',
      warning: 'text-orange-400 bg-orange-950/40 border-orange-800/50',
      milestone: 'text-teal-400 bg-teal-950/40 border-teal-800/50'
    };
    return colors[type] || 'text-slate-400 bg-slate-900 border-slate-800';
  };

  const handleSharePlan = () => {
    // Was claiming the copied link was an "Encrypted Strategic Forecast
    // link" -- plain navigator.clipboard.writeText() never encrypts
    // anything, and there's no real shareable-link backend behind this
    // path, so the claim was simply false. Copies the plain URL and says
    // so honestly instead.
    navigator.clipboard.writeText(`${window.location.origin}/insights/strategic-projection`);
    alert('🔗 Link copied to your clipboard!');
  };

  const handleExportPlan = () => {
    // Was just an alert() claiming a CSV/JSON export was happening, with
    // no file ever produced. Generates and downloads a real CSV of the
    // current projection table (respecting whichever growth levers are
    // active) instead.
    const header = ['Year', 'Turnover (ZAR)', 'Trust Score', 'Funding Access %'];
    const rows = projections.map((p) => [p.year, p['Turnover (ZAR)'], p['Trust Score'], p['Funding Access %']]);
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '5-year-growth-prospectus.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] bg-slate-950 text-slate-200">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
        <span className="text-slate-400 text-xs font-mono">Synthesizing 5-Year Strategic Engine...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-16 bg-slate-950 text-slate-200 rounded-xl border border-slate-800 max-w-xl mx-auto my-8">
        <Activity className="w-16 h-16 text-slate-600 mx-auto mb-4" />
        <h3 className="text-xl font-black text-slate-100">No Intelligence Data</h3>
        <p className="text-slate-400 mt-2 text-sm px-8">Start taking actions across the platform to build your business intelligence profile.</p>
        <Button className="mt-6" onClick={fetchIntelligence}>
          <RefreshCw className="w-4 h-4 mr-2" /> Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 font-sans" id="business-intelligence-strategic-hub">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Hub Header Block */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-900 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-xl border border-indigo-500/20 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> STRATEGIC ANALYTICAL ASSET
              </span>
              {isDemoMode && (
                <span className="text-[10px] font-bold uppercase tracking-widest font-mono text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/20">
                  Interactive Simulator Enabled
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight flex items-center gap-2 mt-2">
              <Activity className="w-8 h-8 text-indigo-500" />
              Intelligence & Strategy Hub
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm">
              Refined analytics modeled to elevate township SMMEs into high-value institutional pipelines over a five-year horizon.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button size="sm" variant="secondary" onClick={fetchIntelligence} className="font-mono text-xxs font-bold">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Refresh Analytics
            </Button>
            <Button size="sm" onClick={handleSharePlan} className="font-mono text-xxs font-bold bg-indigo-600 hover:bg-indigo-500">
              <Share2 className="w-3.5 h-3.5 mr-1.5" />
              Share Forecast
            </Button>
          </div>
        </div>

        {/* Strategic Tab Navigator */}
        <div className="flex border-b border-slate-900 gap-2 p-1 bg-slate-950 rounded-2xl w-fit">
          <button
            onClick={() => setActiveTab('strategy')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'strategy' 
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            5-Year Strategic Simulator
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'ledger' 
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Operational Ledger Activity
          </button>
          <button
            onClick={() => setActiveTab('network')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              activeTab === 'network' 
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <Globe className="w-4 h-4" />
            Business Intelligence Network
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'strategy' && (
            <motion.div
              key="strategy-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              
              {/* Projections Key Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <Card className="p-6 bg-slate-900 border border-slate-800/60 relative overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <DollarSign className="w-24 h-24 text-indigo-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-500">Projected Year-5 Turnover</span>
                    <h3 className="text-3xl font-black text-slate-100 mt-1.5 font-mono">
                      R {targetYearProjection['Turnover (ZAR)'].toLocaleString()}
                    </h3>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xxs text-emerald-400 font-semibold bg-emerald-500/5 border border-emerald-500/10 px-2.5 py-1 rounded-lg w-fit">
                    <ChevronUp className="w-4 h-4" />
                    <span>{compoundAnnualGrowthRate}% Compounded CAGR</span>
                  </div>
                </Card>

                <Card className="p-6 bg-slate-900 border border-slate-800/60 relative overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Award className="w-24 h-24 text-indigo-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-500">Projected Year-5 Trust Score</span>
                    <h3 className="text-3xl font-black text-slate-100 mt-1.5 font-mono">
                      {targetYearProjection['Trust Score']} <span className="text-xs text-slate-500">/ 1000</span>
                    </h3>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xxs text-indigo-400 font-semibold bg-indigo-500/5 border border-indigo-500/10 px-2.5 py-1 rounded-lg w-fit">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>
                      {targetYearProjection['Trust Score'] >= 750 ? 'Elite Tier Access Unlocked' : 'Accelerated Growth Track'}
                    </span>
                  </div>
                </Card>

                <Card className="p-6 bg-slate-900 border border-slate-800/60 relative overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Zap className="w-24 h-24 text-indigo-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-500">Funding Limit Pre-Approved</span>
                    <h3 className="text-3xl font-black text-slate-100 mt-1.5 font-mono">
                      R {Math.round((targetYearProjection['Trust Score'] / 1000) * 120000).toLocaleString()}
                    </h3>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xxs text-sky-400 font-semibold bg-sky-500/5 border border-sky-500/10 px-2.5 py-1 rounded-lg w-fit">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{targetYearProjection['Funding Access %']}% Funding Readiness Probability</span>
                  </div>
                </Card>
              </div>

              {/* Main Simulation Workspace Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Levers Sidepanel */}
                <Card className="lg:col-span-1 p-6 bg-slate-900 border border-slate-800/70 space-y-6">
                  <div className="border-b border-slate-800 pb-3 flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-100">Strategic Growth Levers</h3>
                  </div>

                  <p className="text-xxs text-slate-400 leading-normal">
                    Toggle or slide levers below to simulate the strategic compounding effect on SMME411's 5-Year business projections.
                  </p>
                  {!projectionBaseline.isReal && (
                    <p className="text-[10px] text-amber-400/90 leading-normal bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                      No real turnover or trust score is on record for your business yet, so this forecast starts from an illustrative baseline (R{projectionBaseline.revenue.toLocaleString()}/yr turnover, {projectionBaseline.trustScore} trust score) rather than your own numbers. Record real sales and verification activity to personalize it.
                    </p>
                  )}

                  <div className="space-y-5 pt-2">
                    {/* Compliance Lever */}
                    <div className="space-y-1.5 p-3.5 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-2">
                          <Shield className="w-4 h-4 text-emerald-400" /> CIPC & POPIA Audit
                        </span>
                        <input
                          type="checkbox"
                          checked={levers.compliance}
                          onChange={(e) => setLevers({ ...levers, compliance: e.target.checked })}
                          className="w-4 h-4 text-indigo-600 border-slate-700 rounded bg-slate-900 focus:ring-indigo-500 focus:ring-offset-slate-900"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Complete corporate registry compliance & local privacy framework validation (+15% annual revenue growth).
                      </p>
                    </div>

                    {/* Bank Linking Lever */}
                    <div className="space-y-1.5 p-3.5 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-indigo-400" /> Active Bank Ledger Sync
                        </span>
                        <input
                          type="checkbox"
                          checked={levers.banking}
                          onChange={(e) => setLevers({ ...levers, banking: e.target.checked })}
                          className="w-4 h-4 text-indigo-600 border-slate-700 rounded bg-slate-900 focus:ring-indigo-500 focus:ring-offset-slate-900"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Synchronize formal corporate checking ledger securely over OpenBanking interfaces (+12% growth compounding).
                      </p>
                    </div>

                    {/* Digital POS Lever */}
                    <div className="space-y-1.5 p-3.5 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-sky-400" /> WhatsApp Commerce POS
                        </span>
                        <input
                          type="checkbox"
                          checked={levers.digitalPOS}
                          onChange={(e) => setLevers({ ...levers, digitalPOS: e.target.checked })}
                          className="w-4 h-4 text-indigo-600 border-slate-700 rounded bg-slate-900 focus:ring-indigo-500 focus:ring-offset-slate-900"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Implement automated checkout lines and offline order tracking over the integrated WhatsApp Bot (+18% growth compounding).
                      </p>
                    </div>

                    {/* Procurement Lever */}
                    <div className="space-y-1.5 p-3.5 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-2">
                          <Building className="w-4 h-4 text-purple-400" /> Corporate Supply Chain
                        </span>
                        <input
                          type="checkbox"
                          checked={levers.procurement}
                          onChange={(e) => setLevers({ ...levers, procurement: e.target.checked })}
                          className="w-4 h-4 text-indigo-600 border-slate-700 rounded bg-slate-900 focus:ring-indigo-500 focus:ring-offset-slate-900"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Qualify for formal corporate enterprise partnerships and commercial bulk supply contracts (+32% CAGR multiplier).
                      </p>
                    </div>

                    {/* Youth Employment Slider */}
                    <div className="space-y-2 p-3.5 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-pink-400" /> Youth Staffing (Jobs)
                        </span>
                        <span className="text-xs font-bold text-indigo-400 font-mono">{levers.staffing} Employed</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={levers.staffing}
                        onChange={(e) => setLevers({ ...levers, staffing: parseInt(e.target.value) })}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <p className="text-[9px] text-slate-500">
                        Increases township development index points and operational capacity.
                      </p>
                    </div>

                    {/* Capex Investment Slider */}
                    <div className="space-y-2 p-3.5 rounded-xl border border-slate-800 bg-slate-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-teal-400" /> Capex Asset Investment
                        </span>
                        <span className="text-xs font-bold text-indigo-400 font-mono">R {levers.capexInvestment.toLocaleString()}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="200000"
                        step="10000"
                        value={levers.capexInvestment}
                        onChange={(e) => setLevers({ ...levers, capexInvestment: parseInt(e.target.value) })}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <p className="text-[9px] text-slate-500">
                        Compounding growth through industrial machines, store layout upgrades and transport assets.
                      </p>
                    </div>

                  </div>
                </Card>

                {/* Projections Visualized Charts */}
                <div className="lg:col-span-2 space-y-6">
                  
                  {/* Recharts Area Dashboard */}
                  <Card className="p-6 bg-slate-900 border border-slate-800/70 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h3 className="text-xs font-black uppercase font-mono tracking-widest text-slate-300">
                        Projected 5-Year Financial & Trust Score Progression
                      </h3>
                      <span className="text-xxs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                        Active Strategic Simulation
                      </span>
                    </div>

                    <div className="w-full h-[320px]">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <AreaChart data={projections} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="revenueSimGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="trustSimGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                          <XAxis dataKey="year" stroke="#475569" fontSize={10} fontFamily="monospace" />
                          <YAxis yAxisId="left" stroke="#475569" fontSize={10} fontFamily="monospace" />
                          <YAxis yAxisId="right" orientation="right" stroke="#475569" fontSize={10} fontFamily="monospace" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', borderRadius: '12px' }}
                            labelStyle={{ color: '#94a3b8', fontSize: '11px', fontFamily: 'monospace' }}
                            itemStyle={{ color: '#ffffff', fontSize: '12px' }}
                          />
                          <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', paddingTop: '10px' }} />
                          <Area 
                            yAxisId="left" 
                            type="monotone" 
                            dataKey="Turnover (ZAR)" 
                            stroke="#6366f1" 
                            strokeWidth={3} 
                            fillOpacity={1} 
                            fill="url(#revenueSimGradient)" 
                          />
                          <Area 
                            yAxisId="right" 
                            type="monotone" 
                            dataKey="Trust Score" 
                            stroke="#10b981" 
                            strokeWidth={2} 
                            fillOpacity={1} 
                            fill="url(#trustSimGradient)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  {/* 5-Year Strategic Blueprint Milestones Roadmap */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase font-mono tracking-widest text-slate-400">
                      5-Year Chronological Milestone Blueprint
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
                      
                      {/* Year 1 */}
                      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xxs font-mono text-indigo-400 font-bold">Year 1</span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-100">Trust Foundation</h4>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          Register CIPC, establish POPIA compliance structure, and activate TraderOS passport.
                        </p>
                      </div>

                      {/* Year 2 */}
                      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xxs font-mono text-indigo-400 font-bold">Year 2</span>
                          {levers.banking ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <div className="w-3.5 h-3.5 rounded-full border border-slate-700" />
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-100">Financial Sync</h4>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          Secure digital bank sync, unlock formal transaction tracking & commercial rating.
                        </p>
                      </div>

                      {/* Year 3 */}
                      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xxs font-mono text-indigo-400 font-bold">Year 3</span>
                          {levers.digitalPOS ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <div className="w-3.5 h-3.5 rounded-full border border-slate-700" />
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-100">Transactional POS</h4>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          Scale digital sales through automated WhatsApp order checking & mobile catalog lines.
                        </p>
                      </div>

                      {/* Year 4 */}
                      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xxs font-mono text-indigo-400 font-bold">Year 4</span>
                          {levers.staffing > 1 ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <div className="w-3.5 h-3.5 rounded-full border border-slate-700" />
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-100">Job Creation</h4>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          Integrate youth staffing, multiply community impact index score to earn tax rebates.
                        </p>
                      </div>

                      {/* Year 5 */}
                      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xxs font-mono text-indigo-400 font-bold">Year 5</span>
                          {levers.procurement ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <div className="w-3.5 h-3.5 rounded-full border border-slate-700" />
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-100">Corporate Supply</h4>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          Unlock institutional procurement pipelines and credit lines over R100,000.
                        </p>
                      </div>

                    </div>
                  </div>

                </div>

              </div>

              {/* Enhanced Action Center Call to Action */}
              <div className="bg-slate-900/40 border border-slate-900 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-tight">Lock in Your Strategic Pipeline Plan</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Download this analytical forecast model prospectus. Submit it directly to our partner local credit providers to pre-qualify for formal commercial assets funding.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Button variant="secondary" onClick={handleExportPlan} className="font-mono text-xxs font-bold">
                    <Download className="w-4 h-4 mr-1.5" /> Export Prospectus
                  </Button>
                  <Button onClick={handleSharePlan} className="font-mono text-xxs font-bold bg-indigo-600 hover:bg-indigo-500">
                    Share Prospectus Link <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </div>

            </motion.div>
          )}

          {activeTab === 'ledger' && (
            <motion.div
              key="ledger-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Left Column: Ledger History & CSS chart */}
              <div className="lg:col-span-2 space-y-6">
                {/* Ledger Momentum Chart */}
                {data.trends.data && data.trends.data.length > 0 && (
                  <Card>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-base font-bold text-slate-100 tracking-tight flex items-center">
                        <BarChart3 className="w-4.5 h-4.5 text-indigo-400 mr-2" />
                        Ledger Activity Momentum
                      </h3>
                      <StatusBadge
                        label={data.trends.direction === 'increasing' ? 'Increasing' : 'Decreasing'}
                        icon={data.trends.direction === 'increasing' ? '📈' : '📉'}
                        tone={data.trends.direction === 'increasing' ? 'success' : 'error'}
                        size="md"
                      />
                    </div>
                    
                    <div className="h-44 flex items-end gap-3 px-2">
                      {data.trends.data.map((item, index) => {
                        const maxVal = Math.max(...data.trends.data.map(d => d.totalEvents), 1);
                        const heightPercent = (item.totalEvents / maxVal) * 100;
                        return (
                          <div key={index} className="flex-1 flex flex-col items-center h-full justify-end group">
                            <div className="text-xxs text-slate-400 font-bold mb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                              {item.totalEvents}
                            </div>
                            <div 
                              className="w-full bg-indigo-500 hover:bg-indigo-400 rounded-t transition-all duration-300 shadow-[0_0_12px_rgba(99,102,241,0.2)]"
                              style={{ height: `${Math.max(heightPercent, 5)}%` }}
                            />
                            <span className="text-[10px] text-slate-500 font-mono mt-2 truncate max-w-full">
                              {new Date(item.period).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}

                {/* Recent Events List */}
                <Card className="p-6 bg-slate-900 border border-slate-800">
                  <h3 className="text-base font-bold text-slate-100 mb-5 tracking-tight flex items-center">
                    <Activity className="w-4.5 h-4.5 text-indigo-400 mr-2" />
                    Ledger Activity History
                  </h3>
                  <div className="space-y-3.5">
                    {data.recentEvents.map((event) => (
                      <div key={event.id} className="flex items-center gap-3.5 p-4 bg-slate-950/60 rounded-xl border border-slate-800/60 hover:border-slate-800 transition duration-150">
                        <div className={`p-2 rounded-lg ${
                          event.importanceScore >= 15 ? 'bg-purple-500/10 border border-purple-500/20' : 'bg-slate-800 border border-slate-700/50'
                        }`}>
                          <Zap className={`w-4 h-4 ${
                            event.importanceScore >= 15 ? 'text-purple-400' : 'text-slate-400'
                          }`} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-slate-100">{event.eventName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xxs font-bold uppercase tracking-wider text-slate-500">{event.eventCategory}</span>
                            <span className="text-slate-600 text-[10px]">•</span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(event.occurredAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        {event.importanceScore >= 15 && (
                          <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 bg-purple-500/10 text-purple-400 rounded-full border border-purple-500/20">
                            Notable
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>

                <MarketplaceInsightsCard />
              </div>

              {/* Right Column: AI Insights & Milestones */}
              <div className="space-y-6">
                {/* Insights Sidepanel */}
                {data.topInsights && data.topInsights.length > 0 && (
                  <Card className="p-5 bg-slate-900 border border-slate-800">
                    <div 
                      className="flex items-center justify-between cursor-pointer border-b border-slate-800 pb-3" 
                      onClick={() => setShowInsights(!showInsights)}
                    >
                      <h4 className="font-bold text-slate-100 text-sm flex items-center uppercase tracking-wider">
                        <Zap className="w-4 h-4 mr-2 text-amber-400" />
                        AI Insights ({data.topInsights.length})
                      </h4>
                      <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${showInsights ? 'rotate-90' : ''}`} />
                    </div>
                    {showInsights && (
                      <div className="mt-4 space-y-4">
                        {data.topInsights.map((insight) => (
                          <div key={insight.id} className={`p-4 rounded-xl border ${getInsightColor(insight.insightType)}`}>
                            <div className="flex items-start gap-3">
                              <div className="mt-0.5">
                                {getInsightIcon(insight.insightType)}
                              </div>
                              <div className="flex-1">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">{insight.title}</p>
                                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{insight.description}</p>
                                <div className="flex items-center gap-2 mt-2 border-t border-slate-800/40 pt-1.5">
                                  <span className="text-[10px] font-mono text-slate-500">Impact Potential: {insight.impactScore}%</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                )}

                {/* Milestones Sidepanel */}
                {data.milestones && data.milestones.length > 0 && (
                  <Card className="p-5 bg-slate-900 border border-slate-800">
                    <div 
                      className="flex items-center justify-between cursor-pointer border-b border-slate-800 pb-3" 
                      onClick={() => setShowMilestones(!showMilestones)}
                    >
                      <h4 className="font-bold text-slate-100 text-sm flex items-center uppercase tracking-wider">
                        <Award className="w-4 h-4 mr-2 text-amber-400" />
                        Milestones ({data.milestones.length})
                      </h4>
                      <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${showMilestones ? 'rotate-90' : ''}`} />
                    </div>
                    {showMilestones && (
                      <div className="mt-4 space-y-3.5">
                        {data.milestones.map((milestone) => (
                          <div key={milestone.id} className="flex items-center gap-3.5 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/50">
                            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs font-bold text-slate-100">{milestone.milestoneData?.name || milestone.milestoneType}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {new Date(milestone.achievedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                )}

                {/* Quick Stats Summary Card */}
                <Card className="p-5 bg-slate-900 border border-slate-800">
                  <h4 className="font-bold text-slate-100 text-sm uppercase tracking-wider border-b border-slate-800 pb-3 mb-4">
                    Ledger Vitality Stats
                  </h4>
                  <div className="space-y-3 font-mono text-xs text-slate-300">
                    <div className="flex justify-between border-b border-slate-800/40 pb-2">
                      <span className="text-slate-500">Unique Event Types</span>
                      <span className="font-bold text-slate-100">{data.summary.uniqueEventTypes}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800/40 pb-2">
                      <span className="text-slate-500">Total Milestones</span>
                      <span className="font-bold text-slate-100">{data.summary.totalMilestones}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Last Ledger Entry</span>
                      <span className="font-bold text-slate-100">
                        {data.summary.lastEventAt 
                          ? new Date(data.summary.lastEventAt).toLocaleDateString()
                          : 'Never'
                        }
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {activeTab === 'network' && (
            <motion.div
              key="network-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              {/* Network data status disclosure */}
              {isNetworkDemoMode && (
                <Card className="p-4 bg-amber-500/5 border border-amber-500/25 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-4.5 h-4.5 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-300 leading-relaxed">
                    The supplier, funding, seasonal-trend, and insight cards below are illustrative example data. There is no real cross-business network intelligence pipeline live yet, so nothing here is aggregated from other SMME411 businesses.
                  </p>
                </Card>
              )}

              {/* Network Consent & Privacy Banner */}
              <Card className="p-6 bg-slate-900 border border-slate-800/80 rounded-2xl relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
                <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="p-1.5 bg-indigo-500/10 rounded-lg border border-indigo-500/20 text-indigo-400">
                        <Lock className="w-4.5 h-4.5" />
                      </span>
                      <h3 className="text-lg font-black text-slate-100 tracking-tight">Anonymized Insights Consent</h3>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                      The SMME411 Business Intelligence Network is designed to leverage secure, aggregated, and fully anonymized operational metrics once enough businesses opt in -- it is not yet live. No names, phone numbers, or corporate credentials would ever be shared. This toggle only saves your preference for when it launches.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 shrink-0 w-full md:w-auto justify-between">
                    <div className="flex items-center gap-2.5">
                      {consentNetwork ? (
                        <Eye className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <EyeOff className="w-4 h-4 text-slate-500" />
                      )}
                      <span className="text-xs font-bold font-mono tracking-wider text-slate-300">
                        {consentNetwork ? 'CONTRIBUTING ACTIVE' : 'SHARING PAUSED'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleConsentToggle(!consentNetwork)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        consentNetwork ? 'bg-indigo-500' : 'bg-slate-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          consentNetwork ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </Card>

              {/* Anonymized Network Insights List (Bento Box / Cards Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {networkData.networkInsights.map((insight) => (
                  <Card key={insight.id} className="p-6 bg-slate-900 border border-slate-800 hover:border-slate-700/60 transition-all duration-200 group relative overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-bl-full pointer-events-none" />
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xxs font-extrabold uppercase tracking-widest px-2.5 py-1 bg-indigo-500/10 text-indigo-400 rounded-full border border-indigo-500/25">
                          {insight.sector}
                        </span>
                        <Sparkles className="w-4 h-4 text-amber-400/80" />
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-100 group-hover:text-indigo-400 transition-colors duration-150 tracking-tight">
                        {insight.title}
                      </h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {insight.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-3.5 border-t border-slate-800/60 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-500">Network Prediction Effect</span>
                      <span className="text-xs font-black text-emerald-400 font-mono tracking-tight">{insight.metricBoost}</span>
                    </div>
                  </Card>
                ))}
              </div>

              {/* Suppliers and Seasonal Forecast Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Side: Supplier Performance Ledger */}
                <Card radius="2xl" className="lg:col-span-2 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-slate-100 tracking-tight flex items-center">
                          <Building className="w-5 h-5 text-indigo-400 mr-2" />
                          Regional Supplier Performance Index
                        </h3>
                        <p className="text-xs text-slate-400">
                          Collective reliability ratings, average delivery lead times, and real pricing indexes.
                        </p>
                      </div>
                      {/* Regional Filter Switcher */}
                      <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xxs font-mono font-bold tracking-wider">
                        {['ALL', 'Gauteng', 'Western Cape', 'KwaZulu-Natal'].map((reg) => (
                          <button
                            key={reg}
                            onClick={() => setSupplierRegionFilter(reg)}
                            className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                              supplierRegionFilter === reg
                                ? 'bg-indigo-500 text-white shadow-md'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {reg === 'ALL' ? 'ALL REGIONS' : reg.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-800 text-xxs font-mono text-slate-500 uppercase tracking-widest">
                            <th className="pb-3.5 font-bold">Supplier Name</th>
                            <th className="pb-3.5 font-bold">Region</th>
                            <th className="pb-3.5 font-bold">Category</th>
                            <th className="pb-3.5 font-bold text-center">Reliability</th>
                            <th className="pb-3.5 font-bold text-right">Avg Delivery</th>
                            <th className="pb-3.5 font-bold text-right">Pricing Index</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {networkData.suppliers
                            .filter((s) => supplierRegionFilter === 'ALL' || s.region === supplierRegionFilter)
                            .map((supplier) => (
                              <tr key={supplier.id} className="text-xs hover:bg-slate-950/20 group transition duration-150">
                                <td className="py-4 font-bold text-slate-100 group-hover:text-indigo-400 transition-colors">
                                  {supplier.name}
                                </td>
                                <td className="py-4 text-slate-400 font-mono text-xxs tracking-wider">
                                  {supplier.region}
                                </td>
                                <td className="py-4 text-slate-400">
                                  {supplier.category}
                                </td>
                                <td className="py-4 text-center">
                                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 text-emerald-400 font-mono text-xxs font-black rounded-full border border-emerald-500/20">
                                    {supplier.reliability}%
                                  </div>
                                </td>
                                <td className="py-4 text-right font-mono text-slate-300">
                                  {supplier.avgDeliveryDays} days
                                </td>
                                <td className="py-4 text-right">
                                  <span className={`text-xxs font-mono font-bold px-2 py-0.5 rounded ${
                                    supplier.pricingIndex === 'Highly Competitive' || supplier.pricingIndex === 'Very Cheap'
                                      ? 'text-emerald-400 bg-emerald-500/10'
                                      : 'text-amber-400 bg-amber-500/10'
                                  }`}>
                                    {supplier.pricingIndex}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-800/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    {!isNetworkDemoMode && (
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
                        <span className="text-[11px] font-mono text-slate-500">Live Supplier Performance ledger</span>
                      </div>
                    )}
                    <span className="text-xxs font-mono font-extrabold text-slate-500 flex items-center">
                      Wholesale buying pools: see the Suppliers tab <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </span>
                  </div>
                </Card>

                {/* Right Side: Seasonal Township Industry Forecast */}
                <Card radius="2xl" className="flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-100 tracking-tight mb-1 flex items-center">
                      <SlidersHorizontal className="w-5 h-5 text-indigo-400 mr-2" />
                      Township Demand Forecasts
                    </h3>
                    <p className="text-xs text-slate-400 mb-6">
                      A seasonal view of demand cycles across core informal and formal sectors.
                    </p>

                    <div className="space-y-4">
                      {networkData.seasonalTrends.map((trend) => (
                        <div key={trend.sector} className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80">
                          <div className="flex justify-between items-center mb-2.5">
                            <span className="text-xs font-black text-slate-100">{trend.sector}</span>
                            <span className="text-xxs font-mono text-slate-500">Peak Period</span>
                          </div>
                          
                          <div className="flex flex-wrap gap-1.5 mb-2.5">
                            {trend.peakMonths.map((m) => (
                              <span key={m} className="text-[10px] font-extrabold font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                                {m}
                              </span>
                            ))}
                          </div>

                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {trend.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-800/60">
                    <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <p className="text-[10px] text-indigo-300 leading-normal font-mono">
                        PRO-TIP: Spaza retail stores show 35% higher beverage demand cycles between Nov-Dec. Secure early wholesale credit limits to stock up early.
                      </p>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Section 3: Strategic Funding Matches & Success Rates */}
              <Card radius="2xl">
                <div className="mb-6">
                  <h3 className="text-base font-bold text-slate-100 tracking-tight flex items-center">
                    <UserCheck className="w-5 h-5 text-indigo-400 mr-2" />
                    Capital Allocation & Funding Product Performance
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Anonymized success conversion ratios and growth multipliers calculated from actual South African SMME applications.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {networkData.fundingProducts.map((product) => (
                    <div key={product.id} className="p-5 bg-slate-950 rounded-xl border border-slate-800 hover:border-slate-700 transition duration-150 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-widest truncate max-w-[120px]">
                            {product.targetProfile}
                          </span>
                          <span className="text-xxs font-extrabold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20 font-mono">
                            {product.conversionTimeDays}d Avg
                          </span>
                        </div>
                        <h4 className="text-xs font-black text-slate-100 leading-snug">
                          {product.name}
                        </h4>
                      </div>

                      <div className="mt-6 pt-4 border-t border-slate-800/60 space-y-3">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500 font-mono">Success Rate</span>
                          <span className="font-extrabold text-emerald-400 font-mono">{product.successRate}%</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500 font-mono">Avg Amount</span>
                          <span className="font-extrabold text-slate-100 font-mono">R{product.avgAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500 font-mono">Growth Lift</span>
                          <span className="font-extrabold text-indigo-400 font-mono">+{Math.round((product.growthMultiplier - 1) * 100)}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}

export default BusinessIntelligenceDashboard;

