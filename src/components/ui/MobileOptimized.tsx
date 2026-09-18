import React, { useState, useEffect } from 'react';
import { SwipeableCard } from './MobileGestures';
import { TOUCH_TARGETS } from './MobileTouchTargets';

// Custom hook for responsive layout detection
export function useMobileView(maxWidth: number = 640): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const checkSize = () => {
      setIsMobile(window.innerWidth <= maxWidth);
    };
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, [maxWidth]);

  return isMobile;
}

interface MobileOptimizedProps {
  children: React.ReactNode;
}

export function MobileOptimized({ children }: MobileOptimizedProps) {
  const isMobile = useMobileView();
  
  return (
    <div className={isMobile ? 'px-4 py-3' : 'px-6 py-4'}>
      {children}
    </div>
  );
}

// Touch-friendly button targeting >= 44px min-height & min-width
interface TouchButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
}

export function TouchButton({ children, variant = 'primary', className = '', ...props }: TouchButtonProps) {
  const baseStyle = "min-h-[44px] min-w-[44px] px-5 py-3 rounded-xl text-center font-mono text-xxs font-extrabold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 active:scale-98 cursor-pointer shadow-md";
  
  const variants = {
    primary: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/10",
    secondary: "bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800",
    outline: "bg-transparent hover:bg-slate-900 text-slate-350 border border-slate-850"
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
