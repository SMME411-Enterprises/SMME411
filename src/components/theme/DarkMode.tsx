// src/components/theme/DarkMode.tsx
import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg border border-slate-700/50 bg-slate-900/60 text-slate-300 hover:text-slate-100 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-mono"
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
    >
      {isLight ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span>LIGHT</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-indigo-400" />
          <span>DARK</span>
        </>
      )}
    </button>
  );
}
