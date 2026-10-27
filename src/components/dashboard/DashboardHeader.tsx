// src/components/dashboard/DashboardHeader.tsx
import React from 'react';
import { Calendar, RefreshCw } from 'lucide-react';
import { BusinessInfo } from '../../types';
import { ComplianceStatusBadge } from '../compliance/ComplianceStatusBadge';

interface DashboardHeaderProps {
  businessInfo?: BusinessInfo;
  onRefresh?: () => void;
  onNavigateToCompliance?: () => void;
}

export function DashboardHeader({ businessInfo, onRefresh, onNavigateToCompliance }: DashboardHeaderProps) {
  const currentDate = new Date().toLocaleDateString('en-ZA', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950 border-b border-slate-900 px-6 py-5">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-md uppercase tracking-wider font-bold inline-block">
            SMME Workspace Console
          </span>
          <ComplianceStatusBadge 
            businessInfo={businessInfo} 
            size="sm" 
            onNavigateToCompliance={onNavigateToCompliance}
          />
        </div>
        <h1 className="text-xl font-black text-slate-100 mt-1 tracking-tight">
          Welcome, {businessInfo?.owner || 'SMME Officer'}
        </h1>
        <p className="text-xxs text-slate-400 mt-0.5">
          Managing workspace credentials for <strong className="text-slate-200">{businessInfo?.name || 'Local SMME'}</strong>.
        </p>
      </div>

      <div className="flex items-center gap-3 self-start sm:self-auto">
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-400 text-xxs font-mono">
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          {currentDate}
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            title="Refresh statistics"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default DashboardHeader;
