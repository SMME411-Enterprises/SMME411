// src/components/onboarding/ContextualOnboarding.tsx
import React, { useState } from 'react';
import { BusinessTypeSelector } from './BusinessTypeSelector';
import { GoalSelector } from './GoalSelector';
import { FeatureReveal } from './FeatureReveal';
import { First30Days } from './First30Days';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building, 
  Target, 
  Sparkles, 
  CheckCircle,
  HelpCircle,
  Compass
} from 'lucide-react';

export function ContextualOnboarding() {
  const [businessType, setBusinessType] = useState<string | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [showRoadmap, setShowRoadmap] = useState<boolean>(false);

  const handleReset = () => {
    setBusinessType(null);
    setGoal(null);
    setShowRoadmap(false);
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto" id="contextual-onboarding-wrapper">
      {/* Dynamic progress breadcrumb */}
      {!showRoadmap && (
        <div className="flex justify-center items-center gap-2 mb-8 text-xxs font-mono font-bold text-slate-500 uppercase tracking-widest">
          <span className={`px-2.5 py-1 rounded-full border ${businessType ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 animate-pulse'}`}>
            1. CLASSIFICATION
          </span>
          <span className="text-slate-700">➔</span>
          <span className={`px-2.5 py-1 rounded-full border ${goal ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : businessType ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 animate-pulse' : 'border-slate-800'}`}>
            2. FOCUS OBJECTIVES
          </span>
          <span className="text-slate-700">➔</span>
          <span className={`px-2.5 py-1 rounded-full border ${showRoadmap ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : (businessType && goal) ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 animate-pulse' : 'border-slate-800'}`}>
            3. ENGINE DEPLOYMENT
          </span>
        </div>
      )}

      <AnimatePresence mode="wait">
        {!businessType && (
          <motion.div
            key="step-type"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <BusinessTypeSelector onSelect={setBusinessType} />
          </motion.div>
        )}

        {businessType && !goal && (
          <motion.div
            key="step-goal"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <GoalSelector 
              businessType={businessType} 
              onSelect={setGoal} 
              onBack={() => setBusinessType(null)}
            />
          </motion.div>
        )}

        {businessType && goal && !showRoadmap && (
          <motion.div
            key="step-reveal"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <FeatureReveal 
              businessType={businessType} 
              goal={goal} 
              onContinue={() => setShowRoadmap(true)}
              onBack={() => setGoal(null)}
            />
          </motion.div>
        )}

        {businessType && goal && showRoadmap && (
          <motion.div
            key="step-roadmap"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4 }}
            className="space-y-6"
          >
            <First30Days businessType={businessType} goal={goal} />
            
            <div className="flex justify-center">
              <button
                id="btn-onboarding-restart"
                onClick={handleReset}
                className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 text-xxs font-mono font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                🔄 Reset wizard & configure again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
