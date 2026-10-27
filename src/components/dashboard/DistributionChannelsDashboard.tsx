// src/components/dashboard/DistributionChannelsDashboard.tsx
//
// Aggregates real per-channel activity that already exists in the backend
// rather than inventing a unified "distribution channels" number: Kazang
// VAS sales (backend/routes/kazang.js -> kazang_transactions/kazang_wallets),
// POS gateway-link payments (backend/routes/pos-gateway.js ->
// pos_gateway_payments), and real ledger entries grouped by their own
// payment_method field (backend/routes/business.js -> ledger_entries).
// Any channel with zero activity says so honestly instead of showing a
// fabricated figure.
import React, { useEffect, useState } from 'react';
import { Smartphone, CreditCard, Wallet, Loader2, Radio } from 'lucide-react';
import { api } from '../../lib/api/APIClient';

interface LedgerApiEntry {
  id: string;
  amount: number;
  type: 'SALE' | 'EXPENSE';
  payment_method?: string;
}

interface ChannelCardData {
  key: string;
  label: string;
  icon: React.ReactNode;
  count: number;
  volume: number;
  extra?: string;
  loaded: boolean;
}

export default function DistributionChannelsDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [kazangSummary, setKazangSummary] = useState<{ totalTransactions: number; completedTransactions: number; totalVolume: number; totalCommission: number } | null>(null);
  const [posSummary, setPosSummary] = useState<{ totalPayments: number; completedPayments: number; totalVolume: number } | null>(null);
  const [ledgerByMethod, setLedgerByMethod] = useState<Record<string, { count: number; volume: number }>>({});

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const [kazangRes, posRes, ledgerRes] = await Promise.allSettled([
          api.get<{ success: boolean; summary: typeof kazangSummary }>('/kazang/transactions'),
          api.get<{ success: boolean; summary: typeof posSummary }>('/pos-gateway/transactions'),
          api.get<{ success: boolean; ledger: LedgerApiEntry[] }>('/business/ledger')
        ]);

        if (!isMounted) return;

        if (kazangRes.status === 'fulfilled') {
          setKazangSummary(kazangRes.value.summary || { totalTransactions: 0, completedTransactions: 0, totalVolume: 0, totalCommission: 0 });
        }
        if (posRes.status === 'fulfilled') {
          setPosSummary(posRes.value.summary || { totalPayments: 0, completedPayments: 0, totalVolume: 0 });
        }
        if (ledgerRes.status === 'fulfilled') {
          const entries = ledgerRes.value.ledger || [];
          const byMethod: Record<string, { count: number; volume: number }> = {};
          for (const entry of entries) {
            if (entry.type !== 'SALE') continue;
            const method = (entry.payment_method || 'CASH').toUpperCase();
            if (!byMethod[method]) byMethod[method] = { count: 0, volume: 0 };
            byMethod[method].count += 1;
            byMethod[method].volume += Math.abs(Number(entry.amount) || 0);
          }
          setLedgerByMethod(byMethod);
        }

        if (kazangRes.status === 'rejected' && posRes.status === 'rejected' && ledgerRes.status === 'rejected') {
          setLoadError('Could not load your distribution channel activity right now.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    load();
    return () => { isMounted = false; };
  }, []);

  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-2 text-xs text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading your real distribution channel activity...
      </div>
    );
  }

  const cashLedger = ledgerByMethod['CASH'];
  const otherLedgerMethods = Object.entries(ledgerByMethod).filter(([method]) => method !== 'CASH');

  const cards: ChannelCardData[] = [
    {
      key: 'kazang',
      label: 'Kazang VAS (Airtime, Electricity, Bill Payments)',
      icon: <Smartphone className="w-4 h-4 text-indigo-400" />,
      count: kazangSummary?.completedTransactions || 0,
      volume: kazangSummary?.totalVolume || 0,
      extra: kazangSummary && kazangSummary.totalCommission > 0 ? `R${kazangSummary.totalCommission.toLocaleString()} commission earned` : undefined,
      loaded: kazangSummary !== null
    },
    {
      key: 'pos-gateway',
      label: 'POS Pay-by-Link/QR (Payfast)',
      icon: <CreditCard className="w-4 h-4 text-emerald-400" />,
      count: posSummary?.completedPayments || 0,
      volume: posSummary?.totalVolume || 0,
      loaded: posSummary !== null
    },
    {
      key: 'cash-ledger',
      label: 'Cash Sales (Bookkeeping Ledger)',
      icon: <Wallet className="w-4 h-4 text-amber-400" />,
      count: cashLedger?.count || 0,
      volume: cashLedger?.volume || 0,
      loaded: true
    }
  ];

  const totalVolume = cards.reduce((sum, c) => sum + c.volume, 0) + otherLedgerMethods.reduce((sum, [, v]) => sum + v.volume, 0);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="distribution-channels">
      <div className="border-b border-slate-800 pb-3">
        <h3 className="font-extrabold text-slate-100 text-base flex items-center gap-2">
          <Radio className="w-5 h-5 text-indigo-400" />
          Distribution Channels
        </h3>
        <p className="text-xxs text-slate-400">Real counts & revenue per sales channel, pulled from your own backend records</p>
      </div>

      {loadError && (
        <div className="bg-rose-950/40 border border-rose-700/40 rounded-xl p-3 text-[11px] text-rose-300">{loadError}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {cards.map(card => (
          <div key={card.key} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-2">
              {card.icon}
              <span className="text-[10px] font-extrabold text-slate-300 uppercase tracking-wide leading-tight">{card.label}</span>
            </div>
            {card.count > 0 ? (
              <>
                <p className="text-lg font-extrabold text-slate-100">R {card.volume.toLocaleString()}</p>
                <p className="text-[10px] text-slate-500">{card.count} completed transaction{card.count === 1 ? '' : 's'}</p>
                {card.extra && <p className="text-[10px] text-emerald-400">{card.extra}</p>}
              </>
            ) : (
              <p className="text-[11px] text-slate-500">No activity recorded yet on this channel.</p>
            )}
          </div>
        ))}
      </div>

      {otherLedgerMethods.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[9px] font-extrabold uppercase text-slate-500 tracking-wider">Other payment methods logged in your ledger</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {otherLedgerMethods.map(([method, data]) => (
              <div key={method} className="bg-slate-950/40 border border-slate-800/80 rounded-lg px-3 py-2 flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-300">{method}</span>
                <span className="text-[10px] text-slate-400">R {data.volume.toLocaleString()} ({data.count})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-indigo-950/30 border border-indigo-700/30 rounded-xl p-3 flex justify-between items-center">
        <span className="text-[10px] font-bold text-indigo-300 uppercase">Total Across All Real Channels</span>
        <span className="text-sm font-extrabold text-white">R {totalVolume.toLocaleString()}</span>
      </div>

      <p className="text-[9px] text-slate-500 leading-relaxed">
        Figures reflect only completed transactions this business has actually recorded through Kazang VAS, the POS pay-by-link gateway, or the Bookkeeping ledger. Card/mobile POS sales recorded as settled on your own external card machine or mobile money app are counted under your ledger's payment method, not duplicated here.
      </p>
    </div>
  );
}
