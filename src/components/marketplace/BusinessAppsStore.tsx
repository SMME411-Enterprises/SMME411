// src/components/marketplace/BusinessAppsStore.tsx
import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { 
  ShoppingBag, 
  Box, 
  Award, 
  ShieldAlert, 
  BadgeDollarSign, 
  Code, 
  Send, 
  LayoutList, 
  Puzzle, 
  Check, 
  Smartphone, 
  Zap, 
  Tv, 
  Receipt, 
  Printer, 
  Wallet, 
  Activity, 
  HelpCircle,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

interface BusinessAppsStoreProps {
  onTriggerNotification?: (title: string, msg: string, type: 'success' | 'info' | 'alert') => void;
}

export function BusinessAppsStore({ onTriggerNotification }: BusinessAppsStoreProps) {
  const [activeTab, setActiveTab] = useState<'store' | 'vas' | 'developer'>('store');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // App installation state
  const [installedApps, setInstalledApps] = useState<string[]>(['Spaza POS', 'Supplier Rate Tracker']);

  // VAS form states
  const [vasCategory, setVasCategory] = useState<'airtime' | 'electricity' | 'dstv'>('airtime');
  const [vasProvider, setVasProvider] = useState<string>('MTN');
  const [vasCustomerRef, setVasCustomerRef] = useState<string>('');
  const [vasAmount, setVasAmount] = useState<number>(20);
  const [vasWalletBalance, setVasWalletBalance] = useState<number>(0);
  const [vasCommissionEarned, setVasCommissionEarned] = useState<number>(0);
  const [isProcessingVAS, setIsProcessingVAS] = useState(false);
  const [latestVoucher, setLatestVoucher] = useState<{
    provider: string;
    ref: string;
    amount: number;
    pin: string;
    commission: number;
    txId: string;
    timestamp: string;
  } | null>(null);

  // No fabricated sale history -- this VAS terminal is a client-side demo
  // with no real telecom/VAS gateway behind it (see handleProcessVAS).
  const [vasHistory, setVasHistory] = useState<Array<{
    id: string; provider: string; ref: string; amount: number; commission: number; time: string; status: string;
  }>>([]);

  const categories = [
    'All',
    'Accounting & Tax',
    'Inventory Management',
    'Marketing & Sales',
    'HR & Payroll',
    'Logistics & Delivery',
    'AI Assistants',
    'Compliance & Legal'
  ];

  const apps = [
    { 
      id: 'app-pos', 
      name: 'Spaza POS', 
      tagline: 'Dual inventory + WhatsApp bookkeeping alignment.', 
      category: 'Inventory Management', 
      description: 'Automatically triggers automated re-order requests on WhatsApp whenever flour or paraffin drops below thresholds.', 
      tier: 'Free App (Tier 1)', 
      price: 'Free',
    },
    { 
      id: 'app-reorder', 
      name: 'Barcode Reorder Bot', 
      tagline: 'Instant camera barcode scanning & stock refill.', 
      category: 'Inventory Management', 
      description: 'Scan FMCG barcodes with your mobile phone camera to check stock levels, margin calculations, and trigger wholesale orders.', 
      tier: 'Free App (Tier 1)', 
      price: 'Free',
    },
    { 
      id: 'app-vat', 
      name: 'VAT & Tax Assistant', 
      tagline: 'Seamless automated local tax compliance prep.', 
      category: 'Accounting & Tax', 
      description: 'Consolidates WhatsApp bookkeeping receipts into simplified SARS tax filing forms, SBC rates, and Turnover Tax brackets.', 
      tier: 'Included (Tier 2)', 
      price: 'R 49/month',
    },
    { 
      id: 'app-sars-filer', 
      name: 'SARS SBC Auto-Filer', 
      tagline: 'Automated 15% VAT & SBC tax return generator.', 
      category: 'Accounting & Tax', 
      description: 'Generates SARS eFiling-compliant CSV summaries and IT14SD pre-audit packs with 1-click verification.', 
      tier: 'Premium App (Tier 3)', 
      price: 'R 89/month',
    },
    { 
      id: 'app-broadcast', 
      name: 'WhatsApp Marketing', 
      tagline: 'Broadcast promotions directly to regular families.', 
      category: 'Marketing & Sales', 
      description: 'Auto-broadcasts weekly stock joint buyout discounts to mapped neighbors based on location and order history.', 
      tier: 'Included (Tier 2)', 
      price: 'R 79/month',
    },
    { 
      id: 'app-flyer', 
      name: 'Kasi Promo Flyer Builder', 
      tagline: 'Create WhatsApp promotional graphics in 30 seconds.', 
      category: 'Marketing & Sales', 
      description: 'Select stock items, set discount prices, and generate high-resolution image flyers formatted for WhatsApp stories and Facebook.', 
      tier: 'Free App (Tier 1)', 
      price: 'Free',
    },
    { 
      id: 'app-payroll', 
      name: 'Kasi Worker Payroll & UIF', 
      tagline: 'Weekly wage calculator + Department of Labour logs.', 
      category: 'HR & Payroll', 
      description: 'Calculates daily and weekly casual worker wages, tracks overtime, prints wage slips, and logs mandatory UIF submissions.', 
      tier: 'Included (Tier 2)', 
      price: 'R 59/month',
    },
    { 
      id: 'app-logistics', 
      name: 'Supplier Rate Tracker', 
      tagline: 'Price comparison across 5 logistics carriers.', 
      category: 'Logistics & Delivery', 
      description: 'Cross-analyzes Kasi Bulk Traders vs local wholesalers to fetch the cheapest daily delivery rates.',
      tier: 'Free App (Tier 1)', 
      price: 'Free',
    },
    { 
      id: 'app-fleet', 
      name: 'Township Fleet Share', 
      tagline: 'Cooperative bakkie & delivery vehicle pooling.', 
      category: 'Logistics & Delivery', 
      description: 'Connect with local bakkie owners in your township to share transport costs for wholesale inventory runs.', 
      tier: 'Free App (Tier 1)', 
      price: 'Free',
    },
    { 
      id: 'app-shedding', 
      name: 'Generator Optimization', 
      tagline: 'Keep cold beverages from spoiling.', 
      category: 'AI Assistants', 
      description: 'Reads local Eskom loadshedding schedule APIs and predicts battery charging peaks.', 
      tier: 'Premium App (Tier 3)', 
      price: 'R 120/month',
    },
    { 
      id: 'app-tender-scout', 
      name: 'AI Tender Scout', 
      tagline: 'Matches municipal tenders to your B-BBEE level.', 
      category: 'AI Assistants', 
      description: 'Scans provincial procurement portals 24/7 and alerts you to sub-contracting and supply tenders matching your CIDB/B-BBEE tier.', 
      tier: 'Premium App (Tier 3)', 
      price: 'R 99/month',
    },
    { 
      id: 'app-legal-vault', 
      name: 'B-BBEE Sworn Affidavit & SLA Vault', 
      tagline: 'Instant legal template generator for SMMEs.', 
      category: 'Compliance & Legal', 
      description: 'Generate CIPC-aligned B-BBEE Level 1 affidavits, supplier SLAs, employment contracts, and NDA documents with digital signing.', 
      tier: 'Included (Tier 2)', 
      price: 'R 69/month',
    }
  ];

  const filteredApps = selectedCategory === 'All' 
    ? apps 
    : apps.filter(app => app.category === selectedCategory);

  const handleInstallApp = (appName: string) => {
    if (installedApps.includes(appName)) {
      setInstalledApps(prev => prev.filter(a => a !== appName));
      if (onTriggerNotification) {
        onTriggerNotification('Plugin Uninstalled', `Uninstalled ${appName} successfully.`, 'info');
      }
    } else {
      setInstalledApps(prev => [...prev, appName]);
      if (onTriggerNotification) {
        onTriggerNotification('Plugin Activated ✓', `${appName} is now shown as active in this browser. This toggle is local only -- it does not sync with a backend yet.`, 'success');
      }
    }
  };

  const handleProcessVAS = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vasCustomerRef) {
      if (onTriggerNotification) {
        onTriggerNotification('Required Fields', 'Please fill in phone/meter number reference.', 'alert');
      }
      return;
    }
    
    setIsProcessingVAS(true);
    if (onTriggerNotification) {
      onTriggerNotification('Running Demo', `Simulating a ${vasProvider} VAS sale (no real gateway is called)...`, 'info');
    }

    setTimeout(() => {
      const isAirtime = vasCategory === 'airtime';
      const isElec = vasCategory === 'electricity';
      
      // Calculate commission (Airtime 12%, Elec 7.5%, DSTV 5%)
      const commRate = isAirtime ? 0.12 : isElec ? 0.075 : 0.05;
      const commission = Number((vasAmount * commRate).toFixed(2));
      
      // Generate dummy PIN code
      let pin = '';
      if (isAirtime) {
        pin = `${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)}`;
      } else if (isElec) {
        pin = `${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)}`;
      } else {
        pin = `Ref: ${vasCustomerRef} - Active`;
      }

      const txId = `TX-${Math.floor(100000 + Math.random() * 900000)}`;
      const timestamp = new Date().toLocaleTimeString();

      const newVoucher = {
        provider: vasProvider,
        ref: vasCustomerRef,
        amount: vasAmount,
        pin,
        commission,
        txId,
        timestamp
      };

      setLatestVoucher(newVoucher);
      setVasWalletBalance(prev => prev - vasAmount + commission);
      setVasCommissionEarned(prev => prev + commission);
      
      // Add to history
      setVasHistory(prev => [
        {
          id: `v-${Date.now()}`,
          provider: `${vasProvider} ${isAirtime ? 'Airtime' : isElec ? 'Prepaid Elec' : 'Subscription'}`,
          ref: vasCustomerRef,
          amount: vasAmount,
          commission,
          time: 'Just now',
          status: 'Success'
        },
        ...prev
      ]);

      setIsProcessingVAS(false);
      if (onTriggerNotification) {
        onTriggerNotification('Demo Sale Simulated', `This is a simulation only -- no real ${vasProvider} airtime/electricity was dispatched and no real commission was earned.`, 'info');
      }
    }, 1800);
  };

  return (
    <Card radius="3xl" padding="none" className="shadow-2xl" id="bizstore-marketplace-root">
      
      {/* Visual Header */}
      <div className="bg-slate-950 p-6 border-b border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded font-mono text-[9px] font-black uppercase tracking-wider">
                Ecosystem Hub
              </span>
              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded font-mono text-[9px] font-black uppercase tracking-wider">
                VAS Demo Simulation
              </span>
            </div>
            <h3 className="text-xl font-extrabold text-slate-100 flex items-center gap-2 mt-2">
              <ShoppingBag className="w-6 h-6 text-indigo-400" />
              BizStore & VAS Services
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Activate digital apps or resell Value-Added Services (airtime, electricity, utilities) to earn instant cash commission.
            </p>
          </div>
          
          <div className="flex items-center gap-2 text-xs font-mono">
            <button
              onClick={() => setActiveTab('store')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all cursor-pointer ${
                activeTab === 'store' ? 'bg-indigo-600 text-white shadow shadow-indigo-600/20' : 'bg-slate-900 text-slate-400 hover:text-slate-300'
              }`}
            >
              🏪 Apps Store (BizStore)
            </button>
            <button
              onClick={() => setActiveTab('vas')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'vas' ? 'bg-indigo-600 text-white shadow shadow-indigo-600/20' : 'bg-slate-900 text-slate-400 hover:text-slate-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
              VAS Terminal
            </button>
            <button
              onClick={() => setActiveTab('developer')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                activeTab === 'developer' ? 'bg-indigo-600 text-white shadow shadow-indigo-600/20' : 'bg-slate-900 text-slate-400 hover:text-slate-300'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              Dev Sandbox
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: BROWSE BUSINESS APPS (BIZSTORE) */}
      {activeTab === 'store' && (
        <div className="p-6 space-y-6 animate-fadeIn">
          {/* Categories Horizontal Scroller */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none font-mono text-xs">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full whitespace-nowrap border transition-colors cursor-pointer ${
                  selectedCategory === cat 
                    ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50' 
                    : 'bg-slate-950 text-slate-400 border-transparent hover:border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredApps.map(app => {
              const isInstalled = installedApps.includes(app.name);
              return (
                <div key={app.id} className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-all group relative overflow-hidden">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-wider bg-slate-900 px-2 py-0.5 rounded text-indigo-400 border border-indigo-500/10">{app.category}</span>
                    </div>
                    <h4 className="text-base font-bold text-slate-100 mt-2">{app.name}</h4>
                    <p className="text-xs text-slate-400 font-medium italic">{app.tagline}</p>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed font-sans">{app.description}</p>
                  </div>

                  <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-900/60 font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">{app.tier}</span>
                      <span className="text-sm font-bold text-slate-200">{app.price}</span>
                    </div>
                    <button
                      onClick={() => handleInstallApp(app.name)}
                      className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                        isInstalled 
                          ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40' 
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-slate-100'
                      }`}
                    >
                      {isInstalled ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Activated
                        </>
                      ) : (
                        'Activate App'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: VALUE-ADDED SERVICES (VAS) TERMINAL */}
      {activeTab === 'vas' && (
        <div className="p-6 space-y-6 animate-fadeIn" id="vas-terminal-tab">

          {/* DEMO DISCLAIMER -- this terminal is not connected to any real
              telecom/VAS gateway. The real, backend-authenticated VAS flow
              lives in the Kazang Services screen (lib/kazang/kazang.service). */}
          <div id="vas-demo-disclosure" className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-200 leading-relaxed">
              <strong className="text-amber-300 font-bold">Demo preview.</strong> This terminal runs entirely in your browser to demonstrate the VAS reseller flow. No real telecom/utility gateway is called, no real airtime/electricity/DSTV is dispatched, and no real commission is earned or paid out.
            </p>
          </div>

          {/* VAS Live Earnings and Balance Header */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/60 flex items-center justify-between">
              <div>
                <span className="text-slate-500 block uppercase text-[9px] font-bold">Float Wallet Balance</span>
                <span className="text-base font-black text-slate-100">R {vasWalletBalance.toFixed(2)}</span>
              </div>
              <Wallet className="w-8 h-8 text-indigo-400/80" />
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/60 flex items-center justify-between">
              <div>
                <span className="text-slate-500 block uppercase text-[9px] font-bold">Resell Commission Earned</span>
                <span className="text-base font-black text-emerald-400">R {vasCommissionEarned.toFixed(2)}</span>
              </div>
              <TrendingUp className="w-8 h-8 text-emerald-400/80" />
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/60 flex items-center justify-between">
              <div>
                <span className="text-slate-500 block uppercase text-[9px] font-bold">Standard Commission Rates</span>
                <span className="text-xs font-bold text-slate-300 block mt-0.5">Airtime: 12% | Electricity: 7.5%</span>
              </div>
              <Activity className="w-8 h-8 text-sky-400/80" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left side: Sale Terminal form */}
            <div className="lg:col-span-7 bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h4 className="text-sm font-extrabold text-slate-100 uppercase font-mono flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" /> Dispatch New Voucher / Service
              </h4>

              {/* Utility Subcategories Selector */}
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => { setVasCategory('airtime'); setVasProvider('MTN'); }}
                  className={`py-2 text-[10px] font-mono font-black uppercase rounded-lg transition-all cursor-pointer ${
                    vasCategory === 'airtime' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  📱 Airtime / Data
                </button>
                <button
                  type="button"
                  onClick={() => { setVasCategory('electricity'); setVasProvider('Eskom'); }}
                  className={`py-2 text-[10px] font-mono font-black uppercase rounded-lg transition-all cursor-pointer ${
                    vasCategory === 'electricity' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  ⚡ Electricity
                </button>
                <button
                  type="button"
                  onClick={() => { setVasCategory('dstv'); setVasProvider('DSTV Premium'); }}
                  className={`py-2 text-[10px] font-mono font-black uppercase rounded-lg transition-all cursor-pointer ${
                    vasCategory === 'dstv' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  📺 DSTV & Bills
                </button>
              </div>

              <form onSubmit={handleProcessVAS} className="space-y-4 font-sans text-xs">
                {/* Providers */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase font-mono text-slate-400">Select Provider / Carrier</label>
                  {vasCategory === 'airtime' && (
                    <select
                      value={vasProvider}
                      onChange={e => setVasProvider(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-200 outline-none"
                    >
                      <option value="MTN">MTN Mobile SA (12% Comm)</option>
                      <option value="Vodacom">Vodacom SA (12% Comm)</option>
                      <option value="Cell C">Cell C Network (12% Comm)</option>
                      <option value="Telkom">Telkom Mobile (12% Comm)</option>
                    </select>
                  )}
                  {vasCategory === 'electricity' && (
                    <select
                      value={vasProvider}
                      onChange={e => setVasProvider(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-200 outline-none"
                    >
                      <option value="Eskom">Eskom National Grid (7.5% Comm)</option>
                      <option value="City of Cape Town">City of Cape Town Prepaid (7.5% Comm)</option>
                      <option value="City of Joburg">City of Joburg City Power (7.5% Comm)</option>
                      <option value="eThekwini Municipality">eThekwini Electricity (7.5% Comm)</option>
                    </select>
                  )}
                  {vasCategory === 'dstv' && (
                    <select
                      value={vasProvider}
                      onChange={e => setVasProvider(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-200 outline-none"
                    >
                      <option value="DSTV Premium">DSTV Premium Sub (5% Comm)</option>
                      <option value="DSTV Compact">DSTV Compact Bundle (5% Comm)</option>
                      <option value="DSTV Access">DSTV Access Lite (5% Comm)</option>
                      <option value="Lotto Powerball">SA National Lotto Ticket (5% Comm)</option>
                    </select>
                  )}
                </div>

                {/* Account / Phone Ref */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase font-mono text-slate-400">
                    {vasCategory === 'airtime' ? 'Customer Mobile Number (e.g. 076 324 3136)' : 
                     vasCategory === 'electricity' ? 'Prepaid Meter Number (11 digits)' : 'Subscriber Smartcard Account Number'}
                  </label>
                  <input
                    type="text"
                    value={vasCustomerRef}
                    onChange={e => setVasCustomerRef(e.target.value)}
                    placeholder={vasCategory === 'airtime' ? '076 324 3136' : '5412 8745 930'}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-200 placeholder-slate-650 outline-none font-mono"
                    required
                  />
                </div>

                {/* Amount */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex justify-between">
                    <span>Recharge Amount (ZAR)</span>
                    <span className="text-emerald-400">Comm: R{(vasAmount * (vasCategory === 'airtime' ? 0.12 : vasCategory === 'electricity' ? 0.075 : 0.05)).toFixed(2)}</span>
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 20, 50, 100].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setVasAmount(val)}
                        className={`py-2 text-xs font-mono font-bold rounded-lg border transition-all cursor-pointer ${
                          vasAmount === val 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/50' 
                            : 'bg-slate-900 text-slate-400 border-transparent hover:border-slate-800'
                        }`}
                      >
                        R {val}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="5"
                    max="1000"
                    value={vasAmount}
                    onChange={e => setVasAmount(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 mt-2 rounded-xl text-slate-200 outline-none font-mono"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isProcessingVAS}
                  className="w-full py-3 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-600 text-white font-mono font-black text-xxs uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessingVAS ? (
                    <>
                      <RefreshCw className="w-4.5 h-4.5 animate-spin text-white" />
                      Authenticating Handshake Ledger...
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" /> Issue Voucher & Print Receipt
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right side: Virtual Thermal Printer Voucher & Recent Sales */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* Virtual Receipt printer visual */}
              <div className="bg-white text-slate-900 rounded-2xl p-5 shadow-2xl relative overflow-hidden font-mono text-[10px] space-y-4 border border-slate-200">
                <div className="absolute top-0 left-0 right-0 h-1 bg-dashed bg-slate-400"></div>
                
                <div className="text-center space-y-1">
                  <h5 className="font-extrabold text-[12px] uppercase">SMME411 VAS NODE</h5>
                  <p className="text-[9px] text-slate-500">Gugulethu Central Office</p>
                  <p className="text-[8px] text-slate-400">Tel: +27 (0) 76 324 3136</p>
                </div>

                <div className="border-t border-b border-dashed border-slate-300 py-2.5 my-1 text-[9px] space-y-1">
                  {latestVoucher ? (
                    <>
                      <div className="flex justify-between">
                        <span>TX ID:</span>
                        <span className="font-bold">{latestVoucher.txId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>PROVIDER:</span>
                        <span className="font-bold">{latestVoucher.provider}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>REFERENCE:</span>
                        <span className="font-bold">{latestVoucher.ref}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>TIME:</span>
                        <span>{latestVoucher.timestamp}</span>
                      </div>
                      <div className="flex justify-between text-xs font-black border-t border-dashed border-slate-200 pt-1.5 mt-1">
                        <span>TOTAL AMOUNT:</span>
                        <span>ZAR R{latestVoucher.amount.toFixed(2)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-6 text-slate-400 select-none italic font-sans text-xxs">
                      Voucher Printer Standby. Sell a VAS bundle to output thermal receipt copy.
                    </div>
                  )}
                </div>

                {latestVoucher && (
                  <div className="bg-slate-50 p-3 rounded border border-slate-200 text-center space-y-2">
                    <span className="text-[8px] uppercase tracking-wider text-slate-500 block">SAMPLE PIN (NOT REAL / NOT REDEEMABLE)</span>
                    <span className="text-[13px] font-black text-slate-900 tracking-wider block font-mono bg-white border border-slate-300 p-2.5 rounded shadow-sm">
                      {latestVoucher.pin}
                    </span>
                    <p className="text-[8px] text-slate-400 font-sans leading-tight">
                      This is a randomly generated demo value for this preview only -- it is not a real recharge token and cannot be redeemed anywhere.
                    </p>
                  </div>
                )}

                <div className="text-center space-y-1 text-[8px] text-slate-400 border-t border-dashed border-slate-200 pt-2 font-mono">
                  <p>DEMO RECEIPT -- NO REAL TRANSACTION OCCURRED</p>
                  <p>SMME411 OPERATING SYSTEM v2.0</p>
                </div>
              </div>

              {/* VAS Sales History Logs */}
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3">
                <h5 className="text-[10px] uppercase tracking-wider font-mono font-bold text-slate-400">Ecosystem VAS Ledger History</h5>
                <div className="space-y-2">
                  {vasHistory.map(item => (
                    <div key={item.id} className="p-2.5 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between text-xxs font-mono">
                      <div>
                        <span className="font-bold text-slate-200 block">{item.provider}</span>
                        <span className="text-slate-500 block text-[9px]">Ref: {item.ref} • {item.time}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-200 font-bold block">R{item.amount}</span>
                        <span className="text-emerald-400 text-[9px] block">Comm: +R{item.commission.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* TAB 3: DEVELOPER PORTAL */}
      {activeTab === 'developer' && (
        <div className="p-6 space-y-6 animate-fadeIn" id="bizstore-developer-tab">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center font-mono text-xs">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/50">
              <span className="text-slate-500 block uppercase font-mono">Addressable Market</span>
              <span className="text-lg font-bold text-indigo-400">Not Yet Measured</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/50">
              <span className="text-slate-500 block uppercase font-mono">Commission Split</span>
              <span className="text-lg font-bold text-emerald-400">70% Dev / 30% OS</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/50">
              <span className="text-slate-500 block uppercase font-mono">SDK Support</span>
              <span className="text-lg font-bold text-slate-300">Free Core APIs</span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800/60 p-5 rounded-2xl space-y-4">
            <h4 className="text-sm font-extrabold text-slate-200 uppercase font-mono flex items-center gap-2">
              <Puzzle className="w-4 h-4 text-indigo-400 animate-pulse" />
              Build for SMME Commerce & VS Code Integration
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Leverage the unique, secure South African SMME Hub API and official VS Code Extension. Connect to our SMS and WhatsApp routing backbones, sync location-guided stock pricing, and query offline customer trust metrics directly inside your IDE.
            </p>

            <div className="p-4 bg-slate-900/90 border border-indigo-500/30 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-indigo-300 flex items-center gap-1.5">
                  <Code className="w-4 h-4 text-indigo-400" />
                  SMME411 VS Code Developer Extension v1.4.0
                </span>
                <span className="text-[10px] font-mono bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded border border-amber-500/30">
                  Coming Soon
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-normal">
                Includes IntelliSense autocomplete for CIPC registration APIs, SARS tax PIN verification webhooks, Kazang VAS transaction schemas, and local SQLite/Supabase synchronization routines.
              </p>
              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
                <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800">ext install smme411.vscode-extension</span>
                <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800">TypeScript / Node.js SDK</span>
              </div>
            </div>

            <ol className="text-xs text-slate-300 list-decimal pl-5 space-y-2 font-mono leading-relaxed">
              <li>Register as certified merchant software engineer.</li>
              <li>Download the **SMME411 SDK plugin starter pack** (+ CIPC SARS hooks).</li>
              <li>Construct your app wrapper or specialized webhook integration channels.</li>
              <li>Submit for automatic sandboxed security code reviews (CIPC/Smile ID sandbox integration).</li>
              <li>Earn payout revenues straight to your direct settlement account.</li>
            </ol>
          </div>


          {/* Submission Mock Form */}
          <div className="bg-slate-950/50 p-5 border border-slate-800 rounded-2xl space-y-3">
            <h5 className="text-xs font-bold text-slate-200 font-mono">Register New App Draft</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input placeholder="Application Title (e.g. Spaza Logistics)" className="bg-slate-950 border border-slate-800 p-2.5 text-slate-200 rounded-xl outline-none focus:border-indigo-500 transition-colors" />
              <select className="bg-slate-950 border border-slate-800 p-2.5 text-slate-200 rounded-xl outline-none focus:border-indigo-500 transition-colors">
                <option>Accounting & Tax</option>
                <option>Logistics & Delivery</option>
                <option>AI Assistants</option>
              </select>
            </div>
            <textarea placeholder="Application capabilities description..." className="w-full h-16 bg-slate-950 border border-slate-800 p-2.5 text-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500 transition-colors" />
            <button
              onClick={() => {
                if (onTriggerNotification) {
                  onTriggerNotification('Draft Submitted ✓', 'Draft application submitted for sandboxed security scoring review', 'success');
                }
              }}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-slate-800 transition-colors text-white text-xs font-semibold rounded-xl font-mono flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Submit App Draft
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
export default BusinessAppsStore;
