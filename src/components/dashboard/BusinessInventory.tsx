import React, { useState } from 'react';
import { Package, Plus, Trash2, ArrowUpDown, Sparkles, Filter, CheckCircle2, TrendingUp, HelpCircle, AlertTriangle, Minus, RotateCcw } from 'lucide-react';
import { InventoryItem } from '../../types';
import { inventoryEngine } from '../../lib/commerce/InventoryEngine';
import { Card } from '../ui/Card';

const DEFAULT_INVENTORY_ITEMS: InventoryItem[] = [
  { id: 'inv-1', item: 'White Bread (Loaf)', stock: 45, minStock: 15, unit: 'loaves', cost: 12, price: 16, category: 'Bakery' },
  { id: 'inv-2', item: 'Full Cream Milk (1L)', stock: 8, minStock: 12, unit: 'cartons', cost: 14, price: 18, category: 'Essential' },
  { id: 'inv-3', item: 'Maize Meal (5kg)', stock: 22, minStock: 10, unit: 'bags', cost: 45, price: 58, category: 'Grains & Pantry' }
];

interface BusinessInventoryProps {
  inventoryList?: InventoryItem[];
  onRestockItem?: (id: string, qty: number) => void;
  onReduceStockItem?: (id: string, qty: number) => void;
  onAddNewInventory?: (item: InventoryItem) => void;
  onRemoveItem?: (id: string) => void;
}

export default function BusinessInventory({ 
  inventoryList: initialList, 
  onRestockItem, 
  onReduceStockItem,
  onAddNewInventory, 
  onRemoveItem 
}: BusinessInventoryProps) {
  const [localInventory, setLocalInventory] = useState<InventoryItem[]>(
    Array.isArray(initialList) ? initialList : DEFAULT_INVENTORY_ITEMS
  );
  const [persistError, setPersistError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [newItem, setNewItem] = useState({
    item: '',
    stock: 20,
    minStock: 10,
    unit: 'units',
    cost: 10,
    price: 15,
    category: 'Essential'
  });

  // Sync if prop changes
  React.useEffect(() => {
    if (Array.isArray(initialList)) {
      setLocalInventory(initialList);
    }
  }, [initialList]);

  const categories = ['All', 'Essential', 'Beverage', 'Utility', 'Sweets', 'Grains & Pantry', 'Bakery'];

  const filteredInventory = activeCategory === 'All'
    ? localInventory
    : localInventory.filter(x => x.category === activeCategory);

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.item.trim()) return;

    const createdItem: InventoryItem = {
      id: `inv-${Date.now()}`,
      item: newItem.item,
      stock: Number(newItem.stock),
      minStock: Number(newItem.minStock),
      unit: newItem.unit || 'units',
      cost: Number(newItem.cost),
      price: Number(newItem.price),
      category: newItem.category
    };

    if (onAddNewInventory) {
      onAddNewInventory(createdItem);
    } else {
      setLocalInventory(prev => [createdItem, ...prev]);
    }

    // Persist to underlying engine
    try {
      await inventoryEngine.addInventoryItem({
        productName: createdItem.item,
        sku: `SKU-${Date.now().toString().slice(-6)}`,
        category: createdItem.category,
        currentStock: createdItem.stock,
        minStockLevel: createdItem.minStock,
        maxStockLevel: createdItem.stock * 3,
        unitPrice: createdItem.price,
        costPrice: createdItem.cost,
        supplierId: 'sup-local',
        lastRestocked: new Date().toISOString().split('T')[0]
      });
    } catch (e) {
      console.warn('Persisting inventory error:', e);
      setPersistError('This item was added here, but could not be saved -- it may not persist after you reload.');
    }

    setNewItem({
      item: '',
      stock: 20,
      minStock: 10,
      unit: 'units',
      cost: 10,
      price: 15,
      category: 'Essential'
    });
    setShowAddForm(false);
  };

  const handleRestock = async (id: string, qty: number) => {
    if (onRestockItem) {
      onRestockItem(id, qty);
    }
    setLocalInventory(prev => prev.map(item => {
      if (item.id === id || item.item === id) {
        return { ...item, stock: item.stock + qty };
      }
      return item;
    }));
    try {
      await inventoryEngine.adjustStock(id, qty);
    } catch (err) {
      console.warn('Engine stock adjust failed:', err);
      setPersistError('This restock was recorded here, but could not be saved -- it may not persist after you reload.');
    }
  };

  const handleReduce = async (id: string, qty: number) => {
    if (onReduceStockItem) {
      onReduceStockItem(id, qty);
    }
    setLocalInventory(prev => prev.map(item => {
      if (item.id === id || item.item === id) {
        return { ...item, stock: Math.max(0, item.stock - qty) };
      }
      return item;
    }));
    try {
      await inventoryEngine.adjustStock(id, -qty);
    } catch (err) {
      console.warn('Engine stock reduce failed:', err);
      setPersistError('This stock reduction was recorded here, but could not be saved -- it may not persist after you reload.');
    }
  };

  const handleRemove = async (id: string) => {
    if (onRemoveItem) {
      onRemoveItem(id);
    }
    setLocalInventory(prev => prev.filter(item => item.id !== id && item.item !== id));
    setDeletingId(null);

    try {
      await inventoryEngine.removeInventoryItem(id);
    } catch (err) {
      console.warn('Engine remove failed:', err);
      setPersistError('This item was removed here, but the removal could not be saved -- it may reappear after you reload.');
    }
  };

  return (
    <Card radius="2xl" padding="sm" className="shadow-xl space-y-5" id="inventory-module-full">
      {persistError && (
        <div className="flex items-start justify-between gap-2 bg-amber-950/40 border border-amber-800/50 text-amber-300 text-xxs p-3 rounded-xl">
          <span>{persistError}</span>
          <button onClick={() => setPersistError(null)} className="text-amber-400 hover:text-amber-200 shrink-0 cursor-pointer">✕</button>
        </div>
      )}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-100 text-base">Township Inventory Management</h3>
            <p className="text-xxs text-slate-400">Add, remove, restock, and optimize spaza shelf velocities</p>
          </div>
        </div>

        <button
          id="btn-toggle-add-inv"
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 px-3 rounded-lg text-xs transition-all flex items-center gap-1 active:scale-95 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? 'Cancel' : 'Add Item'}
        </button>
      </div>

      {/* RESTOCK FAST REASONER BANNER */}
      {localInventory.some(inv => inv.stock <= inv.minStock) && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-300">
          <Sparkles className="w-5 h-5 stretch-0 text-amber-400 animate-pulse shrink-0" />
          <div>
            <span className="font-bold block">Smart Restock Recommendation</span>
            <span className="text-xxs text-amber-400 block mt-0.5">
              Several stock levels fall below critical thresholds. Restore stock or remove discontinued items to prevent sales interruption.
            </span>
          </div>
        </div>
      )}

      {/* FILTER TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`text-xxs font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ADD NEW ITEM FORM */}
      {showAddForm && (
        <form onSubmit={handleSubmitNew} className="bg-slate-950 border border-blue-500/30 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 shadow-lg animate-fade-in">
          <div className="md:col-span-3 pb-1 border-b border-slate-800 flex justify-between items-center">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-blue-400" /> Configure New Retail Stock SKU
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Immediate LocalSync</span>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1 font-bold">Item Title *</label>
            <input
              type="text"
              required
              value={newItem.item}
              onChange={e => setNewItem({...newItem, item: e.target.value})}
              placeholder="e.g. Amahewu 500ml or Chakalaka"
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1 font-bold">Initial Stock Volume</label>
            <input
              type="number"
              min="0"
              value={newItem.stock}
              onChange={e => setNewItem({...newItem, stock: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1 font-bold">Threshold Alert Limit</label>
            <input
              type="number"
              min="1"
              value={newItem.minStock}
              onChange={e => setNewItem({...newItem, minStock: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1 font-bold">Purchase Cost (ZAR)</label>
            <input
              type="number"
              min="0.1"
              step="0.01"
              value={newItem.cost}
              onChange={e => setNewItem({...newItem, cost: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1 font-bold">Shelf Retail Price (ZAR)</label>
            <input
              type="number"
              min="0.1"
              step="0.01"
              value={newItem.price}
              onChange={e => setNewItem({...newItem, price: Number(e.target.value)})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[10px] text-slate-400 mb-1 font-bold">Category</label>
              <select
                value={newItem.category}
                onChange={e => setNewItem({...newItem, category: e.target.value})}
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="Essential">Essential</option>
                <option value="Beverage">Beverage</option>
                <option value="Utility">Utility</option>
                <option value="Sweets">Sweets</option>
                <option value="Grains & Pantry">Grains & Pantry</option>
                <option value="Bakery">Bakery</option>
              </select>
            </div>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2 rounded-md text-xs transition-all active:scale-95 flex items-center justify-center border border-blue-400 cursor-pointer shadow-md"
            >
              Confirm Add
            </button>
          </div>
        </form>
      )}

      {/* LIST OF STOCK ITEMS */}
      <div className="space-y-3.5">
        {filteredInventory.length === 0 ? (
          <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <Package className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-xs text-slate-400 font-bold">No stock items found in category "{activeCategory}"</p>
            <p className="text-[10px] text-slate-500">Click "Add Item" above to create a new commodity SKU.</p>
          </div>
        ) : (
          filteredInventory.map(inv => {
            const itemId = inv.id || inv.item;
            const isLow = inv.stock <= inv.minStock;
            const markup = inv.cost > 0 ? ((inv.price - inv.cost) / inv.cost) * 100 : 0;
            const isDeleting = deletingId === itemId;

            return (
              <div 
                key={itemId} 
                className={`p-3.5 bg-slate-950 border rounded-xl hover:border-slate-800 transition-all flex flex-col gap-2.5 ${
                  isLow 
                    ? 'border-orange-500/30 ring-1 ring-orange-500/10 bg-gradient-to-r from-slate-950 via-slate-950 to-orange-950/20' 
                    : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {isLow && (
                      <div className="p-1.5 bg-orange-500/10 border border-orange-500/40 rounded-lg text-orange-400 animate-pulse shrink-0" title="Stock below emergency threshold!">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                    )}
                    <div>
                      <span className="font-bold text-slate-100 text-xs block">{inv.item}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Category: <strong className="text-slate-300">{inv.category}</strong> • Cost: R{inv.cost} • Shelf: R{inv.price} • Margin: <span className="text-emerald-400 font-bold">{markup.toFixed(0)}%</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className={`font-mono text-xs font-black block ${isLow ? 'text-rose-400' : 'text-slate-200'}`}>
                        {inv.stock} {inv.unit || 'units'}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">Min Alert: {inv.minStock}</span>
                    </div>

                    {/* Delete item button */}
                    {isDeleting ? (
                      <div className="flex items-center gap-1 bg-rose-950/80 border border-rose-800 p-1 rounded-lg">
                        <span className="text-[9px] text-rose-300 font-bold px-1">Delete?</span>
                        <button
                          type="button"
                          onClick={() => handleRemove(itemId)}
                          className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-[9px] px-2 py-0.5 rounded cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(itemId)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                        title="Remove/Delete item from inventory"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* VISUAL STOCK LEVEL BAR */}
                <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isLow ? 'bg-gradient-to-r from-red-500 to-amber-500' : 'bg-gradient-to-r from-blue-500 to-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (inv.stock / (inv.minStock * 2)) * 100)}%` }}
                  ></div>
                </div>

                {/* QUANTITY ADJUSTMENT CONTROLS & RESTOCK / REMOVE OPTIONS */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-900/80">
                  <span className="text-[10px] text-slate-400 font-mono">
                    Profit/Unit: <strong className="text-emerald-400">R{(inv.price - inv.cost).toFixed(2)}</strong>
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* Reduce stock controls */}
                    <span className="text-[9px] text-slate-500 font-mono uppercase font-bold mr-0.5">Stock Controls:</span>
                    
                    <button
                      type="button"
                      disabled={inv.stock <= 0}
                      onClick={() => handleReduce(itemId, 1)}
                      className="text-[10px] font-bold text-amber-400 hover:text-amber-200 hover:bg-amber-500/10 border border-amber-500/20 rounded px-2 py-0.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-0.5"
                      title="Reduce stock by 1"
                    >
                      <Minus className="w-3 h-3" />1
                    </button>

                    <button
                      type="button"
                      disabled={inv.stock < 5}
                      onClick={() => handleReduce(itemId, 5)}
                      className="text-[10px] font-bold text-amber-400 hover:text-amber-200 hover:bg-amber-500/10 border border-amber-500/20 rounded px-2 py-0.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-0.5"
                      title="Reduce stock by 5"
                    >
                      <Minus className="w-3 h-3" />5
                    </button>

                    {/* Restock controls */}
                    <button
                      type="button"
                      onClick={() => handleRestock(itemId, 5)}
                      className="text-[10px] font-bold text-sky-400 hover:text-sky-200 hover:bg-sky-500/10 border border-sky-500/20 rounded px-2 py-0.5 transition-all active:scale-95 cursor-pointer flex items-center gap-0.5"
                      title="Add 5 units to stock"
                    >
                      <Plus className="w-3 h-3" />5
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRestock(itemId, 10)}
                      className="text-[10px] font-bold text-emerald-400 hover:text-emerald-200 hover:bg-emerald-500/10 border border-emerald-500/20 rounded px-2 py-0.5 transition-all active:scale-95 cursor-pointer flex items-center gap-0.5"
                      title="Add 10 units to stock"
                    >
                      <Plus className="w-3 h-3" />10
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

