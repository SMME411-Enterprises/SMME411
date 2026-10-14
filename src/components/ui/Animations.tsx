import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';

export const ANIMATIONS = {
  // Page transitions
  page: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.3 },
  },
  
  // Trust Score increase
  trustScore: {
    initial: { scale: 0.8, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { duration: 0.5, type: 'spring' as const },
  },
  
  // Certificate generation
  certificate: {
    initial: { scale: 0.9, rotate: -3 },
    animate: { scale: 1, rotate: 0 },
    transition: { duration: 0.5, type: 'spring' as const },
  },
  
  // Funding milestone
  milestone: {
    initial: { scale: 0.5, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { duration: 0.6, type: 'spring' as const, bounce: 0.4 },
  },
  
  // Verification complete
  verification: {
    initial: { scale: 0.8, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { duration: 0.4, type: 'spring' as const },
  },
  
  // Progress bars
  progress: {
    initial: { width: 0 },
    animate: { width: '100%' },
    transition: { duration: 1, ease: 'easeInOut' },
  },
};

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={ANIMATIONS.page.initial}
      animate={ANIMATIONS.page.animate}
      exit={ANIMATIONS.page.exit}
      transition={ANIMATIONS.page.transition}
    >
      {children}
    </motion.div>
  );
}

export function TrustScoreAnimation({ score }: { score: number }) {
  const [displayScore, setDisplayScore] = useState(0);
  
  useEffect(() => {
    let start = 0;
    const duration = 1000;
    const steps = 30;
    const increment = Math.ceil(score / steps) || 1;
    const interval = duration / steps;
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= score) {
        setDisplayScore(score);
        clearInterval(timer);
      } else {
        setDisplayScore(start);
      }
    }, interval);
    
    return () => clearInterval(timer);
  }, [score]);
  
  return (
    <motion.div
      initial={ANIMATIONS.trustScore.initial}
      animate={ANIMATIONS.trustScore.animate}
      transition={ANIMATIONS.trustScore.transition}
      className="text-4xl font-bold text-indigo-400 font-mono"
    >
      {displayScore}
    </motion.div>
  );
}

export const LoadingSkeleton: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <motion.div
      animate={{ opacity: [0.4, 1, 0.4] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      className="w-full h-full"
    >
      {children}
    </motion.div>
  );
};

export const ButtonPressEffect: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({
  children,
  className = '',
  onClick
}) => {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: 1.01 }}
      className={className}
      onClick={onClick}
    >
      {children}
    </motion.button>
  );
};

export const PWAConfig = {
  name: 'SMME411',
  short_name: 'SMME411',
  start_url: '/dashboard',
  display: 'standalone',
  background_color: '#030712',
  theme_color: '#4f46e5',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
  workbox: {
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/api\.smme411\.biz\/.*/,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'api-cache',
          expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 },
        },
      },
    ],
  },
};

