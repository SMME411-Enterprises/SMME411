import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Wallet as WalletIcon, 
  ArrowUpRight, 
  ArrowDownLeft, 
  RefreshCw, 
  DollarSign, 
  Sliders, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  Briefcase,
  HelpCircle,
  Lock,
  Plus
} from 'lucide-react';

import { walletEngine, Wallet, WalletTransaction, ReconciliationResult } from '../../lib/wallet/WalletEngine';
import { posEngine } from '../../lib/commerce/POSEngine';

interface WalletDashboardProps {
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: 'home' | 'ledger' | 'roadmap' | 'compliance' | 'procure' | 'funding' | 'help' | 'passport' | 'investor' | 'funder' | 'captain' | 'automations' | 'whatsapp' | 'tiers' | 'academy' | 'about' | 'revenue' | 'command') => void;
}

export function WalletDashboard({ triggerNotification, onNavigateToTab }: WalletDashboardProps) {
  // Wallet state
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [cashDrawer, setCashDrawer] = useState<number>(0);

  // Form factors
  const [depositAmount, setDepositAmount] = useState<number>(250);
  const [selectedMethod, setSelectedMethod] = useState<'eft' | 'payfast' | 'ozow' | 'cash'>('ozow');

  // Hard cash reconciliation form
  const [reconcileExpected, setReconcileExpected] = useState<number>(1480);
  const [reconcileActual, setReconcileActual] = useState<number>(1480);
  const [reconcileResult, setReconcileResult] = useState<ReconciliationResult | null>(null);

  useEffect(() => {
    loadWalletData();
  }, []);

  const loadWalletData = async () => {
    try {
      const wal = await walletEngine.getWallet();
      const txs = await walletEngine.getTransactions();
      const drw = await walletEngine.getCashDrawerBalance();
      
      // Auto pre-population based on daily sales to make reconciliation neat
      const rep = await posEngine.getDailySales();

      setWallet(wal);
      setTransactions(txs);
      setCashDrawer(drw);
      setReconcileExpected(drw + rep.totalSales);
      setReconcileActual(drw + rep.totalSales);
    } catch (err: any) {
      console.error(err);
    }
  };

  // Deposit trigger
  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (depositAmount <= 0) {
      if (triggerNotification) triggerNotification("Invalid Amount ⚠️", "Deposit amount must exceed R0.", "alert");
      return;
    }

    try {
      const { transaction, paymentUrl } = await walletEngine.deposit(depositAmount, selectedMethod);
      
      if (triggerNotification) {
        triggerNotification(
          "Deposit Successful! 💸", 
          `Processed R${depositAmount.toFixed(2)} topup. reference: ${transaction.reference}`,
          "success"
        );
      }

      // If simulated redirection exist (Ozow / Payfast), emulate safe modal dialog
      if (paymentUrl) {
        setTimeout(() => {
          if (triggerNotification) {
            triggerNotification(
              "Redirecting to secure gateway...",
              `Secure sandbox callback: ${selectedMethod.toUpperCase()} initiated.`,
              "info"
            );
          }
        }, 1200);
      }

      setDepositAmount(250);
      await loadWalletData();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Hard cash reconcilation (Cashing Up)
  const handleCashReconciliation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await walletEngine.reconcileCash(reconcileExpected, reconcileActual);
      setReconcileResult(resp);

      if (resp.status === 'matched') {
         if (triggerNotification) triggerNotification("Drawer Match! ✅", resp.message, "success");
      } else if (resp.status === 'adjusted') {
         if (triggerNotification) triggerNotification("Surplus identified", resp.message, "info");
      } else {
         if (triggerNotification) triggerNotification("WARNING: Shortage Identified", resp.message, "alert");
      }

      await loadWalletData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleWalletReset = async () => {
    // Clear custom key and restore defaults
    localStorage.removeItem('smme411_wallet_v1');
    localStorage.removeItem('smme411_wallet_transactions_v1');
    localStorage.removeItem('smme411_cash_drawer_v1');
    if (triggerNotification) triggerNotification("Wallet Reset", "Digital balance restored.", "info");
    await loadWalletData();
  };

  return (
    <div className="space-y-6 w-full font-sans text-slate-200" id="wallet-dashboard-outer">
      
      {/* BANNER ROW AND BALANCE MATRIX */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Available Balance Ledger Card */}
        <div className="lg:col-span-1 bg-gradient-to-br from-emerald-950 to-slate-950 border border-emerald-900/35 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between h-48">
          <div className="absolute top-0 right-0 p-4 opacity-15">
            <WalletIcon className="w-20 h-20 text-emerald-400" />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase text-emerald-400 font-bold font-mono tracking-widest block">
              Electronic Available Capital
            </span>
            <span className="text-[10px] text-slate-400 font-mono block">SMME411 DIGITAL WALLET</span>
          </div>

          <div className="my-1">
            <span className="text-3xl font-black text-white font-mono block leading-none">
              R {wallet?.balance?.toLocaleString()}
            </span>
            <span className="text-[9px] text-emerald-400 font-mono mt-1 block">● Settlement Balance: {wallet?.currency}</span>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-3 border-t border-emerald-950/40">
            <span>ID: {wallet?.id}</span>
            <span className="uppercase text-emerald-400 font-bold">{wallet?.status}</span>
          </div>
        </div>

        {/* Hard Cash drawer expected matrix */}
        <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between h-48">
          <div className="space-y-1">
            <span className="text-[10px] uppercase text-indigo-400 font-mono font-bold tracking-widest block">
              Physical Cash Register Drawer
            </span>
            <span className="text-[10px] text-slate-500 font-mono block">HARD CURRENCY RETAIL REGISTER</span>
          </div>

          <div className="my-1">
            <span className="text-3xl font-black text-white font-mono block leading-none">
              R {cashDrawer?.toLocaleString()}
            </span>
            <span className="text-[9px] text-slate-400 font-sans mt-1 block">Expected hard coin holdings for Ward Spaza physical counter.</span>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-3 border-t border-slate-850">
            <span>Status: Audited</span>
            <span className="text-white font-bold">15% VAT TRACKER</span>
          </div>
        </div>

        {/* Dynamic Trust Score impact */}
        <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between h-48">
          <div className="space-y-1 font-mono">
            <span className="text-[10px] uppercase text-violet-400 font-bold tracking-widest block">
              Digital Banking Trust Index
            </span>
            <p className="text-[10px] text-slate-450 font-sans mt-0.5">Continuous wallet activity lifts SMME matchmaking index.</p>
          </div>

          <div className="bg-slate-950 p-3 border border-slate-850 rounded-2xl flex items-center justify-between text-xxs font-mono">
            <div>
              <span className="text-slate-550 block">CURRENT TIER:</span>
              <strong className="text-white uppercase font-bold text-xs">Tier 1 Informal</strong>
            </div>
            <div className="text-right">
              <span className="text-slate-550 block">LOAN ACCREDITATION:</span>
              <strong className="text-emerald-400 uppercase font-black text-xs">QUALIFIED</strong>
            </div>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-3 border-t border-slate-850">
            <span>Accruing SEFA eligibility</span>
            <span className="text-emerald-400">98% OPTIMIZED</span>
          </div>
        </div>

      </div>

      {/* MID SECTION - DEPOSIT FUNDS AND CASH AUDIT SPANS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Refuel Deposit Form */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-white uppercase tracking-tight font-mono flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-400" />
              Pre-Fund Digital SMME411 Capital
            </h3>
            <p className="text-xxs text-slate-450">Top up your internal balance via simulated secure Instant EFT APIs before paying wholesale suppliers.</p>
          </div>

          <form onSubmit={handleDepositSubmit} className="space-y-4 font-mono text-xxs">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-slate-400 block uppercase">Deposit Amount (ZAR):</label>
                <input 
                  type="number" 
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Math.max(0, parseInt(e.target.value) || 0))}
                  className="bg-slate-950 border border-slate-855 rounded-xl p-3 text-xs w-full focus:outline-none focus:border-emerald-600 text-white font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block uppercase">Gateway Protocol:</label>
                <select 
                  value={selectedMethod}
                  onChange={(e: any) => setSelectedMethod(e.target.value)}
                  className="bg-slate-950 border border-slate-855 rounded-xl p-2.5 w-full cursor-pointer text-slate-300 font-bold"
                >
                  <option value="ozow">💸 Ozow (Instant EFT Gateway)</option>
                  <option value="payfast">💳 PayFast Standard Sandbox</option>
                  <option value="eft">🏦 Bank Transfer Clearing (EFT)</option>
                  <option value="cash">💵 Cash Deposit (Reconcile)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              {[100, 250, 500, 1000].map(amt => (
                <button 
                  key={amt}
                  type="button"
                  onClick={() => setDepositAmount(amt)}
                  className="bg-slate-950 border border-slate-850 hover:border-slate-700 hover:text-white px-3 py-1.5 rounded-lg text-[9px] text-slate-400 cursor-pointer"
                >
                  + R {amt}
                </button>
              ))}
            </div>

            <button 
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold uppercase py-3 rounded-xl cursor-pointer text-center text-xs tracking-wider"
            >
              EXECUTE SANDBOX CAPITAL REFUEL PAYMENT
            </button>
          </form>

          {/* Quick instructions cheat sheet */}
          <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl space-y-1 text-center font-mono">
            <span className="text-[10px] text-indigo-400 font-bold block">Wholesale Order Payout Linkage</span>
            <p className="text-[9px] text-slate-500">
              When buying wholesale bundles inside the Procurement Engine, the system will debit your available Wallet balance.
            </p>
          </div>
        </div>

        {/* Physical Cash drawer Reconcilation Auditing (Part 3.2 Specs) */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-white uppercase tracking-tight font-mono flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-violet-400 animate-spin" />
              Cash Drawer Register Count (Cash-Up)
            </h3>
            <p className="text-xxs text-slate-450">Compare physical coin counts in the Spaza metal till against total daily calculated POS sales.</p>
          </div>

          <form onSubmit={handleCashReconciliation} className="space-y-4 font-mono text-xxs">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-slate-400 block uppercase">Expected POS Ledger Cash (ZAR):</label>
                <input 
                  type="number"
                  value={reconcileExpected}
                  onChange={(e) => setReconcileExpected(parseFloat(e.target.value) || 0)}
                  className="bg-slate-950 border border-slate-855 rounded-xl p-3 text-xs w-full focus:outline-none focus:border-violet-600 text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-450 block uppercase">Actual Coins & Notes Counted (ZAR):</label>
                <input 
                  type="number"
                  value={reconcileActual}
                  onChange={(e) => setReconcileActual(parseFloat(e.target.value) || 0)}
                  className="bg-slate-950 border border-slate-855 rounded-xl p-3 text-xs w-full focus:outline-none focus:border-violet-600 text-white font-extrabold"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full bg-violet-600 hover:bg-violet-500 text-white font-extrabold uppercase py-3 rounded-xl cursor-pointer text-center text-xs tracking-wider"
            >
              RUN CASH AUDIT & BALANCE CHECKS
            </button>
          </form>

          {/* Audit Results outputs */}
          {reconcileResult && (
            <div className={`p-4 border rounded-2xl font-mono text-xxs flex items-start gap-3 animate-scale-up ${
              reconcileResult.status === 'matched' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : reconcileResult.status === 'adjusted'
                  ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}>
              {reconcileResult.status === 'alert' ? <AlertTriangle className="w-5 h-5 shrink-0" /> : <CheckCircle className="w-5 h-5 shrink-0" />}
              <div>
                <strong className="block uppercase text-[10px] tracking-wide font-black">
                  Audit Result: {reconcileResult.status.toUpperCase()}
                </strong>
                <p className="text-[9px] text-slate-300 mt-1">{reconcileResult.message}</p>
                {reconcileResult.difference !== 0 && (
                  <span className="block mt-1 font-bold">Variance: R {reconcileResult.difference.toFixed(2)}</span>
                )}
              </div>
            </div>
          )}

        </div>

      </div>

      {/* TRANSACTIONAL HISTORY AUDIT PANEL */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-white text-xs uppercase font-mono tracking-tight">
            Comprehensive Wallet Ledger Audit Feed
          </h3>
          
          <button 
            onClick={handleWalletReset}
            className="text-[9px] font-mono text-slate-500 hover:text-rose-400 uppercase font-black cursor-pointer"
          >
            RESET WALLET STATE
          </button>
        </div>

        <div className="divide-y divide-slate-850/80 max-h-60 overflow-y-auto pr-1 scrollbar-none font-mono text-xxs">
          {transactions.map(tx => {
            const isLoss = tx.amount < 0;

            return (
              <div key={tx.id} className="py-3 flex justify-between items-center hover:bg-slate-950/20 p-2 rounded-xl transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-lg text-xs font-bold ${
                    tx.type === 'deposit' 
                      ? 'bg-emerald-500/10 text-emerald-400' 
                      : isLoss 
                        ? 'bg-rose-500/10 text-rose-400' 
                        : 'bg-indigo-500/10 text-indigo-400'
                  }`}>
                    {tx.type === 'deposit' ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <strong className="text-white block text-[11px]">{tx.description}</strong>
                    <span className="text-slate-500 text-[9px] mt-0.5 block">{tx.reference}  ●  {new Date(tx.createdAt).toLocaleTimeString()}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-black text-xs block ${isLoss ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {isLoss ? '-' : '+'} R {Math.abs(tx.amount).toLocaleString()}
                  </span>
                  <span className="text-[8px] uppercase tracking-widest text-slate-500 block font-sans">
                    {tx.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
