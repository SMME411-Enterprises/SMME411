// src/components/spaza/WalletBalance.tsx
import React, { useState, useEffect } from 'react';
import { Wallet, RefreshCw, Terminal, CheckCircle2, AlertCircle, Link } from 'lucide-react';
import { getMerchantWallet, linkMerchantTerminal, getMerchantLink } from '../../lib/kazang/kazang.service';

interface WalletBalanceProps {
  businessId: string;
  onRefreshTrigger?: () => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

export function WalletBalance({ 
  businessId, 
  onRefreshTrigger, 
  triggerNotification 
}: WalletBalanceProps) {
  const [balance, setBalance] = useState<number>(0);
  const [pendingBalance, setPendingBalance] = useState<number>(0);
  const [lastSync, setLastSync] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  
  // Terminal Linking States -- start empty/unlinked until a real
  // kazang_merchants row says otherwise (see fetchWallet below).
  const [merchantCode, setMerchantCode] = useState<string>('');
  const [terminalId, setTerminalId] = useState<string>('');
  const [terminalType, setTerminalType] = useState<'vas' | 'card' | 'both'>('both');
  const [isLinked, setIsLinked] = useState<boolean>(false);
  const [showLinkForm, setShowLinkForm] = useState<boolean>(false);

  const fetchWallet = async () => {
    setIsLoading(true);
    try {
      const wallet = await getMerchantWallet(businessId);
      setBalance(Number(wallet.balance));
      setPendingBalance(Number(wallet.pending_balance || 0));
      setLastSync(new Date(wallet.last_sync_at).toLocaleTimeString());

      const link = await getMerchantLink(businessId);
      if (link) {
        setMerchantCode(link.merchant_code);
        setTerminalId(link.terminal_id);
        setTerminalType(link.terminal_type);
        setIsLinked(true);
      } else {
        setIsLinked(false);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, [businessId]);

  const handleSync = async () => {
    await fetchWallet();
    if (onRefreshTrigger) onRefreshTrigger();
    if (triggerNotification) {
      triggerNotification("Wallet Balance Refreshed", "Reloaded your latest recorded balance from the SMME411 ledger", "success");
    }
  };

  const handleLinkMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchantCode || !terminalId) {
      if (triggerNotification) triggerNotification("Missing Credentials", "Please enter valid Merchant Code and Terminal ID", "alert");
      return;
    }
    setIsLoading(true);
    try {
      await linkMerchantTerminal(businessId, merchantCode, terminalId, terminalType);
      setIsLinked(true);
      setShowLinkForm(false);
      await fetchWallet();
      if (triggerNotification) {
        triggerNotification("Terminal Registered", `Terminal ${terminalId} linked to SMME411 under Merchant ${merchantCode}`, "success");
      }
    } catch (error: any) {
      if (triggerNotification) triggerNotification("Registration Failed", error.message, "alert");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="kazang-wallet-balance-container">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-mono font-black uppercase text-indigo-400 tracking-wider flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5" />
          Lesaka Smart Wallet
        </h4>
        <button
          onClick={handleSync}
          disabled={isLoading}
          className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-900 border border-slate-800 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          title="Refresh wallet balance"
          id="btn-sync-wallet"
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin text-indigo-400' : ''}`} />
        </button>
      </div>

      {/* BALANCE CARD */}
      <div className="bg-gradient-to-br from-indigo-950/40 via-slate-900/80 to-slate-950 border border-indigo-500/20 p-5 rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none"></div>
        
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
            Available Balance
          </span>
          <div className="flex items-baseline gap-1">
            {isLoading ? (
              <div className="h-9 w-40 bg-slate-800/80 rounded-lg animate-pulse mt-1"></div>
            ) : (
              <>
                <span className="text-2xl font-black font-mono text-slate-100">R</span>
                <span className="text-3xl md:text-4xl font-black font-mono tracking-tight text-slate-100">
                  {balance.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </>
            )}
          </div>
        </div>

        {pendingBalance > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-900 flex justify-between items-center text-xxs font-mono">
            <span className="text-slate-400">Commission Pending Sync</span>
            {isLoading ? (
              <div className="h-3.5 w-14 bg-slate-800/80 rounded animate-pulse"></div>
            ) : (
              <span className="text-emerald-400 font-extrabold">+R{pendingBalance.toFixed(2)}</span>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-[9px] font-mono text-slate-400 border-t border-slate-900/60 pt-3">
          <span>Last synchronized</span>
          {isLoading ? (
            <div className="h-3 w-16 bg-slate-800/80 rounded animate-pulse"></div>
          ) : (
            <span className="text-indigo-400 font-bold">{lastSync || 'Just Now'}</span>
          )}
        </div>
      </div>

      {/* TERMINAL REGISTRATION SUMMARY */}
      <div className="bg-slate-900/30 border border-slate-900 p-4 rounded-xl space-y-3">
        {isLinked ? (
          <div className="flex items-start gap-2.5">
            <div className="p-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Terminal Connected</span>
                <button
                  onClick={() => setShowLinkForm(true)}
                  className="text-[9px] font-mono font-bold text-indigo-400 hover:text-indigo-300 uppercase cursor-pointer"
                  id="btn-edit-terminal"
                >
                  Configure
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Linked to Merchant <strong className="font-mono text-slate-200">{merchantCode}</strong> with terminal ID <strong className="font-mono text-slate-200">{terminalId}</strong> ({terminalType.toUpperCase()}).
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-200">Terminal Offline</span>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Connect your physical Lesaka machine to log real transaction volumes and earn automatic trust score points.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowLinkForm(true)}
              className="w-full py-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-xs font-bold uppercase rounded-lg text-indigo-400 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              id="btn-open-terminal-link"
            >
              <Link className="w-3.5 h-3.5" />
              Link Lesaka Merchant Terminal
            </button>
          </div>
        )}

        {/* LINK FORM MODAL / PANEL */}
        {showLinkForm && (
          <form onSubmit={handleLinkMerchant} className="mt-3 p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-3 animate-slide-up">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <span className="text-xxs font-mono font-black uppercase text-indigo-400">Terminal Link Configuration</span>
              <button 
                type="button" 
                onClick={() => setShowLinkForm(false)} 
                className="text-slate-500 hover:text-slate-300 text-xs font-bold"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-2">
              <div>
                <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Lesaka Merchant Code</label>
                <input
                  type="text"
                  value={merchantCode}
                  onChange={(e) => setMerchantCode(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. KZG-90234"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Terminal Serial / ID</label>
                <input
                  type="text"
                  value={terminalId}
                  onChange={(e) => setTerminalId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. TML-9923"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Terminal Type</label>
                <select
                  value={terminalType}
                  onChange={(e: any) => setTerminalType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                >
                  <option value="vas">VAS Only (Airtime, Electricity)</option>
                  <option value="card">Card Payment Reader</option>
                  <option value="both">All-In-One Terminal</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLinkForm(false)}
                className="flex-1 py-1 bg-slate-900 text-[10px] font-bold uppercase rounded border border-slate-800 text-slate-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-1 bg-indigo-600 text-[10px] font-bold uppercase rounded border border-indigo-500 text-white"
              >
                {isLoading ? 'Linking...' : 'Save Link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
