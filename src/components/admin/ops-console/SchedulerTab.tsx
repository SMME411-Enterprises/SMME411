// src/components/admin/ops-console/SchedulerTab.tsx
//
// Extracted from OpsConsole.tsx -- see OverviewTab.tsx for context on
// this split. No real backend cron/daemon runner exists behind these
// tasks (see the parent's handleRunDaemon comment) -- all mutation
// handlers stay in the parent, this is pure presentation.
import React from 'react';
import { Clock, Play } from 'lucide-react';
import { StatusBadge } from '../../ui/StatusBadge';
import { Card } from '../../ui/Card';

interface DaemonTask {
  id: string;
  name: string;
  description: string;
  cron: string;
  status: string;
  lastRun: string;
  nextRun: string;
  avgDuration: string;
  logs: string[];
}

interface SchedulerTabProps {
  daemonTasks: DaemonTask[];
  onToggleDaemon: (taskId: string) => void;
  onUpdateDaemonCron: (taskId: string, newCron: string) => void;
  onRunDaemon: (taskId: string) => void;
}

export function SchedulerTab({
  daemonTasks,
  onToggleDaemon,
  onUpdateDaemonCron,
  onRunDaemon
}: SchedulerTabProps) {
  return (
    <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-scheduler-tab">

      <div className="border-b border-slate-800 pb-4 flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" /> System Daemon Cron Scheduler (Demo)
          </h2>
          <p className="text-xxs text-slate-400">
            Sample cron entries and sample run logs -- no real background jobs run from this panel.
          </p>
        </div>

        <StatusBadge
          tone="warning"
          size="md"
          label="Demo data"
          className="shrink-0"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {daemonTasks.map((task) => (
          <Card key={task.id} radius="2xl" padding="none" className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">

              {/* Header */}
              <div className="flex justify-between items-start gap-4">
                <div className="space-y-1 font-sans">
                  <h3 className="text-slate-100 font-black text-xs leading-tight font-mono">{task.name}</h3>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-sans">{task.description}</p>
                </div>

                <button
                  onClick={() => onToggleDaemon(task.id)}
                  className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase shrink-0 border select-none transition-all cursor-pointer font-mono ${
                    task.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                  }`}
                >
                  {task.status.toUpperCase()}
                </button>
              </div>

              {/* Operational Settings */}
              <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-900 font-mono text-xxs">
                <div>
                  <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">CRON EXPRESSION</span>
                  <input
                    type="text"
                    defaultValue={task.cron}
                    onBlur={(e) => onUpdateDaemonCron(task.id, e.target.value)}
                    className="bg-transparent border-b border-dashed border-slate-700 text-slate-200 focus:outline-none focus:border-indigo-500 text-xxs font-bold py-0.5 w-full font-mono"
                    title="Press Tab or click away to save new cron schedule"
                  />
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">AVG DURATION</span>
                  <strong className="text-slate-300 font-mono">{task.avgDuration}</strong>
                </div>
                <div className="col-span-2 border-t border-slate-800 pt-2 mt-1">
                  <div className="flex justify-between font-mono">
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">LAST EXECUTION</span>
                      <span className="text-slate-300 text-[10px] font-mono">{task.lastRun}</span>
                    </div>
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">NEXT RUN</span>
                      <span className="text-indigo-400 text-[10px] font-bold font-mono">{task.nextRun}</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Log list */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800 font-mono">
              <span className="text-[8px] font-extrabold uppercase tracking-widest text-slate-500 block font-mono">TRACE DAEMON LOGS</span>
              <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 text-[8.5px] text-zinc-400 select-all max-h-24 overflow-y-auto space-y-1 font-mono">
                {task.logs.map((log, lidx) => (
                  <div key={lidx} className="leading-relaxed font-mono">{log}</div>
                ))}
              </div>
            </div>

            {/* Force Run */}
            <button
              onClick={() => onRunDaemon(task.id)}
              disabled={task.status !== 'active'}
              className={`w-full py-1.5 rounded-xl font-bold font-mono text-[9px] flex items-center justify-center gap-1.5 transition-all ${
                task.status === 'active'
                  ? 'bg-slate-800 hover:bg-slate-800 text-indigo-400 border border-slate-800 hover:text-slate-100 cursor-pointer'
                  : 'bg-slate-900 text-slate-500 border border-transparent cursor-not-allowed'
              }`}
            >
              <Play className="w-3 h-3" />
              FORCE RUN DAEMON ONCE
            </button>

          </Card>
        ))}
      </div>

    </div>
  );
}
