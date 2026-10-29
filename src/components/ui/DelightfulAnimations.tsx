// src/components/ui/DelightfulAnimations.tsx
import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { Trophy, CheckCircle2, X } from 'lucide-react';


export interface AchievementCelebrationProps {
  title: string;
  description: string;
  icon?: string;
  onClose?: () => void;
}

export function AchievementCelebration({
  title,
  description,
  icon = '🏆',
  onClose,
}: AchievementCelebrationProps) {
  useEffect(() => {
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch {
      // fallback if canvas not available
    }
  }, []);

  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.85, opacity: 0 }}
      className="fixed inset-0 flex items-center justify-center z-50 bg-slate-950/70 backdrop-blur-sm p-4"
    >
      <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-6 md:p-8 max-w-md w-full text-center shadow-2xl relative text-slate-100">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        
        <div className="text-6xl mb-4 animate-bounce">{icon}</div>
        <h2 className="text-2xl font-bold font-sans text-slate-100 tracking-tight">{title}</h2>
        <p className="text-slate-300 text-sm mt-2 font-sans">{description}</p>
        
        <div className="mt-6 flex items-center justify-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-950/60 py-2 px-4 rounded-xl border border-emerald-500/30">
          <CheckCircle2 className="w-4 h-4" />
          <span>TrustDNA Points Granted</span>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full py-2.5 px-6 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-all cursor-pointer shadow-lg shadow-indigo-600/30"
        >
          Continue Building
        </button>
      </div>
    </motion.div>
  );
}

export function useHapticFeedback() {
  const triggerHaptic = (pattern: 'light' | 'medium' | 'heavy' = 'light') => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      const patterns = { light: 10, medium: 30, heavy: 50 };
      navigator.vibrate(patterns[pattern]);
    }
  };
  return { triggerHaptic };
}
