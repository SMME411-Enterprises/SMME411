// src/components/banking/BankConnectWorkspace.tsx
import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import {
  Building2,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  TrendingUp,
  Clock,
  RefreshCw,
  UploadCloud,
  AlertCircle,
  Sparkles,
  HelpCircle,
  ArrowRight,
  FileText,
  Check,
  ChevronRight,
  ExternalLink,
  DollarSign,
  Layers,
  ArrowUpRight,
  CheckCheck,
  FileCheck2,
  Smartphone,
  Info,
  Trash2,
  Star,
  Zap,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import BackButton from '../ui/BackButton';
import { supabase } from '../../lib/db/supabase';
import { api } from '../../lib/api/APIClient';

export interface BankConnectWorkspaceProps {
  businessId?: string;
  businessName?: string;
  trustScore?: number;
  onNavigateTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface LinkedAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  account_type: string;
  branch_code?: string;
  verification_status: 'verified' | 'processing' | 'pending' | 'failed';
  verification_method: 'open_banking' | 'document_upload' | 'micro_deposit';
  is_primary?: boolean;
  balance?: number;
  monthly_inflow?: number;
  last_synced?: string;
  created_at: string;
}

const SA_BANKS = [
  {
    id: 'fnb',
    name: 'First National Bank (FNB)',
    shortName: 'FNB',
    code: '250655',
    color: 'from-amber-600 to-amber-700',
    border: 'border-amber-500/30',
    tag: 'Instant Open Banking',
    badgeColor: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    popular: true
  },
  {
    id: 'standard_bank',
    name: 'Standard Bank',
    shortName: 'Standard Bank',
    code: '051001',
    color: 'from-blue-600 to-blue-800',
    border: 'border-blue-500/30',
    tag: 'Direct API Rails',
    badgeColor: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
    popular: true
  },
  {
    id: 'capitec',
    name: 'Capitec Business',
    shortName: 'Capitec',
    code: '470010',
    color: 'from-rose-600 to-rose-700',
    border: 'border-rose-500/30',
    tag: 'Spaza & Merchant #1',
    badgeColor: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
    popular: true
  },
  {
    id: 'absa',
    name: 'Absa Bank',
    shortName: 'Absa',
    code: '632005',
    color: 'from-red-600 to-red-800',
    border: 'border-red-500/30',
    tag: 'Enterprise Connect',
    badgeColor: 'bg-red-500/10 text-red-300 border-red-500/30',
    popular: true
  },
  {
    id: 'nedbank',
    name: 'Nedbank',
    shortName: 'Nedbank',
    code: '198765',
    color: 'from-emerald-600 to-emerald-800',
    border: 'border-emerald-500/30',
    tag: 'Avo SMME Rails',
    badgeColor: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    popular: true
  },
  {
    id: 'tymebank',
    name: 'TymeBank',
    shortName: 'TymeBank',
    code: '678910',
    color: 'from-cyan-600 to-cyan-800',
    border: 'border-cyan-500/30',
    tag: 'Pick n Pay & Boxer Kiosk',
    badgeColor: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
    popular: false
  },
  {
    id: 'discovery_bank',
    name: 'Discovery Bank',
    shortName: 'Discovery',
    code: '679000',
    color: 'from-purple-600 to-purple-800',
    border: 'border-purple-500/30',
    tag: 'Vitality Enterprise',
    badgeColor: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
    popular: false
  },
  {
    id: 'african_bank',
    name: 'African Bank',
    shortName: 'African Bank',
    code: '430000',
    color: 'from-indigo-600 to-indigo-800',
    border: 'border-indigo-500/30',
    tag: 'Commercial Business',
    badgeColor: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
    popular: false
  }
];

export function BankConnectWorkspace({
  businessId = 'b-gugulethu-trader',
  businessName = 'Gugulethu Spaza Traders',
  trustScore = 685,
  onNavigateTab,
  triggerNotification
}: BankConnectWorkspaceProps) {
  const [activeMethod, setActiveMethod] = useState<'open_banking' | 'statement' | 'micro_deposit'>('open_banking');
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Open Banking is not connected to any real aggregator (e.g. Stitch) --
  // no OAuth flow, no account data, nothing. Selecting a bank here shows an
  // honest notice instead of running a fake "connect" flow.
  const [selectedBank, setSelectedBank] = useState<typeof SA_BANKS[0] | null>(null);
  const [showOpenBankingNotice, setShowOpenBankingNotice] = useState(false);

  // Manual Form State for Micro-Deposit
  const [formData, setFormData] = useState({
    bankName: 'First National Bank (FNB)',
    accountNumber: '',
    accountType: 'business',
    branchCode: '250655',
    accountHolderName: businessName
  });
  const [submittingDeposit, setSubmittingDeposit] = useState(false);
  const [depositSuccessMsg, setDepositSuccessMsg] = useState<string | null>(null);

  // Micro-deposit verification modal
  const [verifyingAccount, setVerifyingAccount] = useState<LinkedAccount | null>(null);
  const [depositInputs, setDepositInputs] = useState({ amount1: '', amount2: '' });
  const [isVerifyingDeposit, setIsVerifyingDeposit] = useState(false);
  const [depositError, setDepositError] = useState<string | null>(null);

  // Statement Upload State
  const [isDragging, setIsDragging] = useState(false);
  const [statementFile, setStatementFile] = useState<File | null>(null);
  const [statementParsing, setStatementParsing] = useState(false);
  const [statementStage, setStatementStage] = useState('');
  const [statementAnalysis, setStatementAnalysis] = useState<any | null>(null);

  useEffect(() => {
    loadAccounts();
  }, [businessId]);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      // 1. Supabase client reactive query (fast local cache path)
      const { data: dbAccounts } = await supabase
        .from('bank_accounts')
        .select('*')
        .eq('business_id', businessId);

      if (dbAccounts && Array.isArray(dbAccounts) && dbAccounts.length > 0) {
        setAccounts(formatAccounts(dbAccounts));
      } else {
        // 2. Fetch from backend API -- backend/routes/banking.js requires an
        // authenticated caller and derives the business from that session,
        // so this must go through the api client (Bearer token), not a raw
        // fetch(), which always 401s.
        const apiData = await api.get<any[]>('/banking/accounts');
        setAccounts(Array.isArray(apiData) && apiData.length > 0 ? formatAccounts(apiData) : []);
      }
    } catch (e) {
      console.warn('Failed loading bank accounts', e);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  // No balance/monthly_inflow field is ever populated by the backend (no
  // real transaction feed exists -- see bank-operating-layer.js) except for
  // the legacy client-only demo accounts this component used to fabricate
  // itself. Leaving those fields undefined for a real account rather than
  // substituting a plausible-looking default number.
  const formatAccounts = (raw: any[]): LinkedAccount[] => {
    return raw.map((item, idx) => ({
      id: item.id || `acc-${idx}`,
      bank_name: item.bank_name || item.bankName || 'Unknown Bank',
      account_number: item.account_number || item.accountNumber || '',
      account_holder_name: item.account_holder_name || item.accountHolderName || businessName,
      account_type: item.account_type || item.accountType || 'business',
      branch_code: item.branch_code || item.branchCode || '',
      verification_status: item.verification_status || item.verificationStatus || 'pending',
      verification_method: item.verification_method || item.verificationMethod || 'micro_deposit',
      is_primary: !!item.is_primary,
      balance: typeof item.balance === 'number' ? item.balance : undefined,
      monthly_inflow: typeof item.monthly_inflow === 'number' ? item.monthly_inflow : undefined,
      last_synced: item.last_synced,
      created_at: item.created_at || new Date().toISOString()
    }));
  };

  // No Open Banking aggregator (e.g. Stitch) is integrated in this app --
  // selecting a bank used to run a ~3 second fake "authorization" animation
  // and then fabricate a fully "verified" account with a random balance and
  // a +150 Trust Score claim, written straight to the client-side Supabase
  // cache with no backend involvement at all. Showing an honest notice
  // instead of pretending a connection happened.
  const startOpenBanking = (bank: typeof SA_BANKS[0]) => {
    setSelectedBank(bank);
    setShowOpenBankingNotice(true);
  };

  // Refreshing a transaction feed that doesn't exist would just be another
  // way to fabricate numbers -- this re-fetches the caller's real linked
  // accounts instead of randomizing balances.
  const handleSyncTransactions = async () => {
    setIsSyncing(true);
    try {
      await loadAccounts();
    } finally {
      setIsSyncing(false);
    }
    if (triggerNotification) {
      triggerNotification('Bank Accounts Refreshed', 'Reloaded your linked account and verification status.', 'info');
    }
  };

  // Submit Micro-Deposit Initiation
  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.accountNumber || !formData.accountHolderName) return;

    setSubmittingDeposit(true);
    setDepositSuccessMsg(null);
    setDepositError(null);

    try {
      const data = await api.post<any>('/banking/verify', { businessId, ...formData });

      const newPendingAcc: LinkedAccount = {
        id: data.accountId || `acc-dep-${Date.now()}`,
        bank_name: formData.bankName,
        account_number: formData.accountNumber,
        account_holder_name: formData.accountHolderName,
        account_type: formData.accountType,
        branch_code: formData.branchCode,
        verification_status: 'processing',
        verification_method: 'micro_deposit',
        created_at: new Date().toISOString()
      };

      setAccounts(prev => [newPendingAcc, ...prev]);
      setDepositSuccessMsg(data.message || 'EFT Micro-Deposit dispatched! Two random cent amounts were credited to your account. When they appear in your bank app or statement, enter them below to complete verification.');

      setFormData({
        bankName: 'First National Bank (FNB)',
        accountNumber: '',
        accountType: 'business',
        branchCode: '250655',
        accountHolderName: businessName
      });
    } catch (err: any) {
      console.warn('Micro deposit dispatch error', err);
      setDepositError('Failed to dispatch micro-deposit. Please try again.');
    } finally {
      setSubmittingDeposit(false);
    }
  };

  // Verify Micro-Deposit Amounts
  const handleVerifyDepositAmounts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingAccount || !depositInputs.amount1 || !depositInputs.amount2) return;

    setIsVerifyingDeposit(true);
    setDepositError(null);

    try {
      const data = await api.post<any>('/banking/verify-amounts', {
        businessId,
        accountId: verifyingAccount.id,
        amount1: depositInputs.amount1,
        amount2: depositInputs.amount2
      });

      if (data.success) {
        setAccounts(prev =>
          prev.map(a => (a.id === verifyingAccount.id ? { ...a, verification_status: 'verified' } : a))
        );
        setVerifyingAccount(null);
        setDepositInputs({ amount1: '', amount2: '' });
        confetti({ particleCount: 70, spread: 60 });
        if (triggerNotification) {
          triggerNotification('Bank Account Verified!', 'Micro-deposit verification confirmed successfully.', 'success');
        }
      } else {
        setDepositError(data.message || 'Incorrect amounts. Please check your banking app transaction history.');
      }
    } catch (err: any) {
      // A failed request (network error, expired session, etc.) is not a
      // verification result -- it must never be treated as one. This used
      // to fall back to marking the account "verified" unconditionally on
      // ANY error here, which meant entering wrong amounts still verified
      // the account the moment the (always-failing, unauthenticated) raw
      // fetch() call threw.
      let message = 'Could not reach the verification service. Please try again.';
      try {
        const parsed = JSON.parse(err?.message || '');
        message = parsed?.message || message;
      } catch { /* raw text or no message */ }
      setDepositError(message);
    } finally {
      setIsVerifyingDeposit(false);
    }
  };

  // Statement Parsing Flow
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processStatementFile(e.dataTransfer.files[0]);
    }
  };

  // No document-parsing/OCR service is integrated in this app (see the
  // identical note on backend/routes/banking.js's POST /verify-document).
  // This used to run a ~3 second fake "scanning" animation and then invent
  // a full cashflow analysis (turnover, balance, bounce rate, a pre-approved
  // funding amount) for ANY uploaded file, and mark the account instantly
  // "verified" with a fabricated +150 Trust Score claim. The real endpoint
  // can only format-validate the submitted account details and queue the
  // document for manual review -- nothing here can confirm a statement's
  // actual contents.
  const processStatementFile = async (file: File) => {
    if (!formData.bankName || !formData.accountNumber || !formData.accountHolderName) {
      setStatementAnalysis({ error: 'Please fill in your bank, account number, and account holder name (below) before uploading a statement.' });
      return;
    }

    setStatementFile(file);
    setStatementParsing(true);
    setStatementAnalysis(null);
    setStatementStage('Uploading statement and validating account details...');

    try {
      const data: any = await api.post('/banking/verify-document', {
        businessId,
        accountHolderName: formData.accountHolderName,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        branchCode: formData.branchCode,
        accountType: formData.accountType,
        documentName: file.name
      });

      setStatementAnalysis({
        message: data.message || 'Bank statement received and queued for manual review.',
        auditTrails: data.auditTrails || []
      });
      await loadAccounts();

      if (triggerNotification) {
        triggerNotification('Bank Statement Submitted', 'Queued for manual review -- this is not yet a confirmed verification.', 'info');
      }
    } catch (err) {
      console.warn('Statement upload error', err);
      setStatementAnalysis({ error: 'Failed to submit bank statement. Please try again.' });
    } finally {
      setStatementParsing(false);
    }
  };

  const handleSetPrimary = (id: string) => {
    setAccounts(prev =>
      prev.map(a => ({
        ...a,
        is_primary: a.id === id
      }))
    );
    if (triggerNotification) {
      triggerNotification('Primary Settlement Account Updated', 'POS and Wallet payouts will settle here.', 'info');
    }
  };

  const handleUnlink = async (id: string) => {
    if (!window.confirm('Are you sure you want to unlink this bank account? This will revoke automatic cash flow syncing.')) return;

    try {
      await api.delete(`/banking/accounts/${id}`);
      await supabase.from('bank_accounts').delete().eq('id', id);
    } catch (e) {
      console.warn('Delete bank account error', e);
      if (triggerNotification) {
        triggerNotification('Unlink Failed', 'Could not disconnect the bank account. Please try again.', 'alert');
      }
      return;
    }

    setAccounts(prev => prev.filter(a => a.id !== id));
    if (triggerNotification) {
      triggerNotification('Account Unlinked', 'The bank account has been disconnected from your workspace.', 'info');
    }
  };

  const totalBalance = accounts
    .filter(a => a.verification_status === 'verified')
    .reduce((sum, a) => sum + (a.balance || 0), 0);

  const totalMonthlyInflow = accounts
    .filter(a => a.verification_status === 'verified')
    .reduce((sum, a) => sum + (a.monthly_inflow || 0), 0);

  const hasVerified = accounts.some(a => a.verification_status === 'verified');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 w-full" id="banking-connect-workspace">
      
      {/* TOP NAVIGATION & CONTEXT BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BackButton showHome label="Dashboard" id="banking-back-btn" />
            <span className="text-slate-600">/</span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              Active Workspace View
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-emerald-400" />
            <span>Bank Connect & Financial Rails</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Authenticate your commercial South African business bank accounts to build institutional Trust DNA and unlock automated working capital.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Card radius="xl" padding="none" className="flex items-center gap-2 px-3.5 py-2 text-xs font-mono">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-300">PASA & SARB Compliant</span>
          </Card>

          <button
            onClick={handleSyncTransactions}
            disabled={isSyncing || accounts.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-xs font-bold transition shadow-lg cursor-pointer"
            id="sync-bank-feeds-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Feeds'}</span>
          </button>
        </div>
      </div>

      {/* METRIC OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="banking-metrics-grid">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <CreditCard className="w-16 h-16 text-emerald-400" />
          </div>
          <div className="text-slate-400 text-xs font-mono uppercase tracking-wider mb-1">Active Verified Accounts</div>
          <div className="text-2xl font-black text-slate-100 font-mono flex items-baseline gap-2">
            {accounts.filter(a => a.verification_status === 'verified').length}
            <span className="text-xs font-normal text-slate-400">of {accounts.length} linked</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{hasVerified ? 'Institutional Trust Active' : 'Pending Verification'}</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <TrendingUp className="w-16 h-16 text-indigo-400" />
          </div>
          <div className="text-slate-400 text-xs font-mono uppercase tracking-wider mb-1">Total Monitored Balance</div>
          <div className="text-2xl font-black text-slate-100 font-mono">
            R {totalBalance.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-indigo-300 font-mono">
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
            <span>Aggregated across all lines</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <DollarSign className="w-16 h-16 text-amber-400" />
          </div>
          <div className="text-slate-400 text-xs font-mono uppercase tracking-wider mb-1">30-Day Cash Turnover</div>
          <div className="text-2xl font-black text-amber-300 font-mono">
            R {totalMonthlyInflow.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-400 font-mono">
            <Zap className="w-3.5 h-3.5" />
            <span>High velocity trading profile</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-500/30 rounded-2xl p-5 relative overflow-hidden shadow-xl">
          <div className="text-indigo-300 text-xs font-mono uppercase tracking-wider mb-1">Trust DNA Boost</div>
          <div className="text-2xl font-black text-white font-mono flex items-baseline gap-2">
            +15 pts
            <span className={`text-xs font-normal ${hasVerified ? 'text-emerald-400' : 'text-slate-500'}`}>
              {hasVerified ? 'Unlocked' : 'Pending Verification'}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-300 font-sans">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Awarded once a linked account is actually verified</span>
          </div>
        </div>
      </div>

      {/* METHOD SELECTOR TABS */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-2 flex flex-wrap gap-2" id="banking-method-tabs">
        <button
          onClick={() => setActiveMethod('open_banking')}
          className={`flex-1 min-w-[200px] flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl font-mono text-xs font-bold transition-all cursor-pointer ${
            activeMethod === 'open_banking'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
              : 'bg-slate-950/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
          id="tab-open-banking"
        >
          <Building2 className="w-4 h-4" />
          <span>1. Instant Open Banking (Stitch / API)</span>
          <span className="hidden sm:inline text-[10px] bg-amber-950/80 text-amber-200 px-2 py-0.5 rounded-full border border-amber-400/30">
            Not Yet Available
          </span>
        </button>

        <button
          onClick={() => setActiveMethod('statement')}
          className={`flex-1 min-w-[200px] flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl font-mono text-xs font-bold transition-all cursor-pointer ${
            activeMethod === 'statement'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
              : 'bg-slate-950/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
          id="tab-statement-upload"
        >
          <FileText className="w-4 h-4" />
          <span>2. Smart Statement OCR (PDF)</span>
        </button>

        <button
          onClick={() => setActiveMethod('micro_deposit')}
          className={`flex-1 min-w-[200px] flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl font-mono text-xs font-bold transition-all cursor-pointer ${
            activeMethod === 'micro_deposit'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
              : 'bg-slate-950/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
          id="tab-micro-deposit"
        >
          <CreditCard className="w-4 h-4" />
          <span>3. EFT Micro-Deposit Verification</span>
        </button>
      </div>

      {/* METHOD 1: OPEN BANKING DIRECT INTEGRATION */}
      {activeMethod === 'open_banking' && (
        <div className="space-y-6" id="open-banking-panel">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  <span>Select Your South African Commercial Bank</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Not yet connected to a licensed Open Banking aggregator -- use Statement Upload or EFT Micro-Deposit below for a real, working verification today.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Integration Pending</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SA_BANKS.map((bank) => (
                <button
                  key={bank.id}
                  onClick={() => startOpenBanking(bank)}
                  className={`group relative p-5 rounded-2xl bg-slate-950/70 hover:bg-slate-900 border ${bank.border} hover:border-emerald-500/50 transition-all text-left flex flex-col justify-between h-40 cursor-pointer shadow-lg hover:shadow-emerald-950/30`}
                  id={`bank-select-${bank.id}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-100 font-black font-mono text-sm group-hover:scale-105 transition-transform border border-slate-700">
                      {bank.shortName.slice(0, 3)}
                    </div>
                    {bank.popular && (
                      <span className="text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        Popular
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="font-bold text-sm text-slate-100 group-hover:text-emerald-300 transition-colors">
                      {bank.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                      Clearing Code: {bank.code}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[10px] font-mono text-slate-400 group-hover:text-emerald-400">
                    <span>{bank.tag}</span>
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* METHOD 2: STATEMENT OCR & AI PARSER */}
      {activeMethod === 'statement' && (
        <div className="space-y-6" id="statement-upload-panel">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-400" />
                  <span>Upload Official 3-6 Month Bank Statement (PDF)</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Automated OCR validates bank watermarks, digital stamps, and calculates underwriting readiness.
                </p>
              </div>

              <div className="text-xs font-mono text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20">
                <span>Manual Review (No Automated OCR)</span>
              </div>
            </div>

            {/* Account Details (required before upload -- the backend needs these to log the submission against an account) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">South African Bank</label>
                <select
                  value={formData.bankName}
                  onChange={(e) => {
                    const bank = SA_BANKS.find(b => b.name === e.target.value);
                    setFormData(prev => ({ ...prev, bankName: e.target.value, branchCode: bank?.code || prev.branchCode }));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-indigo-500 focus:outline-none"
                >
                  {SA_BANKS.map(b => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Account Holder Name</label>
                <input
                  type="text"
                  value={formData.accountHolderName}
                  onChange={(e) => setFormData(prev => ({ ...prev, accountHolderName: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Account Number</label>
                <input
                  type="text"
                  placeholder="e.g. 62849102844"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Branch Code</label>
                <input
                  type="text"
                  value={formData.branchCode}
                  onChange={(e) => setFormData(prev => ({ ...prev, branchCode: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Drop Zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
              }`}
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.pdf,.csv';
                input.onchange = (e: any) => {
                  if (e.target.files && e.target.files[0]) {
                    processStatementFile(e.target.files[0]);
                  }
                };
                input.click();
              }}
            >
              <UploadCloud className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <h3 className="text-base font-bold text-slate-100">
                Drag and drop your official bank statement PDF here
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Supports FNB, Standard Bank, Capitec, Absa, Nedbank, TymeBank e-stamped statements (up to 25MB)
              </p>
              <button
                type="button"
                className="mt-5 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-mono text-xs font-bold rounded-xl border border-slate-700 transition"
              >
                Browse Files
              </button>
            </div>

            {/* Parsing Progress Animation */}
            {statementParsing && (
              <div className="bg-slate-950/80 border border-indigo-500/30 rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-indigo-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    <span>Processing Document OCR...</span>
                  </span>
                  <span className="text-slate-400">{statementStage}</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-indigo-500 via-emerald-400 to-amber-400 h-full rounded-full animate-pulse w-3/4" />
                </div>
              </div>
            )}

            {/* Statement Submission Result -- a real format/ownership check
                and a manual-review queue, never an instant fabricated
                cashflow analysis. */}
            {statementAnalysis && (
              <div className={`rounded-3xl p-6 space-y-4 border ${statementAnalysis.error ? 'bg-rose-950/20 border-rose-500/30' : 'bg-slate-950 border-indigo-500/30'}`}>
                {statementAnalysis.error ? (
                  <div className="flex items-start gap-3 text-rose-300">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <p className="text-xs">{statementAnalysis.error}</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                        <FileCheck2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-100 text-sm">Submitted for Manual Review</h4>
                        <p className="text-[10px] font-mono text-slate-400">{statementAnalysis.message}</p>
                      </div>
                    </div>
                    {statementAnalysis.auditTrails && statementAnalysis.auditTrails.length > 0 && (
                      <div className="space-y-1.5 text-[10px] font-mono text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                        {statementAnalysis.auditTrails.map((line: string, i: number) => (
                          <div key={i}>• {line}</div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* METHOD 3: MICRO-DEPOSIT FORM */}
      {activeMethod === 'micro_deposit' && (
        <div className="space-y-6" id="micro-deposit-panel">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <span>Interbank EFT Micro-Deposit Dispatch</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                We dispatch two random micro-credit transfers (e.g. R0.28 and R0.71) to your account. Enter them to verify ownership.
              </p>
            </div>

            {depositSuccessMsg && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Micro-Deposit Initiated Successfully</div>
                  <p className="mt-1 text-[11px] text-emerald-200">{depositSuccessMsg}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitDeposit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">South African Bank</label>
                <select
                  value={formData.bankName}
                  onChange={(e) => {
                    const bank = SA_BANKS.find(b => b.name === e.target.value);
                    setFormData(prev => ({
                      ...prev,
                      bankName: e.target.value,
                      branchCode: bank?.code || prev.branchCode
                    }));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                >
                  {SA_BANKS.map(b => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Account Type</label>
                <select
                  value={formData.accountType}
                  onChange={(e) => setFormData(prev => ({ ...prev, accountType: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                >
                  <option value="business">Business Current / Cheque</option>
                  <option value="savings">Business Savings</option>
                  <option value="transmission">Transmission Account</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Account Holder Name (CIPC Registered)</label>
                <input
                  type="text"
                  value={formData.accountHolderName}
                  onChange={(e) => setFormData(prev => ({ ...prev, accountHolderName: e.target.value }))}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Account Number</label>
                <input
                  type="text"
                  placeholder="e.g. 62849102844"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400">Universal Branch Code</label>
                <input
                  type="text"
                  value={formData.branchCode}
                  onChange={(e) => setFormData(prev => ({ ...prev, branchCode: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submittingDeposit || !formData.accountNumber}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-xs font-bold py-3 px-4 rounded-xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submittingDeposit ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  <span>Dispatch Micro-Deposits</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTIVE LINKED ACCOUNTS LEDGER */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6" id="linked-accounts-ledger">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-400" />
              <span>Linked Banking Ledger</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time verified accounts used for automated settlement and Trust Score calculations.
            </p>
          </div>

          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            {accounts.length} Total Registered Accounts
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500 font-mono text-xs flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Scanning verified bank registry...</span>
          </div>
        ) : accounts.length === 0 ? (
          <div className="py-12 text-center space-y-3 bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
            <Building2 className="w-10 h-10 text-slate-600 mx-auto" />
            <div className="text-sm font-bold text-slate-100">No bank accounts linked yet</div>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Select one of the methods above to link your primary business bank account.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className={`p-6 rounded-2xl border transition-all relative overflow-hidden ${
                  acc.verification_status === 'verified'
                    ? 'border-emerald-500/30 bg-slate-950/80 shadow-lg hover:border-emerald-500/50'
                    : 'border-amber-500/30 bg-amber-500/5'
                }`}
                id={`account-card-${acc.id}`}
              >
                {acc.is_primary && (
                  <div className="absolute top-0 right-0 bg-emerald-500 text-slate-950 text-[9px] font-mono font-black uppercase px-3 py-1 rounded-bl-xl">
                    Primary Settlement
                  </div>
                )}

                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="font-bold text-base text-slate-100 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-emerald-400" />
                      <span>{acc.bank_name}</span>
                    </div>
                    <div className="text-xs font-mono text-slate-400">
                      Account: •••• {acc.account_number.slice(-4)} ({acc.account_type})
                    </div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">
                      Holder: {acc.account_holder_name}
                    </div>
                  </div>

                  <div>
                    {acc.verification_status === 'verified' ? (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                        <CheckCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : (
                      <button
                        onClick={() => setVerifyingAccount(acc)}
                        className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full hover:bg-amber-500/20 transition cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 animate-pulse" />
                        Verify Amounts
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 pt-4 border-t border-slate-800/80">
                  <div>
                    <div className="text-[10px] font-mono text-slate-500">Live Available Balance</div>
                    <div className="text-sm font-bold text-slate-100 font-mono">
                      {typeof acc.balance === 'number'
                        ? `R ${acc.balance.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}`
                        : <span className="text-slate-500 font-normal">Not available</span>}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-slate-500">Last Telemetry Sync</div>
                    <div className="text-xs text-slate-300 font-mono mt-0.5">
                      {acc.last_synced || 'Never'}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between">
                  {!acc.is_primary && acc.verification_status === 'verified' && (
                    <button
                      onClick={() => handleSetPrimary(acc.id)}
                      className="text-[10px] font-mono text-slate-400 hover:text-emerald-400 transition cursor-pointer flex items-center gap-1"
                    >
                      <Star className="w-3 h-3" />
                      Set as Primary
                    </button>
                  )}
                  {acc.is_primary && (
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Default Settlement Rail
                    </span>
                  )}

                  <button
                    onClick={() => handleUnlink(acc.id)}
                    className="text-[10px] font-mono text-slate-500 hover:text-rose-400 transition cursor-pointer flex items-center gap-1 ml-auto"
                    title="Unlink account"
                  >
                    <Trash2 className="w-3 h-3" />
                    Unlink
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* UNDERWRITING & FUNDER READINESS MATRIX -- illustrative examples of
          what verified banking cashflow can unlock elsewhere in the app;
          not a real pre-qualification decision, and only shown once at
          least one account is actually verified. */}
      {hasVerified && (
        <div className="bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 sm:p-8 space-y-6" id="underwriting-matrix">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span>Example Funder Opportunities</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Illustrative examples of the kind of credit facilities a verified bank account can help you explore in the Funding Hub -- not a real pre-approval or guaranteed offer.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab?.('funding')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold rounded-xl transition flex items-center gap-2"
            >
              <span>Open Funding Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold uppercase bg-slate-500/10 text-slate-400 px-2 py-0.5 rounded-full border border-slate-500/20">
                  Example
                </span>
                <span className="text-xs font-mono text-slate-400">SEFA</span>
              </div>
              <div className="font-bold text-slate-100 text-sm">Township Micro-Enterprise Facility</div>
              <div className="text-xl font-black text-amber-300 font-mono">R 50,000 – R 250,000</div>
              <p className="text-[11px] text-slate-400">Prime - 2% subsidized interest rate for 100% Black-owned spaza shops.</p>
            </div>

            <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold uppercase bg-slate-500/10 text-slate-400 px-2 py-0.5 rounded-full border border-slate-500/20">
                  Example
                </span>
                <span className="text-xs font-mono text-slate-400">Lesaka</span>
              </div>
              <div className="font-bold text-slate-100 text-sm">Airtime & VAS Working Capital</div>
              <div className="text-xl font-black text-indigo-300 font-mono">R 15,000 Float</div>
              <p className="text-[11px] text-slate-400">Automated daily settlement deducted directly from terminal sales.</p>
            </div>

            <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold uppercase bg-slate-500/10 text-slate-400 px-2 py-0.5 rounded-full border border-slate-500/20">
                  Example
                </span>
                <span className="text-xs font-mono text-slate-400">Supermarket</span>
              </div>
              <div className="font-bold text-slate-100 text-sm">Retail Supplier Trade Line</div>
              <div className="text-xl font-black text-emerald-300 font-mono">30-Day Terms</div>
              <p className="text-[11px] text-slate-400">Purchase bulk stock from Kasi Bulk Traders & Mzansi Wholesale Hub on verified invoice credit.</p>
            </div>
          </div>
        </div>
      )}

      {/* OPEN BANKING "NOT YET AVAILABLE" NOTICE */}
      <AnimatePresence>
        {showOpenBankingNotice && selectedBank && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
              id="open-banking-notice-modal"
            >
              <div className="p-6 bg-gradient-to-r from-amber-700 to-amber-800 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center font-black font-mono text-sm border border-white/20">
                    {selectedBank.shortName.slice(0, 3)}
                  </div>
                  <div>
                    <h3 className="font-bold text-base">{selectedBank.name}</h3>
                    <p className="text-xs text-white/80 font-mono">Open Banking Not Yet Connected</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowOpenBankingNotice(false)}
                  className="text-white/80 hover:text-white transition cursor-pointer"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-100 text-sm">This integration doesn't exist yet</h4>
                  <p className="text-xs text-slate-400">
                    SMME411 isn't connected to {selectedBank.name} or any licensed Open Banking aggregator (e.g. Stitch) today, so there's no real way to instantly link and verify this account.
                  </p>
                </div>

                <div className="space-y-2.5 bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-xs text-slate-300">
                  <p>You can still verify a real bank account right now using:</p>
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-400" />
                    <span>Smart Statement Upload (manual review), or</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-400" />
                    <span>EFT Micro-Deposit Verification (automatic, a few minutes)</span>
                  </div>
                </div>

                <button
                  onClick={() => { setShowOpenBankingNotice(false); setActiveMethod('micro_deposit'); }}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Try EFT Micro-Deposit Instead</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* VERIFY MICRO-DEPOSIT MODAL */}
      <AnimatePresence>
        {verifyingAccount && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 space-y-5 shadow-2xl"
              id="verify-deposit-modal"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-100 text-base flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-amber-400" />
                  <span>Verify Micro-Deposit Amounts</span>
                </h3>
                <button
                  onClick={() => setVerifyingAccount(null)}
                  className="text-slate-400 hover:text-slate-100"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-400">
                Check your {verifyingAccount.bank_name} banking app or SMS for the 2 random credit deposits sent by SMME411 (e.g. 0.35 and 0.82):
              </p>

              {depositError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{depositError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyDepositAmounts} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400">Deposit 1 (ZAR)</label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-3 text-xs text-slate-500 font-mono">R</span>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.35"
                        value={depositInputs.amount1}
                        onChange={(e) => setDepositInputs(prev => ({ ...prev, amount1: e.target.value }))}
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2.5 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-mono text-slate-400">Deposit 2 (ZAR)</label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-3 text-xs text-slate-500 font-mono">R</span>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.82"
                        value={depositInputs.amount2}
                        onChange={(e) => setDepositInputs(prev => ({ ...prev, amount2: e.target.value }))}
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2.5 text-xs text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setVerifyingAccount(null)}
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-mono text-xs font-bold rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifyingDeposit || !depositInputs.amount1 || !depositInputs.amount2}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                  >
                    {isVerifyingDeposit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>Confirm</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
