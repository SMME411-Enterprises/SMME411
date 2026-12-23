// src/components/funding/funder-hub/DashboardTabsBar.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. Covers the subtabs nav (pipeline/portfolio/
// transacting, with progressive-disclosure locks from
// src/lib/journey/roleProgress.ts) and the pipeline-only filter
// selects that sit in the same bar.
import React from 'react';
import { Lock } from 'lucide-react';

export type FunderDashboardTab = 'pipeline' | 'portfolio' | 'transacting';

export interface PipelineFilters {
  minScore: number;
  loanSizeRange: string;
  location: string;
}

interface DashboardTabsBarProps {
  dashboardTab: FunderDashboardTab;
  setDashboardTab: (tab: FunderDashboardTab) => void;
  pendingCount: number;
  activeLoanCount: number;
  transactionCount: number;
  portfolioLocked: boolean;
  transactingLocked: boolean;
  filters: PipelineFilters;
  setFilters: (filters: PipelineFilters) => void;
}

export function DashboardTabsBar({
  dashboardTab,
  setDashboardTab,
  pendingCount,
  activeLoanCount,
  transactionCount,
  portfolioLocked,
  transactingLocked,
  filters,
  setFilters
}: DashboardTabsBarProps) {
  return (
    <div className="border-b border-slate-800/80 bg-slate-950 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
      <div className="flex gap-2">
        <button
          onClick={() => setDashboardTab('pipeline')}
          className={`text-xxs font-black px-4.5 py-2 rounded-xl uppercase tracking-wider border cursor-pointer transition-all ${
            dashboardTab === 'pipeline'
              ? 'bg-blue-600/10 border-blue-600 text-blue-400 shadow-sm'
              : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-400'
          }`}
        >
          Verified pipeline ({pendingCount})
        </button>

        <button
          onClick={() => !portfolioLocked && setDashboardTab('portfolio')}
          disabled={portfolioLocked}
          title={portfolioLocked ? 'Unlocks once you have approved your first application' : undefined}
          className={`text-xxs font-black px-4.5 py-2 rounded-xl uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
            portfolioLocked
              ? 'border-slate-800 text-slate-600 cursor-not-allowed opacity-60'
              : dashboardTab === 'portfolio'
              ? 'bg-emerald-600/10 border-emerald-600 text-emerald-400 shadow-sm cursor-pointer'
              : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-400 cursor-pointer'
          }`}
        >
          {portfolioLocked && <Lock className="w-3 h-3" />}
          Active SMME Portfolio ({activeLoanCount})
        </button>

        <button
          onClick={() => !transactingLocked && setDashboardTab('transacting')}
          disabled={transactingLocked}
          title={transactingLocked ? 'Unlocks once a real disbursement has been confirmed' : undefined}
          className={`text-xxs font-black px-4.5 py-2 rounded-xl uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
            transactingLocked
              ? 'border-slate-800 text-slate-600 cursor-not-allowed opacity-60'
              : dashboardTab === 'transacting'
              ? 'bg-indigo-600/10 border-indigo-600 text-indigo-400 shadow-sm cursor-pointer'
              : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-400 cursor-pointer'
          }`}
        >
          {transactingLocked && <Lock className="w-3 h-3" />}
          Fee Transactions ({transactionCount})
        </button>
      </div>

      {dashboardTab === 'pipeline' && (
        <div className="flex flex-wrap items-center gap-2 text-xxs font-sans font-medium text-slate-400">
          <span className="text-[10px] font-mono text-slate-500 uppercase font-black">Filter Queue:</span>

          <select
            value={filters.minScore}
            onChange={e => setFilters({ ...filters, minScore: Number(e.target.value) })}
            className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg focus:outline-none"
          >
            <option value="400">Min Score: 400</option>
            <option value="600">Min Score: 600 (Silver)</option>
            <option value="700">Min Score: 700 (Funding Ready)</option>
          </select>

          <select
            value={filters.loanSizeRange}
            onChange={e => setFilters({ ...filters, loanSizeRange: e.target.value })}
            className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg focus:outline-none"
          >
            <option value="all">Capital Size: Any</option>
            <option value="small">Under R 30,000</option>
            <option value="medium">R 30,000 - R 100,000</option>
            <option value="large">Above R 100,000</option>
          </select>
        </div>
      )}
    </div>
  );
}
