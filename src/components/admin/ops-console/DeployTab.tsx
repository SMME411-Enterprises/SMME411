// src/components/admin/ops-console/DeployTab.tsx
//
// Extracted from OpsConsole.tsx -- see OverviewTab.tsx for context on
// this split. The deploy pipeline itself is entirely simulated (see
// runOneClickDeployment in the parent, gated by isProductionEnv); this
// component is pure presentation.
import React from 'react';
import { Sliders, RefreshCw, Play } from 'lucide-react';

interface DeploymentHistoryEntry {
  id: string;
  version: string;
  date: string;
  status: string;
  deployedBy: string;
}

interface DeployTabProps {
  deploymentEnvironment: 'staging' | 'production';
  setDeploymentEnvironment: (env: 'staging' | 'production') => void;
  activePipelineStep: number;
  pipelineRunning: boolean;
  pipelineLogs: string[];
  onRunDeployment: () => void;
  onSyncMakeScenarios: () => void;
  deploymentHistory: DeploymentHistoryEntry[];
}

export function DeployTab({
  deploymentEnvironment,
  setDeploymentEnvironment,
  activePipelineStep,
  pipelineRunning,
  pipelineLogs,
  onRunDeployment,
  onSyncMakeScenarios,
  deploymentHistory
}: DeployTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="cmd-deploy-tab">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Deploy Pipeline Launcher */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <h3 className="font-extrabold text-sm text-slate-100 uppercase tracking-tight font-mono flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-400" />
                One-Click Pipeline Deployer
              </h3>
              <p className="text-xxs text-slate-400">Trigger standard Jest checks, CJS translations, schema seeding, and edge releases.</p>
            </div>

            <div className="flex gap-2 font-mono text-[9px]">
              <button
                onClick={() => setDeploymentEnvironment('staging')}
                className={`px-2 py-1 rounded-lg border ${deploymentEnvironment === 'staging' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
              >
                STAGING
              </button>
              <button
                onClick={() => setDeploymentEnvironment('production')}
                className={`px-2 py-1 rounded-lg border ${deploymentEnvironment === 'production' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
              >
                PRODUCTION
              </button>
            </div>
          </div>

          {/* Visual steps */}
          <div className="grid grid-cols-5 gap-2 text-center font-mono text-[10px]">
            {[
              { num: 1, label: 'Run Tests' },
              { num: 2, label: 'Webpack / Build' },
              { num: 3, label: 'Container Deploy' },
              { num: 4, label: 'Make.com Scenario Sync' },
              { num: 5, label: 'Live Heat check' }
            ].map(step => (
              <div key={step.num} className="space-y-2">
                <div className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center border font-bold text-xxs transition-all ${
                  activePipelineStep === step.num
                    ? 'bg-indigo-600 border-indigo-400 text-white animate-pulse shadow-md shadow-indigo-500/20'
                    : activePipelineStep > step.num
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}>
                  {activePipelineStep > step.num ? '✓' : step.num}
                </div>
                <span className="block text-[8px] text-slate-400 leading-tight truncate">{step.label}</span>
              </div>
            ))}
          </div>

          {/* Core trigger action */}
          <div className="flex gap-3 pt-2">
            <button
              disabled={pipelineRunning}
              onClick={onRunDeployment}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-extrabold uppercase py-3 px-6 rounded-xl grow text-xs font-mono tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              {pipelineRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {pipelineRunning ? 'DEPLOY PIPELINE IN PROGRESS...' : `DEPLOY LIVE WORKLOADS TO ${deploymentEnvironment.toUpperCase()}`}
            </button>

            <button
              onClick={onSyncMakeScenarios}
              className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold px-4 rounded-xl text-xxs font-mono shrink-0 cursor-pointer"
            >
              SYNC MAKE WORKFLOWS
            </button>
          </div>

          {/* Pipeline Live Activity */}
          <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-2 font-mono">
            <span className="text-[10px] text-indigo-400 font-bold uppercase">Dynamic build pipeline console outputs:</span>
            <div className="bg-slate-900/60 p-3 rounded-xl max-h-40 overflow-y-auto font-mono text-[9px] text-emerald-400 space-y-1 block">
              {pipelineLogs.length === 0 ? (
                <span className="text-slate-500">Pipeline idle. Launch live build pipeline to print console verification flags.</span>
              ) : (
                pipelineLogs.map((log, idx) => (
                  <div key={idx} className="leading-relaxed border-b border-slate-800/40 pb-0.5">{log}</div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Deploy history (Part 2.1 specs) */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 font-mono text-center flex flex-col justify-between">
          <div className="text-left">
            <h3 className="font-extrabold text-slate-100 text-xs uppercase tracking-wide">Historical deployments log (Sample)</h3>
            <span className="text-[9px] text-slate-500 block">Demo data -- not a real audit trail of system releases:</span>
          </div>

          <div className="divide-y divide-slate-800 h-72 overflow-y-auto max-h-72 text-left pr-1 scrollbar-none font-mono text-[9px]">
            {deploymentHistory.length === 0 ? (
              <span className="text-slate-500">No deployments yet -- nothing has ever actually been deployed from this console.</span>
            ) : deploymentHistory.map(dh => (
              <div key={dh.id} className="py-2.5 flex justify-between items-center bg-slate-950/20 p-2 rounded-xl mb-1.5 border border-slate-800/40">
                <div>
                  <div className="flex items-center gap-1">
                    <strong className="text-slate-100 text-[10px]">v{dh.version}</strong>
                    <span className="text-[8px] bg-slate-900 border border-slate-800 text-slate-400 px-1 rounded-sm uppercase">{dh.deployedBy.split(' ')[0]}</span>
                  </div>
                  <span className="text-[8px] text-slate-500 mt-1 block">{dh.date}</span>
                </div>

                <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                  dh.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : dh.status === 'simulated' ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'
                }`}>
                  {dh.status === 'simulated' ? 'simulated -- no real deploy' : dh.status}
                </span>
              </div>
            ))}
          </div>

          <div className="text-[8px] text-slate-400 italic font-sans text-left leading-normal p-2 bg-slate-950 border border-slate-800 rounded-xl">
            [SIMULATED] No real hosting platform is connected -- a failed step here logs a simulated rollback message only, nothing is actually rolled back.
          </div>
        </div>

      </div>

    </div>
  );
}
