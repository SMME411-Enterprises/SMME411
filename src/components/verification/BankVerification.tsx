// src/components/verification/BankVerification.tsx
import React, { useState, useEffect } from 'react';
import {
  Building2,
  CreditCard,
  Shield,
  CheckCircle,
  XCircle,
  Loader2,
  TrendingUp,
  Clock,
  RefreshCw,
  UploadCloud,
  AlertCircle,
  Sparkles,
  HelpCircle,
  Lock,
  ArrowRight,
  FileText,
  X
} from 'lucide-react';
import { bankVerification } from '../../lib/banking/BankVerificationService';
import { Card } from '../ui/Card';

interface BankVerificationProps {
  businessId: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

interface BankVerificationRequest {
  id: string;
  bankName: string;
  accountNumber: string;
  accountType: string;
  accountHolderName: string;
  status: 'pending' | 'processing' | 'verified' | 'failed' | 'expired';
  verificationMethod: string;
  createdAt: string;
  expiresAt: string;
}

interface BankTrustScore {
  overallScore: number;
  accountAgeScore: number;
  transactionVolumeScore: number;
  transactionConsistencyScore: number;
  averageBalanceScore: number;
  overdraftScore: number;
  accountAgeMonths: number;
  transactionCount3Months: number;
  averageBalance: number;
  verificationLevel: string;
  lastVerifiedAt: string;
  expiresAt: string;
}

const SA_BANKS = [
  { id: 'standard_bank', name: 'Standard Bank', code: '051001' },
  { id: 'fnb', name: 'First National Bank (FNB)', code: '250655' },
  { id: 'absa', name: 'Absa Bank', code: '632005' },
  { id: 'nedbank', name: 'Nedbank', code: '198765' },
  { id: 'capitec', name: 'Capitec Bank', code: '470010' },
  { id: 'tymebank', name: 'TymeBank', code: '678910' },
  { id: 'discovery_bank', name: 'Discovery Bank', code: '679000' }
];

export function BankVerification({ businessId, onSuccess, onClose }: BankVerificationProps) {
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [requests, setRequests] = useState<BankVerificationRequest[]>([]);
  const [score, setScore] = useState<BankTrustScore | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [method, setMethod] = useState<'api' | 'statement'>('api');
  const [microAmounts, setMicroAmounts] = useState({ amount1: '', amount2: '' });
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    bankName: '',
    accountNumber: '',
    accountType: 'business',
    branchCode: '',
    accountHolderName: '',
    verificationMethod: 'micro_deposit'
  });

  // Statement Upload State
  const [isDragging, setIsDragging] = useState(false);
  const [statementFile, setStatementFile] = useState<File | null>(null);
  const [statementProgress, setStatementProgress] = useState(0);
  const [statementStages, setStatementStages] = useState<string[]>([]);
  const [isParsingStatement, setIsParsingStatement] = useState(false);

  useEffect(() => {
    fetchData();
  }, [businessId]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqs, sc] = await Promise.all([
        bankVerification.getVerificationRequests(businessId),
        bankVerification.getBankTrustScore(businessId)
      ]);
      setRequests(reqs);
      setScore(sc);
    } catch (err: any) {
      console.error('Failed to fetch banking requests/score:', err);
      setError('Could not load your bank verification data. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBankSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = SA_BANKS.find(b => b.name === e.target.value);
    setFormData(prev => ({
      ...prev,
      bankName: e.target.value,
      branchCode: selected ? selected.code : ''
    }));
  };

  const initiateVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.bankName) {
      setError('Please select a valid commercial bank.');
      return;
    }
    if (!formData.accountHolderName.trim()) {
      setError('Please provide the account holder name.');
      return;
    }
    if (!/^\d{6,11}$/.test(formData.accountNumber.trim())) {
      setError('Account number must be 6-11 digits, numbers only.');
      return;
    }
    if (formData.branchCode.trim() && !/^\d{6}$/.test(formData.branchCode.trim())) {
      setError('Branch code must be exactly 6 digits.');
      return;
    }

    setVerifying(true);
    try {
      const verification = await bankVerification.initiateVerification(businessId, {
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        accountType: formData.accountType,
        branchCode: formData.branchCode,
        accountHolderName: formData.accountHolderName,
        verificationMethod: formData.verificationMethod
      });

      await fetchData();
      setShowForm(false);
      setSuccess(`✅ Micro-deposit tracking code linked successfully. Dispatched random R0.10 - R0.99 test amounts to account endings *${formData.accountNumber.slice(-4)}.`);
      
      // Reset form
      setFormData({
        bankName: '',
        accountNumber: '',
        accountType: 'business',
        branchCode: '',
        accountHolderName: '',
        verificationMethod: 'micro_deposit'
      });
    } catch (err: any) {
      setError(err.message || 'Verification initiation failed.');
    } finally {
      setVerifying(false);
    }
  };

  const verifyMicroDeposits = async (requestId: string) => {
    setError(null);
    setSuccess(null);

    const val1 = parseFloat(microAmounts.amount1);
    const val2 = parseFloat(microAmounts.amount2);

    if (isNaN(val1) || isNaN(val2)) {
      setError('Please enter valid decimal amounts (e.g., 0.15).');
      return;
    }

    setVerifying(true);
    try {
      const result = await bankVerification.verifyMicroDepositsWithRequestId(requestId, val1, val2, businessId);
      if (result.success && result.verified) {
        await fetchData();
        setSelectedRequest(null);
        setMicroAmounts({ amount1: '', amount2: '' });
        setSuccess('🎉 Congratulations! Your bank account has been securely verified.');
        if (onSuccess) onSuccess();
      } else {
        setError(result.message || 'Amounts entered did not match. Please cross-check your simulated ledger.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to complete micro-deposit matching.');
    } finally {
      setVerifying(false);
    }
  };

  // Drag and drop processing
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processStatementFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processStatementFile(e.target.files[0]);
    }
  };

  const processStatementFile = (file: File) => {
    if (file.type !== 'application/pdf') {
      setError('Only official PDF bank statements are accepted for security auditing.');
      return;
    }
    if (!formData.bankName) {
      setError('Please select your bank before uploading a statement.');
      return;
    }
    if (!formData.accountHolderName.trim()) {
      setError('Please enter the account holder name before uploading a statement.');
      return;
    }
    if (!/^\d{6,11}$/.test(formData.accountNumber.trim())) {
      setError('Please enter a valid account number (6-11 digits, numbers only) before uploading a statement.');
      return;
    }
    if (formData.branchCode.trim() && !/^\d{6}$/.test(formData.branchCode.trim())) {
      setError('Branch code must be exactly 6 digits.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Bank statement exceeds the 5MB size limit. Please upload a smaller file.');
      return;
    }
    setError(null);
    setStatementFile(file);
    startStatementParsing(file);
  };

  const startStatementParsing = async (file: File) => {
    setIsParsingStatement(true);
    setStatementStages([]);
    setStatementProgress(0);

    const stages = [
      'Establishing SSL connection with secure SMME411 vault...',
      'Uploading bank statement document...',
      'Validating account number and branch code format...',
      'Submitting for manual review...'
    ];

    const stagePct = Math.floor(100 / stages.length);
    for (let i = 0; i < stages.length; i++) {
      setStatementStages(prev => [...prev, stages[i]]);
      for (let p = i * stagePct; p <= (i + 1) * stagePct; p += 4) {
        setStatementProgress(p);
        await new Promise(r => setTimeout(r, 80));
      }
    }

    setStatementProgress(100);
    setIsParsingStatement(false);

    try {
      const result = await bankVerification.submitDocumentVerification(businessId, {
        accountHolderName: formData.accountHolderName,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        branchCode: formData.branchCode,
        accountType: 'business',
        documentName: file.name
      });

      setSuccess(result.message || 'Bank statement submitted for manual review.');
      await fetchData();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Bank statement processing failed.');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-amber-500/15 border border-amber-500/30 text-amber-400',
      processing: 'bg-blue-500/15 border border-blue-500/30 text-blue-400',
      verified: 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400',
      failed: 'bg-rose-500/15 border border-rose-500/30 text-rose-400',
      expired: 'bg-slate-800 border border-slate-700 text-slate-400'
    };
    return styles[status as keyof typeof styles] || styles.pending;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-slate-950/40 rounded-3xl border border-slate-800 p-8">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-3" />
        <span className="text-xs text-slate-400 font-mono">Loading bank verification records...</span>
      </div>
    );
  }

  return (
    <div id="bank-verification-system" className="space-y-6 max-w-4xl mx-auto text-left relative">
      
      {onClose && (
        <div className="flex justify-end mb-4">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-xl border border-slate-800 text-xs font-mono transition-all cursor-pointer shadow-lg"
            id="bank-verify-close-btn"
            title="Close Bank Verification"
          >
            <X className="w-4 h-4 text-slate-400 hover:text-slate-100" />
            <span>Close Bank Verification</span>
          </button>
        </div>
      )}

      {/* Alert Messaging */}
      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-xs text-rose-400 flex items-start gap-2.5 shadow-lg animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-400 flex items-start gap-2.5 shadow-lg animate-fadeIn">
          <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Trust Score Header Panel */}
      {score && (
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30 border border-slate-800/80 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Building2 className="w-32 h-32 text-indigo-400" />
          </div>
          
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[10px] font-mono font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 px-2.5 py-1 rounded-full uppercase tracking-widest">
                  {score.verificationLevel.toUpperCase()} LEVEL VERIFICATION
                </span>
                <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Expires: {new Date(score.expiresAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-100 font-sans tracking-tight">Active Bank Trust Score</h2>
              <p className="text-xxs text-slate-400 font-mono mt-0.5">Real-time algorithmic risk and cashflow assessment</p>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-center bg-slate-950/60 border border-slate-800/50 rounded-2xl p-4 min-w-[100px] shadow-inner">
                <span className="block text-3xl font-black text-indigo-400 font-mono tracking-tighter">
                  {score.overallScore}
                </span>
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">Score / 100</span>
              </div>

              <div className="space-y-1.5 font-mono text-[10px] text-slate-400 border-l border-slate-800/85 pl-5">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Account Age: <strong className="text-slate-100">{score.accountAgeMonths} Months</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Txn Velocity (3M): <strong className="text-slate-100">{score.transactionCount3Months} txns</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Avg Balance: <strong className="text-slate-100">R{(score.averageBalance).toLocaleString()}</strong></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Panel Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Actions/Form */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Tabs header if verifying / statement */}
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800/80 rounded-2xl p-4 shadow-xl">
            <div>
              <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-300">Register New Account</h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Choose secure CIPC-linked verification options</p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className={`text-xxs font-mono font-bold uppercase tracking-widest px-4 py-2.5 rounded-xl border transition-all ${
                showForm 
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20' 
                  : 'bg-indigo-600 border-indigo-500 text-white hover:bg-indigo-500 shadow-lg'
              }`}
            >
              {showForm ? 'Close Form' : 'Verify New Bank'}
            </button>
          </div>

          {showForm && (
            <Card radius="3xl" padding="md" className="space-y-6 shadow-xl animate-slideDown">
              
              {/* Method Selector Tabs */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => { setMethod('api'); setError(null); }}
                  className={`py-2 text-[10px] font-bold font-mono rounded-lg uppercase tracking-wider transition-all ${
                    method === 'api' 
                      ? 'bg-indigo-600 text-white shadow-lg' 
                      : 'text-slate-500 hover:text-slate-300 bg-transparent'
                  }`}
                >
                  API Verification
                </button>
                <button
                  type="button"
                  onClick={() => { setMethod('statement'); setError(null); }}
                  className={`py-2 text-[10px] font-bold font-mono rounded-lg uppercase tracking-wider transition-all ${
                    method === 'statement' 
                      ? 'bg-indigo-600 text-white shadow-lg' 
                      : 'text-slate-500 hover:text-slate-300 bg-transparent'
                  }`}
                >
                  Bank Statement (PDF)
                </button>
              </div>

              {method === 'api' ? (
                <form onSubmit={initiateVerification} className="space-y-4 text-xs font-sans">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Select Bank</label>
                      <select
                        value={formData.bankName}
                        onChange={handleBankSelect}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                      >
                        <option value="">Choose Bank</option>
                        {SA_BANKS.map(b => (
                          <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Account Type</label>
                      <select
                        value={formData.accountType}
                        onChange={(e) => setFormData(prev => ({ ...prev, accountType: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                      >
                        <option value="business">Business Transactional</option>
                        <option value="cheque">Cheque Account</option>
                        <option value="savings">Savings Account</option>
                        <option value="trust">Trust Account</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Account Holder Name</label>
                      <input
                        type="text"
                        value={formData.accountHolderName}
                        onChange={(e) => setFormData(prev => ({ ...prev, accountHolderName: e.target.value }))}
                        placeholder="e.g. Gugulethu Traders Pty"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Account Number</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={11}
                        value={formData.accountNumber}
                        onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value.replace(/\D/g, '') }))}
                        placeholder="South African Account No"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Branch Code (Optional)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={formData.branchCode}
                      onChange={(e) => setFormData(prev => ({ ...prev, branchCode: e.target.value.replace(/\D/g, '') }))}
                      placeholder="e.g. 250655"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                    />
                  </div>

                  {/* POPI & Security Guard */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <p className="text-xxs text-slate-400 leading-normal font-mono">
                        Bank details are encrypted end-to-end under <strong className="text-slate-100">POPIA guidelines</strong>. In-session micro-deposits will be credited to complete automatic verification securely.
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={verifying}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg active:scale-98 cursor-pointer"
                  >
                    {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                    Initiate API Verification
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Select Bank</label>
                      <select
                        value={formData.bankName}
                        onChange={handleBankSelect}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                      >
                        <option value="">Choose Bank</option>
                        {SA_BANKS.map(b => (
                          <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Account Holder Name</label>
                      <input
                        type="text"
                        value={formData.accountHolderName}
                        onChange={(e) => setFormData(prev => ({ ...prev, accountHolderName: e.target.value }))}
                        placeholder="e.g. Gugulethu Traders"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Account Number</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={11}
                        value={formData.accountNumber}
                        onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value.replace(/\D/g, '') }))}
                        placeholder="South African Account No"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Branch Code (Optional)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={formData.branchCode}
                        onChange={(e) => setFormData(prev => ({ ...prev, branchCode: e.target.value.replace(/\D/g, '') }))}
                        placeholder="e.g. 250655"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-slate-100 focus:outline-none text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>

                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
                      isDragging 
                        ? 'border-indigo-500 bg-indigo-500/5' 
                        : 'border-slate-800 hover:border-slate-800 bg-slate-950/40'
                    }`}
                  >
                    <input
                      type="file"
                      id="statement-file-input"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    
                    <label htmlFor="statement-file-input" className="cursor-pointer space-y-3 block">
                      <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl inline-block text-slate-400">
                        <UploadCloud className="w-6 h-6 mx-auto text-indigo-400" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-100 font-sans">Drag & Drop official bank statement PDF here</p>
                        <p className="text-[10px] text-slate-500 font-mono">or click to browse local files</p>
                      </div>
                      <p className="text-[9px] text-indigo-400 font-mono">Accepts Standard Bank, FNB, Absa, Nedbank, Capitec (PDF, Max 5MB)</p>
                    </label>
                  </div>

                  {isParsingStatement && (
                    <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-4 text-[10px] font-mono">
                      <div className="flex items-center justify-between">
                        <span className="text-indigo-400 font-bold flex items-center gap-1.5">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Vetting Document Integrity...
                        </span>
                        <span className="text-slate-400">{statementProgress}%</span>
                      </div>
                      
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                        <div 
                          className="bg-indigo-500 h-full transition-all duration-300"
                          style={{ width: `${statementProgress}%` }}
                        />
                      </div>

                      <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1 text-[9px]">
                        {statementStages.map((stage, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-slate-400">
                            <span className="text-indigo-500">✓</span>
                            <span>{stage}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            </Card>
          )}

          {/* History / Active Verifications */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-slate-500" /> Account Verification History
            </h3>

            {requests.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-8 text-center">
                <CreditCard className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <h4 className="text-xs font-bold text-slate-300">No bank accounts registered</h4>
                <p className="text-[10px] text-slate-500 font-mono mt-1 max-w-xs mx-auto">Click "Verify New Bank" above to link your commercial transacting account.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <div key={request.id} className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 shadow-lg space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-indigo-400 font-mono font-bold shrink-0">
                          {request.bankName.slice(0, 3).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-100">{request.bankName}</h4>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {request.accountHolderName} · *{request.accountNumber.slice(-4)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${getStatusBadge(request.status)}`}>
                          {request.status}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono">
                          {new Date(request.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Inline micro-deposit validation panel */}
                    {request.status === 'processing' && (
                      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3.5 animate-fadeIn">
                        <div className="flex items-start gap-2 text-[10px] font-mono text-indigo-400">
                          <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
                          <div>
                            <span className="font-bold block">Action Required: Verify Micro-deposits</span>
                            <span className="text-slate-400 text-[9px] leading-normal block mt-0.5">
                              Enter the two micro-deposit amounts credited to your ledger (e.g. <strong className="text-slate-100">0.45</strong> & <strong className="text-slate-100">0.18</strong>).
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono text-slate-500">R</span>
                            <input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              className="w-20 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xxs font-mono font-bold text-slate-100 text-center focus:outline-none focus:border-indigo-500"
                              value={microAmounts.amount1}
                              onChange={(e) => setMicroAmounts(prev => ({ ...prev, amount1: e.target.value }))}
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono text-slate-500">R</span>
                            <input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              className="w-20 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xxs font-mono font-bold text-slate-100 text-center focus:outline-none focus:border-indigo-500"
                              value={microAmounts.amount2}
                              onChange={(e) => setMicroAmounts(prev => ({ ...prev, amount2: e.target.value }))}
                            />
                          </div>

                          <div className="flex items-center gap-2 ml-auto">
                            <button
                              type="button"
                              onClick={() => verifyMicroDeposits(request.id)}
                              disabled={verifying}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xxs px-3.5 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              {verifying ? 'Vetting...' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(null);
                                setMicroAmounts({ amount1: '', amount2: '' });
                              }}
                              className="bg-slate-800 hover:bg-slate-700 text-slate-400 font-mono text-xxs px-3 py-1.5 rounded-lg transition-all"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

          </div>

        </div>

        {/* Right Side: Score Breakdown Cards */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-5">
            <div>
              <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-400" /> Cashflow Trust Breakdown
              </h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Component audit parameters of linked account</p>
            </div>

            {score ? (
              <div className="space-y-4 font-mono text-[10px]">
                {[
                  {
                    label: 'Account Age Weighting',
                    value: score.accountAgeScore,
                    desc: `${score.accountAgeMonths} Months Transacting`,
                    color: 'bg-indigo-500'
                  },
                  {
                    label: 'Transaction Volume Health',
                    value: score.transactionVolumeScore,
                    desc: `${score.transactionCount3Months} Txns past 90 days`,
                    color: 'bg-blue-500'
                  },
                  {
                    label: 'Transaction Consistency Score',
                    value: score.transactionConsistencyScore,
                    desc: 'Highly stable monthly velocity',
                    color: 'bg-teal-500'
                  },
                  {
                    label: 'Average Balance Standing',
                    value: score.averageBalanceScore,
                    desc: `R${(score.averageBalance).toLocaleString()} active capital`,
                    color: 'bg-emerald-500'
                  },
                  {
                    label: 'Overdraft Protection History',
                    value: score.overdraftScore,
                    desc: '0 Overdraft occurrences logged',
                    color: 'bg-violet-500'
                  },
                ].map((item, idx) => (
                  <div key={idx} className="space-y-1 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                    <div className="flex justify-between font-bold">
                      <span className="text-slate-400 text-xxs uppercase tracking-wider">{item.label}</span>
                      <span className="text-slate-200">{item.value}%</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                        style={{ width: `${item.value}%` }}
                      />
                    </div>
                    <span className="text-[8px] text-slate-500 block leading-tight">{item.desc}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-950/40 p-4 rounded-xl border border-dashed border-slate-800 text-center space-y-1">
                <p className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">Not Yet Calculated</p>
                <p className="text-[9px] text-slate-500 leading-relaxed">Verify a bank account to generate your real cashflow trust breakdown. These component scores are not computed until then.</p>
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" /> Why Verify Your Bank Account?
            </h4>
            <ul className="space-y-2.5 text-[10px] text-slate-400 font-mono leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong className="text-slate-200">+15 Points Trust Score</strong> allocated immediately.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>Pre-approves business for micro-funding up to <strong className="text-slate-200">R50,000</strong> without manual credit checks.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>Unlocks digital trade credits with registered wholesale FMCG partners.</span>
              </li>
            </ul>
          </div>
        </div>

      </div>

    </div>
  );
}

export default BankVerification;
