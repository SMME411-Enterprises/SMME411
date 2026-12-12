// src/components/ui/StatusBadge.tsx
//
// Shared status pill. ~95 components across the app hand-roll this same
// shape (rounded-full, px-2 to px-2.5, py-0.5, border + /10 background
// in the status color, uppercase font-mono text) with no single shared
// component to import -- this is that component. `tone` picks the
// semantic color; `rose` is used for 'error' (not `red`) because that's
// the dominant real-world convention across the codebase (143 files vs
// 28), and `emerald` for 'success' (253 files, the clear majority).
import React from 'react';

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone: StatusTone;
  icon?: React.ReactNode;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  id?: string;
}

const TONE_STYLES: Record<StatusTone, string> = {
  success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  error: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  info: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  neutral: 'bg-slate-800 text-slate-400 border-slate-700',
};

const SIZE_STYLES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'text-[9px] px-2 py-0.5 gap-1',
  sm: 'text-[10px] px-2.5 py-0.5 gap-1.5',
  md: 'text-xs px-3 py-1 gap-1.5',
};

export function StatusBadge({
  label,
  tone,
  icon,
  size = 'sm',
  className = '',
  id,
}: StatusBadgeProps) {
  return (
    <span
      id={id}
      className={`inline-flex items-center rounded-full border font-mono font-bold uppercase tracking-wider ${TONE_STYLES[tone]} ${SIZE_STYLES[size]} ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}

export default StatusBadge;
