// src/components/dashboard/idea-validator/ValidationResultsPanel.tsx
//
// Extracted from IdeaValidatorTool.tsx -- see IdeaInputForm.tsx for
// context. The right-column results panel: loading/empty states, the
// score/prospects header, the 3-way results tab nav, dispatch to
// BlueprintTab/FinancialsTab/SwotTab, and the bottom action bar
// (preview plan / download / apply-to-business).
import React from 'react';
import { Loader2, Shield, Award, UserCheck, BookOpen, Download, CheckCircle, Gauge, Sparkles } from 'lucide-react';
import { BlueprintTab } from './BlueprintTab';
import { FinancialsTab } from './FinancialsTab';
import { SwotTab } from './SwotTab';

interface ValidationResultsPanelProps {
  isValidating: boolean;
  validationResult: any;
  ideaName: string;
  resultsTab: 'blueprint' | 'financials' | 'swot';
  setResultsTab: (tab: 'blueprint' | 'financials' | 'swot') => void;
  checkedSteps: boolean[];
  onStepCheck: (index: number) => void;
  launchProgressPercentage: number;
  communityInterestLevel: number;
  monthlySalesVolumeAdjusted: number | null;
  setMonthlySalesVolumeAdjusted: (v: number) => void;
  unitSellingPrice: string;
  unitCostPrice: string;
  capitalAvailable: string;
  strategicFocus: string;
  competitorDensity: string;
  onPreviewPlan: () => void;
  onDownloadPlaybook: () => void;
  onApplyToActiveBusiness: () => void;
}

export function ValidationResultsPanel({
  isValidating,
  validationResult,
  ideaName,
  resultsTab,
  setResultsTab,
  checkedSteps,
  onStepCheck,
  launchProgressPercentage,
  communityInterestLevel,
  monthlySalesVolumeAdjusted,
  setMonthlySalesVolumeAdjusted,
  unitSellingPrice,
  unitCostPrice,
  capitalAvailable,
  strategicFocus,
  competitorDensity,
  onPreviewPlan,
  onDownloadPlaybook,
  onApplyToActiveBusiness
}: ValidationResultsPanelProps) {
  return (
    <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 flex flex-col min-h-[480px] justify-between relative overflow-hidden" id="validation-prospects-view">

      {isValidating ? (
        <div className="flex-grow flex flex-col items-center justify-center text-center space-y-4 animate-pulse select-none">
          <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
          <div className="space-y-2">
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-widest">AI & ECONOMIC ENGINES ACTIVE...</h4>
            <p className="text-[10px] text-slate-500 max-w-sm font-mono leading-relaxed px-4">
              Evaluating Western Cape bylaws compliance checklists, processing competitor spatial densities, compiling industry average gross margins, and mapping 4 tactical stages to unlock immediate local micro-finance.
            </p>
          </div>
        </div>
      ) : validationResult ? (
        <div className="space-y-6 flex-grow flex flex-col justify-between">

          {/* HEADER STATUS IN RESULT */}
          <div className="space-y-3.5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-900 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-extrabold text-sm text-slate-200">{ideaName}</h4>
                  {validationResult.analysisSource === 'ai' ? (
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                      AI Analysis
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-slate-800 border border-slate-700 text-slate-400" title="AI analysis unavailable -- this is a generic sector-based estimate, not tailored to your specific description.">
                      Rule-Based Estimate
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5 leading-relaxed">{validationResult.tagline}</p>
              </div>

              <div className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 ${validationResult.prospectBg}`}>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <div className="text-left">
                  <span className="text-[8px] text-slate-400 block uppercase font-mono tracking-tight leading-none">success chances</span>
                  <span className={`text-[11px] font-black uppercase ${validationResult.prospectColor} tracking-widest leading-none block mt-0.5`}>
                    {validationResult.prospects}
                  </span>
                </div>
              </div>
            </div>

            {/* THERMOMETER & HIGH-LEVEL PROSPECTS METRICS */}
            <div className="bg-slate-900/50 border border-slate-900 rounded-2xl p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xxs font-mono">
                    <span className="text-slate-400 uppercase font-black">Success Predictor Index</span>
                    <span className={`${validationResult.prospectColor} font-black text-xs`}>{validationResult.score}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="bg-gradient-to-r from-purple-500 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-1000"
                      style={{ width: `${validationResult.score}%` }}
                    ></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                    <span className="text-[7.5px] text-slate-500 block uppercase font-mono">Assessed Margins</span>
                    <span className="text-xs font-black text-indigo-400 font-mono mt-0.5 block">{validationResult.marginEstimate}</span>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                    <span className="text-[7.5px] text-slate-500 block uppercase font-mono">Est. Break-Even</span>
                    <span className="text-xs font-black text-indigo-400 font-mono mt-0.5 block">{validationResult.breakEvenDays}</span>
                  </div>
                </div>

              </div>

              {/* BYLAW AND FUNDABILITY SCORES */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-slate-900 pt-3 text-xxs">
                <div className="flex items-start gap-2">
                  <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-400 font-bold block uppercase text-[8px] font-mono leading-none">Regulatory Safety Clearance</span>
                    <span className="text-slate-300 mt-1 block leading-normal">{validationResult.regulatorySafety}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Award className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-400 font-bold block uppercase text-[8px] font-mono leading-none">Government Micro-Grant Pre-Score</span>
                    <span className="text-slate-300 mt-1 block leading-normal">{validationResult.microGrantScore}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* DYNAMIC BLUEPRINT SECTION - BRING TO LIFE */}
            <div className="space-y-4">
              {/* TAB BAR NAVIGATION */}
              <div className="flex border-b border-slate-900 gap-1" id="business-plan-results-tabs">
                <button
                  type="button"
                  onClick={() => setResultsTab('blueprint')}
                  className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                    resultsTab === 'blueprint'
                      ? 'border-indigo-500 text-slate-100'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  📋 Launch Playbook
                </button>
                <button
                  type="button"
                  onClick={() => setResultsTab('financials')}
                  className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                    resultsTab === 'financials'
                      ? 'border-indigo-500 text-slate-100'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  📊 Financial Planner
                </button>
                <button
                  type="button"
                  onClick={() => setResultsTab('swot')}
                  className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                    resultsTab === 'swot'
                      ? 'border-indigo-500 text-slate-100'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  🎯 SWOT Matrix
                </button>
              </div>

              {resultsTab === 'blueprint' && (
                <BlueprintTab
                  validationResult={validationResult}
                  checkedSteps={checkedSteps}
                  onStepCheck={onStepCheck}
                  launchProgressPercentage={launchProgressPercentage}
                />
              )}

              {resultsTab === 'financials' && (
                <FinancialsTab
                  validationResult={validationResult}
                  communityInterestLevel={communityInterestLevel}
                  monthlySalesVolumeAdjusted={monthlySalesVolumeAdjusted}
                  setMonthlySalesVolumeAdjusted={setMonthlySalesVolumeAdjusted}
                  unitSellingPrice={unitSellingPrice}
                  unitCostPrice={unitCostPrice}
                  capitalAvailable={capitalAvailable}
                  strategicFocus={strategicFocus}
                />
              )}

              {resultsTab === 'swot' && (
                <SwotTab
                  validationResult={validationResult}
                  communityInterestLevel={communityInterestLevel}
                  capitalAvailable={capitalAvailable}
                  strategicFocus={strategicFocus}
                  competitorDensity={competitorDensity}
                />
              )}
            </div>
          </div>

          {/* ACTION AREA TO MIGRATE LAUNCH ACTION */}
          <div className="pt-4 border-t border-slate-900 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="flex items-center gap-2 text-[10px] text-slate-500">
              <UserCheck className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Update your active dashboard spaza profile with this validated concept? Add +10 Trust Score.</span>
            </div>

            <div className="flex flex-wrap w-full sm:w-auto gap-2">
              <button
                onClick={onPreviewPlan}
                className="flex-1 sm:flex-none px-3.5 py-2.5 bg-indigo-950/80 hover:bg-indigo-900/80 border border-indigo-500/40 text-indigo-300 hover:text-white rounded-xl font-extrabold text-[10px] transition-all text-center flex items-center justify-center gap-1.5 select-none cursor-pointer"
                title="View printable formal business plan modal"
              >
                <BookOpen className="w-4 h-4 text-indigo-400" />
                Preview Full Plan
              </button>

              <button
                onClick={onDownloadPlaybook}
                className="flex-1 sm:flex-none px-3.5 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl font-extrabold text-[10px] text-slate-300 hover:text-slate-100 transition-all text-center flex items-center justify-center gap-1.5 select-none cursor-pointer"
                title="Download launch playbook as a text file"
              >
                <Download className="w-4 h-4" />
                Text (.txt)
              </button>

              <button
                onClick={onApplyToActiveBusiness}
                className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 rounded-xl font-extrabold text-[10px] text-white transition-all text-center flex items-center justify-center gap-1.5 select-none cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                Activate Space
              </button>
            </div>
          </div>

        </div>
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center text-center p-6 space-y-4 select-none">
          <div className="w-14 h-14 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center text-slate-500">
            <Gauge className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider">Predictor Readiness Standby</h4>
            <p className="text-[10px] text-slate-500 max-w-xs leading-normal">
              Define your township concept on the left pane and select "Forecast success prospects & build launch roadmap" to invoke active validation models.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-900 bg-slate-950 w-full text-left flex gap-3 text-xxs font-sans text-slate-400 leading-normal">
            <Sparkles className="w-5 h-5 text-yellow-400 shrink-0 fill-yellow-400/10" />
            <span>Our system cross-analyzes target profiles against live Cape Town municipal spatial data, shared trading pools, and wholesaler guidelines for maximum safety.</span>
          </div>
        </div>
      )}

    </div>
  );
}
