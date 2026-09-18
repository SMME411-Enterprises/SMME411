import React from 'react';

export function UserAvatar() {
  return (
    <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shadow-sm">
        TM
      </div>
      <div className="hidden sm:block text-left leading-none">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Thabo M.</div>
        <div className="text-[10px] text-slate-400 font-mono mt-0.5">thabo@smme411.co.za</div>
      </div>
    </div>
  );
}

export interface TabButtonProps {
  label: string;
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
}

export function TabButton({ label, active, onClick, icon }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
        active
          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shadow-sm'
          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
