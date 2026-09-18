import React from 'react';

interface SkeletonLoaderProps {
  variant?: 'card' | 'text' | 'list' | 'table';
}

export function SkeletonLoader({ variant = 'card' }: SkeletonLoaderProps) {
  const renderContent = () => {
    switch (variant) {
      case 'text':
        return (
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-slate-800 rounded w-3/4" />
          </div>
        );
      case 'list':
        return (
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-slate-800 rounded w-full" />
            <div className="h-4 bg-slate-800 rounded w-5/6" />
            <div className="h-4 bg-slate-800 rounded w-4/6" />
          </div>
        );
      case 'table':
        return (
          <div className="animate-pulse space-y-2.5">
            <div className="h-8 bg-slate-850 rounded" />
            <div className="h-8 bg-slate-800 rounded mt-2" />
            <div className="h-8 bg-slate-800 rounded mt-2" />
          </div>
        );
      case 'card':
      default:
        return (
          <div className="animate-pulse p-5 bg-slate-900 border border-slate-850 rounded-2xl h-32 space-y-3">
            <div className="h-4 bg-slate-800 rounded w-1/3" />
            <div className="h-3 bg-slate-800 rounded w-2/3" />
            <div className="h-3 bg-slate-850 rounded w-1/2 mt-4" />
          </div>
        );
    }
  };

  return <div className="w-full">{renderContent()}</div>;
}

interface LoadingOverlayProps {
  message?: string;
}

export function LoadingOverlay({ message = 'Syncing double-ledger metrics...' }: LoadingOverlayProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-950/40 rounded-3xl border border-slate-900/60 max-w-md mx-auto space-y-4 animate-fade-in">
      <div className="relative flex items-center justify-center">
        <div className="animate-spin rounded-full h-9 w-9 border-t-2 border-b-2 border-indigo-500" />
        <div className="absolute rounded-full h-5 w-5 bg-indigo-500/10 animate-ping" />
      </div>
      <div className="space-y-1">
        <p className="text-xs font-mono font-bold text-slate-350 tracking-wider uppercase">Processing Event</p>
        <p className="text-xxs text-slate-500 font-mono">{message}</p>
      </div>
    </div>
  );
}
