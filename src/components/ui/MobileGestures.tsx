// src/components/ui/MobileGestures.tsx
import React, { useState } from 'react';

interface SwipeableCardProps {
  children: React.ReactNode;
  onSwipe: (direction: 'left' | 'right') => void;
  className?: string;
}

export function SwipeableCard({ children, onSwipe, className = '' }: SwipeableCardProps) {
  const [touchStart, setTouchStart] = useState({ x: 0, y: 0 });
  const [touchEnd, setTouchEnd] = useState({ x: 0, y: 0 });

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleTouchEnd = () => {
    const diffX = touchStart.x - touchEnd.x;
    const diffY = touchStart.y - touchEnd.y;

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
      onSwipe(diffX > 0 ? 'left' : 'right');
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`touch-pan-y ${className}`}
    >
      {children}
    </div>
  );
}
