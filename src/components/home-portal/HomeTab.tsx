// src/components/home-portal/HomeTab.tsx
//
// Extracted from HomePortal.tsx (2842 lines, flagged in the
// duplication/size audit) -- this is the content of the 'home' tab
// (previously ~918 lines inlined into the parent's single return()).
// Pure presentation: every piece of state, every real API/Supabase call,
// and every gating computation (QUICK_ACCESS, isFeatureVisible, the
// primary/secondary nav bar) stays in HomePortal.tsx, which is still the
// only place that computes them. This component receives already-resolved
// values and handlers as props -- no behavior change, same markup/copy/
// logic as before the split.
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Gift,
  Smartphone,
  Users,
  Calculator,
  Award,
  Settings,
  Save,
  Shield,
  TrendingUp,
  ShoppingCart,
  Sparkles,
  ShieldCheck,
  Building2
} from 'lucide-react';
import { useAuth } from '../../lib/AuthContext';
import { BusinessInfo, BusinessStage, SaleItem, InventoryItem } from '../../types';
import { JourneyNavigation } from '../navigation/JourneyNavigation';
import { QuickActionGrid } from '../home/QuickActionGrid';
import { HeroSection } from '../home/HeroSection';
import { BusinessTypes } from '../home/BusinessTypes';
import { RegionalCoverage } from '../home/RegionalCoverage';
import { FAQSection } from '../home/FAQSection';
import { WelcomeMoment } from '../onboarding/WelcomeMoment';
import { UpgradePrompt } from '../tiers/UpgradePrompt';
import { StatusBadge } from '../ui/StatusBadge';
import { Card } from '../ui/Card';
import { ContextualMessage } from '../ui/ContextualMessage';
import { DeferUntilVisible } from '../ui/DeferUntilVisible';
import { isFundingReady, TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';
import { EVOLUTION_STAGES } from '../HomePortal';

// Lazy (matching OtherTabsDispatcher.tsx's treatment of the same
// component): AIBusinessManager pulls in GrowthTrendsWidget, which
// imports recharts (~148KB) -- a static import here forced that whole
// chunk into HomeTab's eager bundle on every "/" load, well before this
// welcome-banner content is the page's actual largest contentful paint.
const AIBusinessManager = React.lazy(() => import('../ai/AIBusinessManager').then(m => ({ default: m.AIBusinessManager })));
const MasterDashboard = React.lazy(() => import('../dashboard/MasterDashboard'));
const SMMECommandNode = React.lazy(() => import('../dashboard/SMMECommandNode'));
const GrowthMetrics = React.lazy(() => import('../dashboard/GrowthMetrics').then(m => ({ default: m.GrowthMetrics })));

const INDUSTRIES_LIST = [
  "Retail & FMCG",
  "Food & Hospitality",
  "Logistics & Delivery",
  "Agro-processing & Farming",
  "Manufacturing & Fashion",
  "Personal Care & Services",
  "Tech & Digital Hub",
  "Construction & Engineering",
  "Creative & Entertainment",
  "Education & Childcare",
  "Waste & Recycling Hub",
  "Professional Security & Cleaning"
];

const BUSINESS_TYPES_MAP: Record<string, string[]> = {
  "Retail & FMCG": ["Spaza Shop", "General Dealer", "Street Food Vendor", "Wholesale Node", "Cold-Chain Supplier", "Cosmetics Stall", "Mbhaco & Traditional Wear Shop"],
  "Food & Hospitality": ["Local Tavern / Shebeen", "Fast Food/Shisanyama Eatery", "Catering Service", "Beverage Depot", "Bakery & Confectionery Node", "Chaf Pozi/Social Lounge"],
  "Logistics & Delivery": ["E-Hailing Taxi", "Local Delivery Rider", "Spaza Logistics Coordinator", "Township Freight & Courier", "Tuk-Tuk Shuttle Node", "Commuter Taxi Fleet"],
  "Agro-processing & Farming": ["Poultry Farm", "Vegetables & Greens Greenhouse", "Animal Feed Supplier", "Butchery Stall", "Community Hydroponic Farm", "Egg Distribution Depot"],
  "Manufacturing & Fashion": ["Tailoring & Sewing Dressmaker", "Brick & Block Yard", "Leather Craft & Shoe Design", "Woodworker & Carpenter", "Uniform Manufacturer", "Fencing & Gate Welder"],
  "Personal Care & Services": ["Hair Salon & Barber Shop", "Laundromat Service", "Daycare / Early Creche", "Eco Car Wash Station", "Nail & Beauty Studio", "Community Funeral Parlour"],
  "Tech & Digital Hub": ["Internet Cafe & Printing Point", "Computer Support Shop", "Mobile Money Agent", "Digital Content Studio", "Solar Battery Charging Point", "Wifi Mesh Hotspot Retailer"],
  "Construction & Engineering": ["Auto Mechanic Workshop", "Welding & Steel Fabrication", "Home Electrician / Solar Installer", "Plumbing & Appliance Repair", "Panel Beating & Spray Painting", "Glazing & Window Fitting"],
  "Creative & Entertainment": ["Shisanyama DJ / Sound Hire", "Gaming & Playstation Arcade", "Local Cinema Booth", "Photography Studio", "Handmade Curio Shop", "Performing Arts Center"],
  "Education & Childcare": ["Private Homework Club", "Community Creche", "Informal Coding Academy", "Adult Literacy Center", "Music & Dance School", "Sports coaching hub"],
  "Waste & Recycling Hub": ["Scrap Metal Buyback Depot", "Plastic Reclamation Point", "Cardboard Baler Node", "E-Waste Refurbisher", "Organic Composting Site", "Glass Collector Collective"],
  "Professional Security & Cleaning": ["Commercial Office Cleaners", "Neighbourhood Watch Patrol Group", "CCTV Installer Partner", "Key Cutting & Locksmith Shop", "Residential Deep Cleaners", "Community Security Stewards"]
};

export interface HomeTabProps {
  businessInfo: BusinessInfo;
  setBusinessInfo: React.Dispatch<React.SetStateAction<BusinessInfo>>;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  setActiveTab: (tab: any) => void;
  businessTier: 'tier1' | 'tier2' | 'tier3';
  businessPath: 'spaza' | 'small_business';
  salesList: SaleItem[];
  inventoryList: InventoryItem[];
  onLogSale: (item: string, qty: number, price: number, type: string) => Promise<void>;
  onDeleteSale: (id: string, item: string, qty: number) => Promise<void>;
  isEditingProfile: boolean;
  setIsEditingProfile: React.Dispatch<React.SetStateAction<boolean>>;
  editedOwner: string;
  setEditedOwner: React.Dispatch<React.SetStateAction<string>>;
  editedBusinessName: string;
  setEditedBusinessName: React.Dispatch<React.SetStateAction<string>>;
  editedEmployees: number;
  setEditedEmployees: React.Dispatch<React.SetStateAction<number>>;
  editedCipc: string;
  setEditedCipc: React.Dispatch<React.SetStateAction<string>>;
  editedIndustry: string;
  setEditedIndustry: React.Dispatch<React.SetStateAction<string>>;
  editedBusinessType: string;
  setEditedBusinessType: React.Dispatch<React.SetStateAction<string>>;
  editedPhone: string;
  setEditedPhone: React.Dispatch<React.SetStateAction<string>>;
  savingProfile: boolean;
  onSaveProfile: () => Promise<void>;
  onNextStageDryRun: () => void;
  installedApps: string[];
  whatsappOsConfigured: boolean;
  onInstallApp: (appName: string) => void;
  referralFriendName: string;
  setReferralFriendName: React.Dispatch<React.SetStateAction<string>>;
  referralFriendPhone: string;
  setReferralFriendPhone: React.Dispatch<React.SetStateAction<string>>;
  onReferralSubmit: (e: React.FormEvent) => Promise<void>;
  referralsSentCount: number;
  zoneCaptainStatus: 'none' | 'applied' | 'approved';
  zoneCaptainWard: string;
  setZoneCaptainWard: React.Dispatch<React.SetStateAction<string>>;
  zoneCaptainSpace: string;
  setZoneCaptainSpace: React.Dispatch<React.SetStateAction<string>>;
  onCaptainSubmit: (e: React.FormEvent) => Promise<void>;
  calcLoaves: number;
  setCalcLoaves: (val: number) => void;
  calcMaize: number;
  setCalcMaize: (val: number) => void;
  calcOil: number;
  setCalcOil: (val: number) => void;
  weeklySavings: number;
  dailySavings: number;
  monthlySavings: number;
  onOpenQRCardModal: () => void;
}

export function HomeTab({
  businessInfo,
  setBusinessInfo,
  triggerNotification,
  setActiveTab,
  businessTier,
  businessPath,
  salesList,
  inventoryList,
  onLogSale,
  onDeleteSale,
  isEditingProfile,
  setIsEditingProfile,
  editedOwner,
  setEditedOwner,
  editedBusinessName,
  setEditedBusinessName,
  editedEmployees,
  setEditedEmployees,
  editedCipc,
  setEditedCipc,
  editedIndustry,
  setEditedIndustry,
  editedBusinessType,
  setEditedBusinessType,
  editedPhone,
  setEditedPhone,
  savingProfile,
  onSaveProfile,
  onNextStageDryRun,
  installedApps,
  whatsappOsConfigured,
  onInstallApp,
  referralFriendName,
  setReferralFriendName,
  referralFriendPhone,
  setReferralFriendPhone,
  onReferralSubmit,
  referralsSentCount,
  zoneCaptainStatus,
  zoneCaptainWard,
  setZoneCaptainWard,
  zoneCaptainSpace,
  setZoneCaptainSpace,
  onCaptainSubmit,
  calcLoaves,
  setCalcLoaves,
  calcMaize,
  setCalcMaize,
  calcOil,
  setCalcOil,
  weeklySavings,
  dailySavings,
  monthlySavings,
  onOpenQRCardModal
}: HomeTabProps) {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <>
      <JourneyNavigation
        user={{
          ...user,
          verified: businessInfo.registered,
          // Used to be an ad hoc >=750 inline here, disagreeing with
          // the real Funding category's own unlock threshold
          // (silver, >=600) elsewhere on this page. isFundingReady
          // is the canonical, already-defined "ready to actually
          // qualify for funding" signal (trustScale.ts) -- a
          // deliberately stricter bar than merely being able to
          // browse the Funding tab, not a disagreement with it.
          fundingReady: isFundingReady(businessInfo.trustScore),
          marketplaceActive: businessInfo.employees > 2,
          exportReady: businessInfo.stage === 'compliant' || businessInfo.stage === 'banked'
        }}
      />

      {/* CONTEXTUAL QUICK ACTION GRID BASED ON TRUST LEVEL */}
      <QuickActionGrid
        trustScore={businessInfo.trustScore}
        setActiveTab={setActiveTab}
        businessInfo={businessInfo}
        triggerNotification={triggerNotification}
        onOpenQRCardModal={onOpenQRCardModal}
      />

      {/* Revised Homepage Messaging sections */}
      <HeroSection
        businessScore={businessInfo.trustScore}
        onCtaClick={() => {
          triggerNotification(
            "Ecosystem Onboarding Active 🚀",
            "Begin growing by validating your Phase Step below, filing CIPC documents, or using the bulk purchase ledger!",
            "success"
          );
          const roadmapEl = document.getElementById('welcome-growth-portal');
          if (roadmapEl) {
            roadmapEl.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      <BusinessTypes />

      <RegionalCoverage />

      {/* 1. WELCOME BANNER & ACTIVE STAGE */}
      <div className="space-y-4 mb-6">
        <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading AI business manager...</div>}>
          <AIBusinessManager
            user={{
              name: businessInfo.owner.split(' ')[0] || 'Thokozani',
              businessName: businessInfo.name,
              sector: businessInfo.industry || businessInfo.businessType || 'FMCG Retail',
              location: businessInfo.location,
              yesterdayRevenue: 1450,
              trustScore: businessInfo.trustScore,
              trustScoreChange: 15,
              hasSARSVerified: businessInfo.registered,
              hasCIPCVerified: businessInfo.registered,
              hasBankSynced: businessInfo.bankAccountOpened,
              qualifiesForSupplier: 'SAPS Regional Uniform & Provisions Procurement'
            }}
            onPrepareFunding={() => setActiveTab('funding')}
            onNavigateToTab={setActiveTab}
            triggerNotification={(title, desc, type) => triggerNotification(title, desc || '', type || 'info')}
          />
        </React.Suspense>

        <WelcomeMoment
          user={{
            firstName: businessInfo.owner.split(' ')[0],
            lastName: businessInfo.owner.split(' ').slice(1).join(' ') || 'Trader',
            province: businessInfo.location.includes('WC') || businessInfo.location.includes('Cape') ? 'Western Cape' : 'Gauteng',
            trustScore: businessInfo.trustScore
          }}
          onNavigate={setActiveTab}
        />

        {/* DASHBOARD ACTION CONTROLS */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="flex flex-wrap gap-2.5">
            {user?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin/env')}
                className="px-4 py-2 bg-indigo-950 border border-indigo-800 hover:bg-indigo-900 text-indigo-300 font-extrabold text-[11px] rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                id="open-env-config-btn"
              >
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Environment Keys Vault
              </button>
            )}

            <button
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-white font-extrabold text-[11px] rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              id="open-profile-customizer-btn"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              Configure SMME Profile
            </button>
          </div>

          <div className="flex flex-col gap-1 items-center">
            <button
              onClick={onNextStageDryRun}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-extrabold text-[11px] rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5"
              id="dryrun-phase-advancer"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
              Simulate Dev Cycle
            </button>
          </div>
        </div>
      </div>

      <div id="welcome-growth-portal">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-sky-500/5 rounded-full blur-2xl -z-10"></div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-yellow-400" /> Township Growth Engine Active
              </span>
              {businessInfo.registered && businessInfo.beeLevel && (
                <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-3 py-1 rounded-full text-[10px] font-bold">
                  {businessInfo.beeLevel}
                </span>
              )}
              {businessInfo.industry && (
                <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono">
                  Sector: {businessInfo.industry}
                </span>
              )}
              {businessInfo.businessType && (
                <span className="bg-teal-500/15 text-teal-400 border border-teal-500/25 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono">
                  Model: {businessInfo.businessType}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black text-slate-100 tracking-tight leading-none">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-300 light:from-blue-600 light:to-sky-600">{businessInfo.owner}</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-xl font-medium">
              You are currently viewing the <strong className="text-slate-100">{businessInfo.name}</strong> growth workspace portal. Leverage pooled logistics, dynamic bookkeeping registries, and verified Trust credentials to scale from Informal to Banked & Fundable.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full md:w-auto">
            {user?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin/env')}
                className="px-4 py-2.5 bg-indigo-950 border border-indigo-800 hover:bg-indigo-900 text-indigo-300 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                id="open-env-config-btn"
              >
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Environment Keys Vault
              </button>
            )}

            <button
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              id="open-profile-customizer-btn"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              Configure SMME Profile
            </button>

            <div className="flex flex-col gap-1 items-center">
              <button
                onClick={onNextStageDryRun}
                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5"
                id="dryrun-phase-advancer"
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                Simulate Dev Cycle
              </button>
              <p className="text-[9px] text-slate-500 font-mono">Stage advance simulator</p>
            </div>
          </div>
        </div>

        {/* INLINE PROFILE CUSTOMIZER PANEL */}
        {isEditingProfile && (
          <div className="mt-5 p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4 animate-fade-in text-left text-xxs block" id="interactive-profile-customizer-grid">
            <h4 className="font-extrabold text-[#9da5b4] uppercase tracking-wider text-[10px] border-b border-slate-900 pb-2 flex items-center gap-1.5">
              <Settings className="w-4 h-4 text-indigo-400 animate-spin-slow" />
              Configure Live SMME Operational Characteristics & Business Sector
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Owner / Primary Officer:</label>
                <input
                  type="text"
                  value={editedOwner}
                  onChange={(e) => setEditedOwner(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Business Brand Name:</label>
                <input
                  type="text"
                  value={editedBusinessName}
                  onChange={(e) => setEditedBusinessName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">CIPC Reg Pty Number:</label>
                <input
                  type="text"
                  placeholder="e.g. 2026/102943/07"
                  value={editedCipc}
                  onChange={(e) => setEditedCipc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Active Labor Count:</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={editedEmployees}
                  onChange={(e) => setEditedEmployees(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Industry Sector:</label>
                <select
                  value={editedIndustry}
                  onChange={(e) => {
                    const nextIndustry = e.target.value;
                    setEditedIndustry(nextIndustry);
                    // auto pick first matching subtype
                    const subTypes = BUSINESS_TYPES_MAP[nextIndustry] || [];
                    if (subTypes.length > 0) {
                      setEditedBusinessType(subTypes[0]);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-[11px]"
                >
                  {INDUSTRIES_LIST.map(ind => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">Business Sub-Classification:</label>
                <select
                  value={editedBusinessType}
                  onChange={(e) => setEditedBusinessType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-[11px]"
                >
                  {(BUSINESS_TYPES_MAP[editedIndustry] || []).map(bt => (
                    <option key={bt} value={bt}>{bt}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-mono">WhatsApp Phone Number:</label>
                <input
                  type="tel"
                  placeholder="e.g. 0821234567"
                  value={editedPhone}
                  onChange={(e) => setEditedPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg p-2 text-slate-200 outline-none text-xxs"
                />
                <p className="text-slate-600 text-[9px]">Used to match your WhatsApp messages to this business.</p>
              </div>

            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-950">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold rounded-lg transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onSaveProfile}
                disabled={savingProfile}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-extrabold rounded-lg transition-all flex items-center gap-1 font-mono"
              >
                <Save className="w-3.5 h-3.5" /> {savingProfile ? 'Saving...' : 'Save SMME Details'}
              </button>
            </div>
          </div>
        )}

        {/* HIGH-VALUE CENTRALIZED VALUE DASHBOARD */}
        <div className="bg-slate-950/40 p-6 rounded-3xl border border-slate-900/60 mt-6 shadow-xl">
          <h2 className="text-sm font-mono font-black uppercase text-indigo-400 tracking-wide mb-4 flex items-center gap-2">
            <span>📊</span> Unified Performance & Health Console
          </h2>
          <DeferUntilVisible placeholder={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading performance console...</div>}>
            <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading performance console...</div>}>
              <MasterDashboard
                mode="value"
                businessInfo={businessInfo}
                salesList={salesList}
                inventoryList={inventoryList}
                onLogSale={onLogSale}
                onDeleteSale={onDeleteSale}
                onNavigateToTab={setActiveTab}
                triggerNotification={triggerNotification as any}
              />
            </React.Suspense>
          </DeferUntilVisible>
        </div>

        {/* METRICS STAGE EVOLUTION STATUS BAR */}
        <div className="mt-6 border-t border-slate-800/80 pt-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xxs font-extrabold uppercase text-slate-400 tracking-wider">Kasi Business Evolution Roadmap</span>
            <span className="text-xxs text-blue-400 font-extrabold font-mono uppercase bg-blue-500/10 px-2 py-0.5 rounded border border-blue-400/20">
              Active Step: {EVOLUTION_STAGES.find(x => x.stage === businessInfo.stage)?.label || "N/A"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3" id="evolution-tracker-row">
            {EVOLUTION_STAGES.map((item, idx) => {
              const isCurrent = businessInfo.stage === item.stage;
              // determine if stage has been cleared
              const currentStageLevel = EVOLUTION_STAGES.findIndex(x => x.stage === businessInfo.stage);
              const isPassed = idx < currentStageLevel;

              return (
                <div
                  key={item.stage}
                  className={`p-2.5 rounded-xl border transition-all relative ${
                    isCurrent
                      ? 'bg-blue-950/90 border-blue-500/80 ring-2 ring-blue-500/20 shadow-lg shadow-blue-500/10'
                      : isPassed
                        ? 'bg-slate-900/60 border-slate-800 text-slate-300 opacity-90'
                        : 'bg-slate-900/30 border-slate-900 text-slate-500'
                  }`}
                >
                  {isPassed && (
                    <div className="absolute top-1.5 right-1.5 bg-emerald-500 text-slate-950 rounded-full p-0.5" id={`checkpoint-passed-${item.stage}`}>
                      <Check className="w-2.5 h-2.5 stroke-[4]" />
                    </div>
                  )}
                  {isCurrent && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-400 rounded-full animate-ping"></span>
                  )}
                  <span className="text-[9px] font-black uppercase text-slate-400 font-mono block">0{idx + 1}</span>
                  <span className={`text-xs font-extrabold block truncate ${isCurrent ? 'text-blue-300' : isPassed ? 'text-slate-200' : 'text-slate-500'}`}>
                    {item.label}
                  </span>
                  <span className="text-[8.5px] text-slate-400 truncate block leading-tight">{item.desc}</span>
                  <span className={`text-[8px] font-mono mt-1 block uppercase ${isCurrent ? 'text-yellow-400 font-bold' : 'text-slate-500'}`}>
                    {item.pointBoost}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* DYNAMIC UPGRADE PROMPT */}
      <UpgradePrompt
        currentScore={businessInfo.trustScore}
        tier={businessTier}
        onUpgrade={() => setActiveTab('tiers')}
        onViewComparison={() => setActiveTab('tiers')}
      />

      {/* FREE ECOSYSTEM BENEFITS WIDGET */}
      <div
        onClick={() => setActiveTab('benefits')}
        className="bg-gradient-to-r from-emerald-950/45 via-indigo-950/20 to-slate-900 border border-emerald-500/30 hover:border-emerald-400/60 p-5 rounded-3xl cursor-pointer transition-all hover:scale-[1.01] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl shadow-emerald-950/10 group"
        id="home-ecosystem-benefits-promoter"
      >
        <div className="space-y-1 text-left">
          <div className="flex items-center gap-2">
            <StatusBadge tone="success" size="xs" label="SMME411 FREE ADVANTAGE" className="tracking-widest leading-none" />
            <StatusBadge tone="info" size="xs" label="R 0 Platform Cost" className="leading-none" />
          </div>
          <h3 className="text-sm font-extrabold text-white group-hover:text-emerald-300 transition-colors">
            Free Stakeholder Benefits Ecosystem Active
          </h3>
          <p className="text-xxs text-slate-400 max-w-2xl leading-relaxed">
            Gain immediate access to 40+ personalized benefits compiled by Agency-in-a-BOX: Instant Savings Estimates, Competitor Price Radars, Voice of Customer reviews, CIPC support, and investor due diligence reports. Built to trigger automatic network trust.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('benefits')}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] uppercase font-black tracking-widest px-4 py-2.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-transform active:scale-95 cursor-pointer"
        >
          <span>Claim Free Benefits</span>
          <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>

      {/*
        COMPLIANCE NOTIFICATION TOAST ALERT -- disabled. This used to render
        unconditionally with cipcExpiryDays/sarsExpiryDays hardcoded to
        26/28, so every visitor saw an urgent "26 Days Remaining" CIPC/SARS
        audit warning regardless of their actual filing status (there is no
        backend field tracking real CIPC/SARS expiry anywhere in this app).
        Re-enable once real expiry data is available to pass in.
      */}

      {/* SMME DEDICATED OPERATIONS DESK */}
      {businessPath === 'small_business' && (
        <div className="animate-fade-in" id="smme-growth-nodes-dashboard">
          <DeferUntilVisible placeholder={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading operations desk...</div>}>
            <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading operations desk...</div>}>
              <SMMECommandNode
                businessInfo={businessInfo}
                triggerNotification={triggerNotification}
                onNavigateToTab={setActiveTab}
              />
            </React.Suspense>
          </DeferUntilVisible>
        </div>
      )}

      {/* GROWTH METRICS & RECHARTS TREND VISUALIZER */}
      <div className="animate-fade-in" id="homeportal-growth-metrics-section">
        <DeferUntilVisible placeholder={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading growth metrics...</div>}>
          <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading growth metrics...</div>}>
            <GrowthMetrics
              businessName={businessInfo.name}
              currentTrustScore={businessInfo.trustScore || TRUST_SCORE_BASELINE}
              onNavigateToTab={setActiveTab}
              onTriggerNotification={triggerNotification}
            />
          </React.Suspense>
        </DeferUntilVisible>
      </div>

      {/* 2. THE FOUR PILLARS */}
      <div className="space-y-4" id="spaza-operational-pillars">
        <div className="border-b border-slate-800 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2.5 font-display">
              <Building2 className="w-5 h-5 text-amber-400 animate-pulse" />
              The 4 Pillars of SMME411 OS
            </h3>
            <p className="text-sm text-slate-300 font-sans leading-relaxed max-w-2xl font-medium">
              Decoupled enterprise tools structured for Township SMMEs and cashbook validation
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => { setActiveTab('workflows'); }}
              className="text-[10px] uppercase font-bold tracking-wider bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Open Workflows Hub
            </button>
            <button
              onClick={() => { setActiveTab('academy'); }}
              className="text-[10px] uppercase font-bold tracking-wider bg-blue-600 hover:bg-blue-500 active:scale-95 text-white px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Open Training Academy
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* Pillar 1: Financial Intelligence */}
          <div
            onClick={() => setActiveTab('ledger')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-finance"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Award className="w-5 h-5 text-blue-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-blue-300 transition-colors">1. Daily Financial Ledger</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Maintain high-velocity double bookkeeping inputs. Validates transaction speed for automatic Trust Score updates and real-time ledger audits.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-blue-400 flex items-center gap-1 group-hover:underline">
              Launch Cashbook <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          {/* Pillar 2: Regulatory Compliance */}
          <div
            onClick={() => setActiveTab('compliance')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-compliance"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-amber-600/10 border border-amber-500/20 text-amber-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors">2. Legal & SLAs</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Acquire CIPC company names, digital BEE Level 1 contributor certificates, write municipal trading permits, or escalate B2B wholesale contract breaches.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-amber-400 flex items-center gap-1 group-hover:underline">
              Access Wizards <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          {/* Pillar 3: Collective Bulk Procurement */}
          <div
            onClick={() => setActiveTab('procure')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-procurement"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShoppingCart className="w-5 h-5 text-indigo-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-indigo-300 transition-colors">3. Wholesaler Logistics</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Pool order lists with surrounding Gugulethu traders to access direct pallet pricing. Cuts out heavy middlemen transit margins instantly.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-indigo-400 flex items-center gap-1 group-hover:underline">
              Browse Pool Market <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          {/* Pillar 4: Ecosystem Capital Match */}
          <div
            onClick={() => setActiveTab('funding')}
            className="bg-slate-900/90 border border-slate-800 hover:border-slate-800 hover:bg-slate-800 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-funding"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-sky-600/10 border border-sky-500/20 text-sky-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Sparkles className="w-5 h-5 text-sky-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-sky-300 transition-colors">4. Business Passport</h4>
              <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                Generates a digital loan-matching prospectus. Showcases trade consistency directly to verified local microfinance panels.
              </p>
            </div>
            <span className="text-[9px] font-extrabold text-sky-400 flex items-center gap-1 group-hover:underline">
              Check Loans Readiness <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

        </div>
      </div>

      {/* 3. DYNAMIC SPACER WHOLESALE SAVINGS CALCULATOR */}
      <Card radius="2xl" className="shadow-xl relative" id="wholesale-savings-calc-box">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 mb-4 gap-3">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-400" />
              Kasi Shared Buying Pool Savings Calculator
            </h3>
            <p className="text-xxs text-slate-400">Estimate your daily operating cost reduction when pooling orders collectively on our network</p>
          </div>
          <button
            onClick={() => setActiveTab('procure')}
            className="text-[10px] bg-slate-950 font-black border border-slate-800 hover:border-slate-700 px-3 py-1.5 rounded-xl text-emerald-400 flex items-center gap-1.5 transition-all"
            id="calc-redirect-btn"
          >
            View Active Wholesale Pools <ShoppingCart className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sliders Input Area */}
          <div className="lg:col-span-2 space-y-4 font-sans">
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-extrabold text-slate-300">White Bread Loaves per day</label>
                <span className="text-blue-400 font-extrabold font-mono">{calcLoaves} Loaves</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={calcLoaves}
                onChange={(e) => setCalcLoaves(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                id="range-input-loaves"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 Loaves</span>
                <span>Individual Retail cost: R16.50/ea • Pooled: R13.50/ea</span>
                <span>100 Loaves</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-extrabold text-slate-300">Maize Meal 10kg Bags per week</label>
                <span className="text-blue-400 font-extrabold font-mono">{calcMaize} Bags</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={calcMaize}
                onChange={(e) => setCalcMaize(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                id="range-input-maize"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 Bags</span>
                <span>Individual Retail cost: R165.00/ea • Pooled: R142.00/ea</span>
                <span>50 Bags</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-extrabold text-slate-300">Cooking Oil 2L Bottles per week</label>
                <span className="text-blue-400 font-extrabold font-mono">{calcOil} Bottles</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                value={calcOil}
                onChange={(e) => setCalcOil(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                id="range-input-oil"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 Bottles</span>
                <span>Individual Retail cost: R69.00/ea • Pooled: R58.00/ea</span>
                <span>80 Bottles</span>
              </div>
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 select-none relative" id="calc-readout-results">
            <div className="space-y-3">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-extrabold px-2 py-0.5 rounded uppercase font-mono tracking-widest inline-block border border-emerald-500/15">
                Savings Readout
              </span>

              <div className="space-y-1">
                <span className="text-xxs text-slate-400 font-bold block uppercase">Estimated Weekly Savings</span>
                <span className="text-3xl font-black text-white tracking-tight font-mono flex items-baseline gap-1" id="weekly-savings-figure">
                  <span className="text-emerald-400 text-lg">ZAR</span> {weeklySavings.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 border-t border-slate-900 pt-3 text-xxs font-mono">
                <div>
                  <span className="text-slate-400 block uppercase text-[9px]">Daily Saving</span>
                  <span className="text-emerald-400 font-bold">R {dailySavings.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[9px]">Monthly Est.</span>
                  <span className="text-emerald-400 font-bold">R {monthlySavings.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <p className="text-[9.5px] text-slate-500 leading-normal font-sans">
              *Calculated based on standard price difference averages between individual corner purchase markups and collective Gugulethu buyer syndicate discounts.
            </p>
          </div>
        </div>
      </Card>

      {/* 4. HIGHLIGHTED CTAs SECTION (APPS, REFERRAL, ZONE CAPTAINS) */}
      <div className="space-y-3" id="highlighted-ctas-panel">
        <div className="border-b border-slate-800 pb-2">
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-emerald-400" />
            Partner Ecosystem & Local Captain Programs
          </h3>
          <p className="text-xxs text-slate-400">Join collective growth programs, install active spaza utility apps or lead a township neighborhood syndicate</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* CTA 1: BUSINESS APPS STORE */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-appstore">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
                  <Smartphone className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">1. Business Apps Hub</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Equip free retail add-ons</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Claim specialized software connectors or sync hardware layouts (such as SMME411 partner POS thermo controllers).
              </p>

              <div className="space-y-1.5 pt-1 text-xxs font-sans" id="apps-claim-list">
                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="font-extrabold text-slate-200">WhatsApp OS Sync</span>
                  {whatsappOsConfigured ? (
                    <StatusBadge tone="success" size="xs" label="Active" />
                  ) : (
                    <StatusBadge tone="neutral" size="xs" label="Not Configured" />
                  )}
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800 rounded-xl">
                  <span className="font-extrabold text-slate-200">Thermal Receipt Printer</span>
                  {installedApps.includes('Thermal Receipt Printer') ? (
                    <StatusBadge tone="success" size="xs" label="Cleared" />
                  ) : (
                    <button
                      onClick={() => onInstallApp('Thermal Receipt Printer')}
                      className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-0.5 rounded font-extrabold uppercase transition-all"
                    >
                      Install
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800 rounded-xl font-sans">
                  <span className="font-extrabold text-slate-200">Kasi Pay Unified QR</span>
                  {installedApps.includes('Kasi Pay QR') ? (
                    <StatusBadge tone="success" size="xs" label="Installed" />
                  ) : (
                    <button
                      onClick={() => onInstallApp('Kasi Pay QR')}
                      className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-0.5 rounded font-extrabold uppercase transition-all"
                    >
                      Install
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[9px] text-slate-500 font-mono italic">Powered by SMME411 Local Commerce Core</p>
          </div>

          {/* CTA 2: REFERRAL PROGRAM */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-referrals">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                  <Users className="w-5 h-5 text-indigo-500" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">2. Trader Referral Chain</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Earn R100 credit</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Refer other Gugulethu or Mitchells Plain spazas. Earn R100 credit once they register on SMME411.
              </p>

              <form onSubmit={onReferralSubmit} className="space-y-2 text-xxs font-sans" id="referral-submission-form">
                <input
                  type="text"
                  placeholder="Trader Friend Name"
                  required
                  value={referralFriendName}
                  onChange={(e) => setReferralFriendName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-white outline-none font-sans"
                />
                <input
                  type="tel"
                  placeholder="WhatsApp Mobile (+27)"
                  required
                  value={referralFriendPhone}
                  onChange={(e) => setReferralFriendPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-white outline-none font-sans"
                />
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold p-2 rounded-xl transition-all uppercase text-[9px] tracking-wider"
                >
                  Onboard Fellow Trader
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between text-[9px] border-t border-slate-800 pt-2 font-mono">
              <span className="text-slate-500">Your Active Referrals:</span>
              <span className="text-indigo-400 font-extrabold block">{referralsSentCount} Referrals Sent</span>
            </div>
          </div>

          {/* CTA 3: ZONE CAPTAINS RECRUITMENT */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-captains">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                  <Award className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">3. Zone Captains Registry</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Lead local buying logistics</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Captains compile buying lists, moderate group pricing, and resolve local SLA disputes. Unlocks monthly stipends up to R3,500.
              </p>

              {zoneCaptainStatus === 'none' ? (
                <form onSubmit={onCaptainSubmit} className="space-y-2 text-xxs font-sans" id="zone-captain-form">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={zoneCaptainWard}
                      onChange={(e) => setZoneCaptainWard(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-300 outline-none font-sans"
                    >
                      <option value="Ward 39">Ward 39 (Gugu)</option>
                      <option value="Ward 40">Ward 40 (Gugu)</option>
                      <option value="Ward 89">Ward 89 (Khayel)</option>
                    </select>
                    <select
                      value={zoneCaptainSpace}
                      onChange={(e) => setZoneCaptainSpace(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-300 outline-none font-sans"
                    >
                      <option value="15">10-20 Spazas</option>
                      <option value="35">20-50 Spazas</option>
                      <option value="75">50+ Spazas</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-600 text-slate-950 font-black p-2 rounded-xl transition-all uppercase text-[9px] tracking-wider"
                  >
                    Submit Captain Application
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-2 font-sans select-none animate-pulse">
                  <span className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-2 py-0.5 rounded font-black uppercase text-[8px] tracking-widest inline-block">
                    Verification Pending
                  </span>
                  <p className="text-[9.5px] text-slate-400 leading-relaxed font-sans">
                    Regional manager in Gugulethu is reviewing your applicant details for {zoneCaptainWard}. Keep operations high.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[9px] border-t border-slate-800 pt-2 font-mono">
              <span className="text-slate-500">Kaptain Status:</span>
              <span className="text-emerald-400 font-extrabold uppercase">
                {zoneCaptainStatus === 'none' ? 'Ineligible guest' : 'Candidate'}
              </span>
            </div>
          </div>

        </div>
      </div>

      <div className="mt-12 pt-8 border-t border-slate-900">
        <ContextualMessage
          trustScore={businessInfo.trustScore}
          businessType={businessInfo.businessType}
        />
        <div className="mt-6 animate-fade-in">
          <h2 className="text-sm font-mono font-black uppercase text-indigo-400 tracking-wide mb-4 flex items-center gap-2">
            <span>🧩</span> Custom Widget Grid
          </h2>
          <DeferUntilVisible placeholder={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading dashboard...</div>}>
            <React.Suspense fallback={<div className="p-8 text-center text-slate-400 font-mono text-xs animate-pulse">Loading dashboard...</div>}>
              <MasterDashboard
                businessInfo={businessInfo}
                salesList={salesList}
                inventoryList={inventoryList}
                onLogSale={onLogSale}
                onDeleteSale={onDeleteSale}
                onAction={setActiveTab}
              />
            </React.Suspense>
          </DeferUntilVisible>
        </div>
      </div>

      <FAQSection />
    </>
  );
}
