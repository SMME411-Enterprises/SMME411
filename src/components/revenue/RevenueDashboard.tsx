import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Coins, 
  Activity, 
  Building2, 
  Users, 
  CreditCard, 
  Layers, 
  Settings, 
  Play, 
  CheckCircle, 
  AlertCircle, 
  Calculator, 
  ShieldAlert, 
  DollarSign, 
  Server, 
  RefreshCw,
  ArrowRight,
  Info
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

import { SubscriptionRevenue } from '../../lib/revenue/Subscriptions';
import { FundingRevenue } from '../../lib/revenue/FundingFees';
import { MarketplaceRevenue } from '../../lib/revenue/MarketplaceFees';
import { MunicipalityRevenue } from '../../lib/revenue/MunicipalityLicenses';
import { InvestorIntelligenceRevenue } from '../../lib/revenue/InvestorIntelligence';
import { CertificationRevenue } from '../../lib/revenue/CertificationFees';
import { PaymentGatewayService, PaymentRequest } from '../../lib/revenue/PaymentGateways';
import { billingEngine, BillingSubscription, BillingResult } from '../../lib/revenue/BillingEngine';

interface RevenueDashboardProps {
  ownerSession?: { owner: string; email: string; businessName: string };
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  onNavigate?: (tab: any) => void;
}

export function RevenueDashboard({ ownerSession, triggerNotification, onNavigate }: RevenueDashboardProps) {
  // Service Instances
  const subService = new SubscriptionRevenue();
  const fundService = new FundingRevenue();
  const marketService = new MarketplaceRevenue();
  const muniService = new MunicipalityRevenue();
  const investorService = new InvestorIntelligenceRevenue();
  const certService = new CertificationRevenue();
  const paymentService = new PaymentGatewayService();

  // State
  const [activeTab, setActiveTab] = useState<'metrics' | 'checkout' | 'billing'>('metrics');
  const [activeSMEsCount, setActiveSMEsCount] = useState<number>(1200); // Dynamic slide controls
  
  // Interactive Calculated Metrics
  const [subMRR, setSubMRR] = useState(0);
  const [fundingMRR, setFundingMRR] = useState(0);
  const [marketMRR, setMarketMRR] = useState(0);
  const [muniARR, setMuniARR] = useState(0);
  const [investorARR, setInvestorARR] = useState(0);
  const [certARR, setCertARR] = useState(0);

  // General KPIs representation (Part 8.2 requested ARR, MRR, LTV, CAC, paybackPeriod)
  const [totalMRR, setTotalMRR] = useState(0);
  const [totalARR, setTotalARR] = useState(0);
  const [ltv, setLtv] = useState(4800); // LTV per customer in ZAR
  const [cac, setCac] = useState(450);  // Customer acquisition cost in ZAR
  const [paybackPeriod, setPaybackPeriod] = useState(3); // in months

  // Automated Billing state logs
  const [billingLogs, setBillingLogs] = useState<string[]>([]);
  const [billingSubs, setBillingSubs] = useState<BillingSubscription[]>([]);
  const [billingRunning, setBillingRunning] = useState(false);

  // Payment Checkout Sandbox active state
  const [chosenMethod, setChosenMethod] = useState<'payfast' | 'ozow'>('ozow');
  const [checkoutProduct, setCheckoutProduct] = useState<'tier2' | 'cert' | 'funding' | 'coop' | 'muni' | 'investor' | 'wallet'>('tier2');
  const [customCustomerName, setCustomCustomerName] = useState('Thabo Sithole');
  const [customCustomerEmail, setCustomCustomerEmail] = useState('thabo@mybusiness.co.za');
  const [gatewayUrl, setGatewayUrl] = useState<string | null>(null);
  const [activePaymentRequest, setActivePaymentRequest] = useState<PaymentRequest | null>(null);
  const [paymentLogs, setPaymentLogs] = useState<string[]>([]);

  // Recalculating everything dynamically based on Sliders
  useEffect(() => {
    async function updateCalculations() {
      const subRev = await subService.calculateMonthlyRevenue(activeSMEsCount);
      const fundRev = await fundService.calculateMonthlyRevenue(activeSMEsCount);
      const marketRev = await marketService.calculateMonthlyRevenue(activeSMEsCount);
      
      const muniRev = await muniService.calculateAnnualRevenue(12, 10, 4); // engagable municipality projection
      const investorRev = await investorService.calculateAnnualRevenue(35); // B2B intelligence licenses
      const certRev = await certService.calculateAnnualRevenue(activeSMEsCount * 0.4); // eligible high score Spazas

      setSubMRR(Math.floor(subRev));
      setFundingMRR(Math.floor(fundRev));
      setMarketMRR(Math.floor(marketRev));
      
      setMuniARR(Math.floor(muniRev));
      setInvestorARR(Math.floor(investorRev));
      setCertARR(Math.floor(certRev));

      // Calculate aggregated metrics
      const calculatedMRR = subRev + fundRev + marketRev + (muniRev / 12) + (investorRev / 12) + (certRev / 12);
      setTotalMRR(Math.floor(calculatedMRR));
      setTotalARR(Math.floor(calculatedMRR * 12));

      // LTV formula adapts to active base density (higher network effect = higher retention value)
      const adjustedLtv = Math.floor(4000 + (activeSMEsCount * 0.8));
      setLtv(adjustedLtv);
      
      // CAC goes down as organic viral loops (Ward captains) increase
      const adjustedCac = Math.max(250, Math.floor(600 - (activeSMEsCount * 0.1)));
      setCac(adjustedCac);
    }
    updateCalculations();
  }, [activeSMEsCount]);

  // Load subscriptions inside Billing Engine on mount
  useEffect(() => {
    async function loadSubs() {
      const data = await billingEngine.getActiveSubscriptions();
      setBillingSubs(data);
    }
    loadSubs();
  }, []);

  // Trigger Billing run simulation
  const runBillingEngine = async () => {
    setBillingRunning(true);
    setBillingLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] Initializing checkout queue...`]);
    
    setTimeout(async () => {
      const res = await billingEngine.processMonthlyBilling();
      setBillingLogs(prev => [...prev, ...res.logs]);
      
      // Reload sub state updates representing "paid" or "delinquent" changes
      const updated = await billingEngine.getActiveSubscriptions();
      setBillingSubs(updated);
      setBillingRunning(false);

      if (triggerNotification) {
        triggerNotification(
          "Billing Engine Cycle Run ✅", 
          `Processed all registered subscriptions. Success Rate: ${(res.successRate * 100).toFixed(0)}%! Collected: R${res.totalCollected.toLocaleString()}`, 
          "success"
        );
      }
    }, 1500);
  };

  // Trigger payment checkout launch
  const handlePaymentInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    let productPrice = 199;
    let productName = 'Tier 2 Premium Upgrade (ZAR199/month)';
    let productDesc = `SMME411 Township Ledger Upgrade for ${customCustomerName}`;

    if (checkoutProduct === 'tier2') {
      productPrice = 199;
      productName = 'Tier 2 Premium Upgrade (ZAR199/month)';
      productDesc = `SMME411 Premium Gold tier license subscription upgraded for ${customCustomerName}`;
    } else if (checkoutProduct === 'cert') {
      productPrice = 499;
      productName = 'DNA Gold Trust Certification Badge (ZAR499/year)';
      productDesc = `Township DNA trust verification audit and digital badge subscription for ${customCustomerName}`;
    } else if (checkoutProduct === 'funding') {
      productPrice = 150;
      productName = 'Funding Matcher Success Fee (ZAR150)';
      productDesc = `Pre-approved institutional capital match check and routing fee for ${customCustomerName}`;
    } else if (checkoutProduct === 'coop') {
      productPrice = 1250;
      productName = 'Cooperative Marketplace Trading Pack (ZAR1,250)';
      productDesc = `Direct wholesale buying pool shares deposit for ${customCustomerName} stock orders`;
    } else if (checkoutProduct === 'muni') {
      productPrice = 75000;
      productName = 'Municipal B2G Dashboard Annual License (ZAR75,000)';
      productDesc = `B2G Ward-level trade visibility intelligence software package for Municipalities`;
    } else if (checkoutProduct === 'investor') {
      productPrice = 5000;
      productName = 'B2B Investor Intelligence API Access (ZAR5,000/month)';
      productDesc = `Real-time township retail velocity metrics and trade trends data feeds access`;
    } else if (checkoutProduct === 'wallet') {
      productPrice = 1000;
      productName = 'SMME411 Electronic Wallet Top-up (ZAR1,000)';
      productDesc = `Wallet cash deposit matching via South African secure gateways for ${customCustomerName}`;
    }

    const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

    const payReq: PaymentRequest = {
      id: orderId,
      amount: productPrice,
      itemName: productName,
      itemDescription: productDesc,
      customerName: customCustomerName,
      customerEmail: customCustomerEmail,
      paymentMethod: chosenMethod
    };

    const res = await paymentService.initializePayment(payReq);
    setActivePaymentRequest(payReq);
    setGatewayUrl(res.paymentUrl);
    setPaymentLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] Initialized checkout via ${chosenMethod.toUpperCase()}. Order: ${orderId}. ZAR R ${productPrice}`
    ]);
  };

  // Simulating the actual callback webhook triggered on Gateway success
  const handleSimulateCallback = (status: 'COMPLETE' | 'FAILED') => {
    if (!activePaymentRequest) return;
    
    // Simulate webhook
    const resp = paymentService.simulateGatewayResponse(
      activePaymentRequest.paymentMethod,
      activePaymentRequest.id,
      activePaymentRequest.amount,
      status
    );

    setPaymentLogs(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] WEBHOOK CALLBACK dispatch received from ${activePaymentRequest.paymentMethod.toUpperCase()}:`,
      JSON.stringify(resp, null, 2),
      status === 'COMPLETE' 
        ? `🔥 STATUS RESOLVED: Business upgraded on local system! Score unlocked.` 
        : `❌ Webhook warning: Transaction rejected.`
    ]);

    // Close screen
    setGatewayUrl(null);

    if (triggerNotification) {
      if (status === 'COMPLETE') {
        triggerNotification(
          "Payment Successful! 🎉", 
          `Received R${activePaymentRequest.amount} from ${activePaymentRequest.customerName} via ${activePaymentRequest.paymentMethod.toUpperCase()}`, 
          "success"
        );
      } else {
        triggerNotification(
          "Payment Failed", 
          `Lenders transaction was rejected. Dunning flow dispatched via SMS/WhatsApp.`, 
          "alert"
        );
      }
    }
  };

  // Build chart representations based on dynamic variables
  const getStreamBreakdownData = () => [
    { name: 'Tier 2 Subscription', mrr: subMRR, margin: 90 },
    { name: 'Funding commission', mrr: fundingMRR, margin: 95 },
    { name: 'Marketplace Deals', mrr: marketMRR, margin: 90 },
    { name: 'SaaS Muni Dashboard', mrr: Math.floor(muniARR / 12), margin: 95 },
    { name: 'Investor Data Feed', mrr: Math.floor(investorARR / 12), margin: 95 },
    { name: 'Trust Certification', mrr: Math.floor(certARR / 12), margin: 90 },
  ];

  const getFiveYearProjectionData = () => {
    // Generates simulated projection arrays over years based on current slider density
    const factor = activeSMEsCount / 1200;
    return [
      { year: 'Year 1', Subscriptions: Math.floor(500 * 199 * 12 * factor), FundingComm: Math.floor(500 * 75000 * 0.035 * factor), Marketplace: Math.floor(5000 * 2500 * 0.07 * factor) },
      { year: 'Year 2', Subscriptions: Math.floor(1000 * 199 * 12 * factor), FundingComm: Math.floor(1000 * 75000 * 0.035 * factor), Marketplace: Math.floor(12000 * 2500 * 0.07 * factor) },
      { year: 'Year 3', Subscriptions: Math.floor(2000 * 199 * 12 * factor), FundingComm: Math.floor(2000 * 75000 * 0.035 * factor), Marketplace: Math.floor(25000 * 2500 * 0.07 * factor) },
      { year: 'Year 4', Subscriptions: Math.floor(5000 * 199 * 12 * factor), FundingComm: Math.floor(5000 * 75000 * 0.035 * factor), Marketplace: Math.floor(65000 * 2500 * 0.07 * factor) },
      { year: 'Year 5', Subscriptions: Math.floor(10000 * 199 * 12 * factor), FundingComm: Math.floor(10000 * 75000 * 0.035 * factor), Marketplace: Math.floor(125000 * 2500 * 0.07 * factor) }
    ];
  };

  return (
    <div className="space-y-6 w-full font-sans" id="revenue-intelligence-panel">
      
      {/* HEADER BAR */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono inline-block">
              REVENUE MODELS & PAYMENTS INTEGRATION
            </span>
            <h1 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight flex items-center gap-2 font-mono">
              <Coins className="w-6 h-6 text-emerald-400 animate-pulse" />
              SMME411 Revenue Intelligence & Gateways
            </h1>
            <p className="text-xxs md:text-xs text-slate-400 max-w-2xl">
              Simulate and inspect South Africa's leading informal economy revenue drivers. Integrate secure card payments with <strong className="text-emerald-400">Payfast</strong> and instant EFT matching via <strong className="text-emerald-400">Ozow</strong> in seconds.
            </p>
          </div>

          {/* Sub Tab selection */}
          <div className="flex bg-slate-950 p-1 border border-slate-800 rounded-xl shrink-0 self-start md:self-center font-mono">
            <button 
              onClick={() => setActiveTab('metrics')}
              className={`px-3 py-1.5 rounded-lg text-xxs font-bold uppercase transition-all ${activeTab === 'metrics' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Models & Charts
            </button>
            <button 
              onClick={() => setActiveTab('checkout')}
              className={`px-3 py-1.5 rounded-lg text-xxs font-bold uppercase transition-all flex items-center gap-1 ${activeTab === 'checkout' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Test Gateways
            </button>
            <button 
              onClick={() => setActiveTab('billing')}
              className={`px-3 py-1.5 rounded-lg text-xxs font-bold uppercase transition-all ${activeTab === 'billing' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Billing Engine
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'metrics' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* SLIDER SCALE BAR AND KPI GRID */}
          <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-6">
            
            {/* Interactive Slider */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
              <div className="space-y-1">
                <h3 className="font-extrabold text-sm text-white flex items-center gap-1.5 font-mono">
                  <Calculator className="w-4 h-4 text-emerald-400" />
                  DYNAMIC ACTIVE USER SCALER
                </h3>
                <p className="text-xxs text-slate-400">Slide to adjust active township spaza stores registered on the platform</p>
              </div>
              <div className="flex items-center gap-4 w-full md:max-w-md">
                <input 
                  type="range"
                  min="100"
                  max="10000"
                  step="100"
                  value={activeSMEsCount}
                  onChange={(e) => setActiveSMEsCount(Number(e.target.value))}
                  className="w-full accent-emerald-500 bg-slate-950 h-1.5 rounded-lg border border-slate-800 cursor-pointer"
                />
                <span className="font-mono font-black text-xs text-white bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-500/20 whitespace-nowrap">
                  {activeSMEsCount.toLocaleString()} Spazas
                </span>
              </div>
            </div>

            {/* KPI grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 font-mono">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="block text-[10px] text-slate-400 uppercase">Est. Monthly MRR</span>
                <span className="text-base font-black text-white mt-1 block">R {totalMRR.toLocaleString()}</span>
                <span className="text-[9px] text-emerald-400 flex items-center gap-0.5 mt-0.5">
                  <TrendingUp className="w-3 h-3" /> ZAR Zonal
                </span>
              </div>

              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="block text-[10px] text-slate-400 uppercase">Est. Annual ARR</span>
                <span className="text-base font-black text-emerald-400 mt-1 block">R {totalARR.toLocaleString()}</span>
                <span className="text-[9px] text-slate-500">Projected Runrate</span>
              </div>

              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="block text-[10px] text-slate-400 uppercase">Customer LTV</span>
                <span className="text-base font-black text-white mt-1 block">R {ltv.toLocaleString()}</span>
                <span className="text-[9px] text-slate-500">Normalized Avg</span>
              </div>

              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="block text-[10px] text-slate-400 uppercase">Acquisition CAC</span>
                <span className="text-base font-black text-rose-400 mt-1 block">R {cac.toLocaleString()}</span>
                <span className="text-[9px] text-emerald-400">Viral loops savings</span>
              </div>

              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="block text-[10px] text-slate-400 uppercase">LTV : CAC Ratio</span>
                <span className="text-base font-black text-white mt-1 block">{(ltv / cac).toFixed(1)} : 1</span>
                <span className="text-[9px] text-emerald-400 font-bold">Excellent health</span>
              </div>

              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
                <span className="block text-[10px] text-slate-400 uppercase">Payback Period</span>
                <span className="text-base font-black text-white mt-1 block">{paybackPeriod} Months</span>
                <span className="text-[9px] text-slate-500">Breakeven cycle</span>
              </div>
            </div>

          </div>

          {/* DYNAMIC VISUAL CHARTS SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Chart A: Stream breakdown */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-tight font-mono flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Monthly Stream Proportions (ZAR)
                </h3>
                <p className="text-xxs text-slate-400 mt-0.5">Calculated proportions dynamic to active stores in ecosystem</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={getStreamBreakdownData()} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={9} interval={0} tick={{ fill: '#94a3b8' }} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                      labelClassName="text-slate-400 text-xs font-mono font-bold"
                      itemStyle={{ color: '#10b981', fontSize: '11px', fontFamily: 'monospace' }}
                      formatter={(val: any) => [`R ${val.toLocaleString()}`, 'Monthly revenue']}
                    />
                    <Bar dataKey="mrr" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart B: Multi Year projections */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-tight font-mono flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400 animate-bounce" />
                  5-Year Multiplied Projection Trend
                </h3>
                <p className="text-xxs text-slate-400 mt-0.5">Interactive scale-out modeling cumulative business cohorts</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getFiveYearProjectionData()} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="year" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                      labelClassName="text-slate-400 text-xs font-mono font-bold"
                      itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                      formatter={(val: any) => [`R ${val.toLocaleString()}`, 'Annual']}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                    <Line type="monotone" dataKey="Subscriptions" stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="FundingComm" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="Marketplace" stroke="#a855f7" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* STREAM COMPARISON MATRIX */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
            <div className="p-5 border-b border-slate-800">
              <h3 className="text-sm font-black text-white uppercase tracking-tight font-mono flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-400" />
                SMME411 Integrated Stream Matrix
              </h3>
              <p className="text-xxs text-slate-400 mt-0.5">Details on unit pricing, gross margins, organic multipliers, and system drivers</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xxs font-mono">
                <thead className="bg-slate-950/60 uppercase border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-3.5 px-5">Revenue Stream</th>
                    <th className="py-3.5 px-4">Typology</th>
                    <th className="py-3.5 px-4">ZAR Price Point</th>
                    <th className="py-3.5 px-4">Gross Margin</th>
                    <th className="py-3.5 px-4">Scalability</th>
                    <th className="py-3.5 px-4">Primary Multiplier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  <tr>
                    <td className="py-3.5 px-5 font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 block shrink-0"></span>
                      Tier 2 Subscriptions
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">B2C SaaS License</td>
                    <td className="py-3.5 px-4">R 199 / mo or R 1,990 / yr</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">90%</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold text-[9px]">HIGH</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">Score reaching 500 automatically prompts upgrade.</td>
                  </tr>

                  <tr>
                    <td className="py-3.5 px-5 font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 block shrink-0"></span>
                      Funding Success Fees
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">B2B Commission</td>
                    <td className="py-3.5 px-4">2% - 5% sliding scale</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">95%</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold text-[9px]">HIGH</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">Trust status matches Spazas directly with lenders APIs.</td>
                  </tr>

                  <tr>
                    <td className="py-3.5 px-5 font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-teal-400 block shrink-0"></span>
                      Marketplace commissions
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">B2B Transaction Fee</td>
                    <td className="py-3.5 px-4">5% - 10% on supplies</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">90%</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded border border-purple-500/20 font-bold text-[9px]">VERY HIGH</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">Two-sided marketplace effect multiplies on larger group sizes.</td>
                  </tr>

                  <tr>
                    <td className="py-3.5 px-5 font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-400 block shrink-0"></span>
                      Municipality Licenses
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">B2G SaaS Dashboard</td>
                    <td className="py-3.5 px-4">R 50k - R 200k / yr</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">95%</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-yellow-500/10 text-yellow-500 px-1.5 py-0.5 rounded border border-yellow-500/20 font-bold text-[9px]">MEDIUM</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">Once a ward goes live, geographical feedback captures adjacent regions.</td>
                  </tr>

                  <tr>
                    <td className="py-3.5 px-5 font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-400 block shrink-0"></span>
                      Investor Intelligence
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">B2B Subscription</td>
                    <td className="py-3.5 px-4">R 5,000 / mo or R 50,000 / yr</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">95%</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold text-[9px]">HIGH</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">Data density scale attracts VCs/PEs requiring instant pipeline APIs.</td>
                  </tr>

                  <tr>
                    <td className="py-3.5 px-5 font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 block shrink-0"></span>
                      Trust Certification Badge
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">B2C Trust Passport</td>
                    <td className="py-3.5 px-4">R 499 / yr flatfee</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">90%</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded border border-purple-500/20 font-bold text-[9px]">VERY HIGH</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">Peer verified score metrics allow instant, low-friction checks.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TABS 2: INTERACTIVE TEST GATEWAYS PAYFAST & OZOW */}
      {activeTab === 'checkout' && (
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-6 animate-fade-in relative">
          
          <div className="border-b border-slate-800 pb-4 flex justify-between items-start gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2 font-mono">
                <CreditCard className="text-emerald-400 w-5 h-5" />
                South African Gateways Sandbox simulator
              </h2>
              <p className="text-xxs text-slate-400">
                Setup mock payments to simulate dunning behaviors, direct checkout links, security signatures and server response payloads.
              </p>
            </div>
            
            {gatewayUrl && (
              <span className="bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full text-[9px] font-mono border border-amber-500/20 animate-pulse">
                Sandbox Screen Active
              </span>
            )}
          </div>

          {/* DUAL SCENARIOS: NORMAL PARAMETERS vs SIMLATOR POPUP */}
          {!gatewayUrl ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Checkout Form */}
              <form onSubmit={handlePaymentInitiate} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 font-sans text-xs">
                <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 rounded-full text-[9px] font-bold uppercase font-mono">
                  1. Launch Mock Order
                </span>
                
                <h3 className="font-extrabold text-[#94a3b8] uppercase font-mono tracking-wider text-xxs">Simulation values</h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-slate-300 font-extrabold text-[10px] uppercase">Select Product Setup</label>
                    <select 
                      value={checkoutProduct}
                      onChange={(e) => setCheckoutProduct(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 font-mono text-xs focus:outline-none focus:border-slate-700 text-white"
                    >
                      <option value="tier2">🔑 Subscriptions: Tier 2 Gold Upgrade (R199/month)</option>
                      <option value="cert">🏅 Certification: Trust Verified Cert Badge (R499/year)</option>
                      <option value="funding">🏦 Funding: Success Fee (R150 - pre-approved matcher)</option>
                      <option value="coop">🛒 Marketplace: Co-op Trading Pack (R1,250)</option>
                      <option value="muni">🏛️ B2G Municipal: Dashboard Annual License (R75,000)</option>
                      <option value="investor">📈 B2B Investor: Intelligence API Access (R5,000/month)</option>
                      <option value="wallet">💼 Wallet: SMME411 Electronic Top-up (R1,000)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-300 font-extrabold text-[10px] uppercase">Choose ZAR Gateway</label>
                    <select 
                      value={chosenMethod}
                      onChange={(e) => setChosenMethod(e.target.value as 'payfast' | 'ozow')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 font-mono text-xs focus:outline-none focus:border-slate-700 text-white"
                    >
                      <option value="payfast">🇿🇦 Payfast (EFT / Card)</option>
                      <option value="ozow">🇿🇦 Ozow (Instant EFT)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-extrabold text-[10px] uppercase">Customer Full Name</label>
                  <input 
                    type="text"
                    required
                    value={customCustomerName}
                    onChange={(e) => setCustomCustomerName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 font-mono text-xs focus:outline-none focus:border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-extrabold text-[10px] uppercase">Customer Email Address</label>
                  <input 
                    type="email"
                    required
                    value={customCustomerEmail}
                    onChange={(e) => setCustomCustomerEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 font-mono text-xs focus:outline-none focus:border-slate-700 text-white"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold uppercase p-3 rounded-xl transition-all tracking-wider text-xxs font-mono flex items-center justify-center gap-1.5 mt-2"
                >
                  Initiate Secure ZAR Transaction
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Logs display */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3 font-mono flex flex-col justify-between">
                <div>
                  <span className="bg-slate-900 text-slate-400 border border-slate-800 px-2 rounded-full text-[9px] font-bold uppercase block w-max mb-2">
                    2. Core Sandbox Terminal Feed
                  </span>
                  
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-xxs space-y-2 h-48 overflow-y-auto max-h-48 text-emerald-400 scrollbar-none font-mono">
                    {paymentLogs.length === 0 ? (
                      <span className="text-slate-500">No events logged. Choose products and click checkout to begin security hash flow.</span>
                    ) : (
                      paymentLogs.map((log, idx) => (
                        <pre key={idx} className="whitespace-pre-wrap leading-relaxed border-b border-slate-800 pb-1">{log}</pre>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex gap-2 p-3 bg-slate-900/40 rounded-xl border border-slate-800 text-[10px] text-slate-400 items-start">
                  <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="leading-normal font-sans">
                    Both <strong>Payfast</strong> card registries and <strong>Ozow</strong> site-code hashes are automatically calculated using the integrated keys before routing orders.
                  </p>
                </div>
              </div>

            </div>
          ) : (
            
            /* SANDBOX SIMULATED POPUP OVERLAY SCREEN */
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 text-center max-w-xl mx-auto shadow-2xl relative animate-scale-up">
              <div className="absolute top-4 right-4">
                <span className="bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded text-[9px] font-bold border border-amber-500/20 font-mono">SANDBOX GATEWAY</span>
              </div>

              <div className="flex flex-col items-center space-y-3">
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 font-mono font-black text-lg text-emerald-400">
                  {chosenMethod.toUpperCase()} PAYPOINT
                </div>
                
                <h3 className="font-extrabold text-sm text-slate-100 font-sans">
                  {activePaymentRequest?.itemName}
                </h3>
                
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 font-mono text-center w-full space-y-2 text-xxs">
                  <div className="flex justify-between text-slate-400">
                    <span>Merchant Reference Code:</span>
                    <span className="text-slate-100 font-bold">{activePaymentRequest?.id}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Secure Sign Checksum:</span>
                    <span className="text-emerald-400 font-semibold text-[9px] truncate max-w-[200px]">{activePaymentRequest?.itemName.substring(0, 5)}_SEC_HASH</span>
                  </div>
                  <div className="flex justify-between text-slate-400 border-t border-slate-800 pt-2 text-xs">
                    <span>Payable Gross Value:</span>
                    <span className="text-white font-black">R {activePaymentRequest?.amount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Gateway Simulation Actions */}
              <div className="grid grid-cols-2 gap-4 pb-2">
                <button 
                  onClick={() => handleSimulateCallback('COMPLETE')}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold p-3 rounded-xl transition-all uppercase tracking-wider text-xxs font-mono flex items-center justify-center gap-1 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  Simulate SUCCESS
                </button>
                <button 
                  onClick={() => handleSimulateCallback('FAILED')}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold p-3 rounded-xl transition-all uppercase tracking-wider text-xxs font-mono flex items-center justify-center gap-1 cursor-pointer"
                >
                  <AlertCircle className="w-4 h-4" />
                  Simulate FAIL
                </button>
              </div>

              <div className="text-slate-500 text-[9px] leading-relaxed">
                You are currently inside the integration environment. Clicking a simulator trigger above dispatches full Instant Payment Notification (IPN) callbacks back to the <strong>SMME411 Webhook Router</strong>.
              </div>
            </div>

          )}

        </div>
      )}

      {/* TAB 3: AUTOMATED BILLING RUN & WHATSAPP DUNNING */}
      {activeTab === 'billing' && (
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-6 animate-fade-in">
          
          <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2 font-mono">
                <Server className="w-5 h-5 text-emerald-400" />
                Ledger Subscription Billing Engine (MRR Controller)
              </h2>
              <p className="text-xxs text-slate-400">
                Audit scheduled payment triggers, cycle collection updates, and dispatch template simulations (Days 1, 3, 7, and 14).
              </p>
            </div>

            <button 
              disabled={billingRunning}
              onClick={runBillingEngine}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold py-2 px-4 rounded-xl text-xxs uppercase tracking-wider font-mono flex items-center gap-1.5 cursor-pointer"
            >
              {billingRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              {billingRunning ? 'RUNNING CYCLE...' : 'FORCE BILLING CYCLE RUN'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Column 1: Active Subscription Base */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-white uppercase tracking-wider font-mono flex items-center gap-1">
                <Users className="w-4 h-4 text-emerald-400" />
                Enrolled Subscriptions ({billingSubs.length})
              </h3>
              
              <div className="space-y-3">
                {billingSubs.map((sub) => (
                  <div key={sub.id} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col justify-between gap-3 text-xxs font-mono">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-white text-xs">{sub.businessName}</h4>
                        <span className="text-slate-400 block mt-0.5">Owner: {sub.ownerName} ({sub.contactNumber})</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase border ${
                        sub.status === 'paid' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse'
                      }`}>
                        {sub.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-[10px] text-slate-400">
                      <div>
                        <span className="block text-[8px] text-slate-500 uppercase">License amt</span>
                        <strong className="text-white text-[11px]">R {sub.amount}</strong>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-500 uppercase">Gateway Setup</span>
                        <strong className="text-slate-200">{sub.paymentMethod}</strong>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-500 uppercase font-mono">Max Retries</span>
                        <strong className="text-rose-400">{sub.retryAttempts}/4 Runs</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Run Terminal logs */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-white uppercase tracking-wider font-mono flex items-center gap-1">
                <Server className="w-4 h-4 text-emerald-400" />
                Dunning Simulation Logs
              </h3>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl h-72 overflow-y-auto font-mono text-[10px] text-emerald-400 space-y-3 block">
                {billingLogs.length === 0 ? (
                  <p className="text-slate-500 italic p-3">Click 'FORCE BILLING CYCLE RUN' above to mock real-time dunning logic checkups and message triggers.</p>
                ) : (
                  billingLogs.map((log, idx) => (
                    <div key={idx} className="border-b border-slate-800 pb-2 leading-relaxed whitespace-pre-wrap">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
