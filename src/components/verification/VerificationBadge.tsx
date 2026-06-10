// src/components/verification/VerificationBadge.tsx
import React from 'react';
import { ShieldCheck, ShieldAlert, Shield } from 'lucide-react';

export function VerificationBadge({ confidence }: { confidence: number }) {
  if (confidence >= 80) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border bg-emerald-950/40 border-emerald-500/30 text-emerald-400 font-mono text-xxs">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <div>
          <div className="font-extrabold uppercase tracking-wide">Fully Verified Business</div>
          <div className="text-[10px] text-emerald-400/80">{confidence}% DNA verified</div>
        </div>
      </div>
    );
  }
  
  if (confidence >= 50) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border bg-amber-950/40 border-amber-500/30 text-amber-400 font-mono text-xxs">
        <Shield className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
        <div>
          <div className="font-extrabold uppercase tracking-wide">Partially Verified</div>
          <div className="text-[10px] text-amber-400/80">{confidence}% DNA verified</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border bg-slate-950/60 border-slate-800 text-slate-400 font-mono text-xxs">
      <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0" />
      <div>
        <div className="font-extrabold uppercase tracking-wide">Unverified DNA Profile</div>
        <div className="text-[10px] text-slate-500">Complete verification indicators to build trust</div>
      </div>
    </div>
  );
}
