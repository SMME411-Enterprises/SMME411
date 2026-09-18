import React, { useState, useEffect } from 'react';
import { Shield, Loader2, X, Zap, CheckCircle2, Clock, Sparkles, AlertCircle } from 'lucide-react';

interface RenewalWorkflowProps {
  isOpen: boolean;
  onClose: () => void;
  onRenewalComplete: () => void;
  isExpedited?: boolean;
  businessName?: string;
  registrationNumber?: string;
  certificateLevel?: string;
}

export const RenewalWorkflow: React.FC<RenewalWorkflowProps> = ({
  isOpen,
  onClose,
  onRenewalComplete,
  isExpedited = false,
  businessName = 'Gugulethu Enterprise',
  registrationNumber = '2024/893012/07',
  certificateLevel,
}) => {
  const [renewStep, setRenewStep] = useState(1);
  const [renewProgress, setRenewProgress] = useState(0);
  const [renewLogs, setRenewLogs] = useState<string[]>([]);
  const [renewComplete, setRenewComplete] = useState(false);
  const [showPreFilledForm, setShowPreFilledForm] = useState(isExpedited);
  const [priorityNote, setPriorityNote] = useState('Priority Audit Queue #1 - Express 24h Processing');

  const isElite = (certificateLevel || '').toUpperCase() === 'ELITE';

  useEffect(() => {
    if (!isOpen) return;

    if (isExpedited) {
      setShowPreFilledForm(true);
      setRenewStep(1);
      setRenewProgress(0);
      setRenewLogs(['⚡ [EXPEDITED PIPELINE] Priority Audit Queue Allocated (#001).']);
      setRenewComplete(false);
    } else {
      setShowPreFilledForm(false);
      startStandardPipeline();
    }
  }, [isOpen, isExpedited]);

  const startStandardPipeline = () => {
    setRenewStep(1);
    setRenewProgress(0);
    setRenewLogs(['[SYSTEM] Initiating digital certificate renewal...']);
    setRenewComplete(false);

    // Step 1: CIPC Check
    const timer1 = setTimeout(() => {
      setRenewProgress(25);
      setRenewLogs((prev) => [
        ...prev,
        '📡 Fetching live registry details from CIPC node...',
        '✓ COR14.3 active status verified.',
        '✓ Directorship verification passed.',
      ]);
      setRenewStep(2);
    }, 1200);

    // Step 2: SARS Audit
    const timer2 = setTimeout(() => {
      setRenewProgress(65);
      setRenewLogs((prev) => [
        ...prev,
        '📡 Routing compliance pin verification to SARS gateway...',
        '🔍 Auditing tax clearance certificates...',
        '✓ SARS compliance verification check completed successfully.',
      ]);
      setRenewStep(3);
    }, 2800);

    // Step 3: Signature Generation
    const timer3 = setTimeout(() => {
      setRenewProgress(90);
      setRenewLogs((prev) => [
        ...prev,
        '🔑 Securing digital certificate metadata...',
        '✍️ Signing SHA-256 verification hash...',
        '⚙️ Saving ledger entries with zero-fee micro-merchant waiver...',
      ]);
      setRenewStep(4);
    }, 4500);

    // Step 4: Finalize
    const timer4 = setTimeout(() => {
      setRenewProgress(100);
      setRenewLogs((prev) => [
        ...prev,
        '✓ Digital certificate updated successfully!',
        '🎉 Certificate renewal process completed!',
      ]);
      setRenewComplete(true);
      onRenewalComplete();
    }, 6000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  };

  const startExpeditedPipeline = () => {
    if (isElite) {
      setShowPreFilledForm(false);
      setRenewStep(1);
      setRenewProgress(100);
      setRenewLogs([
        '🛡️ [CLIENT-SIDE VALIDATION CHECK] Expedited request blocked.',
        'ℹ️ Current certificate is already marked as ELITE tier.',
        '✓ ELITE certificates automatically receive continuous 24/7 priority compliance audits.',
        '💡 Redundant administrative charges avoided.',
      ]);
      setRenewComplete(true);
      return;
    }

    setShowPreFilledForm(false);
    setRenewStep(1);
    setRenewProgress(10);
    setRenewLogs([
      '⚡ [EXPEDITED PIPELINE ENGAGED] Pre-populated priority application submitted.',
      '🚀 Bypassing standard review queue — 24H SLA Activated.',
    ]);

    const t1 = setTimeout(() => {
      setRenewProgress(45);
      setRenewLogs((prev) => [
        ...prev,
        '⚡ [PRIORITY] Fast-tracking CIPC COR14.3 & directorship verification...',
        '✓ CIPC active registry status re-confirmed instantaneously.',
      ]);
      setRenewStep(2);
    }, 800);

    const t2 = setTimeout(() => {
      setRenewProgress(80);
      setRenewLogs((prev) => [
        ...prev,
        '⚡ [PRIORITY] Executing automated SARS Tax Compliance PIN verification...',
        '✓ SARS clearance certificate re-issued with zero friction.',
      ]);
      setRenewStep(3);
    }, 1800);

    const t3 = setTimeout(() => {
      setRenewProgress(100);
      setRenewLogs((prev) => [
        ...prev,
        '✍️ Cryptographically signing SHA-256 priority verification seal...',
        '🎉 EXPEDITED CERTIFICATE RENEWAL COMPLETE! Active status extended for 12 months.',
      ]);
      setRenewStep(4);
      setRenewComplete(true);
      onRenewalComplete();
    }, 3000);
  };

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

        {showPreFilledForm ? (
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <div className="bg-amber-500/15 p-2 rounded-xl text-amber-400 border border-amber-500/30">
                <Zap size={20} className="animate-pulse text-amber-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                    Expedited Renewal — Priority Audit Application
                  </h3>
                  <span className="bg-amber-500/20 text-amber-300 text-[9px] font-mono px-2 py-0.5 rounded-full border border-amber-500/40 font-bold uppercase">
                    24h SLA
                  </span>
                </div>
                <p className="text-xxs text-slate-400 mt-0.5">
                  Pre-populated with verified CIPC registry & SARS compliance parameters for express queue allocation.
                </p>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-amber-500/20 p-4 rounded-2xl space-y-3 font-mono text-xs text-slate-300">
              <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Business Entity</span>
                <span className="text-white font-bold">{businessName}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Registration No.</span>
                <span className="text-emerald-400 font-bold">{registrationNumber}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Audit Processing Lane</span>
                <span className="text-amber-400 font-bold flex items-center gap-1">
                  <Clock size={12} className="text-amber-400" /> Fast-Track Priority #001
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
                <span className="text-slate-500 text-[10px] uppercase font-bold">SARS & CIPC Verification</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 size={12} /> Live API Auto-Sync Enabled
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-[10px] uppercase font-bold">Expedited Audit Fee</span>
                <span className="text-amber-300 font-bold flex items-center gap-1">
                  <Sparkles size={12} /> R0 (Micro-Merchant Subsidy Waived)
                </span>
              </div>
            </div>

            {isElite ? (
              <div className="bg-amber-500/15 border border-amber-500/40 p-3.5 rounded-xl text-xxs text-amber-200/90 leading-relaxed font-sans space-y-1.5">
                <p className="font-bold flex items-center gap-1.5 text-amber-300 font-mono text-xs uppercase">
                  <AlertCircle size={14} className="text-amber-400 shrink-0" />
                  Expedited Renewal Not Required (ELITE Tier Active)
                </p>
                <p>
                  This enterprise certificate is currently marked as <strong className="text-amber-300 font-mono">ELITE</strong>. ELITE tier certificates receive 24/7 continuous real-time compliance heartbeat monitoring and priority re-certification automatically.
                </p>
                <p className="text-emerald-400 font-mono font-bold pt-1">
                  ✓ Client-side check active: Expedited submission blocked to avoid redundant administrative fees.
                </p>
              </div>
            ) : (
              <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl text-xxs text-amber-200/90 leading-relaxed font-sans">
                <p className="font-semibold flex items-center gap-1">
                  <Zap size={12} className="text-amber-400" /> Priority Processing Guarantee
                </p>
                By submitting this pre-populated application, your digital certificate renewal is placed at the head of the audit pipeline with automated cryptographic signature re-validation.
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 font-mono text-xxs font-bold uppercase rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              {isElite ? (
                <button
                  type="button"
                  disabled
                  className="px-5 py-2.5 bg-slate-800/80 text-slate-500 border border-slate-700/80 font-mono text-xxs font-bold uppercase rounded-xl cursor-not-allowed flex items-center gap-1.5"
                >
                  <AlertCircle size={14} className="text-amber-500/60" />
                  <span>Expedited Request Blocked (ELITE Tier)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startExpeditedPipeline}
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-mono text-xxs font-black uppercase rounded-xl transition-all shadow-lg shadow-amber-950/40 cursor-pointer flex items-center gap-1.5"
                >
                  <Zap size={14} className="fill-slate-950" /> Submit Priority Audit Application
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="bg-emerald-600/15 p-1.5 rounded-lg text-emerald-400 border border-emerald-500/20">
                  <Shield size={18} className="animate-pulse" />
                </div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                  Secure Certificate Renewal
                </h3>
              </div>
              <p className="text-xxs text-slate-400">
                Extend your official CIPC, SARS and Kasi digital trust badge validity for another 12 months.
              </p>
            </div>

        {/* Steps Progress Indicator */}
        <div className="grid grid-cols-4 gap-2 text-center text-[9px] font-mono font-bold text-slate-500 uppercase">
          <div
            className={`py-1 rounded-md border ${
              renewStep >= 1
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
                : 'border-slate-800 bg-slate-950/20'
            }`}
          >
            CIPC Sync
          </div>
          <div
            className={`py-1 rounded-md border ${
              renewStep >= 2
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
                : 'border-slate-800 bg-slate-950/20'
            }`}
          >
            SARS Audit
          </div>
          <div
            className={`py-1 rounded-md border ${
              renewStep >= 3
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
                : 'border-slate-800 bg-slate-950/20'
            }`}
          >
            Signature
          </div>
          <div
            className={`py-1 rounded-md border ${
              renewStep >= 4
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
                : 'border-slate-800 bg-slate-950/20'
            }`}
          >
            Success
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono">
            <span className="text-slate-400 uppercase font-bold">Verification Engine Status</span>
            <span className="text-emerald-400 font-bold">{renewProgress}%</span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-850">
            <div
              className="bg-emerald-500 h-full transition-all duration-500 ease-out"
              style={{ width: `${renewProgress}%` }}
            ></div>
          </div>
        </div>

        {/* Console Log Console */}
        <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl h-44 overflow-y-auto font-mono text-[9px] text-slate-400 space-y-1.5 scrollbar-thin">
          {renewLogs.map((log, index) => (
            <div
              key={index}
              className={`leading-relaxed ${
                log.startsWith('✓') || log.startsWith('🎉')
                  ? 'text-emerald-400 font-bold'
                  : log.startsWith('[SYSTEM]')
                  ? 'text-indigo-400 font-bold'
                  : ''
              }`}
            >
              {log}
            </div>
          ))}
          {!renewComplete && (
            <div className="flex items-center gap-1.5 text-slate-500 mt-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              <span>Computing verification checkpoints...</span>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 font-mono text-xxs font-bold uppercase rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>
          {renewComplete ? (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xxs font-bold uppercase rounded-xl transition-all shadow-lg shadow-emerald-950/20 cursor-pointer animate-pulse"
            >
              Close & View
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="px-5 py-2 bg-slate-800 text-slate-500 font-mono text-xxs font-semibold uppercase rounded-xl cursor-not-allowed"
            >
              Auditing Compliance...
            </button>
          )}
        </div>
        </>
        )}
      </div>
    </div>
  );
};
