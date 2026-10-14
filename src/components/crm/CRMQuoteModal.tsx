// src/components/crm/CRMQuoteModal.tsx
import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  DollarSign, 
  Printer, 
  Send, 
  Copy, 
  Check, 
  Plus, 
  Trash2, 
  Building, 
  Calendar,
  Sparkles,
  ShieldCheck,
  Download
} from 'lucide-react';
import { CRMContact, CRMDealProduct, CRMQuote } from '../../types/crm';

interface CRMQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveQuote: (quote: Omit<CRMQuote, 'id' | 'quoteNumber'>) => void;
  contacts: CRMContact[];
  initialContact?: CRMContact | null;
}

export function CRMQuoteModal({
  isOpen,
  onClose,
  onSaveQuote,
  contacts,
  initialContact
}: CRMQuoteModalProps) {
  if (!isOpen) return null;

  const [selectedContactId, setSelectedContactId] = useState(
    initialContact?.id || contacts[0]?.id || ''
  );

  const selectedContact = contacts.find(c => c.id === selectedContactId) || contacts[0];

  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [includeVat, setIncludeVat] = useState(false);
  const [paymentBank, setPaymentBank] = useState('Standard Bank South Africa');
  const [bankAccountNumber, setBankAccountNumber] = useState('1019 4482 910');
  const [terms, setTerms] = useState(
    'Payment due within 7 days of quote acceptance. Free delivery within local township cluster for orders exceeding R1,500. EFT or Kazang reference: Quote Number.'
  );

  // Line items
  const [items, setItems] = useState<CRMDealProduct[]>([
    { id: 'item_1', name: '10kg Super Maize Meal (Bundle x10)', quantity: 10, unitPrice: 115, totalPrice: 1150 },
    { id: 'item_2', name: '2L Sunflower Cooking Oil (Case of 6)', quantity: 4, unitPrice: 220, totalPrice: 880 }
  ]);

  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemPrice, setNewItemPrice] = useState(150);
  const [copied, setCopied] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const vat = includeVat ? Math.round(subtotal * 0.15) : 0;
  const total = subtotal + vat;

  const handleAddItem = () => {
    if (!newItemName.trim()) return;
    const newItem: CRMDealProduct = {
      id: `item_${Date.now()}`,
      name: newItemName.trim(),
      quantity: Number(newItemQty) || 1,
      unitPrice: Number(newItemPrice) || 0,
      totalPrice: (Number(newItemQty) || 1) * (Number(newItemPrice) || 0)
    };
    setItems([...items, newItem]);
    setNewItemName('');
    setNewItemQty(1);
    setNewItemPrice(150);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleSaveAndDispatch = (status: CRMQuote['status'] = 'sent') => {
    if (!selectedContact) return;

    onSaveQuote({
      contactId: selectedContact.id,
      contactName: selectedContact.name,
      contactEmail: selectedContact.email,
      contactPhone: selectedContact.phone,
      issueDate,
      expiryDate,
      items,
      subtotal,
      vat,
      total,
      status,
      terms,
      paymentBank,
      bankAccountNumber
    });

    onClose();
  };

  const handleCopyFormattedQuote = () => {
    const text = `PRO-FORMA QUOTATION\n` +
      `Recipient: ${selectedContact?.name} (${selectedContact?.companyName || 'Retail Client'})\n` +
      `Date: ${issueDate} | Valid Until: ${expiryDate}\n\n` +
      `ITEMS:\n` +
      items.map((it, idx) => `${idx + 1}. ${it.name} - ${it.quantity}x @ R${it.unitPrice} = R${it.totalPrice}`).join('\n') +
      `\n\nSubtotal: R${subtotal.toLocaleString()}` +
      (includeVat ? `\nVAT (15%): R${vat.toLocaleString()}` : '') +
      `\nTOTAL: R${total.toLocaleString()}\n\n` +
      `Banking Details:\nBank: ${paymentBank}\nAcc: ${bankAccountNumber}\nBranch Code: 250655\n\n${terms}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-2xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Pro-Forma Quotation & Invoicing Engine
              </h2>
              <p className="text-xs text-slate-400">
                Generate SARS-compliant quotations with automated totals, banking details & WhatsApp formatting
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

        {/* Form Body */}
        <div className="space-y-4">
          {/* Contact and Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Select Client *
              </label>
              <select
                value={selectedContactId}
                onChange={e => setSelectedContactId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              >
                {contacts.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.companyName ? `(${c.companyName})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={e => setIssueDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Valid Until (Expiry)
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={e => setExpiryDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Line Items Table */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                Quotation Line Items ({items.length})
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="vatToggle"
                  checked={includeVat}
                  onChange={e => setIncludeVat(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500 cursor-pointer"
                />
                <label htmlFor="vatToggle" className="text-xs text-slate-300 cursor-pointer font-mono">
                  Include 15% VAT
                </label>
              </div>
            </div>

            {/* List */}
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between bg-slate-900 border border-slate-800/80 px-3 py-2 rounded-xl text-xs"
                >
                  <div className="flex-1 truncate pr-2">
                    <span className="text-white font-medium">{item.name}</span>
                    <span className="text-slate-400 ml-2 font-mono">
                      {item.quantity} units @ R {item.unitPrice.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-amber-400 font-bold">
                      R {item.totalPrice.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Line Item Row */}
            <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                placeholder="Item name / SKU / description"
                value={newItemName}
                onChange={e => setNewItemName(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
              <input
                type="number"
                min="1"
                placeholder="Qty"
                value={newItemQty}
                onChange={e => setNewItemQty(Number(e.target.value))}
                className="w-16 bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-2 py-1.5 text-xs text-white text-center focus:outline-none font-mono"
              />
              <input
                type="number"
                min="0"
                placeholder="Price (R)"
                value={newItemPrice}
                onChange={e => setNewItemPrice(Number(e.target.value))}
                className="w-24 bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-2 py-1.5 text-xs text-white text-center focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {/* Calculations Summary */}
            <div className="pt-3 border-t border-slate-800/80 flex flex-col items-end space-y-1 text-xs font-mono">
              <div className="flex justify-between w-48 text-slate-400">
                <span>Subtotal:</span>
                <span>R {subtotal.toLocaleString()}</span>
              </div>
              {includeVat && (
                <div className="flex justify-between w-48 text-slate-400">
                  <span>VAT (15%):</span>
                  <span>R {vat.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between w-48 text-amber-400 font-bold text-sm pt-1 border-t border-slate-800">
                <span>Total Due:</span>
                <span>R {total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Banking Details & Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Settlement Bank & Account
              </label>
              <div className="space-y-2">
                <input
                  type="text"
                  value={paymentBank}
                  onChange={e => setPaymentBank(e.target.value)}
                  placeholder="Bank Name"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none font-mono"
                />
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={e => setBankAccountNumber(e.target.value)}
                  placeholder="Account Number"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Terms & Delivery Conditions
              </label>
              <textarea
                rows={3}
                value={terms}
                onChange={e => setTerms(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl p-2 text-xs text-white focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handleCopyFormattedQuote}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy WhatsApp Quote'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSaveAndDispatch('draft')}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition cursor-pointer"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handleSaveAndDispatch('sent')}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-amber-600/20 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Issue & Record Quote</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
