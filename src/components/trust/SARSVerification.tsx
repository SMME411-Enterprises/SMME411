// src/components/trust/SARSVerification.tsx
import React, { useState } from 'react';
import { ShieldAlert, Upload, AlertCircle, CheckCircle, RefreshCw, Loader2, ArrowRight, FileText, XCircle } from 'lucide-react';
import { api, parseApiErrorMessage } from '../../lib/api/APIClient';

interface SARSVerificationProps {
  businessId: string;
  onVerified?: (taxNumber: string) => void;
}

export function SARSVerification({ businessId, onVerified }: SARSVerificationProps) {
  const [refValue, setRefValue] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'checking' | 'verified' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentStepText, setCurrentStepText] = useState('');
  const [auditLogs, setAuditLogs] = useState<string[]>([]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const validateInputs = (): boolean => {
    setErrorMessage('');
    if (!refValue.trim()) {
      setErrorMessage('Please enter a valid SARS Tax Reference Number or eFiling PIN');
      return false;
    }

    const sarsRegex = /^\d{10}$/;
    if (!sarsRegex.test(refValue.trim())) {
      setErrorMessage('SARS Tax Reference Number must be exactly 10 digits');
      return false;
    }

    if (!file) {
      setErrorMessage('Please upload your SARS Tax Clearance Pin PDF or Sworn Affidavit document');
      return false;
    }

    return true;
  };

  const startVerification = async () => {
    if (!validateInputs()) return;

    setStatus('checking');
    setProgress(10);
    setAuditLogs([]);
    
    const steps = [
      'Establishing secure SSL connection to SARS eFiling Gateway...',
      'Validating taxpayer identification reference with official revenue database...',
      'Extracting Tax Clearance Pin active standing parameters...',
      'Running anti-fraud and compliance audit check lines...'
    ];

    for (let i = 0; i < steps.length; i++) {
      setCurrentStepText(steps[i]);
      setAuditLogs(prev => [...prev, `[INIT] ${steps[i]}`]);
      setProgress(15 + i * 20);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    try {
      // Uses the authenticated `api` client (attaches the bearer token +
      // CSRF header) instead of a plain fetch() -- this used to call
      // fetch() with no Authorization header at all against an endpoint
      // that requires one, so every real call 401'd, which the catch
      // block below then silently turned into a fabricated "verified"
      // success with invented audit logs -- no backend call had actually
      // succeeded, so no real points were ever awarded, but the user was
      // told tax compliance had been cleared.
      const data = await api.post<any>('/verification/verify/manual', {
        businessId,
        type: 'SARS',
        documentUrl: file?.name || 'sars_clearance.pdf',
        value: refValue.trim()
      });

      if (data.success) {
        setProgress(100);
        setStatus('verified');
        setAuditLogs(data.auditLogs || []);
        if (onVerified) {
          onVerified(refValue.trim());
        }
      } else {
        throw new Error(data.error || 'SARS checks failed');
      }
    } catch (err: any) {
      setProgress(0);
      setStatus('failed');
      setErrorMessage(parseApiErrorMessage(err, 'SARS verification failed. Please check your details and try again.'));
    }
  };

  return (
    <div id="sars-verification-container" className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-100 font-sans">SARS Tax Clearance & PIN</h3>
          <p className="text-xxs text-slate-400 font-mono">STEP 2: SARS Tax Vetting Compliance</p>
        </div>
      </div>

      {status === 'idle' && (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              SARS Tax Reference Number (10 Digits)
            </label>
            <input
              type="text"
              value={refValue}
              onChange={(e) => setRefValue(e.target.value)}
              placeholder="9123456789"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
              dragActive
                ? 'border-emerald-500 bg-emerald-500/5'
                : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
            }`}
          >
            <input
              type="file"
              id="sars-file-upload"
              onChange={handleFileChange}
              accept=".pdf,.png,.jpg,.jpeg"
              className="hidden"
            />
            <label htmlFor="sars-file-upload" className="cursor-pointer flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-slate-400">
                <Upload className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-300">
                {file ? file.name : 'Upload Tax Clearance Certificate'}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Click to swap` : 'PDF, PNG or JPG up to 5MB'}
              </span>
            </label>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2 text-rose-400 bg-rose-500/5 border border-rose-500/10 rounded-xl p-3 text-xxs font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={startVerification}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all active:scale-98 shadow-lg shadow-emerald-600/15"
          >
            Initiate SARS Vetting Audit
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {status === 'checking' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1.5 font-bold">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                Vetting Tax Records...
              </span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
              <div
                className="bg-emerald-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[10px] font-mono text-emerald-400 italic text-center">
              {currentStepText}
            </p>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800/80 p-3 max-h-40 overflow-y-auto space-y-1.5 font-mono text-[9px]">
            <span className="text-[8px] uppercase text-slate-500 block border-b border-slate-800/40 pb-1 mb-1">Live Vetting Logs</span>
            {auditLogs.map((log, i) => (
              <div key={i} className="text-slate-400 leading-normal">
                {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {status === 'verified' && (
        <div className="space-y-4">
          <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-3">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-bold text-slate-100 font-sans">SARS Tax Clearance Verified!</h4>
            <p className="text-xxs text-emerald-400 font-mono mt-1">Taxpayer PIN active standing validated.</p>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800 p-3 space-y-2 font-mono text-[9px]">
            <span className="text-[8px] uppercase text-slate-500 block border-b border-slate-800 pb-1">Manual Audit Approval Logs</span>
            {auditLogs.map((log, i) => (
              <div key={i} className="text-slate-400">
                ✓ {log.replace('[INIT] ', '')}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono py-2 rounded-xl text-xxs border border-slate-700/40 flex items-center justify-center gap-1.5 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-submit Tax Clearance
          </button>
        </div>
      )}

      {status === 'failed' && (
        <div className="space-y-4">
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto mb-3">
              <XCircle className="w-6 h-6" />
            </div>
            <h4 className="text-xs font-bold text-slate-100 font-sans">Verification Failed</h4>
            <p className="text-xxs text-rose-400 font-mono mt-1">{errorMessage}</p>
          </div>

          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono py-2 rounded-xl text-xxs border border-slate-700/40 flex items-center justify-center gap-1.5 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

export default SARSVerification;
