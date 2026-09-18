import React, { useState } from 'react';
import { BookkeepingEntry } from '../../types';
import { DollarSign, Plus, Trash2, ArrowUpDown, TrendingUp, Wallet, ArrowDownRight, Tag } from 'lucide-react';

interface BookkeepingModuleProps {
  entries?: BookkeepingEntry[];
  onAddEntry?: (entry: BookkeepingEntry) => void;
  onDeleteEntry?: (id: string) => void;
  businessInfo?: any;
  salesList?: any[];
}

const DEFAULT_ENTRIES: BookkeepingEntry[] = [
  {
    id: 'book-1',
    date: new Date().toLocaleDateString(),
    type: 'income',
    category: 'Sales Cash Turnover',
    amount: 3200,
    description: 'Spaza daily cash & card counter sales'
  },
  {
    id: 'book-2',
    date: new Date().toLocaleDateString(),
    type: 'expense',
    category: 'Stock Replenishment',
    amount: 1450,
    description: 'Wholesale maize and beverage inventory reorder'
  }
];

export default function BookkeepingModule({
  entries: entriesProp,
  onAddEntry: onAddEntryProp,
  onDeleteEntry: onDeleteEntryProp
}: BookkeepingModuleProps) {
  const [localEntries, setLocalEntries] = useState<BookkeepingEntry[]>(DEFAULT_ENTRIES);
  const rawEntries = entriesProp ?? localEntries;
  const entries = Array.isArray(rawEntries) ? rawEntries : DEFAULT_ENTRIES;

  const [showAddForm, setShowAddForm] = useState(false);
  const [newEntry, setNewEntry] = useState({
    type: 'income' as 'income' | 'expense',
    category: 'Sales Cash Turnover',
    amount: 1500,
    description: 'Bulk maize and bread street sales'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newEntry.amount <= 0 || !newEntry.category || !newEntry.description) return;

    const entry: BookkeepingEntry = {
      id: `book-${Date.now()}`,
      date: new Date().toLocaleDateString(),
      type: newEntry.type,
      category: newEntry.category,
      amount: Number(newEntry.amount),
      description: newEntry.description
    };

    if (onAddEntryProp) {
      onAddEntryProp(entry);
    } else {
      setLocalEntries(prev => [entry, ...prev]);
    }

    setNewEntry({
      type: 'expense',
      category: 'Wholesaler stock buy',
      amount: 450,
      description: 'Purchased cases of milk and paraffin reorders'
    });
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    if (onDeleteEntryProp) {
      onDeleteEntryProp(id);
    } else {
      setLocalEntries(prev => prev.filter(e => e.id !== id));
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
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5" id="bookkeeping-full-module">
      
      {/* HEADER BAR */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-3">
        <div>
          <h3 className="font-extrabold text-white text-base flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            Bookkeeping & Cash Ledger Engine
          </h3>
          <p className="text-xxs text-slate-400">Track structural cashflows and gross tax exemptions</p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-1.5 px-3 rounded-lg text-xxs transition-all flex items-center gap-1 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" /> Post Transaction
        </button>
      </div>

      {/* THREE VALUE BOXES Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="bookkeeping-row-boxes">
        <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Total Income (Receipts)</span>
          <strong className="text-base text-emerald-400 block font-black">R {totalIncome.toLocaleString()}</strong>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Total Expenses (Payouts)</span>
          <strong className="text-base text-rose-400 block font-black">R {totalExpense.toLocaleString()}</strong>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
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
            <span className="text-xs font-bold text-indigo-400">Direct Ledger double-entry record</span>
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
            <label className="block text-xxs text-slate-400 mb-1">Capital Amount (ZAR)</label>
            <input
              type="number"
              min="0.01"
              required
              value={newEntry.amount}
              onChange={e => setNewEntry({...newEntry, amount: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xxs text-slate-400 mb-1">Dispute / Reason Details</label>
              <input
                type="text"
                required
                value={newEntry.description}
                onChange={e => setNewEntry({...newEntry, description: e.target.value})}
                placeholder="e.g. Bought cases from Metro CC"
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
              />
            </div>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold p-1.5 rounded-md text-xs transition-style border border-blue-500 active:scale-95"
            >
              Post
            </button>
          </div>
        </form>
      )}

      {/* STATEMENTS AUDIT LINES */}
      <div className="space-y-3.5">
        <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Auditable Ledger entries:</span>

        <div className="space-y-2.5 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
          {entries.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs italic">
              No bookkeeping transactions recorded. Use form above to link cash records.
            </div>
          ) : (
            entries.map(entry => {
              const isIncome = entry.type === 'income';

              return (
                <div
                  key={entry.id}
                  className="p-3 bg-slate-950 border border-slate-850 rounded-xl hover:border-slate-800 transition-all flex justify-between items-center text-xxs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-1.5 rounded-lg ${
                      isIncome ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-450'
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
                      className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-rose-500/10 transition-all"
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

    </div>
  );
}
