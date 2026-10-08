import React, { useState } from 'react';

interface ProgressiveOnboardingProps {
  currentStep?: number;
  onCompleteStep?: (stepId: string) => void;
  onFinishAll?: () => void;
}

export function ProgressiveOnboarding({
  currentStep: propCurrentStep = 0,
  onCompleteStep,
  onFinishAll
}: ProgressiveOnboardingProps) {
  const [currentStep, setCurrentStep] = useState(propCurrentStep);
  const [steps, setSteps] = useState([
    { id: 'register', icon: '📝', title: 'Create Account', description: '2 minutes', status: 'completed' },
    { id: 'verify', icon: '🛡️', title: 'Verify Identity', description: '3 minutes', status: 'in_progress' },
    { id: 'business', icon: '📊', title: 'Add Business Profile', description: '5 minutes', status: 'pending' },
    { id: 'passport', icon: '📕', title: 'Get Business Passport', description: '2 minutes', status: 'pending' },
    { id: 'trust', icon: '📈', title: 'Get Trust Score', description: 'Instant', status: 'pending' },
    { id: 'funding', icon: '💰', title: 'Check Funding Readiness', description: 'Instant', status: 'pending' },
  ]);

  const handleNext = (stepId: string) => {
    if (onCompleteStep) {
      onCompleteStep(stepId);
    }
    
    // update status locally
    const nextSteps = steps.map((s, idx) => {
      if (s.id === stepId) {
        return { ...s, status: 'completed' as const };
      }
      if (idx === currentStep + 1) {
        return { ...s, status: 'in_progress' as const };
      }
      return s;
    });

    setSteps(nextSteps);
    
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      if (onFinishAll) onFinishAll();
    }
  };

  const completedCount = steps.filter(s => s.status === 'completed').length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="max-w-xl mx-auto p-6 bg-slate-900 border border-slate-800/60 rounded-3xl shadow-xl space-y-6 text-left" id="progressive-onboarding-panel">
      <div>
        <div className="flex justify-between items-center text-xs font-mono mb-2">
          <span className="text-indigo-400 font-extrabold uppercase tracking-wide">💡 Onboarding Checklist</span>
          <span className="text-slate-400">{completedCount} of {steps.length} Completed ({progressPercent}%)</span>
        </div>
        <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
          <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((step, index) => {
          const isCompleted = step.status === 'completed';
          const isInProgress = step.status === 'in_progress';
          
          // Only show completed and next step
          const isVisible = isCompleted || isInProgress || index === currentStep;
          if (!isVisible) return null;

          return (
            <div 
              key={step.id} 
              className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                isInProgress 
                  ? 'bg-indigo-950/20 border-indigo-500/30 shadow-md' 
                  : isCompleted 
                  ? 'bg-slate-900/40 border-slate-800 text-slate-400' 
                  : 'bg-slate-950/10 border-slate-900 text-slate-600'
              }`}
            >
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-black ${
                isCompleted 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                  : isInProgress 
                  ? 'bg-indigo-600 text-white animate-pulse' 
                  : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}>
                {isCompleted ? '✓' : index + 1}
              </div>

              <div className="flex-1 min-w-0 font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm">{step.icon}</span>
                  <h4 className={`text-xs font-bold leading-none ${isCompleted ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                    {step.title}
                  </h4>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">{step.description}</p>
              </div>

              <div>
                {isCompleted ? (
                  <span className="text-xs text-emerald-400 font-mono font-bold uppercase tracking-wider">DONE</span>
                ) : isInProgress ? (
                  <button 
                    onClick={() => handleNext(step.id)}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                  >
                    Continue
                  </button>
                ) : (
                  <button disabled className="px-3 py-1 bg-slate-950 text-slate-600 border border-slate-900 font-mono text-[10px] font-bold uppercase tracking-wider rounded-xl">
                    Locked
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-slate-950/40 p-4 rounded-2xl border border-slate-800/50 space-y-1.5 font-mono text-[10.5px]">
        <p className="text-slate-300 leading-relaxed font-sans">
          Your details are processed through high-security double-ledger systems. Complete validation to unlock free business benefits value immediately.
        </p>
      </div>
    </div>
  );
}
export default ProgressiveOnboarding;
