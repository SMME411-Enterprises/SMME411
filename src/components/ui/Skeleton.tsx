// src/components/ui/Skeleton.tsx
import React from 'react';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-slate-800 rounded ${className}`} />
  );
}

export function SkeletonCard() {
  return (
    <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-4">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}
