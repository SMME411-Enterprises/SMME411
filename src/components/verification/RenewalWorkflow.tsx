// src/components/verification/RenewalWorkflow.tsx
//
// This used to be a pure setTimeout-driven theater piece: fake "CIPC Sync",
// "SARS Audit" and "SHA-256 signing" log lines with no backend call
// whatsoever, culminating in a guaranteed "SUCCESS" every time regardless of
// whether the business actually still qualified for its certification
// level. A sibling "expedited" pipeline additionally claimed a "Priority
// Audit Queue" and a waived "Expedited Audit Fee" that don't correspond to
// anything real in the backend.
//
// Renewing a certificate is really just "re-verify requirements and
// re-issue" -- exactly what CertificateEngine.issueCertificate already does
// for initial issuance (backend/routes/certificates.js), reused here via
// certificationRevenue.processCertificatePurchase(). Free tiers issue
// immediately; paid tiers redirect to a real Payfast payment, matching the
// same two-phase flow already used for first-time purchase (the
// certificate is only actually (re)issued once Payfast's signed ITN webhook
// confirms a real payment) -- so onRenewalComplete is only ever called once
// something real has actually happened, never on a timer.
import React, { useEffect, useState } from 'react';
import { Shield, Loader2, X, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { certificationRevenue } from '../../lib/revenue/CertificationRevenue';
import { CertificationLevel } from '../../lib/certificates/CertificationLevels';

interface RenewalWorkflowProps {
  isOpen: boolean;
  onClose: () => void;
  // newExpiryDate is the real value from the backend's issued certificate,
  // passed through so callers that track their own copy of it (e.g. a
  // certificate detail page) can update without refetching. Optional --
  // existing callers that only care "it's done" can ignore the argument.
  onRenewalComplete: (newExpiryDate?: string) => void;
  // No real "expedited" lane exists server-side -- accepted for backward
  // compatibility with existing call sites but no longer changes behavior.
  isExpedited?: boolean;
  businessName?: string;
  registrationNumber?: string;
  certificateLevel?: string;
}

type Status = 'running' | 'success' | 'redirecting' | 'error';

function resolveLevel(certificateLevel?: string): CertificationLevel | null {
  const normalized = (certificateLevel || '').toLowerCase();
  const match = Object.values(CertificationLevel).find((lvl) => lvl === normalized);
  return match || null;
}

export const RenewalWorkflow: React.FC<RenewalWorkflowProps> = ({
  isOpen,
  onClose,
  onRenewalComplete,
  businessName = 'Your Business',
  registrationNumber,
  certificateLevel,
}) => {
  const [status, setStatus] = useState<Status>('running');
  const [message, setMessage] = useState('Re-verifying certification requirements...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [newExpiryDate, setNewExpiryDate] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setStatus('running');
    setMessage('Re-verifying certification requirements...');
    setErrorMessage(null);
    setNewExpiryDate(null);

    const level = resolveLevel(certificateLevel);
    if (!level) {
      setStatus('error');
      setErrorMessage(`"${certificateLevel || 'unknown'}" is not a recognized certification level -- cannot renew automatically.`);
      return;
    }

    let cancelled = false;
    (async () => {
      const result = await certificationRevenue.processCertificatePurchase(level);
      if (cancelled) return;

      if (!result.success) {
        setStatus('error');
        setErrorMessage(result.message || 'Renewal could not be completed.');
        return;
      }

      if (result.redirectUrl) {
        setStatus('redirecting');
        setMessage('Redirecting you to secure payment to complete this renewal...');
        window.location.href = result.redirectUrl;
        return;
      }

      // Free tier (or a paid tier the server decided to issue directly):
      // actually issued now, with a real new expiry date.
      setStatus('success');
      setNewExpiryDate(result.certificate?.expiryDate || null);
      onRenewalComplete(result.certificate?.expiryDate);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, certificateLevel]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-6 shadow-2xl relative animate-fade-in text-left">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600/15 p-1.5 rounded-lg text-emerald-400 border border-emerald-500/20">
              <Shield size={18} className={status === 'running' ? 'animate-pulse' : ''} />
            </div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
              Certificate Renewal
            </h3>
          </div>
          <p className="text-xxs text-slate-400">
            {businessName}
            {registrationNumber ? ` • ${registrationNumber}` : ''}
          </p>
        </div>

        {status === 'running' && (
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl flex items-center gap-3 text-xs text-slate-300 font-mono">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {status === 'redirecting' && (
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl flex items-center gap-3 text-xs text-slate-300 font-mono">
            <ExternalLink className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {status === 'success' && (
          <div className="bg-emerald-950/30 border border-emerald-500/30 p-5 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold uppercase">
              <CheckCircle2 className="w-4 h-4" />
              Certificate renewed
            </div>
            {newExpiryDate && (
              <p className="text-xxs text-slate-300">
                New expiry date: <span className="text-emerald-400 font-mono font-bold">{new Date(newExpiryDate).toLocaleDateString()}</span>
              </p>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="bg-rose-950/20 border border-rose-500/30 p-5 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-rose-400 font-mono text-xs font-bold uppercase">
              <AlertCircle className="w-4 h-4" />
              Renewal failed
            </div>
            <p className="text-xxs text-rose-200">{errorMessage}</p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={status === 'running' || status === 'redirecting'}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xxs font-bold uppercase rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'success' || status === 'error' ? 'Close' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RenewalWorkflow;
