// src/components/verification/BankStatementUpload.tsx
import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Shield,
  FileText,
  TrendingUp,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

interface BankStatementData {
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  statementPeriod: string;
  monthlyTurnovers: number[];
  avgMonthlyTurnover: number;
  transactionCount: number;
  accountType: 'cheque' | 'savings' | 'business' | 'unknown';
  confidence: number;
}

interface VerificationRecord {
  id: string;
  bank_name: string;
  account_number_last4: string;
  account_holder_name: string;
  statement_period: string;
  monthly_turnovers: number[];
  avg_monthly_turnover: number;
  transaction_count: number;
  account_type: string;
  ai_confidence: number;
  fraud_score: number;
  fraud_indicators: any[];
  name_match: boolean;
  name_match_score: number;
  status: 'pending' | 'processing' | 'ai_review' | 'verified' | 'rejected' | 'expired';
  verified_at?: string;
  created_at: string;
}

interface BankStatementUploadProps {
  businessId?: string;
  onVerificationComplete?: () => void;
}

// businessId is no longer sent anywhere real -- the backend resolves the
// caller's own business from their auth token (getOrCreateOwnBusiness),
// which is also safer: a client-supplied businessId could never be
// trusted anyway. Kept as an accepted-but-unused prop for now so existing
// callers don't need updating.
export function BankStatementUpload({ onVerificationComplete }: BankStatementUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [history, setHistory] = useState<VerificationRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [activeTab, setActiveTab] = useState<'upload' | 'history'>('upload');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any | null>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await fetch('/api/verification/bank-statement/status');
      const data = await response.json();
      if (data.success) {
        setHistory(data.status || []);
      }
    } catch (error) {
      console.error('Failed to fetch statement history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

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
      const droppedFile = e.dataTransfer.files[0];
      const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (validTypes.includes(droppedFile.type)) {
        setFile(droppedFile);
        setErrorMsg(null);
      } else {
        setErrorMsg('Invalid file format. Please upload a PDF, PNG, or JPG bank statement.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setErrorMsg(null);
      setSuccessResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setErrorMsg(null);
    setSuccessResult(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Data = reader.result as string;

        const response = await fetch('/api/verification/bank-statement/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file: base64Data,
            fileName: file.name,
            mimeType: file.type
          })
        });

        const data = await response.json();

        if (data.success) {
          setSuccessResult(data);
          setFile(null);
          fetchHistory();
          if (onVerificationComplete) {
            onVerificationComplete();
          }
        } else {
          setErrorMsg(data.message || 'Verification failed. Please ensure statement is clear.');
        }
      };
      reader.onerror = () => {
        setErrorMsg('Failed to read document file.');
      };
    } catch (error: any) {
      setErrorMsg(error.message || 'An error occurred during verification.');
    } finally {
      setUploading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-slate-900 text-slate-400 border-slate-800',
      processing: 'bg-blue-950/40 text-blue-400 border-blue-900 animate-pulse',
      ai_review: 'bg-amber-950/40 text-amber-500 border-amber-900',
      verified: 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60',
      rejected: 'bg-rose-950/40 text-rose-500 border-rose-900/60',
      expired: 'bg-slate-900 text-slate-400 border-slate-800'
    };

    const labels = {
      pending: 'Pending',
      processing: 'Processing',
      ai_review: 'Under AI Review',
      verified: 'Verified ✓',
      rejected: 'Flagged / Review',
      expired: 'Expired'
    };

    return (
      <span className={`px-2 py-0.5 text-[10px] font-mono border rounded-full ${styles[status as keyof typeof styles] || styles.pending}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Tab Selectors */}
      <div className="flex border-b border-slate-900">
        <button
          onClick={() => setActiveTab('upload')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'upload'
              ? 'border-indigo-500 text-slate-100'
              : 'border-transparent text-slate-400 hover:text-slate-100'
          }`}
        >
          Verify Bank Statement
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-indigo-500 text-slate-100'
              : 'border-transparent text-slate-400 hover:text-slate-100'
          }`}
        >
          Statement History ({history.length})
        </button>
      </div>

      {activeTab === 'upload' ? (
        <div className="space-y-6">
          {/* Main Upload Box */}
          <Card className="p-6 bg-slate-950 border-slate-900 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 text-indigo-400/20 pointer-events-none">
              <Shield className="w-24 h-24 stroke-1" />
            </div>

            <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2 uppercase tracking-wide">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Bank Statement Upload
            </h3>
            <p className="text-xxs text-slate-400 mt-1 max-w-xl">
              Upload a 3-month bank statement (PDF or clear image). It's queued for manual review --
              SMME411 has no automated statement parsing, so nothing is extracted or verified instantly.
            </p>

            {/* Drag & Drop Area */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`mt-6 border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center text-center cursor-pointer ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-950/10'
                  : 'border-slate-800 bg-slate-900/10 hover:border-slate-700 hover:bg-slate-900/20'
              }`}
              onClick={() => document.getElementById('file-upload-stmt')?.click()}
            >
              <input
                id="file-upload-stmt"
                type="file"
                className="hidden"
                accept="application/pdf,image/png,image/jpeg,image/jpg"
                onChange={handleFileChange}
              />

              {file ? (
                <div className="space-y-3">
                  <FileCheck className="w-10 h-10 text-emerald-400 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-slate-100 max-w-xs truncate mx-auto">{file.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <Upload className="w-10 h-10 text-slate-500 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-slate-100">Drag & drop your bank statement here</p>
                    <p className="text-[10px] text-slate-400 mt-1">or click to browse your local device</p>
                  </div>
                  <p className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">PDF, JPG, PNG up to 10MB</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {file && (
              <div className="mt-4 flex items-center justify-end gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-slate-800 text-slate-400"
                  onClick={() => setFile(null)}
                  disabled={uploading}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5"
                  onClick={handleUpload}
                  disabled={uploading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                      Submitting Statement...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 mr-2" />
                      Submit for Review
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="mt-4 p-3 bg-rose-950/20 border border-rose-900/50 rounded-lg flex items-start gap-2 text-rose-400 text-xxs">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold uppercase tracking-wider block">Verification Halted</span>
                  {errorMsg}
                </div>
              </div>
            )}
          </Card>

          {/* Success / Result Panel -- used to fabricate "extracted"
              figures (a fake bank name, a fake account holder "Sipho
              Khumalo", a fake R24,500 average turnover) and an unconditional
              "Document Fraud Check: Passed (0% Risk)" / "Name validated
              against CIPC registration" / "Watermark and digital signature
              checks validated" checklist for every upload, regardless of
              what was actually uploaded. SMME411 does no real statement
              parsing, fraud scoring, or watermark/signature checking, so
              this now only confirms what's actually true: the file was
              received and is queued for a human to review. */}
          {successResult && (
            <Card className="p-6 bg-slate-900/40 border-slate-900 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <div>
                  <h4 className="text-xs font-black uppercase text-slate-100 tracking-wider">Received -- Queued for Manual Review</h4>
                  <p className="text-[10px] text-slate-400">No automated parsing or fraud scoring was performed. A reviewer will confirm your turnover and account details against the actual statement.</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {loadingHistory ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
              <span className="mt-2 text-xxs font-mono uppercase tracking-wider text-slate-500">Retrieving statement logs...</span>
            </div>
          ) : history.length === 0 ? (
            <Card className="p-12 text-center border-slate-900 bg-slate-950/40">
              <FileText className="w-10 h-10 text-slate-700 mx-auto" />
              <h4 className="text-xs font-black text-slate-400 mt-4 uppercase tracking-wider">No Statements Found</h4>
              <p className="text-xxs text-slate-500 mt-1">Upload your first bank statement to have it queued for manual compliance review.</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {history.map((record: any) => (
                <Card key={record.id} className="p-5 bg-slate-950 border-slate-900 hover:border-slate-800 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-100">{record.metadata?.fileName || 'Bank Statement'}</span>
                        {getStatusBadge(record.status)}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xxs text-slate-500 font-mono mt-0.5">
                        <span>SUBMITTED: {new Date(record.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
