// src/components/dashboard/WhatsAppFirstDashboard.tsx
import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Send, 
  Download, 
  TrendingUp, 
  Award, 
  History, 
  ShieldAlert, 
  Sparkles, 
  Smartphone, 
  CheckCircle2, 
  ExternalLink,
  HelpCircle,
  Clock,
  ArrowUpRight,
  FileSpreadsheet,
  AlertCircle,
  Users,
  Zap,
  Radio,
  Globe,
  CreditCard,
  Share2,
  Play
} from 'lucide-react';
import { TRUST_SCORE_BASELINE, formatTrustScore, getTrustTier, trustScorePercent } from '../../lib/score/trustScale';
import { Card } from '../ui/Card';
import { ModalShell } from '../ui/ModalShell';

const StakeholderOutreach = React.lazy(() => import('./StakeholderOutreach'));

interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: string;
  status: 'synced_wa' | 'processed';
}

interface WhatsAppFirstDashboardProps {
  businessInfo?: any;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function WhatsAppFirstDashboard({ businessInfo, triggerNotification }: WhatsAppFirstDashboardProps) {
  // Load Payfast variables dynamically
  const pfMerchantId = import.meta.env.VITE_PAYFAST_MERCHANT_ID || '10000100';
  const pfMerchantKey = import.meta.env.VITE_PAYFAST_MERCHANT_KEY || '46f0ee2a074f0';
  const pfSandbox = import.meta.env.VITE_PAYFAST_SANDBOX !== 'false';
  const pfBaseUrl = pfSandbox ? 'https://sandbox.payfast.co.za/eng/process' : 'https://www.payfast.co.za/eng/process';

  // Simulator state
  const [phoneNumber, setPhoneNumber] = useState('+27 76 324 3136');
  const [inputText, setInputText] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    { sender: 'bot', text: '👋 Welcome to *SMME411*! I\'m your automatic 24/7 WhatsApp business assistant.', time: '09:00 AM' },
    { sender: 'bot', text: 'Reply with "*START*" to initiate no-web onboarding, or "*help*" to see available command keys.', time: '09:01 AM' }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Campaign & Broadcast states
  const [selectedCampaignPreset, setSelectedCampaignPreset] = useState('coop_pooling');
  const [campaignMethod, setCampaignMethod] = useState<'payfast' | 'ozow'>('ozow');
  const [customClientName, setCustomClientName] = useState('Soweto Fresh Food Vendor');
  const [campaignAmount, setCampaignAmount] = useState('850');
  // Used to start pre-seeded with two "DELIVERED" campaigns and real-looking
  // revenue (R105,400 / R38,250) that never happened -- this whole panel is
  // a simulator (no real WhatsApp Business API send or payment collection
  // is wired here), so starting it with fabricated history misrepresented
  // past results. Honest empty until the person actually runs the
  // simulator themselves.
  const [broadcastLog, setBroadcastLog] = useState<Array<{ id: string; time: string; templateName: string; count: number; status: string; gateway: string; revenue: number }>>([]);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [activeGatewayUrl, setActiveGatewayUrl] = useState<string | null>(null);
  const [activeGatewayRequest, setActiveGatewayRequest] = useState<any | null>(null);
  const [simulatedGatewayShown, setSimulatedGatewayShown] = useState(false);

  // Read-only dashboard states -- used to always start from these hardcoded
  // demo numbers (45 / R4,200) regardless of the real businessInfo this
  // component is passed, and never read that prop at all. Real users with
  // a real (possibly zero) trust score or revenue saw someone else's demo
  // figures instead of their own.
  const [trustScore, setTrustScore] = useState<number>(businessInfo?.trustScore ?? TRUST_SCORE_BASELINE);
  const [salesLogged, setSalesLogged] = useState(0);
  const [revenueTotal, setRevenueTotal] = useState<number>(businessInfo?.monthlyRevenue ?? 0);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!businessInfo) return;
    if (typeof businessInfo.trustScore === 'number') setTrustScore(businessInfo.trustScore);
    if (typeof businessInfo.monthlyRevenue === 'number') setRevenueTotal(businessInfo.monthlyRevenue);
  }, [businessInfo?.trustScore, businessInfo?.monthlyRevenue]);

  // Used to start pre-seeded with 5 "real-looking" demo transactions
  // (TX-4921 etc) that never happened, shown unlabeled in the Historical
  // Sync Log below -- same fabrication pattern as the broadcastLog fix
  // above. Honest empty until real WhatsApp-synced sales populate it via
  // the localStorage sync effect below.
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Handle auto scrolling to bottom of phone screen
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isTyping]);

  // Sync initial stats from backend / local storage if available
  useEffect(() => {
    try {
      const raw = localStorage.getItem('supabase_businesses');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.length > 0) {
          setTrustScore(parsed[0].trustScore || TRUST_SCORE_BASELINE);
          setRevenueTotal(parsed[0].monthlyRevenue || 0);
        }
      }

      const rawSales = localStorage.getItem('supabase_sales');
      if (rawSales) {
        const salesList = JSON.parse(rawSales);
        if (Array.isArray(salesList)) {
          setSalesLogged(salesList.length);
          const incrementalRev = salesList.reduce((acc, s) => acc + (s.price || 0), 0);
          setRevenueTotal(incrementalRev);

          // Prepend formatted lists
          const newTx = salesList.map((s, idx) => ({
            id: `TX-WA${1000 + idx}`,
            date: s.date || '2026-06-03',
            amount: s.price,
            type: `${s.type || 'WhatsApp'} : ${s.item}`,
            status: 'synced_wa' as const
          }));
          setTransactions(prev => [...newTx, ...prev]);
        }
      }
    } catch (e) {}

    // Listen for real-time DB changes to refresh dashboard counts automatically
    const handleDbSync = () => {
      try {
        const raw = localStorage.getItem('supabase_businesses');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.length > 0) {
            setTrustScore(parsed[0].trustScore || TRUST_SCORE_BASELINE);
            setRevenueTotal(parsed[0].monthlyRevenue || 0);
          }
        }
        const rawSales = localStorage.getItem('supabase_sales');
        if (rawSales) {
          const salesList = JSON.parse(rawSales);
          if (Array.isArray(salesList)) {
            setSalesLogged(salesList.length);
            const incrementalRev = salesList.reduce((acc, s) => acc + (s.price || 0), 0);
            setRevenueTotal(incrementalRev);
          }
        }
      } catch (e) {}
    };

    window.addEventListener('db_updated', handleDbSync);
    return () => window.removeEventListener('db_updated', handleDbSync);
  }, []);

  // Send message to the custom API webhook route
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    const userText = inputText;
    setInputText('');
    
    // Add user bubble
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChatMessages(prev => [...prev, { sender: 'user', text: userText, time: timeStr }]);
    
    setIsTyping(true);

    try {
      // Hit the real local server /api/whatsapp/webhook we created
      const response = await fetch('/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: phoneNumber,
          text: userText
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        setTimeout(() => {
          setIsTyping(false);
          setChatMessages(prev => [...prev, { 
            sender: 'bot', 
            text: data.reply || 'Server responded without content body.', 
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
          }]);

        }, 800);
      } else {
        throw new Error('Non-200 webhook answer');
      }
    } catch (err) {
      setTimeout(() => {
        setIsTyping(false);
        setChatMessages(prev => [...prev, {
          sender: 'bot',
          text: `❌ Communication error. Webhook failed to answer.\n\n_Note: Please ensure the development server is fully started._`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }, 800);
    }
  };

  const handleSimulateCommand = (command: string) => {
    setInputText(command);
  };

  // This whole panel is a simulator -- no real WhatsApp Business API send
  // is wired here, and no payment is actually collected. This used to
  // mark every run 'DELIVERED' with a "revenue" figure computed as if that
  // amount had actually been charged to real recipients, and log a fake
  // 'campaign_dispatched' event into the real, shared eventStream (used
  // elsewhere for real business intelligence) -- polluting real
  // infrastructure with invented delivery/revenue numbers. Now honestly
  // labeled SIMULATED throughout and no longer writes to the real event
  // stream.
  const handleDispatchCampaign = () => {
    setIsBroadcasting(true);
    if (triggerNotification) {
      triggerNotification("Campaign Processing", `Initializing WhatsApp dispatch simulation...`, "info");
    }

    setTimeout(() => {
      setIsBroadcasting(false);
      const randId = `BC-${Math.floor(930 + Math.random() * 70)}`;
      const nowStr = new Date().toLocaleString([], { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

      let tplName = 'Bulk Maize Co-Op Pooling';
      let targetCount = 120;
      let costValue = Number(campaignAmount) || 850;

      if (selectedCampaignPreset === 'weekly_sub') {
        tplName = 'Weekly Marketplace Subscription';
        targetCount = 145;
      } else if (selectedCampaignPreset === 'cipc_annual') {
        tplName = 'CIPC Annual Desk Filing Fee';
        targetCount = 60;
      } else if (selectedCampaignPreset === 'custom_bill') {
        tplName = `Custom Bill Invoice to [${customClientName}]`;
        targetCount = 1;
      }

      const freshLog = {
        id: randId,
        time: nowStr,
        templateName: tplName,
        count: targetCount,
        status: 'SIMULATED',
        gateway: campaignMethod === 'payfast' ? 'PayFast (EFT/Card)' : 'Ozow (Instant EFT)',
        revenue: costValue * targetCount
      };

      setBroadcastLog(prev => [freshLog, ...prev]);

      // Sandbox payment link preview for this simulated campaign -- no
      // real charge is created and no recipient is actually paying.
      const finalMerchantReference = `REF-${Math.floor(100000 + Math.random() * 900000)}`;
      const securePayRequest = {
        id: finalMerchantReference,
        amount: costValue,
        itemName: tplName,
        itemDescription: `Corporate settlement via ${campaignMethod.toUpperCase()}`,
        customerName: selectedCampaignPreset === 'custom_bill' ? customClientName : 'Thabo Kasi Merchant',
        customerEmail: 'billing@townshipcorp.co.za',
        paymentMethod: campaignMethod
      };

      setActiveGatewayRequest(securePayRequest);

      const simulatedUrl = campaignMethod === 'payfast'
        ? `${pfBaseUrl}?merchant_id=${pfMerchantId}&merchant_key=${pfMerchantKey}&amount=${costValue}&item_name=${encodeURIComponent(tplName)}&m_payment_id=${finalMerchantReference}`
        : `https://pay.ozow.com/SMM-411-EFT?amount=${costValue}&transactionReference=${finalMerchantReference}&isTest=true`;

      setActiveGatewayUrl(simulatedUrl);

      if (triggerNotification) {
        triggerNotification(
          "📢 Simulated Broadcast Complete",
          `Simulation only -- no real WhatsApp message was sent and no payment was collected. Preview: "${tplName}" to ${targetCount} SMME wallets via ${campaignMethod.toUpperCase()}.`,
          "info"
        );
      }
    }, 1500);
  };

  const handleTriggerSimulatedCheckout = () => {
    if (!activeGatewayRequest) {
      // populate defaults if none
      const finalMerchantReference = `REF-${Math.floor(100000 + Math.random() * 900000)}`;
      const val = Number(campaignAmount) || 850;
      const tName = selectedCampaignPreset === 'coop_pooling' ? 'Bulk Maize Co-Op Pooling' : 'Marketplace Subscription';
      const securePayRequest = {
        id: finalMerchantReference,
        amount: val,
        itemName: tName,
        itemDescription: `Corporate settlement via ${campaignMethod.toUpperCase()}`,
        customerName: 'Siyabonga Nkwanyana',
        customerEmail: 'siyabonga@spazahub.co.za',
        paymentMethod: campaignMethod
      };
      setActiveGatewayRequest(securePayRequest);
      const simulatedUrl = campaignMethod === 'payfast' 
        ? `${pfBaseUrl}?merchant_id=${pfMerchantId}&merchant_key=${pfMerchantKey}&amount=${val}&item_name=${encodeURIComponent(tName)}&m_payment_id=${finalMerchantReference}`
        : `https://pay.ozow.com/SMM-411-EFT?amount=${val}&transactionReference=${finalMerchantReference}&isTest=true`;
      setActiveGatewayUrl(simulatedUrl);
    }
    setSimulatedGatewayShown(true);
  };

  const handleClearBroadcastLogs = () => {
    setBroadcastLog([]);
    if (triggerNotification) {
      triggerNotification("Logs Cleared", "Broadcast campaign logs reset successfully.", "info");
    }
  };

  const handleDownloadReport = (type: 'weekly' | 'monthly') => {
    try {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - (type === 'weekly' ? 7 : 30));
      const rows = transactions.filter(tx => {
        const d = new Date(tx.date);
        return !isNaN(d.getTime()) ? d >= cutoff : true;
      });

      const header = 'TX Ref,Date,Description,Amount (ZAR),Origin\n';
      const body = rows.map(tx => `${tx.id},${tx.date},"${tx.type.replace(/"/g, '""')}",${tx.amount},${tx.status === 'synced_wa' ? 'WhatsApp' : 'Admin'}`).join('\n');
      const summary = `# ${type === 'weekly' ? 'Weekly' : 'Monthly'} Shop Ledger -- Trust Score: ${trustScore} / 1000, Revenue tracked: R ${revenueTotal.toLocaleString()}\n`;
      const csv = `${summary}${header}${body}\n`;

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `shop-ledger-${type}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setDownloadSuccess(`Your ${type} shop ledger CSV has downloaded.`);
    } catch (err) {
      setDownloadSuccess(null);
      if (triggerNotification) {
        triggerNotification('Download Failed', 'Could not download the report in this browser.', 'alert');
      }
    }
    setTimeout(() => setDownloadSuccess(null), 4000);
  };

  return (
    <div className="space-y-6 font-sans select-none max-w-7xl mx-auto" id="whatsapp-first-framework">
      
      {/* EXPLAINER TOP JUMBOTRON */}
      <Card radius="3xl" className="relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-radial-gradient from-blue-500/10 to-transparent pointer-events-none rounded-full"></div>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-pink-400">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-ping"></span>
              Why WhatsApp First?
            </div>
            <h2 className="text-xl font-black text-slate-100 tracking-tight">
              Most shop owners run their stores on their phones, not on big computers!
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
              You walk around and work hard on your feet to run your shop. You don't have time to sit at a desk. So, you can write down your sales and expenses (just type "sale 500" or "expense 200"), and check your trust rating, simply by sending easy text messages on WhatsApp. This web page acts as your shop's official report card to watch your progress!
            </p>
          </div>

          <div className="bg-indigo-950/20 border border-indigo-900/30 rounded-2xl p-4 shrink-0 sm:max-w-xs text-xxs leading-relaxed">
            <span className="text-indigo-400 font-bold block uppercase mb-1">WhatsApp Commands</span>
            <span className="text-indigo-300 block">📞 Use daily to log sales and expenses, and check your score.</span>
            <span className="text-indigo-300/70 block mt-1">💻 Use this website to print out easy profit charts and show them to helpers.</span>
          </div>
        </div>
      </Card>

      {/* CORE SPLIT SCREEN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: INTERACTIVE WHATSAPP EMULATOR SMARTPHONE (5 COLS) */}
        <div className="lg:col-span-5 flex justify-center">
          
          <div className="w-full max-w-sm rounded-[40px] bg-slate-950 border-8 border-slate-900 shadow-2xl p-3 relative overflow-hidden" style={{ minHeight: '580px' }} id="simulated-smartphone-frame">
            
            {/* PHONE SPEAKER/CAMERA BAR */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-slate-900 rounded-b-2xl z-20 flex justify-center items-center">
              <span className="w-12 h-1 bg-slate-800 rounded-full block mb-1"></span>
            </div>

            {/* STATUS HEADER BAR */}
            <div className="bg-[#075e54] text-white px-4 pt-5 pb-3 rounded-t-3xl flex items-center justify-between shadow-md relative z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-black text-xs text-[#128c7e] border border-[#128c7e]">
                  411
                </div>
                <div>
                  <div className="text-xs font-black tracking-tight flex items-center gap-1">
                    SMME411 Assistant
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  </div>
                  <span className="text-[9px] text-slate-300 block leading-tight font-mono">Business Account</span>
                </div>
              </div>
              
              <div className="text-right text-[9px] font-mono opacity-80">
                Online
              </div>
            </div>

            {/* CHAT THREAD CANVAS */}
            <div className="bg-[#ebd9fc]/10 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] px-3 py-4 overflow-y-auto space-y-4" style={{ height: '380px' }}>
              
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-3 space-y-1 shadow-sm text-xxs ${
                    msg.sender === 'user'
                      ? 'bg-[#005c4b] text-white rounded-tr-none'
                      : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
                  }`}>
                    <p className="whitespace-pre-wrap select-text leading-relaxed font-sans font-medium">{msg.text}</p>
                    <span className="text-[7.5px] text-slate-400 text-right block font-mono">{msg.time}</span>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 rounded-tl-none animate-pulse">
                    <span className="text-[9px] text-slate-500 font-bold font-mono">Assistant typing...</span>
                  </div>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* INPUT MESSAGE CONTROLS */}
            <form onSubmit={handleSendMessage} className="bg-slate-900 p-2 border-t border-slate-800 flex items-center gap-2">
              <input 
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type command on WhatsApp..."
                className="flex-1 bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-100 outline-none rounded-full focus:border-[#128c7e]"
              />
              <button 
                type="submit"
                className="p-2 bg-[#00a884] hover:bg-[#008f6f] text-white rounded-full transition-colors shrink-0"
              >
                <Send className="w-3.5 h-3.5 fill-current" />
              </button>
            </form>

            {/* HANDY KEY SHORTCUT CHIPS FOR PREVIEWERS */}
            <div className="bg-slate-950 p-2.5 border-t border-slate-900 space-y-1.5 rounded-b-3xl">
              <span className="text-[7.5px] text-slate-500 block uppercase font-mono font-black tracking-wider">TAP PRESETS TO SIMULATE:</span>
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => handleSimulateCommand('START')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-sky-400 font-mono font-bold">START Onboarding</button>
                <button type="button" onClick={() => handleSimulateCommand('login')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-purple-400 font-mono font-bold">login (OTP)</button>
                <button type="button" onClick={() => handleSimulateCommand('sale 1500')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-emerald-400 font-mono font-bold">sale 1500</button>
                <button type="button" onClick={() => handleSimulateCommand('score')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-amber-400 font-mono font-bold">score check</button>
                <button type="button" onClick={() => handleSimulateCommand('funding')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-[#00a884] font-mono font-bold">funding check</button>
                <button type="button" onClick={() => handleSimulateCommand('expense 300 maize stock')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-slate-400 font-mono font-bold">expense 300 maize stock</button>
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: READ-ONLY ANALYTICS AND HISTORY REPORTS (7 COLS) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* SECURE READ STATS GRID */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
              <span className="text-[9px] text-slate-500 block uppercase font-mono">Trust Score</span>
              <span className="text-xl font-black text-slate-100 mt-0.5 block">{formatTrustScore(trustScore)}</span>
              <div className="flex items-center gap-1 mt-1 text-[8px] text-indigo-400 font-mono font-bold">
                <Award className="w-3.5 h-3.5" />
                {getTrustTier(trustScore).name} Tier
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
              <span className="text-[9px] text-slate-500 block uppercase font-mono">Sales Syncs</span>
              <span className="text-xl font-black text-slate-100 mt-0.5 block">{salesLogged} logged</span>
              <span className="text-[8px] text-emerald-400 block mt-1 font-mono">✓ 100% via WhatsApp</span>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
              <span className="text-[9px] text-slate-500 block uppercase font-mono">Revenue tracked</span>
              <span className="text-xl font-black text-slate-100 mt-0.5 block">R {revenueTotal.toLocaleString()}</span>
              <span className="text-[8px] text-slate-500 block mt-1 font-mono">From your logged WhatsApp sales</span>
            </div>
          </div>

          {/* VIEW ANALYTICS AREA (HISTORICAL TRENDS) */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-blue-400" />
                <h3 className="font-extrabold text-sm text-slate-100">Trust Score Velocity</h3>
              </div>
              <span className="text-xxs text-amber-400 font-mono font-bold">Weeks 1-3 Illustrative</span>
            </div>

            <p className="text-[9px] text-slate-500 -mt-2 leading-relaxed">
              Weeks 1-3 are a sample trend -- this app doesn't track your historical Trust Score yet. Week 4 is your real current score.
            </p>

            {/* EXTREMELY ELEGANT NATIVE VECTOR CHART FOR THE SCORE PROGRESSIONS */}
            <div className="h-44 w-full relative bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
              
              <div className="flex-1 flex items-end justify-between h-28 gap-2 pb-1 relative">
                {/* Simulated vertical grid line indicators */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-10">
                  <div className="border-b border-white w-full" />
                  <div className="border-b border-white w-full" />
                  <div className="border-b border-white w-full" />
                </div>
                
                {/* Day data blocks */}
                {[
                  { label: 'Week 1', height: '40%', score: 35 },
                  { label: 'Week 2', height: '45%', score: 38 },
                  { label: 'Week 3', height: '55%', score: 45 },
                  { label: 'Week 4', height: `${trustScorePercent(trustScore)}%`, score: trustScore }
                ].map((pt, index) => (
                  <div key={index} className="flex-1 flex flex-col items-center gap-2 group relative z-10">
                    <div className="text-[8px] font-mono text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity absolute -top-5">
                      Score: {pt.score}
                    </div>
                    {/* Visual Bar line */}
                    <div 
                      className="w-full bg-gradient-to-t from-blue-500/30 to-indigo-500/40 border-t-2 border-indigo-500 rounded-t-lg transition-all duration-500"
                      style={{ height: pt.height }}
                    />
                    <span className="text-[8px] text-slate-500 font-mono">{pt.label}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-800 pt-2 flex items-center justify-between text-xxs text-slate-400 font-medium">
                <span>{salesLogged} sale{salesLogged === 1 ? '' : 's'} logged via WhatsApp</span>
                <span>Active Channel: WhatsApp-First Portal</span>
              </div>
            </div>
          </div>

          {/* INTEGRATED COMMUNICATION & ZAR PAYMENT GATEWAY ACTION HUB */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 relative overflow-hidden" id="wa-campaign-billing-hub">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-4.5 h-4.5 text-pink-400 animate-pulse" />
                <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
                  WhatsApp Broadcast & Gateway Billing Engine
                </h3>
              </div>
              <span className="bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest font-mono">
                Active Link (PayFast & Ozow)
              </span>
            </div>

            <p className="text-xxs text-slate-400 leading-relaxed">
              Batch dispatch critical billing alerts or campaign promotions to township networks. Toggling gateways embeds customized signature parameters and live checkout URLs instantly.
            </p>

            {/* Campaign inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <label className="text-slate-400 text-[9px] uppercase font-mono block font-black">Campaign Template Preset</label>
                <select 
                  value={selectedCampaignPreset}
                  onChange={(e) => {
                    setSelectedCampaignPreset(e.target.value);
                    if (e.target.value === 'weekly_sub') {
                      setCampaignAmount('199');
                    } else if (e.target.value === 'cipc_annual') {
                      setCampaignAmount('450');
                    } else if (e.target.value === 'coop_pooling') {
                      setCampaignAmount('850');
                    } else {
                      setCampaignAmount('1250');
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-sans text-xs focus:outline-none focus:border-slate-700 text-slate-200 font-bold"
                >
                  <option value="coop_pooling">🛒 Bulk Maize Co-Op Pooling (R850)</option>
                  <option value="weekly_sub">📈 Weekly Marketplace Subscription (R199)</option>
                  <option value="cipc_annual">⚖️ CIPC Pt-Ltd Annual Filing Fee (R450)</option>
                  <option value="custom_bill">🧾 Custom Merchant Invoice Payment</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 text-[9px] uppercase font-mono block font-black">South African Gateway</label>
                <select 
                  value={campaignMethod}
                  onChange={(e) => setCampaignMethod(e.target.value as 'payfast' | 'ozow')}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-mono text-xs focus:outline-none focus:border-slate-700 text-slate-100 font-bold"
                >
                  <option value="ozow">🇿🇦 Ozow (Instant EFT Gateway)</option>
                  <option value="payfast">🇿🇦 PayFast (EFT & Card Sandbox)</option>
                </select>
              </div>
            </div>

            {selectedCampaignPreset === 'custom_bill' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                <div className="space-y-1">
                  <label className="text-slate-500 text-[8px] uppercase font-mono block">Recipient Name / Company</label>
                  <input 
                    type="text" 
                    value={customClientName}
                    onChange={(e) => setCustomClientName(e.target.value)}
                    placeholder="e.g. Soweto Fresh Food Vendor"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xxs text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-500 text-[8px] uppercase font-mono block">Total Due (ZAR Rands)</label>
                  <input 
                    type="number" 
                    value={campaignAmount}
                    onChange={(e) => setCampaignAmount(e.target.value)}
                    placeholder="e.g. 1250"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xxs text-slate-100 font-mono"
                  />
                </div>
              </div>
            )}

            {/* LIVE MESSAGE TEMPLATE RENDER */}
            <div className="bg-slate-950 border border-slate-900 rounded-xl p-3.5 space-y-2">
              <span className="text-[7.5px] text-slate-500 font-extrabold uppercase block tracking-widest font-mono">Live Dispatched Template Preview (WhatsApp Layout)</span>
              <div className="bg-[#0b141a]/95 text-slate-100 rounded-2xl p-3.5 border border-[#1b252d] text-xxs leading-relaxed font-sans max-w-md shadow-inner">
                {selectedCampaignPreset === 'coop_pooling' && (
                  <p>
                    🇿🇦 <strong className="text-emerald-400">*SMME411 CO-OP POOLING ALERT*</strong>: Maize Meal Grade-A bulk delivery pool is active for Ward 12. Secure your R{campaignAmount} quota by paying via <strong className="text-sky-400">{campaignMethod.toUpperCase()}</strong>. Click to checkout securely here: <br />
                    <span className="text-indigo-400 break-all font-mono underline select-all">
                      {campaignMethod === 'payfast' 
                        ? `${pfBaseUrl}?merchant_id=${pfMerchantId}&amount=${campaignAmount}&item_name=Coop_Maize_Pool` 
                        : `https://pay.ozow.com/SMM-411-EFT?amount=${campaignAmount}&ref=Ref-Coop`
                      }
                    </span>
                  </p>
                )}
                {selectedCampaignPreset === 'weekly_sub' && (
                  <p>
                    📈 <strong className="text-indigo-400">*SMME411 OS SERVICE*</strong>: Keep your CIPC verified status & automatic retail marketing active. Settle your weekly subscription of R{campaignAmount} securely via <strong className="text-sky-300">{campaignMethod.toUpperCase()}</strong>: <br />
                    <span className="text-indigo-400 break-all font-mono underline select-all">
                      {campaignMethod === 'payfast' 
                        ? `${pfBaseUrl}?merchant_id=${pfMerchantId}&amount=199&item_name=Weekly_Subscription` 
                        : `https://pay.ozow.com/SMM-411-EFT?amount=199&ref=Weekly-Sub`
                      }
                    </span>
                  </p>
                )}
                {selectedCampaignPreset === 'cipc_annual' && (
                  <p>
                    ⚖️ <strong className="text-purple-400">*SMME411 LEGAL DESK*</strong>: Your Pty-Ltd CIPC compliance annual desk file registration is ready. Settle processing fee of R{campaignAmount} via <strong className="text-sky-300">{campaignMethod.toUpperCase()}</strong>: <br />
                    <span className="text-indigo-400 break-all font-mono underline select-all">
                      {campaignMethod === 'payfast' 
                        ? `${pfBaseUrl}?merchant_id=${pfMerchantId}&amount=450&item_name=CIPC_Filing` 
                        : `https://pay.ozow.com/SMM-411-EFT?amount=450&ref=CIPC-Filing`
                      }
                    </span>
                  </p>
                )}
                {selectedCampaignPreset === 'custom_bill' && (
                  <p>
                    🧾 <strong className="text-blue-400">*SMME411 MERCHANT BILLING*</strong>: Invoice generated for client <strong className="text-white">{customClientName}</strong>. Please settle your outstanding balance of R{campaignAmount} securely via <strong className="text-sky-300">{campaignMethod.toUpperCase()}</strong> instantly: <br />
                    <span className="text-indigo-400 break-all font-mono underline select-all">
                      {campaignMethod === 'payfast' 
                        ? `${pfBaseUrl}?merchant_id=${pfMerchantId}&amount=${campaignAmount}&item_name=Invoice_${encodeURIComponent(customClientName)}` 
                        : `https://pay.ozow.com/SMM-411-EFT?amount=${campaignAmount}&ref=Invoice-${customClientName.substring(0,6)}`
                      }
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Campaign Controls */}
            <div className="flex flex-wrap gap-2.5">
              <button 
                onClick={handleDispatchCampaign}
                disabled={isBroadcasting}
                className="flex-1 min-w-[150px] py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xxs font-mono rounded-xl tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {isBroadcasting ? (
                  <>
                    <Clock className="w-3.5 h-3.5 animate-spin" />
                    DISPATCHING TO SMMEs...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    COMPILE & BROADCAST NOW
                  </>
                )}
              </button>

              <button 
                onClick={handleTriggerSimulatedCheckout}
                className="py-2.5 px-4 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-300 hover:text-slate-100 font-extrabold text-xxs font-mono rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                SIMULATE DIRECT CHECKOUT
              </button>
            </div>

            {/* CAMPAIGN LISTINGS HISTORY */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[8px] text-slate-500 font-extrabold uppercase font-mono tracking-widest">Simulated Broadcast Dispatches</span>
                <button 
                  onClick={handleClearBroadcastLogs}
                  className="text-[8px] text-slate-500 hover:text-rose-400 font-mono font-bold uppercase transition-colors"
                >
                  Clear Logs
                </button>
              </div>

              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {broadcastLog.length === 0 ? (
                  <div className="text-center py-4 text-slate-600 text-[10px] font-sans">
                    No active campaign dispatches.
                  </div>
                ) : (
                  broadcastLog.map((log) => (
                    <div key={log.id} className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 flex justify-between items-center text-xxs font-mono">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500 font-bold">{log.id}</span>
                          <span className="text-[10px] text-slate-200 font-sans font-bold">{log.templateName}</span>
                        </div>
                        <div className="flex gap-2 text-[8px] text-slate-500 mt-1">
                          <span>📅 {log.time}</span>
                          <span>👥 Sent: {log.count} clients</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-indigo-400 font-bold block">R {log.revenue.toLocaleString()} <span className="text-slate-600 font-normal">(simulated)</span></span>
                        <span className="text-[7.5px] bg-slate-900 border border-slate-800 text-slate-400 px-1 py-0.5 rounded uppercase font-bold tracking-wider mt-0.5 inline-block">
                          {log.gateway}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* SIMULATED GATEWAY CHECKOUT MODAL OVERLAY (SOUTH AFRICAN POPUP PREVIEW) */}
          {activeGatewayRequest && (
            <ModalShell
              isOpen={simulatedGatewayShown}
              onClose={() => setSimulatedGatewayShown(false)}
              closeOnBackdropClick={false}
              maxWidth="lg"
              panelClassName="p-6 space-y-5 flex flex-col justify-between text-slate-200"
            >

                {/* Visual Header indicating Gateway type */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <span className="text-[11px] font-mono font-black uppercase text-emerald-400">
                      SECURED {campaignMethod.toUpperCase()} BILLING SANDBOX
                    </span>
                  </div>
                  <span className="text-[9px] bg-slate-950 text-slate-500 border border-slate-800 px-2 py-0.5 rounded font-mono font-bold">
                    TEST_ENVIRONMENT
                  </span>
                </div>

                {/* Gateway Specific visual theme panels */}
                {campaignMethod === 'payfast' ? (
                  <div className="space-y-4">
                    {/* PayFast standard visual bar */}
                    <div className="bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 py-2.5 px-4 rounded-xl text-center text-[10px] font-black text-white uppercase tracking-wider font-sans flex items-center justify-between shadow">
                      <span>PayFast South African Payment Module</span>
                      <span className="bg-white/15 px-2 py-0.5 rounded text-[8px]">SANDBOX</span>
                    </div>

                    <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl font-sans text-xxs space-y-3">
                      <div className="flex justify-between border-b border-slate-900 pb-2">
                        <span className="text-slate-500 font-mono text-[9px]">MERCHANT ID:</span>
                        <span className="font-mono text-slate-300 font-bold">10023459 (Township Ecosystem)</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-900 pb-2">
                        <span className="text-slate-500 font-mono text-[9px]">CUSTOMER INTEGRATED NAME:</span>
                        <span className="text-slate-200 font-bold">{activeGatewayRequest.customerName}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-900 pb-2">
                        <span className="text-slate-500 font-mono text-[9px]">DESCRIPTION:</span>
                        <span className="text-slate-200">{activeGatewayRequest.itemName}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-900 pb-2">
                        <span className="text-slate-500 font-mono text-[9px]">SECURITY SIGNATURE MD5:</span>
                        <span className="font-mono text-pink-400">pf_sig_72fa8b3f1</span>
                      </div>
                      <div className="flex justify-between items-center bg-red-950/20 px-3 py-2.5 rounded-xl border border-red-900/40 text-red-400">
                        <span className="font-extrabold font-mono uppercase tracking-wider text-[8px]">Total ZAR Charge Amount:</span>
                        <span className="text-sm font-mono font-black">R {Number(activeGatewayRequest.amount).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Ozow theme */}
                    <div className="bg-[#121c2c] border border-indigo-900/60 py-3 px-4 rounded-xl font-sans flex items-center justify-between text-indigo-300">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 bg-indigo-500/25 rounded flex items-center justify-center font-black text-white text-[10px]">OZ</div>
                        <span className="text-xs font-black tracking-tight text-white uppercase">Ozow Instant EFT point</span>
                      </div>
                      <span className="bg-[#1b2533] text-indigo-400 font-mono text-[8px] font-bold border border-indigo-950 px-2 py-0.5 rounded">AUTO MATCHING</span>
                    </div>

                    <p className="text-[10px] text-slate-400 leading-normal font-sans text-center">
                      Ozow executes real-time transactional checksum matches with FNB, Capitec, Standard Bank, Nedbank, and Absa immediately. Select a clearance mock to declare instant client EFT clearing outcome:
                    </p>

                    <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl font-mono text-xxs space-y-2.5">
                      <div className="flex justify-between text-slate-500">
                        <span>ESTABLISHED ACCOUNT CO:</span>
                        <span className="text-slate-300">{activeGatewayRequest.customerName}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>OZOW SECURE HASH SHA512:</span>
                        <span className="text-[#00a884] truncate max-w-[180px]">oz_hash_492FA67BCA129</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>BANK REFERENCE MAPPED:</span>
                        <span className="text-slate-300">SMM411-{activeGatewayRequest.id.substring(0,6)}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-slate-900 text-indigo-400">
                        <span className="font-extrabold uppercase">ZAR Total EFT Pool:</span>
                        <span className="text-sm font-black">R {Number(activeGatewayRequest.amount).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Gateway Actions */}
                <div className="grid grid-cols-2 gap-3.5 pt-2">
                  <button 
                    onClick={() => {
                      setSimulatedGatewayShown(false);
                      // Does NOT touch revenueTotal -- that stat drives the
                      // real "Revenue tracked" card above, and this button
                      // confirms a sandbox gateway outcome, not a real
                      // payment actually received.

                      // Push to simulated chat bot too!
                      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      setChatMessages(prev => [
                        ...prev, 
                        { sender: 'bot', text: `✅ *GATEWAY SETTLEMENT SUCCESSFUL!*\nCleared R ${activeGatewayRequest.amount} via ${campaignMethod.toUpperCase()}.\nOrder ref: *${activeGatewayRequest.id}*\nLedger synced.`, time: timeStr }
                      ]);

                      if (triggerNotification) {
                        triggerNotification(
                          "💸 Payment Gateway Success", 
                          `Cleared R${activeGatewayRequest.amount} via ${campaignMethod.toUpperCase()} sandbox! Sync matches processed.`, 
                          "success"
                        );
                      }
                    }}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black font-mono text-xxs tracking-wider uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-600/10"
                  >
                    CONFIRM PAYMENT SUCCESS ✓
                  </button>

                  <button 
                    onClick={() => {
                      setSimulatedGatewayShown(false);
                      if (triggerNotification) {
                        triggerNotification(
                          "❌ Gateway Cancelled", 
                          "Checkout sequence exited by user.", 
                          "alert"
                        );
                      }
                    }}
                    className="w-full py-3 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 font-bold font-mono text-xxs tracking-wider uppercase rounded-xl transition-all cursor-pointer"
                  >
                    CANCEL TRANSACTION
                  </button>
                </div>
            </ModalShell>
          )}

          {/* AUDITED DATA & HISTORICAL REPORTS DOWNLOADER */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <FileSpreadsheet className="w-4.5 h-4.5 text-pink-400" />
              <h3 className="font-extrabold text-sm text-slate-100">Download Shop Progress Reports</h3>
            </div>

            <p className="text-xxs text-slate-400 leading-relaxed">
              Download your shop's weekly cash records or score reports. You can print these out and show them to bank managers, local government officials, or business mentors to prove your shop is doing great and qualifies for funding!
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button 
                onClick={() => handleDownloadReport('weekly')}
                className="flex-1 py-2.5 px-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold text-xxs rounded-xl inline-flex items-center justify-center gap-2 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Download Weekly Shop Ledger
              </button>
              
              <button 
                onClick={() => handleDownloadReport('monthly')}
                className="flex-1 py-2.5 px-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold text-xxs rounded-xl inline-flex items-center justify-center gap-2 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Download Monthly Score Report
              </button>
            </div>

            {downloadSuccess && (
              <div className="p-3.5 bg-emerald-950/20 border border-emerald-900 rounded-2xl text-xxs text-emerald-400 flex items-start gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{downloadSuccess}</span>
              </div>
            )}
          </div>

          {/* VIEW-ONLY TRANSACTION RECORD */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <History className="w-4.5 h-4.5 text-purple-400" />
              <h3 className="font-extrabold text-sm text-slate-100">Historical Sync Log</h3>
            </div>

            {transactions.length === 0 ? (
              <div className="text-center py-4 text-slate-600 text-[10px] font-sans">
                No sales logged yet. Record a sale via the WhatsApp simulator or your real WhatsApp line to see it here.
              </div>
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xxs">
                <thead>
                  <tr className="border-b border-slate-950 text-slate-500 font-mono font-black uppercase">
                    <th className="pb-2">TX Ref</th>
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Description</th>
                    <th className="pb-2 text-right">Value</th>
                    <th className="pb-2 text-right pr-1">Origin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-950">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="text-slate-300 hover:bg-slate-800/20">
                      <td className="py-2.5 font-mono text-[9px] text-slate-400">{tx.id}</td>
                      <td className="py-2.5 font-mono text-[9px] text-slate-400">{tx.date}</td>
                      <td className="py-2.5 font-sans font-bold text-slate-200">{tx.type}</td>
                      <td className="py-2.5 text-right font-mono font-extrabold text-indigo-400">R {tx.amount.toLocaleString()}</td>
                      <td className="py-2.5 text-right">
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-mono leading-none ${
                          tx.status === 'synced_wa' 
                            ? 'bg-[#00a884]/15 text-[#00a884] border border-[#00a884]/30' 
                            : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25'
                        }`}>
                          {tx.status === 'synced_wa' ? 'WhatsApp' : 'Admin'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}

            <div className="p-3 bg-amber-950/20 border border-amber-900/30 rounded-2xl flex items-start gap-2 text-xxs text-amber-300 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                To change these shop records or add a new cash sale, please type the command on your smartphone inside the WhatsApp simulator. You can only record new sales by messaging on WhatsApp, which helps you build a great daily habit!
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* AUTONOMOUS STAKEHOLDER OUTREACH ENGINE */}
      <div className="pt-6 border-t border-slate-800">
        <React.Suspense fallback={<div className="p-6 text-center text-xs text-slate-400">Loading Outreach Assistant...</div>}>
          <StakeholderOutreach 
            businessInfo={businessInfo}
            triggerNotification={triggerNotification}
          />
        </React.Suspense>
      </div>

    </div>
  );
}
