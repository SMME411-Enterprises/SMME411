// src/components/crm/AddEditDealModal.tsx
import React, { useState, useEffect } from 'react';
import { 
  X, 
  DollarSign, 
  Calendar, 
  Briefcase, 
  CreditCard, 
  Plus, 
  Trash2, 
  Save, 
  Sparkles,
  Users
} from 'lucide-react';
import { CRMContact, CRMDeal, CRMDealProduct, DealStage } from '../../types/crm';

interface AddEditDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (deal: Partial<CRMDeal>) => void;
  contacts: CRMContact[];
  initialDeal?: CRMDeal | null;
  defaultContactId?: string;
}

export function AddEditDealModal({
  isOpen,
  onClose,
  onSave,
  contacts,
  initialDeal,
  defaultContactId
}: AddEditDealModalProps) {
  if (!isOpen) return null;

  const [contactId, setContactId] = useState(initialDeal?.contactId || defaultContactId || (contacts[0]?.id || ''));
  const [title, setTitle] = useState(initialDeal?.title || '');
  const [value, setValue] = useState(initialDeal?.value || 5000);
  const [stage, setStage] = useState<DealStage>(initialDeal?.stage || 'prospecting');
  const [probability, setProbability] = useState(initialDeal?.probability || 50);
  const [expectedCloseDate, setExpectedCloseDate] = useState(
    initialDeal?.expectedCloseDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [paymentTerms, setPaymentTerms] = useState<CRMDeal['paymentTerms']>(initialDeal?.paymentTerms || 'cod');
  const [paymentStatus, setPaymentStatus] = useState<CRMDeal['paymentStatus']>(initialDeal?.paymentStatus || 'unpaid');
  const [notes, setNotes] = useState(initialDeal?.notes || '');
  
  // Products
  const [products, setProducts] = useState<CRMDealProduct[]>(
    initialDeal?.products || [
      { id: 'p1', name: '10kg Super Maize Meal (Pack of 5)', quantity: 5, unitPrice: 550, totalPrice: 2750 }
    ]
  );

  const [prodName, setProdName] = useState('');
  const [prodQty, setProdQty] = useState(1);
  const [prodPrice, setProdPrice] = useState(100);

  // Recalculate value whenever products change if products are provided
  const handleAddProduct = () => {
    if (!prodName.trim()) return;
    const newProd: CRMDealProduct = {
      id: `dp_${Date.now()}`,
      name: prodName.trim(),
      quantity: Number(prodQty) || 1,
      unitPrice: Number(prodPrice) || 0,
      totalPrice: (Number(prodQty) || 1) * (Number(prodPrice) || 0)
    };
    const updated = [...products, newProd];
    setProducts(updated);
    const sum = updated.reduce((s, p) => s + p.totalPrice, 0);
    setValue(sum);
    setProdName('');
    setProdQty(1);
    setProdPrice(100);
  };

  const handleRemoveProduct = (id: string) => {
    const updated = products.filter(p => p.id !== id);
    setProducts(updated);
    const sum = updated.reduce((s, p) => s + p.totalPrice, 0);
    setValue(sum);
  };

  const selectedContact = contacts.find(c => c.id === contactId);

  const handleStageChange = (newStage: DealStage) => {
    setStage(newStage);
    if (newStage === 'closed_won' || newStage === 'paid') {
      setProbability(100);
      if (newStage === 'paid') setPaymentStatus('paid');
    } else if (newStage === 'closed_lost') {
      setProbability(0);
    } else if (newStage === 'proposal_quote') {
      setProbability(60);
    } else if (newStage === 'negotiation') {
      setProbability(80);
    } else if (newStage === 'qualification') {
      setProbability(40);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const dealPayload: Partial<CRMDeal> = {
      ...(initialDeal ? { id: initialDeal.id } : {}),
      contactId,
      contactName: selectedContact?.name || 'General Client',
      contactPhone: selectedContact?.phone,
      companyName: selectedContact?.companyName,
      title: title.trim(),
      value: Number(value) || 0,
      stage,
      probability: Number(probability) || 0,
      expectedCloseDate,
      paymentTerms,
      paymentStatus,
      products,
      notes: notes.trim() || undefined
    };

    onSave(dealPayload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {initialDeal ? 'Edit Pipeline Opportunity' : 'Create New Pipeline Deal'}
              </h2>
              <p className="text-xs text-slate-400">
                Track revenue, orders, delivery milestones, and payment terms
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Linked Contact */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
              Associated Client / Stakeholder *
            </label>
            <select
              value={contactId}
              onChange={e => setContactId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none cursor-pointer font-sans"
            >
              {contacts.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.companyName ? `(${c.companyName})` : ''} - {c.township}
                </option>
              ))}
            </select>
          </div>

          {/* Deal Title */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
              Deal / Order Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Monthly Wholesale FMCG Supply (Sept 2026)"
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
            />
          </div>

          {/* Pipeline Stage & Probability */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Pipeline Stage
              </label>
              <select
                value={stage}
                onChange={e => handleStageChange(e.target.value as DealStage)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none cursor-pointer"
              >
                <option value="prospecting">1. Prospecting (20%)</option>
                <option value="qualification">2. Qualification (40%)</option>
                <option value="proposal_quote">3. Proposal / Quote Sent (60%)</option>
                <option value="negotiation">4. Negotiation (80%)</option>
                <option value="closed_won">5. Closed Won (100%)</option>
                <option value="invoiced">6. Invoiced (100%)</option>
                <option value="paid">7. Fully Paid ✓</option>
                <option value="closed_lost">Lost Opportunity (0%)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Win Probability: <span className="text-emerald-400 font-bold">{probability}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={probability}
                onChange={e => setProbability(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer mt-2"
              />
            </div>
          </div>

          {/* Value & Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Total Deal Value (ZAR) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-500 text-xs font-mono">R</span>
                <input
                  type="number"
                  min="0"
                  required
                  value={value}
                  onChange={e => setValue(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-8 pr-3 py-2 text-sm text-white focus:outline-none font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Expected Close / Delivery Date
              </label>
              <input
                type="date"
                value={expectedCloseDate}
                onChange={e => setExpectedCloseDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Payment Terms
              </label>
              <select
                value={paymentTerms}
                onChange={e => setPaymentTerms(e.target.value as CRMDeal['paymentTerms'])}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none cursor-pointer"
              >
                <option value="cod">Cash on Delivery (COD)</option>
                <option value="immediate">Immediate EFT / Kazang</option>
                <option value="net7">7-Day Net Trade Credit</option>
                <option value="net15">15-Day Net Trade Credit</option>
                <option value="net30">30-Day Commercial Account</option>
                <option value="layaway">Stokvel / Layaway Installment</option>
              </select>
            </div>
          </div>

          {/* Payment Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Payment Settlement Status
              </label>
              <select
                value={paymentStatus}
                onChange={e => setPaymentStatus(e.target.value as CRMDeal['paymentStatus'])}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-white focus:outline-none cursor-pointer"
              >
                <option value="unpaid">Unpaid / Pending Invoice</option>
                <option value="partial">Partial Deposit Received</option>
                <option value="paid">Fully Settled ✓</option>
                <option value="overdue">Overdue / Follow-up Needed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Weighted Pipeline Value
              </label>
              <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-emerald-400 font-mono font-bold flex items-center justify-between">
                <span>R {Math.round(value * (probability / 100)).toLocaleString()}</span>
                <span className="text-[10px] text-slate-500 font-normal">({probability}% of R {value.toLocaleString()})</span>
              </div>
            </div>
          </div>

          {/* Products / Items Table */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                Line Items / Products ({products.length})
              </span>
              <span className="text-xs font-mono text-emerald-400 font-bold">
                Total: R {products.reduce((s, p) => s + p.totalPrice, 0).toLocaleString()}
              </span>
            </div>

            {/* Product List */}
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {products.map(p => (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-slate-900 border border-slate-800/80 px-3 py-1.5 rounded-xl text-xs"
                >
                  <div className="flex-1 truncate">
                    <span className="text-white font-medium">{p.name}</span>
                    <span className="text-slate-400 ml-2 font-mono">
                      {p.quantity}x @ R {p.unitPrice.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-emerald-400 font-bold">
                      R {p.totalPrice.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveProduct(p.id)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Add Product Row */}
            <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                placeholder="Product name / SKU"
                value={prodName}
                onChange={e => setProdName(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
              <input
                type="number"
                min="1"
                placeholder="Qty"
                value={prodQty}
                onChange={e => setProdQty(Number(e.target.value))}
                className="w-16 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-2 py-1.5 text-xs text-white text-center focus:outline-none font-mono"
              />
              <input
                type="number"
                min="0"
                placeholder="Unit (R)"
                value={prodPrice}
                onChange={e => setProdPrice(Number(e.target.value))}
                className="w-24 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-2 py-1.5 text-xs text-white text-center focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={handleAddProduct}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
              Internal Deal Notes & Delivery Logistics
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Free local delivery in Gugulethu. Customer requested invoice printed with tax breakdown."
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl p-2.5 text-xs text-white focus:outline-none resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{initialDeal ? 'Save Deal Changes' : 'Create Pipeline Deal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
