// src/components/verification/VerificationStatus.tsx
import React, { useState, useEffect } from 'react';
import { CheckCircle2, Lock, Sparkles, Shield, AlertCircle, FileCheck, ArrowRight } from 'lucide-react';
import { verificationWorkflow, VerificationTier, VerificationStep } from '../../lib/verification/VerificationWorkflow';

interface VerificationStatusProps {
  businessId?: string;
  onVerificationComplete?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function VerificationStatus({ 
  businessId = 'b-gugulethu-trader',
  onVerificationComplete,
  triggerNotification
}: VerificationStatusProps) {
  const [currentTier, setCurrentTier] = useState<string>('bronze');
  const [nextSteps, setNextSteps] = useState<VerificationStep | null>(null);
  const [requirementsStatus, setRequirementsStatus] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingStep, setProcessingStep] = useState<string | null>(null);

  const fetchVerificationStatus = async () => {
    try {
      setLoading(true);
      // Attempt backend fetch
      const res = await fetch(`/api/verification/status?businessId=${businessId}`);
      if (res.ok) {
        const data = await res.json();
        setCurrentTier(data.currentTier);
        setNextSteps(data.nextSteps);
        setRequirementsStatus(data.requirements || []);
      } else {
        // Fallback to local client workflow helper
        const tier = await verificationWorkflow.getCurrentTier(businessId);
        const steps = await verificationWorkflow.getNextSteps(businessId);
        setCurrentTier(tier);
        setNextSteps(steps);
      }
    } catch (err) {
      console.warn("API error, falling back to local verification state engine:", err);
      // Client-side fallback
      try {
        const tier = await verificationWorkflow.getCurrentTier(businessId);
        const steps = await verificationWorkflow.getNextSteps(businessId);
        setCurrentTier(tier);
        setNextSteps(steps);
      } catch (innerErr) {
        console.error(innerErr);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVerificationStatus();
    
    // Listen for general database update events so our components react immediately
    const handleDbUpdate = () => {
      fetchVerificationStatus();
    };
    window.addEventListener('db_updated', handleDbUpdate);
    return () => {
      window.removeEventListener('db_updated', handleDbUpdate);
    };
  }, [businessId]);

  const handleSimulateStepCompletion = async (reqName: string) => {
    if (!nextSteps) return;
    
    setProcessingStep(reqName);
    try {
      // Simulate verification uploads or external integrations
      await new Promise(resolve => setTimeout(resolve, 1200));

      // Invoke step completion in local db/supabase client
      await verificationWorkflow.completeStep(businessId, nextSteps.tier);
      
      const successTitle = `Verification Upgrade Secured! ${nextSteps.icon}`;
      const successDesc = `Your business has cleared requirements for the ${nextSteps.name} Tier. +${nextSteps.points} Trust Score points applied!`;

      if (triggerNotification) {
        triggerNotification(successTitle, successDesc, "success");
      } else if (typeof window !== 'undefined') {
        alert(`${successTitle}\n\n${successDesc}`);
      }

      if (onVerificationComplete) {
        onVerificationComplete();
      }

      // Re-trigger global db event so other components recalculate
      window.dispatchEvent(new Event('db_updated'));
      await fetchVerificationStatus();
    } catch (err) {
      console.error(err);
    } finally {
      setProcessingStep(null);
    }
  };

  const tiers = [
    { level: 'bronze', name: 'Bronze Standard', icon: '🥉', color: 'bg-amber-700/20 border-amber-500/30 text-amber-500', label: 'Self-Declared' },
    { level: 'silver', name: 'Silver Verified', icon: '🥈', color: 'bg-slate-400/10 border-slate-400/40 text-slate-300', label: 'Document Verified' },
    { level: 'gold', name: 'Gold Accredited', icon: '🥇', color: 'bg-amber-500/10 border-amber-500/40 text-amber-400', label: 'Field Audited' },
    { level: 'platinum', name: 'Platinum Trust', icon: '💎', color: 'bg-purple-500/10 border-purple-500/40 text-purple-400', label: 'Fully Collateralized' }
  ];

  const tierLevels = ['bronze', 'silver', 'gold', 'platinum'];
  const currentIdx = tierLevels.indexOf(currentTier);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-slate-500 font-mono text-xs">
        <div className="w-6 h-6 rounded-full border-t border-emerald-400 animate-spin mb-2"></div>
        <p>Loading Verification Matrix...</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-8 font-sans max-w-4xl mx-auto" id="verification-status-module">
      
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-6">
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 font-black flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" /> SECURE AUDIT WORKFLOW
          </span>
          <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">Business Verification Hub</h3>
          <p className="text-xs text-slate-400 leading-relaxed">Boost your legal corporate status and unlock access to micro-grants and lines of credit.</p>
        </div>

        <div className="flex items-center gap-2.5 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-2xl">
          <span className="text-xs font-mono text-slate-400">Current Standing:</span>
          <span className="text-xs font-black uppercase text-white flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-xl border border-emerald-500/20">
            {currentTier === 'bronze' ? '🥉 Bronze' : currentTier === 'silver' ? '🥈 Silver' : currentTier === 'gold' ? '🥇 Gold' : '💎 Platinum'}
          </span>
        </div>
      </div>

      {/* Verification Timeline Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-900/10 rounded-2xl border border-slate-900/50">
        {tiers.map((tier, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isLocked = idx > currentIdx;

          return (
            <div 
              key={tier.level} 
              className={`p-4 rounded-xl border relative transition-all duration-300 flex flex-col justify-between space-y-4 ${
                isCurrent 
                  ? 'bg-indigo-950/20 border-indigo-500/50 relative shadow-lg shadow-indigo-950/10' 
                  : isCompleted 
                  ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-300' 
                  : 'bg-slate-900/30 border-slate-900 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-xl text-lg ${tier.color}`}>
                  {tier.icon}
                </div>
                {isCompleted && (
                  <span className="text-xxs uppercase tracking-wider font-mono font-bold text-emerald-400 bg-emerald-950/55 border border-emerald-900/40 px-2 py-0.5 rounded flex items-center gap-1">
                    ✓ DONE
                  </span>
                )}
                {isCurrent && (
                  <span className="text-xxs uppercase tracking-wider font-mono font-bold text-indigo-400 bg-indigo-950/40 border border-indigo-900/50 px-2 py-0.5 rounded animate-pulse">
                    ACTIVE
                  </span>
                )}
                {isLocked && (
                  <span className="text-xxs uppercase tracking-wider font-mono font-bold text-slate-600 bg-slate-950 border border-slate-900/80 px-2 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-3 h-3" /> LOCKED
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase tracking-tight">{tier.name}</h4>
                <p className="text-[10px] text-slate-400 font-mono">{tier.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Next Steps / requirements */}
      {nextSteps ? (
        <div className="bg-slate-900/30 border border-slate-900 p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              UPGRADE TARGET: {nextSteps.name} {nextSteps.icon}
            </h4>
            <span className="text-[10px] font-mono font-black text-amber-500 bg-amber-950/30 border border-amber-900/40 px-2.5 py-1 rounded-xl">
              +{nextSteps.points} Points Gained
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Upload verification qualifiers or request local Zone Captain physical validation checks below:
          </p>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            {nextSteps.requirements.map((req, i) => (
              <li key={i}>
                <button 
                  disabled={!!processingStep}
                  onClick={() => handleSimulateStepCompletion(req)}
                  className="w-full text-left flex items-center justify-between p-3.5 bg-slate-950 hover:bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 rounded-xl transition duration-200 cursor-pointer text-xs font-mono disabled:opacity-50 text-slate-200"
                >
                  <span className="truncate pr-2">{req}</span>
                  {processingStep === req ? (
                    <div className="w-3.5 h-3.5 border-t border-emerald-400 rounded-full animate-spin"></div>
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="p-6 bg-purple-950/10 border border-purple-500/20 text-center rounded-2xl space-y-2">
          <p className="text-amber-400 text-lg font-black tracking-wider">💎 ELITE PLATINUM STATUS FULLY SECURED!</p>
          <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
            Your enterprise has fulfilled every validation milestone across Southern African channels. Your portfolio is flagged as low-risk and capital ready.
          </p>
        </div>
      )}
    </div>
  );
}
