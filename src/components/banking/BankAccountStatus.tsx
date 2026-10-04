import { useState, useEffect } from 'react';
import { Banknote, CheckCircle, AlertCircle, PlusCircle } from 'lucide-react';
import { BankAccountLinkModal } from './BankAccountLinkModal';
import { supabase } from '../../lib/db/supabase';
import { api } from '../../lib/api/APIClient';

interface BankAccountStatusProps {
  businessId: string;
}

export function BankAccountStatus({ businessId }: BankAccountStatusProps) {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchAccounts();
  }, [businessId]);
  
  const fetchAccounts = async () => {
    setLoading(true);
    try {
      // Direct load from client-side supabase sim to make it reactive instantly!
      const { data: list } = await supabase.from('bank_accounts').select('*').eq('business_id', businessId);
      if (list && Array.isArray(list) && list.length > 0) {
        setAccounts(list);
      } else {
        // backend/routes/banking.js requires an authenticated caller and
        // derives the business from that session -- the api client attaches
        // the Bearer token a raw fetch() never would.
        const data = await api.get<any[]>('/banking/accounts');
        if (Array.isArray(data)) {
          setAccounts(data);
          // Sync back to local storage
          await supabase.from('bank_accounts').insert(data);
        } else {
          setAccounts([]);
        }
      }
    } catch (e) {
      console.warn('Failed to load bank accounts', e);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };
  
  const hasVerifiedAccount = accounts.some(a => a.verification_status === 'verified');
  
  return (
    <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4" id="bank-account-status-card">
      <div className="flex justify-between items-center pb-2 border-b border-slate-800">
        <div>
          <h3 className="font-bold text-sm text-white font-mono uppercase tracking-wider">Bank Authentication Ledger</h3>
          <p className="text-[10px] text-slate-400">Add secure enterprise bank lines to get pre-qualified</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded-xl cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Link Account</span>
        </button>
      </div>
      
      {loading ? (
        <div className="py-6 text-center text-slate-500 font-mono text-[10px]">Scanning account trails...</div>
      ) : accounts.length === 0 ? (
        <div className="p-6 bg-slate-950/40 border border-dashed border-slate-800 rounded-2xl text-center space-y-2.5">
          <Banknote className="w-8 h-8 text-slate-500 mx-auto opacity-75" />
          <div>
            <p className="text-slate-200 text-xs font-semibold">No bank accounts linked</p>
            <p className="text-[10px] text-slate-500 max-w-xs mx-auto">Link your South African standard commercial bank account to earn credit score weights.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {accounts.map((account: any) => (
            <div
              key={account.id}
              className={`p-4 rounded-2xl border transition-all ${
                account.verification_status === 'verified'
                  ? 'border-emerald-500/20 bg-emerald-500/5'
                  : account.verification_status === 'processing'
                  ? 'border-amber-500/20 bg-amber-500/5'
                  : 'border-slate-800 bg-slate-950/40'
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className="font-bold text-xs text-white">{account.bank_name || 'Standard Bank'}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Account: •••• {String(account.account_number).slice(-4)}
                  </div>
                  <div className="text-[9px] text-slate-500 tracking-wide uppercase">
                    Holder: {account.account_holder_name}
                  </div>
                </div>
                <div>
                  {account.verification_status === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-400/10 px-2.5 py-1 rounded-full">
                      <CheckCircle className="w-3 h-3" />
                      VERIFIED
                    </span>
                  ) : account.verification_status === 'processing' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full">
                      <AlertCircle className="w-3 h-3" />
                      PENDING VERIFICATION
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-rose-400 bg-rose-400/10 px-2.5 py-1 rounded-full">
                      <AlertCircle className="w-3 h-3" />
                      FAILED
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      <div className="pt-2 text-[10px] font-mono flex items-center justify-between text-slate-400">
        <span>ESTIMATED TRUST WEIGHT:</span>
        {hasVerifiedAccount ? (
          <span className="text-emerald-400 font-bold">✓ +15 SCORE POINTS GRANTED</span>
        ) : (
          <span className="text-amber-400 hover:underline cursor-pointer" onClick={() => setShowModal(true)}>+15 POTENTIAL POINTS</span>
        )}
      </div>
      
      <BankAccountLinkModal
        businessId={businessId}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onVerified={fetchAccounts}
      />
    </div>
  );
}
