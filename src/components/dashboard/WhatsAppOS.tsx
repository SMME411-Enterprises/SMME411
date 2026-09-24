import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Send, User, Check, CheckCheck, Phone, Video, Search, MessageSquare, AlertCircle, RefreshCw, SendHorizontal, Zap, FileText, Package, Landmark, ArrowRight, Eye, Sparkles, ArrowLeft, X, Command } from 'lucide-react';
import { BusinessInfo, SaleItem } from '../../types';
import { WHATSAPP_COMMANDS } from '../../lib/whatsapp/full-interface';

interface Message {
  sender: 'user' | 'gemini' | 'system';
  text: string;
  time: string;
}

interface WhatsAppOSProps {
  businessInfo: BusinessInfo;
  salesList: SaleItem[];
  onAddMessageAction?: (msg: string) => void;
}

const FAQS = [
  { text: "How do I upgrade to Registered Stage?", val: "What are the exact steps and cost to register my informal retail business via CIPC?" },
  { text: "Calculate my micro-loan readiness", val: "Audit my business metrics (trust score, revenue) and tell me if I qualify for a R20,000 micro-loan and how to improve qualifications." },
  { text: "Suggest markup for White Bread", val: "Recommended markup % and retail price strategy for loaves of white bread in Cape Town." },
  { text: "Explain B-BBEE Level 1 Affidavits", val: "Tell me how to declare a Level 1 B-BBEE rating and what benefits it brings." }
];

export default function WhatsAppOS({ 
  businessInfo: propBusinessInfo, 
  salesList: propSalesList,
  onAddMessageAction
}: Partial<WhatsAppOSProps> = {}) {
  const navigate = useNavigate();
  const businessInfo: BusinessInfo = propBusinessInfo || {
    owner: 'Sipho Zulu',
    name: 'Zulu Kasi Spaza',
    employees: 2,
    cipcNumber: 'K2023912831',
    industry: 'Retail & FMCG',
    businessType: 'Spaza Shop',
    location: 'Soweto, Johannesburg',
    registered: false,
    beeLevel: 'Level 1 B-BBEE',
    vatRegistered: false,
    established: '2022-04-15',
    trustScore: 750,
    stage: 'informal',
    bankAccountOpened: false,
    monthlyRevenue: 15000,
    hasSLA: false,
    permitStatus: 'none',
    coursesFinished: 0
  };
  const salesList = propSalesList || [];

  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'system',
      text: `⚡ SMME411 • WhatsApp OS Active\n🤖 Thokozani chatbot initialized.\n🌟 Business DNA Level: ${businessInfo.stage.toUpperCase()}\n📋 Live Ledger Count: ${salesList.length} logged records.\n📈 Trust Score: ${businessInfo.trustScore}%`,
      time: '09:00'
    },
    {
      sender: 'gemini',
      text: `Molo! Welcome to your digital South African SMME Hub advisor. I am Coach Thokozani. \n\nI can assist you with:\n• Free CIPC registration pipelines\n• Tax & municipal informal trading permits\n• SMME banking setups\n• Wholesaler collaborative logistics.\n\nChoose an option below or type any operational growth question in simple township terms!`,
      time: '09:01'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Template Form States
  const [activeTemplate, setActiveTemplate] = useState<'receipt' | 'bulk_proc' | 'sefa_compliance'>('receipt');
  const [receiptCustomer, setReceiptCustomer] = useState('Siya Bikitsha');
  const [receiptTotal, setReceiptTotal] = useState(275);
  const [receiptItems, setReceiptItems] = useState('White Bread x2 (R36), Maize Meal 10kg x1 (R185), Coke 2L x2 (R54)');
  const [bulkCooperativeNote, setBulkCooperativeNote] = useState('Metro Cash & Carry Hub Order - urgent morning restock');
  const [bulkCooperativeValue, setBulkCooperativeValue] = useState(1770);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAiTyping]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: Message = {
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsAiTyping(true);
    onAddMessageAction?.(textToSend);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          score: businessInfo.trustScore,
          name: businessInfo.name,
          stage: businessInfo.stage
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, {
          sender: 'gemini',
          text: data.reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        throw new Error('API failure');
      }
    } catch (err) {
      // High fidelity fallback response
      setTimeout(() => {
        let replyText = `Thanks for sharing. Let's look at your ${businessInfo.name} stats! Since your Trust DNA level is ${businessInfo.trustScore}%, we should immediately focus on stabilizing ledger consistency.`;
        const low = textToSend.toLowerCase();

        if (low.includes('cipc') || low.includes('register')) {
          replyText = `🇿🇦 **CIPC Incorporation Strategy**:\n\n1. Use the **Compliance Tracker** tab in the OS.\n2. Complete the automated CIPC Wizard.\n3. The application is completely free and automatically issues a B-BBEE level affidavit declaring you 100% locally-owned.\n\nThis will instantly boost your Trust Score by **+15%**!`;
        } else if (low.includes('loan') || low.includes('credit') || low.includes('qualify') || low.includes('funding')) {
          replyText = `💵 **Micro-Loan Assessment**:\n\n• **Current Trust Score**: ${businessInfo.trustScore}%\n• **Status**: ${businessInfo.trustScore >= 75 ? '🔥 High Readiness' : '⚠️ Formative Stage'}\n\n**Action Steps** to unlock loan pools:\n- Reach 15 sales records logged (operational velocity proof).\n- Complete banking credentials link. \n\nOur cooperative finance partner (SEFA) accepts this digital passport as a substitute for traditional collateral!`;
        } else if (low.includes('bread') || low.includes('markup') || low.includes('price')) {
          replyText = `🍞 **White Bread Economics**:\n\n• Average wholesale price per loaf: **R13.50**\n• Recommended retail markup: **25% - 33%**\n• Suggested retail listing: **R17.00 - R18.00**\n\n*Pro Tip*: Pair bread with essential butter/margarine listings on lower shelves to drive cart cross-selling!`;
        } else if (low.includes('affidavit') || low.includes('bee')) {
          replyText = `🛡️ **B-BBEE Level 1 Affidavit**:\n\nAll South African SMMEs with sub-R10M annual revenue are eligible for a Level 1 Rating. \n\n• **How to obtain**: Download our pre-filled legal template from the compliance wing, digital sign, and attach to your Passport to guarantee premier wholesale trader credentials!`;
        } else if (low.includes('receipt') || low.includes('sales invoice') || low.includes('sales receipt')) {
          replyText = `📋 **Sales Invoice Audit Verified**:\n\nOutstanding entry! Generating the formatted customer invoice provides high-velocity data proof. \n- **Customer**: ${receiptCustomer}\n- **Value Checked**: R${receiptTotal}\n\nThis confirms ledger consistency on NYDA/SEDA records. Added +5 points to your trust projection!`;
        } else if (low.includes('cooperative') || low.includes('bulk procurement')) {
          replyText = `📦 **Cooperative Bulk Booking Processed**:\n\nI have evaluated your collaborative bulk logistics request for Metro Wholesalers (R${bulkCooperativeValue}). By pooling space allocation with regular neighbors in the Gugulethu corridor, you successfully save an estimated **R185 in fuel logistics overheads**!`;
        } else if (low.includes('sefa') || low.includes('turnover')) {
          replyText = `🏛️ **SEFA Attestation Evaluation**:\n\nVerified credentials verified! Your trust scorecard of **${businessInfo.trustScore}%** with **${salesList.length} registered sales** logs matches the threshold for the SEFA Informal Trader Grant evaluation. Proceeding application with our digital audit trails.`;
        } else if (low.includes('kazang') || low.includes('airtime') || low.includes('electricity') || low.includes('dstv') || low.includes('vas')) {
          replyText = `⚡ **Kazang Spaza OS Integration**:\n\nYour physical/virtual Kazang merchant terminal is fully integrated!\n\n• **Smart Wallet Balance**: R1,450.50 ZAR\n• **Active Terminal**: TML-9923 (VAS & Card active)\n\n**To sell airtime/electricity, sync balances, or view transaction ledger commissions, go to the "Kazang Terminal" tab** under the Operations menu in your SMME411 Workspace!\n\nEvery approved VAS sale earns you 5% direct commission and awards **+5 Trust Score Points** automatically!`;
        }

        setMessages(prev => [...prev, {
          sender: 'gemini',
          text: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }, 900);
    } finally {
      setIsAiTyping(false);
    }
  };

  const getFormattedTemplate = (): string => {
    const dateStr = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' });
    if (activeTemplate === 'receipt') {
      return `*${businessInfo.name.toUpperCase()}* 🏪\n*TAX SALES RECEIPT*\n---------------------------------------\n*Receipt No:* #REC-${Date.now().toString().slice(-6)}\n*Date:* ${dateStr}\n*Customer:* ${receiptCustomer}\n---------------------------------------\n*Items Sold:*\n• ${receiptItems.split(', ').join('\n• ')}\n---------------------------------------\n*Grand Total:* *R${receiptTotal}*\n*Payment Mode:* Cash Drawer Sync 💸\n---------------------------------------\n_SMME411 OS Trust-Verified Ledger_`;
    } else if (activeTemplate === 'bulk_proc') {
      return `*COOPERATIVE WHOLESALER ORDER REQ* 📦\n*Bulk Procurement Booking*\n---------------------------------------\n*To:* Metro Cash & Carry (Gugulethu Annex)\n*From:* ${businessInfo.name}\n---------------------------------------\n*Order Specification:*\n• Maize Meal 10kg x 5 (R900)\n• Cooking Oil 2L x 8 (R600)\n• White Bread (Crates of 10) x 2 (R270)\n---------------------------------------\n*Aggregate Value:* *R${bulkCooperativeValue}*\n*Verification SLA Score:* 94% ✓\n*Instruction Note:* ${bulkCooperativeNote}\n---------------------------------------\n_Cooperative Logistics Collective Hub_`;
    } else {
      return `*STATE SMME DEVELOPMENT AGENCY (SEFA)* 🏛\n*Digital Proof of Turnover & Passport*\n---------------------------------------\n*Enterprise Name:* ${businessInfo.name}\n*Owner:* ${businessInfo.owner}\n*Trust Passport Score:* *${businessInfo.trustScore}%* ✓\n---------------------------------------\n*Verified 30-Day Velocity:*\n• Logged Ledgers: ${salesList.length} logs\n• Estimated Monthly Revenue: R${businessInfo.monthlyRevenue.toLocaleString()}\n---------------------------------------\n*Status:* *RECOMMENDED CAP CONSTRAINTS REMOVAL*\n*Indicated Capital Eligibility:* *R${Math.round(businessInfo.trustScore * 1800).toLocaleString()}*\n---------------------------------------\n_SMME411 Double Ledger Attestation_`;
    }
  };

  const handleSendTemplate = () => {
    const formatted = getFormattedTemplate();
    handleSend(formatted);
  };

  // Safe renderer to convert WhatsApp asterisks/formatting back to bold/italic for a gorgeous look.
  // Handles both WhatsApp's own single-asterisk *bold* convention and
  // standard **bold** markdown (what Gemini and the canned fallback
  // replies both actually use) -- matching only the single-star pattern
  // used to consume one asterisk from each side of a **double** pair,
  // leaving a stray literal "*" visible before and after every bolded
  // heading in the chat bubble.
  const renderFormattedWhatsAppText = (text: string) => {
    return text.split('\n').map((line, idx) => {
      const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g);
      return (
        <div key={idx} className="min-h-[14px]">
          {parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**') && part.length > 3) {
              return <strong key={pIdx} className="font-extrabold text-white">{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith('*') && part.endsWith('*')) {
              return <strong key={pIdx} className="font-extrabold text-white">{part.slice(1, -1)}</strong>;
            }
            if (part.startsWith('_') && part.endsWith('_')) {
              return <em key={pIdx} className="italic text-slate-400">{part.slice(1, -1)}</em>;
            }
            return <span key={pIdx}>{part}</span>;
          })}
        </div>
      );
    });
  };

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto" id="whatsapp-outer-wrapper">
      {/* Back and Close buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 w-full mb-4 border-b border-slate-900 pb-4">
        <BackButton showClose showHome id="whatsapp-back-btn" />
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            WhatChimp Co-existence Active (+27 76 888 3000)
          </div>
          <button
            onClick={() => navigate('/whatchimp')}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-mono text-emerald-300 border border-emerald-500/30 transition flex items-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            WhatChimp Enterprise Hub
          </button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6 w-full" id="whatsapp-module-container">
      
      {/* WHATSAPP PHONE CHAT SIMULATOR */}
      <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[580px]" id="whatsapp-sim-core">
        {/* PHONE/WHATSAPP TOP BAR */}
        <div className="bg-[#075e54] text-white px-4 py-3 flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 border border-emerald-400 rounded-full flex items-center justify-center font-bold text-white relative">
              <User className="w-5 h-5" />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#075e54] rounded-full"></span>
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-white">Thokozani SMME411 Coach</h4>
              <span className="text-[10px] text-emerald-100 flex items-center gap-1">
                <Zap className="w-2.5 h-2.5 text-yellow-400 animate-pulse fill-yellow-400" />
                Real-time Growth & Compliance OS Assistant
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 text-emerald-100">
            <Phone className="w-4 h-4 hover:text-white cursor-pointer" />
            <Video className="w-4.5 h-4.5 hover:text-white cursor-pointer" />
            <Search className="w-4 h-4 hover:text-white cursor-pointer" />
          </div>
        </div>

        {/* CHAT BUBBLE WORKSPACE */}
        <div className="flex-1 bg-[#0b141a] p-4 overflow-y-auto scrollbar-thin space-y-3.5 flex flex-col" id="whatsapp-bubbles-container">
          {messages.map((msg, idx) => {
            if (msg.sender === 'system') {
              return (
                <div key={idx} className="self-center bg-slate-950/90 border border-slate-800 text-slate-300 font-mono text-[10px] px-3.5 py-2 rounded-xl text-center max-w-[85%] leading-relaxed">
                  {msg.text}
                </div>
              );
            }

            const isUser = msg.sender === 'user';
            return (
              <div
                key={idx}
                className={`max-w-[78%] rounded-2xl p-3 text-xs leading-relaxed shadow-md relative ${
                  isUser
                    ? 'self-end bg-[#005c4b] text-teal-50 rounded-tr-none'
                    : 'self-start bg-[#202c33] text-slate-100 rounded-tl-none'
                }`}
              >
                <div className="whitespace-pre-wrap">
                  {msg.text.includes('*') || msg.text.includes('_') ? renderFormattedWhatsAppText(msg.text) : msg.text}
                </div>
                <div className="flex items-center justify-end gap-1 mt-1.5 text-[9px] text-slate-400/90">
                  <span>{msg.time}</span>
                  {isUser && <CheckCheck className="w-3 h-3 text-sky-400" />}
                </div>
              </div>
            );
          })}

          {isAiTyping && (
            <div className="self-start bg-[#202c33] text-slate-400 rounded-2xl rounded-tl-none p-3 text-xs flex items-center gap-2">
              <span className="font-bold text-xxs">Coach Thokozani is evaluating your data</span>
              <div className="flex gap-1">
                <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce"></span>
                <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1 h-1 bg-slate-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* QUICK FAQS RAIL */}
        <div className="bg-[#111b21] border-t border-slate-800 p-2 overflow-x-auto scrollbar-thin shrink-0">
          <div className="flex gap-2 whitespace-nowrap px-1">
            {FAQS.map((faq, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(faq.val)}
                className="bg-[#202c33] hover:bg-[#2a3942] border border-slate-800 text-slate-200 text-xxs font-semibold px-3 py-1.5 rounded-full transition-all shrink-0 active:scale-95 cursor-pointer"
              >
                💡 {faq.text}
              </button>
            ))}
          </div>
        </div>

        {/* QUICK COMMAND CHIPS BAR */}
        <div className="px-3 py-2 bg-[#111b21] border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[10px] font-mono shrink-0">
          <span className="text-emerald-400 font-bold shrink-0 flex items-center gap-1">
            <Command className="w-3 h-3" />
            Commands:
          </span>
          {Object.entries(WHATSAPP_COMMANDS).slice(0, 8).map(([cmd, label]) => (
            <button
              key={cmd}
              type="button"
              onClick={() => {
                setInputValue(`/${cmd}`);
              }}
              className="px-2 py-0.5 bg-slate-800 hover:bg-emerald-950 hover:text-emerald-300 text-slate-300 border border-slate-700 hover:border-emerald-700 rounded-full shrink-0 transition-colors cursor-pointer"
              title={label}
            >
              /{cmd}
            </button>
          ))}
        </div>

        {/* SEND MESSAGE FORM */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(inputValue);
          }}
          className="bg-[#1f2c34] p-3 flex items-center gap-2 shrink-0"
        >
          <input
            id="whatsapp-input-chat"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask Thokozani about grants, permits, local wholesalers..."
            className="flex-1 bg-[#2a3942] border-0 rounded-xl px-4 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
          />
          <button
            id="whatsapp-btn-send"
            type="submit"
            className="bg-[#00a884] hover:bg-[#00bc93] text-white p-2.5 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <SendHorizontal className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* WHATSAPP MSG TEMPLATE GENERATOR & DETAILED PREVIEW */}
      <div className="w-full xl:w-[360px] bg-slate-950/40 border border-slate-850 rounded-3xl p-5 shadow-2xl flex flex-col justify-between h-[580px] space-y-4" id="whatsapp-preview-engine">
        
        <div className="space-y-4 flex-grow overflow-y-auto scrollbar-thin pr-1">
          <div className="border-b border-slate-805 pb-3">
            <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
              <FileText className="w-4.5 h-4.5 text-indigo-400" />
              Trade Invoice Builder
            </h3>
            <p className="text-[10px] text-slate-400 leading-normal font-sans mt-1">
              Select and customize standard SMME receipts/documents before blasting to Whatsapp Coach or SEDA archives.
            </p>
          </div>

          {/* TEMPLATE PICKER BUTTONS */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-900/60 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTemplate('receipt')}
              className={`py-1.5 rounded-lg text-[9px] font-bold font-mono uppercase transition-all whitespace-nowrap cursor-pointer ${
                activeTemplate === 'receipt' 
                  ? 'bg-[#00a884] text-white border border-[#00a884]' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Receipt
            </button>
            <button
              onClick={() => setActiveTemplate('bulk_proc')}
              className={`py-1.5 rounded-lg text-[9px] font-bold font-mono uppercase transition-all whitespace-nowrap cursor-pointer ${
                activeTemplate === 'bulk_proc' 
                  ? 'bg-[#00a884] text-white border border-[#00a884]' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Wholesale
            </button>
            <button
              onClick={() => setActiveTemplate('sefa_compliance')}
              className={`py-1.5 rounded-lg text-[9px] font-bold font-mono uppercase transition-all whitespace-nowrap cursor-pointer ${
                activeTemplate === 'sefa_compliance' 
                  ? 'bg-[#00a884] text-white border border-[#00a884]' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              SEFA Cert
            </button>
          </div>

          {/* DYNAMIC FORM CONTROLS */}
          <div className="space-y-3 pt-1 text-[10px] font-sans">
            {activeTemplate === 'receipt' && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-slate-400 font-extrabold uppercase text-[9px]">Client Name:</label>
                  <input
                    type="text"
                    value={receiptCustomer}
                    onChange={(e) => setReceiptCustomer(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-slate-400 font-extrabold uppercase text-[9px]">Total (R):</label>
                    <input
                      type="number"
                      value={receiptTotal}
                      onChange={(e) => setReceiptTotal(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 font-extrabold uppercase text-[9px]">Type:</label>
                    <span className="w-full bg-slate-950 border border-slate-850 text-slate-500 rounded-lg px-2.5 py-1.5 block text-center select-none font-mono font-bold">
                      Cash Sync
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-extrabold uppercase text-[9px]">Items Sold:</label>
                  <textarea
                    rows={2}
                    value={receiptItems}
                    onChange={(e) => setReceiptItems(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-[10px] focus:outline-none focus:ring-1 focus:ring-[#00a884] font-mono leading-normal resize-none"
                    placeholder="Comma-separated items"
                  />
                </div>
              </div>
            )}

            {activeTemplate === 'bulk_proc' && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-slate-400 font-extrabold uppercase text-[9px]">Procured Value (R):</label>
                  <input
                    type="number"
                    value={bulkCooperativeValue}
                    onChange={(e) => setBulkCooperativeValue(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-[10.5px] focus:outline-none focus:ring-1 focus:ring-[#00a884]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-400 font-extrabold uppercase text-[9px]">Warehouse Hub Instruction:</label>
                  <textarea
                    rows={3}
                    value={bulkCooperativeNote}
                    onChange={(e) => setBulkCooperativeNote(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-[10px] focus:outline-none focus:ring-1 focus:ring-[#00a884] leading-normal font-sans resize-none"
                  />
                </div>
              </div>
            )}

            {activeTemplate === 'sefa_compliance' && (
              <div className="bg-slate-900 p-3 rounded-2xl border border-indigo-900/20 text-center space-y-2">
                <div className="w-9 h-9 bg-indigo-500/10 border border-indigo-550/25 rounded-full flex items-center justify-center text-indigo-400 mx-auto">
                  <Landmark className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-200 block">SMME411 Attestation Auto-fill</span>
                <p className="text-[9.5px] font-sans text-slate-400 leading-relaxed text-center">
                  Synthesizes your Trust DNA rating **({businessInfo.trustScore}%)** alongside your validated ledger registers seamlessly. Ready to dispatch.
                </p>
              </div>
            )}
          </div>

          {/* REALISTIC WHATSAPP GREEN BALLOON PREVIEW */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[9px] uppercase font-black text-slate-500 block tracking-wider flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> WhatsApp Sandbox Outbox Preview
            </span>
            <div className="bg-[#0b141a] p-3 rounded-2xl border border-emerald-950/40 relative">
              <div className="bg-[#002f26] border border-emerald-900/60 p-3 rounded-xl rounded-tr-none text-teal-100 text-[10px] font-sans leading-relaxed whitespace-pre-wrap max-w-full font-mono relative shadow-inner">
                {renderFormattedWhatsAppText(getFormattedTemplate())}
                
                <span className="absolute bottom-1 right-2 w-3.5 h-3">
                  <CheckCheck className="w-3 h-3 text-emerald-400" />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SHIP/DISPATCH TRIGGER */}
        <button
          onClick={handleSendTemplate}
          className="w-full py-2 px-4 bg-[#00a884] hover:bg-[#00bc93] text-white font-mono font-bold text-xs uppercase tracking-wider rounded-xl transition-all border border-[#009b7a] flex items-center justify-center gap-2 cursor-pointer py-2.5 active:scale-95"
        >
          <span>Blast Trade to Chat Stream</span>
          <ArrowRight className="w-4 h-4 animate-pulse" />
        </button>

      </div>

    </div>
  </div>
);
}
