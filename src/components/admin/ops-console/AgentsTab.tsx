// src/components/admin/ops-console/AgentsTab.tsx
//
// Extracted from OpsConsole.tsx -- see OverviewTab.tsx for context on
// this split. Platform-wide agent workforce ops (see the parent's
// runAgentDailyOps/runAgentWeeklyOps comment for why this uses the
// admin-wide endpoints rather than the business-owner-scoped
// AgentOrchestratorPanel).
import React from 'react';
import { RefreshCw, Loader2 } from 'lucide-react';
import { Card } from '../../ui/Card';
import { StatusBadge } from '../../ui/StatusBadge';

interface AgentOpsLogEntry {
  id: string;
  operation_type: string;
  status: string;
  summary?: string;
  created_at: string;
}

interface AgentsTabProps {
  runningDailyOps: boolean;
  runningWeeklyOps: boolean;
  onRunDailyOps: () => void;
  onRunWeeklyOps: () => void;
  agentOpsLog: AgentOpsLogEntry[];
  agentOpsLogLoading: boolean;
  onRefreshLog: () => void;
}

export function AgentsTab({
  runningDailyOps,
  runningWeeklyOps,
  onRunDailyOps,
  onRunWeeklyOps,
  agentOpsLog,
  agentOpsLogLoading,
  onRefreshLog
}: AgentsTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="cmd-agents-tab">
      <Card radius="3xl" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-100">AI Agent Workforce -- Platform Operations</h3>
            <p className="text-xs text-slate-400 mt-1">
              Runs the real daily/weekly agent workforce (CEO, Marketing, Analytics, Content, Partnerships, Sales, Compliance, Customer Success) across every business on the platform. These same operations also run automatically on a server interval -- this is a manual on-demand trigger for an admin, not a separate/fake pipeline.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onRunDailyOps}
              disabled={runningDailyOps}
              className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-2 transition-colors"
            >
              {runningDailyOps && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Run Daily Operations Now
            </button>
            <button
              onClick={onRunWeeklyOps}
              disabled={runningWeeklyOps}
              className="py-2 px-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 text-xs font-bold rounded-lg flex items-center gap-2 transition-colors"
            >
              {runningWeeklyOps && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Run Weekly Operations Now
            </button>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[11px] font-extrabold text-slate-300 uppercase tracking-widest">Recent Runs</h4>
            <button onClick={onRefreshLog} className="text-[10px] font-mono text-slate-500 hover:text-slate-300 flex items-center gap-1">
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
          </div>
          {agentOpsLogLoading ? (
            <p className="text-xs text-slate-500 font-mono flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading...</p>
          ) : agentOpsLog.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono">No agent workforce runs recorded yet.</p>
          ) : (
            <div className="space-y-1.5">
              {agentOpsLog.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between text-xs bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2">
                  <span className="text-slate-300 font-mono">{entry.operation_type}{entry.summary ? ` -- ${entry.summary}` : ''}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge tone={entry.status === 'success' ? 'success' : entry.status === 'failed' ? 'error' : 'info'} size="xs" label={entry.status} />
                    <span className="text-slate-500 font-mono">{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
