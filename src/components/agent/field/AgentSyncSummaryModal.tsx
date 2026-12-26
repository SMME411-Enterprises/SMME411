import React from 'react';
import { ShieldCheck, X, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { Card } from '../../ui/Card';

interface AgentSyncSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncedRegistrations: any[];
  failedRegistrations: any[];
  setSelectedFailedRecord: (rec: any) => void;
  setEditOwnerName: (val: string) => void;
  setEditBusinessName: (val: string) => void;
  setEditPhone: (val: string) => void;
  setEditBusinessDescription: (val: string) => void;
  setEditContactNotes: (val: string) => void;
  setEditArea: (val: string) => void;
  setShowAuditModal: (val: boolean) => void;
}

export function AgentSyncSummaryModal({
  isOpen,
  onClose,
  syncedRegistrations,
  failedRegistrations,
  setSelectedFailedRecord,
  setEditOwnerName,
  setEditBusinessName,
  setEditPhone,
  setEditBusinessDescription,
  setEditContactNotes,
  setEditArea,
  setShowAuditModal
}: AgentSyncSummaryModalProps) {
  if (!isOpen) return null;

  const totalCount = syncedRegistrations.length + failedRegistrations.length;
  const successRate = totalCount > 0 ? (syncedRegistrations.length / totalCount) * 100 : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in font-mono">
      <Card radius="2xl" padding="none" className="w-full max-w-xl overflow-hidden shadow-2xl relative">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-300 uppercase tracking-widest flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Ledger Sync Transmission Report
          </span>
          <button 
            onClick={onClose}
            className="text-slate-500 hover:text-slate-100 transition-colors p-1 cursor-pointer"
            title="Dismiss Dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Visual Segmented Progress Bar */}
          <div className="space-y-2 bg-slate-950/50 border border-slate-800 p-4 rounded-xl">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400 font-extrabold uppercase tracking-wider">Queue Processing Status</span>
              <span className="font-bold text-slate-300">{successRate.toFixed(0)}% SYNCHRONIZED</span>
            </div>
            
            <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 flex">
              <div 
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${successRate}%` }}
                title={`Synced: ${syncedRegistrations.length}`}
              />
              <div 
                className="h-full bg-rose-500 transition-all duration-500"
                style={{ width: `${totalCount > 0 ? (failedRegistrations.length / totalCount) * 100 : 0}%` }}
                title={`Failed: ${failedRegistrations.length}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-[9px] pt-1 text-mono">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                TRANSMITTED: {syncedRegistrations.length} SMME(s)
              </div>
              <div className="flex items-center justify-end gap-1.5 text-rose-400 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                REJECTED: {failedRegistrations.length} SMME(s)
              </div>
            </div>
          </div>

          {/* Overall status card */}
          {failedRegistrations.length === 0 ? (
            <div className="flex items-start gap-3 bg-emerald-950/30 border border-emerald-900/40 p-4 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 animate-bounce" />
              <div className="space-y-1">
                <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider">Transmission Complete</h4>
                <p className="text-[11px] text-emerald-300 leading-normal">
                  All local records successfully authenticated with the central database registry. No telemetry errors detected.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 bg-rose-950/20 border border-rose-900/30 p-4 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
              <div className="space-y-1">
                <h4 className="text-xs font-black text-rose-300 uppercase tracking-wider">Partial Sync Warning</h4>
                <p className="text-[11px] text-rose-400/80 leading-normal">
                  Sync engine finished with some validation exceptions. Review compliance errors below before manual retry.
                </p>
              </div>
            </div>
          )}

          {/* Main list of synced and failed records */}
          <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
            {/* Successful Items */}
            {syncedRegistrations.length > 0 && (
              <div className="space-y-2">
                <h5 className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified Ledger Transmissions ({syncedRegistrations.length})
                </h5>
                <div className="space-y-2">
                  {syncedRegistrations.map((reg, index) => {
                    const data = reg.data || {};
                    return (
                      <div key={reg.id || index} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 relative overflow-hidden group hover:border-slate-800 transition-colors">
                        <div className="absolute top-0 left-0 h-full w-1 bg-emerald-500"></div>
                        <div className="flex items-start justify-between gap-2 pl-1">
                          <div>
                            <h5 className="text-xs font-bold text-slate-100 uppercase tracking-tight">{data.businessName || 'Unnamed SMME'}</h5>
                            <p className="text-[10px] text-indigo-400 mt-0.5">{data.ownerName || 'N/A'}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5">
                            <span className="px-1.5 py-0.5 text-[8px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded uppercase tracking-wider">
                              ⚡ HIGH PRIORITY
                            </span>
                            <span className="px-2 py-0.5 text-[8px] font-bold font-mono border bg-emerald-950/40 text-emerald-400 border-emerald-900/60 rounded-full uppercase tracking-wider">
                              ✓ SECURED
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-slate-400 font-mono pt-1.5 border-t border-slate-900/60 pl-1">
                          <div>
                            <span className="text-slate-600">PHONE:</span> {data.phone || 'N/A'}
                          </div>
                          <div>
                            <span className="text-slate-600">AREA:</span> {data.area || 'N/A'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Failed/Pending Items */}
            {failedRegistrations.length > 0 && (
              <div className="space-y-2 pt-1">
                <h5 className="text-[10px] text-rose-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Validation Exceptions & Queued ({failedRegistrations.length})
                </h5>
                <div className="space-y-2">
                  {failedRegistrations.map((reg, index) => {
                    const data = reg.data || {};
                    
                    const secondsLeft = reg.nextRetryTime 
                      ? Math.max(0, Math.ceil((new Date(reg.nextRetryTime).getTime() - Date.now()) / 1000))
                      : 0;
                    const isBackingOff = secondsLeft > 0;
                    const isPending = !reg.synced && !reg.failed;

                    let statusBadge = null;
                    let leftBorderColor = "bg-rose-500";
                    let bgClass = "bg-slate-950 border-rose-950/40";
                    let errorTextClass = "text-rose-300";
                    let errorBgClass = "bg-rose-950/25 border-rose-900/35";

                    if (isBackingOff) {
                      leftBorderColor = "bg-amber-500";
                      bgClass = "bg-slate-950 border-amber-950/40";
                      errorTextClass = "text-amber-300";
                      errorBgClass = "bg-amber-950/25 border-amber-900/35";
                      statusBadge = (
                        <span className="px-2 py-0.5 text-[8px] font-black font-mono border bg-amber-950/40 text-amber-400 border-amber-900/60 rounded-full uppercase tracking-wider animate-pulse">
                          ⏳ BACKOFF: RETRY IN {secondsLeft}S (ATTEMPT {reg.retries})
                        </span>
                      );
                    } else if (isPending) {
                      leftBorderColor = "bg-slate-500";
                      bgClass = "bg-slate-950 border-slate-800";
                      statusBadge = (
                        <span className="px-2 py-0.5 text-[8px] font-black font-mono border bg-slate-950 text-slate-400 border-slate-800 rounded-full uppercase tracking-wider">
                          ⏳ QUEUED
                        </span>
                      );
                    } else {
                      statusBadge = (
                        <span className="px-2 py-0.5 text-[8px] font-black font-mono border bg-rose-950/40 text-rose-400 border-rose-900/60 rounded-full uppercase tracking-wider">
                          {reg.errorCode || 'ERR_REJECTED'} (ATTEMPT {reg.retries || 1})
                        </span>
                      );
                    }

                    return (
                      <div key={reg.id || index} className={`border rounded-xl p-3.5 space-y-2 relative overflow-hidden group hover:border-slate-800 transition-colors ${bgClass}`}>
                        <div className={`absolute top-0 left-0 h-full w-1 ${leftBorderColor}`}></div>
                        <div className="flex items-start justify-between gap-2 pl-1">
                          <div>
                            <h5 className="text-xs font-bold text-slate-200 uppercase tracking-tight">{data.businessName || 'Unnamed SMME'}</h5>
                            <p className="text-[10px] text-slate-400/70 mt-0.5">{data.ownerName || 'N/A'}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 text-[8px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded uppercase tracking-wider">
                              ⚡ HIGH PRIORITY
                            </span>
                            {statusBadge}
                          </div>
                        </div>
                        
                        <div className="pl-1 space-y-1.5 pt-1.5 border-t border-slate-900/60">
                          {!isPending && (
                            <p className={`text-[10px] leading-normal border p-2 rounded-lg italic ${errorTextClass} ${errorBgClass}`}>
                              "{reg.errorMessage || 'Unknown database rejection during replication.'}"
                            </p>
                          )}
                          <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono pt-1">
                            <div className="space-y-0.5">
                              <div>
                                <span className="text-slate-700">PHONE:</span> {data.phone || 'N/A'}
                              </div>
                              <div>
                                <span className="text-slate-700">AREA:</span> {data.area || 'N/A'}
                              </div>
                            </div>
                            {!isPending && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  setSelectedFailedRecord(reg);
                                  setEditOwnerName(data.ownerName || '');
                                  setEditBusinessName(data.businessName || '');
                                  setEditPhone(data.phone || '');
                                  setEditBusinessDescription(data.businessDescription || '');
                                  setEditContactNotes(data.contactNotes || '');
                                  setEditArea(data.area || 'Soweto');
                                  setShowAuditModal(true);
                                }}
                                className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white font-mono text-[9px] font-black rounded-lg transition-all shadow-md shadow-rose-600/10 cursor-pointer"
                              >
                                Audit & Correct
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-indigo-950/20 border border-indigo-900/40 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
            <p className="text-[9px] text-indigo-300 leading-normal">
              All ledger transactions are serialized and checked against national POPIA requirements before remote cloud replication.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-emerald-600/10 cursor-pointer uppercase tracking-wider font-mono"
          >
            Acknowledge & Close
          </button>
        </div>
      </Card>
    </div>
  );
}
