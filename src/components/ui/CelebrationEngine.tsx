// src/components/ui/CelebrationEngine.tsx
import React, { useEffect, useState } from 'react';
import { CELEBRATIONS, MilestoneCelebration } from '../../lib/ux/celebration-engine';

export function showCelebration(celebration: MilestoneCelebration) {
  if (typeof document === 'undefined') return;

  const existing = document.getElementById(`celebration-popup-${celebration.id}`);
  if (existing) return;

  // Show a celebration popup
  const popup = document.createElement('div');
  popup.id = `celebration-popup-${celebration.id}`;
  popup.className = 'fixed inset-0 flex items-center justify-center z-[120] bg-slate-950/80 backdrop-blur-md animate-fade-in p-4';
  popup.innerHTML = `
    <div class="bg-slate-900 border border-emerald-500/40 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl space-y-4 font-sans text-slate-100 relative transform transition-all animate-bounce-in">
      <div class="text-6xl mb-2 animate-pulse">${celebration.icon}</div>
      <h2 class="text-2xl font-black text-white font-mono uppercase tracking-tight">${celebration.label}</h2>
      <p class="text-sm text-slate-300 leading-relaxed font-sans">${celebration.message}</p>
      <button class="mt-6 w-full px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold uppercase text-xs tracking-wider rounded-xl transition shadow-lg cursor-pointer">
        Continue
      </button>
    </div>
  `;
  document.body.appendChild(popup);
  
  // Remove after click
  popup.querySelector('button')?.addEventListener('click', () => {
    popup.remove();
  });
}

export function CelebrationEngine({ businessId }: { businessId?: string }) {
  const [, setCelebrations] = useState<MilestoneCelebration[]>([]);

  useEffect(() => {
    if (businessId) {
      checkCelebrations(businessId);
    }
  }, [businessId]);

  const checkCelebrations = async (id: string) => {
    if (typeof window === 'undefined') return;
    const seenStorageKey = `seen_celebrations_${id}`;
    const seen: string[] = JSON.parse(localStorage.getItem(seenStorageKey) || '[]');
    
    // Simulate checking completed milestones for business
    const completed: string[] = ['onboarding_complete', 'trust_500'];
    const allCelebrations = CELEBRATIONS.milestones;
    
    const newCelebrations = allCelebrations.filter(
      c => completed.includes(c.id) && !seen.includes(c.id)
    );
    
    if (newCelebrations.length > 0) {
      setCelebrations(newCelebrations);
      newCelebrations.forEach(c => {
        showCelebration(c);
        seen.push(c.id);
      });
      localStorage.setItem(seenStorageKey, JSON.stringify(seen));
    }
  };

  return null; // Rendering is handled by showCelebration
}
