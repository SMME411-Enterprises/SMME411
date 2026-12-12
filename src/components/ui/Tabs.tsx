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
          ? 'bg-blue-950/40 text-blue-400 light:bg-blue-50 light:text-blue-700 border border-blue-800/60 light:border-blue-200 shadow-sm'
          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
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
              ? 'bg-blue-900 text-blue-300 light:bg-blue-200 light:text-blue-800'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
