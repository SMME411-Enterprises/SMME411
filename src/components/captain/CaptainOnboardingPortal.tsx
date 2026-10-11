// src/components/captain/CaptainOnboardingPortal.tsx

import { useState, useEffect } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { supabase } from '../../lib/db/supabase';
import { BankAccountStatus } from '../banking/BankAccountStatus';
import { Share2, Copy, Check, Shield, TrendingUp, Users, AlertCircle } from 'lucide-react';

export function CaptainOnboardingPortal() {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    territory: '',
    bankAccount: '',
    referralLink: ''
  });
  const [captainId, setCaptainId] = useState('');

  // Generate unique captain ID from authenticated user ID (or default stub if offline)
  useEffect(() => {
    const userId = user?.id || 'usr-guest';
    const cleanUserId = userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
    const uniqueId = `cap-${cleanUserId}-${Date.now().toString(36)}`;
    setCaptainId(uniqueId);
  }, [user]);

  const generateReferralLink = async () => {
    if (!formData.territory.trim()) {
      setError('Please specify territory region name first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // No real zone_captains table exists in any migration yet, so this
      // insert always fails -- it must surface that failure rather than
      // advance to a fabricated "Referral Link Activated!" success screen
      // regardless of what actually happened.
      const { error: dbErr } = await supabase
        .from('zone_captains')
        .insert({
          id: captainId,
          user_id: user?.id || 'usr-92841',
          territory: formData.territory,
          status: 'pending',
          commission_rate: 5.0,
          created_at: new Date().toISOString()
        });

      if (dbErr) throw dbErr;

      const link = `https://smme411.biz/join?ref=${captainId}`;
      setFormData(prev => ({
        ...prev,
        referralLink: link
      }));
      setStep(3);
    } catch (err) {
      console.warn('Failed to insert zone captain record:', err);
      setError('Zone Captain registration is not yet available on this platform. Please check back soon.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(formData.referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  
  return (
    <div className="captain-onboarding bg-white rounded-2xl border border-slate-100 p-6 shadow-sm max-w-2xl mx-auto my-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="bg-[#006A4E]/10 p-2.5 rounded-xl">
          <Shield className="w-6 h-6 text-[#006A4E]" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Become a Zone Captain</h2>
          <p className="text-xs text-slate-500">Represent SMME411 and empower small businesses in your ward or township.</p>
        </div>
      </div>

      {/* Progress horizontal steps */}
      <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-4">
        {['1. Register Territory', '2. Bank Credentials', '3. Share & Earn'].map((sName, i) => (
          <div key={i} className="flex items-center">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-2 ${
              step === i + 1 
                ? 'bg-[#006A4E] text-white shadow-sm' 
                : step > i + 1 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : 'bg-slate-100 text-slate-400'
            }`}>
              {i + 1}
            </div>
            <span className={`text-xs font-semibold ${step === i + 1 ? 'text-[#006A4E]' : 'text-slate-400'}`}>
              {sName}
            </span>
          </div>
        ))}
      </div>
      
      {step === 1 && (
        <div className="step space-y-4 animate-fadeIn">
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-200/50 flex space-x-3">
            <TrendingUp className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed">
              <strong>Ward Activation</strong>: Gain a standard commission of <strong>R 50.00 / month</strong> for every township merchant that posts a weekly bookkeeping transaction through your link!
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Select Your Target Region / Territory</label>
            <input
              type="text"
              className="w-full text-sm border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-4 py-3 outline-none focus:border-[#006A4E] transition-all"
              placeholder="e.g., Soweto East, Ward 24, Kathorus"
              value={formData.territory}
              onChange={(e) => setFormData({ ...formData, territory: e.target.value })}
            />
          </div>

          <button 
            disabled={!formData.territory.trim()}
            onClick={() => setStep(2)}
            className="w-full bg-[#006A4E] hover:bg-[#00513B] active:scale-[0.98] disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-sm transition-all shadow-sm flex justify-center items-center"
          >
            Continue to Bank Link →
          </button>
        </div>
      )}
      
      {step === 2 && (
        <div className="step space-y-4 animate-fadeIn">
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-200/50 flex space-x-3">
            <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed">
              <strong>Not Yet Available</strong>: Zone Captain commission payouts are not yet connected to a real bank or mobile-money rail. You can still register your territory below, but payouts are coming soon.
            </div>
          </div>

          <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50">
            <BankAccountStatus businessId={captainId} />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-3">
            <button 
              onClick={() => setStep(1)}
              className="w-1/3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 px-4 rounded-xl text-sm transition-all"
            >
              ← Back
            </button>
            <button 
              onClick={generateReferralLink}
              disabled={loading}
              className="w-2/3 bg-[#006A4E] hover:bg-[#00513B] active:scale-[0.98] text-white font-bold py-3 px-4 rounded-xl text-sm transition-all shadow-sm flex justify-center items-center"
            >
              {loading ? 'Generating...' : 'Generate Referral Link →'}
            </button>
          </div>
        </div>
      )}
      
      {step === 3 && (
        <div className="step space-y-5 animate-fadeIn">
          <div className="text-center space-y-2 py-4">
            <div className="w-12 h-12 bg-emerald-100 text-[#006A4E] mx-auto rounded-full flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-lg">Referral Link Activated!</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">Copy your sovereign onboarding URL below and send it via SMS, WhatsApp or Facebook to claim commission pools.</p>
          </div>

          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1.5 focus-within:border-[#006A4E] transition-all">
            <input 
              type="text" 
              value={formData.referralLink} 
              readOnly 
              className="flex-1 bg-transparent text-xs font-mono text-slate-700 px-3 outline-none"
            />
            <button 
              onClick={handleCopy}
              className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg py-2 px-3 text-xs font-semibold text-slate-700 transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy URL</span>
                </>
              )}
            </button>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={() => setStep(2)}
              className="w-full border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 px-4 rounded-xl text-sm transition-all"
            >
              ← Adjust Bank Link
            </button>
            <button 
              onClick={() => {
                setStep(1);
                setFormData({ territory: '', bankAccount: '', referralLink: '' });
              }}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-sm transition-all"
            >
              Register Another Zone
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
