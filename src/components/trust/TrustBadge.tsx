// src/components/trust/TrustBadge.tsx
import React from 'react';
import { motion } from 'motion/react';
import {
  Shield,
  CheckCircle,
  Award,
  Star,
  Crown,
  Gem,
  Sparkles,
  Zap,
  TrendingUp
} from 'lucide-react';
import { AnimatedTrustScore } from './AnimatedTrustScore';
import { getTrustTier } from '../../lib/score/trustScale';

interface TrustBadgeProps {
  level: string;
  trustScore: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showScore?: boolean;
  showLabel?: boolean;
  interactive?: boolean;
  className?: string;
}

export const BADGE_CONFIG = {
  BRONZE: {
    icon: Award,
    color: 'text-amber-600 bg-amber-500/10 border-amber-500/20',
    bg: 'bg-amber-500/5',
    border: 'border-amber-500/20',
    label: 'Bronze Trust',
    description: 'Verified Business'
  },
  SILVER: {
    icon: Star,
    color: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
    bg: 'bg-slate-400/5',
    border: 'border-slate-400/20',
    label: 'Silver Trust',
    description: 'Trusted Business'
  },
  GOLD: {
    icon: Crown,
    color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
    bg: 'bg-yellow-500/5',
    border: 'border-yellow-500/20',
    label: 'Gold Trust',
    description: 'High Trust Business'
  },
  PLATINUM: {
    icon: Gem,
    color: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
    bg: 'bg-purple-400/5',
    border: 'border-purple-400/20',
    label: 'Platinum Trust',
    description: 'Premium Trust Business'
  },
  DIAMOND: {
    icon: Shield,
    color: 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
    bg: 'bg-indigo-400/5',
    border: 'border-indigo-400/20',
    label: 'Diamond Trust',
    description: 'Elite Trust Business'
  }
};

const SIZE_CONFIG = {
  sm: { container: 'px-2 py-0.5 text-[9px]', icon: 'w-3 h-3' },
  md: { container: 'px-3 py-1 text-xs', icon: 'w-4 h-4' },
  lg: { container: 'px-4 py-1.5 text-sm', icon: 'w-5 h-5' },
  xl: { container: 'px-6 py-2.5 text-base', icon: 'w-6 h-6' }
};

export default function TrustBadge({
  level,
  trustScore,
  size = 'md',
  showScore = true,
  showLabel = true,
  interactive = false,
  className = ''
}: TrustBadgeProps) {
  // Tier is derived from trustScore using the same 600/750/850/950
  // boundaries as trustScale.ts and TrustScoreEngine.getLevel -- this
  // used to have its own 450/600/750/900 cutoffs, so the same score could
  // render as a different tier depending which component showed it (e.g.
  // 900 was "Diamond" here but "Platinum" everywhere else).
  const finalLevel = Number.isFinite(trustScore)
    ? getTrustTier(trustScore).id.toUpperCase()
    : (level?.toUpperCase() || 'BRONZE');

  const finalConfig = BADGE_CONFIG[finalLevel as keyof typeof BADGE_CONFIG] || BADGE_CONFIG.BRONZE;
  const FinalIcon = finalConfig.icon;
  const sizeConfig = SIZE_CONFIG[size] || SIZE_CONFIG.md;

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.05, y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
      className={`inline-flex items-center gap-2 rounded-full border ${finalConfig.color} ${sizeConfig.container} ${interactive ? 'cursor-pointer' : ''} ${className} transition-colors duration-300`}
    >
      <FinalIcon className={`${sizeConfig.icon} animate-pulse`} />
      
      {showLabel && (
        <span className="font-bold uppercase tracking-wider">
          {finalConfig.label}
        </span>
      )}
      
      {showScore && (
        <span className="font-mono font-extrabold opacity-90 border-l border-white/10 pl-1.5 inline-flex items-center gap-1">
          <AnimatedTrustScore score={trustScore} size="sm" />
          <span className="text-[9px] uppercase opacity-75">PTS</span>
        </span>
      )}
      
      {interactive && (
        <div className="ml-0.5">
          <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
        </div>
      )}
    </motion.div>
  );
}

// Trust Level Indicators
export function TrustLevelIndicator({ level }: { level: string }) {
  const finalLevel = level?.toUpperCase() || 'BRONZE';
  const config = BADGE_CONFIG[finalLevel as keyof typeof BADGE_CONFIG] || BADGE_CONFIG.BRONZE;
  const Icon = config.icon;
  
  return (
    <motion.div 
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${config.color}`}
    >
      <Icon className="w-4 h-4 animate-bounce" style={{ animationDuration: '3s' }} />
      <span className="font-bold font-mono text-xs uppercase tracking-wider">{finalLevel} Standing</span>
    </motion.div>
  );
}

// Verification Badge
export function VerificationBadge({ verified, size = 'md' }: { verified: boolean; size?: 'sm' | 'md' | 'lg' }) {
  if (!verified) return null;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[9px]',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm'
  };

  return (
    <motion.div 
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.05 }}
      className={`inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full font-mono font-bold uppercase ${sizeClasses[size]}`}
    >
      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
      <span>VERIFIED</span>
    </motion.div>
  );
}

// Featured Badge
export function FeaturedBadge({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[9px]',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm'
  };

  return (
    <motion.div 
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.1 }}
      className={`inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full font-mono font-bold uppercase ${sizeClasses[size]}`}
    >
      <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
      <span>FEATURED</span>
    </motion.div>
  );
}

// Funding Ready Badge
export function FundingReadyBadge({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[9px]',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm'
  };

  return (
    <motion.div 
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.05 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.15 }}
      className={`inline-flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full font-mono font-bold uppercase ${sizeClasses[size]}`}
    >
      <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
      <span>FUNDING READY</span>
    </motion.div>
  );
}

// Multi-Badge Display
export function TrustBadgeSet({
  trustScore,
  level,
  verified = false,
  featured = false,
  fundingReady = false,
  size = 'md'
}: {
  trustScore: number;
  level: string;
  verified?: boolean;
  featured?: boolean;
  fundingReady?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
      <TrustBadge level={level} trustScore={trustScore} size={size} />
      {verified && <VerificationBadge verified={verified} size={size} />}
      {featured && <FeaturedBadge size={size} />}
      {fundingReady && <FundingReadyBadge size={size} />}
    </div>
  );
}
