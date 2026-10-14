// src/components/dashboard/widgets/TrustScoreWidget.tsx
import React from 'react';
import { Shield, Award, CheckCircle2 } from 'lucide-react';
import { BusinessInfo } from '../../../types';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

export function TrustScoreWidget({ businessInfo, onAction }: WidgetProps) {
  const score = businessInfo?.trustScore || 650;
  
  const getRating = (val: number) => {
    if (val >= 850) return { label: 'Excellent', color: 'text-emerald-400' };
    if (val >= 700) return { label: 'Good', color: 'text-indigo-400' };
    if (val >= 500) return { label: 'Fair', color: 'text-amber-400' };
    return { label: 'Unverified', color: 'text-rose-400' };
  };

  const rating = getRating(score);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Trust System</span>
          <Shield className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-white">{score}</span>
          <span className="text-slate-500 text-xs font-mono">/ 1000</span>
        </div>
        
        <p className="text-xxs text-slate-400 mt-1">
          Your current rating is <strong className={rating.color}>{rating.label}</strong>. Complete verification steps to grow your credit status.
        </p>

        <div className="mt-4 bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xxs">
            <span className="text-slate-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> Identity Verified</span>
            <span className="text-emerald-400 font-mono">+150 pts</span>
          </div>
          <div className="flex items-center justify-between text-xxs">
            <span className="text-slate-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> CIPC Verified</span>
            <span className="text-emerald-400 font-mono">+200 pts</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Verifications active: 2/4</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_trust')}
            className="text-[10px] font-mono text-indigo-400 hover:text-white transition"
          >
            Trust Center →
          </button>
        )}
      </div>
    </div>
  );
}

export default TrustScoreWidget;
