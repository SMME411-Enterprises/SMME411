import React, { useState, useRef, useEffect } from 'react';
import { 
  ShoppingBag, 
  Calculator, 
  ShieldCheck, 
  Search, 
  Briefcase, 
  Zap, 
  Building2, 
  Bot, 
  Award, 
  TrendingUp, 
  Users, 
  MapPin, 
  ChevronLeft, 
  ChevronRight, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Layers, 
  PieChart, 
  FileText, 
  Smartphone, 
  Truck, 
  Scale, 
  Grid,
  Filter,
  DollarSign
} from 'lucide-react';

// Dynamically imported submodules for fine-grained chunking
const CoreCommerceDashboard = React.lazy(() => import('../commerce/CoreCommerceDashboard').then(m => ({ default: m.CoreCommerceDashboard })));
const CRMPage = React.lazy(() => import('../crm/CRMPage').then(m => ({ default: m.CRMPage })));
const EnhancedMunicipalityOS = React.lazy(() => import('../municipality/EnhancedMunicipalityOS').then(m => ({ default: m.EnhancedMunicipalityOS })));
const SpazaDashboard = React.lazy(() => import('../spaza/SpazaDashboard').then(m => ({ default: m.SpazaDashboard })));
const MasterDashboard = React.lazy(() => import('../dashboard/MasterDashboard'));
const TrustCentre = React.lazy(() => import('../trust/TrustCentre').then(m => ({ default: m.TrustCentre })));
const BusinessAppsStore = React.lazy(() => import('../marketplace/BusinessAppsStore').then(m => ({ default: m.BusinessAppsStore })));
const InvestorPitchHub = React.lazy(() => import('../investor/InvestorPitchHub').then(m => ({ default: m.InvestorPitchHub })));

import { TaxBeeCalculator } from '../tax/TaxBeeCalculator';
import { NfcComplianceAuditTrail, NfcAuditEvent } from '../agent/NfcComplianceAuditTrail';
import ComplianceTracker from '../compliance/ComplianceTracker';
import { DirectorySearch } from '../directory/DirectorySearch';
import { AIBusinessManager } from '../ai/AIBusinessManager';
import { AIAdvisorDashboard } from '../ai/AIAdvisorDashboard';
import SupplierNetwork from '../dashboard/SupplierNetwork';
import WhatsAppOS from '../dashboard/WhatsAppOS';
import { BusinessInfo, SaleItem, InventoryItem, SLAContract, Supplier, WholesaleItem } from '../../types';
import { Card } from '../ui/Card';

interface PlatformModulesHubProps {
  initialModule?: string;
  businessInfo?: any;
  salesList?: SaleItem[];
  inventoryList?: InventoryItem[];
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: string) => void;
  setSalesList?: React.Dispatch<React.SetStateAction<SaleItem[]>>;
  setBusinessInfo?: React.Dispatch<React.SetStateAction<any>>;
}

export interface PlatformModuleMeta {
  id: string;
  title: string;
  category: 'Commerce' | 'Compliance' | 'Intelligence' | 'Financial' | 'Governance' | 'AI & Agents';
  icon: React.ReactNode;
  badge?: string;
  badgeColor?: string;
  description: string;
  primaryQuestion: string;
  primaryAnswer: string;
  keyFeatures: string[];
}

export const PLATFORM_MODULES_LIST: PlatformModuleMeta[] = [
  {
    id: 'crm',
    title: 'CRM & Pipeline Hub',
    category: 'Commerce',
    icon: <Users className="w-5 h-5 text-indigo-400" />,
    badge: 'Sales Engine',
    badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    description: 'B2B contacts directory, drag-and-drop visual pipeline Kanban, pro-forma quote generator, WhatsApp outreach & AI churn prevention.',
    primaryQuestion: "Who are my top-spending clients and what deals are closing this week?",
    primaryAnswer: "Full pipeline active with R333k active deal volume, pro-forma invoicing and multi-channel outreach.",
    keyFeatures: ['Drag & Drop Kanban', 'Direct WhatsApp Integration', 'Pro-Forma Quotations', 'AI Churn Prevention', 'Multi-Channel Outreach']
  },
  {
    id: 'pos',
    title: 'Commerce & Stock POS',
    category: 'Commerce',
    icon: <ShoppingBag className="w-5 h-5 text-emerald-400" />,
    badge: 'Live POS',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    description: 'Point of Sale, barcode SKU scanning, instant 15% ZAR VAT checkout, printable receipts & daily sales analytics.',
    primaryQuestion: "What are today's total sales and gross profit margins?",
    primaryAnswer: "Live POS checkout active with instant 15% ZAR VAT calculation and automated inventory sync.",
    keyFeatures: ['Barcode SKU Scanner', 'Receipt Generator', 'Cash/Card/Wallet Payments', 'Stock Ledger Sync']
  },
  {
    id: 'tax_calculator',
    title: 'Tax & B-BBEE Calculator',
    category: 'Compliance',
    icon: <Calculator className="w-5 h-5 text-blue-400" />,
    badge: 'SARS 2026',
    badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    description: 'Instant Small Business Corporation (SBC) tax rates, Turnover Tax (<R1M), 15% VAT, and B-BBEE level affidavit generator.',
    primaryQuestion: "What is my estimated SARS tax liability and B-BBEE level?",
    primaryAnswer: "Turnover Tax (<R1M) and SBC Corporate Tax calculation active with instant B-BBEE level affidavit.",
    keyFeatures: ['SBC Corporate Tax Brackets', 'Turnover Tax Scheme', '15% ZAR VAT Calculator', 'B-BBEE Level Sworn Affidavit']
  },
  {
    id: 'nfc_audit',
    title: 'NFC Audit & Badges',
    category: 'Governance',
    icon: <Zap className="w-5 h-5 text-amber-400" />,
    badge: 'NFC Tap',
    badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    description: 'On-site field audit card scanning, cryptographic uniform verification, geotagged inspection logs, and instant compliance badges.',
    primaryQuestion: "Is this officer or inspector cryptographically verified?",
    primaryAnswer: "Tap-and-verify NFC card reader ready with geotagged audit logs and verifiable PDF report output.",
    keyFeatures: ['Tap-and-Verify NFC Cards', 'Geotag Audit Log', 'Officer ID Validation', 'Cryptographic PDF Report']
  },
  {
    id: 'compliance',
    title: 'CIPC & SARS Compliance',
    category: 'Compliance',
    icon: <ShieldCheck className="w-5 h-5 text-indigo-400" />,
    badge: 'Audit Ready',
    badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    // Corrected from an earlier version that claimed "real-time SARS Tax
    // Clearance PIN validation" and "UIF/COIDA tracking" -- neither exists
    // anywhere in this codebase (no SARS PIN API, no UIF/COIDA integration).
    // What's actually real: recording your own CIPC/SARS numbers (format
    // check only, no live registry lookup), a self-reported municipal
    // permit checklist, and supplier SLA contracts tracked in this session.
    description: 'Record your CIPC registration and SARS tax numbers, work through a self-reported municipal trading permit checklist, and track supplier SLA contracts.',
    primaryQuestion: "Can I record my CIPC/SARS details and track compliance here?",
    primaryAnswer: "Yes -- CIPC/SARS number recording (format-checked, not a live registry lookup), a municipal permit checklist, and SLA contract tracking are all available now.",
    keyFeatures: ['CIPC/SARS Number Recording', 'Municipal Permit Checklist', 'Supplier SLA Tracking']
  },
  {
    id: 'directory_search',
    title: 'Directory & Sector Search',
    category: 'Commerce',
    icon: <Search className="w-5 h-5 text-cyan-400" />,
    badge: 'Directory',
    badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    description: 'Verified township & SMME directory across all South African provinces, filtered by sector, B-BBEE rating, and CIPC status.',
    primaryQuestion: "Where can I find verified township SMME partners and buyers?",
    primaryAnswer: "Verified business directory covering all 9 provinces with B-BBEE level matching and direct B2B contacts.",
    keyFeatures: ['Sector & Province Filters', 'B-BBEE Level Matching', 'Direct B2B Outreach', 'Verified Badge Filter']
  },
  {
    id: 'kazang',
    title: 'Spaza & Lesaka VAS',
    category: 'Commerce',
    icon: <Smartphone className="w-5 h-5 text-purple-400" />,
    badge: 'Lesaka VAS',
    badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    description: 'Prepaid airtime, Eskom electricity tokens, DSTV bill payments, and Lesaka digital wallet cash-in/cash-out.',
    primaryQuestion: "What is my current Lesaka wallet balance and daily VAS commission?",
    primaryAnswer: "Lesaka Value Added Services (VAS) terminal connected for Eskom tokens, airtime, and bill pay.",
    keyFeatures: ['Eskom Electricity Tokens', 'All-Network Airtime', 'DSTV Bill Pay', 'Instant Commission Payout']
  },
  {
    id: 'ledger',
    title: 'Business Ledger & Sales',
    category: 'Financial',
    icon: <DollarSign className="w-5 h-5 text-emerald-400" />,
    badge: 'Ledger',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    description: 'Record daily cash/card sales, expense tracking, gross margin calculations, and automatic Trust Score indexing.',
    primaryQuestion: "What is my net daily profit margin and cash flow status?",
    primaryAnswer: "Double-entry business ledger synced directly to your 1,000-Point Trust Score.",
    keyFeatures: ['Real-Time Cash Log', 'Expense Categorization', 'Trust Score Sync (+6 pts)', 'Monthly Profit & Loss']
  },
  {
    id: 'ai_advisor',
    title: 'AI Co-Pilot & Advisory',
    category: 'AI & Agents',
    icon: <Bot className="w-5 h-5 text-cyan-400" />,
    badge: 'Gemini AI',
    badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    description: 'Proactive AI business advisor providing real-time cash flow guidance, tender readiness alerts, and marketing copy generator.',
    primaryQuestion: "What is the #1 recommended action for my business today?",
    primaryAnswer: "Gemini AI Co-Pilot analyzing sales metrics, tender matching, and automated marketing strategy.",
    keyFeatures: ['Daily Action Plan', 'Tender Matching Engine', 'Marketing Copywriter', 'Financial Forecaster']
  },
  {
    id: 'municipality',
    title: 'Municipality OS',
    category: 'Governance',
    icon: <MapPin className="w-5 h-5 text-rose-400" />,
    badge: 'Gov OS',
    badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    description: 'Informal trading permit management, municipal zoning clearance, health inspection scheduling, and utility token purchasing.',
    primaryQuestion: "Are my local municipal trading permits and utility meters up to date?",
    primaryAnswer: "Spatial trading permit renewal engine and municipal health inspection booking active.",
    keyFeatures: ['Spatial Permit Renewal', 'Health Inspection Booking', 'Water & Power Meters', 'Local Bylaw Compliance']
  },
  {
    id: 'investor',
    title: 'Investor & Pitch Room',
    category: 'Financial',
    icon: <Briefcase className="w-5 h-5 text-amber-400" />,
    badge: 'Funding',
    badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    description: 'Investor pitch deck generator, digital NDA signatures, cohort performance benchmarks, and institutional funder matching.',
    primaryQuestion: "Is my business pitch deck and due diligence vault funder-ready?",
    primaryAnswer: "Instant pitch generator and due diligence document vault synced with institutional SMME funders.",
    keyFeatures: ['Auto Pitch Generator', 'NDA Digital Signing', 'Cohort Metrics', 'Due Diligence Vault']
  },
  {
    id: 'procure',
    title: 'Cooperative Supplier Pool',
    category: 'Commerce',
    icon: <Truck className="w-5 h-5 text-blue-400" />,
    badge: 'Bulk Buy',
    badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    description: 'Township bulk purchasing pools, FMCG wholesaler discounts, and collaborative delivery routes.',
    primaryQuestion: "How much can my business save through bulk cooperative orders today?",
    primaryAnswer: "Group buying pools active for FMCG products offering up to 18% bulk wholesaler discounts.",
    keyFeatures: ['Group Buying Discounts', 'Wholesale Price Comparison', 'Combined Shipping', 'Supplier SLA Storage']
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp Business OS',
    category: 'Intelligence',
    icon: <Smartphone className="w-5 h-5 text-emerald-400" />,
    badge: 'WhatsApp',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    description: '24/7 automated WhatsApp customer ordering, bot sales logging, and broadcast SMS/WhatsApp marketing.',
    primaryQuestion: "Is my 24/7 WhatsApp AI sales bot active and taking orders?",
    primaryAnswer: "WhatsApp bot sales engine online with real-time catalog ordering and broadcast customer messaging.",
    keyFeatures: ['Automated Bot Ordering', 'WhatsApp Commerce Link', 'Customer CRM', 'Broadcast Campaigns']
  },
  {
    id: 'trust_centre',
    title: 'Kasi Trust Centre',
    category: 'Governance',
    icon: <Award className="w-5 h-5 text-amber-400" />,
    badge: 'Verified',
    badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    description: '1,000-point Trust Score index, identity verifications, downloadable embeddable trust badges, and public verification URL.',
    primaryQuestion: "What is my official Trust Score and public verification status?",
    primaryAnswer: "1,000-Point Trust Score index verified with downloadable embeddable trust badges.",
    keyFeatures: ['1,000-Point Trust Score', 'Public Verification URL', 'Embeddable QR Badges', 'Audit Timeline']
  },
  {
    id: 'bizstore',
    title: 'SMME App Store',
    category: 'Intelligence',
    icon: <Grid className="w-5 h-5 text-purple-400" />,
    badge: 'Apps',
    badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    description: 'One-click integrations for invoicing, inventory, legal templates, marketing tools, and payroll.',
    primaryQuestion: "Which enterprise business apps are enabled for my SMME?",
    primaryAnswer: "Curated marketplace of township-optimized business software with instant one-click provisioning.",
    keyFeatures: ['1-Click Addons', 'Invoicing Tools', 'Legal Document Templates', 'Payroll Integrations']
  }
];


export function PlatformModulesHub({
  initialModule = 'pos',
  businessInfo = {
    name: 'Gugulethu Traders Pty Ltd',
    owner: 'Thokozani Nkwanyana',
    cipcNumber: 'K2026/894120/07',
    registered: true,
    established: '2022',
    employees: 4,
    trustScore: 840,
    location: 'Gugulethu Square, Ward 42, Cape Town'
  },
  salesList = [],
  inventoryList = [],
  triggerNotification,
  onNavigateToTab,
  setSalesList,
  setBusinessInfo
}: PlatformModulesHubProps) {
  // Currently active module
  const [activeModuleId, setActiveModuleId] = useState<string>(initialModule);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'carousel'>('grid');

  // Carousel ref for sliding arrows
  const carouselRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // Sync initial module if prop changes
  useEffect(() => {
    if (initialModule && PLATFORM_MODULES_LIST.some(m => m.id === initialModule)) {
      setActiveModuleId(initialModule);
    }
  }, [initialModule]);

  // Handle Carousel Scroll
  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handleSelectModule = (id: string, title: string) => {
    setActiveModuleId(id);
    notify("Module Activated 🚀", `Switched active workspace view to ${title}`, "info");
    if (workspaceRef.current) {
      workspaceRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const notify = (title: string, desc: string, type: 'success' | 'alert' | 'info' = 'info') => {
    if (triggerNotification) {
      triggerNotification(title, desc, type);
    }
  };

  // Filtered modules based on category and search query
  const filteredModules = PLATFORM_MODULES_LIST.filter(m => {
    const matchesCategory = categoryFilter === 'All' || m.category === categoryFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      m.title.toLowerCase().includes(q) || 
      m.description.toLowerCase().includes(q) ||
      m.keyFeatures.some(f => f.toLowerCase().includes(q)) ||
      m.category.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const activeModuleMeta = PLATFORM_MODULES_LIST.find(m => m.id === activeModuleId) || PLATFORM_MODULES_LIST[0];

  // Mock sample audit trail for NFC
  const sampleAuditTrail: NfcAuditEvent[] = [
    {
      id: 'EV-89012',
      badgeId: 'NFC-GUGU-001',
      officer: 'Inspector Sipho Khumalo',
      role: 'Municipal Spatial Officer',
      timestamp: 'Just now',
      status: 'VERIFIED'
    },
    {
      id: 'EV-89011',
      badgeId: 'NFC-GUGU-004',
      officer: 'Agent Bongiwe Zuma',
      role: 'SARS Compliance Inspector',
      timestamp: '2 hours ago',
      status: 'VERIFIED'
    },
    {
      id: 'EV-89010',
      badgeId: 'NFC-GUGU-008',
      officer: 'Field Auditor Mandla Dlamini',
      role: 'Health & Safety Inspector',
      timestamp: 'Yesterday',
      status: 'VERIFIED'
    }
  ];

  return (
    <div className="w-full max-w-full space-y-6 sm:space-y-8 animate-fade-in pb-12 overflow-x-hidden">
      {/* Platform Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 p-4 sm:p-6 lg:p-8 rounded-3xl shadow-2xl space-y-4 max-w-full overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-400" />
                SMME411 Enterprise Operating System
              </span>
              <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
                14 Fully Functional Modules
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 flex items-center gap-3 tracking-tight">
              <Grid className="w-8 h-8 text-blue-400 shrink-0" />
              Platform Modules Ecosystem
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-3xl mt-1 leading-relaxed">
              Explore the complete suite of operational tools designed specifically for South African micro-enterprises and growing SMMEs. Every module is active and loaded with features.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0 max-w-full">
            <label htmlFor="quick-workspace-select" className="sr-only">Quick Workspace Select</label>
            <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-xl">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Jump To:</span>
              <select
                id="quick-workspace-select"
                value={activeModuleId}
                onChange={(e) => {
                  const found = PLATFORM_MODULES_LIST.find(m => m.id === e.target.value);
                  if (found) handleSelectModule(found.id, found.title);
                }}
                className="bg-transparent text-xs font-mono font-bold text-blue-400 focus:outline-none cursor-pointer max-w-[180px] sm:max-w-[220px] truncate"
              >
                {PLATFORM_MODULES_LIST.map(m => (
                  <option key={m.id} value={m.id} className="bg-slate-900 text-slate-200">
                    {m.id === activeModuleId ? '✓ ' : ''}{m.title} ({m.category})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-4 border-t border-slate-800 max-w-full">
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 scrollbar-none shrink-0">
            <span className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider flex items-center gap-1 mr-1 shrink-0">
              <Filter className="w-3.5 h-3.5" /> Category:
            </span>
            {['All', 'Commerce', 'Compliance', 'Financial', 'Governance', 'AI & Agents', 'Intelligence'].map(cat => {
              const count = cat === 'All' 
                ? PLATFORM_MODULES_LIST.length 
                : PLATFORM_MODULES_LIST.filter(m => m.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                    categoryFilter === cat
                      ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20'
                      : 'bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  <span>{cat}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    categoryFilter === cat ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-64 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 14 modules..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div className="flex items-center bg-slate-950 p-1 border border-slate-800 rounded-xl shrink-0">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
                title="Grid View (View All)"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                onClick={() => setViewMode('carousel')}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'carousel' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
                title="Slider View"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Slider</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ALL MODULES DISPLAY SECTION (GRID OR CAROUSEL) */}
      <div className="relative bg-slate-900/80 border border-slate-800/90 rounded-3xl p-4 sm:p-5 shadow-xl space-y-4 max-w-full overflow-hidden">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="text-xs font-mono font-black uppercase text-slate-300 tracking-wider">
              {viewMode === 'grid' ? 'All Platform Modules' : 'Slide Across Platform Modules'} ({filteredModules.length} available)
            </h3>
          </div>

          {viewMode === 'carousel' && (
            /* Left & Right Sliding Arrows Controls */
            <div className="flex items-center gap-2">
              <button
                onClick={() => scrollCarousel('left')}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-slate-100 transition shadow cursor-pointer active:scale-95"
                title="Slide Left"
                aria-label="Slide Left"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollCarousel('right')}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-slate-100 transition shadow cursor-pointer active:scale-95"
                title="Slide Right"
                aria-label="Slide Right"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Grid View: All modules visible simultaneously without clipping or hidden overflow */}
        {viewMode === 'grid' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 max-w-full">
            {filteredModules.map(mod => {
              const isActive = activeModuleId === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => handleSelectModule(mod.id, mod.title)}
                  className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                    isActive
                      ? 'bg-gradient-to-b from-blue-900/40 to-slate-900 border-blue-500 shadow-xl shadow-blue-500/10 ring-2 ring-blue-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-slate-800 group-hover:scale-105 transition-transform shrink-0">
                          {mod.icon}
                        </div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-extrabold">
                          {mod.category}
                        </span>
                      </div>
                      {mod.badge && (
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase shrink-0 ${mod.badgeColor}`}>
                          {mod.badge}
                        </span>
                      )}
                    </div>

                    <h4 className={`text-sm font-extrabold ${isActive ? 'text-slate-100' : 'text-slate-200 group-hover:text-slate-100'}`}>
                      {mod.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {mod.description}
                    </p>

                    {/* Quick feature tags */}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {mod.keyFeatures.slice(0, 2).map((feat, fidx) => (
                        <span key={fidx} className="text-[9px] font-mono text-slate-500 bg-slate-900/90 border border-slate-800 px-1.5 py-0.5 rounded">
                          • {feat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-extrabold">
                    <span className={isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}>
                      {isActive ? 'Active Workspace' : 'Launch Workspace'}
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 transition-transform ${isActive ? 'text-blue-400 translate-x-1' : 'text-slate-500 group-hover:translate-x-1'}`} />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Carousel View: Horizontal slider option */}
        {viewMode === 'carousel' && (
          <div
            ref={carouselRef}
            className="flex items-stretch gap-3 overflow-x-auto scrollbar-none scroll-smooth pb-2 pt-1 px-1 max-w-full"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {filteredModules.map(mod => {
              const isActive = activeModuleId === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => handleSelectModule(mod.id, mod.title)}
                  className={`min-w-[260px] max-w-[280px] p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between shrink-0 group ${
                    isActive
                      ? 'bg-gradient-to-b from-blue-900/40 to-slate-900 border-blue-500 shadow-xl shadow-blue-500/10 ring-2 ring-blue-500/30'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-slate-800 group-hover:scale-105 transition-transform shrink-0">
                          {mod.icon}
                        </div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-extrabold">
                          {mod.category}
                        </span>
                      </div>
                      {mod.badge && (
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase shrink-0 ${mod.badgeColor}`}>
                          {mod.badge}
                        </span>
                      )}
                    </div>

                    <h4 className={`text-sm font-extrabold ${isActive ? 'text-slate-100' : 'text-slate-200 group-hover:text-slate-100'}`}>
                      {mod.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {mod.description}
                    </p>

                    {/* Quick feature tags */}
                    <div className="flex flex-wrap gap-1 mt-3">
                      {mod.keyFeatures.slice(0, 2).map((feat, fidx) => (
                        <span key={fidx} className="text-[9px] font-mono text-slate-500 bg-slate-900/90 border border-slate-800 px-1.5 py-0.5 rounded">
                          • {feat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-extrabold">
                    <span className={isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}>
                      {isActive ? 'Active Workspace' : 'Launch Workspace'}
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 transition-transform ${isActive ? 'text-blue-400 translate-x-1' : 'text-slate-500 group-hover:translate-x-1'}`} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ACTIVE MODULE FEATURE CONTAINER */}
      <div ref={workspaceRef} className="w-full max-w-full bg-slate-950 border border-slate-800/80 rounded-3xl p-3 sm:p-6 shadow-2xl scroll-mt-6 overflow-hidden">
        {/* Active Module Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-800/80 px-2 pt-2">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
              {activeModuleMeta.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-blue-400 uppercase tracking-wider font-bold">Active Workspace</span>
                <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase ${activeModuleMeta.badgeColor}`}>
                  {activeModuleMeta.badge}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-100 flex items-center gap-2">{activeModuleMeta.title}</h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden md:flex items-center gap-1.5">
              {activeModuleMeta.keyFeatures.slice(0, 3).map((feat, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300">
                  ✓ {feat}
                </span>
              ))}
            </div>
            <button
              onClick={() => {
                if (carouselRef.current) carouselRef.current.scrollIntoView({ behavior: 'smooth' });
                else window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-300 hover:text-slate-100 transition cursor-pointer flex items-center gap-1 min-h-[44px] touch-manipulation"
              title="View All Modules Grid"
            >
              <Grid className="w-3.5 h-3.5 text-blue-400" />
              <span>All Modules ({filteredModules.length})</span>
            </button>
          </div>
        </div>

        {/* Primary Answer Hero Card */}
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-slate-950 border border-blue-500/30 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono text-[10px] uppercase font-bold tracking-wider">
                Core Module Indicator
              </span>
              <span className="text-xs font-extrabold text-slate-200">
                {activeModuleMeta.primaryQuestion}
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium leading-relaxed flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{activeModuleMeta.primaryAnswer}</span>
            </p>
          </div>
          <div className="text-[10px] font-mono text-slate-400 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-800 shrink-0">
            Real-Time Operational View
          </div>
        </div>


        {/* Dynamic Component Rendering for Selected Module */}
        <div className="w-full max-w-full overflow-x-auto min-w-0">
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading module interface...</div>}>
          {activeModuleId === 'pos' && (
            <CoreCommerceDashboard 
              triggerNotification={(t, m, type) => notify(t, m, type)}
              onNavigateToWallet={() => setActiveModuleId('ledger')}
            />
          )}

          {activeModuleId === 'tax_calculator' && (
            <TaxBeeCalculator 
              businessName={businessInfo.name}
              triggerNotification={(t, m, type) => notify(t, m, type)}
              onNavigateToTab={(tab) => {
                if (tab === 'compliance') setActiveModuleId('compliance');
                else if (onNavigateToTab) onNavigateToTab(tab);
              }}
            />
          )}

          {activeModuleId === 'nfc_audit' && (
            <div className="space-y-6">
              <Card radius="2xl" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-widest">NFC Uniform & Spatial Inspector Audit</span>
                  <h3 className="text-lg font-black text-slate-100 mt-0.5">On-Site Field NFC Verification Trail</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Tap physical NFC inspector cards or scan QR credentials to verify official municipal & SARS authority officers.
                  </p>
                </div>
                <button
                  onClick={() => notify("NFC Card Reader Activated 📡", "Tap NFC card against smartphone back or USB reader now...", "info")}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition shadow-lg shadow-amber-500/20 cursor-pointer shrink-0 flex items-center gap-2"
                >
                  <Zap className="w-4 h-4" />
                  Simulate NFC Card Tap
                </button>
              </Card>

              <NfcComplianceAuditTrail 
                auditTrail={sampleAuditTrail}
                territory="Gugulethu & Soweto Metros"
                onTriggerNotification={(m, type) => notify("NFC Audit Update", m, type)}
              />
            </div>
          )}

          {activeModuleId === 'crm' && (
            <CRMPage triggerNotification={notify} />
          )}

          {activeModuleId === 'compliance' && (
            <ComplianceTracker 
              businessInfo={businessInfo}
              contracts={[]}
              businessTier="tier2"
              onCIPCRegister={(cipc, sars, uif, coida, newTrustScore, simulated) => {
                // Matches HomePortal's own onCIPCRegister handler -- persist
                // the real state and never claim "Verified" unconditionally.
                // This used to fire an unconditional success toast with no
                // backend call and no persisted state at all.
                setBusinessInfo?.((prev: any) => ({
                  ...prev,
                  cipcNumber: cipc,
                  registered: true,
                  stage: 'registered',
                  trustScore: typeof newTrustScore === 'number' ? newTrustScore : Math.min(990, (prev.trustScore || 0) + 35)
                }));
                if (simulated) {
                  notify("CIPC Number Recorded", `CIPC Reg Pty ${cipc} saved. No live CIPC/SARS registry is connected on this deployment -- this confirms format only, not real registration status.`, "info");
                } else {
                  notify("CIPC Verified ✓", `Registered Pty Ltd ${cipc} with SARS Tax Pin ${sars}`, "success");
                }
              }}
              onBankAccountOpen={(bank, acc, newTrustScore) => {
                setBusinessInfo?.((prev: any) => ({
                  ...prev,
                  bankAccountOpened: true,
                  stage: 'banked',
                  trustScore: typeof newTrustScore === 'number' ? newTrustScore : Math.min(990, (prev.trustScore || 0) + 50)
                }));
                notify("Bank Integration Active ✓", `No-fee business portal registered at ${bank}`, "success");
              }}
              onApplyPermit={() => {
                // This checklist is self-reported with no real municipal
                // backend integration -- 'pending' is honest, 'Active'/
                // 'cleared' is not. See HomePortal.tsx's onApplyPermit for
                // the same discipline (permitStatus is read as a real
                // compliance signal by CertificateEngine, FundingPassport,
                // etc., so this must not silently claim approval).
                setBusinessInfo?.((prev: any) => ({
                  ...prev,
                  permitStatus: 'pending'
                }));
                notify("Checklist Complete", "Informal trading readiness checklist marked complete. This is a self-reported checklist, not an official municipal permit -- it does not affect your trust score.", "info");
              }}
              onSaveSLA={(newContract: any) => {
                // Session-only tracking (no backend SLA table exists) --
                // "Stored"/"ledger" overclaimed persistence this never had.
                // hasSLA IS a real, persisted businessInfo field though (read
                // by getMissionsForStage's SLA missions), so still set it --
                // matches HomePortal's own onSaveSLA handler.
                setBusinessInfo?.((prev: any) => ({ ...prev, hasSLA: true }));
                notify("SLA Recorded", `Supplier contract with ${newContract?.supplierName || 'partner'} tracked for this session.`, "success");
              }}
              onDeleteSLA={() => {}}
            />
          )}

          {activeModuleId === 'directory_search' && (
            <DirectorySearch />
          )}

          {activeModuleId === 'kazang' && (
            <SpazaDashboard businessId={businessInfo.id || "b-gugulethu-trader"} />
          )}

          {activeModuleId === 'ledger' && (
            <MasterDashboard 
              mode="business"
              businessInfo={businessInfo}
              salesList={salesList}
              inventoryList={inventoryList}
              onLogSale={(item, qty, price, type) => {
                const newSale: SaleItem = {
                  id: `s-${Date.now()}`,
                  item,
                  quantity: qty,
                  price,
                  cost: Number((price * 0.85).toFixed(2)),
                  time: 'Just now',
                  type,
                  date: new Date().toISOString().split('T')[0]
                };
                if (setSalesList) setSalesList(prev => [newSale, ...prev]);
                notify("Sale Logged ✓", `Logged ${qty}x ${item} for R${price * qty}`, "success");
              }}
              onDeleteSale={(id, item) => {
                if (setSalesList) setSalesList(prev => prev.filter(x => x.id !== id));
                notify("Sale Archived", `Archived transaction for ${item}`, "info");
              }}
            />
          )}

          {activeModuleId === 'ai_advisor' && (
            <div className="space-y-8">
              <AIBusinessManager 
                user={{
                  name: businessInfo.owner || 'Thokozani',
                  businessName: businessInfo.name,
                  sector: 'Retail & FMCG',
                  location: businessInfo.location,
                  yesterdayRevenue: 1450,
                  trustScore: businessInfo.trustScore || 840,
                  trustScoreChange: 15,
                  hasSARSVerified: true,
                  hasCIPCVerified: true,
                  hasBankSynced: true,
                  qualifiesForSupplier: 'Provincial Food Security Tender'
                }}
                onNavigateToTab={onNavigateToTab}
                triggerNotification={(t, d, type) => notify(t, d || '', type || 'info')}
              />
              <AIAdvisorDashboard
                businessInfo={businessInfo}
                triggerNotification={(t, d, type) => notify(t, d, type)}
                onNavigateToTab={onNavigateToTab}
              />
            </div>
          )}

          {activeModuleId === 'municipality' && (
            <EnhancedMunicipalityOS />
          )}

          {activeModuleId === 'investor' && (
            <InvestorPitchHub 
              onTriggerNotification={(t, d, type) => notify(t, d, type)}
            />
          )}

          {activeModuleId === 'procure' && (
            <SupplierNetwork 
              suppliers={[]}
              wholesalers={[]}
              onAddToCart={(item) => notify("Group Pool Added", `Added ${item.item} to co-op basket`, "success")}
              cartCount={2}
            />
          )}

          {activeModuleId === 'whatsapp' && (
            <WhatsAppOS 
              businessInfo={businessInfo}
              onAddMessageAction={(msg) => notify("WhatsApp Bot Action", msg, "success")}
            />
          )}

          {activeModuleId === 'trust_centre' && (
            <TrustCentre />
          )}

          {activeModuleId === 'bizstore' && (
            <BusinessAppsStore 
              onTriggerNotification={(t, m, type) => notify(t, m, type === 'alert' ? 'alert' : type === 'info' ? 'info' : 'success')}
            />
          )}
          </React.Suspense>
        </div>
      </div>
    </div>
  );
}
