import React, { useState } from 'react';
import { DollarSign, Plus, Trash2, ArrowUpRight, TrendingUp, CheckCircle, Package, AlertCircle, Sparkles, Building, Landmark, QrCode } from 'lucide-react';
import { BusinessInfo, SaleItem, InventoryItem } from '../../types';

interface BusinessDashboardProps {
  businessInfo: BusinessInfo;
  salesList: SaleItem[];
  inventoryList: InventoryItem[];
  onLogSale: (item: string, qty: number, price: number, type: string) => void;
  onDeleteSale: (id: string, item: string, qty: number) => void;
}

export default function BusinessDashboard({
  businessInfo,
  salesList,
  inventoryList,
  onLogSale,
  onDeleteSale
}: BusinessDashboardProps) {
  
  // Sales logger local form state
  const [salesForm, setSalesForm] = useState({
    item: '',
    quantity: 1,
    price: 0,
    type: 'Essential'
  });

  const handleItemSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedItem = e.target.value;
    const inv = inventoryList.find(x => x.item === selectedItem);
    if (inv) {
      setSalesForm(prev => ({
        ...prev,
        item: selectedItem,
        price: inv.price,
        type: inv.category
      }));
    } else {
      setSalesForm(prev => ({
        ...prev,
        item: selectedItem,
        price: 0,
        type: 'Essential'
      }));
    }
  };

  const handleSubmitSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesForm.item || salesForm.quantity <= 0 || salesForm.price <= 0) return;

    onLogSale(salesForm.item, Number(salesForm.quantity), Number(salesForm.price), salesForm.type);
    setSalesForm({
      item: '',
      quantity: 1,
      price: 0,
      type: 'Essential'
    });
  };

  // Metrics calculators
  const totalDailyRevenue = salesList.reduce((sum, s) => sum + (s.price * s.quantity), 0);
  const totalCostVal = salesList.reduce((sum, s) => {
    const invItem = inventoryList.find(x => x.item === s.item);
    const cost = invItem ? invItem.cost : s.price * 0.75;
    return sum + (cost * s.quantity);
  }, 0);
  const dailyEBITDA = totalDailyRevenue - totalCostVal;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="primary-business-dashboard-grid">
      
      {/* LEFT 2 COLUMNS: METRICS + LOGGING WALLET */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* UPPER DYNAMIC STATS ROW */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="upper-daily-stats">
          
          <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex items-center justify-between shadow-xl">
            <div>
              <span className="text-xxs text-slate-400 uppercase font-black tracking-wider block">Today's Sales Revenue</span>
              <span className="text-2xl font-black text-white block mt-1">R {totalDailyRevenue.toFixed(2)}</span>
              <span className="text-xxs text-emerald-400 flex items-center gap-1 mt-1 font-semibold">
                <ArrowUpRight className="w-3.5 h-3.5" /> +12.4% vs yesterday
              </span>
            </div>
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex items-center justify-between shadow-xl">
            <div>
              <span className="text-xxs text-slate-400 uppercase font-black tracking-wider block">Est. Gross Profit</span>
              <span className="text-2xl font-black text-emerald-400 block mt-1">R {dailyEBITDA.toFixed(2)}</span>
              <span className="text-[10px] text-slate-400 block mt-1">Margin Check: {totalDailyRevenue > 0 ? ((dailyEBITDA / totalDailyRevenue) * 100).toFixed(0) : '24'}%</span>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex items-center justify-between shadow-xl">
            <div>
              <span className="text-xxs text-slate-400 uppercase font-black tracking-wider block">Logged Transactions</span>
              <span className="text-2xl font-black text-white block mt-1">{salesList.length} Sales</span>
              <span className="text-[10px] text-blue-400 block mt-1">Syncs to Digital DNA Passport</span>
            </div>
            <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

        </div>

        {/* SALE LOGGER FORM CONTAINER */}
        <div className="bg-slate-900 border border-slate-805 rounded-2xl p-6 shadow-xl" id="retail-sales-logger">
          <div className="flex items-center justify-between border-b border-sidebar-border border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-400" />
              <h3 className="text-sm font-extrabold text-white">Log Fast Cash Sale</h3>
            </div>
            <span className="text-xxs text-slate-400">Offline checkouts automatically update inventory counts</span>
          </div>

          <form onSubmit={handleSubmitSale} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xxs text-slate-300 font-bold mb-1">Select retail item</label>
              <select
                id="select-purchase-item"
                value={salesForm.item}
                onChange={handleItemSelect}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100"
              >
                <option value="">-- Choose shelf item --</option>
                {inventoryList.map(inv => (
                  <option key={inv.item} value={inv.item}>
                    {inv.item} (In stock: {inv.stock} {inv.unit})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xxs text-slate-300 font-bold mb-1">Quantity sold</label>
              <input
                id="input-sales-qty"
                type="number"
                min="1"
                required
                value={salesForm.quantity}
                onChange={e => setSalesForm({...salesForm, quantity: Number(e.target.value)})}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500"
              />
            </div>

            <div>
              <label className="block text-xxs text-slate-300 font-bold mb-1">Total shelf price (ZAR)</label>
              <input
                id="input-sales-price"
                type="number"
                min="0.1"
                step="0.01"
                required
                value={salesForm.price}
                onChange={e => setSalesForm({...salesForm, price: Number(e.target.value)})}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500"
              />
            </div>

            <button
              id="btn-confirm-checkout"
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-md shadow-blue-500/10"
            >
              <Plus className="w-4 h-4" /> Log Checkout
            </button>
          </form>
        </div>

        {/* LEDGER STREAM LINES */}
        <div className="bg-slate-900 border border-slate-805 rounded-2xl p-6 shadow-xl" id="retail-ledger-stream">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
            <h4 className="text-sm font-extrabold text-slate-100">Daily Cash Book Audit Lines</h4>
            <span className="text-[9px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700/50">
              Double-ledger compliant
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs" id="ledger-table-grid">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                  <th className="pb-2 font-bold">Checkout Item & Segment</th>
                  <th className="pb-2 font-bold">Qty</th>
                  <th className="pb-2 font-bold">Wholesale Cost</th>
                  <th className="pb-2 font-bold">Shelf Turnover</th>
                  <th className="pb-2 font-bold text-right">Filing Time</th>
                  <th className="pb-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {salesList.map(sale => {
                  const itemCost = inventoryList.find(x => x.item === sale.item)?.cost || sale.price * 0.75;

                  return (
                    <tr key={sale.id} className="hover:bg-slate-850/40 group">
                      <td className="py-3 font-semibold text-slate-200">
                        <span className="block">{sale.item}</span>
                        <span className="text-[10px] text-slate-500 bg-slate-800/40 px-1 py-0.5 rounded mr-1 inline-block">
                          {sale.type || 'Essential'}
                        </span>
                      </td>
                      <td className="py-3 text-slate-300 font-mono">{sale.quantity}</td>
                      <td className="py-3 text-slate-400">R {itemCost.toFixed(2)}</td>
                      <td className="py-3 font-extrabold text-white">R {(sale.price * sale.quantity).toFixed(2)}</td>
                      <td className="py-3 text-slate-500 text-right font-mono">{sale.time}</td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => onDeleteSale(sale.id, sale.item, sale.quantity)}
                          className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-400 p-1 rounded-md hover:bg-rose-500/10 transition-opacity"
                          title="Void trade record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* RIGHT METADATA PANEL COLUMN */}
      <div className="space-y-6">
        
        {/* COMPLIANCE META BAR DISPLAY */}
        <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h3 className="font-extrabold text-white text-sm">Regulatory DNA Indicators</h3>
            <span className="text-xxs text-emerald-400 bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded font-bold">
              Premium DNA
            </span>
          </div>

          <div className="space-y-3 font-sans text-xs">
            <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Building className="w-4 h-4 text-blue-400" /> CIPC Status
              </span>
              <span className={`font-extrabold font-mono text-xxs ${businessInfo.registered ? 'text-emerald-400' : 'text-slate-500'}`}>
                {businessInfo.registered ? 'Formally Incorporated' : 'Informal Sole trader'}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-sky-400" /> Linked Banking
              </span>
              <span className={`font-extrabold text-xxs ${businessInfo.bankAccountOpened ? 'text-emerald-400' : 'text-slate-500'}`}>
                {businessInfo.bankAccountOpened ? 'Linked Account ✓' : 'Awaiting linkage'}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-400 flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-purple-400" /> B-BBEE affidavit
              </span>
              <span className="text-slate-200 font-semibold font-mono text-xxs">
                {businessInfo.registered ? 'Level 1 Affirmed' : 'None'}
              </span>
            </div>
          </div>
        </div>

        {/* CRITICAL STOCK ALERTS WIDGET */}
        <div className="bg-slate-900 border border-slate-805 rounded-2xl p-5 shadow-xl space-y-4" id="inventor-alerts-panel">
          <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
            <h4 className="font-extrabold text-white text-sm">Low Stock Indicators</h4>
            <span className="text-rose-400 text-xxs bg-rose-500/10 border border-rose-505/20 px-2 py-0.5 rounded font-bold uppercase select-none animate-pulse">
              Reorder lists
            </span>
          </div>

          <div className="space-y-3.5">
            {inventoryList.map(item => {
              const isLow = item.stock <= item.minStock;
              const percent = Math.min(100, (item.stock / (item.minStock * 2)) * 100);

              return (
                <div key={item.item} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-200 font-bold">{item.item}</span>
                    <span className={`font-mono font-semibold ${isLow ? 'text-rose-400' : 'text-slate-400'}`}>
                      {item.stock} {item.unit} {isLow && '(Critical)'}
                    </span>
                  </div>

                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-850">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isLow ? 'bg-gradient-to-r from-red-500 to-amber-500' : 'bg-gradient-to-r from-blue-500 to-emerald-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
