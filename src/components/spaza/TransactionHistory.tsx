// src/components/spaza/TransactionHistory.tsx
import React, { useState, useEffect } from 'react';
import { Search, Filter, ArrowUpRight, ArrowDownRight, RefreshCw, BarChart2, DollarSign, CheckCircle, Clock } from 'lucide-react';
import { supabase } from '../../lib/db/supabase';

interface TransactionHistoryProps {
  businessId: string;
  refreshToggle?: boolean;
}

export function TransactionHistory({ businessId, refreshToggle }: TransactionHistoryProps) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [filteredTx, setFilteredTx] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('kazang_transactions')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false });

      if (data) {
        setTransactions(data);
        setFilteredTx(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [businessId, refreshToggle]);

  useEffect(() => {
    let result = transactions;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        t => 
          (t.kazang_ref && t.kazang_ref.toLowerCase().includes(q)) ||
          (t.client_reference && t.client_reference.toLowerCase().includes(q)) ||
          (t.customer_cell && t.customer_cell.includes(q)) ||
          (t.transaction_type && t.transaction_type.toLowerCase().includes(q))
      );
    }

    if (filterType !== 'all') {
      result = result.filter(t => t.transaction_type === filterType);
    }

    setFilteredTx(result);
  }, [search, filterType, transactions]);

  // Statistics
  const completedTxs = transactions.filter(t => t.status === 'completed');
  const totalVolume = completedTxs.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalCommission = completedTxs.reduce((sum, t) => sum + Number(t.commission || 0), 0);
  const successRate = transactions.length > 0 
    ? Math.round((completedTxs.length / transactions.length) * 100) 
    : 100;

  const getTxDetails = (type: string) => {
    switch (type) {
      case 'airtime': return { label: 'Airtime & Data', icon: '📱', color: 'text-blue-400 bg-blue-950/35 border-blue-900/40' };
      case 'electricity': return { label: 'Electricity', icon: '💡', color: 'text-amber-400 bg-amber-950/35 border-amber-900/40' };
      case 'dstv': return { label: 'DStv Multichoice', icon: '📺', color: 'text-red-400 bg-red-950/35 border-red-900/40' };
      case 'bill_payment': return { label: 'Bill Payment', icon: '📄', color: 'text-sky-400 bg-sky-950/35 border-sky-900/40' };
      case 'card_payment': return { label: 'Card Payment', icon: '💳', color: 'text-purple-400 bg-purple-950/35 border-purple-900/40' };
      case 'cash_withdrawal': return { label: 'CashOut Outflow', icon: '💸', color: 'text-emerald-400 bg-emerald-950/35 border-emerald-900/40' };
      default: return { label: 'Supplier Pay', icon: '🚚', color: 'text-pink-400 bg-pink-950/35 border-pink-900/40' };
    }
  };

  return (
    <div className="space-y-6" id="kazang-tx-history-panel">
      
      {/* STATS TILES */}
      <div className="grid grid-cols-3 gap-3">
        
        <div className="bg-slate-900/30 border border-slate-900 p-3.5 rounded-xl space-y-1">
          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <BarChart2 className="w-3 h-3 text-indigo-400" /> Traded Volume
          </span>
          <p className="text-sm font-black font-mono text-slate-100">
            R{totalVolume.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-slate-900/30 border border-slate-900 p-3.5 rounded-xl space-y-1">
          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <DollarSign className="w-3 h-3 text-emerald-400" /> Commissions
          </span>
          <p className="text-sm font-black font-mono text-emerald-400">
            R{totalCommission.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-slate-900/30 border border-slate-900 p-3.5 rounded-xl space-y-1">
          <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle className="w-3 h-3 text-indigo-400" /> Success Rate
          </span>
          <p className="text-sm font-black font-mono text-indigo-300">
            {successRate}%
          </p>
        </div>

      </div>

      {/* FILTER & SEARCH */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-550 focus:outline-none focus:border-indigo-500 font-mono"
            placeholder="Search by cell, reference, or type..."
          />
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Filter className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono appearance-none"
            >
              <option value="all">All Types</option>
              <option value="airtime">Airtime</option>
              <option value="electricity">Electricity</option>
              <option value="dstv">DStv</option>
              <option value="bill_payment">Bills</option>
              <option value="card_payment">Card Swipes</option>
              <option value="cash_withdrawal">CashOut</option>
              <option value="supplier_payment">Supplier Pay</option>
            </select>
          </div>
          <button
            onClick={fetchTransactions}
            disabled={isLoading}
            className="p-2 bg-slate-950 border border-slate-800 rounded-xl hover:text-slate-100 text-slate-400 hover:bg-slate-900"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* TRANSACTION LIST */}
      <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
        {isLoading ? (
          // Loading Skeleton State
          <div className="space-y-2.5">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-slate-950/40 border border-slate-900/60 p-3 rounded-xl flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-900 shrink-0"></div>
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-24 bg-slate-900 rounded"></div>
                    <div className="h-2.5 w-36 bg-slate-900 rounded"></div>
                  </div>
                </div>
                <div className="space-y-1.5 text-right">
                  <div className="h-3.5 w-16 bg-slate-900 rounded ml-auto"></div>
                  <div className="h-2.5 w-10 bg-slate-900 rounded ml-auto"></div>
                </div>
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          // Completely Empty Database State
          <div className="text-center py-10 px-4 bg-slate-950/20 border border-dashed border-slate-800 rounded-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20 mb-3">
              <RefreshCw className="w-5 h-5 text-indigo-400" />
            </div>
            <h5 className="text-xs font-bold text-slate-200">No Transactions Logged Yet</h5>
            <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-1 leading-normal">
              You haven't processed any VAS sales yet. Choose a service above (like Airtime or Electricity) to record your first sale and earn 5% commission!
            </p>
          </div>
        ) : filteredTx.length === 0 ? (
          // Search/Filter Empty State
          <div className="text-center py-8 bg-slate-950/30 border border-dashed border-slate-900 rounded-xl">
            <Clock className="w-5 h-5 text-slate-600 mx-auto mb-2" />
            <p className="text-xxs text-slate-400 font-mono">No transactions match your search or filter criteria</p>
            <button 
              onClick={() => { setSearch(''); setFilterType('all'); }} 
              className="mt-2.5 px-3 py-1 text-[9px] font-mono font-bold text-indigo-400 hover:text-indigo-300 border border-indigo-500/25 bg-indigo-500/5 hover:bg-indigo-500/10 rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredTx.map(tx => {
            const details = getTxDetails(tx.transaction_type);
            return (
              <div 
                key={tx.id} 
                className="bg-slate-950/80 border border-slate-900/60 p-3 rounded-xl flex items-center justify-between gap-3 hover:border-slate-800 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 text-lg rounded-lg flex items-center justify-center border shrink-0 ${details.color}`}>
                    {details.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200">{details.label}</span>
                      <span className={`text-[8.5px] font-mono px-1.5 py-0.2 rounded-full font-black uppercase ${
                        tx.status === 'completed' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : tx.status === 'pending'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {tx.status}
                      </span>
                    </div>
                    <p className="text-[9.5px] text-slate-400 font-mono mt-0.5">
                      {tx.customer_cell || tx.customer_network || 'Direct Slip'} • {tx.kazang_ref || tx.client_reference || 'REF-PENDING'}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-black font-mono text-slate-100 block">
                    R{Number(tx.amount).toFixed(2)}
                  </span>
                  {tx.commission > 0 && tx.status === 'completed' && (
                    <span className="text-[9px] font-mono text-emerald-400 font-extrabold block">
                      +R{Number(tx.commission).toFixed(2)}
                    </span>
                  )}
                  <span className="text-[8.5px] font-mono text-slate-500 block">
                    {new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
