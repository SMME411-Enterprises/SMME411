// src/components/dashboard/widgets/TrustScoreWidget.tsx
import React from 'react';
import { Shield, Award, CheckCircle2, Circle } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { isCipcVerified, isSarsActive } from '../../../lib/compliance/complianceStatus';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

export function TrustScoreWidget({ businessInfo, onAction }: WidgetProps) {
  // No fallback score here -- a business with no real score is honestly
  // unverified (0), not a fabricated mid-tier "Good" rating.
  const score = businessInfo?.trustScore ?? 0;

  const getRating = (val: number) => {
    if (val >= 850) return { label: 'Excellent', color: 'text-emerald-400' };
    if (val >= 700) return { label: 'Good', color: 'text-indigo-400' };
    if (val >= 500) return { label: 'Fair', color: 'text-amber-400' };
    return { label: 'Unverified', color: 'text-rose-400' };
  };

  const rating = getRating(score);

  // Real per-item checks instead of two hardcoded always-checked items --
  // CIPC/SARS verification isn't captured for this business, so it
  // doesn't display as verified regardless of trust score.
  const checks = [
    { label: 'CIPC Verified', done: isCipcVerified(businessInfo) },
    { label: 'SARS Tax Active', done: isSarsActive(businessInfo) },
    { label: 'Bank Account Linked', done: !!businessInfo?.bankAccountOpened }
  ];
  const verifiedCount = checks.filter((c) => c.done).length;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Trust System</span>
          <Shield className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-slate-100">{score}</span>
          <span className="text-slate-500 text-xs font-mono">/ 1000</span>
        </div>
        
        <p className="text-xxs text-slate-400 mt-1">
          Your current rating is <strong className={rating.color}>{rating.label}</strong>. Complete verification steps to grow your credit status.
        </p>

        <div className="mt-4 bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
          {checks.map((check) => (
            <div key={check.label} className="flex items-center justify-between text-xxs">
              <span className={`flex items-center gap-1 ${check.done ? 'text-slate-400' : 'text-slate-500'}`}>
                {check.done ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Circle className="w-3 h-3 text-slate-600" />
                )}
                {check.label}
              </span>
              <span className={`font-mono ${check.done ? 'text-emerald-400' : 'text-slate-500'}`}>
                {check.done ? 'Verified' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Verifications active: {verifiedCount}/{checks.length}</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_trust')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Trust Center →
          </button>
        )}
      </div>
    </div>
  );
}

export default TrustScoreWidget;
