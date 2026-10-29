// src/components/ai/HighStakesConfirmationDialog.tsx
import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Lock, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  FileText, 
  Building2, 
  Coins, 
  ArrowRight,
  X,
  ShieldCheck,
  Check
} from 'lucide-react';

export type HighStakesActionType = 
  | 'APPLY_FUNDING'
  | 'SUBMIT_SARS_PIN'
  | 'UPDATE_CIPC_BO'
  | 'SYNC_BANK_FEED';

export interface HighStakesConfirmationDialogProps {
  isOpen: boolean;
  actionType: HighStakesActionType;
  businessName: string;
  details?: {
    title?: string;
    description?: string;
    amount?: string;
    recipient?: string;
    documents?: string[];
  };
  onClose: () => void;
  onConfirm: (input: { amount?: number }) => Promise<void> | void;
}

export function HighStakesConfirmationDialog({
  isOpen,
  actionType,
  businessName,
  details,
  onClose,
  onConfirm
}: HighStakesConfirmationDialogProps) {
  const [hasAuthorized, setHasAuthorized] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const getConfig = () => {
    switch (actionType) {
      case 'APPLY_FUNDING':
        return {
          title: details?.title || 'High-Stakes Action: SEFA Grant & Micro-Loan Application',
          badge: 'Government Funding Submission',
          badgeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
          icon: <Coins className="w-6 h-6 text-amber-400" />,
          description: details?.description || `You are about to transmit a formal funding application package for ${businessName} to the SEFA Township Micro-Finance Credit Portal.`,
          consequences: [
            'Verified 3-month cash flow records and CIPC Pty Ltd status will be transmitted.',
            'A credit reference inquiry will be initiated with SEFA credit officers.',
            'Once submitted, application details cannot be modified without official withdrawal.'
          ],
          confirmText: 'Confirm & Transmit SEFA Application'
        };
      case 'SUBMIT_SARS_PIN':
        return {
          title: details?.title || 'High-Stakes Action: Transmit SARS Tax Clearance Pin',
          badge: 'SARS Legal Filing',
          badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
          icon: <FileText className="w-6 h-6 text-emerald-400" />,
          description: details?.description || `You are connecting the SARS Tax Clearance Pin for ${businessName} directly to government procurement and Gold Tier verification databases.`,
          consequences: [
            'Validates tax compliance status across public procurement portals.',
            'Unlocks instant Gold Tier status (+100 Trust Points).',
            'SARS eFiling verification record will be notarized on your Business Passport.'
          ],
          confirmText: 'Confirm & Register SARS Pin'
        };
      case 'UPDATE_CIPC_BO':
        return {
          title: details?.title || 'High-Stakes Action: File CIPC Beneficial Ownership Register',
          badge: 'CIPC Regulatory Disclosure',
          badgeBg: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
          icon: <Building2 className="w-6 h-6 text-indigo-400" />,
          description: details?.description || `Filing directorship and voting share disclosure to CIPC under General Laws Amendment Act (AML Compliance).`,
          consequences: [
            'Submits directorship voting rights to CIPC Official Registry.',
            'Satisfies annual CIPC anti-money-laundering compliance mandate.',
            'Ensures legal standing and avoids company deregistration risks.'
          ],
          confirmText: 'Confirm & File CIPC Disclosure'
        };
      case 'SYNC_BANK_FEED':
      default:
        return {
          title: details?.title || 'High-Stakes Action: Authorize Bank Open Banking Pipeline',
          badge: 'Financial Data Authorization',
          badgeBg: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
          icon: <ShieldCheck className="w-6 h-6 text-purple-400" />,
          description: details?.description || `Authorizing 256-bit read-only bank statement verification pipeline for ${businessName}.`,
          consequences: [
            'Establishes read-only cash flow score verification for loan matching.',
            'No transaction or payment transfer authority is granted.',
            'Sync can be revoked at any time from Trust Centre settings.'
          ],
          confirmText: 'Confirm & Authorize Bank Sync'
        };
    }
  };

  const config = getConfig();
  const parsedAmount = Number(amountInput);
  const needsAmount = actionType === 'APPLY_FUNDING';

  const handleExecute = async () => {
    if (!hasAuthorized) {
      setErrorMsg('Please tick the authorization confirmation checkbox before proceeding.');
      return;
    }
    if (needsAmount && (!amountInput || !Number.isFinite(parsedAmount) || parsedAmount <= 0)) {
      setErrorMsg('Please enter a valid funding amount before proceeding.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await onConfirm(needsAmount ? { amount: parsedAmount } : {});
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to execute action. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-slate-700/80 rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative space-y-6 overflow-hidden">
        
        {/* Glow FX Header */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Top Navigation */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 shadow-inner">
              {config.icon}
            </div>
            <div>
              <span className={`text-xxs font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${config.badge}`}>
                {config.badge}
              </span>
              <h3 className="text-base font-bold text-slate-100 tracking-tight mt-1">
                {config.title}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-100 p-1 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Description & Impact Assessment */}
        <div className="space-y-4 relative z-10 text-xs">
          <p className="text-slate-300 leading-relaxed font-sans">
            {config.description}
          </p>

          <div className="bg-slate-950/80 border border-slate-800/80 p-4 rounded-xl space-y-2.5">
            <div className="flex items-center gap-2 text-amber-400 font-bold font-mono">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Legal & Impact Assessment:</span>
            </div>
            <ul className="space-y-1.5 text-slate-300 list-disc pl-5">
              {config.consequences.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          {needsAmount && (
            <div className="space-y-1.5">
              <label htmlFor="high-stakes-amount" className="text-xxs font-bold text-slate-400 uppercase tracking-wider">
                Funding amount requested (ZAR)
              </label>
              <input
                id="high-stakes-amount"
                type="number"
                min="1"
                step="1"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="e.g. 25000"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          )}

          {/* Business Owner Security Gate Checkbox */}
          <div className="p-3.5 bg-slate-900 border border-slate-700 rounded-xl space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={hasAuthorized}
                onChange={(e) => {
                  setHasAuthorized(e.target.checked);
                  if (e.target.checked) setErrorMsg(null);
                }}
                className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span className="text-slate-200 font-medium leading-tight">
                I, as authorized representative of <strong>{businessName}</strong>, confirm that I have reviewed these details and explicitly authorize this submission.
              </span>
            </label>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xxs font-mono rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-end gap-3 pt-2 relative z-10 border-t border-slate-800/80">
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={handleExecute}
            disabled={isSubmitting || !hasAuthorized}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-200" /> Transmitting Authorization...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-indigo-200" /> {config.confirmText}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
