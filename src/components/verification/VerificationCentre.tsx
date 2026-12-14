import React from 'react';
import { Shield, Check, AlertCircle, Award } from 'lucide-react';
import { calculateVerificationScore, VERIFICATION_POINTS } from '../../lib/verification/points-system';

interface VerificationCentreProps {
  verifications: Record<string, boolean>;
}

export function VerificationCentre({ verifications = {} }: VerificationCentreProps) {
  // Ensure we fall back to sensible defaults if keys are missing
  const activeVerifications = {
    identity: verifications.identity || false,
    business: verifications.business || false,
    bank: verifications.bank || false,
    tax: verifications.tax || false,
    phone: verifications.phone || false,
    email: verifications.email || false,
    address: verifications.address || false,
    trading: verifications.trading || false,
    dna: verifications.dna || false,
    funding: verifications.funding || false,
    cipc: verifications.cipc || verifications.business || false,
  };

  const score = calculateVerificationScore(activeVerifications);
  const maxPossibleScore = Object.values(VERIFICATION_POINTS).reduce((sum, item) => sum + item.points, 0);
  const progressPercentage = Math.round((score / maxPossibleScore) * 100);

  const categories = [
    { 
      id: 'identity', 
      label: 'Identity', 
      icon: '🪪', 
      items: [
        { key: 'identity', label: 'Identity Verified' }
      ] 
    },
    { 
      id: 'business', 
      label: 'Business', 
      icon: '🏢', 
      items: [
        { key: 'business', label: 'Business Verified' },
        { key: 'cipc', label: 'CIPC Active' }
      ] 
    },
    { 
      id: 'financial', 
      label: 'Financial', 
      icon: '💰', 
      items: [
        { key: 'bank', label: 'Bank Verified' },
        { key: 'tax', label: 'Tax Verified' }
      ] 
    },
    { 
      id: 'contact', 
      label: 'Contact', 
      icon: '📱', 
      items: [
        { key: 'phone', label: 'Phone Verified' },
        { key: 'email', label: 'Email Verified' }
      ] 
    },
    { 
      id: 'location', 
      label: 'Location', 
      icon: '📍', 
      items: [
        { key: 'address', label: 'Address Verified' }
      ] 
    },
    { 
      id: 'operations', 
      label: 'Operations', 
      icon: '⚙️', 
      items: [
        { key: 'trading', label: 'Trading Verified' }
      ] 
    },
    { 
      id: 'trust', 
      label: 'Trust & Growth', 
      icon: '🛡️', 
      items: [
        { key: 'dna', label: 'Business DNA Verified' },
        { key: 'funding', label: 'Funding Ready' }
      ] 
    },
  ];

  return (
    <div className="p-6 bg-slate-950/40 border border-slate-800/80 rounded-3xl space-y-6" id="verification-centre-widget">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-900">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Shield size={20} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-100 font-mono uppercase tracking-wider">Verification Centre</h2>
            <p className="text-[10px] font-mono text-slate-500 uppercase mt-0.5">Trust network checkpoints & compliance statuses</p>
            <p className="text-[9px] font-mono text-slate-600 mt-1 normal-case">
              SMME411 platform record -- none are live CIPC, SARS, or banking API lookups yet
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Award size={14} className="text-emerald-400" />
          <span className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-widest bg-emerald-950/45 px-2.5 py-1 rounded-xl border border-emerald-500/20">
            {score} / {maxPossibleScore} Points Secured
          </span>
        </div>
      </div>

      {/* Grid of Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category) => (
          <div key={category.id} className="p-4 bg-slate-950/60 border border-slate-900/80 rounded-2xl space-y-3 hover:border-slate-800 transition-colors">
            <div className="flex items-center gap-2 border-b border-slate-900/60 pb-2">
              <span className="text-xl select-none">{category.icon}</span>
              <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-300">{category.label}</h3>
            </div>
            
            <div className="space-y-2">
              {category.items.map((item) => {
                const isVerified = activeVerifications[item.key as keyof typeof activeVerifications] || false;
                return (
                  <div key={item.key} className="flex items-center justify-between gap-3 text-xxs font-mono">
                    <span className="text-slate-400">{item.label}</span>
                    {isVerified ? (
                      <span className="flex items-center gap-1 font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-2 py-0.5 rounded-md uppercase text-[8px]">
                        <Check size={10} /> Verified
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 font-bold text-slate-500 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md uppercase text-[8px]">
                        <AlertCircle size={10} /> Missing
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      
      {/* Overall Progress Footer */}
      <div className="p-4 bg-indigo-600/10 border border-indigo-500/15 rounded-2xl space-y-2">
        <div className="flex justify-between items-center text-xxs font-mono">
          <span className="text-indigo-300 uppercase font-black tracking-widest">Overall Verification Progress</span>
          <span className="text-indigo-400 font-extrabold">{progressPercentage}% Complete</span>
        </div>
        <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800/20">
          <div 
            className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-full rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(99,102,241,0.5)]" 
            style={{ width: `${progressPercentage}%` }} 
          />
        </div>
      </div>
    </div>
  );
}
