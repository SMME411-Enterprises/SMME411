// src/components/crm/CRMQuotesList.tsx
import React, { useState } from 'react';
import { 
  FileText, 
  Search, 
  Plus, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  Send, 
  Copy, 
  Check, 
  ExternalLink,
  Trash2,
  Download,
  AlertCircle
} from 'lucide-react';
import { CRMQuote } from '../../types/crm';
import { Card } from '../ui/Card';

interface CRMQuotesListProps {
  quotes: CRMQuote[];
  onOpenNewQuote: () => void;
  onUpdateQuoteStatus: (quoteId: string, status: CRMQuote['status']) => void;
  onConvertToDeal?: (quote: CRMQuote) => void;
}

export function CRMQuotesList({
  quotes,
  onOpenNewQuote,
  onUpdateQuoteStatus,
  onConvertToDeal
}: CRMQuotesListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CRMQuote['status'] | 'all'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredQuotes = quotes.filter(quote => {
    if (statusFilter !== 'all' && quote.status !== statusFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        quote.quoteNumber.toLowerCase().includes(q) ||
        quote.contactName.toLowerCase().includes(q) ||
        (quote.terms && quote.terms.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleCopyQuote = (quote: CRMQuote) => {
    const text = `PRO-FORMA QUOTATION #${quote.quoteNumber}\n` +
      `Recipient: ${quote.contactName}\n` +
      `Date: ${quote.issueDate} | Valid Until: ${quote.expiryDate}\n\n` +
      `ITEMS:\n` +
      quote.items.map((it, idx) => `${idx + 1}. ${it.name} - ${it.quantity}x @ R${it.unitPrice} = R${it.totalPrice}`).join('\n') +
      `\n\nSubtotal: R${quote.subtotal.toLocaleString()}` +
      (quote.vat > 0 ? `\nVAT (15%): R${quote.vat.toLocaleString()}` : '') +
      `\nTOTAL: R${quote.total.toLocaleString()}\n\n` +
      `Banking Details:\nBank: ${quote.paymentBank || 'Standard Bank'}\nAcc: ${quote.bankAccountNumber || '1019 4482 910'}\n\n${quote.terms}`;

    navigator.clipboard.writeText(text);
    setCopiedId(quote.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <Card radius="2xl" padding="none" className="p-5 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <span>Quotations & Invoicing Archive</span>
            <span className="text-xs font-mono font-normal text-slate-400">({quotes.length} total)</span>
          </h3>
          <p className="text-xs text-slate-400">
            Generate, track, convert and issue pro-forma documentation for wholesale clients and stokvel buyers
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search quote #, client..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 focus:outline-none"
            />
          </div>
          <button
            onClick={onOpenNewQuote}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shrink-0 shadow-lg shadow-amber-600/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Quote</span>
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
        {(['all', 'draft', 'sent', 'accepted', 'converted_invoice', 'declined'] as const).map(st => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1 text-xs font-mono rounded-lg transition cursor-pointer capitalize ${
              statusFilter === st
                ? 'bg-amber-600 text-white font-bold'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Quote Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredQuotes.length === 0 ? (
          <div className="col-span-full text-center py-10 text-slate-500 text-xs font-mono bg-slate-950 border border-slate-800 rounded-2xl p-6">
            No quotations found for this filter.
          </div>
        ) : (
          filteredQuotes.map(quote => (
            <div
              key={quote.id}
              className="bg-slate-950 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 transition space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-amber-400">{quote.quoteNumber}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                      quote.status === 'accepted' || quote.status === 'converted_invoice'
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                        : quote.status === 'sent'
                        ? 'bg-sky-500/10 border border-sky-500/20 text-sky-400'
                        : quote.status === 'declined'
                        ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {quote.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-100 mt-1">{quote.contactName}</h4>
                  <p className="text-[11px] text-slate-400 font-mono">
                    Issued: {quote.issueDate} • Exp: {quote.expiryDate}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-base font-bold font-mono text-emerald-400 block">
                    R {quote.total.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {quote.items.length} items {quote.vat > 0 ? '(incl. VAT)' : '(Zero-rated)'}
                  </span>
                </div>
              </div>

              {/* Items preview */}
              <div className="bg-slate-900/60 rounded-xl p-2.5 space-y-1 text-xs font-mono text-slate-300 max-h-24 overflow-y-auto">
                {quote.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-[11px]">
                    <span className="truncate pr-2">{it.quantity}x {it.name}</span>
                    <span className="text-slate-400 font-bold shrink-0">R {it.totalPrice.toLocaleString()}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <button
                  onClick={() => handleCopyQuote(quote)}
                  className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-mono rounded-lg transition flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === quote.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{copiedId === quote.id ? 'Copied' : 'Copy'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {quote.status !== 'accepted' && quote.status !== 'converted_invoice' && (
                    <button
                      onClick={() => onUpdateQuoteStatus(quote.id, 'accepted')}
                      className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold rounded-lg transition cursor-pointer"
                    >
                      Mark Accepted
                    </button>
                  )}

                  {onConvertToDeal && quote.status !== 'converted_invoice' && (
                    <button
                      onClick={() => onConvertToDeal(quote)}
                      className="px-2.5 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold rounded-lg transition cursor-pointer"
                    >
                      Convert to Deal
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
