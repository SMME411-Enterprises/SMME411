// src/components/verification/verify-page/SecurityLevelTooltip.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on
// this split. The floating tier-definitions tooltip shown next to the
// "SECURITY LEVEL" row, plus its "Download Full Audit Trail" action.
import React from 'react';
import { Shield, FileText, Download } from 'lucide-react';
import { complianceAuditReportGenerator } from '../../../lib/reports/ComplianceAuditReportGenerator';
import { TRUST_TIERS } from '../../../lib/score/trustScale';
import { VerifiedResult } from './types';

const SILVER_MIN = TRUST_TIERS.find(t => t.id === 'silver')!.min;
const GOLD_MIN = TRUST_TIERS.find(t => t.id === 'gold')!.min;
const PLATINUM_MIN = TRUST_TIERS.find(t => t.id === 'platinum')!.min;

interface SecurityLevelTooltipProps {
  result: VerifiedResult;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export function SecurityLevelTooltip({ result, onMouseEnter, onMouseLeave }: SecurityLevelTooltipProps) {
  return (
    <div
      className="absolute bottom-full left-0 mb-2 w-[290px] sm:w-[350px] bg-slate-950 border border-slate-800 p-4 rounded-2xl shadow-xl z-50 animate-fade-in text-slate-300 font-sans space-y-3"
      id="security-level-tooltip-box"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <Shield size={14} className="text-indigo-400" />
        <span className="text-[10px] font-mono font-extrabold uppercase text-slate-100 tracking-widest">SMME411 Security Levels</span>
      </div>
      <div className="space-y-2.5 text-[10px]">
        <div className="space-y-0.5">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-amber-500 uppercase font-mono tracking-tight text-[9px]">MEMBER (BRONZE)</span>
            <span className="text-[8px] text-slate-500 font-mono">0-{SILVER_MIN - 1} PTS</span>
          </div>
          <p className="text-slate-400 leading-relaxed font-sans">
            Self-declared informal trader. Standard access to dashboard, starter kits, and basic business tutorials.
          </p>
        </div>
        <div className="space-y-0.5 border-t border-slate-900 pt-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-emerald-400 uppercase font-mono tracking-tight text-[9px]">VERIFIED (SILVER)</span>
            <span className="text-[8px] text-slate-500 font-mono">{SILVER_MIN}-{GOLD_MIN - 1} PTS</span>
          </div>
          <p className="text-slate-400 leading-relaxed font-sans">
            ID & CIPC documents validated securely. Eligible for retail supplier discounts and micro-finance up to R5,000.
          </p>
        </div>
        <div className="space-y-0.5 border-t border-slate-900 pt-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-amber-400 uppercase font-mono tracking-tight text-[9px]">TRUSTED (GOLD)</span>
            <span className="text-[8px] text-slate-500 font-mono">{GOLD_MIN}-{PLATINUM_MIN - 1} PTS</span>
          </div>
          <p className="text-slate-400 leading-relaxed font-sans">
            Physically audited by local Zone Captain. Books cleared, eligible for bulk wholesaler deals and finance up to R15,000.
          </p>
        </div>
        <div className="space-y-0.5 border-t border-slate-900 pt-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-purple-400 uppercase font-mono tracking-tight text-[9px]">ELITE (PLATINUM)</span>
            <span className="text-[8px] text-slate-500 font-mono">{PLATINUM_MIN}+ PTS</span>
          </div>
          <p className="text-slate-400 leading-relaxed font-sans">
            Track record of 95%+ repayment, active POS logs, full tax & regulatory compliance. Unlocks R5M fund access up to R50,000.
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-900">
        <button
          type="button"
          id="download-audit-trail-btn"
          onClick={() => {
            // result.trustScore is the real score the backend's /verify
            // route computed (business_trust_scores via trustScale.ts) --
            // this used to substitute a fake 750 for a genuinely
            // 0/unscored business. There is no real verification hash on
            // this response at all (result.securityHash was never a
            // field the backend actually sends -- always undefined, so
            // this always printed a fabricated placeholder "0x411...99f"
            // into the PDF as if it were real); omitted so the
            // generator's own honest "Not on record" text is used
            // instead.
            complianceAuditReportGenerator.generateReportPDF({
              businessId: result.verificationId || 'BUS-411',
              businessName: result.businessName || 'Verified Enterprise',
              certificateNumber: result.verificationId || 'CERT-411',
              level: result.level?.toLowerCase() || 'verified',
              trustScore: result.trustScore,
              category: result.category || 'Local Trade',
              issueDate: result.issueDate,
              expiryDate: result.expiryDate
            });
          }}
          className="w-full flex items-center justify-between p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 transition-all text-[10px] font-bold cursor-pointer group shadow-sm"
          title="Triggers a comprehensive audit trail report generation for the selected security level"
        >
          <div className="flex items-center gap-2">
            <FileText size={14} className="text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-left font-mono">Download Full Audit Trail ({result.level?.toUpperCase()})</span>
          </div>
          <Download size={12} className="text-emerald-400" />
        </button>
      </div>

      <div className="text-[8px] text-center text-slate-500 border-t border-slate-900 pt-1.5 font-mono">
        Tap outside or X to dismiss
      </div>
    </div>
  );
}
