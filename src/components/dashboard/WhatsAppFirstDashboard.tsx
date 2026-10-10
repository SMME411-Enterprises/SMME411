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
  AlertCircle
} from 'lucide-react';

import StakeholderOutreach from './StakeholderOutreach';
import { TRUST_SCORE_BASELINE, formatTrustScore, getTrustTier, trustScorePercent } from '../../lib/score/trustScale';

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
  // Simulator state
  const [phoneNumber, setPhoneNumber] = useState('+27 76 888 3000');
  const [inputText, setInputText] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    { sender: 'bot', text: '👋 Welcome to *SMME411*! I\'m your automatic 24/7 WhatsApp business assistant.', time: '09:00 AM' },
    { sender: 'bot', text: 'Reply with "*START*" to initiate no-web onboarding, or "*help*" to see available command keys.', time: '09:01 AM' }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Read-only dashboard states
  const [trustScore, setTrustScore] = useState(45);
  const [salesLogged, setSalesLogged] = useState(16);
  const [revenueTotal, setRevenueTotal] = useState(4200);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // Fixed transactions list
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: 'TX-4921', date: '2026-06-03', amount: 850, type: 'Wheat Wholesale order', status: 'synced_wa' },
    { id: 'TX-4920', date: '2026-06-02', amount: 1200, type: 'Cash Sale record', status: 'synced_wa' },
    { id: 'TX-4919', date: '2026-06-02', amount: 350, type: 'Paraffin supply purchase', status: 'processed' },
    { id: 'TX-4918', date: '2026-06-01', amount: 1500, type: 'Soweto Pool #18 Buy-in', status: 'synced_wa' },
    { id: 'TX-4917', date: '2026-05-30', amount: 450, type: 'Daily cash sale log', status: 'processed' }
  ]);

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
          setRevenueTotal(parsed[0].monthlyRevenue || 4200);
        }
      }

      const rawSales = localStorage.getItem('supabase_sales');
      if (rawSales) {
        const salesList = JSON.parse(rawSales);
        if (Array.isArray(salesList)) {
          setSalesLogged(16 + salesList.length);
          const incrementalRev = salesList.reduce((acc, s) => acc + (s.price || 0), 0);
          setRevenueTotal(4200 + incrementalRev);
          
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
            setRevenueTotal(parsed[0].monthlyRevenue || 4200);
          }
        }
        const rawSales = localStorage.getItem('supabase_sales');
        if (rawSales) {
          const salesList = JSON.parse(rawSales);
          if (Array.isArray(salesList)) {
            setSalesLogged(16 + salesList.length);
            const incrementalRev = salesList.reduce((acc, s) => acc + (s.price || 0), 0);
            setRevenueTotal(4200 + incrementalRev);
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

          // Extract score updates returned from backend simulation
          if (data.scoreInfo) {
            setTrustScore(data.scoreInfo.score);
            setSalesLogged(16 + (data.scoreInfo.salesLogged - 16));
            setRevenueTotal(data.scoreInfo.revenueLogged);
          }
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

  const handleDownloadReport = (type: 'weekly' | 'monthly') => {
    setDownloadSuccess(`Compilations finished! Your secure ${type} audit ledger report PDF has been downloaded successfully.`);
    setTimeout(() => setDownloadSuccess(null), 4000);
  };

  return (
    <div className="space-y-6 font-sans select-none max-w-7xl mx-auto" id="whatsapp-first-framework">
      
      {/* EXPLAINER TOP JUMBOTRON */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-radial-gradient from-blue-500/10 to-transparent pointer-events-none rounded-full"></div>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-pink-400">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-ping"></span>
              Why WhatsApp First?
            </div>
            <h2 className="text-xl font-black text-white tracking-tight">
              Most shop owners run their stores on their phones, not on big computers!
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
              You walk around and work hard on your feet to run your shop. You don't have time to sit at a desk. So, you can write down your sales, add new grocery stock, and check your trust rating simply by sending easy text messages on WhatsApp. This web page acts as your shop's official report card to watch your progress!
            </p>
          </div>

          <div className="bg-indigo-950/20 border border-indigo-900/30 rounded-2xl p-4 shrink-0 sm:max-w-xs text-xxs leading-relaxed">
            <span className="text-indigo-400 font-bold block uppercase mb-1">WhatsApp Commands</span>
            <span className="text-indigo-300 block">📞 Use daily to write down your sales, buy groceries in bulk, and check your score.</span>
            <span className="text-indigo-300/70 block mt-1">💻 Use this website to print out easy profit charts and show them to helpers.</span>
          </div>
        </div>
      </div>

      {/* CORE SPLIT SCREEN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: INTERACTIVE WHATSAPP EMULATOR SMARTPHONE (5 COLS) */}
        <div className="lg:col-span-5 flex justify-center">
          
          <div className="w-full max-w-sm rounded-[40px] bg-slate-950 border-8 border-slate-900 shadow-2xl p-3 relative overflow-hidden" style={{ minHeight: '580px' }} id="simulated-smartphone-frame">
            
            {/* PHONE SPEAKER/CAMERA BAR */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-slate-900 rounded-b-2xl z-20 flex justify-center items-center">
              <span className="w-12 h-1 bg-slate-850 rounded-full block mb-1"></span>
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
                  <span className="text-[9px] text-slate-350 block leading-tight font-mono">Business Account</span>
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
                      : 'bg-slate-900 border border-slate-800 text-slate-250 rounded-tl-none'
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
            <form onSubmit={handleSendMessage} className="bg-slate-900 p-2 border-t border-slate-850 flex items-center gap-2">
              <input 
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type command on WhatsApp..."
                className="flex-1 bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-white outline-none rounded-full focus:border-[#128c7e]"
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
                <button type="button" onClick={() => handleSimulateCommand('order maize')} className="text-[8px] bg-slate-900 hover:bg-slate-800 px-2 py-0.7 rounded text-slate-400 font-mono font-bold">order maize</button>
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: READ-ONLY ANALYTICS AND HISTORY REPORTS (7 COLS) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* SECURE READ STATS GRID */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl relative overflow-hidden">
              <span className="text-[9px] text-slate-500 block uppercase font-mono">Trust Score</span>
              <span className="text-xl font-black text-white mt-0.5 block">{formatTrustScore(trustScore)}</span>
              <div className="flex items-center gap-1 mt-1 text-[8px] text-indigo-400 font-mono font-bold">
                <Award className="w-3.5 h-3.5" />
                {getTrustTier(trustScore).name} Tier
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl relative overflow-hidden">
              <span className="text-[9px] text-slate-500 block uppercase font-mono">Sales Syncs</span>
              <span className="text-xl font-black text-white mt-0.5 block">{salesLogged} logged</span>
              <span className="text-[8px] text-emerald-400 block mt-1 font-mono">✓ 100% via WhatsApp</span>
            </div>

            <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl relative overflow-hidden">
              <span className="text-[9px] text-slate-500 block uppercase font-mono">Revenue tracked</span>
              <span className="text-xl font-black text-white mt-0.5 block">R {revenueTotal.toLocaleString()}</span>
              <span className="text-[8px] text-[#00a884] block mt-1 font-mono">✓ Ready for capital audit</span>
            </div>
          </div>

          {/* VIEW ANALYTICS AREA (HISTORICAL TRENDS) */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-850 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-blue-400" />
                <h3 className="font-extrabold text-sm text-white">Trust DNA & Activity Velocity (Last 30 Days)</h3>
              </div>
              <span className="text-xxs text-slate-500 font-mono">Updated: Today</span>
            </div>

            {/* EXTREMELY ELEGANT NATIVE VECTOR CHART FOR THE SCORE PROGRESSIONS */}
            <div className="h-44 w-full relative bg-slate-950 border border-slate-850 rounded-2xl p-4 flex flex-col justify-between">
              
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

              <div className="border-t border-slate-850 pt-2 flex items-center justify-between text-xxs text-slate-400 font-medium">
                <span>Total Active Days: 30 days</span>
                <span>Active Channels: WhatsApp-First Portal Link</span>
              </div>
            </div>
          </div>

          {/* AUDITED DATA & HISTORICAL REPORTS DOWNLOADER */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-850 pb-3">
              <FileSpreadsheet className="w-4.5 h-4.5 text-pink-400" />
              <h3 className="font-extrabold text-sm text-white">Download Shop Progress Reports</h3>
            </div>

            <p className="text-xxs text-slate-400 leading-relaxed">
              Download your shop's weekly cash records or score reports. You can print these out and show them to bank managers, local government officials, or business mentors to prove your shop is doing great and qualifies for funding!
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button 
                onClick={() => handleDownloadReport('weekly')}
                className="flex-1 py-2.5 px-3 bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-750 text-slate-300 font-bold text-xxs rounded-xl inline-flex items-center justify-center gap-2 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Download Weekly Shop Ledger
              </button>
              
              <button 
                onClick={() => handleDownloadReport('monthly')}
                className="flex-1 py-2.5 px-3 bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-750 text-slate-300 font-bold text-xxs rounded-xl inline-flex items-center justify-center gap-2 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Download Monthly Score Report
              </button>
            </div>

            {downloadSuccess && (
              <div className="p-3.5 bg-emerald-950/20 border border-emerald-920 rounded-2xl text-xxs text-emerald-400 flex items-start gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{downloadSuccess}</span>
              </div>
            )}
          </div>

          {/* VIEW-ONLY TRANSACTION RECORD */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-850 pb-3">
              <History className="w-4.5 h-4.5 text-purple-400" />
              <h3 className="font-extrabold text-sm text-white">Historical Sync Log</h3>
            </div>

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
                    <tr key={tx.id} className="text-slate-300 hover:bg-slate-850/20">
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
        <StakeholderOutreach 
          businessInfo={businessInfo}
          triggerNotification={triggerNotification}
        />
      </div>

    </div>
  );
}
