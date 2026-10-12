// src/components/support/BusinessSupportPage.tsx
import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  GraduationCap, 
  BookOpen, 
  Send, 
  CheckCircle2, 
  ShieldCheck, 
  RefreshCw, 
  AlertCircle, 
  Award, 
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  MessageSquare,
  Phone,
  UserCheck,
  Play,
  LifeBuoy,
  ChevronRight,
  ChevronDown,
  Search,
  BookMarked,
  Clock,
  CheckCircle,
  Mail
} from 'lucide-react';
import { SLAContract } from '../../types';
import { supabase } from '../../lib/db/supabase';
import HumanEscalation from './HumanEscalation';
import BackButton from '../ui/BackButton';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';

interface BusinessSupportPageProps {
  score?: number;
  businessName?: string;
  contracts?: SLAContract[];
  onEscalateSLA?: (id: string, reason: string) => void;
  onAdvanceTrustScore?: (increase: number) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface SupportTicket {
  id: string;
  category: string;
  description: string;
  status: 'pending' | 'resolved';
  createdAt: string;
}

// Simplified dictionary for 15 year olds
const EASY_DICTIONARY = [
  {
    word: "CIPC Registration",
    simple: "Shop Birth Certificate",
    desc: "Registering your shop with the government. This makes your business legally official, just like a citizen getting an ID card."
  },
  {
    word: "Trust Score / Rating",
    simple: "Business Report Card",
    desc: "A score from 0 up to 100. It shows banks and wholesale suppliers if you are responsible. Log sales and buy supplies regularly to get a gold status!"
  },
  {
    word: "SLA Contract",
    simple: "Supplier Promise Agreement",
    desc: "An official promise between you and a supplier (like a bakery). If they break their promise on food quality or delivery times, you are protected."
  },
  {
    word: "NCR (National Credit Regulator)",
    simple: "Money Referee",
    desc: "A government helper that watches over borrowing. They make sure banks do not charge you crazy extra fees or cheat you when you borrow."
  },
  {
    word: "Liquidity & Cash Flow",
    simple: "Cash on Hand",
    desc: "The money you physically hold in your wallet or pocket right now to spend on stock. More cash coming in than going out means 'positive cash flow'!"
  },
  {
    word: "B-BBEE Level",
    simple: "Local Growth Support Level",
    desc: "A government project that helps black-owned businesses. Level 1 is the best score. It helps you partner with big supermarkets and win contracts."
  },
  {
    word: "Collateral & Underwriting",
    simple: "Safety Promise & Risk Checking",
    desc: "Underwriting is when a bank checks your records to see if you can pay them back. Collateral is a physical item (like a car) you promise they can keep if you fail to repay."
  },
  {
    word: "EBITDA Margin",
    simple: "Core Operational Profit",
    desc: "How much real pocket profit your shop makes from standard items before dealing with complex tax calculations and interest payments."
  }
];

export function BusinessSupportPage({
  score = 785,
  businessName = "Gugulethu Spaza Traders",
  contracts = [],
  onEscalateSLA,
  onAdvanceTrustScore,
  triggerNotification
}: BusinessSupportPageProps) {
  const [activeSubTab, setActiveSubTab] = useState<'ai-coach' | 'municipal' | 'dictionary' | 'tickets' | 'connect'>('ai-coach');
  
  // Newsletter states
  const [newsName, setNewsName] = useState('');
  const [newsEmail, setNewsEmail] = useState('');
  const [newsCategory, setNewsCategory] = useState('Groceries');
  const [newsSuccess, setNewsSuccess] = useState(false);

  // Contact Us states
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactTopic, setContactTopic] = useState('General Suggestion');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  const [interestInput, setInterestInput] = useState('');
  const [assistantReply, setAssistantReply] = useState('Type any business question inside the input bar below. Coach Thokozani is ready to explain how to get funding, register with CIPC, or increase your Trust Score in easy terms!');
  const [isLoading, setIsLoading] = useState(false);
  const [dictSearch, setDictSearch] = useState('');

  // Human Escalation state
  const [escalateSlaId, setEscalateSlaId] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [showEscalateSuccess, setShowEscalateSuccess] = useState(false);

  // Avatar states
  const [avatarMessage, setAvatarMessage] = useState('Welcome! I am Thabile, your digital municipal assistant. Let us trace your trade issues, regional permits, or wholesale disputes now.');
  const [avatarInput, setAvatarInput] = useState('');
  const [avatarVideoPlaying, setAvatarVideoPlaying] = useState(false);

  // Help Ticket state
  const [ticketCategory, setTicketCategory] = useState('Loans & Money');
  const [ticketDescription, setTicketDescription] = useState('');
  const [activeTickets, setActiveTickets] = useState<SupportTicket[]>([
    { id: "T-9902", category: "App Help", description: "My WhatsApp Ledger sales did not trigger +2 points immediately yesterday.", status: 'resolved', createdAt: '2026-06-02' },
    { id: "T-1004", category: "Loans & Money", description: "Requesting help with Tier 1 Microfinance document upload.", status: 'pending', createdAt: '2026-06-03' }
  ]);

  // Handle Query Submit for AI Coach Thokozani
  const handleQuerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interestInput.trim()) return;

    setIsLoading(true);
    setAssistantReply('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: interestInput + " (Please explain your response in very simple terms so that a 15-year old high school student in South Africa can understand immediately!)",
          score,
          name: businessName
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAssistantReply(data.reply);
      } else {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'API failure');
      }
    } catch (err: any) {
      // Previously this showed a fabricated, confident answer to the user's
      // actual question whenever the request failed for any reason, with no
      // way to tell it apart from a genuine AI reply. Show an honest
      // unavailability message instead.
      setAssistantReply(
        err?.message?.includes('GEMINI_API_KEY')
          ? "⚠️ Coach Thokozani's AI isn't configured for this deployment yet. Please try again later or contact support."
          : "⚠️ Coach Thokozani is temporarily unavailable. Please check your connection and try again in a moment."
      );
    } finally {
      setIsLoading(false);
      setInterestInput('');
    }
  };

  // Submit help ticket
  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketDescription.trim()) return;

    const newTicket: SupportTicket = {
      id: `T-${Math.floor(1000 + Math.random() * 9000)}`,
      category: ticketCategory,
      description: ticketDescription,
      status: 'pending',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setActiveTickets(prev => [newTicket, ...prev]);
    setTicketDescription('');

    if (triggerNotification) {
      triggerNotification("Support Ticket Saved", `Ticket ${newTicket.id} has been saved in this browser. This support flow is not yet connected to a live help desk.`, "info");
    }
  };

  // Human Escalation submit
  const handleEscalateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalateSlaId || !escalateReason.trim()) return;

    if (onEscalateSLA) {
      onEscalateSLA(escalateSlaId, escalateReason);
    }
    setShowEscalateSuccess(true);
    setEscalateReason('');
    setEscalateSlaId('');

    if (triggerNotification) {
      triggerNotification("Escalation Logged", "This escalation is saved in this browser only -- it has not been sent to any real support desk or municipal body.", "info");
    }

    setTimeout(() => {
      setShowEscalateSuccess(false);
    }, 4000);
  };

  const triggerAvatarSpeak = () => {
    setAvatarVideoPlaying(true);
    setAvatarMessage("Demo preview only -- no real video is generated and no real contact is made. 'Hi, Thabile here! This is an example of how a future virtual agent response could look for a delivery SLA issue.'");
    setTimeout(() => {
      setAvatarVideoPlaying(false);
    }, 3500);
  };

  // Filter dictionary based on search
  const filteredDict = EASY_DICTIONARY.filter(item => 
    item.word.toLowerCase().includes(dictSearch.toLowerCase()) ||
    item.simple.toLowerCase().includes(dictSearch.toLowerCase()) ||
    item.desc.toLowerCase().includes(dictSearch.toLowerCase())
  );

  return (
    <>
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" id="business-support-page-container">
      {/* Top Navigation */}
      <div className="flex justify-between items-center w-full border-b border-slate-800 pb-4">
        <BackButton showHome label="Back to Dashboard" id="support-back-btn" />
        <span className="text-xs font-mono text-slate-500">SMME411 Help Desk & Advisory</span>
      </div>
      
      {/* HEADER SECTION */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 pointer-events-none"></div>
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-blue-500/10 border border-blue-500/25 text-blue-400 rounded-2xl">
            <LifeBuoy className="w-6 h-6 animate-spin-slow" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono tracking-widest text-blue-400 font-extrabold block">24/7 Support Center</span>
            <h1 className="text-xl lg:text-2xl font-black text-white uppercase tracking-tight">Kasi Business Help & Support</h1>
            <p className="text-xxs text-slate-400 mt-1">Get immediate answers, explain confusing business words, or escalate wholesale arguments</p>
          </div>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xxs font-mono relative z-10 text-slate-400">
          <span className="px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/15 rounded-lg font-bold">
            Self-service tools below
          </span>
        </div>
      </div>

      {/* CORE SECTORS NAVIGATION ROW */}
      <div className="bg-slate-900 border border-slate-800 p-2 rounded-2xl grid grid-cols-2 md:grid-cols-5 gap-2 shadow-md">
        <button
          onClick={() => setActiveSubTab('ai-coach')}
          className={`py-3 px-2 rounded-xl text-xxs block font-extrabold uppercase tracking-wide border cursor-pointer transition-all ${
            activeSubTab === 'ai-coach'
              ? 'bg-blue-600/15 border-blue-600/30 text-blue-400 shadow-sm'
              : 'border-slate-800 hover:border-slate-800 hover:bg-slate-950/50 text-slate-400'
          }`}
        >
          <div className="flex justify-center items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Coach Thokozani
          </div>
        </button>

        <button
          onClick={() => setActiveSubTab('dictionary')}
          className={`py-3 px-2 rounded-xl text-xxs block font-extrabold uppercase tracking-wide border cursor-pointer transition-all ${
            activeSubTab === 'dictionary'
              ? 'bg-emerald-600/15 border-emerald-600/30 text-emerald-400 shadow-sm'
              : 'border-slate-800 hover:border-slate-800 hover:bg-slate-950/50 text-slate-400'
          }`}
        >
          <div className="flex justify-center items-center gap-1.5">
            <BookMarked className="w-3.5 h-3.5 text-emerald-400" />
            Simple Dictionary
          </div>
        </button>

        <button
          onClick={() => setActiveSubTab('municipal')}
          className={`py-3 px-2 rounded-xl text-xxs block font-extrabold uppercase tracking-wide border cursor-pointer transition-all ${
            activeSubTab === 'municipal'
              ? 'bg-pink-600/15 border-pink-600/30 text-pink-400 shadow-sm'
              : 'border-slate-800 hover:border-slate-800 hover:bg-slate-950/50 text-slate-400'
          }`}
        >
          <div className="flex justify-center items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-pink-400" />
            Municipal Disputes
          </div>
        </button>

        <button
          onClick={() => setActiveSubTab('tickets')}
          className={`py-3 px-2 rounded-xl text-xxs block font-extrabold uppercase tracking-wide border cursor-pointer transition-all ${
            activeSubTab === 'tickets'
              ? 'bg-indigo-600/15 border-indigo-600/30 text-indigo-400 shadow-sm'
              : 'border-slate-800 hover:border-slate-800 hover:bg-slate-950/50 text-slate-400'
          }`}
        >
          <div className="flex justify-center items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
            Help Tickets ({activeTickets.filter(t => t.status==='pending').length})
          </div>
        </button>

        <button
          onClick={() => setActiveSubTab('connect')}
          className={`py-3 px-2 col-span-2 md:col-span-1 rounded-xl text-xxs block font-extrabold uppercase tracking-wide border cursor-pointer transition-all ${
            activeSubTab === 'connect'
              ? 'bg-rose-600/15 border-rose-600/30 text-rose-400 shadow-sm'
              : 'border-slate-800 hover:border-slate-800 hover:bg-slate-950/50 text-slate-400'
          }`}
        >
          <div className="flex justify-center items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-rose-400" />
            Newsletter & Contact
          </div>
        </button>
      </div>

      {/* DETAILED VIEWS OUTLINE */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* TAB 1: AI COACH THOKOZANI */}
        {activeSubTab === 'ai-coach' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl animate-fade-in">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-sm font-black text-white uppercase tracking-wider">Coach Thokozani's AI Classroom</h2>
                <p className="text-xxs text-slate-400">Ask any complex trading question. We'll answer it in extremely simple English!</p>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 min-h-[160px] flex flex-col justify-between text-xs text-slate-300 leading-relaxed font-sans relative">
              <span className="absolute bottom-2.5 right-3.5 text-[9px] font-mono text-slate-600 uppercase select-none">AI Guided Education • explained for 15 year olds</span>
              
              {isLoading ? (
                <div className="flex items-center gap-2 text-slate-400 py-6">
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-400" /> Coach Thokozani is rewriting complex laws into easy steps...
                </div>
              ) : (
                <div className="whitespace-pre-wrap font-sans space-y-3 pb-4">
                  {assistantReply}
                </div>
              )}
            </div>

            <form onSubmit={handleQuerySubmit} className="flex gap-2">
              <input
                type="text"
                required
                value={interestInput}
                onChange={e => setInterestInput(e.target.value)}
                placeholder="Ask like: 'What is a B-BBEE Level?' or 'How do I get a local spaza loan?'..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl p-3.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-slate-700"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 active:scale-95 text-white px-6 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow"
              >
                Ask Coach
                <Send className="w-4 h-4" />
              </button>
            </form>

            {/* QUICK TOPIC SUGGESTIONS ACCORDION */}
            <div className="space-y-2.5 pt-2">
              <h3 className="text-xxs font-black text-slate-400 uppercase tracking-widest block">Popular Easy-to-Learn Questions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xxs font-semibold">
                <button 
                  onClick={() => { setInterestInput("How do I raise my Trust Score from 40 to 80?"); }}
                  className="p-3 bg-slate-950 hover:bg-slate-950/80 border border-slate-800 hover:border-blue-500/30 text-slate-300 rounded-xl text-left flex items-center justify-between"
                >
                  <span>Score helper: 40 to 80 checklist</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>

                <button 
                  onClick={() => { setInterestInput("What is CIPC registration and why is it important?"); }}
                  className="p-3 bg-slate-950 hover:bg-slate-950/80 border border-slate-800 hover:border-blue-500/30 text-slate-300 rounded-xl text-left flex items-center justify-between"
                >
                  <span>Why register with government?</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>

                <button 
                  onClick={() => { setInterestInput("Explain how a Cooperative Buying Pool saves me money."); }}
                  className="p-3 bg-slate-950 hover:bg-slate-950/80 border border-slate-800 hover:border-blue-500/30 text-slate-300 rounded-xl text-left flex items-center justify-between"
                >
                  <span>Buying pools explained simply</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SIMPLE DICTIONARY */}
        {activeSubTab === 'dictionary' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl animate-fade-in font-sans">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                  <BookMarked className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-white uppercase tracking-wider">The Simple Business Dictionary</h2>
                  <p className="text-xxs text-slate-400">Hard business words decoded into easy, everyday terms for teenagers and learners</p>
                </div>
              </div>

              {/* Dict search field */}
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={dictSearch}
                  onChange={e => setDictSearch(e.target.value)}
                  placeholder="Search difficult terms..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xxs text-slate-100 placeholder-slate-550 focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              </div>
            </div>

            {/* DICTIONARY BENTO LAYOUT */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDict.length === 0 ? (
                <div className="col-span-2 text-center py-8 text-slate-500 text-xxs">
                  No vocab matches found for search: "{dictSearch}"
                </div>
              ) : (
                filteredDict.map((item, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 hover:border-emerald-500/20 p-4.5 rounded-2xl space-y-2 transition-all">
                    <div className="flex justify-between items-baseline">
                      <strong className="text-white text-xs font-black uppercase font-mono tracking-tight">{item.word}</strong>
                      <span className="text-[10px] text-emerald-400 font-mono tracking-wide font-extrabold px-2 py-0.5 bg-emerald-500/5 rounded border border-emerald-500/10 block uppercase">
                        👶 {item.simple}
                      </span>
                    </div>
                    <p className="text-xxs text-slate-300 leading-relaxed font-sans font-medium">{item.desc}</p>
                  </div>
                ))
              )}
            </div>

            {/* EDUCATION FUN CORNER */}
            <div className="p-4 bg-gradient-to-r from-emerald-950/20 to-slate-950 border border-emerald-500/10 rounded-2xl flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-xl">🏆</span>
                <div>
                  <span className="font-extrabold text-slate-100 block">System Literacy Level Active: Grade 9 Equivalent</span>
                  <p className="text-xxs text-slate-400 mt-0.5">Complexity terms automatically scaled back to level out the playing field for learners.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MUNICIPAL DISPUTES */}
        {activeSubTab === 'municipal' && (
          <div className="space-y-6 animate-fade-in font-sans">
            
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6 shadow-xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="p-2.5 bg-pink-500/10 border border-pink-500/20 text-pink-400 rounded-xl">
                  <ShieldAlert className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-white uppercase tracking-wider">Official SLA dispute center</h2>
                  <p className="text-xxs text-slate-400">Escalate partner delivery failures or pricing violations directly onto municipal ledgers</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

                {/* LEFT CONSOLE: CONTRACT DEFAULT SELECT */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-slate-950 border border-slate-800 p-4.5 rounded-2xl space-y-3 text-xs">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">File Brand Claims</h3>
                    <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                      If wholesalers are breaking maize flour delivery deadlines or charging higher prices than set guidelines, file a direct complaint here.
                    </p>

                    {showEscalateSuccess && (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xxs p-3 rounded-xl font-bold flex items-center gap-1.5 animate-bounce">
                        <CheckCircle2 className="w-4 h-4" /> Complaint logged with Capetown Mediators!
                      </div>
                    )}

                    <form onSubmit={handleEscalateSubmit} className="space-y-3.5 pt-1">
                      <div>
                        <label className="block text-xxs text-slate-400 font-bold uppercase mb-1">Defaulting Supplier Contract</label>
                        <select
                          required
                          value={escalateSlaId}
                          onChange={e => setEscalateSlaId(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none"
                        >
                          <option value="">-- Choose active SLA contract --</option>
                          {contracts.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.partnerName} ({c.type})
                            </option>
                          ))}
                          <option value="simulated-metro">Metro wholesales (Bread Crate Contract #5521)</option>
                          <option value="simulated-tiger">Soweto Grain Wholesales Ltd (#9921)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xxs text-slate-400 font-bold uppercase mb-1">Dispute explanation (Simple English)</label>
                        <textarea
                          required
                          rows={2}
                          value={escalateReason}
                          onChange={e => setEscalateReason(e.target.value)}
                          placeholder="Example: Supplier delayed our maize packing for 3 days. We lost clients because bread shelves were empty!"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-550 focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-pink-600 hover:bg-pink-500 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-md shadow-pink-500/10 uppercase tracking-wider cursor-pointer"
                      >
                        🔥 Log Dispute With Referee
                      </button>
                    </form>
                  </div>
                </div>

                {/* RIGHT CONSOLE: VIDEO AVATAR SIM */}
                <div className="lg:col-span-3 space-y-4">
                  <div className="bg-slate-950 border border-slate-800 p-4.5 rounded-2xl space-y-4">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <strong className="text-white text-xs block font-bold uppercase">Virtual Agent Thabile</strong>
                        <span className="text-[10px] text-slate-400">Cape Town Ombudsman AI Visual feedback proxy</span>
                      </div>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    </div>

                    <div className="relative bg-slate-900 aspect-video rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center" id="avatar-video-screen-sim">
                      
                      {/* Video visual layer */}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/10 to-slate-950 flex flex-col justify-end p-3">
                        <span className="text-[9px] bg-pink-500/15 text-pink-400 border border-pink-500/35 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold w-max font-mono">
                          Live Interactive Assistant
                        </span>
                      </div>

                      {avatarVideoPlaying ? (
                        <div className="z-10 text-center space-y-2">
                          <RefreshCw className="w-7 h-7 text-pink-400 animate-spin mx-auto" />
                          <span className="text-[10px] text-pink-400 font-extrabold tracking-widest uppercase block animate-pulse">Rendering visual avatar video stream...</span>
                        </div>
                      ) : (
                        <button
                          onClick={triggerAvatarSpeak}
                          className="z-10 bg-pink-600 hover:bg-pink-500 text-white p-3.5 rounded-full shadow-lg shadow-pink-500/20 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                        >
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        </button>
                      )}
                    </div>

                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 text-xxs font-mono text-slate-300 leading-normal">
                      🎙️ "{avatarMessage}"
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); setAvatarInput(''); triggerAvatarSpeak(); }} className="flex gap-2">
                      <input
                        type="text"
                        value={avatarInput}
                        onChange={e => setAvatarInput(e.target.value)}
                        placeholder="Type any dispute question, Thabile is listening..."
                        className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-550 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="bg-pink-600 hover:bg-pink-500 text-white px-3.5 py-2.5 rounded-xl text-xs font-bold shadow transition-all active:scale-95 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* TAB 4: HELP TICKETS */}
        {activeSubTab === 'tickets' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl animate-fade-in font-sans">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-white uppercase tracking-wider">SMME Support Ticket Log</h2>
                <p className="text-xxs text-slate-400">Save a support case in this browser. This log is not yet connected to a live help desk.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              
              {/* FILE TICKET FORM */}
              <div className="lg:col-span-2 space-y-4">
                <form onSubmit={handleTicketSubmit} className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4 text-xs font-sans">
                  <h3 className="text-xs font-black text-white uppercase tracking-wider block border-b border-slate-900 pb-2">Record Support Ticket</h3>
                  
                  <div className="space-y-1.5">
                    <label className="block text-xxs text-slate-500 font-bold uppercase">Problem Category *</label>
                    <select
                      value={ticketCategory}
                      onChange={e => setTicketCategory(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none"
                    >
                      <option value="Loans & Money">Loans & Money / Micro-Funding</option>
                      <option value="Maize & Bulk Wholesales">Maize & Bulk Wholesales</option>
                      <option value="CIPC & Permits">CIPC Registrations & Permits</option>
                      <option value="App Help">Mobile App / System Logs help</option>
                      <option value="Other">Other Difficulties</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xxs text-slate-500 font-bold uppercase">Details (Describe in easy words) *</label>
                    <textarea
                      required
                      rows={3}
                      value={ticketDescription}
                      onChange={e => setTicketDescription(e.target.value)}
                      placeholder="Type details in simple English so Thokozani can coordinate easily."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-550 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-2.5 rounded-xl text-xs transition-colors block text-center uppercase tracking-wider cursor-pointer"
                  >
                    Submit Ticket
                  </button>
                </form>
              </div>

              {/* LIST TICKETS */}
              <div className="lg:col-span-3 space-y-4">
                <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
                  <h3 className="text-xs font-black text-white uppercase tracking-wider block border-b border-slate-900 pb-2">My Active Cases</h3>
                  
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {activeTickets.map((tc) => (
                      <div key={tc.id} className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-1.5 flex justify-between items-start gap-4">
                        <div className="space-y-1 text-xxs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-white font-extrabold uppercase">{tc.id}</span>
                            <span className="text-indigo-400 font-bold">[{tc.category}]</span>
                          </div>
                          <p className="text-slate-300 leading-relaxed font-sans mt-1">{tc.description}</p>
                          <span className="text-[10px] text-slate-500 block font-mono">Dispatched: {tc.createdAt}</span>
                        </div>

                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider font-mono ${
                          tc.status === 'resolved' 
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                            : 'bg-amber-400/15 border border-amber-400/20 text-amber-400'
                        }`}>
                          {tc.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {activeSubTab === 'connect' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 animate-fade-in" id="connect-subtab-panel">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
                <Mail className="w-5 h-5 text-rose-400" />
                Community Connection & Support Hub
              </h2>
              <p className="text-xxs text-slate-400 mt-1">
                Stay updated with the weekly spaza news bulletin, or message our Cape Town support team directly.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
              {/* SECTION A: NEWSLETTER SIGNUP */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
                <div className="space-y-1">
                  <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 rounded-full text-[9px] font-bold uppercase font-mono">Newsletter Bulletin</span>
                  <h3 className="font-extrabold text-sm text-slate-100 font-sans">Join the Weekly Spaza Bulletin</h3>
                  <p className="text-xxs text-slate-400 leading-relaxed font-sans mt-1">
                    Get free tips, bulk grocery deals, local trading permit updates, and stories of growing businesses in your area directly in your inbox.
                  </p>
                </div>

                {newsSuccess ? (
                  <div className="p-4 bg-emerald-950/25 border border-emerald-900/40 rounded-xl text-xxs text-emerald-400 space-y-2 animate-scale-up">
                    <div className="flex gap-2 items-center">
                      <CheckCircle className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <span className="font-extrabold">You are Subscribed! 🎉</span>
                    </div>
                    <p className="text-slate-300 font-sans leading-relaxed">
                      Thanks for your interest! This newsletter signup isn't connected to a real mailing list yet, so no email was actually sent to <strong>{newsEmail}</strong>.
                    </p>
                    <button 
                      onClick={() => { setNewsSuccess(false); setNewsEmail(''); setNewsName(''); }}
                      className="text-[10px] text-emerald-400 underline font-bold mt-1"
                    >
                      Subscribe another email
                    </button>
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newsName || !newsEmail) return;
                      setNewsSuccess(true);
                      if (triggerNotification) {
                        triggerNotification(
                          "Signup Saved",
                          "This newsletter signup is not yet connected to a real mailing list.",
                          "info"
                        );
                      }
                    }} 
                    className="space-y-3 font-sans text-xs"
                    id="newsletter-form"
                  >
                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">Your Full Name</label>
                      <input 
                        type="text"
                        required
                        placeholder="eg. Thabo Sithole"
                        value={newsName}
                        onChange={(e) => setNewsName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 placeholder-slate-550 focus:outline-none focus:border-slate-700"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">Your Email Address</label>
                      <input 
                        type="email"
                        required
                        placeholder="eg. thabo@mybusiness.co.za"
                        value={newsEmail}
                        onChange={(e) => setNewsEmail(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 placeholder-slate-550 focus:outline-none focus:border-slate-700"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">Main Spaza Stock Type</label>
                      <select 
                        value={newsCategory}
                        onChange={(e) => setNewsCategory(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-slate-700"
                      >
                        <option value="Groceries">Daily Groceries (Maize, bread, flour)</option>
                        <option value="Sweets">Sweets, Chips & Cool drinks</option>
                        <option value="Paraffin">Paraffin, Coal & Gas fuel</option>
                        <option value="Fresh">Fresh Fruit & Vegetables</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-rose-600 hover:bg-rose-500 font-extrabold py-2.5 rounded-xl text-xs text-white uppercase tracking-wider transition-colors mt-2"
                    >
                      Subscribe Me Now! 🚀
                    </button>
                  </form>
                )}
              </div>

              {/* SECTION B: CONTACT US */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
                <div className="space-y-1">
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 rounded-full text-[9px] font-bold uppercase font-mono">Talk and Message Us</span>
                  <h3 className="font-extrabold text-sm text-slate-100 font-sans">Send Us a Direct Message</h3>
                  <p className="text-xxs text-slate-400 leading-relaxed font-sans mt-1">
                    Have a question or request about spaza permits, municipal listings, or CIPC applications? This form is not yet connected to a live support team -- it saves your message locally.
                  </p>
                </div>

                {contactSuccess ? (
                  <div className="p-4 bg-emerald-950/25 border border-emerald-900/40 rounded-xl text-xxs text-emerald-400 space-y-2 animate-scale-up">
                    <div className="flex gap-2 items-center">
                      <CheckCircle className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <span className="font-extrabold">Inquiry Sent! 📲</span>
                    </div>
                    <p className="text-slate-300 font-sans leading-relaxed">
                      Thank you, <strong>{contactName}</strong>. Your message about <strong>{contactTopic}</strong> was saved in this browser. This form is not yet connected to a real support team, so no one will contact you on <strong>{contactPhone}</strong> about it.
                    </p>
                    <button 
                      onClick={() => { setContactSuccess(false); setContactMessage(''); }}
                      className="text-[10px] text-emerald-400 underline font-bold mt-1"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!contactName || !contactPhone || !contactMessage) return;
                      setContactSuccess(true);
                      if (triggerNotification) {
                        triggerNotification(
                          "Message Saved",
                          "This form is not yet connected to a real support team.",
                          "info"
                        );
                      }
                    }} 
                    className="space-y-3 font-sans text-xs"
                    id="contact-us-form"
                  >
                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">Your Full Name</label>
                      <input 
                        type="text"
                        required
                        placeholder="eg. Thabo Sithole"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 placeholder-slate-550 focus:outline-none focus:border-slate-700"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">WhatsApp / Phone Number</label>
                      <input 
                        type="text"
                        required
                        placeholder="eg. +27 71 234 5678"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 placeholder-slate-550 focus:outline-none focus:border-slate-700"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">What do you need help with?</label>
                      <select 
                        value={contactTopic}
                        onChange={(e) => setContactTopic(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-slate-700"
                      >
                        <option value="CIPC Register">Govt & CIPC Registration Help</option>
                        <option value="SMME Bank">Opening an SMME Bank Account</option>
                        <option value="Wholesale Deals">Buying from Wholesale Cooperatives</option>
                        <option value="General Suggestion">General App Questions / Suggestions</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-extrabold text-slate-300">Message details</label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Describe your issue or what support you need here..."
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-200 placeholder-slate-550 focus:outline-none focus:border-slate-700"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-500 font-extrabold py-2.5 rounded-xl text-xs text-white uppercase tracking-wider transition-colors mt-2"
                    >
                      Send My Message 📲
                    </button>
                  </form>
                )}
              </div>

            </div>
          </div>
        )}

      </div>

    </div>
      <Footer />
    </>
  );
}
