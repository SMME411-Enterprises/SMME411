import React from 'react';

export const TOUCH_TARGETS = {
  // Minimum touch targets (WCAG)
  minSize: 44, // pixels
  
  // Spacing between touch targets
  minSpacing: 8, // pixels
  
  // Forms
  input: {
    minHeight: 48,
    padding: '12px 16px',
    fontSize: 16, // Prevents iOS zoom
  },
  
  // Buttons
  button: {
    minHeight: 48,
    minWidth: 48,
    padding: '12px 20px',
  },
};

export function MobileSafeInput({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full min-h-[48px] px-4 py-3 text-base border border-slate-800 bg-slate-950 text-slate-100 rounded-xl focus:border-indigo-500 focus:outline-none ${className}`}
      {...props}
    />
  );
}

export function MobileSafeButton({ children, className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`min-h-[48px] min-w-[48px] px-5 py-3 text-base font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all active:scale-98 cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
