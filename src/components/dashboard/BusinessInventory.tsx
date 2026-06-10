import React, { useState } from 'react';
import { Package, Plus, Trash2, ArrowUpDown, Sparkles, Filter, CheckCircle2, TrendingUp, HelpCircle, AlertTriangle } from 'lucide-react';
import { InventoryItem } from '../../types';

interface BusinessInventoryProps {
  inventoryList: InventoryItem[];
  onRestockItem: (id: string, qty: number) => void;
  onAddNewInventory: (item: InventoryItem) => void;
}

export default function BusinessInventory({ inventoryList, onRestockItem, onAddNewInventory }: BusinessInventoryProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    item: '',
    stock: 20,
    minStock: 10,
    unit: 'loaves',
    cost: 10,
    price: 15,
    category: 'Essential'
  });

  const categories = ['All', 'Essential', 'Beverage', 'Utility', 'Sweets'];

  const filteredInventory = activeCategory === 'All'
    ? inventoryList
    : inventoryList.filter(x => x.category === activeCategory);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.item.trim()) return;

    onAddNewInventory({
      id: `inv-${Date.now()}`,
      item: newItem.item,
      stock: Number(newItem.stock),
      minStock: Number(newItem.minStock),
      unit: newItem.unit,
      cost: Number(newItem.cost),
      price: Number(newItem.price),
      category: newItem.category
    });

    setNewItem({
      item: '',
      stock: 20,
      minStock: 10,
      unit: 'loaves',
      cost: 10,
      price: 15,
      category: 'Essential'
    });
    setShowAddForm(false);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5" id="inventory-module-full">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-white text-base">Township Inventory Management</h3>
            <p className="text-xxs text-slate-400">Restock and optimize spaza shelf velocities</p>
          </div>
        </div>

        <button
          id="btn-toggle-add-inv"
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-all flex items-center gap-1 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {/* RESTOCK FAST REASONER BANNER */}
      {inventoryList.some(inv => inv.stock <= inv.minStock) && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-300">
          <Sparkles className="w-5 h-5 stretch-0 text-amber-400 animate-pulse" />
          <div>
            <span className="font-bold block">Smart Restock Recommendation</span>
            <span className="text-xxs text-amber-400 block mt-0.5">
              Several stock levels fall below critical thresholds. Restore stock via the Wholesale Marketplace to prevent sales interruption.
            </span>
          </div>
        </div>
      )}

      {/* FILTER TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
        <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`text-xxs font-bold px-2.5 py-1 rounded-full border transition-all ${
              activeCategory === cat
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ADD NEW ITEM FORM */}
      {showAddForm && (
        <form onSubmit={handleSubmitNew} className="bg-slate-950 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-3 pb-1 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-300">Configure New Retail Stock Item</span>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Item Title</label>
            <input
              type="text"
              required
              value={newItem.item}
              onChange={e => setNewItem({...newItem, item: e.target.value})}
              placeholder="e.g. Amahewu 500ml"
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100 placeholder-slate-500"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Stock Vol</label>
            <input
              type="number"
              min="0"
              value={newItem.stock}
              onChange={e => setNewItem({...newItem, stock: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Threshold Alert</label>
            <input
              type="number"
              min="1"
              value={newItem.minStock}
              onChange={e => setNewItem({...newItem, minStock: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Purchase Cost (ZAR)</label>
            <input
              type="number"
              min="0.1"
              step="0.01"
              value={newItem.cost}
              onChange={e => setNewItem({...newItem, cost: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Shelf Price (ZAR)</label>
            <input
              type="number"
              min="0.1"
              step="0.01"
              value={newItem.price}
              onChange={e => setNewItem({...newItem, price: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[10px] text-slate-400 mb-1">Category</label>
              <select
                value={newItem.category}
                onChange={e => setNewItem({...newItem, category: e.target.value})}
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-1.5 text-xs text-slate-100"
              >
                <option value="Essential">Essential</option>
                <option value="Beverage">Beverage</option>
                <option value="Utility">Utility</option>
                <option value="Sweets">Sweets</option>
              </select>
            </div>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold p-1.5 rounded-md text-xs transition-all active:scale-95 flex items-center justify-center border border-blue-500"
            >
              Add
            </button>
          </div>
        </form>
      )}

      {/* LIST OF STOCK */}
      <div className="space-y-3.5">
        {filteredInventory.map(inv => {
          const isLow = inv.stock <= inv.minStock;
          const markup = ((inv.price - inv.cost) / inv.cost) * 100;

          return (
            <div key={inv.id || inv.item} className={`p-3 bg-slate-950 border rounded-xl hover:border-slate-800 transition-all flex flex-col gap-2 ${isLow ? 'border-orange-500/30 ring-1 ring-orange-500/5 bg-gradient-to-r from-slate-950 via-slate-950 to-orange-950/20' : 'border-slate-805'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isLow && (
                    <div className="p-1.5 bg-orange-500/10 border border-orange-500/40 rounded-lg text-orange-400 animate-pulse shrink-0" title="Stock below emergency threshold!">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div>
                    <span className="font-bold text-slate-200 text-xs block">{inv.item}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Category: {inv.category} • Cost: R{inv.cost} • Margin: {markup.toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-mono text-xs font-black block ${isLow ? 'text-rose-400' : 'text-slate-300'}`}>
                    {inv.stock} {inv.unit}
                  </span>
                  <span className="text-[10px] text-slate-500">Min Alert: {inv.minStock}</span>
                </div>
              </div>

              {/* BAR */}
              <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800/60">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isLow ? 'bg-gradient-to-r from-red-500 to-amber-500' : 'bg-gradient-to-r from-blue-500 to-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, (inv.stock / (inv.minStock * 2)) * 100)}%` }}
                ></div>
              </div>

              {/* RESTOCK BUTTON TRIGGER */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-900">
                <span className="text-[10px] text-slate-500">Est. Profit Contribution: R{(inv.price - inv.cost).toFixed(2)}/u</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => onRestockItem(inv.id || inv.item, 10)}
                    className="text-xxs font-bold text-sky-400 hover:text-white hover:bg-sky-500/10 border border-sky-500/20 rounded px-2.5 py-1 transition-all active:scale-95"
                  >
                    +10 restock
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
