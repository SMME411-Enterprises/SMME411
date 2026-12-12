// src/components/ui/DelightfulAnimations.tsx
//
// Used to also export an AchievementCelebration component (canvas-confetti
// + motion/react), but it had zero importers anywhere in the repo --
// HomePortal.tsx imports a completely different, unrelated
// AchievementCelebration from './ui/AchievementCelebration'. That dead
// export was dragging the whole 'motion' animation vendor chunk (44kB
// gzip) onto "/"'s critical path just for the trivial hook below, which
// needs neither canvas-confetti nor motion/react.
export function useHapticFeedback() {
  const triggerHaptic = (pattern: 'light' | 'medium' | 'heavy' = 'light') => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      const patterns = { light: 10, medium: 30, heavy: 50 };
      navigator.vibrate(patterns[pattern]);
    }
  };
  return { triggerHaptic };
}
