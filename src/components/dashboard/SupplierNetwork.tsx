// src/components/dashboard/SupplierNetwork.tsx

import React, { useState, useEffect } from 'react';
import {
  Users,
  Truck,
  ShoppingCart,
  Award,
  Coins,
  AlertCircle
} from 'lucide-react';
import { Supplier, WholesaleItem } from '../../types';
import { PoolsTab, Campaign, SavingsCalculation } from './supplier-network/PoolsTab';
import { ImpactTab } from './supplier-network/ImpactTab';
import { SupplierTab } from './supplier-network/SupplierTab';
import { LogisticsTab } from './supplier-network/LogisticsTab';

interface SupplierNetworkProps {
  suppliers: Supplier[];
  wholesalers: WholesaleItem[];
  onAddToCart: (item: WholesaleItem) => void;
  cartCount: number;
  onOnboardSupplier?: (supplier: Supplier, items: WholesaleItem[]) => void;
}

// This component used to be 2039 lines with all four procurement tabs
// (pools, impact, supplier, logistics) inlined -- flagged in the
// duplication/size audit as too large to navigate or review safely.
// Split into src/components/dashboard/supplier-network/ (one file per
// tab), all pure presentation; every bit of state and every handler
// stays here, the only place that owns it. Every pool, leaderboard, GPS
// tracker, and macro stat in this module is illustrative/session-local
// (see the disclosure banner below) -- nothing here talks to Supabase.
export default function SupplierNetwork({
  suppliers: propSuppliers,
  wholesalers: propWholesalers,
  onAddToCart,
  cartCount,
  onOnboardSupplier
}: SupplierNetworkProps) {
  // Navigation inside Supplier Network
  const [procureTab, setProcureTab] = useState<'pools' | 'impact' | 'supplier' | 'logistics'>('pools');

  // Local clones of directory states so they instantly append on onboarding
  const [localSuppliers, setLocalSuppliers] = useState<Supplier[]>(propSuppliers);
  const [localWholesalers, setLocalWholesalers] = useState<WholesaleItem[]>(propWholesalers);
  const [activeSupplier, setActiveSupplier] = useState<string>('All');

  // Countdown clock -- this used to be a free-running `timeLeft` state that
  // ticked down and then silently looped back to "24h left" forever,
  // regardless of which campaign was selected or its real `expiresAt`, so a
  // pool that should have closed kept claiming it was always about to
  // close. Now it's derived each tick from the selected campaign's own
  // `expiresAt`, and an expired pool honestly says so instead of resetting.
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync prop changes if they occur
  useEffect(() => {
    setLocalSuppliers(propSuppliers);
  }, [propSuppliers]);

  useEffect(() => {
    setLocalWholesalers(propWholesalers);
  }, [propWholesalers]);

  // Multiple Cooperative Pools
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: 'c-maize',
      item: 'Maize Meal 10kg',
      supplier: 'Kasi Bulk Traders',
      totalTarget: 10,
      currentLogged: 7,
      contributorCount: 4,
      unitCost: 142,
      discountRate: 35,
      unit: 'Pallets',
      expiresAt: new Date(Date.now() + 14 * 3600000), // 14 hours left
      earlyBirdBonus: { firstXParticipants: 5, additionalDiscount: 3, claimedBy: 4 },
      tieredMilestones: [
        { threshold: 5, bonus: 'Free Delivery Unlocked', unlocked: true },
        { threshold: 8, bonus: 'Extra 5% Discount Bracket', unlocked: false },
        { threshold: 10, bonus: 'Max 35% Wholesale Rate Active', unlocked: false }
      ],
      contributors: [
        { name: "Mabuza Tuckshop", qty: 2, trust: 96, location: "Gugulethu Sect 3" },
        { name: "Mitchel's Bread Box", qty: 3, trust: 78, location: "Nyanga East" },
        { name: "Sipho's Corner Market", qty: 1, trust: 88, location: "Philippi Plaza" },
        { name: "Zanele Kasi Store", qty: 1, trust: 92, location: "Gugulethu Sect 5" }
      ]
    },
    {
      id: 'c-bread',
      item: 'White Bread (Crate of 10)',
      supplier: 'Township Wholesale Ltd',
      totalTarget: 15,
      currentLogged: 12,
      contributorCount: 5,
      unitCost: 135,
      discountRate: 22,
      unit: 'Crates',
      expiresAt: new Date(Date.now() + 18 * 3600000),
      earlyBirdBonus: { firstXParticipants: 8, additionalDiscount: 2, claimedBy: 6 },
      tieredMilestones: [
        { threshold: 6, bonus: 'Free Delivery Unlocked', unlocked: true },
        { threshold: 10, bonus: 'R5 Cash Reward per Crate', unlocked: true },
        { threshold: 15, bonus: '22% Cap Secured', unlocked: false }
      ],
      contributors: [
        { name: "Granny's Hot Cafe", qty: 4, trust: 92, location: "Khayelitsha Site C" },
        { name: "Gugulethu Spaza Traders", qty: 3, trust: 94, location: "Gugulethu Park" },
        { name: "Nyanga Fresh Goods", qty: 2, trust: 85, location: "Nyanga Junction" },
        { name: "Zwelitsha Kiosk", qty: 2, trust: 81, location: "Zwelitsha" },
        { name: "Kasi Mini Veggies", qty: 1, trust: 90, location: "Heideveld" }
      ]
    },
    {
      id: 'c-oil',
      item: 'Cooking Oil 2L (Box of 6)',
      supplier: 'Township Wholesale Ltd',
      totalTarget: 8,
      currentLogged: 5,
      contributorCount: 3,
      unitCost: 348,
      discountRate: 28,
      unit: 'Boxes',
      expiresAt: new Date(Date.now() + 5 * 3600000), // 5 hours left
      earlyBirdBonus: { firstXParticipants: 4, additionalDiscount: 5, claimedBy: 3 },
      tieredMilestones: [
        { threshold: 3, bonus: 'Standard Rate Match', unlocked: true },
        { threshold: 6, bonus: 'No Logistics Levy', unlocked: false },
        { threshold: 8, bonus: '28% Discount Floor Locked', unlocked: false }
      ],
      contributors: [
        { name: "Thoko's Food Stalls", qty: 2, trust: 98, location: "Gugulethu Mall" },
        { name: "Vuka Eatery", qty: 2, trust: 75, location: "Langa High" },
        { name: "Lwandle Spaza", qty: 1, trust: 91, location: "Lwandle" }
      ]
    }
  ]);

  const [activeCampaignId, setActiveCampaignId] = useState<string>('c-maize');
  const [hasContributedMap, setHasContributedMap] = useState<Record<string, boolean>>({});

  // Savings Interactive Calculation
  const [myContributionUnits, setMyContributionUnits] = useState<number>(2);

  // Financial Options State
  const [isMicroInsured, setIsMicroInsured] = useState<boolean>(true);
  const [paymentTerm, setPaymentTerm] = useState<'standard' | 'preferred' | 'special'>('preferred');

  // Interactive Live Tracker state
  const [isTrackingLive, setIsTrackingLive] = useState<boolean>(false);
  const [gpsProgress, setGpsProgress] = useState<number>(35);
  const [splitDistKm, setSplitDistKm] = useState<number>(4.2);

  // Live activity notifications
  const [notifications, setNotifications] = useState<string[]>([
    "Just now — Mama's Bakery joined the flour pool (R 12,000)",
    "3 minutes ago — Sipho's Corner unlocked Free Delivery for the Maize Pool",
    "15 minutes ago — Heideveld Co-op secured 'volume_king' Tier Star"
  ]);

  // Form states for creating a custom campaign pool
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [newCampaignItem, setNewCampaignItem] = useState('');
  const [newCampaignWholesaler, setNewCampaignWholesaler] = useState('Kasi Bulk Traders');
  const [newCampaignTarget, setNewCampaignTarget] = useState(10);
  const [newCampaignCost, setNewCampaignCost] = useState(250);
  const [newCampaignDiscount, setNewCampaignDiscount] = useState(20);

  // Supplier Onboarding Wizard States
  const [isOnboardingSupplier, setIsOnboardingSupplier] = useState(false);
  const [onboardStep, setOnboardStep] = useState<1 | 2 | 3>(1);
  const [subName, setSubName] = useState('');
  const [subDistance, setSubDistance] = useState('3.5');
  const [subMinOrder, setSubMinOrder] = useState('500');
  const [subSLA, setSubSLA] = useState('Same day delivery');
  const [subTier, setSubTier] = useState<'bronze' | 'silver' | 'gold'>('silver');
  const [subItemName, setSubItemName] = useState('');
  const [subItemPrice, setSubItemPrice] = useState('180');
  const [subItemPack, setSubItemPack] = useState('Box of 12');
  const [subItemCat, setSubItemCat] = useState('Essential');

  // Automated Negotiation Simulator state
  const [negoSavings, setNegoSavings] = useState<number>(15);
  const [negoVolume, setNegoVolume] = useState<number>(95000);
  const [negoStatus, setNegoStatus] = useState<'idle' | 'running' | 'success'>('idle');

  // Referral states
  const [referralCount] = useState<number>(0);
  const [referralCode] = useState<string>('KASI-REPUTATION-85');
  const [copiedReferral, setCopiedReferral] = useState<boolean>(false);

  // Cooperative Bulletin Board state
  const [bulletinMessages, setBulletinMessages] = useState<any[]>([
    { id: 1, author: "Thoko's Food Stalls", avatar: "👑", location: "Gugulethu NY 115", content: "Sourcing maize meal from a bulk wholesaler. If anyone wants to join my pallet share, I have extra storage space in NY 115! Let's split.", time: "2 mins ago" },
    { id: 2, author: "Granny's Hot Cafe", avatar: "👤", location: "Heideveld Zone 3", content: "NY 108 spazas, let's group order cooking oil. We only need 4 more cases to lock the 28% discount floor! Who's in?", time: "15 mins ago" },
    { id: 3, author: "Lindiwe Dube", avatar: "🛍️", location: "Dube Grocery Mart", content: "Anyone heading to the depot tomorrow? I need to carry 5 bags of sugar but don't have a bakkie. Happy to split fuel costs.", time: "1 hour ago" }
  ]);
  const [newBulletinText, setNewBulletinText] = useState("");

  const handlePostBulletin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBulletinText.trim()) return;
    const newMessage = {
      id: Date.now(),
      author: "Gugulethu Spaza (You)",
      avatar: "⭐",
      location: "Gugulethu Park",
      content: newBulletinText,
      time: "Just now"
    };
    setBulletinMessages(prev => [newMessage, ...prev]);
    setNewBulletinText("");
  };

  // Simulated Payment Portal parameters
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCVV, setCardCVV] = useState('339');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Map progress timer
  useEffect(() => {
    let gpsInterval: NodeJS.Timeout;
    if (isTrackingLive) {
      gpsInterval = setInterval(() => {
        setGpsProgress(p => (p >= 100 ? 15 : p + 5));
      }, 2000);
    }
    return () => clearInterval(gpsInterval);
  }, [isTrackingLive]);

  const currentCampaign = campaigns.find(c => c.id === activeCampaignId) || campaigns[0];
  const msRemaining = currentCampaign.expiresAt.getTime() - nowTick;
  const poolExpired = msRemaining <= 0;
  const timeLeft = {
    hours: Math.max(0, Math.floor(msRemaining / 3600000)),
    minutes: Math.max(0, Math.floor((msRemaining % 3600000) / 60000)),
    seconds: Math.max(0, Math.floor((msRemaining % 60000) / 1000))
  };

  const handleJoinCampaign = (campaignId: string) => {
    if (hasContributedMap[campaignId]) return;

    setCampaigns(prev => prev.map(c => {
      if (c.id === campaignId) {
        const withMyQty = c.currentLogged + myContributionUnits;
        const reachedTarget = withMyQty >= c.totalTarget;

        // Update milestones
        const updatedMilestones = c.tieredMilestones.map(m => {
          if (withMyQty >= m.threshold) {
            return { ...m, unlocked: true };
          }
          return m;
        });

        return {
          ...c,
          currentLogged: Math.min(c.totalTarget * 1.5, withMyQty),
          contributorCount: c.contributorCount + 1,
          tieredMilestones: updatedMilestones,
          contributors: [
            { name: "Gugulethu Spaza Traders (You)", qty: myContributionUnits, trust: 94, location: "Gugulethu Park" },
            ...c.contributors
          ]
        };
      }
      return c;
    }));

    setHasContributedMap(prev => ({ ...prev, [campaignId]: true }));

    // Add activity toast
    setNotifications(prev => [
      `Just now — Gugulethu Spaza Traders (You) pooled ${myContributionUnits} units to ${currentCampaign.item}!`,
      ...prev.slice(0, 2)
    ]);
  };

  const handleCreateCampaignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaignItem.trim()) return;

    const newCamp: Campaign = {
      id: `camp-${Date.now()}`,
      item: newCampaignItem,
      supplier: newCampaignWholesaler,
      totalTarget: Number(newCampaignTarget),
      currentLogged: 1,
      contributorCount: 1,
      unitCost: Number(newCampaignCost),
      discountRate: Number(newCampaignDiscount),
      unit: 'Units',
      expiresAt: new Date(Date.now() + 24 * 3600000),
      earlyBirdBonus: { firstXParticipants: 3, additionalDiscount: 2, claimedBy: 1 },
      tieredMilestones: [
        { threshold: Math.round(newCampaignTarget * 0.4), bonus: 'Direct Transport Cap', unlocked: false },
        { threshold: newCampaignTarget, bonus: `${newCampaignDiscount}% Discount Fully Unlocked`, unlocked: false }
      ],
      contributors: [
        { name: "Gugulethu Spaza Traders (Creator)", qty: 1, trust: 94, location: "Gugulethu Park" }
      ]
    };

    setCampaigns(prev => [...prev, newCamp]);
    setActiveCampaignId(newCamp.id);
    setIsCreatingCampaign(false);
    setNewCampaignItem('');

    setNotifications(prev => [
      `New Pool Draft Launched — "${newCampaignItem}" now accepting co-op members!`,
      ...prev.slice(0, 2)
    ]);
  };

  const handleOnboardSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subItemName.trim()) return;
    setOnboardStep(2);
  };

  const TIER_PRICE: Record<'bronze' | 'silver' | 'gold', number> = { bronze: 4500, silver: 9500, gold: 16000 };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessingPayment(true);

    setTimeout(() => {
      setIsProcessingPayment(false);

      const supplierId = `sup-${Date.now()}`;
      const newSupplier: Supplier = {
        id: supplierId,
        name: subName,
        distance: `${subDistance} km`,
        minOrder: Number(subMinOrder),
        deliveryTime: subSLA,
        rating: 5.0
      };

      const newItem: WholesaleItem = {
        id: `wholes-item-${Date.now()}`,
        item: `${subItemName} (${subItemPack})`,
        supplier: subName,
        price: Number(subItemPrice),
        costPerUnit: Math.round(Number(subItemPrice) / (subItemPack.includes('12') ? 12 : subItemPack.includes('10') ? 10 : subItemPack.includes('6') ? 6 : 5)),
        category: subItemCat,
        packSize: subItemPack
      };

      setLocalSuppliers(prev => [newSupplier, ...prev]);
      setLocalWholesalers(prev => [newItem, ...prev]);

      if (onOnboardSupplier) {
        onOnboardSupplier(newSupplier, [newItem]);
      }

      setOnboardStep(3);
    }, 1500);
  };

  // Automated Negotiation Engine execution
  const runNegotiator = () => {
    setNegoStatus('running');
    setTimeout(() => {
      setNegoStatus('success');
      setNegoSavings(24); // Upgraded savings rate to 24% after renegotiation script
      setNegoVolume(120000);

      setNotifications(prev => [
        `🤖 Automated Negotiator Secured: Rate renegotiated successfully. Supplier accepted - R120,000 committed.`,
        ...prev.slice(0, 2)
      ]);
    }, 2000);
  };

  const handleCreateFlashSale = () => {
    const itemInput = (document.getElementById('flash-item') as HTMLInputElement)?.value;
    const discInput = (document.getElementById('flash-discount') as HTMLInputElement)?.value;
    const limInput = (document.getElementById('flash-limit') as HTMLInputElement)?.value;
    if (!itemInput) {
      alert("Please type a product name.");
      return;
    }

    const freshPool: Campaign = {
      id: `flash-${Date.now()}`,
      item: `⚡ FLASH: ${itemInput}`,
      supplier: 'Cape Town Wholesale Inc',
      totalTarget: Number(limInput) || 10,
      currentLogged: 1,
      contributorCount: 1,
      unitCost: 190,
      discountRate: Number(discInput) || 25,
      unit: 'Crates',
      expiresAt: new Date(Date.now() + 24 * 3600000),
      earlyBirdBonus: { firstXParticipants: 3, additionalDiscount: 5, claimedBy: 1 },
      tieredMilestones: [
        { threshold: 5, bonus: 'Free Delivery', unlocked: false }
      ],
      contributors: [
        { name: 'Direct Flash Originator', qty: 1, trust: 99, location: 'Central' }
      ]
    };

    setCampaigns(prev => [freshPool, ...prev]);
    setActiveCampaignId(freshPool.id);
    setProcureTab('pools');
    alert(`Flash Sale Created! Let's check out the active pools list.`);
  };

  // Calculations for savings
  const calculateSavingsAndROI = (order: Campaign, contributionQtyState: number): SavingsCalculation => {
    const defaultCost = order.unitCost * contributionQtyState;
    const pooledUnitCost = Math.round(order.unitCost * (1 - order.discountRate / 100));
    const pooledCost = pooledUnitCost * contributionQtyState;
    const immediateSavings = defaultCost - pooledCost;
    const annualizedSavings = immediateSavings * 12;
    const roiFactor = ((order.discountRate / 85) * 100).toFixed(1);

    // Include 2% premium insurance check if checked
    const insurancePrem = isMicroInsured ? Math.round(pooledCost * 0.02) : 0;
    const totalOrderCost = pooledCost + insurancePrem;

    return {
      immediate: immediateSavings,
      annualized: annualizedSavings,
      roi: roiFactor,
      insurancePrice: insurancePrem,
      finalCost: totalOrderCost
    };
  };

  const statsCalculations = calculateSavingsAndROI(currentCampaign, myContributionUnits);

  const filteredWholesale = activeSupplier === 'All'
    ? localWholesalers
    : localWholesalers.filter(x => x.supplier === activeSupplier);

  return (
    <div className="space-y-6" id="supplier-network-workspace">

      {/* HONEST DISCLOSURE: every pool, leaderboard, GPS tracker, and macro
          stat below lives only in this component's local state. Nothing
          here is persisted, linked to real suppliers, or wired to a real
          payment/escrow/logistics provider -- it previously presented all
          of this as live platform data with no indication otherwise. */}
      <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 p-3 rounded-2xl flex items-start gap-2.5 text-xxs" id="supplier-network-disclosure">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Interactive Preview:</strong> The co-op pools, contributions, leaderboard, trust scores, savings figures, live activity feed, GPS tracker, and macro-economic stats in this module are illustrative and session-local. They reset on reload, are not saved to your account, and are not connected to real suppliers, payments, escrow, or logistics providers.
        </p>
      </div>

      {/* SOCIAL LIVE TICKER BAR */}
      <div className="bg-slate-950 border border-indigo-900 p-3 rounded-2xl flex items-center justify-between text-xxs gap-4 overflow-hidden relative" id="live-proof-bar">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></div>
          <span className="font-extrabold uppercase text-slate-400 font-mono tracking-wider">Live Activity Feed:</span>
        </div>
        <div className="flex-1 overflow-hidden h-4 relative">
          <p className="text-slate-300 font-mono animate-pulse absolute left-0 truncate w-full">
            "{notifications[0]}"
          </p>
        </div>
      </div>

      {/* PROCUIREMENT CENTRAL SUB-TAB SWITCHER */}
      <div className="flex gap-2 border-b border-slate-800 pb-1 overflow-x-auto scrollbar-none" id="procure-subtab-switcher">
        <button
          onClick={() => setProcureTab('pools')}
          className={`flex items-center gap-1.5 py-1.5 px-4 rounded-xl text-xxs uppercase tracking-wider font-extrabold border transition-all ${
            procureTab === 'pools'
              ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-blue-500 shadow-md shadow-blue-500/10'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShoppingCart className="w-4 h-4 text-blue-400" />
          Co-op Pools & Group Purchasing
        </button>

        <button
          onClick={() => setProcureTab('impact')}
          className={`flex items-center gap-1.5 py-1.5 px-4 rounded-xl text-xxs uppercase tracking-wider font-extrabold border transition-all ${
            procureTab === 'impact'
              ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-indigo-500 shadow-md shadow-indigo-500/10'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Coins className="w-4 h-4 text-amber-400" />
          My Impact & Referrals
        </button>

        <button
          onClick={() => setProcureTab('supplier')}
          className={`flex items-center gap-1.5 py-1.5 px-4 rounded-xl text-xxs uppercase tracking-wider font-extrabold border transition-all ${
            procureTab === 'supplier'
              ? 'bg-gradient-to-r from-emerald-700 to-teal-700 text-white border-emerald-500 shadow-md shadow-emerald-500/10'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-400" />
          Supplier Terminal
        </button>

        <button
          onClick={() => setProcureTab('logistics')}
          className={`flex items-center gap-1.5 py-1.5 px-4 rounded-xl text-xxs uppercase tracking-wider font-extrabold border transition-all ${
            procureTab === 'logistics'
              ? 'bg-gradient-to-r from-slate-800 to-slate-900 border-indigo-500/30 text-indigo-300 shadow-md'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Truck className="w-4 h-4 text-sky-400 animate-pulse" />
          Logistics Control Room
        </button>
      </div>

      {procureTab === 'pools' && (
        <PoolsTab
          campaigns={campaigns}
          activeCampaignId={activeCampaignId}
          setActiveCampaignId={setActiveCampaignId}
          hasContributedMap={hasContributedMap}
          myContributionUnits={myContributionUnits}
          setMyContributionUnits={setMyContributionUnits}
          currentCampaign={currentCampaign}
          poolExpired={poolExpired}
          timeLeft={timeLeft}
          statsCalculations={statsCalculations}
          onJoinCampaign={handleJoinCampaign}
          isCreatingCampaign={isCreatingCampaign}
          setIsCreatingCampaign={setIsCreatingCampaign}
          newCampaignItem={newCampaignItem}
          setNewCampaignItem={setNewCampaignItem}
          newCampaignWholesaler={newCampaignWholesaler}
          setNewCampaignWholesaler={setNewCampaignWholesaler}
          newCampaignTarget={newCampaignTarget}
          setNewCampaignTarget={setNewCampaignTarget}
          newCampaignCost={newCampaignCost}
          setNewCampaignCost={setNewCampaignCost}
          onCreateCampaignSubmit={handleCreateCampaignSubmit}
          localSuppliers={localSuppliers}
          localWholesalers={localWholesalers}
          filteredWholesale={filteredWholesale}
          activeSupplier={activeSupplier}
          setActiveSupplier={setActiveSupplier}
          onAddToCart={onAddToCart}
          isMicroInsured={isMicroInsured}
          setIsMicroInsured={setIsMicroInsured}
          paymentTerm={paymentTerm}
          setPaymentTerm={setPaymentTerm}
          bulletinMessages={bulletinMessages}
          newBulletinText={newBulletinText}
          setNewBulletinText={setNewBulletinText}
          onPostBulletin={handlePostBulletin}
        />
      )}

      {procureTab === 'impact' && (
        <ImpactTab
          referralCode={referralCode}
          referralCount={referralCount}
          copiedReferral={copiedReferral}
          setCopiedReferral={setCopiedReferral}
        />
      )}

      {procureTab === 'supplier' && (
        <SupplierTab
          isOnboardingSupplier={isOnboardingSupplier}
          setIsOnboardingSupplier={setIsOnboardingSupplier}
          onboardStep={onboardStep}
          setOnboardStep={setOnboardStep}
          subName={subName}
          setSubName={setSubName}
          subDistance={subDistance}
          setSubDistance={setSubDistance}
          subMinOrder={subMinOrder}
          setSubMinOrder={setSubMinOrder}
          subSLA={subSLA}
          setSubSLA={setSubSLA}
          subTier={subTier}
          setSubTier={setSubTier}
          subItemName={subItemName}
          setSubItemName={setSubItemName}
          subItemPrice={subItemPrice}
          setSubItemPrice={setSubItemPrice}
          subItemPack={subItemPack}
          setSubItemPack={setSubItemPack}
          isProcessingPayment={isProcessingPayment}
          cardHolder={cardHolder}
          setCardHolder={setCardHolder}
          cardNumber={cardNumber}
          setCardNumber={setCardNumber}
          cardExpiry={cardExpiry}
          setCardExpiry={setCardExpiry}
          cardCVV={cardCVV}
          setCardCVV={setCardCVV}
          onOnboardSupplierSubmit={handleOnboardSupplierSubmit}
          onPaymentSubmit={handlePaymentSubmit}
          negoSavings={negoSavings}
          negoVolume={negoVolume}
          negoStatus={negoStatus}
          onRunNegotiator={runNegotiator}
          onCreateFlashSale={handleCreateFlashSale}
        />
      )}

      {procureTab === 'logistics' && (
        <LogisticsTab
          splitDistKm={splitDistKm}
          setSplitDistKm={setSplitDistKm}
          isTrackingLive={isTrackingLive}
          setIsTrackingLive={setIsTrackingLive}
          gpsProgress={gpsProgress}
          setGpsProgress={setGpsProgress}
        />
      )}

    </div>
  );
}
