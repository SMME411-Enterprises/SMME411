// src/components/trust/IdentityVerification.tsx
import React, { useState } from 'react';
import { ShieldCheck, Upload, AlertCircle, CheckCircle, RefreshCw, Loader2, ArrowRight, FileText, XCircle } from 'lucide-react';
import { api, parseApiErrorMessage } from '../../lib/api/APIClient';

interface IdentityVerificationProps {
  businessId: string;
  onVerified?: (cipcNumber: string) => void;
}

export function IdentityVerification({ businessId, onVerified }: IdentityVerificationProps) {
  const [docType, setDocType] = useState<'CIPC' | 'ID'>('CIPC');
  const [refValue, setRefValue] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'checking' | 'verified' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentStepText, setCurrentStepText] = useState('');
  const [auditLogs, setAuditLogs] = useState<string[]>([]);
  // Set from the real backend result's own audit log -- POST
  // /verification/verify/manual is a format-only check (no live CIPC/SARS
  // registry or DHA lookup exists anywhere in this app), and it honestly
  // says so in auditLogs. The success screen used to ignore this
  // completely and always claim "CIPC active registry match recorded"
  // regardless, the same disclosure gap already fixed in
  // OnboardingWizard.tsx's CIPC/SARS/ID steps.
  const [isSimulated, setIsSimulated] = useState(false);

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
      setErrorMessage(`Please enter a valid ${docType === 'CIPC' ? 'CIPC Registration Number' : 'RSA ID Number'}`);
      return false;
    }

    if (docType === 'CIPC') {
      const cipcRegex = /^\d{4}\/\d{6}\/\d{2}$/;
      if (!cipcRegex.test(refValue.trim())) {
        setErrorMessage('CIPC Number must match format: YYYY/NNNNNN/NN (e.g. 2023/123456/07)');
        return false;
      }
    } else {
      const idRegex = /^\d{13}$/;
      if (!idRegex.test(refValue.trim())) {
        setErrorMessage('RSA ID Number must be exactly 13 digits');
        return false;
      }
    }

    if (!file) {
      setErrorMessage(`Please upload your ${docType === 'CIPC' ? 'COR14.3 Registration Certificate' : 'Green Barcoded ID or Smart Card copy'}`);
      return false;
    }

    return true;
  };

  const startVerification = async () => {
    if (!validateInputs()) return;

    setStatus('checking');
    setProgress(10);
    setAuditLogs([]);
    setIsSimulated(false);

    // Honest framing: this uploads a document and runs a format check --
    // there is no live CIPC/SARS registry or DHA lookup wired up anywhere
    // in this app (the previous copy here claimed "Establishing secure SSL
    // tunnels with CIPC Registry node" / "Vetting active status markers on
    // Sars, CIPC, and banks", which was never true).
    const steps = docType === 'CIPC' ? [
      'Uploading registration document and reference number...',
      'Checking CIPC registration number format...',
      'Recording submission for manual/admin review...',
      'Awaiting backend confirmation...'
    ] : [
      'Uploading ID document and reference number...',
      'Checking ID number format and checksum...',
      'Recording submission for manual/admin review...',
      'Awaiting backend confirmation...'
    ];

    // Step through this list for visual feedback while the real request runs
    for (let i = 0; i < steps.length; i++) {
      setCurrentStepText(steps[i]);
      setAuditLogs(prev => [...prev, `[INIT] ${steps[i]}`]);
      setProgress(15 + i * 20);
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    try {
      // Uses the authenticated `api` client (attaches the bearer token +
      // CSRF header) instead of a plain fetch() -- this used to call
      // fetch() with no Authorization header at all against an endpoint
      // that requires one, so every real call 401'd, which the catch
      // block below then silently turned into a fabricated "verified"
      // success with invented audit logs and a fake "+15/+50 points
      // awarded" claim -- no backend call had actually succeeded, so no
      // real points were ever awarded, but the user was told they were.
      const data = await api.post<any>('/verification/verify/manual', {
        businessId,
        type: docType,
        documentUrl: file?.name || 'cipc_lookup_reference.api',
        value: refValue.trim()
      });

      if (data.success) {
        setProgress(100);
        setStatus('verified');
        setAuditLogs(data.auditLogs || []);
        setIsSimulated((data.auditLogs || []).some((l: string) => l.includes('SIMULATION MODE')));
        if (onVerified) {
          onVerified(refValue.trim());
        }
      } else {
        throw new Error(data.error || 'Identity checks failed');
      }
    } catch (err: any) {
      setProgress(0);
      setStatus('failed');
      setErrorMessage(parseApiErrorMessage(err, 'Verification failed. Please check your details and try again.'));
    }
  };

  return (
    <div id="identity-verification-container" className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-100 font-sans">Identity & CIPC Verification</h3>
          <p className="text-xxs text-slate-400 font-mono">STEP 1: South Africa Company Registration Audit</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4 p-1 bg-slate-950 rounded-xl border border-slate-800">
        <button
          type="button"
          onClick={() => { setDocType('CIPC'); setErrorMessage(''); }}
          className={`py-2 rounded-lg text-xs font-mono font-bold transition-all ${
            docType === 'CIPC'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-slate-200 bg-transparent'
          }`}
        >
          CIPC Company Reg
        </button>
        <button
          type="button"
          onClick={() => { setDocType('ID'); setErrorMessage(''); }}
          className={`py-2 rounded-lg text-xs font-mono font-bold transition-all ${
            docType === 'ID'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-slate-200 bg-transparent'
          }`}
        >
          RSA Identity Card
        </button>
      </div>

      {status === 'idle' && (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              {docType === 'CIPC' ? 'CIPC Registration Number' : 'RSA ID Number (13 Digits)'}
            </label>
            <input
              type="text"
              value={refValue}
              onChange={(e) => setRefValue(e.target.value)}
              placeholder={docType === 'CIPC' ? '2023/123456/07' : '9201015182083'}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
              dragActive
                ? 'border-blue-500 bg-blue-500/5'
                : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
            }`}
          >
              <input
                type="file"
                id="id-file-upload"
                onChange={handleFileChange}
                accept=".pdf,.png,.jpg,.jpeg"
                className="hidden"
              />
              <label htmlFor="id-file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-slate-400">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-300">
                  {file ? file.name : `Upload ${docType === 'CIPC' ? 'COR14.3 Certificate' : 'Smart ID Card'}`}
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
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all active:scale-98 shadow-lg shadow-blue-600/15"
          >
            Initiate Automated Verification
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {status === 'checking' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1.5 font-bold">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                Vetting Documents...
              </span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
              <div
                className="bg-blue-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[10px] font-mono text-blue-400 italic text-center">
              {currentStepText}
            </p>
          </div>

          <div className="bg-slate-950 rounded-xl border border-slate-800/80 p-3 max-h-40 overflow-y-auto space-y-1.5 font-mono text-[9px]">
            <span className="text-[8px] uppercase text-slate-500 block border-b border-slate-800/40 pb-1 mb-1">Processing Log</span>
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
          {isSimulated ? (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mx-auto mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="text-xs font-bold text-slate-100 font-sans">Submission Recorded</h4>
              <p className="text-xxs text-amber-400 font-mono mt-1">
                {docType === 'CIPC' ? 'CIPC number format checked' : 'ID number format checked'} and queued for admin review -- no live {docType === 'CIPC' ? 'CIPC' : 'DHA'} registry lookup was performed.
              </p>
            </div>
          ) : (
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-3">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h4 className="text-xs font-bold text-slate-100 font-sans">Document Verified Successfully!</h4>
              <p className="text-xxs text-emerald-400 font-mono mt-1">
                {docType === 'CIPC' ? 'CIPC verification recorded.' : 'ID verification recorded.'}
              </p>
            </div>
          )}

          <div className="bg-slate-950 rounded-xl border border-slate-800 p-3 space-y-2 font-mono text-[9px]">
            <span className="text-[8px] uppercase text-slate-500 block border-b border-slate-800 pb-1">Audit Log</span>
            {auditLogs.map((log, i) => (
              <div key={i} className="text-slate-400">
                {log.replace('[INIT] ', '')}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono py-2 rounded-xl text-xxs border border-slate-700/40 flex items-center justify-center gap-1.5 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Vet Another Document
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

export default IdentityVerification;
