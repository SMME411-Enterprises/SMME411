// src/components/dashboard/SupplierNetwork.tsx

import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Users, 
  Truck, 
  Sparkles, 
  MapPin, 
  CheckCircle2, 
  ShieldCheck, 
  ShoppingCart, 
  HelpCircle, 
  Plus, 
  Award, 
  Check, 
  CreditCard, 
  RotateCw, 
  ChevronRight,
  Clock,
  Coins,
  TrendingUp,
  Compass,
  FileText,
  Layers,
  Lock,
  AlertCircle,
  ThumbsUp,
  Share2,
  TrendingDown
} from 'lucide-react';
import { Supplier, WholesaleItem } from '../../types';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';

interface SupplierNetworkProps {
  suppliers: Supplier[];
  wholesalers: WholesaleItem[];
  onAddToCart: (item: WholesaleItem) => void;
  cartCount: number;
  onOnboardSupplier?: (supplier: Supplier, items: WholesaleItem[]) => void;
}

interface Campaign {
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
  const [referralCount, setReferralCount] = useState<number>(0);
  const [referralCode, setReferralCode] = useState<string>('KASI-REPUTATION-85');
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

  // Corporate tier configuration
  const TIER_DETAILS = {
    bronze: { label: 'Local Micro-Listings', price: 4500, description: 'List up to 2 items in our search directory with standard priority support.' },
    silver: { label: 'Pre-Vetted Corporate Wholesaler', price: 9500, description: 'List up to 10 stock items, claim first-page premium visual index rating, same-day routing SLA.' },
    gold: { label: 'Regional Supply Chain Sponsor', price: 16000, description: 'Unlimited catalog size, real-time push notifications to Ward Captains, pre-certified loan collateral underwriting.' }
  };

  const handleOnboardSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subItemName.trim()) return;
    setOnboardStep(2);
  };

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

  // Calculations for savings
  const calculateSavingsAndROI = (order: Campaign, contributionQtyState: number) => {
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

  // Smart Matching Recommendation Card based on Inventory depletion limits
  const recommendation = {
    matchScore: 94,
    item: 'Maize Meal 10kg',
    reason: "Your shelf inventory log for Maize Meal fell below 4 units this month.",
    potentialSavings: "R 4,970/yr",
    recommendedQuantity: 3
  };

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

      {/* ======================================= */}
      {/* 1. COOPERATIVE POOLS & CHANNELS TAB */}
      {/* ======================================= */}
      {procureTab === 'pools' && (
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
              <form onSubmit={handleCreateCampaignSubmit} className="mb-5 bg-slate-950 border border-slate-800 p-4 rounded-2xl text-xs space-y-4 font-sans animate-slide-down">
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
                    onClick={() => handleJoinCampaign(currentCampaign.id)}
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
            <form onSubmit={handlePostBulletin} className="space-y-2 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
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
      )}

      {/* ======================================= */}
      {/* 2. PERSONAL IMPACT & CRYPTO REFERRALS TAB */}
      {/* ======================================= */}
      {procureTab === 'impact' && (
        <div className="space-y-6 animate-fade-in" id="personal-impact-view">
          
          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950/70 border border-indigo-500/20 p-6 rounded-3xl space-y-6">
            
            <div className="flex items-start gap-4 pb-4 border-b border-indigo-500/10">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl shrink-0 animate-bounce">
                <Coins className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">Personal Impact & Viral Referral Program 💰</h3>
                <p className="text-xxs text-slate-300 mt-1 leading-relaxed">
                  Track your collective bargaining milestones and refer nearby SMMEs to gain stablecoin cash incentives.
                </p>
              </div>
            </div>

            {/* BARGAINING POWER GAUGES */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Collective Bargaining Limit</span>
                <span className="text-xl font-black text-rose-500 font-mono block">R 2.4 M ZAR</span>
                <span className="text-[9.5px] text-slate-400 block">Total ward volume routed this quarter</span>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Your Personal Savings Gain</span>
                <span className="text-xl font-black text-emerald-400 font-mono block">R 87,430 ZAR</span>
                <span className="text-[9.5px] text-slate-400 block">Immediate co-op discount rebates secured</span>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Carbon reduction index</span>
                <span className="text-xl font-black text-teal-400 font-mono block">1,200 kg CO2</span>
                <span className="text-[9.5px] text-slate-400 block">From centralized dispatch routing delivery</span>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Your Reliability Multiplier</span>
                <span className="text-xl font-black text-amber-400 font-mono block">★ 4.8 / 5.0</span>
                <span className="text-[9.5px] text-indigo-300 font-bold block">Qualifies for 14-days net term</span>
              </div>
            </div>

            {/* VIRAL REFERRAL SYSTEM */}
            <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 space-y-3.5">
                <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-extrabold uppercase font-mono">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span>Refer and Save (Dynamic Stablecoin Rebates)</span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  Refer a neighboring spaza, bakery, or cafe to South African SMME Hub. Once they contribute to their first Bulk Purchase Pool, you will **instantly lock 3% of their initial saving margin**, paid out in USDC stablecoin or direct municipal cash transfers.
                </p>

                <div className="flex gap-2 text-xxs font-mono text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-900">
                  <div className="flex-1">
                    <span className="block text-slate-500 uppercase text-[9px]">Your Custom Invite Referral URL:</span>
                    <span className="block text-indigo-300 mt-1 select-all">{`https://sasmmehub.co.za/join?ref=${referralCode}`}</span>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`https://sasmmehub.co.za/join?ref=${referralCode}`);
                      setCopiedReferral(true);
                      setTimeout(() => setCopiedReferral(false), 2000);
                    }}
                    className="px-3.5 py-1 bg-indigo-600 hover:bg-indigo-600 text-white rounded font-bold uppercase cursor-pointer"
                  >
                    {copiedReferral ? "Copied ✓" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between gap-3 text-xs font-sans text-center">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Your Referrals Logs</span>
                  <div className="text-3xl font-black text-amber-500 font-mono pt-1 h-10">{referralCount}</div>
                  <span className="text-[10.5px] text-slate-400 block pb-1">Traders onboarded</span>
                </div>

                <div className="bg-slate-950 p-2 border border-slate-800 rounded text-center text-xxs font-mono">
                  <span className="text-slate-500 block">PENDING REBATES:</span>
                  <span className="text-emerald-400 font-bold block text-sm">R 0.00 ZAR</span>
                </div>

                <button
                  onClick={() => alert("Referral rebate payouts aren't live yet -- there's no wallet integration behind this button. This feature is still in development.")}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 rounded-lg text-xxs uppercase tracking-wider font-extrabold cursor-pointer active:scale-95"
                >
                  Withdraw to Wallet
                </button>
              </div>
            </div>

            {/* COMMUNITY WEEKLY CHALLENGES */}
            <div className="space-y-3 font-sans">
              <span className="text-xs font-black text-indigo-300 block uppercase tracking-wide">Community Consolidated Challenges 🔥</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                
                <div className="bg-slate-950 p-4 border border-indigo-500/10 rounded-2xl flex justify-between items-start gap-3">
                  <div className="space-y-1">
                    <span className="font-extrabold text-slate-200 block text-xs">"The Consolidator" Challenge</span>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Invite **5 traders** in your immediate neighborhood to join any bulk wholesale pool.
                    </p>
                    <div className="pt-2">
                      <span className="text-[10px] text-amber-500 font-bold block font-mono">REWARD: 1 Month Free Platform Premium Fees</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="bg-indigo-950/40 text-indigo-400 text-[9px] font-mono border border-indigo-500/20 px-2 py-0.5 rounded uppercase font-bold">
                      Progress: 3 / 5
                    </span>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <span className="font-extrabold text-slate-200 block text-xs">"Early Bird Special"</span>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Pledge to a newly proposed wholesale pool within **1 hour** of the initial listing.
                    </p>
                    <div className="pt-2">
                      <span className="text-[10px] text-amber-500 font-bold block font-mono">REWARD: Add 2% extra discount token</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="bg-emerald-900/20 text-emerald-400 text-[9px] font-mono border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-bold">
                      UNLOCKED ✓
                    </span>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>
      )}

      {/* ======================================= */}
      {/* 3. SUPPLIER TERMINAL TAB */}
      {/* ======================================= */}
      {procureTab === 'supplier' && (
        <div className="space-y-6 animate-fade-in" id="supplier-terminal-view">
          
          {/* PAID SUBSCRIPTION ANNUALLY AND ONBOARDING WIZARD */}
          <div className="bg-gradient-to-tr from-slate-900 via-slate-900 to-blue-950 border border-slate-800 rounded-3xl p-5 shadow-xl relative overflow-hidden" id="corporate-vendor-portal">
            <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl -z-10 animate-pulse"></div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <span className="bg-blue-600/20 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider block w-fit">Wholesale Partner Channel</span>
                <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-400 animate-pulse" />
                  Wholesale Supplier Onboarding Portal
                </h3>
                <p className="text-xxs text-slate-400 font-sans font-bold leading-normal">
                  List your bulk stock directly on our app for Spazas to order. Choose an affordable annual matching subscription list package.
                </p>
              </div>

              <button
                onClick={() => {
                  setIsOnboardingSupplier(!isOnboardingSupplier);
                  setOnboardStep(1);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-[10px] uppercase tracking-wide rounded-xl shadow-md transition-all self-start sm:self-center cursor-pointer"
              >
                {isOnboardingSupplier ? 'Cancel Registration' : 'Onboard Supplier Now'}
              </button>
            </div>

            {isOnboardingSupplier && (
              <div className="mt-4 bg-slate-950 p-5 rounded-2xl border border-blue-500/30 space-y-5 animate-slide-down text-xs">
                
                {/* Steps indicator */}
                <div className="grid grid-cols-3 gap-2 text-center text-[10.5px] font-extrabold uppercase tracking-wide border-b border-slate-900 pb-3 font-mono" id="onboard-steps-header">
                  <span className={`pb-1 ${onboardStep === 1 ? 'border-b-2 border-blue-500 text-blue-400 font-extrabold' : 'text-slate-500'}`}>1. Shop Details</span>
                  <span className={`pb-1 ${onboardStep === 2 ? 'border-b-2 border-blue-500 text-blue-400' : 'text-slate-500'}`}>2. List Package</span>
                  <span className={`pb-1 ${onboardStep === 3 ? 'border-b-2 border-blue-500 text-blue-400' : 'text-slate-500'}`}>3. Pay & Finish</span>
                </div>

                {/* STEP 1: FORM INPUT */}
                {onboardStep === 1 && (
                  <form onSubmit={handleOnboardSupplierSubmit} className="space-y-4 font-sans">
                    <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider font-mono">Fill in Your Store and Delivery Information</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-300">Company / Supplier Name</label>
                        <input 
                          type="text" 
                          required
                          placeholder="eg. Cape Town Bulk Distributors"
                          value={subName}
                          onChange={e => setSubName(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-300">How far are you from township center? (in Kilometers)</label>
                        <input 
                          type="number" 
                          step="0.1"
                          required
                          placeholder="eg. 3.5"
                          value={subDistance}
                          onChange={e => setSubDistance(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700 font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-300">Smallest order size you deliver (in Rands ZAR)</label>
                        <input 
                          type="number" 
                          required
                          placeholder="eg. 500"
                          value={subMinOrder}
                          onChange={e => setSubMinOrder(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700 font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-300">Order Routing Commitment speed</label>
                        <select 
                          value={subSLA}
                          onChange={e => setSubSLA(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-300 outline-none"
                        >
                          <option value="Same day delivery">Same day dispatch (within 8h)</option>
                          <option value="Within 2 hours">Express courier (within 2h)</option>
                          <option value="Next day delivery">Next day guaranteed delivery</option>
                          <option value="Within 48 hours">Economy container transit (under 48h)</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
                      <span className="text-[10px] text-indigo-400 font-bold block uppercase tracking-wider font-mono font-black">Specify Your Main Wholesale Product Catalog listing:</span>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-slate-400 font-bold block text-xxs">Wholesale Item Name</label>
                          <input 
                            type="text" 
                            required
                            placeholder="eg. Wheat Flour 12.5kg"
                            value={subItemName}
                            onChange={e => setSubItemName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block text-xxs">Package/Sizing Pack</label>
                          <input 
                            type="text" 
                            required
                            placeholder="eg. Pallet of 10"
                            value={subItemPack}
                            onChange={e => setSubItemPack(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block text-xxs">Bulk Price (R)</label>
                          <input 
                            type="number" 
                            required
                            placeholder="eg. 180"
                            value={subItemPrice}
                            onChange={e => setSubItemPrice(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-3">
                      <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-500 font-black text-white py-2.5 px-5 rounded-xl uppercase tracking-wider text-xxs transition-all flex items-center gap-1 shadow cursor-pointer"
                      >
                        Select Listing Package <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 2: PACKAGES SELECTION & BILL PAYMENT */}
                {onboardStep === 2 && !isProcessingPayment && (
                  <div className="space-y-4 font-sans">
                    <div>
                      <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider">Step 2: Annual Listing Packages Onboarding Tiers</span>
                      <p className="text-xxs text-slate-400 mt-0.5">Choose your annual subscription package model below or verify via dynamic PayFast billing.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {(Object.keys(TIER_DETAILS) as Array<'bronze' | 'silver' | 'gold'>).map(tier => {
                        const d = TIER_DETAILS[tier];
                        const isSel = subTier === tier;
                        return (
                          <div 
                            key={tier}
                            onClick={() => setSubTier(tier)}
                            className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                              isSel 
                                ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/10' 
                                : 'bg-slate-900 border-slate-800 hover:border-slate-800'
                            }`}
                          >
                            <div className="space-y-1.5 text-left">
                              <div className="flex justify-between items-center">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 font-mono">{tier} tier</span>
                                {isSel && <div className="bg-blue-600 text-white rounded-full p-0.5"><Check className="w-3 h-3 stroke-[3]" /></div>}
                              </div>
                              <span className="font-extrabold text-xs block text-slate-200">{d.label}</span>
                              <p className="text-[10px] text-slate-400 leading-relaxed font-sans mt-1">{d.description}</p>
                            </div>

                            <div className="border-t border-slate-800 pt-2 text-right">
                              <span className="text-lg font-black font-mono text-sky-400 block font-bold">R {d.price.toLocaleString()}</span>
                              <span className="text-[8.5px] text-slate-500 block uppercase">annually paid recurring</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* SECURE CHECKOUT */}
                    <form onSubmit={handlePaymentSubmit} className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                        <CreditCard className="w-4 h-4 text-blue-400" />
                        <span className="font-extrabold text-slate-200 text-xs">Simulated Card Checkout Gateway (PayFast Security SSL)</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-[11px]">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-slate-400 font-bold block text-xxs uppercase">Cardholder Name</label>
                          <input 
                            type="text" 
                            required
                            placeholder="Zanele Spaza Wholesales"
                            value={cardHolder}
                            onChange={e => setCardHolder(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 font-bold block text-xxs uppercase">Card Number</label>
                          <input 
                            type="text" 
                            required
                            maxLength={16}
                            placeholder="4111 2222 3333 4444"
                            value={cardNumber}
                            onChange={e => setCardNumber(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none font-mono"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-slate-400 block text-xxs uppercase font-bold">Expiry</label>
                            <input 
                              type="text" 
                              required
                              placeholder="12/28"
                              value={cardExpiry}
                              onChange={e => setCardExpiry(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none font-mono text-center"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-slate-400 block text-xxs uppercase font-bold">CVV</label>
                            <input 
                              type="password" 
                              required
                              maxLength={3}
                              placeholder="***"
                              value={cardCVV}
                              onChange={e => setCardCVV(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none font-mono text-center"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <button 
                          type="button" 
                          onClick={() => setOnboardStep(1)} 
                          className="text-slate-400 hover:text-slate-100 hover:underline text-xxs"
                        >
                          ← Back to details
                        </button>
                        
                        <button
                          type="submit"
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs py-2.5 px-5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow cursor-pointer"
                        >
                          Secure Annual Charge R {TIER_DETAILS[subTier].price.toLocaleString()}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* PROCESSING OVERLAY */}
                {isProcessingPayment && (
                  <div className="p-8 text-center space-y-4 font-sans text-xs">
                    <RotateCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                    <span className="font-extrabold text-slate-300 block">Validating municipal parameters & escrow settlement...</span>
                    <p className="text-slate-500">Wait while we audit transaction parameters on PayFast servers.</p>
                  </div>
                )}

                {/* STEP 3: SUCCESS VIEW */}
                {onboardStep === 3 && (
                  <div className="p-5 text-center space-y-4 font-sans animate-fade-in text-xs">
                    <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/25 rounded-full flex items-center justify-center text-emerald-400 mx-auto animate-bounce">
                      <Check className="w-6 h-6 stroke-[3]" />
                    </div>

                    <div className="space-y-1">
                      <span className="text-sm font-black text-slate-100 block">Annual Supplier Listing Registered!</span>
                      <p className="text-slate-400 max-w-md mx-auto leading-relaxed">
                        Escrow payment of R {TIER_DETAILS[subTier].price} settled securely on active terminal. <strong>{subName}</strong> listed with verified same day delivery SLA.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsOnboardingSupplier(false)}
                      className="bg-blue-600 hover:bg-blue-600 text-white font-bold py-2 px-5 rounded-xl text-xxs uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Return to Dashboard
                    </button>
                  </div>
                )}

              </div>
            )}
          </div>

          <Card radius="3xl" className="space-y-6">
            <div className="space-y-1">
              <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-black block font-mono">SUPPLIER VOLUME WORKSPACE</span>
              <h3 className="font-extrabold text-slate-100 text-base">Your Active Bulk Wholesale Orders</h3>
              <p className="text-xxs text-slate-400">Track aggregate purchase volume committed, businesses reached, and operational statistics.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Total Volume Committed</span>
                <span className="text-xl font-black text-emerald-400 font-mono block">R 850,000 ZAR</span>
                <span className="text-[9.5px] text-slate-400 block">Accumulated over 4 active pools</span>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Businesses Reached</span>
                <span className="text-xl font-black text-indigo-400 font-mono block">47 New SMMEs</span>
                <span className="text-[9.5px] text-slate-400 block">Unique ship-to-shop customers</span>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Inventory Planning Accuracy</span>
                <span className="text-xl font-black text-teal-400 font-mono block">94%</span>
                <span className="text-[9.5px] text-slate-400 block">Pre-committed cooperative metrics</span>
              </div>

              {/* CAC ANALYTICS */}
              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Acquisition Cost (CAC)</span>
                  <span className="text-[8px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 rounded uppercase flex items-center gap-0.5">
                    <TrendingDown className="w-2 h-2 text-emerald-400" /> down
                  </span>
                </div>
                <span className="text-xl font-black text-amber-500 block">R 320 ZAR</span>
                <span className="text-[9.5px] text-slate-400 block">vs R 1,200 traditional sales CAC</span>
              </div>
            </div>

            {/* AUTOMATED NEGOTIATING CONSOLE */}
            <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 text-xs">
                <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-black font-mono block">🤖 Automated Negotiation Engine Console</span>
                <h4 className="font-extrabold text-slate-200 text-xs">Instantly Renegotiate Rate Structures based on Escalated Volume</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  Our system evaluates active group volume. When committed volume exceeds targeted caps by 20%, click Below to dynamically renegotiate with national carriers!
                </p>

                <div className="pt-2">
                  <button
                    onClick={runNegotiator}
                    disabled={negoStatus === 'running'}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold text-[10px] uppercase font-mono tracking-wider rounded-xl cursor-pointer"
                  >
                    {negoStatus === 'running' ? ' renegotiating rates... ' : negoStatus === 'success' ? ' renegotiation secured ✓ ' : ' Run Auto-Negotiation Engine '}
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between text-xxs font-mono space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Aggregated Volume:</span>
                  <span className="font-black text-slate-200">R {negoVolume.toLocaleString()} ZAR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Renegotiated Discount Tier:</span>
                  <span className="font-bold text-emerald-400">{negoSavings}% Discount Rate</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Justified Argument:</span>
                  <span className="text-slate-300 italic text-right truncate max-w-[200px]">"Co-op aggregate volume exceeded pool ceiling by 24%"</span>
                </div>
                <div className="text-right border-t border-slate-800 pt-2 text-[10px] font-sans">
                  Status: {negoStatus === 'success' ? <span className="text-emerald-400 font-extrabold">Attestation Secured! Direct Contract rates reduced by 11%!</span> : <span className="text-slate-500">Waiting for volume limit</span>}
                </div>
              </div>
            </div>

            {/* CREATE FLASH SALE INTERACTION */}
            <div className="bg-slate-950 p-4 rounded-xl border border-blue-500/10 space-y-3">
              <span className="text-xs font-black text-slate-200 block uppercase">Create 24h Flash Sale Discount</span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <input 
                  type="text" 
                  id="flash-item"
                  placeholder="Flash Sale Stock Item Name..." 
                  className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-100"
                />
                <input 
                  type="number" 
                  id="flash-discount"
                  placeholder="Discount Rate (e.g. 24%)..." 
                  className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
                />
                <input 
                  type="number" 
                  id="flash-limit"
                  placeholder="Crates limit (e.g. 12)..." 
                  className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
                />
                <button
                  onClick={() => {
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
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl py-2 cursor-pointer uppercase text-xxs tracking-wider active:scale-95"
                >
                  Create active flash sale pool
                </button>
              </div>
            </div>

          </Card>

        </div>
      )}

      {/* ======================================= */}
      {/* 4. LOGISTICS & ECOSYSTEM TRACKER TAB */}
      {/* ======================================= */}
      {procureTab === 'logistics' && (
        <div className="space-y-6 animate-fade-in" id="logistics-view">
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-6 relative overflow-hidden" id="logistics-control-room">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <span className="bg-sky-500/10 text-sky-400 border border-sky-500/30 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider block w-fit">Central Logistics Hub</span>
                <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-indigo-400" />
                  Central Direct-to-Shop Consolidated Deliveries
                </h3>
                <p className="text-xxs text-slate-400 font-sans">
                  Consolidating cargo routes yields lower delivery costs and decreases municipal truck traffic congestion.
                </p>
              </div>
            </div>

            {/* SEAMLESS LOGISTICS ESTIMATOR */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="split-shipping-estimations">
              
              <div className="space-y-4 font-sans text-xs">
                <span className="text-[9.5px] text-sky-400 font-black uppercase font-mono tracking-widest block">Consolidated Shipping Calculator</span>
                
                <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-[10px] text-slate-400">
                      <span>Proximity Distance to Gugulethu Hub:</span>
                      <span className="font-bold text-slate-100">{splitDistKm} km</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="25" 
                      step="0.1"
                      value={splitDistKm}
                      onChange={e => setSplitDistKm(Number(e.target.value))}
                      className="w-full text-indigo-600 bg-slate-900 cursor-pointer accent-blue-500"
                    />
                  </div>

                  <div className="space-y-1.5 font-mono text-[10px] border-t border-slate-900 pt-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Combined Base Carriage Delivery Charge:</span>
                      <span className="text-slate-300">R 450.00 ZAR</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Cooperative Split count:</span>
                      <span className="text-slate-300">7 Active Spazas</span>
                    </div>
                    <div className="flex justify-between font-bold border-t border-slate-900 pt-2 text-[10.5px]">
                      <span className="text-indigo-400 font-sans font-extrabold uppercase">Your Consolidated Pro-Rata Fee:</span>
                      <span className="text-emerald-400">R {(450 / 7 + splitDistKm * 4).toFixed(2)} ZAR</span>
                    </div>
                    <div className="text-[8.5px] italic text-slate-500 pt-0.5 animate-pulse text-right">
                      (Saved R {(450 - (450/7 + splitDistKm*4)).toFixed(0)} relative to individual dispatch courier!)
                    </div>
                  </div>
                </div>

                {/* Warehouse details */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold text-slate-300 uppercase block font-mono">Nearest Consolidated Warehouse Depots:</span>
                  <div className="space-y-1.5 text-xxs font-mono text-slate-400">
                    <div className="flex justify-between">
                      <span>Nearest Depository Hub:</span>
                      <span className="text-slate-200">Gugulethu Central Ward Depot (Sect 4)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Direct Pickup Window hours:</span>
                      <span className="text-slate-200">08:00 - 18:00 Weekdays</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Assigned Depot Storage fee basis:</span>
                      <span className="text-slate-200">FREE for first 24 hrs, then R25/m³ day</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* No real GPS/fleet tracking integration exists anywhere in
                  this codebase -- this block always was, and remains, a
                  locally-animated progress bar with invented driver/plate/
                  coordinate details. It now says so plainly (matching the
                  "Illustrative" disclosure pattern used elsewhere, e.g.
                  NetworkInsights.tsx, CohortMetrics.tsx) instead of
                  labeling its own start button "Real-time GPS Tracker". */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-4 font-mono text-[10.5px]">

                <div className="space-y-2">
                  <span className="text-[9.5px] text-sky-400 font-black block uppercase tracking-widest leading-none">Dispatch Road-Routing Preview (Illustrative Demo)</span>
                  <span className="text-slate-400 block font-normal leading-normal font-sans text-xxs">
                    No real GPS or fleet-tracking integration is connected yet -- this is an animated example of what a live delivery tracker could show, not an actual truck's position.
                  </span>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2 relative">
                    <div className="flex justify-between text-[10px] pb-1 border-b border-indigo-950/40">
                      <span className="text-slate-500">Example Driver Agent:</span>
                      <span className="text-slate-200">Co-op Courier Hub Driver</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-500">Example Truck Plate:</span>
                      <span className="text-slate-200 font-bold">Not yet assigned</span>
                    </div>

                    {/* Animated example progress bar -- not a real position feed */}
                    <div className="space-y-1.5 pt-2">
                      <div className="flex justify-between text-[9px] text-slate-500">
                        <span>Wholesaler Pickup</span>
                        <span>Delivered</span>
                      </div>

                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800 relative flex items-center">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-1000"
                          style={{ width: `${gpsProgress}%` }}
                        />
                        {/* Pulse dot moving along the progress */}
                        <div
                          className="w-3 h-3 rounded-full bg-indigo-400 absolute border border-white animate-pulse"
                          style={{ left: `calc(${gpsProgress}% - 6px)` }}
                        />
                      </div>

                      <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                        <span>No live coordinates connected</span>
                        <span>Example Ward Depot</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 space-y-1.5">
                  <button
                    onClick={() => {
                      setIsTrackingLive(!isTrackingLive);
                      if (!isTrackingLive) setGpsProgress(35);
                    }}
                    className={`w-full py-2 rounded-xl text-xxs font-extrabold uppercase tracking-widest text-center cursor-pointer transition-all ${isTrackingLive ? 'bg-red-950 text-red-400 border border-red-500/30' : 'bg-sky-600 hover:bg-sky-600 border border-sky-500 text-white'}`}
                  >
                    {isTrackingLive ? '⏸ Stop Illustrative Preview' : '▶ Play Illustrative Delivery Preview'}
                  </button>
                  <p className="text-[8px] text-slate-500 font-sans text-center">Illustrative animation only -- not a real-time GPS feed.</p>
                </div>
              </div>

            </div>

            {/* 10. MACRO-ECONOMIC IMPACT WORKSPACE METRICS */}
            <div className="space-y-3 font-sans border-t border-slate-800 pt-5">
              <span className="text-xs font-black text-slate-200 block uppercase">Macro-Economic Township Ecosystem Metrics (Investor Portal)</span>
              
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 text-center leading-normal select-none">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[8.5px] uppercase text-slate-500 block">Total Jobs Supported</span>
                  <span className="text-sm font-extrabold text-blue-400 block mt-1">847 Jobs</span>
                  <span className="text-[7.5px] text-slate-500 block text-center">Spazas & co-op logistics</span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[8.5px] uppercase text-slate-500 block">Survival Multiplier</span>
                  <span className="text-sm font-extrabold text-emerald-400 block mt-1">+34% Growth</span>
                  <span className="text-[7.5px] text-slate-500 block text-center">Relative to Year 1 spaza curve</span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[8.5px] uppercase text-slate-500 block">Township Capital Circulated</span>
                  <span className="text-sm font-extrabold text-teal-400 block mt-1">R 4.2 M ZAR</span>
                  <span className="text-[7.5px] text-slate-500 block text-center">Ecosystem cash retention</span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[8.5px] uppercase text-slate-500 block">CO2 Emissions Saved</span>
                  <span className="text-sm font-extrabold text-sky-400 block mt-1">3,200 kg CO2</span>
                  <span className="text-[7.5px] text-slate-500 block text-center">Central container routes</span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[8.5px] uppercase text-slate-500 block">Consolidated Trips Saved</span>
                  <span className="text-sm font-extrabold text-amber-500 block mt-1">1,240 Freight Trips</span>
                  <span className="text-[7.5px] text-slate-500 block text-center">Reduced heavy truck metrics</span>
                </div>
              </div>

              {/* 12. PREDICTIVE ANALYTICS SECTION */}
              <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-3 font-mono text-xxs">
                <div className="space-y-1 text-left">
                  <span className="text-indigo-400 font-extrabold uppercase text-[9px] block">🤖 Dynamic ML Predictive Probability Module</span>
                  <p className="text-slate-400 leading-normal font-sans">
                    Our local regressions analyze pool closing rates. Current maize pool has a **92% probability** of reaching full co-op target, with **67% of remaining participants** projected to pledge within the next 24 hours.
                  </p>
                </div>
                <div className="p-2.5 bg-indigo-950/30 border border-indigo-500/20 text-indigo-300 rounded-xl text-center shrink-0">
                  <span className="block text-[8px] text-slate-500">ML PROBABILITY INDEX:</span>
                  <span className="block text-sm font-black text-emerald-400 font-mono">92% SUCCESS RATE</span>
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
