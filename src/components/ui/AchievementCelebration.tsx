import React from 'react';
import { Award, CheckCircle, X } from 'lucide-react';

interface AchievementCelebrationProps {
  achievement: string | null;
  onClose: () => void;
}

export function AchievementCelebration({ achievement, onClose }: AchievementCelebrationProps) {
  const achievements: Record<string, { icon: string; title: string; message: string }> = {
    'verified': { icon: '🎉', title: 'Identity & Business Verified!', message: 'Congratulations! Your business is officially verified against Home Affairs & CIPC registries.' },
    'trust_800': { icon: '🏆', title: 'Elite Trust Score Reached!', message: 'Trust Score passed 800 PTS. You are now unlocked for institutional supplier bids.' },
    'funding_ready': { icon: '💎', title: 'SEFA Funding Ready!', message: 'Your business passport meets all criteria for SEFA micro-loans up to R250,000.' },
    '100_days': { icon: '🚀', title: '100 Days Active Trading!', message: '100 days of verified digital trade logged. You are building enduring enterprise equity.' },
    'first_supplier': { icon: '📦', title: 'First Supply Link Logged!', message: 'Your first corporate supplier agreement has been notarized on the SMME411 ledger.' },
    'first_employee': { icon: '👥', title: 'Job Creator Status Unlocked!', message: 'You logged your first employee. You are actively powering township economic growth.' },
    'certificate_gold': { icon: '🥇', title: 'Gold Certificate Earned!', message: 'Your Gold Compliance Badge is active and shareable via public QR link.' },
    'passport_issued': { icon: '📕', title: 'Official Business Passport Issued!', message: 'Your Business Passport is ready. Your verified identity is accessible globally.' },
  };

  const data = achievement ? achievements[achievement] : null;
  if (!data) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-md w-full text-center shadow-2xl relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-6xl mb-4 animate-bounce">{data.icon}</div>
        <h2 className="text-2xl font-bold text-slate-100 tracking-tight">{data.title}</h2>
        <p className="text-sm text-slate-300 mt-3 leading-relaxed">{data.message}</p>

        <button
          onClick={onClose}
          className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition shadow-lg shadow-indigo-600/30 cursor-pointer"
        >
          Claim Badge & Continue
        </button>
      </div>
    </div>
  );
}
