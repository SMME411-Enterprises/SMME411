// src/components/dashboard/supplier-network/PoolsTab.tsx
//
// Extracted from SupplierNetwork.tsx (one of the oversized components
// flagged in the duplication/size audit) -- see
// src/components/admin/governance/ for the established split pattern.
// All of this module's data is illustrative/session-local (see the
// disclosure banner in the parent); this file is pure presentation,
// every setState call and the one real prop (onAddToCart) stay wired
// through the parent.
import React from 'react';
import {
  ShoppingBag,
  Users,
  Truck,
  Sparkles,
  MapPin,
  CheckCircle2,
  ShoppingCart,
  Plus,
  Award,
  Clock,
  Coins,
  CreditCard,
  Lock,
  ShieldCheck
} from 'lucide-react';
import { Supplier, WholesaleItem } from '../../../types';
import { StatusBadge } from '../../ui/StatusBadge';

export interface Campaign {
  id: string;
  item: string;
  supplier: string;
  totalTarget: number;
  currentLogged: number;
  contributorCount: number;
  unitCost: number;
  discountRate: number;
  unit: string;
  expiresAt: Date;
  earlyBirdBonus: {
    firstXParticipants: number;
    additionalDiscount: number;
    claimedBy: number;
  };
  tieredMilestones: Array<{
    threshold: number;
    bonus: string;
    unlocked: boolean;
  }>;
  contributors: { name: string; qty: number; trust: number; location: string }[];
}

export interface SavingsCalculation {
  immediate: number;
  annualized: number;
  roi: string;
  insurancePrice: number;
  finalCost: number;
}

interface BulletinMessage {
  id: number;
  author: string;
  avatar: string;
  location: string;
  content: string;
  time: string;
}

interface PoolsTabProps {
  campaigns: Campaign[];
  activeCampaignId: string;
  setActiveCampaignId: (id: string) => void;
  hasContributedMap: Record<string, boolean>;
  myContributionUnits: number;
  setMyContributionUnits: React.Dispatch<React.SetStateAction<number>>;
  currentCampaign: Campaign;
  poolExpired: boolean;
  timeLeft: { hours: number; minutes: number; seconds: number };
  statsCalculations: SavingsCalculation;
  onJoinCampaign: (campaignId: string) => void;
  isCreatingCampaign: boolean;
  setIsCreatingCampaign: (value: boolean) => void;
  newCampaignItem: string;
  setNewCampaignItem: (value: string) => void;
  newCampaignWholesaler: string;
  setNewCampaignWholesaler: (value: string) => void;
  newCampaignTarget: number;
  setNewCampaignTarget: (value: number) => void;
  newCampaignCost: number;
  setNewCampaignCost: (value: number) => void;
  onCreateCampaignSubmit: (e: React.FormEvent) => void;
  localSuppliers: Supplier[];
  localWholesalers: WholesaleItem[];
  filteredWholesale: WholesaleItem[];
  activeSupplier: string;
  setActiveSupplier: (value: string) => void;
  onAddToCart: (item: WholesaleItem) => void;
  isMicroInsured: boolean;
  setIsMicroInsured: (value: boolean) => void;
  paymentTerm: 'standard' | 'preferred' | 'special';
  setPaymentTerm: (value: 'standard' | 'preferred' | 'special') => void;
  bulletinMessages: BulletinMessage[];
  newBulletinText: string;
  setNewBulletinText: (value: string) => void;
  onPostBulletin: (e: React.FormEvent) => void;
}

// Smart Matching Recommendation Card based on Inventory depletion limits
const recommendation = {
  matchScore: 94,
  item: 'Maize Meal 10kg',
  reason: "Your shelf inventory log for Maize Meal fell below 4 units this month.",
  potentialSavings: "R 4,970/yr",
  recommendedQuantity: 3
};

export function PoolsTab({
  campaigns,
  activeCampaignId,
  setActiveCampaignId,
  hasContributedMap,
  myContributionUnits,
  setMyContributionUnits,
  currentCampaign,
  poolExpired,
  timeLeft,
  statsCalculations,
  onJoinCampaign,
  isCreatingCampaign,
  setIsCreatingCampaign,
  newCampaignItem,
  setNewCampaignItem,
  newCampaignWholesaler,
  setNewCampaignWholesaler,
  newCampaignTarget,
  setNewCampaignTarget,
  newCampaignCost,
  setNewCampaignCost,
  onCreateCampaignSubmit,
  localSuppliers,
  localWholesalers,
  filteredWholesale,
  activeSupplier,
  setActiveSupplier,
  onAddToCart,
  isMicroInsured,
  setIsMicroInsured,
  paymentTerm,
  setPaymentTerm,
  bulletinMessages,
  newBulletinText,
  setNewBulletinText,
  onPostBulletin
}: PoolsTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="pools-view">

      {/* TOP LAYOUT BANNER */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 border border-indigo-500/20 rounded-3xl p-5 shadow-xl relative overflow-hidden" id="shop-to-shop-layout">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/15 rounded-bl-full pointer-events-none animate-pulse"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-indigo-500/10">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <Users className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-1.5 leading-snug">
                Shop-to-Shop Procurement Hub
                <span className="text-[9px] bg-indigo-500/25 text-indigo-300 font-bold px-1.5 py-0.5 rounded border border-indigo-500/30">Pooled Channels</span>
              </h3>
              <p className="text-xxs text-slate-300 mt-0.5 leading-relaxed">
                Form mutual purchasing cooperatives with neighboring Gugulethu spazas. Aggregating volumes triggers direct carrier discounts up to 35%.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsCreatingCampaign(!isCreatingCampaign)}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] uppercase tracking-wide rounded-xl flex items-center gap-1 shadow-md transition-all self-start md:self-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Propose New Pool
          </button>
        </div>

        {/* CREATE CAMPAIGN WIZARD POP-DOWN */}
        {isCreatingCampaign && (
          <form onSubmit={onCreateCampaignSubmit} className="mb-5 bg-slate-950 border border-slate-800 p-4 rounded-2xl text-xs space-y-4 font-sans animate-slide-down">
            <div className="flex justify-between items-center pb-2 border-b border-slate-900">
              <span className="font-extrabold text-indigo-300 block">Propose Shared Wholesale Order Campaign</span>
              <button type="button" onClick={() => setIsCreatingCampaign(false)} className="text-slate-400 hover:text-slate-100">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Item Name / Volume Size</label>
                <input
                  type="text"
                  required
                  placeholder="eg. Bulk Flour Bag 20kg"
                  value={newCampaignItem}
                  onChange={e => setNewCampaignItem(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Target Wholesaler Partner</label>
                <select
                  value={newCampaignWholesaler}
                  onChange={e => setNewCampaignWholesaler(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-300"
                >
                  {localSuppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Target Pallets/Crates Count Goal</label>
                <input
                  type="number"
                  required
                  min="2"
                  max="100"
                  value={newCampaignTarget}
                  onChange={e => setNewCampaignTarget(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
                  <label>Bulk Cost Per Unit (ZAR)</label>
                  <span>Rate: R{newCampaignCost}</span>
                </div>
                <input
                  type="number"
                  required
                  min="10"
                  value={newCampaignCost}
                  onChange={e => setNewCampaignCost(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-800 p-2 rounded text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded border border-slate-800">
              <span className="text-xxs text-slate-400">Automatic contract triggers require approval from Ward Captain.</span>
              <button type="submit" className="bg-emerald-600 hover:bg-emerald-600 text-white font-bold px-3 py-1 rounded cursor-pointer">
                Draft Syndicate Pool
              </button>
            </div>
          </form>
        )}

        {/* CAMPAIGN SWITCHER CAROUSEL */}
        <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-none">
          {campaigns.map(c => {
            const hasJoined = !!hasContributedMap[c.id];
            const isSel = c.id === activeCampaignId;
            return (
              <button
                key={c.id}
                onClick={() => setActiveCampaignId(c.id)}
                className={`py-2 px-3.5 rounded-xl border text-xxs font-extrabold uppercase shrink-0 transition-all flex items-center gap-2 cursor-pointer ${
                  isSel
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{c.item}</span>
                {hasJoined && <span className="bg-emerald-500 text-slate-950 text-[8px] font-black tracking-wide leading-none p-1 rounded-full">✓</span>}
              </button>
            );
          })}
        </div>

        {/* ACTIVE SELECT CAMPAIGN CONTAINER */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-3 font-sans">

          {/* Main cost and progress bar (2 cols) */}
          <div className="lg:col-span-2 bg-slate-950/95 rounded-2xl p-4 border border-slate-800 flex flex-col justify-between gap-4 relative">

            {/* COUNTDOWN TIMERS & URGENCY mechanics */}
            <div className={`${poolExpired ? 'bg-slate-800/40 border-slate-700 text-slate-400' : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300 animate-pulse'} border p-2.5 rounded-xl flex items-center justify-between text-xxs`} id="urgency-scarcity-bar">
              <div className="flex items-center gap-1.5 font-mono">
                <Clock className="w-3.5 h-3.5" />
                {poolExpired ? (
                  <span>Pool window closed</span>
                ) : (
                  <span>⏰ ONLY <strong>{timeLeft.hours}h {timeLeft.minutes}m {timeLeft.seconds}s</strong> LEFT!</span>
                )}
              </div>
              <div className="font-sans font-bold">
                <span>⚡ Early Bird bonus: Claim +{currentCampaign.earlyBirdBonus.additionalDiscount}% discount! ({currentCampaign.earlyBirdBonus.claimedBy}/{currentCampaign.earlyBirdBonus.firstXParticipants} claimed)</span>
              </div>
            </div>

            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-black font-mono block">Active Pool Details</span>
                <h4 className="text-base font-black text-slate-100 mt-1">{currentCampaign.item}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">Supplier: {currentCampaign.supplier}</p>
              </div>

              <div className="text-right">
                <span className="text-[9px] text-slate-500 uppercase font-black block">Standard Cost</span>
                <span className="text-xs text-slate-500 font-mono line-through block">R {currentCampaign.unitCost}</span>
                <span className="text-sm text-emerald-400 font-black font-mono block">R {Math.round(currentCampaign.unitCost * (1 - currentCampaign.discountRate/100))}</span>
                <span className="text-[9px] text-emerald-400 font-bold block mt-0.5">-{currentCampaign.discountRate}% CO-OP DISCOUNT</span>
              </div>
            </div>

            {/* LOGS INDICATOR OF PROGRESS */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xxs font-mono">
                <span className="text-slate-400">Cooperatives Target: <strong>{currentCampaign.totalTarget} {currentCampaign.unit}</strong></span>
                <span className="text-indigo-300">Balance Logged: <strong>{currentCampaign.currentLogged} {currentCampaign.unit}</strong></span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, (currentCampaign.currentLogged / currentCampaign.totalTarget) * 100)}%` }}
                ></div>
              </div>

              {/* TIERED MILESTONES SCARCITY TRIGGERS */}
              <div className="grid grid-cols-3 gap-2 pt-2 text-[8.5px] font-mono uppercase tracking-tight">
                {currentCampaign.tieredMilestones.map((m, i) => (
                  <div key={i} className={`p-1 border rounded text-center transition-all ${m.unlocked ? 'bg-emerald-950/20 text-emerald-400 border-emerald-500/20' : 'bg-slate-900/40 text-slate-500 border-slate-800'}`}>
                    <div className="font-extrabold flex items-center justify-center gap-1">
                      {m.unlocked ? <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400 shrink-0" /> : <div className="w-1.5 h-1.5 bg-slate-600 rounded-full shrink-0" />}
                      <span>Ref: {m.threshold} {currentCampaign.unit.slice(0, 3)}</span>
                    </div>
                    <span className="block text-[7.5px] mt-0.5 text-slate-400 truncate">{m.bonus}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* REAL-TIME INTERACTIVE SAVINGS PROJECTOR */}
            <div className="bg-gradient-to-r from-emerald-950/40 via-teal-950/20 to-slate-950 border border-emerald-500/10 p-3.5 rounded-xl space-y-2" id="savings-projector-widget">
              <div className="flex justify-between items-center text-xxs font-mono">
                <span className="text-emerald-400 font-extrabold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
                  Dynamic Real-time ROI Calculator
                </span>
                <span className="bg-teal-900/40 px-2 py-0.5 border border-teal-500/20 rounded text-[9px] uppercase font-black tracking-widest text-teal-300">
                  Coop Projection
                </span>
              </div>

              <div className="pb-1.5 border-b border-emerald-900/20">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] text-slate-400">Select proposed units to pledge:</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setMyContributionUnits(u => Math.max(1, u - 1))}
                      className="w-5 h-5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded flex items-center justify-center font-bold text-slate-100 text-xs cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono text-xs font-black text-slate-100 bg-slate-900 px-3 py-0.5 border border-slate-800 rounded">{myContributionUnits} {currentCampaign.unit.toLowerCase().slice(0, -1)}s</span>
                    <button
                      onClick={() => setMyContributionUnits(u => Math.max(1, u + 1))}
                      className="w-5 h-5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded flex items-center justify-center font-bold text-slate-100 text-xs cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-2 text-center select-none font-sans">
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[9px] text-slate-500 block uppercase">Immediate Savings</span>
                  <span className="text-sm font-black font-mono text-emerald-400 block mt-1">R {statsCalculations.immediate.toLocaleString()}</span>
                  <span className="text-[8.5px] text-slate-400 block">on this order</span>
                </div>

                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[9px] text-slate-500 block uppercase">Annualized ROI</span>
                  <span className="text-sm font-black font-mono text-teal-400 block mt-1">R {statsCalculations.annualized.toLocaleString()}</span>
                  <span className="text-[8.5px] text-slate-400 block">based on velocity</span>
                </div>

                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[9px] text-slate-500 block uppercase">Aggregate ROI</span>
                  <span className="text-sm font-black font-mono text-amber-400 block mt-1">{statsCalculations.roi}% ROI</span>
                  <span className="text-[8.5px] text-slate-500 block">vs traditional buy</span>
                </div>
              </div>

              {/* SECTION FOOTNOTE ON REPUTATION ADVANCED CONDITIONS */}
              <div className="text-[9.5px] text-slate-400 font-sans leading-relaxed pt-1.5 border-t border-slate-900/60">
                Your current <strong>Reliability Rating (94)</strong> qualifies you for premium co-op credit triggers.
              </div>
            </div>

            {/* DISPATCH ACTION BAR */}
            <div className="border-t border-slate-900 pt-3 flex flex-col sm:flex-row justify-between items-center gap-3">
              <div className="text-xxs text-slate-400 leading-normal">
                {currentCampaign.currentLogged >= currentCampaign.totalTarget ? (
                  <span className="text-emerald-400 font-extrabold block">✓ Target completely achieved! Shared buying discount of {currentCampaign.discountRate}% is now active.</span>
                ) : (
                  <span>Need <strong>{currentCampaign.totalTarget - currentCampaign.currentLogged} {currentCampaign.unit}</strong> before carriage dispatch deadline tomorrow night to lock rates.</span>
                )}
              </div>

              <button
                onClick={() => onJoinCampaign(currentCampaign.id)}
                disabled={hasContributedMap[currentCampaign.id] || currentCampaign.currentLogged >= currentCampaign.totalTarget}
                className={`text-xxs font-extrabold py-2.5 px-4.5 rounded-xl transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                  hasContributedMap[currentCampaign.id]
                    ? 'bg-slate-900 text-slate-500 cursor-not-allowed border border-slate-800'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                {hasContributedMap[currentCampaign.id] ? 'Joined CO-OP ✓' : `Pledge ${myContributionUnits} ${currentCampaign.unit.slice(0,-1)}s & Join Pool`}
              </button>
            </div>
          </div>

          {/* SIDEBAR: GAMIFIED TRUST & REPUTATION SYSTEM */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between gap-4 font-sans justify-between min-h-[350px]">

            <div className="space-y-3">
              {/* Header Title with Flame emoji */}
              <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2">
                <Award className="w-4 h-4 text-amber-500" />
                <span className="text-[10px] text-orange-400 uppercase tracking-widest font-black block">
                  Reputation Ledger 🔥
                </span>
              </div>

              {/* USER TRUST SCORE SPECIFICATIONS */}
              <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 text-xxs font-bold">Your Trust DNA:</span>
                  <span className="text-amber-500 font-bold text-xxs">★ Excellent</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-2xl font-black text-rose-500 font-mono">94%</div>
                  <div className="flex-1">
                    <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                      <div className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full" style={{ width: '94%' }}></div>
                    </div>
                    <span className="text-[9px] text-slate-500">Fulfillment Rate: 100% verified</span>
                  </div>
                </div>

                <div className="flex gap-1 overflow-x-auto pt-1">
                  <span className="bg-rose-950/40 text-rose-400 text-[8px] font-bold px-1.5 py-0.5 rounded border border-rose-500/20 uppercase font-mono">early_adopter</span>
                  <span className="bg-indigo-950/40 text-indigo-400 text-[8px] font-bold px-1.5 py-0.5 rounded border border-indigo-500/20 uppercase font-mono">volume_king</span>
                  <span className="bg-emerald-950/40 text-emerald-400 text-[8px] font-bold px-1.5 py-0.5 rounded border border-emerald-500/20 uppercase font-mono">reliable</span>
                </div>
              </div>

              {/* FOMO LOCAL LEADERBOARDS */}
              <div className="space-y-1.5">
                <span className="text-[9px] uppercase tracking-wide text-slate-400 block font-bold font-mono">Gugulethu Co-op Leaderboard</span>

                <div className="space-y-1 text-[10px] font-sans">
                  <div className="flex justify-between items-center p-1.5 bg-slate-900/40 rounded border border-slate-900">
                    <span className="text-slate-300 font-bold">👑 1. Thoko's Food Stalls</span>
                    <span className="font-mono text-emerald-400 font-black">98★</span>
                  </div>
                  <div className="flex justify-between items-center p-1.5 bg-indigo-950/20 rounded border border-indigo-500/20">
                    <span className="text-indigo-300 font-black">⭐ 2. Gugulethu Spaza (You)</span>
                    <span className="font-mono text-indigo-300 font-black">94★</span>
                  </div>
                  <div className="flex justify-between items-center p-1.5 bg-slate-900/40 rounded border border-slate-900">
                    <span className="text-slate-400">👤 3. Granny's Hot Cafe</span>
                    <span className="font-mono text-slate-400 font-black">92★</span>
                  </div>
                </div>
              </div>
            </div>

            {/* COMPLIANCE VERIFICATION LINK */}
            <div className="pt-2 border-t border-slate-900 space-y-2">
              <p className="text-[9px] text-slate-500 leading-normal">
                Visible reputation creates direct accountability. Keep your fulfillment rate &gt;90% to avoid team suspension.
              </p>
              <button
                onClick={() => alert("Blockchain attestation isn't live yet -- there's no ledger integration behind this button. Fulfillment rate shown above is this session's illustrative data, not an audited record.")}
                className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg py-1.5 text-xxs font-mono font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                Verify Blockchain Attestation
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* 4. SMART MATCHING AI RECOMMENDATION MODULE */}
      <div className="bg-gradient-to-r from-indigo-950/40 to-slate-950 p-5 rounded-3xl border border-indigo-500/20 grid grid-cols-1 md:grid-cols-3 gap-4" id="ai-smart-matching">
        <div className="md:col-span-2 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 rounded-lg animate-pulse">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-black text-xs text-white uppercase tracking-wider block font-mono">Intelligent Order Matching Engine 🤖</span>
              <span className="text-xxs text-slate-400 block mt-0.5">Custom procurement algorithms optimizing township logistics velocities</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/65 text-xxs leading-relaxed font-sans text-slate-300">
            <strong>Why Stakeholders Can't Ignore:</strong> Our smart matches analyze past SMME buying velocities and suggest targeted pools before stocks fully deplete, reducing split carriage haulage fees up to 18%.
          </div>

          <div className="flex flex-wrap gap-4 text-xxs font-mono text-slate-400 pt-1">
            <span>• Analyze purchase patterns</span>
            <span>• Local proximity index</span>
            <span>• Spaza inventory level triggers</span>
            <span>• Seasonal demand analysis</span>
          </div>
        </div>

        {/* THE AI RECOMMENDATION SPECIFIC CARD */}
        <div className="bg-slate-950 border border-indigo-500/30 p-4 rounded-2xl flex flex-col justify-between gap-3 relative">
          <div className="absolute top-2 right-2 bg-indigo-500/20 text-indigo-300 text-[8.5px] font-black tracking-widest px-1.5 py-0.5 rounded uppercase font-mono">
            {recommendation.matchScore}% Match
          </div>

          <div className="space-y-1">
            <span className="text-[9px] uppercase font-bold text-slate-500 block">Best Pool Fit</span>
            <span className="font-black text-slate-100 block text-xs">{recommendation.item}</span>
            <p className="text-[9.5px] text-slate-400 leading-snug pt-1">{recommendation.reason}</p>
          </div>

          <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 grid grid-cols-2 gap-2 text-[10px] font-mono text-center">
            <div>
              <span className="text-slate-500 text-[9px] block uppercase">Suggested Pledge</span>
              <span className="font-extrabold text-slate-100">{recommendation.recommendedQuantity} Crates</span>
            </div>
            <div>
              <span className="text-slate-500 text-[9px] block uppercase">Est. Annual Savings</span>
              <span className="font-extrabold text-emerald-400">{recommendation.potentialSavings}</span>
            </div>
          </div>

          <button
            onClick={() => {
              setMyContributionUnits(recommendation.recommendedQuantity);
              setActiveCampaignId('c-maize');
              alert(`Pledge level adjusted to suggest ${recommendation.recommendedQuantity} units for Maize Pool!`);
            }}
            className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold rounded-lg text-xxs uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer shadow active:scale-95"
          >
            Accept Suggested Match
          </button>
        </div>
      </div>

      {/* 6. FINANCIAL FLEXIBILITY LAYER */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4" id="financial-flex-layer">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mt-1">
          <CreditCard className="w-5 h-5 text-indigo-400" />
          <div>
            <h3 className="font-extrabold text-slate-100 text-sm uppercase tracking-wide">Financial Flexibility Layer & Escrow Lock 💳</h3>
            <p className="text-xxs text-slate-400 font-sans mt-0.5">Adjust escrow release schedules and secure crop supplier insurance bounds</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Payment terms */}
          <div className="space-y-2 font-sans text-xs">
            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 font-mono block">1. Dynamic Preferred Payment Terms</span>
            <div className="space-y-2">
              <label className="flex items-center gap-2 p-2 bg-slate-950 border border-slate-800 rounded-xl cursor-not-allowed opacity-50 block">
                <input type="radio" name="payment-method" disabled className="text-indigo-500" />
                <div>
                  <span className="font-black text-slate-300 block text-[11px]">Prepayment (Standard)</span>
                  <span className="text-[9px] text-slate-500">100% deposit required at order closing</span>
                </div>
              </label>

              <label className={`flex items-center gap-2 p-2 border rounded-xl cursor-pointer block transition-all ${paymentTerm === 'preferred' ? 'bg-indigo-950/20 border-indigo-500' : 'bg-slate-950 border-slate-800'}`}>
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentTerm === 'preferred'}
                  onChange={() => setPaymentTerm('preferred')}
                  className="text-indigo-500"
                />
                <div>
                  <span className="font-black text-slate-200 block text-[11px] flex items-center gap-1.5">
                    14 Days Net Account
                    <span className="text-[8px] bg-indigo-500/20 text-indigo-300 font-bold px-1.5 rounded uppercase">reputation based</span>
                  </span>
                  <span className="text-[9px] text-slate-400">Available to traders with a Trust Score &gt;85 (You qualify!)</span>
                </div>
              </label>

              <label className={`flex items-center gap-2 p-2 border rounded-xl cursor-pointer block transition-all ${paymentTerm === 'special' ? 'bg-indigo-950/20 border-indigo-500' : 'bg-slate-950 border-slate-800'}`}>
                <input
                  type="radio"
                  name="payment-method"
                  checked={paymentTerm === 'special'}
                  onChange={() => setPaymentTerm('special')}
                  className="text-indigo-500"
                />
                <div>
                  <span className="font-black text-slate-200 block text-[11px] flex items-center gap-1.5">
                    0% Supplier Financing Invoice
                  </span>
                  <span className="text-[9px] text-slate-400">3-month installment plans pre-certified on Ward Captain guarantee</span>
                </div>
              </label>
            </div>
          </div>

          {/* Micro-insurance toggle */}
          <div className="space-y-2 font-sans text-xs">
            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 font-mono block">2. Micro-Insurance Layer Option</span>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-200">Crop/Supplier Indemnity Cover</span>
                <input
                  type="checkbox"
                  checked={isMicroInsured}
                  onChange={e => setIsMicroInsured(e.target.checked)}
                  className="w-4 h-4 text-emerald-500"
                />
              </div>

              <p className="text-[10px] text-slate-400 leading-normal font-sans">
                Adds a small **2% premium risk buffer** to your bulk cargo invoice. This covers 100% of losses if the supplier defaults, experiences logistics hijacking, or delays delivery past 48 hours.
              </p>

              <div className="flex justify-between font-mono text-[10.5px] border-t border-slate-900 pt-1.5">
                <span className="text-slate-500">Premium Cost:</span>
                <span className="text-emerald-400 font-bold">R {statsCalculations.insurancePrice} ZAR</span>
              </div>
            </div>
          </div>

          {/* Group Escrow and checkout overview */}
          <div className="space-y-2 font-sans text-xs">
            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 font-mono block">3. Escrow Settlement Ledger Logs</span>

            <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 space-y-1.5 font-mono text-[10px]">
              <div className="flex justify-between text-slate-500 border-b border-slate-900 pb-1">
                <span>Active Member ID:</span>
                <span>bz-gugulethu-trader</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 text-[10px]">Item Cost ({myContributionUnits} Pallet/Crate):</span>
                <span className="text-slate-300">R {Math.round(currentCampaign.unitCost * (1 - currentCampaign.discountRate/100)) * myContributionUnits}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Supplier Risk Insurance (2%):</span>
                <span className="text-slate-300">R {statsCalculations.insurancePrice}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Combined Escrow Holding:</span>
                <span className="text-indigo-400 font-bold">R {statsCalculations.finalCost}</span>
              </div>
              <div className="flex justify-between font-bold border-t border-slate-900 pt-1 text-[11px] text-slate-100">
                <span>Your Settlement Price:</span>
                <span className="text-emerald-400 text-xs">R {statsCalculations.finalCost}</span>
              </div>

              <div className="bg-indigo-950/20 text-indigo-300 p-1 px-2 rounded-md border border-indigo-500/20 text-[9px] mt-1 flex items-center gap-1 font-bold">
                <Lock className="w-3 h-3 text-indigo-400 shrink-0" />
                <span>Funds held securely in Municipal Escrow until dispatch contract signed ✓</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ACTIVE MERCHANTS AND MARKETPLACE SEARCH DIRECTORIES */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4 font-sans" id="supplier-directory-card">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mt-1">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-sky-400 animate-pulse" />
            <h3 className="font-extrabold text-slate-100 text-sm uppercase tracking-wide">Wholesale Merchant Directory</h3>
          </div>
          <span className="text-xxs text-sky-500 bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-full font-bold">
            Real-time Proximity Routing Enabled
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div
            onClick={() => setActiveSupplier('All')}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer text-center flex flex-col justify-center items-center gap-1 ${
              activeSupplier === 'All'
                ? 'bg-sky-950/40 border-sky-500 text-slate-100 font-extrabold shadow'
                : 'bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-5 h-5 text-indigo-400 mb-1" />
            <span className="font-black text-xs block">View All Wholesalers</span>
            <span className="text-[9px] text-slate-500">Aggregate catalogue rates ({localWholesalers.length} total)</span>
          </div>

          {localSuppliers.map(sup => (
            <div
              key={sup.id}
              onClick={() => setActiveSupplier(activeSupplier === sup.name ? 'All' : sup.name)}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                activeSupplier === sup.name
                  ? 'bg-sky-950/40 border-sky-500 text-slate-100 font-extrabold shadow'
                  : 'bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="font-extrabold text-slate-200 text-xs block leading-tight">{sup.name}</span>
                <span className="text-[10px] bg-sky-500/10 text-sky-400 font-mono px-1.5 py-0.5 rounded border border-sky-500/20 font-black">
                  ★ {sup.rating || '5.0'}
                </span>
              </div>
              <div className="space-y-1 mt-2 text-[10px] text-slate-300">
                <span className="flex items-center gap-1 text-[10px]">
                  <MapPin className="w-3 h-3 text-rose-500" />
                  Distance: {sup.distance}
                </span>
                <span className="flex items-center gap-1 text-[10px]">
                  <ShoppingBag className="w-3 h-3 text-sky-500" />
                  Min Order: R {sup.minOrder}
                </span>
                <span className="block italic text-slate-500 mt-1 pb-0.5">Delivery: {sup.deliveryTime}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* WHOLESALE STOCK CATALOGUE */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4 font-sans" id="wholesale-marketplace-items">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wide">Stock Purchasing Catalogue</h3>
          <span className="text-[10px] text-slate-400 uppercase font-mono bg-slate-950 px-2 py-0.5 border border-slate-800 rounded">
            Filtered: {activeSupplier === 'All' ? 'Full Catalog' : activeSupplier}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredWholesale.map(item => (
            <div key={item.id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl hover:border-slate-800 transition-all flex flex-col justify-between gap-3 shadow-lg">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="font-bold text-slate-100 text-xs block leading-snug">{item.item}</span>
                  <span className="text-[10px] text-slate-400 block mt-1">Supplier: <strong>{item.supplier}</strong></span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-black text-sm text-sky-500 block">R {item.price}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">{item.packSize || 'Bulk Box'}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-900 gap-2 font-mono">
                <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 border border-emerald-500/20 rounded-full font-black uppercase">
                  Markup Potential: ~{( ( (item.costPerUnit * 1.25) / item.costPerUnit * 100 ) - 100 ).toFixed(0)}%
                </span>

                <button
                  onClick={() => onAddToCart(item)}
                  className="bg-blue-600 hover:bg-blue-600 text-white font-extrabold py-1.5 px-3 rounded-lg text-xxs transition-all flex items-center gap-1 active:scale-95 shadow cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Procure Item
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* COOPERATIVE BULLETIN & SHARED BOARD */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4 font-sans animate-fade-in" id="cooperative-bulletin-board">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wide">Cooperative Bulletin & Shared Board 📢</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Connect and coordinate delivery logistics directly with neighboring spaza owners</p>
            </div>
          </div>
          <StatusBadge tone="info" size="sm" label={`${bulletinMessages.length} Active Posts`} />
        </div>

        {/* Form to submit a new message */}
        <form onSubmit={onPostBulletin} className="space-y-2 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
          <span className="text-[10px] font-mono font-bold text-slate-400 block uppercase">Post a Message / Logistics Request</span>
          <div className="flex gap-2">
            <input
              type="text"
              value={newBulletinText}
              onChange={e => setNewBulletinText(e.target.value)}
              placeholder="e.g. Sourcing cooking oil case NY 115, anyone want to share transport fuel cost?"
              className="flex-1 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-xl text-xxs uppercase tracking-wider font-extrabold transition-all active:scale-95 cursor-pointer shadow"
            >
              Post Board
            </button>
          </div>
        </form>

        {/* List of bulletin posts */}
        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
          {bulletinMessages.map(msg => (
            <div key={msg.id} className="p-3 bg-slate-950 border border-slate-800/60 rounded-2xl flex items-start gap-3 transition-all hover:bg-slate-950/80">
              <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-sm shrink-0 shadow">
                {msg.avatar}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <div>
                    <span className="font-bold text-slate-200">{msg.author}</span>
                    <span className="text-slate-500 mx-1.5">•</span>
                    <span className="text-indigo-400">{msg.location}</span>
                  </div>
                  <span className="text-slate-500">{msg.time}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">{msg.content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
