// src/components/trust/EmptyTrustState.tsx
import React from 'react';
import { EmptyState } from '../ui/EmptyState';
import { Card } from '../ui/Card';

export function EmptyTrustState() {
  const steps = [
    { label: 'Verify your identity', checked: false },
    { label: 'Link your bank account', checked: false },
    { label: 'Add your business details', checked: false },
    { label: 'Upload verification documents', checked: false },
  ];

  return (
    <Card radius="2xl" padding="md" className="shadow-xl max-w-xl mx-auto">
      <EmptyState
        icon="🛡️"
        title="Build Your Trust Score"
        description="Your Trust Score is currently inactive. Complete these foundational steps to unlock your official Trust System profile:"
      >
        <div className="text-left mt-6 space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800/50 w-full max-w-sm mx-auto">
          {steps.map((step, index) => (
            <div key={index} className="flex items-center gap-3">
              <span className={`text-base select-none ${step.checked ? 'text-emerald-500' : 'text-slate-600'}`}>
                {step.checked ? '✅' : '⬜'}
              </span>
              <span className={`text-xs font-medium ${step.checked ? 'text-slate-300 line-through' : 'text-slate-400'}`}>
                {step.label}
              </span>
            </div>
          ))}
        </div>
      </EmptyState>
    </Card>
  );
}

export default EmptyTrustState;
