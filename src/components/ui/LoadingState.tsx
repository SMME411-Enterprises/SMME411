// src/components/ui/LoadingState.tsx
import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  fullPage?: boolean;
}

export function LoadingState({
  size = 'md',
  text = 'Loading...',
  fullPage = false,
}: LoadingStateProps) {
  const sizeMap = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };
  
  const container = fullPage ? 'fixed inset-0 z-50' : 'min-h-[200px]';
  
  return (
    <div className={`${container} flex items-center justify-center bg-slate-950/80 backdrop-blur-sm`}>
      <div className="text-center">
        <Loader2 className={`${sizeMap[size]} animate-spin text-indigo-500 mx-auto`} />
        {text && <p className="mt-3 text-sm text-slate-400">{text}</p>}
      </div>
    </div>
  );
}
export default LoadingState;
