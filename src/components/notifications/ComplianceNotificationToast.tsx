import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Clock, 
  ShieldCheck, 
  Building2, 
  FileText, 
  ArrowRight, 
  X, 
  BellRing,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { triggerGlobalToast } from './GlobalToast';

interface ComplianceNotificationToastProps {
  businessName: string;
  // Required, no fallback default: these used to silently default to 26/28
  // when a caller forgot to pass real data, which is how this ended up
  // showing a fabricated "26 Days Remaining" warning to every visitor.
  cipcExpiryDays: number;
  sarsExpiryDays: number;
  onNavigateToTab?: (tab: string) => void;
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  className?: string;
}

export function ComplianceNotificationToast({
  businessName,
  cipcExpiryDays,
  sarsExpiryDays,
  onNavigateToTab,
  onTriggerNotification,
  className = ''
}: ComplianceNotificationToastProps) {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isSnoozed, setIsSnoozed] = useState(false);

  // Check localStorage snooze on mount
  useEffect(() => {
    try {
      const snoozedUntil = localStorage.getItem('compliance_toast_snoozed_until');
      if (snoozedUntil && new Date().getTime() < Number(snoozedUntil)) {
        setIsSnoozed(true);
      }
    } catch (e) {
      // Ignore storage errors
    }
  }, []);

  // Dispatch global toast once on component mount if within 30 days
  useEffect(() => {
    const minDays = Math.min(cipcExpiryDays, sarsExpiryDays);
    if (minDays <= 30 && !isSnoozed && !isDismissed) {
      triggerGlobalToast(
        `CIPC & SARS Audit Update Required (${minDays} Days Left)`,
        `Your business regulatory credentials require an annual audit refresh before ${minDays} days to maintain Gold Trust Score.`,
        'alert',
        7000
      );
    }
  }, [cipcExpiryDays, sarsExpiryDays, isSnoozed, isDismissed]);

  if (isDismissed || isSnoozed) return null;

  const minDaysLeft = Math.min(cipcExpiryDays, sarsExpiryDays);

  const handleSnooze = () => {
    const snoozeTime = new Date().getTime() + 24 * 60 * 60 * 1000; // 24 hours
    try {
      localStorage.setItem('compliance_toast_snoozed_until', snoozeTime.toString());
    } catch (e) {
      // Ignore storage errors
    }
    setIsSnoozed(true);
    if (onTriggerNotification) {
      onTriggerNotification('Notification Snoozed', 'Compliance audit notification snoozed for 24 hours.', 'info');
    }
  };

  const handleAction = () => {
    if (onNavigateToTab) {
      onNavigateToTab('compliance');
    }
    if (onTriggerNotification) {
      onTriggerNotification('Module Opened', 'Opening Compliance & Audit Management module...', 'info');
    }
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`bg-slate-950/95 border border-amber-500/40 rounded-2xl p-4 shadow-2xl space-y-3 text-slate-100 relative overflow-hidden backdrop-blur-md animate-slide-up ${className}`}
      id="compliance-notification-toast-card"
    >
      {/* Decorative Glow Line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-400" />

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0 relative">
            <BellRing className="w-4 h-4 animate-bounce" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <span>Compliance Audit Warning</span>
              </h4>
              <span className="text-[9px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 uppercase">
                {minDaysLeft} Days Remaining
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-sans mt-0.5">
              CIPC Annual Return & SARS Tax Clearance status require an audit update for <strong className="text-slate-100">{businessName}</strong>.
            </p>
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="text-slate-400 hover:text-slate-100 p-1 rounded-lg transition-colors cursor-pointer shrink-0"
          title="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Details Box */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-mono">
        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Building2 className="w-3 h-3 text-amber-400" /> CIPC Annual Return
          </span>
          <span className="text-amber-400 font-bold">{cipcExpiryDays} Days Left</span>
        </div>

        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
          <span className="flex items-center gap-1.5 text-slate-300">
            <ShieldCheck className="w-3 h-3 text-emerald-400" /> SARS TCS Tax Pin
          </span>
          <span className="text-emerald-400 font-bold">{sarsExpiryDays} Days Left</span>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={handleSnooze}
          className="text-[10px] font-mono text-slate-400 hover:text-slate-200 px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 transition cursor-pointer"
        >
          Snooze (24h)
        </button>

        <button
          type="button"
          onClick={handleAction}
          className="text-[10.5px] font-mono font-bold text-white bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 px-4 py-1.5 rounded-xl border border-amber-400/40 shadow-lg flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
        >
          <span>Update Audit Status</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default ComplianceNotificationToast;
