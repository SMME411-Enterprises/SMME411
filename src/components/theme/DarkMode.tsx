// src/components/theme/DarkMode.tsx
import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export function DarkModeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className="p-2 rounded-lg border border-slate-700/50 bg-slate-900/60 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-xs font-mono"
      title="Toggle theme mode"
    >
      {isDark ? (
        <>
          <Moon className="w-3.5 h-3.5 text-indigo-400" />
          <span>DARK</span>
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span>LIGHT</span>
        </>
      )}
    </button>
  );
}
