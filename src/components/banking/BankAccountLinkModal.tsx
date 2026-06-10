import { useState } from 'react';
import { Building2, CreditCard, AlertCircle, X } from 'lucide-react';

interface BankAccountLinkModalProps {
  businessId: string;
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export function BankAccountLinkModal({ businessId, isOpen, onClose, onVerified }: BankAccountLinkModalProps) {
  const [step, setStep] = useState(1);
  const [accountDetails, setAccountDetails] = useState({
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    branchCode: '',
    accountType: 'business'
  });
  const [verificationAmounts, setVerificationAmounts] = useState({ amount1: '', amount2: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accountId, setAccountId] = useState('');
  
  const handleSubmitAccount = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/banking/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId, ...accountDetails })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setAccountId(data.accountId);
        setStep(2);
      } else {
        setError(data.message || 'Failed to register account');
      }
    } catch (err) {
      setError('Failed to submit bank account. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleVerifyAmounts = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/banking/verify-amounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          accountId,
          amount1: parseFloat(verificationAmounts.amount1),
          amount2: parseFloat(verificationAmounts.amount2)
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Force update the dynamic business state in client database
        try {
          const { bankVerification } = await import('../../lib/banking/BankVerificationService');
          await bankVerification.verifyMicroDeposits(
            businessId, 
            accountId, 
            parseFloat(verificationAmounts.amount1), 
            parseFloat(verificationAmounts.amount2)
          );
        } catch (e) {
          console.error(e);
        }
        onVerified();
        onClose();
      } else {
        setError(data.message || 'Verification failed');
      }
    } catch (err) {
      setError('Verification failed. Please check the amounts and try again.');
    } finally {
      setLoading(false);
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 relative shadow-2xl">
        <button 
          onClick={onClose} 
          className="absolute right-4 top-4 text-slate-400 hover:text-white transition-colors cursor-pointer"
          id="close-bank-modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Step 1: Account Details */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl">
                <Building2 className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Link Bank Account</h2>
                <p className="text-xxs text-slate-400">Add commercial credentials to unlock score multipliers</p>
              </div>
            </div>
            
            <div className="space-y-3.5 pt-2">
              <div>
                <label className="block text-xxs font-mono uppercase tracking-wider text-slate-400 mb-1">Account Holder Name</label>
                <input
                  type="text"
                  value={accountDetails.accountHolderName}
                  onChange={(e) => setAccountDetails({ ...accountDetails, accountHolderName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="As it appears on your bank statement"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">Bank Name</label>
                <select
                  value={accountDetails.bankName}
                  onChange={(e) => setAccountDetails({ ...accountDetails, bankName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                >
                  <option value="">Select your bank</option>
                  <option value="TymeBank">TymeBank</option>
                  <option value="Standard Bank">Standard Bank</option>
                  <option value="FNB">FNB</option>
                  <option value="Nedbank">Nedbank</option>
                  <option value="Capitec">Capitec</option>
                  <option value="ABSA">ABSA</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">Account Number</label>
                <input
                  type="text"
                  value={accountDetails.accountNumber}
                  onChange={(e) => setAccountDetails({ ...accountDetails, accountNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="Your bank account number"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">Account Type</label>
                  <select
                    value={accountDetails.accountType}
                    onChange={(e) => setAccountDetails({ ...accountDetails, accountType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  >
                    <option value="business">Business</option>
                    <option value="cheque">Cheque</option>
                    <option value="savings">Savings</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">Branch Code</label>
                  <input
                    type="text"
                    value={accountDetails.branchCode}
                    onChange={(e) => setAccountDetails({ ...accountDetails, branchCode: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                    placeholder="e.g. 250655"
                  />
                </div>
              </div>
              
              {error && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex gap-2 items-center">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              
              <button
                onClick={handleSubmitAccount}
                disabled={loading || !accountDetails.accountHolderName || !accountDetails.bankName || !accountDetails.accountNumber}
                className="w-full py-2.5 mt-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-slate-950 disabled:text-slate-500 rounded-xl font-bold transition-all text-xs uppercase tracking-wider font-mono cursor-pointer"
              >
                {loading ? 'Processing...' : 'Submit for Verification'}
              </button>
            </div>
            
            <div className="mt-4 p-3 bg-sky-500/5 border border-sky-500/10 rounded-2xl">
              <p className="text-[10px] text-sky-400 text-center leading-relaxed font-mono">
                🔒 Bank credentials are AES-255 encrypted. We will dispatch two random micro-deposits within seconds for immediate verification.
              </p>
            </div>
          </div>
        )}
        
        {/* Step 2: Verify Micro-deposits */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl">
                <CreditCard className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Enter Micro-Deposits</h2>
                <p className="text-xxs text-slate-400">Validate random ZAR amounts sent to your mobile feed</p>
              </div>
            </div>
            
            <div className="p-3.5 bg-amber-500/5 border border-amber-500/10 rounded-2xl">
              <p className="text-[10px] text-amber-400 leading-relaxed font-mono">
                Two micro-deposits (values between R0.10 and R0.99) have been stimulated to your account. Input those figures below to verify.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">First Deposit (R)</label>
                <input
                  type="number"
                  step="0.01"
                  value={verificationAmounts.amount1}
                  onChange={(e) => setVerificationAmounts({ ...verificationAmounts, amount1: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="0.12"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1">Second Deposit (R)</label>
                <input
                  type="number"
                  step="0.01"
                  value={verificationAmounts.amount2}
                  onChange={(e) => setVerificationAmounts({ ...verificationAmounts, amount2: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="0.45"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex gap-2 items-center">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            <button
              onClick={handleVerifyAmounts}
              disabled={loading || !verificationAmounts.amount1 || !verificationAmounts.amount2}
              className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-slate-950 disabled:text-slate-500 rounded-xl font-bold transition-all text-xs uppercase tracking-wider font-mono cursor-pointer"
            >
              {loading ? 'Verifying...' : 'Verify Balance Code'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
