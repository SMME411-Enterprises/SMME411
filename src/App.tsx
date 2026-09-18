import React, { useState, useEffect } from 'react';
import { safeStorage as localStorage } from './lib/safeStorage';
import { 
  Building2, 
  MessageSquare, 
  TrendingUp, 
  Globe, 
  ShieldCheck, 
  AlertCircle, 
  User, 
  Send, 
  DollarSign, 
  Plus, 
  Trash2, 
  ArrowUpRight, 
  CheckCircle, 
  Sparkles, 
  ShoppingCart, 
  Briefcase, 
  FileText, 
  LayoutDashboard, 
  FileCheck, 
  PieChart, 
  Package, 
  MapPin, 
  Mail,
  QrCode, 
  Radio,
  Bell,
  Scale,
  GraduationCap,
  Landmark,
  Menu,
  X,
  BookOpen,
  ExternalLink,
  Users,
  Lock,
  ChevronRight,
  Info,
  Gift,
  Smartphone,
  LogIn,
  LogOut,
  Check,
  Facebook,
  Coins,
  Terminal,
  Trophy,
  Brain,
  Wallet,
  ShoppingBag,
  Handshake,
  Compass
} from 'lucide-react';
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

import { UserRole, BusinessInfo, SaleItem, InventoryItem, Supplier, WholesaleItem, Mission, SLAContract, BookkeepingEntry } from './types';
import { calculateTrustScore, getVerificationList } from './lib/TrustScoreEngine';

const INITIAL_MISSIONS: Mission[] = [
  { id: 'm-idea-1', title: 'Survey Local Demand', description: 'Discuss concept with at least 5 township residents and insert their interest profile.', stage: 'idea', rewardValue: 10, isCompleted: false, actionLabel: 'Log Initial Sale Test', type: 'growth' },
  { id: 'm-idea-2', title: 'Start Visualizing Cashbook Flow', description: 'Initialize your digital Ledger to understand profit margins and unit markups.', stage: 'idea', rewardValue: 15, isCompleted: false, actionLabel: 'Log Sale', type: 'finance' },
  { id: 'm-informal-1', title: 'Keep Continuous Ledger', description: 'Record at least 5 separate items in your Daily Operations ledger.', stage: 'informal', rewardValue: 15, isCompleted: false, actionLabel: 'Log More Sales', type: 'finance' },
  { id: 'm-reg-1', title: 'CIPC Registration Portal', description: 'Acquire your official registration document & company registration number.', stage: 'registered', rewardValue: 20, isCompleted: false, actionLabel: 'Launch CIPC Wizard', type: 'compliance' },
  { id: 'm-reg-2', title: 'B-BBEE Sworn Affidavit', description: 'Affirm your Level 1 BEE contributor status digitally to unlock supplier chains.', stage: 'registered', rewardValue: 15, isCompleted: false, actionLabel: 'Sign BEE Affidavit', type: 'compliance' },
  { id: 'm-bank-1', title: 'Open Dedicated Business Account', description: 'Open a specialized no-monthly-fee enterprise commerce account via the Banking Wizard.', stage: 'banked', rewardValue: 20, isCompleted: false, actionLabel: 'Apply for SME Account', type: 'finance' },
  { id: 'm-comp-1', title: 'Secure Municipal Permit', description: 'Apply for the official City of Cape Town informal trader municipal operating permit.', stage: 'compliant', rewardValue: 15, isCompleted: false, actionLabel: 'File Permit Application', type: 'compliance' },
  { id: 'm-comp-2', title: 'Establish Supplier SLA', description: 'Draft a binding Service Level Agreement with supply wholesalers to guarantee logistics.', stage: 'compliant', rewardValue: 15, isCompleted: false, actionLabel: 'Launch SLA Manager', type: 'compliance' }
];

// Components imports
import BusinessDashboard from './components/dashboard/BusinessDashboard';
import { First15Minutes } from './components/onboarding/First15Minutes';
import PublicBusinessProfile from './components/public/PublicBusinessProfile';
import { BusinessDirectory } from './components/public/BusinessDirectory';
import BusinessInventory from './components/dashboard/BusinessInventory';
import WhatsAppOS from './components/dashboard/WhatsAppOS';
import { BenchmarkDashboard } from './components/benchmarking/BenchmarkDashboard';
import SupplierNetwork from './components/dashboard/SupplierNetwork';
import TransformationDashboard from './components/dashboard/TransformationDashboard';
import ComplianceTracker from './components/compliance/ComplianceTracker';
import FundingPipeline from './components/dashboard/FundingPipeline';
import FundingPassport from './components/funding/FundingPassport';
import FundingReadinessDashboard from './components/funding/FundingReadinessDashboard';
import HumanEscalation from './components/support/HumanEscalation';
import NotificationCenter, { NotificationItem } from './components/notifications/NotificationCenter';
import GlobalAssistant from './components/GlobalAssistant';
import { BusinessSupportPage } from './components/support/BusinessSupportPage';
import BookkeepingModule from './components/dashboard/BookkeepingModule';
import { BankAccountStatus } from './components/banking/BankAccountStatus';
import { supabase } from './lib/db/supabase';
import { supabaseAuth, isSupabaseAuthConfigured, fetchProfile } from './lib/auth/supabaseClient';

// Premium Core Integrations
import BusinessPassportView from './components/compliance/BusinessPassportView';
import BusinessContactCard from './components/dashboard/BusinessContactCard';
import FreeBenefitsHub from './components/dashboard/FreeBenefitsHub';
import { InvestorPitchHub } from './components/investor/InvestorPitchHub';
import { FunderHub } from './components/funder/FunderHub';
import { PartnerPortal } from './components/partners/PartnerPortal';
import ZoneCaptainImpact from './components/dashboard/ZoneCaptainImpact';
import { DataSubjectRights } from './components/legal/DataSubjectRights';
import { AutomationDashboard } from './components/admin/AutomationDashboard';
import { EmailDashboard } from './components/admin/EmailDashboard';
import { WhatsAppFirstDashboard } from './components/dashboard/WhatsAppFirstDashboard';
import FranchiseePortal from './components/dashboard/FranchiseePortal';
import { FooterAboutUs } from './components/layout/FooterAboutUs';
import { LogoSMME411 } from './components/layout/LogoSMME411';
import AboutPage from './components/about/AboutPage';
import { RevenueDashboard } from './components/revenue/RevenueDashboard';
import { CommandCentre } from './components/admin/CommandCentre';
import { CoreCommerceDashboard } from './components/commerce/CoreCommerceDashboard';
import { AIAdvisorDashboard } from './components/ai/AIAdvisorDashboard';
import { WalletDashboard } from './components/wallet/WalletDashboard';
import VerifyPage from './app/verify/page';

import { MobileDashboard } from './components/mobile/MobileDashboard';
import { ProgressTimeline } from './components/progress/ProgressTimeline';
import { BusinessAppsStore } from './components/marketplace/BusinessAppsStore';
import { FieldAgentApp } from './components/agent/FieldAgentApp';
import { FunderDashboard } from './components/institutional/FunderDashboard';

// Municipality & White-label Agency Portals
import { MunicipalityOS } from './components/municipality/MunicipalityOS';
import { AgencyPortal } from './components/agency/AgencyPortal';
import { Layers, Award, Map } from 'lucide-react';


// Home and Portal Auxiliaries
import HomePortal from './components/HomePortal';
import AuthModal from './components/AuthModal';
import BlogModal from './components/BlogModal';

// Growth Tiers & Training Academy Refinement
import { UpgradePrompt } from './components/tiers/UpgradePrompt';
import { TierComparison } from './components/tiers/TierComparison';
import { AcademyDashboard } from './components/academy/AcademyDashboard';
import { PathSelection } from './components/onboarding/PathSelection';


// --- INITIAL STATE DATA PARSING ---
const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  id: "b-gugulethu-trader",
  certification_level: "member",
  name: "Gugulethu Spaza Traders",
  owner: "Thokozani Nkwanyana",
  location: "Gugulethu, Cape Town, ZA",
  registered: false,
  cipcNumber: "None",
  beeLevel: "None",
  vatRegistered: false,
  established: "2021",
  employees: 4,
  trustScore: 45,
  stage: "idea",
  bankAccountOpened: false,
  bankName: "None",
  bankAccountNumber: "None",
  permitStatus: "none",
  monthlyRevenue: 15000,
  hasSLA: false,
  industry: "Retail",
  businessType: "Spaza Shop"
};

const DEFAULT_SALES: SaleItem[] = [
  { id: '1', item: "Maize Meal 10kg", quantity: 2, price: 180, cost: 150, time: "09:12 AM", type: "Essential", date: "2026-06-02" },
  { id: '2', item: "Paraffin 5L", quantity: 1, price: 95, cost: 80, time: "10:30 AM", type: "Utility", date: "2026-06-02" },
  { id: '3', item: "Cooking Oil 2L", quantity: 3, price: 75, cost: 62, time: "11:15 AM", type: "Essential", date: "2026-06-02" }
];

const DEFAULT_INVENTORY: InventoryItem[] = [
  { id: 'inv-1', item: "White Bread", stock: 15, minStock: 10, unit: "loaves", cost: 14, price: 18, category: "Essential" },
  { id: 'inv-2', item: "Maize Meal 10kg", stock: 8, minStock: 5, unit: "bags", cost: 150, price: 180, category: "Essential" },
  { id: 'inv-3', item: "Cooking Oil 2L", stock: 12, minStock: 8, unit: "bottles", cost: 62, price: 75, category: "Essential" },
  { id: 'inv-4', item: "Paraffin 5L", stock: 3, minStock: 6, unit: "drums", cost: 80, price: 95, category: "Utility" },
  { id: 'inv-5', item: "Coke 2L", stock: 24, minStock: 15, unit: "bottles", cost: 19, price: 25, category: "Beverage" }
];

const DEFAULT_SUPPLIERS: Supplier[] = [
  { id: 's1', name: "Metro Cash & Carry", distance: "4.2 km", minOrder: 500, deliveryTime: "Same day", rating: 4.8 },
  { id: 's2', name: "Township Wholesale Ltd", distance: "1.8 km", minOrder: 200, deliveryTime: "Within 2h", rating: 4.9 },
  { id: 's3', name: "Tiger Brands Direct", distance: "12.5 km", minOrder: 2000, deliveryTime: "Next day", rating: 4.7 }
];

const MARKETPLACE_ITEMS: WholesaleItem[] = [
  { id: 'm1', item: "White Bread (Crate of 10)", supplier: "Metro Cash & Carry", price: 135, costPerUnit: 13.5, category: "Essential", packSize: "Crate of 10" },
  { id: 'm2', item: "Maize Meal 10kg (Pallet of 10)", supplier: "Metro Cash & Carry", price: 1420, costPerUnit: 142, category: "Essential", packSize: "Pallet of 10" },
  { id: 'm3', item: "Cooking Oil 2L (Box of 6)", supplier: "Township Wholesale Ltd", price: 348, costPerUnit: 58, category: "Essential", packSize: "Box of 6" },
  { id: 'm4', item: "Coke 2L (Case of 12)", supplier: "Township Wholesale Ltd", price: 216, costPerUnit: 18, category: "Beverage", packSize: "Case of 12" },
  { id: 'm5', item: "Paraffin (50L Bulk Drum)", supplier: "Township Wholesale Ltd", price: 720, costPerUnit: 72, category: "Utility", packSize: "50L Bulk Drum" }
];

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  { id: 'n-1', title: "Welcome to Township Trader OS", description: "Your digital SMME411 operational network environment is live.", type: "info", time: "Just now" }
];

export default function App() {
  const [activeTab, setActiveTab ] = useState<'home' | 'ledger' | 'roadmap' | 'compliance' | 'procure' | 'funding' | 'help' | 'passport' | 'investor' | 'funder' | 'partners' | 'captain' | 'automations' | 'email_dashboard' | 'whatsapp' | 'tiers' | 'academy' | 'about' | 'verify' | 'revenue' | 'command' | 'commerce' | 'advisor' | 'wallet' | 'benefits' | 'franchisee' | 'mobile_dashboard' | 'app_store' | 'progress_loop' | 'field_agent' | 'municipality_os' | 'agency_portal' | 'wow_onboarding' | 'public_profile'>(() => {
    try {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        if (path === '/verify' || window.location.hash === '#verify' || window.location.pathname.startsWith('/verify')) {
          return 'verify';
        }
      }
    } catch (e) {}
    return 'home';
  });
  
  // App Core state structures
  const [businessTier, setBusinessTier] = useState<'tier1' | 'tier2' | 'tier3'>(() => {
    try {
      const saved = localStorage.getItem('trader_os_tier');
      return (saved as 'tier1' | 'tier2' | 'tier3') || 'tier1';
    } catch (e) {
      return 'tier1';
    }
  });

  const [businessPath, setBusinessPath] = useState<'spaza' | 'small_business'>(() => {
    try {
      const saved = localStorage.getItem('trader_os_path');
      return (saved as 'spaza' | 'small_business') || 'spaza';
    } catch (e) {
      return 'spaza';
    }
  });

  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>(DEFAULT_BUSINESS_INFO);
  const [salesList, setSalesList] = useState<SaleItem[]>(DEFAULT_SALES);
  const [suppliersList, setSuppliersList] = useState<Supplier[]>(DEFAULT_SUPPLIERS);
  const [wholesalersList, setWholesalersList] = useState<WholesaleItem[]>(MARKETPLACE_ITEMS);
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>(DEFAULT_INVENTORY);
  const [activeMissions, setActiveMissions] = useState<Mission[]>(INITIAL_MISSIONS);
  const [contracts, setContracts] = useState<SLAContract[]>([]);
  const [bookkeepingEntries, setBookkeepingEntries] = useState<BookkeepingEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEFAULT_NOTIFICATIONS);

  // Cart logistics
  const [cartCount, setCartCount] = useState(0);

  // User session state (Login/Signup)
  // Visitors start logged out; no one gets admin/dashboard access without authenticating.
  const [userSession, setUserSession] = useState<{ isLoggedIn: boolean; owner: string; businessName: string; email: string; role?: UserRole } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  // Restore a real Supabase session on load (e.g. after a page refresh), and
  // sign the local UI out if the underlying auth session ever disappears.
  useEffect(() => {
    if (!isSupabaseAuthConfigured || !supabaseAuth) return;

    supabaseAuth.auth.getSession().then(async ({ data }) => {
      const authUser = data.session?.user;
      if (!authUser) return;
      const profile = await fetchProfile(authUser.id);
      setUserSession({
        isLoggedIn: true,
        owner: profile?.full_name || authUser.email || 'Trader',
        businessName: profile?.business_name || 'My Business',
        email: authUser.email || '',
        role: (profile?.role as UserRole) || 'trader',
      });
    });

    const { data: subscription } = supabaseAuth.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUserSession(null);
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  const isAdmin = userSession?.isLoggedIn && userSession?.role === 'admin';

  // Protect admin tabs from unauthorized direct viewing
  useEffect(() => {
    const adminTabs = ['command', 'revenue', 'email_dashboard', 'automations'];
    if (adminTabs.includes(activeTab) && !isAdmin) {
      setActiveTab('home');
    }
  }, [activeTab, isAdmin]);

  // Highlighted CTAs Interactive state
  const [installedApps, setInstalledApps] = useState<string[]>(['WhatsApp OS Sync']);
  const [referralsSentCount, setReferralsSentCount] = useState(2);
  const [referralFriendName, setReferralFriendName] = useState('');
  const [referralFriendPhone, setReferralFriendPhone] = useState('');
  const [zoneCaptainStatus, setZoneCaptainStatus] = useState<'none' | 'applied' | 'approved'>('none');
  const [zoneCaptainWard, setZoneCaptainWard] = useState('Ward 39');
  const [zoneCaptainSpace, setZoneCaptainSpace] = useState('25');

  // Dynamic Spaza Wholesale Savings Calculator
  const [calcLoaves, setCalcLoaves] = useState(15);
  const [calcMaize, setCalcMaize] = useState(5);
  const [calcOil, setCalcOil] = useState(8);

  // UI States
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeBlogId, setActiveBlogId] = useState<string | null>(null);

  // Fresh user creation inputs for the Modal
  const [signUpSpazaName, setSignUpSpazaName] = useState('');
  const [signUpOwnerName, setSignUpOwnerName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');

  // Dynamic calculations for Trust DNA scores based on metrics
  useEffect(() => {
    const checks = getVerificationList(businessInfo, salesList, contracts);
    let score = calculateTrustScore(checks);
    if (businessTier === 'tier1' && score > 50) {
      score = 50;
    }
    setBusinessInfo(prev => {
      if (prev.trustScore !== score) {
        return { ...prev, trustScore: score };
      }
      return prev;
    });
  }, [businessInfo.registered, businessInfo.bankAccountOpened, businessInfo.permitStatus, salesList, contracts, businessTier]);

  // Load initial business info from Supabase and listen to database updates
  useEffect(() => {
    let active = true;

    async function loadBusinessData() {
      try {
        const { data } = await supabase.from('businesses').eq('id', 'b-gugulethu-trader').single();
        if (data && active) {
          setBusinessInfo(prev => {
            const hasChanged = 
              prev.registered !== data.registered ||
              prev.bankAccountOpened !== data.bankAccountOpened ||
              prev.bankName !== data.bankName ||
              prev.bankAccountNumber !== data.bankAccountNumber ||
              prev.permitStatus !== data.permitStatus ||
              prev.hasSLA !== data.hasSLA ||
              prev.beeLevel !== data.beeLevel ||
              prev.stage !== data.stage ||
              prev.name !== data.name ||
              prev.owner !== data.owner;
            
            if (hasChanged) {
              return { ...prev, ...data };
            }
            return prev;
          });
        }
      } catch (err) {
        console.error('Failed to load business info in App:', err);
      }
    }

    loadBusinessData();

    const handleDbUpdate = () => {
      loadBusinessData();
    };

    window.addEventListener('db_updated', handleDbUpdate);
    return () => {
      active = false;
      window.removeEventListener('db_updated', handleDbUpdate);
    };
  }, []);

  // Push businessInfo updates to Supabase simulator so other tabs reflect changes instantly
  useEffect(() => {
    async function persistBusinessData() {
      try {
        const { data } = await supabase.from('businesses').eq('id', 'b-gugulethu-trader').single();
        if (data) {
          const needsUpdate = 
            data.trustScore !== businessInfo.trustScore ||
            data.registered !== businessInfo.registered ||
            data.bankAccountOpened !== businessInfo.bankAccountOpened ||
            data.bankName !== businessInfo.bankName ||
            data.bankAccountNumber !== businessInfo.bankAccountNumber ||
            data.permitStatus !== businessInfo.permitStatus ||
            data.hasSLA !== businessInfo.hasSLA ||
            data.beeLevel !== businessInfo.beeLevel ||
            data.stage !== businessInfo.stage ||
            data.name !== businessInfo.name ||
            data.owner !== businessInfo.owner;

          if (needsUpdate) {
            await supabase.from('businesses').update({
              trustScore: businessInfo.trustScore,
              registered: businessInfo.registered,
              bankAccountOpened: businessInfo.bankAccountOpened,
              bankName: businessInfo.bankName,
              bankAccountNumber: businessInfo.bankAccountNumber,
              permitStatus: businessInfo.permitStatus,
              hasSLA: businessInfo.hasSLA,
              beeLevel: businessInfo.beeLevel,
              stage: businessInfo.stage,
              name: businessInfo.name,
              owner: businessInfo.owner,
              cipcNumber: businessInfo.cipcNumber
            }).eq('id', 'b-gugulethu-trader');
          }
        } else {
          await supabase.from('businesses').insert({
            ...businessInfo,
            id: 'b-gugulethu-trader'
          });
        }
      } catch (err) {
        console.error('Failed to persist business data in App:', err);
      }
    }

    persistBusinessData();
  }, [
    businessInfo.trustScore,
    businessInfo.registered,
    businessInfo.bankAccountOpened,
    businessInfo.bankName,
    businessInfo.bankAccountNumber,
    businessInfo.permitStatus,
    businessInfo.hasSLA,
    businessInfo.beeLevel,
    businessInfo.stage,
    businessInfo.name,
    businessInfo.owner,
    businessInfo.cipcNumber
  ]);

  // Handlers for child module hooks
  const triggerNotification = (title: string, desc: string, type: 'success' | 'alert' | 'info') => {
    setNotifications(prev => [
      { id: `note-${Date.now()}`, title, description: desc, type, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ...prev
    ]);
  };

  const handleLogSaleAction = (itemName: string, qty: number, price: number, segment: string) => {
    const saleId = `sale-${Date.now()}`;
    const invItem = inventoryList.find(x => x.item === itemName);
    const costPrice = invItem ? invItem.cost : price * 0.8;
    const newSaleItem: SaleItem = {
      id: saleId,
      item: itemName,
      quantity: qty,
      price,
      cost: costPrice,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: segment,
      date: new Date().toISOString().split('T')[0]
    };

    setSalesList(prev => [newSaleItem, ...prev]);

    // Handle stock depletion
    setInventoryList(prev => prev.map(inv => {
      if (inv.item === itemName) {
        return {
          ...inv,
          stock: Math.max(0, inv.stock - qty)
        };
      }
      return inv;
    }));

    // Post to bookkeeping cash ledger instantly standard double entry
    const netTotal = qty * price;
    const bookTransaction: BookkeepingEntry = {
      id: `book-${Date.now()}`,
      date: new Date().toLocaleDateString(),
      type: 'income',
      category: 'Sales Cash Turnover',
      amount: netTotal,
      description: `Logged checkout: ${qty} x ${itemName}`
    };
    setBookkeepingEntries(prev => [bookTransaction, ...prev]);

    triggerNotification("Sale Logged ✔", `Added ${qty}x ${itemName} trade lines to cash registry.`, "success");
  };

  const handleDeleteSaleAction = (id: string, itemName: string, qty: number) => {
    setSalesList(prev => prev.filter(x => x.id !== id));
    
    // Restore inventory
    setInventoryList(prev => prev.map(inv => {
      if (inv.item === itemName) {
        return {
          ...inv,
          stock: inv.stock + qty
        };
      }
      return inv;
    }));

    triggerNotification("Sale Voided ✕", `Restored ${qty}x ${itemName} stock counts.`, "alert");
  };

  const handleRestockInventoryAction = (id: string, qty: number) => {
    setInventoryList(prev => prev.map(inv => {
      if (inv.id === id || inv.item === id) {
        return {
          ...inv,
          stock: inv.stock + qty
        };
      }
      return inv;
    }));

    triggerNotification("Stock Restocked", `Added +${qty} to shelf velocity lines.`, "success");
  };

  const handleAddNewItemAction = (item: InventoryItem) => {
    setInventoryList(prev => [...prev, item]);
    triggerNotification("New Stock Listed", `Created retail pricing guidelines for ${item.item}.`, "success");
  };

  const handleAddToCartAction = (product: WholesaleItem) => {
    setCartCount(prev => prev + 1);

    // Deplete capital in bookkeeping instantly as expense
    const expenseEntry: BookkeepingEntry = {
      id: `exp-${Date.now()}`,
      date: new Date().toLocaleDateString(),
      type: 'expense',
      category: 'Wholesaler Stock Buy',
      amount: product.price,
      description: `Bulk Procured: ${product.item} from ${product.supplier}`
    };

    setBookkeepingEntries(prev => [expenseEntry, ...prev]);

    // Fast-replenish local stock
    const multiplier = product.packSize.includes('10') ? 10 : product.packSize.includes('6') ? 6 : product.packSize.includes('12') ? 12 : 5;
    const genericItemName = product.item.split(' (')[0];

    setInventoryList(prev => prev.map(inv => {
      if (inv.item.toLowerCase().includes(genericItemName.toLowerCase()) || genericItemName.toLowerCase().includes(inv.item.toLowerCase())) {
        return {
          ...inv,
          stock: inv.stock + multiplier
        };
      }
      return inv;
    }));

    triggerNotification("Item Procured", `Procured ${product.item}. Restocked shelf velocity.`, "success");
  };

  // Onboarding & Stage actions
  const handleMissionAction = (id: string) => {
    setActiveMissions(prev => prev.map(m => m.id === id ? { ...m, isCompleted: true } : m));
    
    // Grant rewards
    const mission = activeMissions.find(x => x.id === id);
    if (mission) {
      triggerNotification("Mission Complete 🏆", `Dynamic DNA boosted by +${mission.rewardValue}%`, "success");
    }
  };

  const handleAdvanceStageAction = () => {
    // Stage shifts
    const index = ["idea", "informal", "registered", "banked", "compliant", "fundable", "employing", "scaling"];
    const curIdx = index.indexOf(businessInfo.stage);
    if (curIdx < index.length - 1) {
      const nextStage = index[curIdx + 1];
      setBusinessInfo(prev => ({
        ...prev,
        stage: nextStage as any
      }));
      triggerNotification("Lifecycle Advanced 🎉", `Venture shifted formally to ${nextStage.toUpperCase()} stage!`, "success");
    }
  };

  // Compliance wizards
  const handleCipcRegistration = (cipcNum: string, sarsNum?: string, uifNum?: string, coidaNum?: string) => {
    setBusinessInfo(prev => ({
      ...prev,
      registered: true,
      cipcNumber: cipcNum,
      beeLevel: "Level 1 B-BBEE Contributor",
      sarsNumber: sarsNum || `9${Math.floor(100000000 + Math.random() * 900000000)}`,
      uifNumber: uifNum || `U${Math.floor(10000000 + Math.random() * 90000000)}`,
      coidaNumber: coidaNum || `COIDA-${Math.floor(100000 + Math.random() * 900000)}`,
      stage: "registered"
    }));

    triggerNotification("CIPC & Bizportal Verified ✓", `Organization Incorporated natively. CIPC: ${cipcNum}, SARS registered.`, "success");
  };

  const handleSmeBankAccountOpening = (bankName: string, accountNum: string) => {
    setBusinessInfo(prev => ({
      ...prev,
      bankAccountOpened: true,
      bankName: bankName,
      bankAccountNumber: accountNum,
      stage: "banked"
    }));

    triggerNotification("Bank Account Linked", `Transactional account ${accountNum} linked with ${bankName}.`, "success");
  };

  const handleApplyMunicipalPermit = () => {
    setBusinessInfo(prev => ({
      ...prev,
      permitStatus: 'approved'
    }));

    triggerNotification("Permit Approved", "City of Cape Town Ward 39 Spaza Retail Permit issued.", "success");
  };

  const handleSaveSLAContract = (contract: SLAContract) => {
    setContracts(prev => [contract, ...prev]);
    triggerNotification("SLA Contract Locked", `Legal SLA binding locked with ${contract.partnerName}`, "success");
  };

  const handleVoidSLAContract = (id: string) => {
    setContracts(prev => prev.filter(c => c.id !== id));
    triggerNotification("SLA Voided", "Document removed from regulatory ledger.", "alert");
  };

  const handleEscalateSLAAction = (id: string, reason: string) => {
    setContracts(prev => prev.map(c => c.id === id ? { ...c, status: 'escalated' } : c));
    triggerNotification("SLA Escalated ⚠️", `Breach dispute logged. Mediation ticket filed.`, "alert");
  };

  const handlePostBookkeepingEntry = (entry: BookkeepingEntry) => {
    setBookkeepingEntries(prev => [entry, ...prev]);
    triggerNotification("Ledger posted", "Double-entry posted to Continuous cash flows.", "success");
  };

  const handleDeleteBookkeepingEntry = (id: string) => {
    setBookkeepingEntries(prev => prev.filter(b => b.id !== id));
    triggerNotification("Ledger voided", "Entry flagged and removed from ledger auditing.", "alert");
  };

  const handleClearNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  if (activeTab === 'verify') {
    return (
      <div className="flex flex-col min-h-screen text-slate-100 font-sans bg-slate-950 animate-fade-in" id="applet-trader-os-root">
        <header className="border-b border-slate-850 bg-slate-900/95 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between" id="app-header">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('home')} id="header-logo-group">
            <LogoSMME411 size={36} withText={true} />
            <div className="border-l border-slate-800 pl-3 md:block hidden">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-black uppercase font-mono font-bold">TRUST NETWORK</span>
              <p className="text-[9px] text-slate-400 font-medium">Official Public Verification Registry</p>
            </div>
          </div>
          <div>
            <button 
              onClick={() => setActiveTab('home')}
              className="text-xs bg-slate-850 hover:bg-slate-800 text-slate-300 font-bold px-4 py-2 rounded-xl transition cursor-pointer"
            >
              Sign In to OS
            </button>
          </div>
        </header>
        <main className="flex-grow p-6 md:p-8">
          <VerifyPage />
        </main>
        <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-slate-500 text-xxs font-mono">
          <p>© 2026 SMME411. South Africa’s Registered Township Operating Network.</p>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen text-slate-100 font-sans bg-slate-950" id="applet-trader-os-root">
      
      {/* GLOBAL HEADER BAR */}
      <header className="border-b border-slate-850 bg-slate-900/95 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4" id="app-header">
        <div className="flex items-center justify-between w-full md:w-auto gap-3">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('home')} id="header-logo-group">
            <LogoSMME411 size={36} withText={true} />
            <div className="border-l border-slate-800 pl-3 md:block hidden">
              <span className="text-[10px] bg-smme-orange/10 text-smme-amber border border-smme-orange/20 px-2 py-0.5 rounded-full font-black uppercase font-mono">WORKSPACE OS</span>
              <p className="text-[9px] text-slate-400 font-medium">South Africa\'s Township Spaza Operating System</p>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-850 rounded-xl"
            id="mobile-menu-toggle"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* HEADER MENU & SESSION ACTIONS */}
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto" id="header-interactive-meta">
          
          {/* Quick Header Navigation links */}
          <div className="hidden lg:flex items-center gap-4 border-r border-slate-800 pr-4 text-xs font-semibold text-slate-300">
            <span className="hover:text-blue-400 transition-colors cursor-pointer flex items-center gap-1" onClick={() => triggerNotification("Live Market Board", "Accessing collective Cape Town wholesale price index...","info")}>
              Market Rates <ExternalLink className="w-3.5 h-3.5" />
            </span>
            <span className="hover:text-blue-400 transition-colors cursor-pointer flex items-center gap-1" onClick={() => setActiveBlogId('post-1')}>
              Platform Blog <span className="w-2 h-2 bg-blue-500 rounded-full animate-ping"></span>
            </span>
            <span className="hover:text-blue-400 transition-colors cursor-pointer" onClick={() => { setActiveTab('help'); triggerNotification("Support Opened", "Academy tutoring channels logged.", "info") }}>
              Get Free Support
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 justify-center md:justify-end">
            {/* Trust DNA indicator */}
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3.5 py-1.5 rounded-xl cursor-help hover:border-slate-755 transition-all" title="Auto-recalculates your active compliance points" onClick={() => setActiveTab('funding')}>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Trust DNA Score:</span>
              <span className="text-xs font-black text-blue-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />
                {businessInfo.trustScore}%
              </span>
            </div>

            {/* Geographical anchor badge */}
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-850 px-3 py-1.5 rounded-xl">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span className="text-[10px] text-slate-400 font-mono tracking-wide">{businessInfo.location}</span>
            </div>

            {/* AUTH / LOGIN STATUS HUB */}
            <div className="border-l border-slate-800 pl-3">
              {userSession && userSession.isLoggedIn ? (
                <div className="flex items-center gap-2" id="user-profile-widget">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-sky-400 border border-blue-400/30 flex items-center justify-center text-white font-extrabold text-xs shadow-inner">
                    {userSession.owner[0]}
                  </div>
                  <div className="hidden sm:block text-left text-xxs">
                    <div className="font-extrabold text-slate-100">{userSession.owner}</div>
                    <div className="text-emerald-450 font-mono tracking-wide flex items-center gap-0.5">
                      <Check className="w-3 h-3 text-emerald-400 inline" /> {userSession.businessName}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (isSupabaseAuthConfigured && supabaseAuth) {
                        supabaseAuth.auth.signOut();
                      }
                      setUserSession(null);
                      setBusinessInfo(prev => ({
                        ...prev,
                        owner: "Unregistered Guest",
                        name: "New Guest Spaza",
                        registered: false,
                        stage: 'idea'
                      }));
                      triggerNotification("Signed Out", "You've been logged out.", "info");
                    }}
                    className="bg-slate-950 hover:bg-slate-900 border border-slate-850 text-slate-400 hover:text-white p-2 rounded-xl transition-all"
                    title="Sign Out / Simulation Mode"
                    id="sign-out-btn"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2" id="guest-login-group">
                  <button 
                    onClick={() => {
                      setAuthMode('login');
                      setIsAuthModalOpen(true);
                    }}
                    className="text-xs text-slate-300 hover:text-white border border-slate-800 hover:bg-slate-900 px-3 py-1.5 rounded-xl font-bold transition-all"
                    id="login-btn-header"
                  >
                    Log In
                  </button>
                  <button 
                    onClick={() => {
                      setAuthMode('signup');
                      setIsAuthModalOpen(true);
                    }}
                    className="text-xs bg-gradient-to-r from-smme-orange to-smme-amber hover:opacity-90 hover:shadow-smme-orange/20 text-white px-3 py-1.5 rounded-xl font-bold transition-all shadow"
                    id="signup-btn-header"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE EXPANDABLE NAV */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 space-y-2 animate-fade-in z-45" id="mobile-navigation-drawer">
          <div className="grid grid-cols-2 gap-2 text-xxs font-extrabold uppercase">
            <button 
              onClick={() => { setActiveTab('home'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'home' ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-450'}`}
            >
              <Building2 className="w-4 h-4 text-sky-400" />
              Portal Home
            </button>
            <button 
              onClick={() => { setActiveTab('ledger'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'ledger' ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-450'}`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Daily Ledger
            </button>
            <button 
              onClick={() => { setActiveTab('roadmap'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'roadmap' ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-450'}`}
            >
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Roadmap & Coach
            </button>
            <button 
              onClick={() => { setActiveTab('compliance'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'compliance' ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-450'}`}
            >
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              Compliance Wizards
            </button>
            <button 
              onClick={() => { setActiveTab('procure'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'procure' ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-450'}`}
            >
              <ShoppingCart className="w-4 h-4" />
              Wholesale Pool
            </button>
            <button 
              onClick={() => { setActiveTab('funding'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'funding' ? 'bg-blue-600 text-white' : 'bg-slate-950 text-slate-450'}`}
            >
              <FileText className="w-4 h-4" />
              DNA Credential
            </button>
            <button 
              onClick={() => { setActiveTab('academy'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'academy' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-955 text-indigo-400 border border-indigo-950/25'}`}
            >
              <GraduationCap className="w-4 h-4" />
              Academy
            </button>
            <button 
              onClick={() => { setActiveTab('tiers'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'tiers' ? 'bg-purple-600 text-white shadow-lg' : 'bg-slate-955 text-pink-400 border border-slate-950/25'}`}
            >
              <Gift className="w-4 h-4" />
              Growth Plan
            </button>
            {isAdmin && (
              <>
                <button 
                  onClick={() => { setActiveTab('revenue'); setIsMobileMenuOpen(false); }}
                  className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'revenue' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-955 text-emerald-400 border border-emerald-950/25'}`}
                >
                  <Coins className="w-4 h-4" />
                  Revenue & Pay
                </button>
                <button 
                  onClick={() => { setActiveTab('command'); setIsMobileMenuOpen(false); }}
                  className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'command' ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg' : 'bg-slate-955 text-indigo-400 border border-indigo-950/25'}`}
                >
                  <Terminal className="w-4 h-4" />
                  Command Centre
                </button>
              </>
            )}
            <button 
              onClick={() => { setActiveTab('commerce'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'commerce' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-955 text-emerald-400 border border-emerald-950/25'}`}
            >
              <ShoppingBag className="w-4 h-4" />
              POS & Retail
            </button>
            <button 
              onClick={() => { setActiveTab('advisor'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'advisor' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-955 text-indigo-400 border border-indigo-950/25'}`}
            >
              <Brain className="w-4 h-4" />
              AI Advisors
            </button>
            <button 
              onClick={() => { setActiveTab('wallet'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'wallet' ? 'bg-amber-600 text-white shadow-lg' : 'bg-slate-955 text-amber-400 border border-amber-950/25'}`}
            >
              <Wallet className="w-4 h-4" />
              My Wallet
            </button>
            <button 
              onClick={() => { setActiveTab('wow_onboarding'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'wow_onboarding' ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg' : 'bg-slate-955 text-indigo-400 border border-indigo-950/25'}`}
            >
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
              WOW Onboarding
            </button>
            <button 
              onClick={() => { setActiveTab('public_profile'); setIsMobileMenuOpen(false); }}
              className={`p-3 rounded-xl flex flex-col items-center gap-2 ${activeTab === 'public_profile' ? 'bg-gradient-to-r from-teal-600 to-teal-700 text-white shadow-lg' : 'bg-slate-955 text-teal-400 border border-teal-950/25'}`}
            >
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              Public DNA Profile
            </button>
          </div>
        </div>
      )}

      {/* CORE TOP-NAV TABS (DESKTOP) */}
      <nav className="hidden md:flex bg-slate-900 border-b border-slate-850 px-6 overflow-x-auto scrollbar-none" id="app-navigation-bar">
        <div className="flex gap-2.5 py-2.5 shrink-0">
          <button 
            id="tab-btn-home"
            onClick={() => setActiveTab('home')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'home' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Building2 className="w-4 h-4 text-sky-400" />
            Portal Home
          </button>

          <button 
            id="tab-btn-ledger"
            onClick={() => setActiveTab('ledger')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'ledger' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Daily Ledger & Stock
          </button>
          
          <button 
            id="tab-btn-roadmap"
            onClick={() => setActiveTab('roadmap')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'roadmap' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Scaling Roadmap & Coach
          </button>

          <button 
            id="tab-btn-compliance"
            onClick={() => setActiveTab('compliance')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'compliance' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            Compliance & SLAs
          </button>

          <button 
            id="tab-btn-procure"
            onClick={() => setActiveTab('procure')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'procure' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <ShoppingCart className="w-4 h-4 text-indigo-400" />
            Procurement Network
          </button>

          <button 
            id="tab-btn-funding"
            onClick={() => setActiveTab('funding')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'funding' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <FileText className="w-4 h-4 text-sky-400" />
            DNA Passport & Loans
          </button>

          <button 
            id="tab-btn-help"
            onClick={() => setActiveTab('help')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'help' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-sky-400" />
            Business Support
          </button>

          <button 
            id="tab-btn-academy"
            onClick={() => setActiveTab('academy')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'academy' 
                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/10' 
                : 'text-indigo-400 hover:text-white hover:bg-slate-800/40 border border-indigo-950/40'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-yellow-405" />
            SMME411 Academy
          </button>

          <button 
            id="tab-btn-tiers"
            onClick={() => setActiveTab('tiers')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'tiers' 
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/10' 
                : 'text-pink-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/40'
            }`}
          >
            <Gift className="w-4 h-4 text-sky-400" />
            Growth Tiers Plan
          </button>

          <button 
            id="tab-btn-benefits"
            onClick={() => setActiveTab('benefits')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'benefits' 
                ? 'bg-gradient-to-r from-emerald-600 to-indigo-650 text-white shadow-lg shadow-emerald-500/10' 
                : 'text-emerald-400 hover:text-white hover:bg-slate-805/40 border border-slate-850/40'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            Free Benefits Hub
          </button>

          <button 
            id="tab-btn-passport"
            onClick={() => setActiveTab('passport')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'passport' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <FileText className="w-4 h-4 text-sky-400" />
            Business Passport
          </button>

          <button 
            id="tab-btn-investor"
            onClick={() => setActiveTab('investor')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'investor' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Landmark className="w-4 h-4 text-indigo-400" />
            Investor Pitch Hub
          </button>

          <button 
            id="tab-btn-funder"
            onClick={() => setActiveTab('funder')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'funder' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Building2 className="w-4 h-4 text-sky-400" />
            Funder Hub
          </button>

          <button 
            id="tab-btn-partners"
            onClick={() => setActiveTab('partners')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'partners' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Handshake className="w-4 h-4 text-indigo-400" />
            Partner Portal
          </button>

          <button 
            id="tab-btn-captain"
            onClick={() => setActiveTab('captain')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'captain' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Users className="w-4 h-4 text-emerald-400" />
            Captains & Impact
          </button>

          <button 
            id="tab-btn-franchisee"
            onClick={() => setActiveTab('franchisee')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'franchisee' 
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-850 text-white shadow-lg shadow-indigo-500/10 border border-indigo-500/40' 
                : 'text-indigo-400 hover:text-white hover:bg-slate-800/40 border border-indigo-950/20'
            }`}
          >
            <Compass className="w-4 h-4 text-amber-400 animate-pulse" />
            Franchisee Portal
          </button>

          <button 
            id="tab-btn-whatsapp"
            onClick={() => setActiveTab('whatsapp')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'whatsapp' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-green-400" />
            WhatsApp Hub
          </button>

          <button 
            id="tab-btn-mobile-dashboard"
            onClick={() => setActiveTab('mobile_dashboard')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'mobile_dashboard' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Smartphone className="w-4 h-4 text-yellow-400 animate-pulse" />
            Mobile OS Menu
          </button>

          <button 
            id="tab-btn-app-store"
            onClick={() => setActiveTab('app_store')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'app_store' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-indigo-400" />
            Business Apps
          </button>

          <button 
            id="tab-btn-progress-loop"
            onClick={() => setActiveTab('progress_loop')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'progress_loop' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-500" />
            Trader Journey
          </button>

          <button 
            id="tab-btn-field-agent"
            onClick={() => setActiveTab('field_agent')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'field_agent' 
                ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Compass className="w-4 h-4 text-emerald-400" />
            Field Onboarding
          </button>

          <button 
            id="tab-btn-municipality-os"
            onClick={() => setActiveTab('municipality_os')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'municipality_os' 
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-800 text-white shadow-lg shadow-indigo-500/15 border border-indigo-500/30' 
                : 'text-indigo-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Layers className="w-4 h-4 text-indigo-400 animate-pulse" />
            Municipality OS
          </button>

          <button 
            id="tab-btn-agency-portal"
            onClick={() => setActiveTab('agency_portal')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'agency_portal' 
                ? 'bg-gradient-to-r from-teal-600 to-teal-850 text-white shadow-lg shadow-teal-500/15 border border-teal-500/30' 
                : 'text-teal-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Award className="w-4 h-4 text-teal-400" />
            Agency CRM
          </button>

          {isAdmin && (
            <>
              <button 
                id="tab-btn-automations"
                onClick={() => setActiveTab('automations')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
                  activeTab === 'automations' 
                    ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Radio className="w-4 h-4 text-pink-400" />
                Marketing Automations
              </button>

              <button 
                id="tab-btn-email"
                onClick={() => setActiveTab('email_dashboard')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
                  activeTab === 'email_dashboard' 
                    ? 'bg-blue-600 text-white shadow shadow-blue-500/10' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Mail className="w-4 h-4 text-sky-400" />
                Email Ops Centre
              </button>

              <button 
                id="tab-btn-revenue"
                onClick={() => setActiveTab('revenue')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
                  activeTab === 'revenue' 
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg' 
                    : 'text-emerald-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
                }`}
              >
                <Coins className="w-4 h-4" />
                Revenue & Gateways
              </button>

              <button 
                id="tab-btn-command"
                onClick={() => setActiveTab('command')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
                  activeTab === 'command' 
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg' 
                    : 'text-indigo-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
                }`}
              >
                <Terminal className="w-4 h-4 text-indigo-400" />
                Command Centre
              </button>
            </>
          )}

          <button 
            id="tab-btn-commerce"
            onClick={() => setActiveTab('commerce')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'commerce' 
                ? 'bg-gradient-to-r from-emerald-600 to-teal-650 text-white shadow-lg' 
                : 'text-emerald-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
            POS & Retail
          </button>

          <button 
            id="tab-btn-advisor"
            onClick={() => setActiveTab('advisor')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'advisor' 
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg' 
                : 'text-indigo-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
            }`}
          >
            <Brain className="w-4 h-4 text-indigo-400" />
            AI Advisors
          </button>

          <button 
            id="tab-btn-wallet"
            onClick={() => setActiveTab('wallet')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'wallet' 
                ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-lg' 
                : 'text-amber-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
            }`}
          >
            <Wallet className="w-4 h-4 text-amber-400" />
            My Wallet
          </button>

          <button 
            id="tab-btn-wow"
            onClick={() => setActiveTab('wow_onboarding')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'wow_onboarding' 
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg' 
                : 'text-indigo-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
            }`}
          >
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            WOW Onboarding
          </button>

          <button 
            id="tab-btn-public-profile"
            onClick={() => setActiveTab('public_profile')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xxs font-extrabold uppercase tracking-widest transition-all ${
              activeTab === 'public_profile' 
                ? 'bg-gradient-to-r from-teal-600 to-teal-700 text-white shadow-lg' 
                : 'text-teal-400 hover:text-white hover:bg-slate-800/40 border border-slate-950/45'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            Public DNA Profile
          </button>
        </div>
      </nav>

      {/* CORE WORKSPACE ENVIRONMENT */}
      <main className={`flex-grow p-6 lg:p-8 max-w-7xl mx-auto w-full grid grid-cols-1 ${activeTab === 'home' ? 'lg:grid-cols-4' : ''} gap-6 relative`} id="main-content-layout">
        
        {/* INNER SCENE LEFT CONTENT (3 COLS or Full Width) */}
        <div className={`${activeTab === 'home' ? 'lg:col-span-3' : 'lg:col-span-4'} space-y-6`}>
          
          {/* CONDITIONAL SUBVIEWS */}
          {activeTab === 'home' && (
            <div className="space-y-6 animate-fade-in">
              <HomePortal 
                businessInfo={businessInfo}
                setBusinessInfo={setBusinessInfo}
                setActiveTab={setActiveTab}
                triggerNotification={triggerNotification}
                businessTier={businessTier}
                setBusinessTier={setBusinessTier}
                businessPath={businessPath}
                setBusinessPath={setBusinessPath}
                installedApps={installedApps}
                setInstalledApps={setInstalledApps}
                referralsSentCount={referralsSentCount}
                setReferralsSentCount={setReferralsSentCount}
                referralFriendName={referralFriendName}
                setReferralFriendName={setReferralFriendName}
                referralFriendPhone={referralFriendPhone}
                setReferralFriendPhone={setReferralFriendPhone}
                zoneCaptainStatus={zoneCaptainStatus}
                setZoneCaptainStatus={setZoneCaptainStatus}
                zoneCaptainWard={zoneCaptainWard}
                setZoneCaptainWard={setZoneCaptainWard}
                zoneCaptainSpace={zoneCaptainSpace}
                setZoneCaptainSpace={setZoneCaptainSpace}
                calcLoaves={calcLoaves}
                setCalcLoaves={setCalcLoaves}
                calcMaize={calcMaize}
                setCalcMaize={setCalcMaize}
                calcOil={calcOil}
                setCalcOil={setCalcOil}
              />
            </div>
          )}

          {activeTab === 'ledger' && (
            <div className="space-y-6 animate-fade-in">
              <BusinessDashboard 
                businessInfo={businessInfo}
                salesList={salesList}
                inventoryList={inventoryList}
                onLogSale={handleLogSaleAction}
                onDeleteSale={handleDeleteSaleAction}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
                <BusinessInventory 
                inventoryList={inventoryList}
                onRestockItem={handleRestockInventoryAction}
                onAddNewInventory={handleAddNewItemAction}
                />
                
                <BookkeepingModule 
                  entries={bookkeepingEntries}
                  onAddEntry={handlePostBookkeepingEntry}
                  onDeleteEntry={handleDeleteBookkeepingEntry}
                />
              </div>
            </div>
          )}

          {activeTab === 'roadmap' && (
            <div className="space-y-6 animate-fade-in">
              <TransformationDashboard 
                businessInfo={businessInfo}
                activeMissions={activeMissions}
                onTriggerMissionAction={handleMissionAction}
                onAdvanceStage={handleAdvanceStageAction}
                triggerNotification={triggerNotification}
                onUpdateBusinessFields={(fields) => setBusinessInfo(prev => ({ ...prev, ...fields }))}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  <WhatsAppOS 
                    businessInfo={businessInfo}
                    salesList={salesList}
                  />
                </div>
                
                <div className="bg-slate-900 border border-slate-805 p-5 rounded-2xl shadow-xl flex flex-col justify-between gap-4 h-[580px]" id="growth-coach-widget-tips">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 border-b border-slate-805 pb-3">
                      <Sparkles className="w-5 h-5 text-yellow-400" />
                      <h4 className="font-extrabold text-sm text-white">Daily Growth Directives</h4>
                    </div>
                    
                    <p className="text-xs text-slate-400 font-sans leading-relaxed">
                      Coach Thokozani analyzes your Gugulethu stock, sales consistency and bylaws requirements overnight to formulate micro-credentials.
                    </p>

                    <div className="space-y-3 pt-2 text-xxs font-sans">
                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="font-extrabold text-blue-400 block uppercase">1. Operational Compliance</span>
                        <p className="text-slate-400 leading-relaxed">Integrate your CIPC proposed names to trigger legal BBBEE status boosts.</p>
                      </div>

                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="font-extrabold text-emerald-400 block uppercase">2. Shared Procurement</span>
                        <p className="text-slate-400 leading-relaxed font-sans">Pooling logistics for white bread with nearby outlets slashes delivery margins by 22%.</p>
                      </div>

                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="font-extrabold text-purple-400 block uppercase">3. Continuity proving</span>
                        <p className="text-slate-400 leading-relaxed">Maintaining continuous ledger checks monthly proves transaction velocity to microfinance systems.</p>
                      </div>
                    </div>
                  </div>

                  <span className="text-[9px] text-[#00a884] font-black uppercase text-center block py-1.5 bg-[#00a884]/10 border border-[#00a884]/25 rounded">
                    Thokozani Bot Connected ✓
                  </span>
                </div>
              </div>

              <BenchmarkDashboard businessId="b-gugulethu-trader" />
            </div>
          )}

          {activeTab === 'compliance' && (
            <div className="space-y-6 animate-fade-in">
              <ComplianceTracker 
                businessInfo={businessInfo}
                contracts={contracts}
                onCIPCRegister={handleCipcRegistration}
                onBankAccountOpen={handleSmeBankAccountOpening}
                onApplyPermit={handleApplyMunicipalPermit}
                onSaveSLA={handleSaveSLAContract}
                onDeleteSLA={handleVoidSLAContract}
              />
              
              <BankAccountStatus businessId={businessInfo.id || 'b-gugulethu-trader'} />
              
              <HumanEscalation 
                contracts={contracts}
                onEscalateSLA={handleEscalateSLAAction}
              />
            </div>
          )}

          {activeTab === 'procure' && (
            <div className="space-y-6 animate-fade-in">
              <SupplierNetwork 
                suppliers={suppliersList}
                wholesalers={wholesalersList}
                onAddToCart={handleAddToCartAction}
                cartCount={cartCount}
                onOnboardSupplier={(newSup, newItems) => {
                  setSuppliersList(prev => [newSup, ...prev]);
                  setWholesalersList(prev => [...newItems, ...prev]);
                  triggerNotification(
                    "Supplier Dynamic Onboarding ✓", 
                    `Corporate wholesaler ${newSup.name} listed with verified SLA lines!`, 
                    "success"
                  );
                }}
              />
            </div>
          )}

          {activeTab === 'funding' && (
            <div className="space-y-6 animate-fade-in">
              <FundingPassport 
                businessInfo={businessInfo}
                salesList={salesList}
              />

              <FundingPipeline 
                businessInfo={businessInfo}
                onApplyFunding={(partner) => triggerNotification("Capital Disbursed!", `Requested reorder micro-loan processing at ${partner}.`, "success")}
                onAdvanceTrustScore={(increase) => {
                  setBusinessInfo(prev => ({
                    ...prev,
                    trustScore: Math.min(100, prev.trustScore + increase)
                  }));
                }}
              />

              <FundingReadinessDashboard 
                businessInfo={businessInfo}
                salesList={salesList}
              />
            </div>
          )}

          {activeTab === 'help' && (
            <div className="space-y-6 animate-fade-in">
              <BusinessSupportPage 
                score={businessInfo.trustScore}
                businessName={businessInfo.name}
                contracts={contracts}
                onEscalateSLA={handleEscalateSLAAction}
                onAdvanceTrustScore={(increase) => {
                  setBusinessInfo(prev => ({
                    ...prev,
                    trustScore: Math.min(100, prev.trustScore + increase)
                  }));
                }}
                triggerNotification={triggerNotification}
              />
            </div>
          )}

          {activeTab === 'passport' && (
            <div className="space-y-6 animate-fade-in">
              <BusinessContactCard 
                businessInfo={businessInfo}
                triggerNotification={triggerNotification}
              />
              <BusinessPassportView 
                businessId="b-gugulethu-trader" 
                triggerNotification={triggerNotification} 
              />
              <DataSubjectRights 
                businessId="b-gugulethu-trader" 
                triggerNotification={triggerNotification} 
              />
            </div>
          )}

          {activeTab === 'investor' && (
            <div className="space-y-6 animate-fade-in">
              <InvestorPitchHub 
                onTriggerNotification={triggerNotification} 
              />
            </div>
          )}

          {activeTab === 'funder' && (
            <div className="space-y-6 animate-fade-in">
              {/* Premium Institutional View Overview */}
              <div className="bg-gradient-to-br from-indigo-900 to-indigo-950 p-6 rounded-3xl border border-indigo-805 shadow-xl">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <span className="p-1 px-2.5 bg-indigo-805 rounded-full text-xs font-mono">Institutional View</span>
                  Township SME Capital Portfolio Analytics
                </h3>
                <p className="text-xs text-indigo-200 mt-1">Live compliance oversight, risk scoring segments and regional economic activity level metrics across township hubs.</p>
              </div>

              <FunderDashboard 
                onTriggerNotification={(msg, type) => {
                  triggerNotification(
                    "Institutional Fund", 
                    msg, 
                    type === 'alert' ? 'alert' : 'success'
                  );
                }}
              />

              <div className="border-t border-slate-800 pt-6">
                <div className="bg-slate-950 p-5 rounded-3xl border border-slate-850/60 mb-6">
                  <h4 className="font-bold text-slate-100 text-sm">Onboarding Wizard & Funder Partnership Tiers</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Formal private and development finance capital providers subscribe to active API pipelines below.</p>
                </div>
                <FunderHub 
                  onTriggerNotification={(msg, type) => {
                    let mappedType: 'success' | 'alert' | 'info' = 'info';
                    if (type === 'success') mappedType = 'success';
                    if (type === 'warning' || type === 'error') mappedType = 'alert';
                    triggerNotification(
                      type === 'success' ? "Funder Verification ✓" : "Funder Portal System", 
                      msg, 
                      mappedType
                    );
                  }}
                />
              </div>
            </div>
          )}

          {activeTab === 'partners' && (
            <div className="space-y-6 animate-fade-in">
              <PartnerPortal />
            </div>
          )}

          {activeTab === 'municipality_os' && (
            <div className="space-y-6 animate-fade-in">
              <MunicipalityOS 
                onTriggerNotification={(msg, type) => triggerNotification("Municipal OS", msg, type)} 
              />
            </div>
          )}

          {activeTab === 'agency_portal' && (
            <div className="space-y-6 animate-fade-in">
              <AgencyPortal 
                onTriggerNotification={(msg, type) => triggerNotification("Agency Portal", msg, type)} 
              />
            </div>
          )}

          {activeTab === 'captain' && (
            <div className="space-y-6 animate-fade-in">
              <ZoneCaptainImpact 
                businessId="b-gugulethu-trader" 
                triggerNotification={triggerNotification}
                onUpdateBusinessFields={(fields) => setBusinessInfo(prev => ({ ...prev, ...fields }))}
              />
            </div>
          )}

          {activeTab === 'franchisee' && (
            <div className="space-y-6 animate-fade-in">
              <FranchiseePortal 
                businessInfo={businessInfo}
                triggerNotification={triggerNotification}
                onNavigateToTab={(tab) => setActiveTab(tab)}
              />
            </div>
          )}

          {activeTab === 'automations' && isAdmin && (
            <div className="space-y-6 animate-fade-in">
              <AutomationDashboard />
            </div>
          )}

          {activeTab === 'email_dashboard' && isAdmin && (
            <div className="space-y-6 animate-fade-in">
              <EmailDashboard />
            </div>
          )}

          {activeTab === 'whatsapp' && (
            <div className="space-y-6 animate-fade-in">
              <WhatsAppFirstDashboard 
                businessInfo={businessInfo}
                triggerNotification={triggerNotification}
              />
            </div>
          )}

          {activeTab === 'mobile_dashboard' && (
            <div className="space-y-6 animate-fade-in">
              <MobileDashboard 
                businessId="b-gugulethu-trader"
                onTriggerNotification={(msg, type) => triggerNotification("Mobile Bento", msg, type === 'alert' ? 'alert' : 'success')}
                onNavigateToTab={(tab) => setActiveTab(tab as any)}
              />
            </div>
          )}

          {activeTab === 'app_store' && (
            <div className="space-y-6 animate-fade-in">
              <BusinessAppsStore 
                onTriggerNotification={(msg, type) => triggerNotification("Business Apps Store", msg, type === 'info' ? 'info' : 'success')}
              />
            </div>
          )}

          {activeTab === 'progress_loop' && (
            <div className="space-y-6 animate-fade-in">
              <ProgressTimeline 
                businessId="b-gugulethu-trader"
                onTriggerNotification={(msg, type) => triggerNotification("Journey Timeline", msg, 'info')}
              />
            </div>
          )}

          {activeTab === 'field_agent' && (
            <div className="space-y-6 animate-fade-in">
              <FieldAgentApp 
                onTriggerNotification={(msg, type) => triggerNotification("Ambassador Hub", msg, type)}
              />
            </div>
          )}

          {activeTab === 'academy' && (
            <div className="space-y-6 animate-fade-in">
              <AcademyDashboard 
                businessType={businessPath}
                tier={businessTier}
                onUpgradePrompt={() => {
                  setActiveTab('tiers');
                  triggerNotification("Upgrade Requested", "Opened Tier Selection panel to progress.", "info");
                }}
                triggerNotification={triggerNotification}
              />
            </div>
          )}

          {activeTab === 'tiers' && (
            <div className="space-y-6 animate-fade-in">
              {/* Path Selection Onboarding */}
              <PathSelection 
                currentPath={businessPath}
                onSelectPath={(path) => {
                  setBusinessPath(path);
                  localStorage.setItem('trader_os_path', path);
                  triggerNotification(
                    "Business Path Selected!", 
                    `Switched Kasi Connected OS viewpoint to ${path === 'spaza' ? 'Spaza Shop Owner' : 'Small Business Growth'}. Dashboard adjusted.`, 
                    "success"
                  );
                }}
              />

              {/* Tier Comparison Matrix */}
              <TierComparison 
                currentTier={businessTier}
                onSelectTier={(tier) => {
                  setBusinessTier(tier);
                  localStorage.setItem('trader_os_tier', tier);
                  triggerNotification(
                    "Plan Tier Upgraded! 🚀", 
                    `Welcome to ${tier === 'tier2' ? 'Growth Scale (R199/mo)' : 'Custom SME Enterprise'} status! High-velocity features unlocked.`, 
                    "success"
                  );
                }}
              />
            </div>
          )}

          {activeTab === 'benefits' && (
            <div className="space-y-6 animate-fade-in">
              <FreeBenefitsHub 
                businessInfo={businessInfo}
                triggerNotification={triggerNotification}
                onNavigateToTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-6 animate-fade-in">
              <AboutPage 
                onNavigate={setActiveTab}
                triggerNotification={triggerNotification}
              />
            </div>
          )}

          {activeTab === 'revenue' && isAdmin && (
            <div className="space-y-6 animate-fade-in">
              <RevenueDashboard 
                ownerSession={userSession || undefined}
                triggerNotification={triggerNotification}
                onNavigate={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'command' && isAdmin && (
            <div className="space-y-6 animate-fade-in">
              <CommandCentre 
                triggerNotification={triggerNotification}
              />
            </div>
          )}

          {activeTab === 'wow_onboarding' && (
            <div className="space-y-6 animate-fade-in">
              <First15Minutes 
                businessId="b-gugulethu-trader"
                onGoToDashboard={() => setActiveTab('home')}
                triggerNotification={(msg, type) => triggerNotification("Onboarding Wizard", msg, type)}
                businessInfo={businessInfo}
                onUpdateBusinessInfo={setBusinessInfo}
              />
            </div>
          )}

          {activeTab === 'public_profile' && (
            <div className="space-y-6 animate-fade-in">
              <BusinessDirectory />
            </div>
          )}

          {activeTab === 'commerce' && (
            <div className="space-y-6 animate-fade-in">
              <CoreCommerceDashboard 
                triggerNotification={triggerNotification}
                onNavigateToWallet={() => setActiveTab('wallet')}
              />
            </div>
          )}

          {activeTab === 'advisor' && (
            <div className="space-y-6 animate-fade-in">
              <AIAdvisorDashboard 
                triggerNotification={triggerNotification}
                onNavigateToTab={setActiveTab}
              />
            </div>
          )}

          {activeTab === 'wallet' && (
            <div className="space-y-6 animate-fade-in">
              <WalletDashboard 
                triggerNotification={triggerNotification}
                onNavigateToTab={setActiveTab}
              />
            </div>
          )}

        </div>

        {/* INNER SCENE RIGHT NOTIFICATION PANEL (1 COL) - Only visible on Home page */}
        {activeTab === 'home' && (
          <div className="space-y-6 animate-fade-in">
            <NotificationCenter 
              notifications={notifications}
              onClearNotification={handleClearNotification}
            />
            
            {/* QUICK CREDENTIAL SECURITY BOX */}
            <div className="bg-slate-900 border border-slate-805 p-5 rounded-2xl shadow-xl text-center space-y-3.5" id="secure-cert-box">
              <div className="w-12 h-12 bg-blue-600/10 border border-blue-500/25 rounded-full flex items-center justify-center text-blue-400 mx-auto animate-pulse">
                <ShieldCheck className="w-6 h-6" />
              </div>
              
              <div className="space-y-1">
                <span className="text-xs font-black text-slate-205 block uppercase tracking-wider">SMME411 Encrypted Registry</span>
                <span className="text-[10px] text-slate-500 block leading-normal font-sans">
                  Secure double-ledger framework verifies operational data on decentralized network parameters.
                </span>
              </div>

              <span className="text-[9px] bg-slate-950 text-slate-400 px-2 py-0.5 rounded border border-slate-800 font-mono tracking-widest block uppercase select-none">
                Client Encrypted Secure
              </span>
            </div>
          </div>
        )}

      </main>

      {/* RICH COHESIVE FOOTER BAR */}
      <FooterAboutUs 
        onNavigate={setActiveTab}
        triggerNotification={triggerNotification}
      />

      {/* MODULE DIALOGS OVERLAY PORTALS */}
      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        authMode={authMode}
        setAuthMode={setAuthMode}
        onAuthenticate={(session) => {
          setUserSession({
            isLoggedIn: true,
            owner: session.owner,
            businessName: session.businessName,
            email: session.email,
            role: session.role
          });
          setBusinessInfo(prev => ({
            ...prev,
            owner: session.owner,
            name: session.businessName,
            registered: true,
            stage: session.role === 'trader' ? 'registered' : 'compliant',
            industry: session.industry || prev.industry,
            businessType: session.businessType || prev.businessType
          }));
        }}
        triggerNotification={triggerNotification}
      />

      <BlogModal 
        blogId={activeBlogId}
        onClose={() => setActiveBlogId(null)}
        triggerNotification={triggerNotification}
      />

    </div>
  );
}
