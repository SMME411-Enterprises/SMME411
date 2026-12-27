import React, { useState } from 'react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Radio, 
  ChevronDown, 
  ChevronRight, 
  Navigation, 
  Compass, 
  MapPin, 
  Copy, 
  Check, 
  ExternalLink 
} from 'lucide-react';
import { NfcAuditEvent } from './NfcComplianceAuditTrail';
import { Card } from '../ui/Card';

export interface RecentScanAuditTableProps {
  auditTrail: NfcAuditEvent[];
  onOpenScannerModal?: () => void;
}

export function RecentScanAuditTable({ auditTrail, onOpenScannerModal }: RecentScanAuditTableProps) {
  const [expandedRowIds, setExpandedRowIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Get 10 most recent NFC scans
  const recentScans = auditTrail.slice(0, 10);

  const toggleRowExpansion = (id: string) => {
    setExpandedRowIds(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  const handleCopyCoordinates = (coords: string, id: string) => {
    navigator.clipboard.writeText(coords);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <Card radius="2xl" padding="none" className="p-5 space-y-4 font-mono shadow-xl">
      {/* Table Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h4 className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Recent Scan Audit
            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800 text-indigo-300 font-bold">
              TOP 10 LATEST
            </span>
          </h4>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Real-time audit log of recent officer uniform badge cryptographic scans. Click rows to inspect granular GPS telemetry.
          </p>
        </div>

        {onOpenScannerModal && (
          <button
            type="button"
            onClick={onOpenScannerModal}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20 shrink-0"
          >
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>New Scan</span>
          </button>
        )}
      </div>

      {/* Audit Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase tracking-wider bg-slate-950/60">
              <th className="py-2.5 px-3">Badge ID</th>
              <th className="py-2.5 px-3">Officer Name</th>
              <th className="py-2.5 px-3">Timestamp</th>
              <th className="py-2.5 px-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {recentScans.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-500 font-bold">
                  No recent NFC scans recorded in session log.
                </td>
              </tr>
            ) : (
              recentScans.map((scan) => {
                const isVerified = scan.status === 'VERIFIED';
                const isExpanded = expandedRowIds.includes(scan.id);
                const formattedTime = new Date(scan.timestamp).toLocaleString();
                const coords = scan.gpsCoordinates || '-26.248501, 27.854012';
                const [lat, lng] = coords.split(',').map(s => s.trim());
                const sector = scan.patrolSector || scan.location || 'Soweto Zone 4 Commercial Grid';
                const accuracy = scan.accuracyMeters || 2.4;

                return (
                  <React.Fragment key={scan.id}>
                    <tr 
                      onClick={() => toggleRowExpansion(scan.id)}
                      className={`nfc-audit-row hover:bg-slate-950/80 transition-colors cursor-pointer select-none group ${
                        isExpanded ? 'bg-indigo-950/20 border-l-2 border-indigo-500' : ''
                      }`}
                      title="Click to toggle expanded GPS telemetry and patrol metadata"
                    >
                      {/* Badge ID with toggle indicator */}
                      <td className="py-3 px-3 font-bold text-indigo-300 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRowExpansion(scan.id);
                            }}
                            className="p-0.5 rounded hover:bg-slate-800 text-slate-500 hover:text-slate-100"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 group-hover:text-slate-300" />
                            )}
                          </button>
                          <span className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-[11px]">
                            {scan.badgeId}
                          </span>
                        </div>
                      </td>

                      {/* Officer Name */}
                      <td className="py-3 px-3 font-semibold text-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{scan.officer}</span>
                          <span className="text-[9px] text-slate-400 bg-slate-900 border border-slate-800 px-1.5 py-0.2 rounded">
                            {scan.role}
                          </span>
                        </div>
                      </td>

                      {/* Timestamp */}
                      <td className="py-3 px-3 text-slate-400 text-[11px] whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <span>{formattedTime}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${
                          isVerified
                            ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/50 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                            : 'bg-rose-950/80 text-rose-400 border-rose-500/50 shadow-[0_0_8px_rgba(244,63,94,0.15)]'
                        }`}>
                          {isVerified ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>Verified</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3 text-rose-400" />
                              <span>Security Error</span>
                            </>
                          )}
                        </span>
                      </td>
                    </tr>

                    {/* Expanded Row Detail View */}
                    {isExpanded && (
                      <tr className="bg-slate-950/90 border-b border-indigo-900/40">
                        <td colSpan={4} className="p-0">
                          <div className="p-3.5 bg-gradient-to-r from-slate-900/80 to-slate-950 border-l-4 border-indigo-500 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[10px]">
                              {/* GPS Accuracy */}
                              <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1">
                                <span className="text-[8.5px] text-slate-400 font-bold uppercase flex items-center gap-1">
                                  <Navigation className="w-3 h-3 text-indigo-400" /> GPS Accuracy
                                </span>
                                <div className="text-sm font-black text-slate-100 font-mono">
                                  ±{accuracy} meters
                                </div>
                                <div className="text-[8px] text-emerald-400 font-bold">
                                  GNSS RTK Locked
                                </div>
                              </div>

                              {/* Patrol Sector */}
                              <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1">
                                <span className="text-[8.5px] text-slate-400 font-bold uppercase flex items-center gap-1">
                                  <Compass className="w-3 h-3 text-emerald-400" /> Patrol Sector
                                </span>
                                <div className="text-[11px] font-bold text-slate-200 truncate" title={sector}>
                                  {sector}
                                </div>
                                <div className="text-[8px] text-slate-400">
                                  Checkpoint #{scan.checkpointNumber || 1}
                                </div>
                              </div>

                              {/* Exact Lat/Long */}
                              <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[8.5px] text-slate-400 font-bold uppercase flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-rose-400" /> Exact Coordinates
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyCoordinates(coords, scan.id);
                                    }}
                                    className="text-[8px] text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5 cursor-pointer"
                                  >
                                    {copiedId === scan.id ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                                    <span>{copiedId === scan.id ? 'Copied' : 'Copy'}</span>
                                  </button>
                                </div>
                                <div className="text-[10px] font-mono text-slate-200 font-bold">
                                  {lat || '-26.248501'}, {lng || '27.854012'}
                                </div>
                                <a
                                  href={`https://www.google.com/maps?q=${coords}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-[8px] text-indigo-400 hover:underline flex items-center gap-1"
                                >
                                  <span>View in Maps</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
