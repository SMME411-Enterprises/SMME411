import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 space-y-4" id="loading-spinner-container">
      <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" id="loading-spinner-icon" />
      <p className="text-sm font-mono text-slate-400 uppercase tracking-widest animate-pulse">Loading Hub...</p>
    </div>
  );
}
