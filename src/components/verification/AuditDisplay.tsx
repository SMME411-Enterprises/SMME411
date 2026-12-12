import React from 'react';
import { Activity, ChevronDown, ChevronUp, Loader2, Calendar } from 'lucide-react';

interface AuditDisplayProps {
  digitalAudits: any[];
  isDigitalAuditsExpanded: boolean;
  setIsDigitalAuditsExpanded: (b: boolean) => void;
  audits: any[];
  auditsLoading: boolean;
  isAuditsExpanded: boolean;
  setIsAuditsExpanded: (b: boolean) => void;
  verificationId: string;
}

export const AuditDisplay: React.FC<AuditDisplayProps> = ({
  digitalAudits,
  isDigitalAuditsExpanded,
  setIsDigitalAuditsExpanded,
  audits,
  auditsLoading,
  isAuditsExpanded,
  setIsAuditsExpanded,
  verificationId,
}) => {
  return (
    <div className="space-y-6">
      {/* Section: Recent Digital Audits (Collapsible) */}
      <div className="pt-6 border-t border-slate-800/80 space-y-3" id="recent-digital-audits-container">
        <button
          type="button"
          id="btn-toggle-digital-audits"
          onClick={() => setIsDigitalAuditsExpanded(!isDigitalAuditsExpanded)}
          className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/40 hover:bg-slate-950/85 border border-slate-800/80 hover:border-slate-800/90 transition-all duration-300 text-left group cursor-pointer focus:outline-none"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform duration-300">
              <Activity size={15} />
            </div>
            <div>
              <h3 className="text-xs uppercase font-mono tracking-wider font-extrabold text-slate-200">
                Recent Digital Audits
              </h3>
              <p className="text-[9px] text-slate-500 font-mono">
                {digitalAudits.length} cryptographic audit events logged
              </p>
            </div>
          </div>
          <div className="text-slate-500 group-hover:text-slate-300 transition-colors">
            {isDigitalAuditsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </button>

        {isDigitalAuditsExpanded && (
          <div className="digital-audits-content bg-slate-950/20 border border-slate-900 rounded-2xl p-4 md:p-5 space-y-3.5 animate-fade-in">
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
              Ledger of live cryptographic checks executed by automated platform background agents or authorized partner authority nodes.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-[9px] text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[8px]">
                    <th className="pb-2 font-extrabold text-slate-500">Timestamp</th>
                    <th className="pb-2 font-extrabold text-slate-500">Auditor</th>
                    <th className="pb-2 font-extrabold text-slate-500">Outcome / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {digitalAudits.map((audit) => (
                    <tr key={audit.id} className="hover:bg-slate-900/30 transition-colors">
                      <td className="py-2.5 text-slate-400 whitespace-nowrap pr-2">
                        {audit.timestamp}
                      </td>
                      <td className="py-2.5 text-slate-100 font-bold pr-2">
                        {audit.auditor}
                      </td>
                      <td className="py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-extrabold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {audit.outcome}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Compliance Audits Timeline Section */}
      <div className="pt-6 border-t border-slate-800/80 space-y-3" id="compliance-audits-timeline-container">
        <button
          type="button"
          id="btn-toggle-audits-timeline"
          onClick={() => setIsAuditsExpanded(!isAuditsExpanded)}
          className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/40 hover:bg-slate-950/85 border border-slate-800/80 hover:border-slate-800/90 transition-all duration-300 text-left group cursor-pointer focus:outline-none"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform duration-300">
              <Activity size={15} className="animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs uppercase font-mono tracking-wider font-extrabold text-slate-200">
                Compliance Audit Trail Timeline
              </h3>
              <p className="text-[9px] text-slate-500 font-mono">
                {auditsLoading ? 'Synchronizing records...' : `${audits.length} official compliance audits verified`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {auditsLoading && <Loader2 size={12} className="animate-spin text-slate-500" />}
            <div className="text-slate-500 group-hover:text-slate-300 transition-colors">
              {isAuditsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
          </div>
        </button>

        {isAuditsExpanded && (
          <div className="audits-timeline-content bg-slate-950/20 border border-slate-900 rounded-2xl p-4 md:p-5 space-y-4 animate-fade-in">
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
              Below is a real-time ledger feed of regulatory, digital, and biometric compliance audits logged on the SMME411 Trust Network for this business ID (<span className="font-mono text-indigo-400 text-[9px]">{verificationId}</span>).
            </p>

            {auditsLoading ? (
              <div className="flex flex-col items-center justify-center py-8 space-y-2">
                <Loader2 size={24} className="animate-spin text-indigo-500" />
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Fetching Ledger History...</span>
              </div>
            ) : audits.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-800 rounded-xl">
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">No audits recorded for this enterprise.</p>
              </div>
            ) : (
              <div className="relative border-l border-slate-800 pl-5 ml-3 space-y-5 py-2" id="compliance-audits-timeline-flow">
                {audits.map((auditItem, index) => {
                  const points = Number(auditItem.points_added || 0);
                  const compNames: Record<string, string> = {
                    identityVerification: 'IDENTITY (KYC)',
                    businessVerification: 'CIPC STATUS',
                    compliance: 'SARS COMPLIANCE',
                    bankingVerification: 'BANK VERIFICATION',
                    fundingReadiness: 'FUNDING AUDIT',
                    certification: 'TRADER CERTIFICATE',
                    platformActivity: 'LEDGER ACTIVITY'
                  };
                  const componentLabel = compNames[auditItem.component] || String(auditItem.component).toUpperCase();
                  const formattedDate = new Date(auditItem.created_at || Date.now()).toLocaleDateString('en-ZA', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  });

                  return (
                    <div key={auditItem.id || index} className="relative group/audit-node space-y-1.5" id={`audit-node-${auditItem.id || index}`}>
                      {/* Circle bullet node on line */}
                      <div className={`absolute -left-[25.5px] top-1 w-2.5 h-2.5 rounded-full border transition-all duration-300 ${
                        points > 0 
                          ? 'bg-emerald-400 border-emerald-500/40 shadow-[0_0_8px_rgba(52,211,153,0.3)] group-hover/audit-node:scale-110' 
                          : 'bg-indigo-400 border-indigo-500/40 shadow-[0_0_8px_rgba(129,140,248,0.3)] group-hover/audit-node:scale-110'
                      }`} />

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-900/40 pb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[9px] font-black font-mono tracking-widest bg-slate-950 px-2 py-0.5 rounded text-slate-400 border border-slate-800">
                            {componentLabel}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                            <Calendar size={10} /> {formattedDate}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap font-mono text-[9px]">
                          {points > 0 ? (
                            <span className="bg-emerald-950/50 border border-emerald-900/60 text-emerald-400 px-2 py-0.5 rounded font-extrabold">
                              +{points} PTS
                            </span>
                          ) : (
                            <span className="bg-indigo-950/50 border border-indigo-900/60 text-indigo-400 px-2 py-0.5 rounded font-extrabold">
                              SHARE CONFIRMATION
                            </span>
                          )}
                          {auditItem.new_score && (
                            <span className="bg-slate-950 border border-slate-800 text-slate-100 px-2 py-0.5 rounded font-bold">
                              SCORE: {auditItem.new_score} PTS
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-300 font-sans leading-relaxed group-hover/audit-node:text-slate-100 transition-colors">
                        {auditItem.reason}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
