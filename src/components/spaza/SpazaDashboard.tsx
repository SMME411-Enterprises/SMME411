// src/components/spaza/SpazaDashboard.tsx
import React, { useState } from 'react';
import { WalletBalance } from './WalletBalance';
import { KazangServices } from './KazangServices';
import { TransactionHistory } from './TransactionHistory';
import { LayoutDashboard, Radio, ListChecks, HelpCircle, Bell, ArrowRight, ShieldCheck, TrendingUp } from 'lucide-react';

interface SpazaDashboardProps {
  businessId?: string;
}

export function SpazaDashboard({ businessId = 'b-gugulethu-trader' }: SpazaDashboardProps) {
  const [activeTab, setActiveTab] = useState<'vas' | 'history'>('vas');
  const [refreshHistoryToggle, setRefreshHistoryToggle] = useState<boolean>(false);
  
  // Notification states
  const [notification, setNotification] = useState<{ title: string; message: string; type: 'success' | 'alert' | 'info' } | null>(null);

  const triggerNotification = (title: string, message: string, type: 'success' | 'alert' | 'info') => {
    setNotification({ title, message, type });
    // Auto clear after 6s
    setTimeout(() => {
      setNotification(prev => prev?.title === title ? null : prev);
    }, 6000);
  };

  const handleTxSuccess = () => {
    setRefreshHistoryToggle(prev => !prev);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-1" id="spaza-operating-system-view">
      
      {/* OS ANNOUNCEMENT HERO BREADCRUMB */}
      <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center font-black text-white shrink-0 shadow-lg shadow-indigo-600/20">
            K
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black font-mono tracking-wider text-slate-300 uppercase">Township Commerce</span>
              <span className="text-[8.5px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.2 rounded-md font-black uppercase">Active Integration</span>
            </div>
            <h3 className="text-base font-extrabold text-slate-100 mt-0.5">Lesaka Spaza Terminal Hub</h3>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Secure SSL Ledger</span>
          <span className="text-slate-700">•</span>
          <span className="flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-indigo-400" /> 5% Commission Floor</span>
        </div>
      </div>

      {/* FLOATING NOTIFICATION BANNER */}
      {notification && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 shadow-lg animate-slide-up transition-all ${
          notification.type === 'success' 
            ? 'bg-emerald-950/25 border-emerald-500/20 text-emerald-300'
            : notification.type === 'alert'
            ? 'bg-red-950/25 border-red-500/20 text-red-300'
            : 'bg-indigo-950/25 border-indigo-500/20 text-indigo-300'
        }`}>
          <Bell className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="space-y-0.5">
            <h5 className="text-xs font-bold font-mono uppercase tracking-wider">{notification.title}</h5>
            <p className="text-[10px] text-slate-300 leading-normal">{notification.message}</p>
          </div>
          <button 
            onClick={() => setNotification(null)}
            className="text-[9.5px] font-bold ml-auto hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* DASHBOARD LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: WALLET BALANCE & MERCHANT MANAGEMENT (col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          <WalletBalance 
            businessId={businessId} 
            onRefreshTrigger={handleTxSuccess}
            triggerNotification={triggerNotification}
          />

          {/* EARNING TIPS */}
          <div className="bg-slate-900/10 border border-slate-900/60 p-4 rounded-xl space-y-3">
            <h5 className="text-[10px] font-mono font-black uppercase text-slate-400 tracking-wider">
              VAS Revenue Guidelines
            </h5>
            <ul className="space-y-2.5 text-[10.5px] text-slate-400 leading-normal">
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-0.5">•</span>
                <span>Each airtime/electricity sale awards **5 Trust Score Points** immediately.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-0.5">•</span>
                <span>Coordinate group bulk-buying orders via the supplier networks to compound buying power.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400 mt-0.5">•</span>
                <span>Submit daily cash transaction totals to verify offline revenue for TymeBank underwriting.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* RIGHT COLUMN: INTERACTIVE TERMINAL VIEWS (col-span-8) */}
        <div className="lg:col-span-8 space-y-6 bg-slate-900/10 border border-slate-900 p-5 rounded-2xl">
          
          {/* TAB SWITCHERS */}
          <div className="flex border-b border-slate-900 pb-px">
            <button
              onClick={() => setActiveTab('vas')}
              className={`pb-3 text-xs font-mono font-black uppercase tracking-wider flex items-center gap-1.5 border-b-2 px-4 transition-all cursor-pointer ${
                activeTab === 'vas'
                  ? 'border-indigo-500 text-slate-100'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Interactive Terminal
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 text-xs font-mono font-black uppercase tracking-wider flex items-center gap-1.5 border-b-2 px-4 transition-all cursor-pointer ${
                activeTab === 'history'
                  ? 'border-indigo-500 text-slate-100'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Transaction Ledger
            </button>
          </div>

          {/* TAB CONTENTS */}
          <div className="pt-2">
            {activeTab === 'vas' ? (
              <KazangServices 
                businessId={businessId} 
                onTxSuccess={handleTxSuccess}
                triggerNotification={triggerNotification}
              />
            ) : (
              <TransactionHistory 
                businessId={businessId} 
                refreshToggle={refreshHistoryToggle}
              />
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
export default SpazaDashboard;
