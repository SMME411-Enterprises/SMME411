// src/components/dashboard/widgets/TrustScoreWidget.tsx
import React from 'react';
import { Shield, Award, CheckCircle2, Circle } from 'lucide-react';
import { Card } from '../../ui/Card';
import { BusinessInfo } from '../../../types';
import { isCipcVerified, isSarsActive } from '../../../lib/compliance/complianceStatus';
import { getTrustTier, type TrustTierId } from '../../../lib/score/trustScale';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

// Colors keyed by the canonical trust scale (src/lib/score/trustScale.ts) so this
// widget's rating can never drift out of sync with every other trust-score surface.
const TIER_RATING_COLOR: Record<TrustTierId, string> = {
  diamond: 'text-emerald-400',
  platinum: 'text-emerald-400',
  gold: 'text-indigo-400',
  silver: 'text-amber-400',
  bronze: 'text-rose-400',
};

export function TrustScoreWidget({ businessInfo, onAction }: WidgetProps) {
  // No fallback score here -- a business with no real score is honestly
  // unverified (0), not a fabricated mid-tier "Good" rating.
  const score = businessInfo?.trustScore ?? 0;

  const canonicalTier = getTrustTier(score);
  const rating = { label: canonicalTier.name, color: TIER_RATING_COLOR[canonicalTier.id] };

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
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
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
    </Card>
  );
}

export default TrustScoreWidget;
