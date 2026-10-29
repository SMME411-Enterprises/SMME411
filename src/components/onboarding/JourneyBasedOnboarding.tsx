import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

export interface JourneyBasedOnboardingProps {
  user?: any;
  onSelectJourney?: (journeyId: string) => void;
}

export function JourneyBasedOnboarding({ user, onSelectJourney }: JourneyBasedOnboardingProps) {
  const [selectedJourney, setSelectedJourney] = useState<string | null>(null);

  const journeys = [
    { id: 'register', label: 'I want to register my business', icon: '📝', desc: 'Step-by-step registration & compliance check' },
    { id: 'funding', label: 'I need funding', icon: '💰', desc: 'Assess funding readiness and link bank accounts' },
    { id: 'grow', label: 'I want to grow my business', icon: '📈', desc: 'Improve trust score and access new markets' },
    { id: 'comply', label: 'I need to become compliant', icon: '✅', desc: 'CIPC, SARS, and B-BBEE verification' },
    { id: 'sell', label: 'I want to sell online', icon: '🛒', desc: 'Access B2B marketplace and trade channels' },
    { id: 'hire', label: 'I want to hire someone', icon: '👤', desc: 'Connect with workforce partners & talent' },
  ];

  const handleJourneySelect = (journeyId: string) => {
    setSelectedJourney(journeyId);
    if (onSelectJourney) {
      onSelectJourney(journeyId);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-slate-900 border border-slate-800 rounded-3xl shadow-xl font-sans">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-mono font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Progressive Journey Onboarding
        </div>
        <h1 className="text-2xl font-bold text-slate-100 mb-2">
          What do you want to achieve today?
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          We'll show you only the features you need right now to avoid overwhelm.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {journeys.map((journey) => {
          const isSelected = selectedJourney === journey.id;
          return (
            <button
              key={journey.id}
              onClick={() => handleJourneySelect(journey.id)}
              className={`flex items-start gap-3.5 p-4 rounded-2xl border transition-all text-left cursor-pointer group ${
                isSelected 
                  ? 'bg-indigo-950/80 border-indigo-500 shadow-lg shadow-indigo-500/10' 
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
              }`}
            >
              <span className="text-2xl p-2 bg-slate-900 border border-slate-800 rounded-xl shrink-0 group-hover:scale-110 transition-transform">
                {journey.icon}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-sm text-slate-100 group-hover:text-indigo-300 transition-colors">
                    {journey.label}
                  </span>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />}
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {journey.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {selectedJourney && (
        <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-between animate-fade-in">
          <span className="text-xs text-slate-400 font-mono">
            Selected: <strong className="text-indigo-400 uppercase">{selectedJourney}</strong>
          </span>
          <button
            onClick={() => onSelectJourney?.(selectedJourney)}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            <span>Launch Tailored View</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <p className="text-xs text-slate-500 mt-6 text-center font-mono">
        You can always unlock more features in Settings as your business grows.
      </p>
    </div>
  );
}
