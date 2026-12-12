import React from 'react';

export interface VerificationCheck {
  label: string;
  verified: boolean;
  verifiedAt?: string;
  source: string;
}

interface UnifiedVerificationStatusProps {
  verifications: Record<string, VerificationCheck>;
}

export function UnifiedVerificationStatus({ verifications }: UnifiedVerificationStatusProps) {
  return (
    <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 text-left" id="unified-verification-panel">
      <div className="space-y-0.5">
        <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
          🔍 Verified Database Status & Audit Trail
        </h3>
        <p className="text-xxs text-slate-500">
          SMME411 platform record -- each check below shows its own source; none are
          live CIPC, SARS, or banking API lookups yet
        </p>
      </div>

      <div className="space-y-2.5">
        {Object.entries(verifications).map(([key, value]) => (
          <div 
            key={key} 
            className="flex items-center justify-between p-3 bg-slate-900/60 rounded-xl border border-slate-800/60 font-mono text-xxs"
          >
            <div className="flex items-center gap-3">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold border ${
                value.verified 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
                  : 'bg-slate-950 text-slate-600 border-slate-800'
              }`}>
                {value.verified ? '✓' : '×'}
              </span>
              <div className="space-y-0.5">
                <span className="font-bold text-slate-200 block">{value.label}</span>
                <span className="text-[10px] text-slate-500 block">Source: {value.source}</span>
              </div>
            </div>
            
            <div className="text-right">
              <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                value.verified 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' 
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/10'
              }`}>
                {value.verified ? 'Verified' : 'Pending'}
              </span>
              {value.verified && value.verifiedAt && (
                <div className="text-[9px] text-slate-500 mt-1">
                  Synced: {new Date(value.verifiedAt).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default UnifiedVerificationStatus;
