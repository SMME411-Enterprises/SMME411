import React, { useState, useEffect, useCallback } from 'react';
import { BookkeepingEntry } from '../../types';
import { DollarSign, Plus, Trash2, ArrowUpDown, TrendingUp, Wallet, ArrowDownRight, Tag, Loader2 } from 'lucide-react';
import { api, APIError } from '../../lib/api/APIClient';
import { Card } from '../ui/Card';

interface BookkeepingModuleProps {
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export interface LedgerApiEntry {
  id: string;
  amount: number;
  type: string;
  description: string;
  category: string;
  date: string;
  trust_points_gained?: number;
}

export function mapLedgerEntry(e: LedgerApiEntry): BookkeepingEntry {
  return {
    id: e.id,
    date: new Date(e.date).toLocaleDateString(),
    type: e.type === 'EXPENSE' ? 'expense' : 'income',
    category: e.category,
    amount: Math.abs(e.amount),
    description: e.description
  };
}

// Reads and writes the same real ledger_entries backend
// (POST/GET/DELETE /api/business/ledger) that the HomePortal sales-log
// flow already uses -- this card used to keep its own separate,
// non-persisted, fabricated DEFAULT_ENTRIES ("Spaza daily cash & card
// counter sales" etc.) labeled "Auditable Ledger entries" despite never
// writing anywhere real, duplicating and drifting from the actual ledger
// shown elsewhere in the app.
export default function BookkeepingModule({ triggerNotification }: BookkeepingModuleProps) {
  const [entries, setEntries] = useState<BookkeepingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newEntry, setNewEntry] = useState({
    type: 'income' as 'income' | 'expense',
    category: '',
    amount: '',
    description: ''
  });

  const loadEntries = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await api.get<{ success: boolean; ledger: LedgerApiEntry[] }>('/business/ledger');
      setEntries((data.ledger || []).map(mapLedgerEntry));
    } catch (err) {
      setLoadError('Could not load your ledger right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(newEntry.amount);
    if (!(amountNum > 0) || !newEntry.category.trim() || !newEntry.description.trim()) return;

    setIsSubmitting(true);
    try {
      const result = await api.post<{ success: boolean; entry: LedgerApiEntry }>('/business/ledger', {
        amount: amountNum,
        type: newEntry.type === 'income' ? 'SALE' : 'EXPENSE',
        category: newEntry.category.trim(),
        description: newEntry.description.trim()
      });
      setEntries(prev => [mapLedgerEntry(result.entry), ...prev]);
      setNewEntry({ type: 'income', category: '', amount: '', description: '' });
      setShowAddForm(false);
      triggerNotification?.('Entry Posted ✓', 'Ledger entry saved to your real business ledger.', 'success');
    } catch (err) {
      triggerNotification?.('Could Not Post Entry', 'Something went wrong saving this entry. Please try again.', 'alert');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.request(`/business/ledger/${id}`, { method: 'DELETE' });
      setEntries(prev => prev.filter(e => e.id !== id));
      triggerNotification?.('Entry Voided', 'Ledger entry removed.', 'info');
    } catch (err) {
      triggerNotification?.('Could Not Void Entry', 'Something went wrong removing this entry. Please try again.', 'alert');
    }
  };

  const totalIncome = entries
    .filter(e => e && e.type === 'income')
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const totalExpense = entries
    .filter(e => e && e.type === 'expense')
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const netCashflow = totalIncome - totalExpense;

  return (
    <Card radius="2xl" padding="sm" className="shadow-xl space-y-5" id="bookkeeping-full-module">

      {/* HEADER BAR */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            Bookkeeping & Cash Ledger
          </h3>
          <p className="text-xxs text-slate-400">Your real, persisted income & expense records</p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-1.5 px-3 rounded-lg text-xxs transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Post Transaction
        </button>
      </div>

      {/* THREE VALUE BOXES Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="bookkeeping-row-boxes">
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Total Income (Receipts)</span>
          <strong className="text-base text-emerald-400 block font-black">R {totalIncome.toLocaleString()}</strong>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Total Expenses (Payouts)</span>
          <strong className="text-base text-rose-400 block font-black">R {totalExpense.toLocaleString()}</strong>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Net Operating Cashflow</span>
          <strong className={`text-base block font-black ${netCashflow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            R {netCashflow.toLocaleString()}
          </strong>
        </div>
      </div>

      {/* POST TRANSACTION FORM */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="bg-slate-950 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-4 border-b border-slate-900 pb-1.5 flex justify-between items-center">
            <span className="text-xs font-bold text-indigo-400">New ledger record</span>
          </div>

          <div>
            <label className="block text-xxs text-slate-400 mb-1">Transaction Category Type</label>
            <select
              value={newEntry.type}
              onChange={e => setNewEntry({...newEntry, type: e.target.value as any})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            >
              <option value="income">Income (Cash deposit / Retail sales)</option>
              <option value="expense">Expense (Wholesale purchase / Rent logistics)</option>
            </select>
          </div>

          <div>
            <label className="block text-xxs text-slate-400 mb-1">Accounting Category</label>
            <input
              type="text"
              required
              value={newEntry.category}
              onChange={e => setNewEntry({...newEntry, category: e.target.value})}
              placeholder="e.g. Wholesaler purchase"
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xxs text-slate-400 mb-1">Amount (ZAR)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={newEntry.amount}
              onChange={e => setNewEntry({...newEntry, amount: e.target.value})}
              placeholder="0.00"
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xxs text-slate-400 mb-1">Description</label>
              <input
                type="text"
                required
                value={newEntry.description}
                onChange={e => setNewEntry({...newEntry, description: e.target.value})}
                placeholder="e.g. Bought cases from wholesaler"
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold p-1.5 rounded-md text-xs transition-style border border-blue-500 active:scale-95 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Post'}
            </button>
          </div>
        </form>
      )}

      {/* STATEMENTS AUDIT LINES */}
      <div className="space-y-3.5">
        <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Ledger entries:</span>

        <div className="space-y-2.5 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-slate-500 text-xs">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading your ledger...
            </div>
          ) : loadError ? (
            <div className="text-center py-6 text-rose-400 text-xs">
              {loadError}
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs italic">
              No bookkeeping transactions recorded yet. Use "Post Transaction" above to log your first one.
            </div>
          ) : (
            entries.map(entry => {
              const isIncome = entry.type === 'income';

              return (
                <div
                  key={entry.id}
                  className="p-3 bg-slate-950 border border-slate-800 rounded-xl hover:border-slate-800 transition-all flex justify-between items-center text-xxs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-1.5 rounded-lg ${
                      isIncome ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      <Tag className="w-3.5 h-3.5" />
                    </div>

                    <div>
                      <strong className="text-slate-200 text-xs block font-bold">{entry.category}</strong>
                      <span className="text-slate-400 font-sans block mt-0.5">{entry.description} • Date: {entry.date}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <strong className={`text-xs font-mono font-black ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isIncome ? '+' : '-'} R {entry.amount.toLocaleString()}
                    </strong>

                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-rose-500/10 transition-all cursor-pointer"
                      title="Void entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

    </Card>
  );
}
