import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'motion/react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { getTrustTier, type TrustTierId } from '@/lib/score/trustScale';

interface AnimatedTrustScoreProps {
  score: number;
  maxScore?: number;
  duration?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showBadge?: boolean;
  showMax?: boolean;
  showSparkle?: boolean;
}

const SIZE_STYLES = {
  sm: {
    number: 'text-sm font-black',
    max: 'text-[9px]',
    badge: 'text-[8px] px-1.5 py-0.5'
  },
  md: {
    number: 'text-xl font-black',
    max: 'text-[10px]',
    badge: 'text-[9px] px-2 py-0.5'
  },
  lg: {
    number: 'text-3xl sm:text-4xl font-black',
    max: 'text-xs',
    badge: 'text-[10px] px-2.5 py-1'
  },
  xl: {
    number: 'text-4xl sm:text-5xl font-black',
    max: 'text-sm',
    badge: 'text-xs px-3 py-1.5'
  }
};

export function AnimatedTrustScore({
  score,
  maxScore = 1000,
  duration = 1.2,
  className = '',
  size = 'md',
  showBadge = false,
  showMax = false,
  showSparkle = false
}: AnimatedTrustScoreProps) {
  const [displayValue, setDisplayValue] = useState(0);

  // Motion spring for smooth easing count-up
  const springValue = useSpring(0, {
    stiffness: 75,
    damping: 18,
    mass: 0.8
  });

  const rounded = useTransform(springValue, (latest) => Math.round(latest));

  useEffect(() => {
    springValue.set(score);
    const unsubscribe = rounded.on('change', (v) => {
      setDisplayValue(v);
    });
    return () => unsubscribe();
  }, [score, springValue, rounded]);

  const sizeStyle = SIZE_STYLES[size] || SIZE_STYLES.md;

  // Tier metadata keyed by the canonical trust scale (src/lib/score/trustScale.ts)
  // so this badge can never drift out of sync with every other trust-score surface.
  const TIER_COLORS: Record<TrustTierId, string> = {
    diamond: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
    platinum: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    gold: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    silver: 'text-slate-300 bg-slate-500/10 border-slate-500/30',
    bronze: 'text-amber-700 bg-amber-800/10 border-amber-800/30',
  };

  const canonicalTier = getTrustTier(score);
  const tier = {
    label: `${canonicalTier.name.toUpperCase()} TRUST`,
    color: TIER_COLORS[canonicalTier.id],
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`inline-flex items-baseline gap-1.5 font-mono ${className}`}
      id="animated-trust-score-display"
    >
      <div className="flex items-baseline gap-1">
        <motion.span
          className={`${sizeStyle.number} text-indigo-400 tracking-tight transition-colors`}
          animate={{
            textShadow: [
              '0 0 0px rgba(99, 102, 241, 0)',
              '0 0 12px rgba(99, 102, 241, 0.4)',
              '0 0 0px rgba(99, 102, 241, 0)'
            ]
          }}
          transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 3 }}
        >
          {displayValue}
        </motion.span>

        {showMax && (
          <span className={`${sizeStyle.max} text-slate-500 font-bold uppercase`}>
            / {maxScore} PTS
          </span>
        )}

        {showSparkle && (
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse ml-0.5 inline-block" />
        )}
      </div>

      {showBadge && (
        <span className={`font-mono font-bold uppercase rounded-full border ml-2 ${tier.color} ${sizeStyle.badge}`}>
          {tier.label}
        </span>
      )}
    </motion.div>
  );
}

export default AnimatedTrustScore;
