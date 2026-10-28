import React, { useState } from 'react';
import { CheckCircle2, Clock, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

interface First15MinutesProps {
  businessId?: string;
  onGoToDashboard?: () => void;
  triggerNotification?: (title: string, desc?: string, type?: 'success' | 'alert' | 'info') => void;
  businessInfo?: any;
  onUpdateBusinessInfo?: React.Dispatch<React.SetStateAction<any>>;
  onCompleteStep?: (stepId: number) => void;
  onNavigateToTab?: (tab: string) => void;
}

export function First15Minutes({
  businessId,
  onGoToDashboard,
  triggerNotification,
  businessInfo,
  onUpdateBusinessInfo,
  onCompleteStep,
  onNavigateToTab
}: First15MinutesProps) {
  // Step 1 is trivially true -- this screen only renders for a signed-in
  // user. Step 2 reflects whether a real business name/location has
  // actually been entered rather than being marked done unconditionally.
  const initialCompleted = [1, ...(businessInfo?.name && businessInfo?.location ? [2] : [])];
  const [completedSteps, setCompletedSteps] = useState<number[]>(initialCompleted);

  const steps = [
    { id: 1, label: 'Create your account', time: '2 min', tab: 'profile' },
    { id: 2, label: 'Complete your business profile', time: '3 min', tab: 'profile' },
    { id: 3, label: 'Verify your identity (DHA Live Biometrics)', time: '5 min', tab: 'verification' },
    { id: 4, label: 'Get your first Trust Score (0-1000)', time: '1 min', tab: 'trust' },
    { id: 5, label: 'Receive your Business Passport', time: '2 min', tab: 'passport' },
    { id: 6, label: 'Check funding readiness', time: '2 min', tab: 'funding' },
  ];

  const handleStart = (step: typeof steps[0]) => {
    if (!completedSteps.includes(step.id)) {
      setCompletedSteps((prev) => [...prev, step.id]);
    }
    onCompleteStep?.(step.id);
    onNavigateToTab?.(step.tab);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-mono">
          <Clock className="w-3.5 h-3.5" /> Fast-Track Onboarding Journey
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
          Get Your Business Verified in 15 Minutes
        </h1>
        <p className="text-sm text-slate-400 max-w-lg mx-auto">
          Complete these 6 simple steps to unlock your official Business Passport and SEFA grant matching.
        </p>
      </div>

      <div className="space-y-3">
        {steps.map((step) => {
          const isCompleted = completedSteps.includes(step.id);
          const isNext = step.id === Math.max(...completedSteps, 0) + 1;
          const isLocked = step.id > Math.max(...completedSteps, 0) + 1;

          return (
            <div
              key={step.id}
              className={`flex items-center justify-between p-4 bg-slate-900 border rounded-2xl transition ${
                isCompleted
                  ? 'border-emerald-500/30 bg-emerald-950/10'
                  : isNext
                  ? 'border-indigo-500 shadow-md shadow-indigo-950/50'
                  : 'border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`
                  w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold font-mono
                  ${isCompleted ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : ''}
                  ${isNext ? 'bg-indigo-600 text-white' : ''}
                  ${isLocked ? 'bg-slate-800 text-slate-500 border border-slate-700' : ''}
                `}>
                  {isCompleted ? '✓' : step.id}
                </div>
                <div>
                  <p className={`font-semibold text-sm ${isLocked ? 'text-slate-500' : 'text-slate-100'}`}>
                    {step.label}
                  </p>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                    <Clock className="w-3 h-3" /> Est. {step.time}
                  </p>
                </div>
              </div>

              <div>
                {isCompleted && (
                  <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Done
                  </span>
                )}
                {isNext && (
                  <button
                    onClick={() => handleStart(step)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl transition shadow-md shadow-indigo-600/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    Start Step <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {isLocked && (
                  <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-2xl flex items-center gap-3 text-xs text-indigo-200">
        <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0" />
        <span>
          ⚡ <strong>Why complete this?</strong> Verified businesses on SMME411 are 3x more likely to qualify for SEFA and corporate procurement contracts.
        </span>
      </div>
    </div>
  );
}
