// src/components/onboarding/QuickOnboarding.tsx
import React from 'react';
import { CheckCircle2, Circle, ArrowRight, Clock, Award, ShieldCheck, MessageCircle } from 'lucide-react';
import type { BusinessInfo } from '../../types';

interface QuickOnboardingProps {
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning') => void;
  businessInfo?: BusinessInfo;
  // profiles.phone -- the WhatsApp lookup number getBusinessByPhone
  // (src/lib/whatsapp/message-processor.ts) needs to ever match this user.
  // Not on BusinessInfo, so callers pass it from AuthContext's user.phone.
  whatsappPhone?: string;
}

export function QuickOnboarding({ onNavigateToTab, triggerNotification, businessInfo, whatsappPhone }: QuickOnboardingProps) {
  // Only 'register' had a real signal before (you can't see this screen
  // without an account) -- every other step was permanently false with no
  // way to ever become true, so a fully-verified trader with a real,
  // non-zero Trust Score still saw "Get Trust Score" marked incomplete on
  // this screen forever. Derived from real BusinessInfo fields where a
  // clean signal exists; identity verification has no such field on this
  // type (no DHA/biometric status is passed in here) and is left
  // uncompleted rather than guessed at from an unrelated field like
  // cipc_verified.
  const hasProfile = !!businessInfo?.name && !!businessInfo?.location;
  const pastInformalStage = !!businessInfo?.stage && businessInfo.stage !== 'idea' && businessInfo.stage !== 'informal';
  const isFundable = businessInfo?.stage === 'fundable' || businessInfo?.stage === 'employing' || businessInfo?.stage === 'scaling';
  const hasRealTrustScore = (businessInfo?.trustScore || 0) > 0;

  const steps = [
    {
      id: 'register',
      title: 'Create Account',
      description: '5 minutes • Active profile setup',
      action: 'Get Started',
      targetTab: 'home',
      completed: true, // Started with registration
    },
    {
      id: 'whatsapp',
      title: 'Connect Your WhatsApp',
      description: 'Instant • Funding, reminders & your AI advisor, no app needed',
      action: 'Add Number',
      targetTab: 'home',
      completed: !!whatsappPhone,
    },
    {
      id: 'verify',
      title: 'Verify Identity',
      description: '3 minutes • Real-time facial & ID matching',
      action: 'Verify Now',
      targetTab: 'trust_centre',
      completed: false,
    },
    {
      id: 'business',
      title: 'Add Business Details',
      description: '5 minutes • CIPC registry sync',
      action: 'Configure SMME',
      targetTab: 'home',
      completed: hasProfile,
    },
    {
      id: 'passport',
      title: 'Get Business Passport',
      description: '2 minutes • Generate cryptographically signed profile',
      action: 'Get Passport',
      targetTab: 'my_passport',
      completed: pastInformalStage,
    },
    {
      id: 'trust',
      title: 'Get Trust Score',
      description: 'Instant • Real-time rating algorithm',
      action: 'Check Score',
      targetTab: 'trust_centre',
      completed: hasRealTrustScore,
    },
    {
      id: 'funding',
      title: 'Check Funding Readiness',
      description: 'Instant • Pre-qualification matching engine',
      action: 'Check Readiness',
      targetTab: 'funding',
      completed: isFundable,
    },
  ];

  const handleAction = (step: typeof steps[0]) => {
    if (triggerNotification) {
      triggerNotification(
        `Onboarding Action Triggered 🚀`,
        `Opening ${step.title} to complete this onboarding milestone.`,
        'success'
      );
    }
    
    if (onNavigateToTab) {
      onNavigateToTab(step.targetTab);
    }

    if (step.id === 'business' || step.id === 'whatsapp') {
      // Both live in the same "Configure SMME Profile" panel -- the
      // WhatsApp number field (editedPhone) sits right alongside business
      // details there, not in a separate screen.
      const configEl = document.getElementById('interactive-profile-customizer-grid');
      if (configEl) {
        configEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl mt-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h1 className="text-xl font-black text-slate-100 flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" /> Get Started in 15 Minutes
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Complete these rapid milestones to unlock your Business Profile, Partner Network benefits, and pre-vetted funding readiness.
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-xl text-indigo-400 text-xxs font-mono">
          <Clock className="w-3.5 h-3.5" /> Est: 15 mins total
        </div>
      </div>
      
      <div className="space-y-3">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded-xl transition-all group"
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                {step.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <div className="w-5 h-5 rounded-full border-2 border-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-500 group-hover:border-indigo-500 group-hover:text-indigo-400 transition-colors">
                    {index + 1}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                  {step.id === 'whatsapp' && <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />}
                  {step.title}
                  {step.completed && (
                    <span className="bg-emerald-500/10 text-emerald-400 text-[8px] font-mono font-black uppercase tracking-widest px-1.5 py-0.5 rounded">
                      Completed
                    </span>
                  )}
                </h3>
                <p className="text-xxs text-slate-400 mt-0.5">{step.description}</p>
              </div>
            </div>
            <button 
              onClick={() => handleAction(step)}
              className={`px-4 py-2 text-xxs font-extrabold uppercase tracking-wider rounded-xl flex items-center gap-1 transition-all ${
                step.completed 
                  ? 'bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950/20 active:scale-95'
              }`}
            >
              {step.action} <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
      
      <div className="mt-6 p-4 bg-indigo-950/40 border border-indigo-900/30 rounded-xl flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <p className="text-xxs text-slate-400 leading-relaxed">
          <strong className="text-slate-200">Trust Guarantee:</strong> SMME411 operates on an encrypted Trust System. All identity checks, banking summaries, and CIPC files remain strictly confidential and are only shared with verified funding partners at your discretion.
        </p>
      </div>
    </div>
  );
}

export default QuickOnboarding;
