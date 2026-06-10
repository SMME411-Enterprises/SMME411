import React, { useState } from 'react';
import { 
  Building2, 
  TrendingUp, 
  ShieldCheck, 
  ShoppingCart, 
  Sparkles, 
  ArrowUpRight, 
  Check, 
  Gift, 
  Smartphone, 
  Users, 
  Calculator, 
  DollarSign, 
  CheckCircle, 
  HelpCircle,
  Play,
  Package,
  Award,
  BookOpen,
  Settings,
  Save
} from 'lucide-react';
import { BusinessInfo, BusinessStage } from '../types';

import { UpgradePrompt } from './tiers/UpgradePrompt';
import SMMECommandNode from './dashboard/SMMECommandNode';

// Revised Homepage Messaging components
import { HeroSection } from './home/HeroSection';
import { BusinessTypes } from './home/BusinessTypes';
import { RegionalCoverage } from './home/RegionalCoverage';

interface HomePortalProps {
  businessInfo: BusinessInfo;
  setBusinessInfo: React.Dispatch<React.SetStateAction<BusinessInfo>>;
  setActiveTab: (tab: any) => void;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  
  // Growth Tiers Refinement props
  businessTier: 'tier1' | 'tier2' | 'tier3';
  setBusinessTier: (tier: 'tier1' | 'tier2' | 'tier3') => void;
  businessPath: 'spaza' | 'small_business';
  setBusinessPath: (path: 'spaza' | 'small_business') => void;
  
  // Highlighted CTAs active states
  installedApps: string[];
  setInstalledApps: React.Dispatch<React.SetStateAction<string[]>>;
  referralsSentCount: number;
  setReferralsSentCount: React.Dispatch<React.SetStateAction<number>>;
  referralFriendName: string;
  setReferralFriendName: React.Dispatch<React.SetStateAction<string>>;
  referralFriendPhone: string;
  setReferralFriendPhone: React.Dispatch<React.SetStateAction<string>>;
  zoneCaptainStatus: 'none' | 'applied' | 'approved';
  setZoneCaptainStatus: React.Dispatch<React.SetStateAction<'none' | 'applied' | 'approved'>>;
  zoneCaptainWard: string;
  setZoneCaptainWard: React.Dispatch<React.SetStateAction<string>>;
  zoneCaptainSpace: string;
  setZoneCaptainSpace: React.Dispatch<React.SetStateAction<string>>;

  // Pricing calculator values
  calcLoaves: number;
  setCalcLoaves: (val: number) => void;
  calcMaize: number;
  setCalcMaize: (val: number) => void;
  calcOil: number;
  setCalcOil: (val: number) => void;
}

const EVOLUTION_STAGES: { stage: BusinessStage; label: string; desc: string; pointBoost: string }[] = [
  { stage: 'idea', label: 'Idea', desc: 'Validating market slot', pointBoost: '+10 Trust' },
  { stage: 'informal', label: 'Informal', desc: 'Active Cash Ledger matching', pointBoost: '+20 Trust' },
  { stage: 'registered', label: 'Registered', desc: 'Official CIPC matching', pointBoost: '+35 Trust' },
  { stage: 'banked', label: 'Banked', desc: 'No-Fee Commerce Account', pointBoost: '+50 Trust' },
  { stage: 'compliant', label: 'Compliant', desc: 'City Permits & active SLAs', pointBoost: '+65 Trust' },
  { stage: 'fundable', label: 'Fundable', desc: 'Verified Ledger history', pointBoost: '+80 Trust' },
  { stage: 'employing', label: 'Employing', desc: 'Registered staff ledger', pointBoost: '+90 Trust' },
  { stage: 'scaling', label: 'Scaling', desc: 'Ecosystem wholesale host', pointBoost: '100% Verified' }
];

export default function HomePortal({
  businessInfo,
  setBusinessInfo,
  setActiveTab,
  triggerNotification,
  businessTier,
  setBusinessTier,
  businessPath,
  setBusinessPath,
  installedApps,
  setInstalledApps,
  referralsSentCount,
  setReferralsSentCount,
  referralFriendName,
  setReferralFriendName,
  referralFriendPhone,
  setReferralFriendPhone,
  zoneCaptainStatus,
  setZoneCaptainStatus,
  zoneCaptainWard,
  setZoneCaptainWard,
  zoneCaptainSpace,
  setZoneCaptainSpace,
  calcLoaves,
  setCalcLoaves,
  calcMaize,
  setCalcMaize,
  calcOil,
  setCalcOil
}: HomePortalProps) {

  // Local settings/profile state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedOwner, setEditedOwner] = useState(businessInfo.owner || '');
  const [editedBusinessName, setEditedBusinessName] = useState(businessInfo.name || '');
  const [editedEmployees, setEditedEmployees] = useState(businessInfo.employees || 1);
  const [editedCipc, setEditedCipc] = useState(businessInfo.cipcNumber || '');
  const [editedIndustry, setEditedIndustry] = useState(businessInfo.industry || 'Retail & FMCG');
  const [editedBusinessType, setEditedBusinessType] = useState(businessInfo.businessType || 'Spaza Shop');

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

  const handleSaveProfile = () => {
    setBusinessInfo(prev => ({
      ...prev,
      owner: editedOwner,
      name: editedBusinessName,
      employees: editedEmployees,
      cipcNumber: editedCipc,
      industry: editedIndustry,
      businessType: editedBusinessType
    }));
    setIsEditingProfile(false);
    triggerNotification(
      "Profile Settings Updated ✓", 
      `Saved workspace characteristics for: ${editedBusinessName}. Fully integrated with compliance workflows.`, 
      "success"
    );
  };

  // Calculator formulas
  // Retail purchasing is typically marked up or inflated compared to collective wholesale pooling
  const breadRetailPrice = 16.5; // Rand cost buying individually
  const breadWholesalePrice = 13.5; // Rand cost buying in collective wholesale pool
  
  const maizeRetailPrice = 165; 
  const maizeWholesalePrice = 142; 

  const oilRetailPrice = 69; 
  const oilWholesalePrice = 58; 

  const dailyRetailCost = (calcLoaves * breadRetailPrice) + (calcMaize * maizeRetailPrice) + (calcOil * oilRetailPrice);
  const dailyWholesaleCost = (calcLoaves * breadWholesalePrice) + (calcMaize * maizeWholesalePrice) + (calcOil * oilWholesalePrice);
  const dailySavings = Math.max(0, dailyRetailCost - dailyWholesaleCost);
  const weeklySavings = dailySavings * 7;
  const monthlySavings = dailySavings * 30;

  const handleNextStageDryRun = () => {
    const currentIdx = EVOLUTION_STAGES.findIndex(item => item.stage === businessInfo.stage);
    if (currentIdx < EVOLUTION_STAGES.length - 1) {
      const nextStage = EVOLUTION_STAGES[currentIdx + 1].stage;
      setBusinessInfo(prev => ({
        ...prev,
        stage: nextStage
      }));
      triggerNotification(
        "Business Phase Advanced!", 
        `Dry-run simulation promoted the spaza to ${EVOLUTION_STAGES[currentIdx + 1].label} status. New capabilities unlocked!`, 
        "success"
      );
    } else {
      setBusinessInfo(prev => ({
        ...prev,
        stage: 'idea'
      }));
      triggerNotification(
        "Simulation Reset", 
        "Cycled spaza stage back to initial Idea Validator sandbox.", 
        "info"
      );
    }
  };

  const handleInstallApp = (appName: string) => {
    if (installedApps.includes(appName)) {
      triggerNotification("Already Pre-configured", `${appName} utility helper is active.`, "info");
      return;
    }
    setInstalledApps(prev => [...prev, appName]);
    triggerNotification("App Connected ✓", `${appName} integrated seamlessly with SMME411.`, "success");
  };

  const handleReferralSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralFriendName || !referralFriendPhone) {
      triggerNotification("Verification Missing", "Please input both target trader name and phone number.", "alert");
      return;
    }
    setReferralsSentCount(prev => prev + 1);
    setReferralFriendName('');
    setReferralFriendPhone('');
    triggerNotification(
      "Referral Registered!", 
      `Sent SMME411 download link & token to ${referralFriendName}. R500 airtime credit pending first ledger post.`, 
      "success"
    );
  };

  const handleCaptainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setZoneCaptainStatus('applied');
    triggerNotification(
      "Application Sent 🚀", 
      `Applying to manage buying pool in Gugulethu ${zoneCaptainWard}. Review period takes 24 hours.`, 
      "success"
    );
  };

  return (
    <div className="space-y-6" id="home-portal-main">
      
      {/* Revised Homepage Messaging sections */}
      <HeroSection onCtaClick={() => {
        triggerNotification(
          "Ecosystem Onboarding Active 🚀",
          "Begin growing by validating your Phase Step below, filing CIPC documents, or using the bulk purchase ledger!",
          "success"
        );
        const roadmapEl = document.getElementById('welcome-growth-portal');
        if (roadmapEl) {
          roadmapEl.scrollIntoView({ behavior: 'smooth' });
        }
      }} />

      <BusinessTypes />

      <RegionalCoverage />
      
      {/* 1. WELCOME BANNER & ACTIVE STAGE */}
      <div className="bg-gradient-to-r from-blue-900/60 via-slate-900 to-slate-900/95 border border-blue-900/40 p-6 rounded-2xl relative overflow-hidden shadow-xl" id="welcome-growth-portal">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-sky-500/5 rounded-full blur-2xl -z-10"></div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-yellow-400" /> Township Growth Engine Active
              </span>
              <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-3 py-1 rounded-full text-[10px] font-bold">
                Level 1 B-BBEE: 135% Recognition
              </span>
              {businessInfo.industry && (
                <span className="bg-indigo-500/15 text-indigo-450 border border-indigo-500/25 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono">
                  Sector: {businessInfo.industry}
                </span>
              )}
              {businessInfo.businessType && (
                <span className="bg-teal-550/15 text-teal-400 border border-teal-550/25 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono">
                  Model: {businessInfo.businessType}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight leading-none">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-305">{businessInfo.owner}</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-xl font-medium">
              You are currently viewing the <strong className="text-white">{businessInfo.name}</strong> growth workspace portal. Leverage pooled logistics, dynamic bookkeeping registries, and verified Trust credentials to scale from Informal to Banked & Fundable.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full md:w-auto">
            <button 
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              id="open-profile-customizer-btn"
            >
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              Configure SME Profile
            </button>

            <div className="flex flex-col gap-1 items-center">
              <button 
                onClick={handleNextStageDryRun}
                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-blue-505/20 transition-all flex items-center justify-center gap-1.5"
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
              Configure Live SME Operational Characteristics & Business Sector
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
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-505 rounded-lg p-2 text-slate-200 outline-none text-xxs"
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
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-505 rounded-lg p-2 text-slate-200 outline-none text-xxs"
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
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-505 rounded-lg p-2 text-slate-200 outline-none text-[11px]"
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
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-505 rounded-lg p-2 text-slate-200 outline-none text-[11px]"
                >
                  {(BUSINESS_TYPES_MAP[editedIndustry] || []).map(bt => (
                    <option key={bt} value={bt}>{bt}</option>
                  ))}
                </select>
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
                onClick={handleSaveProfile}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-lg transition-all flex items-center gap-1 font-mono"
              >
                <Save className="w-3.5 h-3.5" /> Save SME Details
              </button>
            </div>
          </div>
        )}

        {/* METRICS STAGE EVOLUTION STATUS BAR */}
        <div className="mt-6 border-t border-slate-800/80 pt-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xxs font-extrabold uppercase text-slate-400 tracking-wider">Kasi Business Evolution Roadmap</span>
            <span className="text-xxs text-blue-400 font-extrabold font-mono uppercase bg-blue-550/10 px-2 py-0.5 rounded border border-blue-400/20">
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
                  <span className="text-[8.5px] text-slate-450 truncate block leading-tight">{item.desc}</span>
                  <span className={`text-[8px] font-mono mt-1 block uppercase ${isCurrent ? 'text-yellow-405 font-bold' : 'text-slate-500'}`}>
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
        currentScore={businessInfo.trustScore * 10} 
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
            <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono font-black uppercase tracking-widest leading-none">
              SMME411 FREE ADVANTAGE
            </span>
            <span className="text-[9px] bg-indigo-505/10 text-indigo-400 border border-indigo-505/20 px-2.5 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider leading-none">
              R 0 Platform Cost
            </span>
          </div>
          <h3 className="text-sm font-extrabold text-white group-hover:text-emerald-300 transition-colors">
            Free Stakeholder Benefits Ecosystem Active
          </h3>
          <p className="text-xxs text-slate-400 max-w-2xl leading-relaxed">
            Gain immediate access to 40+ personalized benefits compiled by Agency-in-a-BOX: Instant Savings Estimates, Competitor Price Radars, Voice of Customer reviews, CIPC support, and investor due diligence reports. Built to trigger automatic network trust.
          </p>
        </div>

        <button className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] uppercase font-black tracking-widest px-4 py-2.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-transform active:scale-95 cursor-pointer">
          <span>Claim Free Benefits</span>
          <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>

      {/* SMME DEDICATED OPERATIONS DESK */}
      {businessPath === 'small_business' && (
        <div className="animate-fade-in" id="smme-growth-nodes-dashboard">
          <SMMECommandNode 
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
            onNavigateToTab={setActiveTab}
          />
        </div>
      )}

      {/* 2. THE FOUR PILLARS */}
      <div className="space-y-3" id="spaza-operational-pillars">
        <div className="border-b border-slate-850 pb-2">
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-smme-amber animate-pulse" />
            The 4 Pillars of SMME411 OS
          </h3>
          <p className="text-xxs text-slate-450">Decoupled enterprise tools structured for Township SMMEs and cashbook validation</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Pillar 1: Financial Intelligence */}
          <div 
            onClick={() => setActiveTab('ledger')}
            className="bg-slate-900/90 border border-slate-850 hover:border-slate-755 hover:bg-slate-850 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-finance"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-blue-600/10 border border-blue-505/20 text-blue-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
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
            className="bg-slate-900/90 border border-slate-850 hover:border-slate-755 hover:bg-slate-850 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-compliance"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-amber-600/10 border border-amber-505/20 text-amber-505 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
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
            className="bg-slate-900/90 border border-slate-850 hover:border-slate-755 hover:bg-slate-850 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-procurement"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-indigo-600/10 border border-indigo-505/20 text-indigo-400 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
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
            className="bg-slate-900/90 border border-slate-850 hover:border-slate-755 hover:bg-slate-850 rounded-2xl p-5 shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-4 group"
            id="pillar-card-funding"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 bg-sky-600/10 border border-sky-505/20 text-sky-455 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Sparkles className="w-5 h-5 text-sky-400" />
              </div>
              <h4 className="font-extrabold text-sm text-white group-hover:text-sky-300 transition-colors">4. Trust DNA Passport</h4>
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
      <div className="bg-slate-905 border border-slate-850 rounded-2xl p-6 shadow-xl relative" id="wholesale-savings-calc-box">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 mb-4 gap-3">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-400" />
              Kasi Shared Buying Pool Savings Calculator
            </h3>
            <p className="text-xxs text-slate-405">Estimate your daily operating cost reduction when pooling orders collectively on our network</p>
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
                  <span className="text-slate-450 block uppercase text-[9px]">Daily Saving</span>
                  <span className="text-emerald-400 font-bold">R {dailySavings.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-455 block uppercase text-[9px]">Monthly Est.</span>
                  <span className="text-emerald-400 font-bold">R {monthlySavings.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <p className="text-[9.5px] text-slate-500 leading-normal font-sans">
              *Calculated based on standard price difference averages between individual corner purchase markups and collective Gugulethu buyer syndicate discounts.
            </p>
          </div>
        </div>
      </div>

      {/* 4. HIGHLIGHTED CTAs SECTION (APPS, REFERRAL, ZONE CAPTAINS) */}
      <div className="space-y-3" id="highlighted-ctas-panel">
        <div className="border-b border-slate-850 pb-2">
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-emerald-400" />
            Partner Ecosystem & Local Captain Programs
          </h3>
          <p className="text-xxs text-slate-450">Join collective growth programs, install active spaza utility apps or lead a township neighborhood syndicate</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* CTA 1: BUSINESS APPS STORE */}
          <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-appstore">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
                  <Smartphone className="w-5 h-5 text-blue-450" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">1. Business Apps Hub</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Equip free retail add-ons</span>
                </div>
              </div>
              
              <p className="text-[10px] text-slate-405 leading-relaxed font-sans">
                Claim specialized software connectors or sync hardware layouts (such as SMME411 partner POS thermo controllers).
              </p>

              <div className="space-y-1.5 pt-1 text-xxs font-sans" id="apps-claim-list">
                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-850 rounded-xl">
                  <span className="font-extrabold text-slate-205">WhatsApp OS Sync</span>
                  <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black uppercase">Active</span>
                </div>
                
                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-850 rounded-xl">
                  <span className="font-extrabold text-slate-205">Thermal Receipt Printer</span>
                  {installedApps.includes('Thermal Receipt Printer') ? (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2自动 py-0.5 rounded font-black uppercase">Cleared</span>
                  ) : (
                    <button 
                      onClick={() => handleInstallApp('Thermal Receipt Printer')}
                      className="text-[9px] bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-0.5 rounded font-extrabold uppercase transition-all"
                    >
                      Install
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-950 border border-slate-850 rounded-xl font-sans">
                  <span className="font-extrabold text-slate-205">Kasi Pay Unified QR</span>
                  {installedApps.includes('Kasi Pay QR') ? (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black uppercase">Installed</span>
                  ) : (
                    <button 
                      onClick={() => handleInstallApp('Kasi Pay QR')}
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
          <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-referrals">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                  <Users className="w-5 h-5 text-indigo-455" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">2. Trader Referral Chain</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Earn ZAR R500 airtime</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-405 leading-relaxed font-sans">
                Refer other Gugulethu or Mitchells Plain spazas. Get rewarded when they log their first live transaction checklist on our ledger.
              </p>

              <form onSubmit={handleReferralSubmit} className="space-y-2 text-xxs font-sans" id="referral-submission-form">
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
                  className="w-full bg-indigo-650 hover:bg-indigo-600 text-white font-extrabold p-2 rounded-xl transition-all uppercase text-[9px] tracking-wider"
                >
                  Onboard Fellow Trader
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between text-[9px] border-t border-slate-800 pt-2 font-mono">
              <span className="text-slate-500">Your Active Referrals:</span>
              <span className="text-indigo-400 font-extrabold block">{referralsSentCount} Spazas Verified</span>
            </div>
          </div>

          {/* CTA 3: ZONE CAPTAINS RECRUITMENT */}
          <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 shadow-xl flex flex-col justify-between gap-4" id="cta-card-captains">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-550/10 border border-emerald-500/20 text-emerald-450 rounded-xl">
                  <Award className="w-5 h-5 text-emerald-450" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white">3. Zone Captains Registry</h4>
                  <span className="text-[9px] text-slate-400 font-medium">Lead local buying logistics</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-405 leading-relaxed font-sans">
                Captains compile buying lists, moderate group pricing, and resolve local SLA disputes. Unlocks monthly stipends up to R3,500.
              </p>

              {zoneCaptainStatus === 'none' ? (
                <form onSubmit={handleCaptainSubmit} className="space-y-2 text-xxs font-sans" id="zone-captain-form">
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
                    className="w-full bg-emerald-650 hover:bg-emerald-600 text-slate-950 font-black p-2 rounded-xl transition-all uppercase text-[9px] tracking-wider"
                  >
                    Submit Captain Application
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-2 font-sans select-none animate-pulse">
                  <span className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-2 py-0.5 rounded font-black uppercase text-[8px] tracking-widest inline-block">
                    Verification Pending
                  </span>
                  <p className="text-[9.5px] text-slate-405 leading-relaxed font-sans">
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

    </div>
  );
}
