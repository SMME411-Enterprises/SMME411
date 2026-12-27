// src/components/funding/funder-hub/TransactingTab.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. Pure presentation over real funder_transactions rows
// the parent loads.
import React from 'react';
import { Lock } from 'lucide-react';
import { Card } from '../../ui/Card';

interface FunderTransaction {
  id: string;
  description: string;
  createdAt: string;
  amount: number;
  type: string;
}

interface TransactingTabProps {
  transactingLocked: boolean;
  transactions: FunderTransaction[];
}

export function TransactingTab({ transactingLocked, transactions }: TransactingTabProps) {
  if (transactingLocked) {
    return (
      <Card radius="2xl" padding="none" className="p-8 text-center space-y-3 max-w-md mx-auto">
        <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-slate-500" />
        </div>
        <h3 className="text-sm font-bold text-slate-100">Fee Transactions isn't unlocked yet</h3>
        <p className="text-xs text-slate-400">Unlocks once a real disbursement has been confirmed against one of your approved applications.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="border-b border-slate-800 pb-2">
        <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide">Ecosystem Capital Movements log</h4>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-xxs text-slate-500">No registered commission transactions recorded.</p>
        </div>
      ) : (
        <div className="space-y-2 font-mono text-xxs text-slate-400">
          {transactions.map((tx) => (
            <div key={tx.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-center gap-1.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${tx.type === 'subscription' ? 'bg-indigo-400' : 'bg-emerald-400'}`}></span>
                  <strong className="text-slate-100 text-xs">{tx.description}</strong>
                </div>
                <span className="text-slate-500 text-[10px] block">{new Date(tx.createdAt).toLocaleString()}</span>
              </div>

              <div className="text-right">
                <span className={`text-sm font-black font-mono ${tx.type === 'subscription' ? 'text-indigo-400' : 'text-emerald-400'}`}>
                  -R {tx.amount.toLocaleString()}
                </span>
                <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-wider">{tx.type}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
