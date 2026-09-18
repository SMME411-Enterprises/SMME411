export const VISUAL_TOKENS = {
  // Cards - Single source of truth
  card: {
    base: 'bg-slate-900 rounded-xl shadow-sm border border-slate-800',
    padding: 'p-6',
    hover: 'hover:shadow-md transition-shadow hover:border-slate-700',
  },
  
  // Typography - Single source of truth
  typography: {
    h1: 'text-3xl font-bold tracking-tight text-white',
    h2: 'text-2xl font-bold tracking-tight text-white',
    h3: 'text-xl font-semibold text-slate-100',
    h4: 'text-lg font-semibold text-slate-200',
    body: 'text-base text-slate-300',
    bodySmall: 'text-sm text-slate-400',
    caption: 'text-xs text-slate-500 font-mono',
    label: 'text-sm font-medium text-slate-300',
  },
  
  // Buttons - Single source of truth
  button: {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-500 focus:ring-2 focus:ring-indigo-500 font-bold transition-all',
    secondary: 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700 font-bold transition-all',
    outline: 'border border-slate-800 text-slate-300 hover:bg-slate-850 font-bold transition-all',
    ghost: 'text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-all',
    danger: 'bg-rose-600 text-white hover:bg-rose-500 font-bold transition-all',
  },
  
  // Spacing - Single source of truth
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
    '3xl': '64px',
    '4xl': '96px',
  },
  
  // Colors - Single source of truth
  colors: {
    primary: { 50: '#EEF2FF', 500: '#6366F1', 700: '#4338CA' },
    secondary: { 50: '#F8FAFC', 500: '#64748B', 700: '#334155' },
    success: { 50: '#F0FDF4', 500: '#22C55E', 700: '#15803D' },
    warning: { 50: '#FFFBEB', 500: '#F59E0B', 700: '#B45309' },
    error: { 50: '#FEF2F2', 500: '#EF4444', 700: '#B91C1C' },
    neutral: { 50: '#F9FAFB', 500: '#6B7280', 900: '#111827' },
  },
};
