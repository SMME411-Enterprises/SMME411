// src/components/admin/governance/AuditLogsTab.tsx
//
// Extracted from OwnerGovernanceHub.tsx -- see StakeholdersTab.tsx for
// context. Reads governance_audit_logs (migration 484) via the
// parent's refreshData/stakeholderStore.getAuditLogs(); purely
// presentational here.
import React from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import { GovernanceAuditLog } from '../../../lib/stakeholder-management';

interface AuditLogsTabProps {
  auditLogs: GovernanceAuditLog[];
  onRefresh: () => void;
}

export function AuditLogsTab({ auditLogs, onRefresh }: AuditLogsTabProps) {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            System Governance Audit Trail & Operations Log
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable chronological ledger of every stakeholder onboarding, removal, and system-wide parameter adjustment.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Log</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300 font-sans border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-500">
              <th className="py-2.5 px-3">Timestamp</th>
              <th className="py-2.5 px-3">Action</th>
              <th className="py-2.5 px-3">Target Entity</th>
              <th className="py-2.5 px-3">Change Details</th>
              <th className="py-2.5 px-3">Executed By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-sans">
            {auditLogs.map(log => {
              const severityBadge =
                log.severity === 'critical' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                log.severity === 'warning' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                'bg-blue-500/20 text-blue-300 border-blue-500/40';

              return (
                <tr key={log.id} className="hover:bg-slate-950/40 transition-colors">
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('en-ZA', { dateStyle: 'short', timeStyle: 'medium' })}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${severityBadge}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-100 whitespace-nowrap">
                    {log.targetName}
                  </td>
                  <td className="py-3 px-3 text-slate-300 text-xs max-w-md">
                    {log.details}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-amber-400/90 whitespace-nowrap">
                    {log.executedBy}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
