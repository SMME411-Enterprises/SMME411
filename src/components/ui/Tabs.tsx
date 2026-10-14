import React from 'react';

export interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export interface TabProps {
  value: string;
  icon?: React.ReactNode | string;
  children: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

interface TabsContextType {
  selectedValue: string;
  onSelect: (value: string) => void;
}

const TabsContext = React.createContext<TabsContextType | undefined>(undefined);

export function Tabs({ value, onChange, children, className = '' }: TabsProps) {
  return (
    <TabsContext.Provider value={{ selectedValue: value, onSelect: onChange }}>
      <div className={`flex items-center gap-1 overflow-x-auto no-scrollbar py-2 ${className}`} role="tablist">
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export function Tab({ value, icon, children, badge, disabled = false }: TabProps) {
  const context = React.useContext(TabsContext);
  if (!context) {
    throw new Error('Tab must be used within a Tabs component');
  }

  const isSelected = context.selectedValue === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      disabled={disabled}
      onClick={() => context.onSelect(value)}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
        isSelected
          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60 shadow-sm'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60 border border-transparent'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {icon && (
        <span className="text-base flex items-center justify-center shrink-0">
          {icon}
        </span>
      )}
      <span>{children}</span>
      {badge !== undefined && (
        <span
          className={`ml-1 px-1.5 py-0.5 text-xs font-bold rounded-full ${
            isSelected
              ? 'bg-blue-200 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
