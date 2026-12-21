// src/components/admin/ops-console/TerminalTab.tsx
//
// Extracted from OpsConsole.tsx -- see OverviewTab.tsx for context on
// this split. The command parser itself (handleTerminalSubmit) and the OS
// tuning simulation (handleRunOSAudit) stay in the parent -- this is pure
// presentation of their output state.
import React from 'react';
import { Sliders, Cpu } from 'lucide-react';
import { Card } from '../../ui/Card';

interface TuningMetrics {
  threadContention: string;
  bufferHitRate: string;
  gcCycleTime: string;
  ioQueueDepth: string;
  isOptimized: boolean;
}

interface TerminalTabProps {
  terminalHistory: string[];
  terminalInput: string;
  setTerminalInput: (value: string) => void;
  onTerminalSubmit: (e: React.FormEvent) => void;
  isAuditing: boolean;
  auditStepText: string;
  auditProgress: number;
  onRunOSAudit: () => void;
  tuningMetrics: TuningMetrics;
}

export function TerminalTab({
  terminalHistory,
  terminalInput,
  setTerminalInput,
  onTerminalSubmit,
  isAuditing,
  auditStepText,
  auditProgress,
  onRunOSAudit,
  tuningMetrics
}: TerminalTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="cmd-terminal-tab">

      {/* Main terminal screen */}
      <Card radius="3xl" className="lg:col-span-2 flex flex-col h-[520px] select-text">
        <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4 font-mono select-none">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500"></div>
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="font-mono text-xxs text-slate-400 ml-2">Kernel Terminal: trados@township-os:~</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 font-mono text-[8px] text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            SYSTEM ACTIVE
          </div>
        </div>

        {/* Print out output streams */}
        <div className="flex-grow overflow-y-auto bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xxs text-emerald-400 space-y-1.5 min-h-0 select-text scrollbar-thin">
          {terminalHistory.map((line, idx) => {
            if (line.startsWith('trados@township-os:~$')) {
              return (
                <div key={idx} className="text-slate-100 font-bold mt-2 font-mono">
                  {line}
                </div>
              );
            }
            return (
              <div key={idx} className="whitespace-pre-wrap leading-relaxed font-mono">
                {line}
              </div>
            );
          })}
        </div>

        {/* Input field */}
        <form onSubmit={onTerminalSubmit} className="mt-4 flex gap-2 font-mono">
          <span className="font-mono text-xxs text-indigo-400 font-bold shrink-0 self-center">
            trados@township-os:~$
          </span>
          <input
            type="text"
            placeholder="Type 'help' to review diagnostic commands..."
            value={terminalInput}
            onChange={(e) => setTerminalInput(e.target.value)}
            className="grow bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xxs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 rounded-xl text-xxs font-mono font-bold flex items-center gap-1 cursor-pointer transition-all shrink-0"
          >
            EXECUTE
          </button>
        </form>
      </Card>

      {/* Right diagnostic panel */}
      <div className="space-y-6">

        {/* System Tune-up Card */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-4">
          <div className="space-y-1">
            <h3 className="text-slate-100 font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-emerald-400" /> Kernel Tuning Optimizer
            </h3>
            <p className="text-[10px] text-slate-400">
              Execute standard index optimization, reclaim memory gaps and analyze process queue locks.
            </p>
            <p className="text-[10px] text-amber-400 font-mono mt-1">
              [SIMULATED] No real OS tuning daemon is connected -- the metrics below are a fixed demo result, not a live diagnostic.
            </p>
          </div>

          {/* Loader */}
          {isAuditing ? (
            <div className="space-y-2 p-4 bg-slate-900/60 rounded-2xl border border-slate-800">
              <div className="flex justify-between text-[10px] font-mono text-emerald-400">
                <span className="font-mono">{auditStepText}</span>
                <span className="font-mono">{auditProgress}%</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="bg-gradient-to-r from-teal-500 to-indigo-500 h-full transition-all duration-300" style={{ width: `${auditProgress}%` }}></div>
              </div>
            </div>
          ) : (
            <button
              onClick={onRunOSAudit}
              className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white font-bold py-2.5 rounded-xl text-xxs font-mono flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
            >
              <Cpu className="w-4 h-4 animate-spin-slow" />
              RUN FULL KERNEL TUNEUP
            </button>
          )}

          {/* Tuning stats */}
          <Card radius="2xl" padding="sm" className="font-mono text-xxs space-y-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Thread Lock Contention:</span>
              <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-200 font-mono"}>
                {tuningMetrics.threadContention}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Buffer Cache Hit Rate:</span>
              <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-200 font-mono"}>
                {tuningMetrics.bufferHitRate}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">GC Cycle Interruption:</span>
              <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-200 font-mono"}>
                {tuningMetrics.gcCycleTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Disk I/O Latency Index:</span>
              <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-200 font-mono"}>
                {tuningMetrics.ioQueueDepth}
              </span>
            </div>
          </Card>
        </div>

        {/* Quick OS commands instructions */}
        <div className="bg-slate-950/60 border border-slate-800/80 p-5 rounded-3xl space-y-3 font-mono text-[10px] text-slate-400">
          <h4 className="text-slate-200 font-bold uppercase text-[9px] tracking-wider">Terminal Cheat Sheet</h4>
          <ul className="space-y-1.5 list-disc list-inside">
            <li><strong className="text-indigo-400 font-mono">uname -a</strong> - Kernel diagnostic details</li>
            <li><strong className="text-indigo-400 font-mono">ps -aux</strong> - Check active PM2/Python processes</li>
            <li><strong className="text-indigo-400 font-mono">top</strong> - Real-time processing telemetry</li>
            <li><strong className="text-indigo-400 font-mono">df -h</strong> - Direct file storage partition maps</li>
            <li><strong className="text-indigo-400 font-mono">env</strong> - Safe environment config keys</li>
            <li><strong className="text-indigo-400 font-mono">netstat</strong> - View port bindings (PORT 3000)</li>
          </ul>
        </div>

      </div>

    </div>
  );
}
