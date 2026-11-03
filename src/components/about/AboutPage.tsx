import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Card } from '../ui/Card';
import { 
  Shield, 
  Users, 
  TrendingUp, 
  Globe, 
  Award, 
  Heart,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Building2,
  Lock,
  UserCheck,
  MapPin,
  Map,
  Coins,
  Briefcase,
  ArrowLeft,
  X,
  Calculator,
  Play,
  BookOpen,
  Smartphone,
  Loader2,
  Check,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { PublicSuccessStories } from '../stories/PublicSuccessStories';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';

export interface TownshipData {
  id: string;
  name: string;
  province: string;
  hub: 'WC' | 'GP' | 'KZN' | 'EC';
  hubName: string;
  spazas: number;
  funding: string;
  jobs: number;
  avgScore: number;
  x: number; // percentage coordinate width
  y: number; // percentage coordinate height
}

export const TOWNSHIPS_DATA: TownshipData[] = [
  // Western Cape (WC) - Hub: Cape Town Metro
  { id: 'khayelitsha', name: 'Khayelitsha', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 310, funding: 'R 2.1M', jobs: 250, avgScore: 88, x: 22, y: 78 },
  { id: 'gugulethu', name: 'Gugulethu', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 184, funding: 'R 1.2M', jobs: 120, avgScore: 82, x: 18, y: 73 },
  { id: 'mitchells-plain', name: 'Mitchells Plain', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 150, funding: 'R 1.0M', jobs: 110, avgScore: 80, x: 20, y: 84 },
  { id: 'langa', name: 'Langa', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 120, funding: 'R 850k', jobs: 90, avgScore: 84, x: 25, y: 69 },
  { id: 'nyanga', name: 'Nyanga', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 85, funding: 'R 500k', jobs: 65, avgScore: 75, x: 14, y: 79 },
  { id: 'delft', name: 'Delft', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 110, funding: 'R 760k', jobs: 85, avgScore: 76, x: 28, y: 74 },
  { id: 'philippi', name: 'Philippi', province: 'Western Cape', hub: 'WC', hubName: 'Cape Town Metro', spazas: 95, funding: 'R 640k', jobs: 75, avgScore: 75, x: 16, y: 82 },

  // Gauteng (GP) - Hub: Gauteng Metro
  { id: 'soweto', name: 'Soweto', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 380, funding: 'R 2.8M', jobs: 290, avgScore: 85, x: 48, y: 22 },
  { id: 'alexandra', name: 'Alexandra', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 140, funding: 'R 950k', jobs: 95, avgScore: 79, x: 55, y: 18 },
  { id: 'tembisa', name: 'Tembisa', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 210, funding: 'R 1.4M', jobs: 160, avgScore: 81, x: 58, y: 14 },
  { id: 'diepsloot', name: 'Diepsloot', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 115, funding: 'R 780k', jobs: 85, avgScore: 76, x: 42, y: 15 },
  { id: 'mamelodi', name: 'Mamelodi', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 130, funding: 'R 900k', jobs: 95, avgScore: 80, x: 62, y: 10 },
  { id: 'katlehong', name: 'Katlehong', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 105, funding: 'R 720k', jobs: 75, avgScore: 78, x: 52, y: 30 },
  { id: 'soshanguve', name: 'Soshanguve', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 90, funding: 'R 610k', jobs: 70, avgScore: 77, x: 46, y: 8 },
  { id: 'sebokeng', name: 'Sebokeng', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 80, funding: 'R 540k', jobs: 60, avgScore: 75, x: 44, y: 35 },
  { id: 'vosloorus', name: 'Vosloorus', province: 'Gauteng', hub: 'GP', hubName: 'Gauteng Metro', spazas: 78, funding: 'R 510k', jobs: 55, avgScore: 76, x: 59, y: 28 },

  // KwaZulu-Natal (KZN) - Hub: Durban Metro
  { id: 'umlazi', name: 'Umlazi', province: 'KwaZulu-Natal', hub: 'KZN', hubName: 'Durban Metro', spazas: 190, funding: 'R 1.1M', jobs: 140, avgScore: 83, x: 82, y: 48 },
  { id: 'kwamashu', name: 'KwaMashu', province: 'KwaZulu-Natal', hub: 'KZN', hubName: 'Durban Metro', spazas: 110, funding: 'R 750k', jobs: 80, avgScore: 77, x: 86, y: 42 },
  { id: 'inanda', name: 'Inanda', province: 'KwaZulu-Natal', hub: 'KZN', hubName: 'Durban Metro', spazas: 95, funding: 'R 600k', jobs: 70, avgScore: 76, x: 88, y: 36 },
  { id: 'phoenix', name: 'Phoenix', province: 'KwaZulu-Natal', hub: 'KZN', hubName: 'Durban Metro', spazas: 85, funding: 'R 590k', jobs: 65, avgScore: 81, x: 91, y: 44 },

  // Eastern Cape (EC) - Hub: East London/Gqeberha
  { id: 'mdantsane', name: 'Mdantsane', province: 'Eastern Cape', hub: 'EC', hubName: 'East London/Gqeberha', spazas: 75, funding: 'R 450k', jobs: 50, avgScore: 78, x: 64, y: 82 },
  { id: 'motherwell', name: 'Motherwell', province: 'Eastern Cape', hub: 'EC', hubName: 'East London/Gqeberha', spazas: 60, funding: 'R 380k', jobs: 40, avgScore: 74, x: 56, y: 90 }
];

interface AboutPageProps {
  onNavigate?: (tab: any) => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  /** Set to false when embedded inside a page that already renders the site Header/Footer (e.g. HomePortal's "about" tab). Defaults to true for the standalone /about route. */
  showChrome?: boolean;
}

interface PublicImpactStats {
  total_businesses: number;
  total_funding_unlocked: number;
  businesses_funded: number;
  jobs_created: number;
  compliance_achieved: number;
}

// When this page is mounted standalone at /about (no onNavigate from a
// parent shell), these buttons used to silently no-op. Each tab name maps
// to the closest real standalone route so they still go somewhere.
const STANDALONE_ROUTE_FOR_TAB: Record<string, string> = {
  compliance: '/verification',
  partners: '/community',
  procure: '/commerce',
  funding: '/funder',
  home: '/'
};

export default function AboutPage({ onNavigate, triggerNotification, showChrome = true }: AboutPageProps) {
  const navigate = useNavigate();
  const goToTab = (tab: string) => {
    if (onNavigate) {
      onNavigate(tab);
    } else {
      navigate(STANDALONE_ROUTE_FOR_TAB[tab] || '/');
    }
  };
  const [selectedHub, setSelectedHub] = useState<'ALL' | 'WC' | 'GP' | 'KZN' | 'EC'>('ALL');
  const [hoveredTownship, setHoveredTownship] = useState<TownshipData | null>(null);
  const [impactStats, setImpactStats] = useState<PublicImpactStats | null>(null);

  // Real, unauthenticated aggregate platform numbers -- replaces the
  // fabricated "2,500+ Businesses Supported / R12.4M Funding Unlocked"
  // stats that used to be hardcoded here regardless of actual usage.
  useEffect(() => {
    fetch('/api/public/stats')
      .then(res => res.json())
      .then(data => {
        if (data?.success) setImpactStats(data);
      })
      .catch(() => {});
  }, []);

  // Ecosystem Hub Playground states
  const [activeEcosystemTab, setActiveEcosystemTab] = useState<'sefa' | 'nyda' | 'seda' | 'tyme' | 'ozow' | null>(null);

  // 1. SEFA Sandbox States
  const [sefaLoanType, setSefaLoanType] = useState<'spaza' | 'coop' | 'youth'>('spaza');
  const [sefaAmount, setSefaAmount] = useState(15000);
  const [sefaLoading, setSefaLoading] = useState(false);
  const [sefaLog, setSefaLog] = useState<string[]>([]);
  const [sefaVetted, setSefaVetted] = useState(false);

  // 2. NYDA Sandbox States
  const [nydaAge, setNydaAge] = useState(25);
  const [nydaSector, setNydaSector] = useState('retail');
  const [nydaLoading, setNydaLoading] = useState(false);
  const [nydaMatched, setNydaMatched] = useState(false);

  // 3. SEDA Sandbox States
  const [sedaSelectedCourse, setSedaSelectedCourse] = useState(0);
  const [sedaEnrolledCourses, setSedaEnrolledCourses] = useState<Record<number, boolean>>({});
  const [sedaLoading, setSedaLoading] = useState(false);

  // 4. TymeBank Sandbox States
  const [tymeBalance, setTymeBalance] = useState(12450.00);
  const [tymeTransactions, setTymeTransactions] = useState<Array<{ id: string; desc: string; amount: number; time: string }>>([
    { id: 'tx-104', desc: 'Card Purchase (POS Term 01)', amount: 120.00, time: '10:14 AM' },
    { id: 'tx-103', desc: 'Card Purchase (POS Term 02)', amount: 350.00, time: '09:45 AM' },
    { id: 'tx-102', desc: 'Settlement Payout', amount: -1500.00, time: 'Yesterday' }
  ]);
  const [tymeSyncLoading, setTymeSyncLoading] = useState(false);
  const [tymeSyncDone, setTymeSyncDone] = useState(false);

  // 5. Ozow Sandbox States
  const [ozowAmount, setOzowAmount] = useState(150);
  const [ozowRef, setOzowRef] = useState('Weekly Spaza Stock');
  const [ozowQRGenerated, setOzowQRGenerated] = useState(false);
  const [ozowPaymentLoading, setOzowPaymentLoading] = useState(false);
  const [ozowPaymentSuccess, setOzowPaymentSuccess] = useState(false);

  // Action simulated triggers
  const handleSefaVerify = () => {
    setSefaLoading(true);
    setSefaVetted(false);
    setSefaLog(['🔄 Pinging SEFA wholesale lending channel...']);
    
    setTimeout(() => {
      setSefaLog(prev => [...prev, '🛰️ Connecting to Department of Small Business Development...']);
    }, 800);

    setTimeout(() => {
      setSefaLog(prev => [...prev, '📊 Extracting active SMME411 Trust Ledger score...']);
    }, 1600);

    setTimeout(() => {
      setSefaLog(prev => [
        ...prev,
        '✓ Trust score validated: OK (Gold Tier Compliance Checked)',
        `✓ Loan cap validation: Requested R${sefaAmount.toLocaleString()} is within program parameters.`,
        '🎉 PRE-VETTED! recommended annual interest rate of 5.0%.'
      ]);
      setSefaLoading(false);
      setSefaVetted(true);
      if (triggerNotification) {
        triggerNotification("SEFA Pre-Vet Approved", `Pre-qualified for Spaza Support loan at 5% interest rate.`, "success");
      }
    }, 3000);
  };

  const handleNydaAudit = () => {
    setNydaLoading(true);
    setNydaMatched(false);

    setTimeout(() => {
      setNydaLoading(false);
      setNydaMatched(true);
      if (triggerNotification) {
        triggerNotification("NYDA Match Found", "Found 3 youth enterprise grant matching schemes.", "success");
      }
    }, 1800);
  };

  const handleSedaEnrol = (courseId: number) => {
    setSedaLoading(true);
    
    setTimeout(() => {
      setSedaEnrolledCourses(prev => ({ ...prev, [courseId]: true }));
      setSedaLoading(false);
      if (triggerNotification) {
        triggerNotification("Enrolled Successfully", `Course added to your compliance learning record.`, "success");
      }
    }, 1500);
  };

  const handleTymeCardSwipe = () => {
    const randomAmounts = [85.50, 110.00, 240.00, 45.00, 315.20];
    const selectedAmt = randomAmounts[Math.floor(Math.random() * randomAmounts.length)];
    const newTx = {
      id: `tx-${Math.floor(Math.random() * 1000) + 200}`,
      desc: `Card Swipe (POS Term 01)`,
      amount: selectedAmt,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setTymeBalance(prev => prev + selectedAmt);
    setTymeTransactions(prev => [newTx, ...prev]);
    if (triggerNotification) {
      triggerNotification("POS Transaction Simulated", `Deposited +R${selectedAmt} into TymeBank merchant ledger.`, "success");
    }
  };

  const handleTymeSync = () => {
    setTymeSyncLoading(true);
    setTymeSyncDone(false);

    setTimeout(() => {
      setTymeSyncLoading(false);
      setTymeSyncDone(true);
      if (triggerNotification) {
        triggerNotification("Ledger Synced", "TymeBank statements successfully encrypted & synced to Trust score (+35 PTS).", "success");
      }
    }, 2000);
  };

  const handleOzowPay = () => {
    setOzowPaymentLoading(true);

    setTimeout(() => {
      setOzowPaymentLoading(false);
      setOzowPaymentSuccess(true);
      setTymeBalance(prev => prev + Number(ozowAmount));
      setTymeTransactions(prev => [
        {
          id: `tx-${Math.floor(Math.random() * 1000) + 500}`,
          desc: `Ozow EFT Settlement (${ozowRef})`,
          amount: Number(ozowAmount),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...prev
      ]);
      if (triggerNotification) {
        triggerNotification("EFT Settled Instantly", `Instant settlement of R${ozowAmount} completed.`, "success");
      }
    }, 2500);
  };

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (scrollError) {
      console.warn('DOM window.scrollTo is restricted or unavailable:', scrollError);
    }
  }, []);

  return (
    <>
      {showChrome && <Header onNavigate={onNavigate} />}
      <div className="about-page bg-slate-950 text-slate-100 min-h-screen font-sans border border-slate-800 rounded-3xl overflow-hidden mt-6 shadow-2xl relative">
      {/* Top action/navigation bar */}
      <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between pointer-events-auto">
        <BackButton showClose showHome id="about-back-btn" onClick={onNavigate ? () => onNavigate('home') : undefined} />
      </div>
      {/* Hero Section */}
        <section className="relative text-center py-20 px-6 bg-radial from-slate-900 to-slate-950 border-b border-slate-800 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30"></div>
          <div className="relative max-w-4xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 text-xxs font-mono font-bold text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              OUR COMPASSIONATE MISSION
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-100 tracking-tight leading-none">
              About <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent light:from-emerald-600 light:to-teal-600">SMME411</span>
            </h1>
            <p className="text-base md:text-lg text-slate-300 font-sans max-w-2xl mx-auto leading-relaxed">
              We're on a mission to make every South African small business 
              fundable, compliant, and scalable.
            </p>
          </div>
        </section>

        {/* Our Story Section */}
        <section className="py-16 px-6 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight flex items-center gap-2 font-mono">
                <span className="w-1.5 h-6 bg-emerald-500 rounded-full block"></span>
                Our Story
              </h2>
              <p className="text-sm md:text-base text-slate-300 leading-relaxed font-sans first-letter:text-3xl first-letter:font-black first-letter:text-emerald-400">
                SMME411 was born from a simple observation: talented entrepreneurs 
                were failing not because of their ideas, but because they lacked 
                access to formal business infrastructure.
              </p>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed font-sans">
                In 2024, we set out to change that. We built a platform that helps
                spaza shops and small businesses register, get compliant, access
                funding, and grow across townships nationwide.
              </p>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed font-sans">
                Our mission is to formalize the township economy and create 
                generational wealth for South African entrepreneurs.
              </p>
            </div>
            
            {/* Visual Dashboard Card representing Township entrepreneurs */}
            <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 relative shadow-lg space-y-4">
              <div className="absolute top-4 right-4">
                <span className="px-2 py-0.5 rounded-md bg-slate-500/10 border border-slate-500/30 text-[9px] font-mono font-bold text-slate-400">SAMPLE PROFILE</span>
              </div>
              <div className="flex gap-3 items-center">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/40 font-black text-xs text-emerald-400 flex items-center justify-center">
                  TN
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Thokozani Nkwanyana</h4>
                  <span className="text-[10px] text-slate-400">Gugulethu Spaza Traders</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-4 text-xxs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">TRUST SCORE DNA</span>
                  <span className="text-emerald-400 font-bold">940 / 1000 Verified</span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div className="bg-emerald-400 h-full w-[94%]"></div>
                </div>
                <div className="flex justify-between text-slate-400 pt-1">
                  <span>CIPC Active Cert:</span>
                  <span className="text-slate-200">K2024098921/07</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>B-BBEE Status:</span>
                  <span className="text-emerald-400">Level 1 Contributor</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800/60 text-center text-xxs">
                <span className="text-slate-500 font-sans block italic">Illustrative example of what a completed business profile can look like -- not a real customer testimonial.</span>
              </div>
            </div>
          </div>
        </section>

        {/* Mission & Values Section */}
        <section className="bg-slate-900/50 py-16 px-6 border-y border-slate-800">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight font-mono">Our Mission & Values</h2>
              <p className="text-xs text-slate-400 font-sans max-w-xl mx-auto">
                These core pillars direct how we construct software interfaces and support local traders daily.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-slate-950 border border-slate-800 hover:border-emerald-500/20 p-6 rounded-2xl space-y-3 transition-colors duration-200 group flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 transition-colors">
                    <Shield size={24} />
                  </div>
                  <h3 className="font-extrabold text-sm text-white">Trust</h3>
                  <p className="text-xxs text-slate-400 leading-relaxed font-sans font-sans">We build secure systems that verify, audit, and protect every business.</p>
                </div>
                <button 
                  onClick={() => {
                    goToTab('compliance');
                    if (triggerNotification) {
                      triggerNotification("Compliance Station", "Opening Compliance and Registry documents tracker.", "info");
                    }
                  }}
                  className="bg-emerald-950/40 hover:bg-emerald-900/60 hover:text-emerald-300 transition-all py-1 px-3 rounded-lg border border-emerald-800/40 text-[9px] font-mono font-bold text-emerald-400 mt-2 block w-fit cursor-pointer uppercase tracking-wider"
                >
                  Verify Compliance
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 hover:border-emerald-500/20 p-6 rounded-2xl space-y-3 transition-colors duration-200 group flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 transition-colors">
                    <Users size={24} />
                  </div>
                  <h3 className="font-extrabold text-sm text-white">Community</h3>
                  <p className="text-xxs text-slate-400 leading-relaxed font-sans">We succeed ONLY when local township businesses and traders succeed.</p>
                </div>
                <button 
                  onClick={() => {
                    goToTab('partners');
                    if (triggerNotification) {
                      triggerNotification("Traders Network", "Opening Community Captains and Supplier alliance panels.", "info");
                    }
                  }}
                  className="bg-emerald-950/40 hover:bg-emerald-900/60 hover:text-emerald-300 transition-all py-1 px-3 rounded-lg border border-emerald-800/40 text-[9px] font-mono font-bold text-emerald-400 mt-2 block w-fit cursor-pointer uppercase tracking-wider"
                >
                  Traders Hub
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 hover:border-emerald-500/20 p-6 rounded-2xl space-y-3 transition-colors duration-200 group flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 transition-colors">
                    <TrendingUp size={24} />
                  </div>
                  <h3 className="font-extrabold text-sm text-white">Growth</h3>
                  <p className="text-xxs text-slate-400 leading-relaxed font-sans">We create clear formal paths from hand-to-mouth trade to institutional size.</p>
                </div>
                <button 
                  onClick={() => {
                    goToTab('procure');
                    if (triggerNotification) {
                      triggerNotification("Supply Chain Portal", "Acquiring access to collective bulk procurement.", "info");
                    }
                  }}
                  className="bg-emerald-950/40 hover:bg-emerald-900/60 hover:text-emerald-300 transition-all py-1 px-3 rounded-lg border border-emerald-800/40 text-[9px] font-mono font-bold text-emerald-400 mt-2 block w-fit cursor-pointer uppercase tracking-wider"
                >
                  Bulk Procurement
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 hover:border-emerald-500/20 p-6 rounded-2xl space-y-3 transition-colors duration-200 group flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 transition-colors">
                    <Globe size={24} />
                  </div>
                  <h3 className="font-extrabold text-sm text-white">Access</h3>
                  <p className="text-xxs text-slate-400 leading-relaxed font-sans">We render high-quality logistics tools and financial credit available to everyone.</p>
                </div>
                <button 
                  onClick={() => {
                    goToTab('funding');
                    if (triggerNotification) {
                      triggerNotification("Funding Readiness", "Opening direct SEFA micro-grant evaluation checklist.", "info");
                    }
                  }}
                  className="bg-emerald-950/40 hover:bg-emerald-900/60 hover:text-emerald-300 transition-all py-1 px-3 rounded-lg border border-emerald-800/40 text-[9px] font-mono font-bold text-emerald-400 mt-2 block w-fit cursor-pointer uppercase tracking-wider"
                >
                  Explore Funding
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Impact Section */}
        <section className="py-16 px-6 max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-black text-white uppercase tracking-tight font-mono">Our Tested Impact</h2>
            <p className="text-xs text-slate-400 font-sans max-w-xl mx-auto">
              Real, platform-wide aggregate numbers -- no per-business detail is shown here.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-1">
              <div className="text-2xl font-black text-emerald-400 font-mono">{impactStats ? impactStats.total_businesses.toLocaleString() : '—'}</div>
              <div className="text-[10px] text-slate-400">Businesses Registered</div>
            </div>
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-1">
              <div className="text-2xl font-black text-emerald-400 font-mono">{impactStats ? `R ${impactStats.total_funding_unlocked.toLocaleString()}` : '—'}</div>
              <div className="text-[10px] text-slate-400">Funding Unlocked</div>
            </div>
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-1">
              <div className="text-2xl font-black text-emerald-400 font-mono">{impactStats ? impactStats.jobs_created.toLocaleString() : '—'}</div>
              <div className="text-[10px] text-slate-400">Jobs Created</div>
            </div>
            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-1">
              <div className="text-2xl font-black text-emerald-400 font-mono">{impactStats ? impactStats.businesses_funded.toLocaleString() : '—'}</div>
              <div className="text-[10px] text-slate-400">Businesses Funded</div>
            </div>
          </div>
        </section>

        {/* Interactive Township Map Section */}
        <section className="py-16 px-6 max-w-6xl mx-auto space-y-8 border-t border-slate-800">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-950/40 border border-indigo-800/40 text-[10px] font-mono font-bold text-indigo-400">
                <Map className="w-3.5 h-3.5" />
                ILLUSTRATIVE MAP
              </div>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight font-mono">Townships We Aim to Serve</h2>
              <p className="text-xs text-slate-400 font-sans max-w-xl">
                A sample, illustrative map of South African townships -- the per-township figures shown here are example data, not live measurements.
              </p>
            </div>

            {/* Region Filtering Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'ALL', label: 'All Republic' },
                { id: 'GP', label: 'Gauteng' },
                { id: 'WC', label: 'Western Cape' },
                { id: 'KZN', label: 'KwaZulu-Natal' },
                { id: 'EC', label: 'Eastern Cape' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedHub(tab.id as any);
                    setHoveredTownship(null); // Reset detail preview on tab shift
                    if (triggerNotification) {
                      triggerNotification("Spatial Map Filtered", `Focused register list onto ${tab.label}.`, "info");
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xxs font-mono uppercase font-black tracking-wider transition-all border ${
                    selectedHub === tab.id
                      ? 'bg-indigo-600 border-indigo-500 text-white shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <Card radius="3xl" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left side: Interactive Map View */}
            <div className="lg:col-span-7 bg-slate-950 rounded-2xl p-4 border border-slate-800 relative min-h-[460px] flex flex-col justify-between overflow-hidden">
              
              {/* Coordinate Grid Sheet Overlay */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#0c1020_1px,transparent_1px),linear-gradient(to_bottom,#0c1020_1px,transparent_1px)] bg-[size:1.5rem_1.5rem] opacity-75"></div>
              
              {/* Decorative Metros Labels in background */}
              <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none opacity-[0.03] text-center">
                <span className="text-6xl font-black font-mono tracking-widest text-indigo-400 block">GAUTENG</span>
                <span className="text-xs font-mono font-bold text-slate-400 block">SUB-GRID REGION 02</span>
              </div>
              <div className="absolute bottom-1/4 left-1/4 -translate-x-1/2 translate-y-1/2 select-none pointer-events-none opacity-[0.03] text-center">
                <span className="text-6xl font-black font-mono tracking-widest text-emerald-400 block">W-CAPE</span>
                <span className="text-xs font-mono font-bold text-slate-400 block">SUB-GRID REGION 01</span>
              </div>
              <div className="absolute top-1/2 right-1/4 translate-x-1/2 -translate-y-1/2 select-none pointer-events-none opacity-[0.03] text-center">
                <span className="text-6xl font-black font-mono tracking-widest text-sky-400 block">KZN</span>
                <span className="text-xs font-mono font-bold text-slate-400 block">SUB-GRID REGION 03</span>
              </div>

              {/* Header inside map */}
              <div className="relative flex justify-between items-center z-10 border-b border-slate-900 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></div>
                  <span className="text-[10px] font-mono tracking-wider uppercase font-bold text-slate-400">South Africa Coverage Projection Map</span>
                </div>
                <div className="text-[9px] font-mono font-bold text-slate-500">
                  METRO MULTIPLEX RESOLUTION
                </div>
              </div>

              {/* Actual Map Area Containing Nodes */}
              <div className="relative flex-grow w-full h-[320px] my-4">
                {/* Visual coordinate lines and regional provincial borders to create a tech-forward coverage feel */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25 animate-pulse-slow" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {/* Glowing South African Outer Contour Path */}
                  <path 
                    d="M 5,45 Q 15,48 20,40 T 40,20 T 55,8 T 75,12 T 95,25 Q 92,35 88,44 T 91,55 T 82,75 T 64,88 T 50,92 T 35,95 Q 25,92 18,85 T 10,70 Z" 
                    fill="none" 
                    stroke="rgba(99, 102, 241, 0.4)" 
                    strokeWidth="1.5" 
                  />
                  {/* Western Cape Province Border Contours */}
                  <path 
                    d="M 10,70 Q 15,72 20,68 T 28,74 T 35,95" 
                    fill="none" 
                    stroke="rgba(99, 102, 241, 0.2)" 
                    strokeWidth="0.75" 
                    strokeDasharray="2,2" 
                  />
                  {/* Eastern Cape Province Border Contours */}
                  <path 
                    d="M 35,95 Q 45,90 52,80 T 64,85" 
                    fill="none" 
                    stroke="rgba(99, 102, 241, 0.2)" 
                    strokeWidth="0.75" 
                    strokeDasharray="2,2" 
                  />
                  {/* KwaZulu-Natal Province Border Contours */}
                  <path 
                    d="M 64,82 Q 72,70 82,60 T 90,52" 
                    fill="none" 
                    stroke="rgba(99, 102, 241, 0.2)" 
                    strokeWidth="0.75" 
                    strokeDasharray="2,2" 
                  />
                  {/* Gauteng/Internal Core Hub Province Border Contours */}
                  <path 
                    d="M 45,28 Q 50,32 58,30 T 62,20" 
                    fill="none" 
                    stroke="rgba(99, 102, 241, 0.25)" 
                    strokeWidth="0.75" 
                    strokeDasharray="2,2" 
                  />
                  
                  {/* Node Network Connection Interlinks */}
                  <line x1="22%" y1="78%" x2="48%" y2="22%" stroke="rgba(99, 102, 241, 0.25)" strokeWidth="1" strokeDasharray="3,3" />
                  <line x1="48%" y1="22%" x2="82%" y2="48%" stroke="rgba(99, 102, 241, 0.25)" strokeWidth="1" strokeDasharray="3,3" />
                  <line x1="82%" y1="48%" x2="64%" y2="82%" stroke="rgba(99, 102, 241, 0.25)" strokeWidth="1" strokeDasharray="3,3" />
                  <line x1="64%" y1="82%" x2="22%" y2="78%" stroke="rgba(99, 102, 241, 0.25)" strokeWidth="1" strokeDasharray="3,3" />
                </svg>

                {/* Major Cities Anchors */}
                <div className="absolute top-[18%] left-[52%] -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none z-10">
                  <div className="px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 text-[8px] font-mono font-bold text-slate-400">Johannesburg GP</div>
                </div>
                <div className="absolute top-[70%] left-[17%] -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none z-10">
                  <div className="px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 text-[8px] font-mono font-bold text-slate-400">Cape Town WC</div>
                </div>
                <div className="absolute top-[40%] left-[84%] -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none z-10">
                  <div className="px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 text-[8px] font-mono font-bold text-slate-400">Durban KZN</div>
                </div>
                <div className="absolute top-[80%] left-[58%] -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none z-10">
                  <div className="px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 text-[8px] font-mono font-bold text-slate-400">Eastern Hub</div>
                </div>

                {/* Interactive Township Nodes */}
                {TOWNSHIPS_DATA.map((township) => {
                  const isFiltered = selectedHub === 'ALL' || township.hub === selectedHub;
                  const isHovered = hoveredTownship?.id === township.id;
                  
                  return (
                    <div
                      key={township.id}
                      style={{ left: `${township.x}%`, top: `${township.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
                        isFiltered ? 'opacity-100 scale-100' : 'opacity-25 scale-75 pointer-events-none'
                      }`}
                      onMouseEnter={() => setHoveredTownship(township)}
                      onMouseLeave={() => setHoveredTownship(null)}
                    >
                      {/* Pulse Ring */}
                      <span className={`absolute inline-flex h-6 w-6 rounded-full -left-2 -top-2 animate-ping opacity-60 ${
                        isHovered ? 'bg-emerald-400/35' : 'bg-indigo-400/10'
                      }`}></span>
                      
                      {/* Interactive Button Anchor */}
                      <button
                        className={`w-2.5 h-2.5 rounded-full relative z-20 cursor-pointer block transition-transform duration-150 ${
                          isHovered 
                            ? 'bg-emerald-400 scale-150 ring-4 ring-emerald-500/30' 
                            : 'bg-indigo-500 ring-2 ring-slate-950 group-hover:bg-indigo-400'
                        }`}
                        aria-label={`Township ${township.name}`}
                      ></button>

                      {/* Micro tooltip title */}
                      <span className={`absolute left-4 top-1/2 -translate-y-1/2 ml-1 px-1.5 py-0.5 rounded bg-slate-950/90 whitespace-nowrap text-[8px] font-mono font-bold tracking-tight text-slate-300 border border-slate-800 shadow pointer-events-none transition-opacity duration-200 ${
                        isHovered ? 'opacity-100 z-30' : 'opacity-0 z-0'
                      }`}>
                        {township.name} ({township.avgScore}%)
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Bottom legend block */}
              <div className="relative text-[9px] font-mono text-slate-500 flex justify-between pt-2 border-t border-slate-900 z-10">
                <div className="flex gap-4">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 block"></span>
                    Township Node
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 block"></span>
                    Active Hover Selection
                  </span>
                </div>
                <span>Total Nodes: {TOWNSHIPS_DATA.length} Active Registers</span>
              </div>
            </div>

            {/* Right side: Dynamic Statistics */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              
              {/* Dynamic Context Header */}
              <div className="space-y-4">
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-widest block">
                    {hoveredTownship ? '📍 Live Inspecting' : '📈 Spatial Summary'}
                  </span>
                  <h3 className="text-lg font-black text-white leading-tight font-mono">
                    {hoveredTownship ? hoveredTownship.name : `${selectedHub === 'ALL' ? 'Total Active Regions' : TOWNSHIPS_DATA.find(t => t.hub === selectedHub)?.province + ' Hub'}`}
                  </h3>
                  <div className="flex gap-1.5 items-center text-xs text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      {hoveredTownship 
                        ? `${hoveredTownship.province} (South Africa)` 
                        : `${TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).length} Townships Registered`}
                    </span>
                  </div>
                </div>

                {/* Grid of details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-950 border border-slate-800/60 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Registered Spazas</span>
                    <div className="text-xl font-black text-white font-mono flex items-baseline gap-1">
                      {hoveredTownship 
                        ? hoveredTownship.spazas 
                        : TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).reduce((sum, t) => sum + t.spazas, 0)}
                    </div>
                    <span className="text-[9px] text-slate-500 font-sans block">Onboarded Traders</span>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800/60 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Capital Unlocked</span>
                    <div className="text-xl font-black text-emerald-400 font-mono">
                      {hoveredTownship 
                        ? hoveredTownship.funding 
                        : (() => {
                            const filtered = TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub);
                            const val = filtered.reduce((sum, t) => {
                              const r = t.funding.replace('R ', '').trim();
                              if (r.endsWith('M')) return sum + parseFloat(r.replace('M', '')) * 1000000;
                              if (r.endsWith('k')) return sum + parseFloat(r.replace('k', '')) * 1000;
                              return sum + parseFloat(r) || 0;
                            }, 0);
                            return val >= 1000000 ? `R ${(val / 1000000).toFixed(1)}M` : `R ${(val / 1000).toFixed(0)}k`;
                          })()}
                    </div>
                    <span className="text-[9px] text-slate-500 font-sans block font-mono">Illustrative total</span>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800/60 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Job Credits</span>
                    <div className="text-xl font-black text-white font-mono">
                      {hoveredTownship
                        ? hoveredTownship.jobs
                        : TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).reduce((sum, t) => sum + t.jobs, 0)}
                    </div>
                    <span className="text-[9px] text-slate-500 font-sans block">Illustrative estimate</span>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800/60 rounded-xl space-y-1">
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">SMME Trust Rating</span>
                    <div className="text-xl font-black text-indigo-400 font-mono">
                      {hoveredTownship 
                        ? `${hoveredTownship.avgScore}%` 
                        : `${Math.round(TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).reduce((sum, t) => sum + t.avgScore, 0) / TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).length)}%`}
                    </div>
                    <span className="text-[9px] text-indigo-400/80 font-sans font-extrabold uppercase font-mono">
                      {((hoveredTownship ? hoveredTownship.avgScore : Math.round(TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).reduce((sum, t) => sum + t.avgScore, 0) / TOWNSHIPS_DATA.filter(t => selectedHub === 'ALL' || t.hub === selectedHub).length)) >= 80) ? 'Grade AAA+' : 'Grade AA'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom explanatory callout */}
              <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl space-y-3">
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  {hoveredTownship
                    ? `An illustrative example of how SMME411 aims to connect informal spazas in ${hoveredTownship.name} to wholesale supplier catalogs, reducing supply friction and enabling faster matching.`
                    : `This is a sample, illustrative dataset showing the kind of township-level view SMME411 intends to build out as real usage grows -- not live operational data.`}
                </p>
                <div className="pt-1 flex justify-between items-center text-xxs font-mono">
                  <span className="text-slate-500">Dataset:</span>
                  <span className="text-amber-400 font-bold">Sample / Illustrative</span>
                </div>
              </div>

            </div>
          </Card>
        </section>

        {/* Team Section */}
        <section className="bg-slate-900/40 py-16 px-6 border-t border-slate-800">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight font-mono">Meet Our Team</h2>
              <p className="text-xs text-slate-400 font-sans max-w-lg mx-auto">
                Combining decades of township entrepreneurship with technical software craft to formalize South Africa's micro-economies.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Thokozani Nkwanyana */}
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row gap-5 items-start hover:border-slate-800 transition-colors">
                <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-400 flex items-center justify-center shrink-0">
                  <UserCheck size={36} className="text-emerald-400" />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <h3 className="font-black text-sm text-white">Thokozani Nkwanyana</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-[9px] font-mono text-emerald-400 border border-emerald-500/20 font-bold uppercase block w-fit mx-auto sm:mx-0">Founder & CEO</span>
                  <p className="text-xxs text-slate-300 font-sans leading-relaxed">
                    A former township grocery and spaza store operator in Gugulethu who observed the massive business formalization hurdle first-hand. After realizing classical enterprise systems ignore micro-traders, Thokozani self-taught mobile application systems to code the initial core of SMME411. He has pioneered direct integration partnerships with regional wholesale groups and government funds, guiding the platform's vision to empower 100,000+ local Kasi merchants over the next decade.
                  </p>
                </div>
              </div>

              {/* Lerato Molefe */}
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row gap-5 items-start hover:border-slate-800 transition-colors">
                <div className="w-20 h-20 rounded-full bg-indigo-500/10 border-2 border-indigo-400 flex items-center justify-center shrink-0">
                  <Users size={36} className="text-indigo-400" />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <h3 className="font-black text-sm text-white">Lerato Molefe</h3>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-[9px] font-mono text-indigo-400 border border-indigo-500/20 font-bold uppercase block w-fit mx-auto sm:mx-0">Chief of Community Operations</span>
                  <p className="text-xxs text-slate-300 font-sans leading-relaxed">
                    Lerato possesses over 8 years of intensive boots-on-the-ground experience coordinating informal small-scale retail unions across Gauteng and the Western Cape. She leads our Zone Captain program -- a growing network of community volunteers who apply to support local spaza owners with bookkeeping and compliance basics. Lerato acts as our primary liaison for municipal trading permit offices and SEDA hubs, executing structured compliance training schools for newly onboarded spaza owners.
                  </p>
                </div>
              </div>

              {/* Sipho Ndlovu */}
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row gap-5 items-start hover:border-slate-800 transition-colors">
                <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-400 flex items-center justify-center shrink-0">
                  <Coins size={36} className="text-amber-400" />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <h3 className="font-black text-sm text-white">Sipho Ndlovu</h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-[9px] font-mono text-amber-400 border border-amber-500/20 font-bold uppercase block w-fit mx-auto sm:mx-0">Head of Credit & Partnerships</span>
                  <p className="text-xxs text-slate-300 font-sans leading-relaxed">
                    Sipho brings a background in commercial microfinance matching and credit partnerships. He spearheads our banking API integrations and commercial underwriting pipelines. By connecting retail banks and local matching sponsors, he ensures that the continuous, verified financial metrics computed by the Trust DNA ledger translate into active lines of working capital and credit.
                  </p>
                </div>
              </div>

              {/* Priya Naidoo */}
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row gap-5 items-start hover:border-slate-800 transition-colors">
                <div className="w-20 h-20 rounded-full bg-sky-500/10 border-2 border-sky-400 flex items-center justify-center shrink-0">
                  <Globe size={36} className="text-sky-400" />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <h3 className="font-black text-sm text-white">Priya Naidoo</h3>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/10 text-[9px] font-mono text-sky-400 border border-sky-500/20 font-bold uppercase block w-fit mx-auto sm:mx-0">Head of Product & Engineering</span>
                  <p className="text-xxs text-slate-300 font-sans leading-relaxed">
                    Specialized in low-connectivity distributed environments, Priya has built mobile architectures and offline-first databases for high-transaction markets. She manages our interactive WhatsApp First Operating System, SMS ledger gateways, and real-time ledger verification engine. Her focus is keeping data sizes extremely low so Kasi traders can safely capture invoices and track daily profits without high cellular data costs.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Township & SMME Success Stories Section */}
          <div className="mt-12">
            <PublicSuccessStories />
          </div>
        </section>

        {/* Partners Section */}
        <section className="py-16 px-6 max-w-4xl mx-auto space-y-8 text-center border-t border-slate-800">
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-300 uppercase tracking-tight font-mono">Integration Ecosystem Sandbox</h2>
            <p className="text-xxs text-slate-500 font-sans">An educational, fully simulated preview of future integrations -- not affiliated with or endorsed by the named agencies/banks.</p>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => {
                setActiveEcosystemTab('sefa');
                setSefaVetted(false);
                setSefaLog([]);
              }}
              className="px-4 py-2 bg-slate-900/80 hover:bg-slate-900 hover:text-emerald-400 hover:border-emerald-800 text-xs font-black text-slate-300 rounded-xl border border-slate-800 transition-all uppercase font-mono cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <Calculator size={13} />
              <span>SEFA Channel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveEcosystemTab('nyda');
                setNydaMatched(false);
              }}
              className="px-4 py-2 bg-slate-900/80 hover:bg-slate-900 hover:text-sky-400 hover:border-sky-800 text-xs font-black text-slate-300 rounded-xl border border-slate-800 transition-all uppercase font-mono cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <Users size={13} />
              <span>NYDA Matching</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveEcosystemTab('seda');
              }}
              className="px-4 py-2 bg-slate-900/80 hover:bg-slate-900 hover:text-amber-400 hover:border-amber-800 text-xs font-black text-slate-300 rounded-xl border border-slate-800 transition-all uppercase font-mono cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <BookOpen size={13} />
              <span>SEDA Hub</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveEcosystemTab('tyme');
                setTymeSyncDone(false);
              }}
              className="px-4 py-2 bg-slate-900/80 hover:bg-slate-900 hover:text-indigo-400 hover:border-indigo-800 text-xs font-black text-slate-300 rounded-xl border border-slate-800 transition-all uppercase font-mono cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <Smartphone size={13} />
              <span>TymeBank OS</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveEcosystemTab('ozow');
                setOzowPaymentSuccess(false);
                setOzowQRGenerated(false);
              }}
              className="px-4 py-2 bg-slate-900/80 hover:bg-slate-900 hover:text-rose-400 hover:border-rose-900 text-xs font-black text-slate-300 rounded-xl border border-slate-800 transition-all uppercase font-mono cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <Coins size={13} />
              <span>Ozow Swift</span>
            </button>
          </div>
        </section>

        {/* CTA Section */}
        <section className="relative text-center py-16 px-6 bg-gradient-to-t from-slate-950 to-slate-900 border-t border-slate-800">
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="text-xl font-black text-white uppercase tracking-tight font-mono">Ready to grow your shop business?</h2>
            <p className="text-xs text-slate-400 font-sans">Join thousands of South African spazas already scaling with SMME411 platform.</p>
            <div className="pt-2">
              <button 
                onClick={() => {
                  goToTab('home');
                  if (triggerNotification) {
                    triggerNotification("Onboarding Setup", "Pathways Selection screen opened successfully.", "success");
                  }
                }}
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 font-black text-xs text-white px-6 py-3 rounded-full cursor-pointer transition-all uppercase tracking-wider"
              >
                Get Started Now <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </section>

      {/* Ecosystem Hub Playgrounds Modal */}
      {activeEcosystemTab && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative animate-fade-in text-left flex flex-col max-h-[90vh]">
            
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setActiveEcosystemTab(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            {/* Modal Title */}
            <div className="mb-4 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                  Ecosystem Integration Sandbox (Educational Demo)
                </h3>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 font-sans">
                An entirely simulated walkthrough of what a future integration could look like.
              </p>
              <div className="mt-2 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5 flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-[9px] text-amber-200 leading-relaxed">
                  <strong className="text-amber-300 font-bold">Not affiliated with, endorsed by, or connected to SEFA, NYDA, SEDA, TymeBank, or Ozow.</strong> Nothing here calls a real agency or bank. No real application is submitted, no real funds move, and no real score is affected.
                </p>
              </div>
            </div>

            {/* Inner Content Area */}
            <div className="overflow-y-auto pr-1 flex-1 space-y-5 scrollbar-thin">
              
              {/* SEFA CHANNEL */}
              {activeEcosystemTab === 'sefa' && (
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-950/15 border border-emerald-900/30 rounded-2xl space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-xs font-black text-emerald-400 font-mono uppercase">Small Enterprise Finance Agency (sefa) & SEDA Channel</h4>
                        <p className="text-[10px] text-slate-300 leading-relaxed font-sans mt-1">
                          Liaises directly with the SEFA wholesale lending channel and the national <strong>Spaza Shop Support Fund (www.spazashopfund.co.za)</strong> to pre-vet micro-merchants. Registered SMMEs and township spazas get immediate approval routes for grants and zero-collateral stock vouchers.
                        </p>
                      </div>
                      <a
                        href="https://www.spazashopfund.co.za"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-amber-600 hover:from-emerald-500 hover:to-amber-500 text-slate-950 text-[10px] font-mono font-black uppercase rounded-lg flex items-center gap-1 shadow-md"
                      >
                        <span>www.spazashopfund.co.za</span>
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Controls */}
                    <div className="space-y-3.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Select Loan Program</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['spaza', 'coop', 'youth'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setSefaLoanType(t);
                                setSefaAmount(t === 'spaza' ? 15000 : t === 'coop' ? 50000 : 75000);
                                setSefaVetted(false);
                              }}
                              className={`py-1.5 px-1 text-[9px] font-mono uppercase font-bold rounded-lg border transition-all ${
                                sefaLoanType === t
                                  ? 'bg-emerald-600/15 border-emerald-500 text-emerald-300'
                                  : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[9px] font-mono">
                          <span className="text-slate-400 uppercase">Requested Amount</span>
                          <span className="text-emerald-400 font-bold">R{sefaAmount.toLocaleString()}</span>
                        </div>
                        <input
                          type="range"
                          min={5000}
                          max={sefaLoanType === 'spaza' ? 15000 : sefaLoanType === 'coop' ? 50000 : 75000}
                          step={1000}
                          value={sefaAmount}
                          onChange={(e) => {
                            setSefaAmount(Number(e.target.value));
                            setSefaVetted(false);
                          }}
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleSefaVerify}
                        disabled={sefaLoading}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-mono font-bold text-xxs uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        {sefaLoading ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Pinging SEFA Gateway...</span>
                          </>
                        ) : (
                          'Request Pre-Vet Audit'
                        )}
                      </button>
                    </div>

                    {/* Results / Console */}
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between min-h-[160px]">
                      <div className="font-mono text-[9px] space-y-1 text-slate-400">
                        <span className="text-slate-500 block border-b border-slate-900 pb-1 uppercase font-bold">SEFA Ledger Interface Logs</span>
                        {sefaLog.length === 0 ? (
                          <div className="text-slate-600 italic">No vetting requests initiated yet. Click left button to simulate.</div>
                        ) : (
                          sefaLog.map((log, i) => (
                            <div key={i} className={log.startsWith('🎉') || log.startsWith('✓') ? 'text-emerald-400 font-bold' : ''}>
                              {log}
                            </div>
                          ))
                        )}
                      </div>

                      {sefaVetted && (
                        <div className="border-t border-slate-900 pt-2 mt-2 flex justify-between items-center text-[10px] font-mono">
                          <span className="text-slate-400">Monthly Repayment (12m @ 5%):</span>
                          <span className="text-emerald-400 font-bold">R{((sefaAmount * 1.05) / 12).toFixed(2)} / mo</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* NYDA MATCHING */}
              {activeEcosystemTab === 'nyda' && (
                <div className="space-y-4">
                  <div className="p-4 bg-sky-950/15 border border-sky-900/30 rounded-2xl space-y-2">
                    <h4 className="text-xs font-black text-sky-400 font-mono uppercase">NYDA Youth Grant & Mentorship Matcher</h4>
                    <p className="text-[10px] text-slate-300 leading-relaxed font-sans">
                      Sponsors youth-owned township retail and spaza businesses (Ages 18-35). Interrogates age and operational sector to allocate non-repayable equipment vouchers and matching micro-consulting mentors.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Controls */}
                    <div className="space-y-3.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800 font-sans">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Founder Age</label>
                        <input
                          type="number"
                          value={nydaAge}
                          onChange={(e) => {
                            setNydaAge(Number(e.target.value));
                            setNydaMatched(false);
                          }}
                          min={18}
                          max={55}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white rounded-xl focus:outline-none focus:border-sky-500 font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Business Sector</label>
                        <select
                          value={nydaSector}
                          onChange={(e) => {
                            setNydaSector(e.target.value);
                            setNydaMatched(false);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white rounded-xl focus:outline-none focus:border-sky-500 font-mono"
                        >
                          <option value="retail">Spaza Shop & Retail</option>
                          <option value="agriculture">Kasi Farming & Agri</option>
                          <option value="tech">ICT & Technical Services</option>
                          <option value="food">Fast Food & Shisanyama</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={handleNydaAudit}
                        disabled={nydaLoading}
                        className="w-full py-2 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-mono font-bold text-xxs uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        {nydaLoading ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Auditing Demographics...</span>
                          </>
                        ) : (
                          'Analyze NYDA Match Tiers'
                        )}
                      </button>
                    </div>

                    {/* Results */}
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between min-h-[160px] font-mono">
                      <div>
                        <span className="text-slate-500 block border-b border-slate-900 pb-1 text-[9px] uppercase font-bold">MATCHMAKING REPORT</span>
                        {!nydaMatched ? (
                          <div className="text-slate-600 italic text-[9px] pt-4">Configure inputs and click analyze to output matching grants & vouchers.</div>
                        ) : nydaAge > 35 ? (
                          <div className="space-y-2 pt-2 text-[10px]">
                            <div className="text-rose-400 font-bold uppercase text-[9px]">Age Threshold Exceeded (Under 35 Limit)</div>
                            <p className="text-slate-400 text-xxs font-sans leading-relaxed">
                              You exceed the youth program age limit. We have successfully re-routed your application to the SEDA Incubator Hub for standard micro-enterprise mentorship support.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2.5 pt-2 text-[10px]">
                            <div className="text-emerald-400 font-bold uppercase text-[9px] flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                              Fully Qualified Youth Founder
                            </div>
                            <div className="space-y-1 text-slate-300 text-xxs font-sans">
                              <div>• <strong className="font-mono text-[9px] text-sky-400">Grant Tier:</strong> R25,000 non-repayable asset voucher</div>
                              <div>• <strong className="font-mono text-[9px] text-sky-400">Equipment Match:</strong> POS Billing Kit & Dual-Fridge voucher</div>
                              <div>• <strong className="font-mono text-[9px] text-sky-400">Sponsor Mentor:</strong> Sipho Molefe (SEDA Retailing Lead)</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SEDA HUB */}
              {activeEcosystemTab === 'seda' && (
                <div className="space-y-4">
                  <div className="p-4 bg-amber-950/15 border border-amber-900/30 rounded-2xl space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-xs font-black text-amber-400 font-mono uppercase">SEDA Hub Incubator & Spaza Support Portal</h4>
                        <p className="text-[10px] text-slate-300 leading-relaxed font-sans mt-1">
                          Offers free non-financial business support, digital bookkeeping, and direct application routes for the <strong>SEDA & SEFA Spaza Shop Support Fund (www.spazashopfund.co.za)</strong>.
                        </p>
                      </div>
                      <a
                        href="https://www.spazashopfund.co.za"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-mono font-black uppercase rounded-lg flex items-center gap-1 shadow-md"
                      >
                        <span>www.spazashopfund.co.za</span>
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>

                  {/* Course Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { id: 0, title: 'SARS E-Filing Mastery', xp: '+50 Score', desc: 'Step-by-step training on tax clearance pin generation and filing.' },
                      { id: 1, title: 'Kasi Inventory Control', xp: 'Bookkeeping Badge', desc: 'Excel & mobile tools to log daily spaza stock and calculate gross margins.' },
                      { id: 2, title: 'CIPC Registration Aid', xp: 'CIPC Certified', desc: 'Fast-track corporate registration processes and formal legal setups.' }
                    ].map((course) => {
                      const enrolled = sedaEnrolledCourses[course.id];
                      return (
                        <div key={course.id} className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
                          <div className="space-y-1">
                            <div className="flex justify-between items-start">
                              <span className="text-[8px] font-mono uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded-md font-extrabold">{course.xp}</span>
                            </div>
                            <h5 className="text-[11px] font-black text-white uppercase font-mono">{course.title}</h5>
                            <p className="text-[10px] text-slate-400 leading-relaxed font-sans">{course.desc}</p>
                          </div>
                          
                          {enrolled ? (
                            <div className="py-1 text-center bg-emerald-500/10 text-emerald-400 font-mono font-bold text-xxs uppercase rounded-lg border border-emerald-500/20 flex items-center justify-center gap-1">
                              <Check size={10} />
                              <span>Enrolled</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSedaEnrol(course.id)}
                              disabled={sedaLoading}
                              className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 hover:border-slate-700 text-slate-300 border border-slate-800 font-mono font-bold text-xxs uppercase rounded-lg transition-all cursor-pointer"
                            >
                              Enrol Course
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TYMEBANK OS */}
              {activeEcosystemTab === 'tyme' && (
                <div className="space-y-4 font-mono">
                  <div className="p-4 bg-indigo-950/15 border border-indigo-900/30 rounded-2xl space-y-2">
                    <h4 className="text-xs font-black text-indigo-400 uppercase">TymeBank Business Ledger API</h4>
                    <p className="text-[10px] text-slate-300 leading-relaxed font-sans">
                      Synchronizes instant point-of-sale banking streams to your trust history. Use this portal to test customer card swiping simulation and statement encryption.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Console & Balance */}
                    <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col justify-between min-h-[160px]">
                      <div className="space-y-1.5">
                        <span className="text-slate-500 block border-b border-slate-900 pb-1 text-[9px] uppercase font-bold">MERCHANT BALANCE SHEET</span>
                        <div className="text-2xl font-black text-indigo-400 font-mono pt-1">
                          R{tymeBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-[8px] text-slate-500">ACCOUNT STATUS: ACTIVE / KYC_COMPLIANT_L3</div>
                      </div>

                      <div className="space-y-2 pt-4">
                        <button
                          type="button"
                          onClick={handleTymeCardSwipe}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xxs uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Play size={10} />
                          Simulate POS Card Swipe
                        </button>
                      </div>
                    </div>

                    {/* Transaction Ledger */}
                    <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col justify-between min-h-[160px]">
                      <div>
                        <div className="flex justify-between items-center border-b border-slate-900 pb-1 mb-2">
                          <span className="text-slate-500 text-[9px] uppercase font-bold">LATEST DEPOSITS</span>
                          <button
                            type="button"
                            onClick={handleTymeSync}
                            disabled={tymeSyncLoading || tymeSyncDone}
                            className={`px-2 py-0.5 border text-[8px] font-bold uppercase rounded-md transition-all ${
                              tymeSyncDone 
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-indigo-400 cursor-pointer'
                            }`}
                          >
                            {tymeSyncLoading ? 'Syncing...' : tymeSyncDone ? '✓ Synced' : 'Sync Trust Ledger'}
                          </button>
                        </div>
                        <div className="space-y-2 max-h-[140px] overflow-y-auto">
                          {tymeTransactions.map((tx) => (
                            <div key={tx.id} className="flex justify-between items-center text-[10px] border-b border-slate-900/50 pb-1">
                              <div>
                                <div className="text-slate-300 font-bold">{tx.desc}</div>
                                <div className="text-[8px] text-slate-500">{tx.time}</div>
                              </div>
                              <span className={`font-bold ${tx.amount > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                                {tx.amount > 0 ? '+' : ''}R{Math.abs(tx.amount).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* OZOW SWIFT */}
              {activeEcosystemTab === 'ozow' && (
                <div className="space-y-4">
                  <div className="p-4 bg-rose-950/15 border border-rose-900/30 rounded-2xl space-y-2">
                    <h4 className="text-xs font-black text-rose-400 font-mono uppercase">Ozow Swift Secure Instant EFT Gateway</h4>
                    <p className="text-[10px] text-slate-300 leading-relaxed font-sans">
                      Accept card-free instant bank settlements via encrypted WhatsApp links or dynamic QR billing code scans. Protected by direct dual-factor token authentication.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Billing controls */}
                    <div className="space-y-3.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800 font-mono font-sans">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Settlement Amount (ZAR)</label>
                        <input
                          type="number"
                          value={ozowAmount}
                          onChange={(e) => {
                            setOzowAmount(Number(e.target.value));
                            setOzowQRGenerated(false);
                            setOzowPaymentSuccess(false);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white rounded-xl focus:outline-none focus:border-rose-500 font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Invoicing Reference</label>
                        <input
                          type="text"
                          value={ozowRef}
                          onChange={(e) => {
                            setOzowRef(e.target.value);
                            setOzowQRGenerated(false);
                            setOzowPaymentSuccess(false);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white rounded-xl focus:outline-none focus:border-rose-500 font-mono"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setOzowQRGenerated(true)}
                        className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white font-mono font-bold text-xxs uppercase rounded-xl transition-all cursor-pointer"
                      >
                        Generate Ozow QR Code
                      </button>
                    </div>

                    {/* QR Code view */}
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between min-h-[160px] font-mono items-center text-center">
                      {!ozowQRGenerated ? (
                        <div className="text-slate-600 italic text-[9px] pt-12">Click generate to render the secure QR code billing bridge.</div>
                      ) : ozowPaymentSuccess ? (
                        <div className="space-y-3 py-4">
                          <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto animate-bounce">
                            <Check className="w-6 h-6" />
                          </div>
                          <div className="space-y-1">
                            <div className="text-emerald-400 font-extrabold text-[11px] uppercase">EFT Settlement Received</div>
                            <p className="text-slate-400 text-[10px] font-sans">
                              Fund transfer of R{ozowAmount.toLocaleString()} settled instantly into your TymeBank ledger.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4 w-full">
                          {/* Secure Mock QR */}
                          <div className="w-28 h-28 bg-white p-2 rounded-xl border border-rose-500/20 mx-auto flex items-center justify-center relative group">
                            {/* Visual QR simulation */}
                            <div className="w-full h-full bg-slate-950 rounded-lg flex flex-col items-center justify-center gap-1">
                              <Shield size={24} className="text-rose-500 animate-pulse" />
                              <span className="text-[7px] text-slate-500 tracking-widest font-bold">OZOW PAY</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleOzowPay}
                            disabled={ozowPaymentLoading}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-mono font-bold text-xxs uppercase rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
                          >
                            {ozowPaymentLoading ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Securing EFT link...</span>
                              </>
                            ) : (
                              'Simulate Bank App EFT Scan'
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-800 pt-3 mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveEcosystemTab(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono font-bold text-xxs uppercase rounded-xl transition-all cursor-pointer"
              >
                Close Sandbox
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
      {showChrome && <Footer onNavigate={onNavigate} />}
    </>
  );
}
