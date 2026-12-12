// src/components/ui/CelebrationEngine.tsx
import { useEffect } from 'react';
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
      <h2 class="text-2xl font-black text-slate-100 font-mono uppercase tracking-tight">${celebration.label}</h2>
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

// `completedMilestoneIds` must be computed by the caller from that
// business's real data (trust score, verification/onboarding status,
// etc.) -- this component never invents which milestones are done.
export function CelebrationEngine({ businessId, completedMilestoneIds }: { businessId?: string; completedMilestoneIds?: string[] }) {
  useEffect(() => {
    if (businessId && completedMilestoneIds && completedMilestoneIds.length > 0) {
      checkCelebrations(businessId, completedMilestoneIds);
    }
  }, [businessId, completedMilestoneIds?.join(',')]);

  const checkCelebrations = (id: string, completed: string[]) => {
    if (typeof window === 'undefined') return;
    const seenStorageKey = `seen_celebrations_${id}`;
    const seen: string[] = JSON.parse(localStorage.getItem(seenStorageKey) || '[]');

    const newCelebrations = CELEBRATIONS.milestones.filter(
      c => completed.includes(c.id) && !seen.includes(c.id)
    );

    if (newCelebrations.length > 0) {
      newCelebrations.forEach(c => {
        showCelebration(c);
        seen.push(c.id);
      });
      localStorage.setItem(seenStorageKey, JSON.stringify(seen));
    }
  };

  return null; // Rendering is handled by showCelebration
}
