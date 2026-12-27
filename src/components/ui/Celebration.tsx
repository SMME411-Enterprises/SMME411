// src/components/ui/Celebration.tsx
import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Card } from './Card';

interface CelebrationProps {
  type: 'verified' | 'certificate' | 'funding' | 'trust' | 'invoice' | 'milestone' | string;
  title: string;
  description: string;
  onClose?: () => void;
}

export function Celebration({ type, title, description, onClose }: CelebrationProps) {
  useEffect(() => {
    // Trigger celebration confetti
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch (e) {
      console.warn('Confetti failed to run:', e);
    }
  }, []);

  const icons: Record<string, string> = {
    verified: '✅',
    certificate: '🎉',
    funding: '💰',
    trust: '⭐',
    invoice: '📄',
    milestone: '🏆',
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/75 backdrop-blur-xs">
      <Card radius="2xl" padding="none" className="p-8 max-w-md w-full text-center shadow-2xl relative animate-scale-up">
        <div className="text-6xl mb-4 select-none">{icons[type] || '🎉'}</div>
        <h2 className="text-2xl font-black text-slate-100 mb-2">{title}</h2>
        <p className="text-slate-300 text-sm mb-6 leading-relaxed">{description}</p>
        <button 
          onClick={onClose}
          className="w-full py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-extrabold uppercase text-xs tracking-wider"
        >
          Continue
        </button>
      </Card>
    </div>
  );
}

export default Celebration;
