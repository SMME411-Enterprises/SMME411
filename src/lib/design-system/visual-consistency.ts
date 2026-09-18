// src/lib/design-system/visual-consistency.ts

export const VISUAL_CONSISTENCY = {
  // Unified spacing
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
  
  // Unified typography
  typography: {
    h1: 'text-3xl font-bold tracking-tight',
    h2: 'text-2xl font-bold tracking-tight',
    h3: 'text-xl font-semibold',
    h4: 'text-lg font-semibold',
    body: 'text-base',
    bodySmall: 'text-sm',
    caption: 'text-xs text-slate-400',
    label: 'text-sm font-medium text-slate-200',
  },
  
  // Unified card radius
  radius: {
    none: '0',
    sm: '4px',
    base: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    full: '9999px',
  },
  
  // Unified icon sizes
  iconSizes: {
    xs: '12px',
    sm: '16px',
    md: '20px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
  },
  
  // Unified buttons
  buttons: {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/20 font-medium transition-all cursor-pointer',
    secondary: 'bg-slate-800 text-slate-200 hover:bg-slate-700 font-medium transition-all cursor-pointer',
    outline: 'border border-slate-700 text-slate-300 hover:bg-slate-800/80 font-medium transition-all cursor-pointer',
    ghost: 'text-slate-300 hover:bg-slate-800/60 font-medium transition-all cursor-pointer',
    danger: 'bg-rose-600 text-white hover:bg-rose-500 font-medium transition-all cursor-pointer',
  },
};

// Component audit - ensure all components use these tokens
export const COMPONENT_AUDIT = {
  // Audit all dashboard components
  dashboards: [
    'MasterDashboard',
    'ValueDashboard',
    'BusinessDashboard',
    'TrustCentre',
    'FinancialTrustCentre',
    'FundingReadinessDashboard',
    'InvestorDashboard',
    'MunicipalityOS',
    'AgencyPortal',
    'SpazaDashboard',
  ],
  
  // Check each for consistency
  checks: [
    'Spacing', 'Typography', 'Radius', 'IconSizes', 
    'Headings', 'Tables', 'Buttons', 'EmptyStates', 'LoadingStates'
  ],
};
