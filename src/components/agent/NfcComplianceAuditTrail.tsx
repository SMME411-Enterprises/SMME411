// src/components/agent/NfcComplianceAuditTrail.tsx
import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Download, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Radio, 
  Clock, 
  UserCheck, 
  FileJson,
  FileText,
  Filter,
  Calendar,
  X,
  MapPin,
  Building2,
  AlertTriangle,
  Compass,
  Navigation,
  Crosshair,
  Layers,
  Copy,
  Check,
  Eye,
  Route,
  Activity
} from 'lucide-react';

export interface NfcAuditEvent {
  id: string;
  badgeId: string;
  officer: string;
  role: string;
  agency?: string;
  timestamp: string;
  status: 'VERIFIED' | 'FAILED';
  errorCode?: string;
  errorMessage?: string;
  location?: string;
  gpsCoordinates?: string;
  accuracyMeters?: number;
  patrolSector?: string;
  checkpointNumber?: number;
  distanceFromBaseKm?: number;
}

export interface NfcComplianceAuditTrailProps {
  auditTrail: NfcAuditEvent[];
  territory?: string;
  onOpenScannerModal?: () => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  viewMode?: 'standalone' | 'compact';
}

export function exportNfcAuditLogToJson(
  auditTrail: NfcAuditEvent[],
  territory: string = 'Soweto',
  onNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void
) {
  const verifiedCount = auditTrail.filter(a => a.status === 'VERIFIED').length;
  const errorCount = auditTrail.filter(a => a.status === 'FAILED').length;

  // No field here is backed by real NFC hardware, GPS, or a server-side
  // cryptographic check -- this used to fill in a hardcoded fallback
  // location/sector/GPS coordinate/accuracy/checkpoint for every record
  // missing one, making a simulated entry indistinguishable from a real
  // one once exported. Missing fields now export as null.
  const exportData = {
    exportMetadata: {
      system: 'TraderOS Field Agent Engine',
      subsystem: 'NFC Uniform Badge & Credential Verification',
      dataClassification: 'SIMULATED -- local device credential-vault matching only, no real NFC hardware, GPS, or cryptographic verification',
      territory,
      exportTimestamp: new Date().toISOString(),
      totalRecords: auditTrail.length,
      verifiedCount,
      securityErrorCount: errorCount,
      complianceRate: auditTrail.length > 0
        ? `${((verifiedCount / auditTrail.length) * 100).toFixed(1)}%`
        : '100%'
    },
    auditEvents: auditTrail.map(record => ({
      eventId: record.id,
      timestamp: record.timestamp,
      badgeId: record.badgeId,
      officer: record.officer,
      role: record.role,
      agency: record.agency || null,
      location: record.location || null,
      patrolSector: record.patrolSector || null,
      gpsCoordinates: record.gpsCoordinates || null,
      accuracyMeters: record.accuracyMeters ?? null,
      checkpointNumber: record.checkpointNumber ?? null,
      distanceFromBaseKm: record.distanceFromBaseKm ?? null,
      verificationOutcome: record.status === 'VERIFIED' ? 'VERIFIED' : 'SECURITY ERROR',
      status: record.status,
      errorCode: record.errorCode || null,
      errorMessage: record.errorMessage || null,
    }))
  };

  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
  link.download = `nfc_compliance_audit_log_${timestampStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  if (onNotification) {
    onNotification(`NFC Compliance Audit Log exported as JSON (${auditTrail.length} events)!`, "success");
  }
}

export function exportNfcAuditLogToPdf(
  auditTrail: NfcAuditEvent[],
  territory: string = 'Soweto',
  onNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void,
  dateRangeText?: string
) {
  const doc = new jsPDF();
  const verifiedCount = auditTrail.filter(a => a.status === 'VERIFIED').length;
  const errorCount = auditTrail.filter(a => a.status === 'FAILED').length;
  const passRate = auditTrail.length > 0 ? ((verifiedCount / auditTrail.length) * 100).toFixed(1) : '100';

  // PDF Header Banner
  doc.setFillColor(15, 23, 42); // Slate-900
  doc.rect(0, 0, 210, 38, 'F');

  doc.setTextColor(16, 185, 129); // Emerald-500
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('TRADEROS FIELD AGENT ENGINE', 14, 15);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('SIMULATED NFC AUDIT LOG (LOCAL DEVICE ONLY)', 14, 24);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Territory: ${territory} Field Operations  |  Range: ${dateRangeText || 'All Available History'}  |  Generated: ${new Date().toLocaleString()}`, 14, 32);

  // Metadata Summary Block
  let y = 45;
  doc.setFillColor(254, 243, 199); // amber-100, to visually flag this as a notice rather than a neutral metadata box
  doc.roundedRect(14, y, 182, 26, 3, 3, 'F');

  doc.setTextColor(146, 64, 14); // amber-800
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SIMULATED DATA -- NOT A REAL HARDWARE/GPS/CRYPTOGRAPHIC AUDIT', 18, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Total Records in View: ${auditTrail.length}`, 18, y + 15);
  doc.text(`Verified Badges: ${verifiedCount}`, 75, y + 15);
  doc.text(`Security Errors: ${errorCount}`, 130, y + 15);

  doc.text(`Match Rate: ${passRate}%`, 18, y + 21);
  doc.text(`Matched against a locally-entered credential vault only`, 75, y + 21);

  y += 34;

  // Table Headers
  doc.setFillColor(30, 41, 59);
  doc.rect(14, y, 182, 8, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('#', 16, y + 5.5);
  doc.text('TIMESTAMP', 22, y + 5.5);
  doc.text('BADGE ID', 54, y + 5.5);
  doc.text('OFFICER & ROLE', 86, y + 5.5);
  doc.text('GPS LOCATION', 130, y + 5.5);
  doc.text('STATUS', 170, y + 5.5);

  y += 10;

  // Table Rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);

  if (auditTrail.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('No audit records match the current view criteria.', 16, y + 4);
  } else {
    auditTrail.forEach((record, index) => {
      // Pagination check
      if (y > 270) {
        doc.addPage();
        y = 20;

        // Repeat header
        doc.setFillColor(30, 41, 59);
        doc.rect(14, y, 182, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('#', 16, y + 5.5);
        doc.text('TIMESTAMP', 22, y + 5.5);
        doc.text('BADGE ID', 54, y + 5.5);
        doc.text('OFFICER & ROLE', 86, y + 5.5);
        doc.text('GPS LOCATION', 130, y + 5.5);
        doc.text('STATUS', 170, y + 5.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        y += 10;
      }

      const isVerified = record.status === 'VERIFIED';

      if (index % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y - 3.5, 182, 8, 'F');
      }

      doc.setTextColor(51, 65, 85);
      doc.text(String(index + 1), 16, y);

      const formattedTs = new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + new Date(record.timestamp).toLocaleDateString();
      doc.text(formattedTs.substring(0, 16), 22, y);

      doc.setFont('helvetica', 'bold');
      doc.text(record.badgeId.substring(0, 14), 54, y);

      doc.setFont('helvetica', 'normal');
      doc.text(`${record.officer.substring(0, 13)} (${record.role.substring(0, 8)})`, 86, y);

      const gpsText = record.gpsCoordinates || 'Not recorded';
      doc.text(gpsText, 130, y);

      if (isVerified) {
        doc.setTextColor(16, 185, 129);
        doc.setFont('helvetica', 'bold');
        doc.text('VERIFIED', 170, y);
      } else {
        doc.setTextColor(225, 29, 72);
        doc.setFont('helvetica', 'bold');
        doc.text('FAILED', 170, y);
      }

      y += 8;
    });
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`TraderOS Simulated NFC Audit Log -- local device data only, not a real audit`, 14, 287);
    doc.text(`Page ${i} of ${totalPages}`, 180, 287);
  }

  const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
  doc.save(`nfc_compliance_audit_full_report_${timestampStr}.pdf`);

  if (onNotification) {
    onNotification(`Full PDF Audit Report downloaded containing ${auditTrail.length} records!`, "success");
  }
}

export function NfcComplianceAuditTrail({
  auditTrail,
  territory = 'Soweto',
  onOpenScannerModal,
  onTriggerNotification,
  viewMode = 'standalone'
}: NfcComplianceAuditTrailProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'VERIFIED' | 'FAILED'>('ALL');
  const [displayMode, setDisplayMode] = useState<'timeline' | 'cards'>('timeline');
  const [selectedEventModal, setSelectedEventModal] = useState<NfcAuditEvent | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Date Range Confirmation Modal State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfPreset, setPdfPreset] = useState<'ALL_TIME' | 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'CUSTOM'>('ALL_TIME');
  const [pdfStartDate, setPdfStartDate] = useState('');
  const [pdfEndDate, setPdfEndDate] = useState('');
  const [pdfStatusFilter, setPdfStatusFilter] = useState<'ALL' | 'VERIFIED' | 'FAILED'>('ALL');

  const applyPreset = (preset: 'ALL_TIME' | 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS') => {
    setPdfPreset(preset);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (preset === 'ALL_TIME') {
      setPdfStartDate('');
      setPdfEndDate('');
    } else if (preset === 'TODAY') {
      setPdfStartDate(todayStr);
      setPdfEndDate(todayStr);
    } else if (preset === 'LAST_7_DAYS') {
      const past7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      setPdfStartDate(past7.toISOString().split('T')[0]);
      setPdfEndDate(todayStr);
    } else if (preset === 'LAST_30_DAYS') {
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      setPdfStartDate(past30.toISOString().split('T')[0]);
      setPdfEndDate(todayStr);
    }
  };

  // Filtered audit trail for PDF modal confirmation
  const modalFilteredTrail = auditTrail.filter(item => {
    if (pdfStatusFilter !== 'ALL' && item.status !== pdfStatusFilter) {
      return false;
    }
    if (pdfStartDate || pdfEndDate) {
      const itemDate = new Date(item.timestamp);
      if (!isNaN(itemDate.getTime())) {
        if (pdfStartDate) {
          const start = new Date(pdfStartDate + 'T00:00:00');
          if (itemDate < start) return false;
        }
        if (pdfEndDate) {
          const end = new Date(pdfEndDate + 'T23:59:59');
          if (itemDate > end) return false;
        }
      }
    }
    return true;
  });

  const handleGeneratePdfReport = () => {
    let rangeLabel = 'All Available History';
    if (pdfStartDate && pdfEndDate) {
      rangeLabel = `${pdfStartDate} to ${pdfEndDate}`;
    } else if (pdfStartDate) {
      rangeLabel = `From ${pdfStartDate}`;
    } else if (pdfEndDate) {
      rangeLabel = `Up to ${pdfEndDate}`;
    }

    exportNfcAuditLogToPdf(modalFilteredTrail, territory, onTriggerNotification, rangeLabel);
    setIsPdfModalOpen(false);
  };

  const verifiedCount = auditTrail.filter(a => a.status === 'VERIFIED').length;
  const errorCount = auditTrail.filter(a => a.status === 'FAILED').length;

  const filteredAuditTrail = auditTrail.filter(item => {
    const matchesSearch = 
      item.officer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.badgeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.location && item.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.patrolSector && item.patrolSector.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.gpsCoordinates && item.gpsCoordinates.includes(searchTerm)) ||
      (item.errorCode && item.errorCode.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = 
      filterStatus === 'ALL' || 
      item.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const currentViewTotal = filteredAuditTrail.length;
  const currentViewVerified = filteredAuditTrail.filter(a => a.status === 'VERIFIED').length;
  const currentViewFailed = filteredAuditTrail.filter(a => a.status === 'FAILED').length;
  const currentViewPassRate = currentViewTotal > 0 ? Math.round((currentViewVerified / currentViewTotal) * 100) : 100;

  const handleCopyCoordinates = (coords: string, id: string) => {
    navigator.clipboard.writeText(coords);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    if (onTriggerNotification) {
      onTriggerNotification(`Copied GPS coordinates [${coords}] to clipboard!`, 'info');
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-6 font-mono shadow-2xl relative">
      
      {/* Geolocation Detail Modal */}
      {selectedEventModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 font-mono text-slate-100 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl border ${
                  selectedEventModal.status === 'VERIFIED'
                    ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-400'
                    : 'bg-rose-950/80 border-rose-700/60 text-rose-400'
                }`}>
                  {selectedEventModal.status === 'VERIFIED' ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-100 uppercase tracking-wide">
                    Simulated Entry Detail
                  </h3>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Verification checkpoint #{selectedEventModal.checkpointNumber || 1} • {selectedEventModal.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventModal(null)}
                className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Radar Map Graphic simulation */}
            <div className="h-36 w-full bg-slate-950 rounded-xl border border-slate-800 relative overflow-hidden flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />
              <div className="absolute w-24 h-24 rounded-full border border-indigo-500/20 animate-ping opacity-30" />
              <div className="absolute w-48 h-48 rounded-full border border-indigo-500/15" />
              
              <div className="relative z-10 text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900/90 border border-indigo-500/40 rounded-full shadow-lg">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400 animate-bounce" />
                  <span className="text-xs font-bold text-slate-100">
                    {selectedEventModal.gpsCoordinates || 'Not recorded (simulation only)'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">
                  {selectedEventModal.location || 'No location recorded'}
                  {typeof selectedEventModal.accuracyMeters === 'number' ? ` (Accuracy: ±${selectedEventModal.accuracyMeters}m)` : ''}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black block">Officer Name</span>
                <span className="font-bold text-slate-100 block">{selectedEventModal.officer}</span>
                <span className="text-[10px] text-slate-400 block">{selectedEventModal.role} ({selectedEventModal.agency || 'Not recorded'})</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-black block">Badge ID (self-declared)</span>
                <span className="font-bold text-indigo-300 block truncate">{selectedEventModal.badgeId}</span>
                <span className="text-[10px] text-amber-400 block">Simulated -- not hardware-verified</span>
              </div>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Patrol Sector Grid:</span>
                <span className="font-bold text-slate-200">{selectedEventModal.patrolSector || 'Not recorded'}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Simulated Scan Timestamp:</span>
                <span className="font-mono text-slate-200">{new Date(selectedEventModal.timestamp).toLocaleString()}</span>
              </div>
              {typeof selectedEventModal.distanceFromBaseKm === 'number' && (
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Distance From Station:</span>
                  <span className="font-mono text-emerald-400 font-bold">{selectedEventModal.distanceFromBaseKm} km</span>
                </div>
              )}
            </div>

            {selectedEventModal.status === 'FAILED' && selectedEventModal.errorMessage && (
              <div className="p-3 bg-rose-950/40 border border-rose-900/60 rounded-xl space-y-1 text-xs">
                <div className="font-bold text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span>{selectedEventModal.errorCode || 'ERR_SECURITY_ALERT'}</span>
                </div>
                <p className="text-[11px] text-rose-300 font-sans">
                  {selectedEventModal.errorMessage}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedEventModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close Telemetry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Date Range Selection Modal for PDF Export */}
      {isPdfModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 font-mono text-slate-100 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-950 border border-indigo-800/60 rounded-xl text-indigo-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-100 uppercase tracking-wide">
                    Export Full Audit PDF — Select Date Range
                  </h3>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                    Specify custom timeframe and audit filters before generating official PDF log.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPdfModalOpen(false)}
                className="text-slate-400 hover:text-slate-100 p-1 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Range Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Quick Range Presets
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {(['ALL_TIME', 'TODAY', 'LAST_7_DAYS', 'LAST_30_DAYS'] as const).map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`py-2 px-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                      pdfPreset === preset
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow-md'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                    }`}
                  >
                    {preset === 'ALL_TIME' ? 'All Time' : preset === 'TODAY' ? 'Today' : preset === 'LAST_7_DAYS' ? 'Last 7 Days' : 'Last 30 Days'}
                  </button>
                ))}
              </div>
            </div>

            {/* Date Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Start Date
                </label>
                <input
                  type="date"
                  value={pdfStartDate}
                  onChange={(e) => {
                    setPdfStartDate(e.target.value);
                    setPdfPreset('CUSTOM');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  End Date
                </label>
                <input
                  type="date"
                  value={pdfEndDate}
                  onChange={(e) => {
                    setPdfEndDate(e.target.value);
                    setPdfPreset('CUSTOM');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            {/* Status Filter Dropdown */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Outcome Status Filter
              </label>
              <select
                value={pdfStatusFilter}
                onChange={(e) => setPdfStatusFilter(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono text-xs"
              >
                <option value="ALL">All Audit Outcomes (Verified & Security Failures)</option>
                <option value="VERIFIED">Verified Badges Only</option>
                <option value="FAILED">Security Errors Only</option>
              </select>
            </div>

            {/* Live Counter & Summary Box */}
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-bold">Matching Audit Records:</span>
                <span className="text-emerald-400 font-black text-sm">{modalFilteredTrail.length} / {auditTrail.length}</span>
              </div>
              <div className="text-[10px] text-slate-500 flex justify-between">
                <span>Verified: <strong className="text-emerald-400">{modalFilteredTrail.filter(a => a.status === 'VERIFIED').length}</strong></span>
                <span>Security Errors: <strong className="text-rose-400">{modalFilteredTrail.filter(a => a.status === 'FAILED').length}</strong></span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsPdfModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGeneratePdfReport}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/20"
              >
                <FileText className="w-4 h-4 text-indigo-200" />
                <span>Generate & Download PDF</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Section Header & Main Action Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-gradient-to-br from-emerald-950 to-emerald-900 border border-emerald-700/60 rounded-xl text-emerald-400 shadow-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-100 tracking-wide uppercase flex items-center gap-2">
                Simulated NFC Scan History
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-950 border border-amber-800/60 text-amber-300 font-bold">
                  SIMULATED -- LOCAL DEVICE ONLY
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                Timeline of simulated badge scans matched against this device's local credential vault. No real NFC hardware, GPS, or cryptographic verification occurs.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {/* Timeline / Cards view switch */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs flex items-center">
            <button
              onClick={() => setDisplayMode('timeline')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                displayMode === 'timeline'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Route className="w-3.5 h-3.5" />
              <span>Visual Timeline</span>
            </button>
            <button
              onClick={() => setDisplayMode('cards')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                displayMode === 'cards'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Card Grid</span>
            </button>
          </div>

          {onOpenScannerModal && (
            <button
              type="button"
              onClick={onOpenScannerModal}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
            >
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Scan NFC Badge</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => exportNfcAuditLogToJson(auditTrail, territory, onTriggerNotification)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-slate-100 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            title="Download NFC Compliance Audit Trail as JSON"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPdfModalOpen(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
            title="Select date range and download NFC Compliance Audit Report as PDF"
          >
            <FileText className="w-3.5 h-3.5 text-white" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Audit KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-900/90 p-3.5 border border-slate-800 rounded-xl space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-black">TOTAL ATTEMPTS</span>
          <div className="text-xl font-black text-slate-100 flex items-center justify-between">
            <span>{auditTrail.length}</span>
            <FileJson className="w-4 h-4 text-slate-600" />
          </div>
          <span className="text-[9px] text-slate-500">All recorded scans</span>
        </div>

        <div className="bg-slate-900/90 p-3.5 border border-emerald-900/40 rounded-xl space-y-1">
          <span className="text-[9px] text-emerald-400 uppercase tracking-wider block font-black">VERIFIED BADGES</span>
          <div className="text-xl font-black text-emerald-400 flex items-center justify-between">
            <span>{verifiedCount}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-[9px] text-emerald-500/80">Matched local vault</span>
        </div>

        <div className="bg-slate-900/90 p-3.5 border border-rose-900/40 rounded-xl space-y-1">
          <span className="text-[9px] text-rose-400 uppercase tracking-wider block font-black">FAILED ATTEMPTS</span>
          <div className="text-xl font-black text-rose-400 flex items-center justify-between">
            <span>{errorCount}</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <span className="text-[9px] text-rose-500/80">Did not match vault</span>
        </div>

        <div className="bg-slate-900/90 p-3.5 border border-indigo-900/40 rounded-xl space-y-1">
          <span className="text-[9px] text-indigo-400 uppercase tracking-wider block font-black">MATCH RATE</span>
          <div className="text-xl font-black text-indigo-300 flex items-center justify-between">
            <span>{auditTrail.length > 0 ? `${Math.round((verifiedCount / auditTrail.length) * 100)}%` : '100%'}</span>
            <UserCheck className="w-4 h-4 text-indigo-400" />
          </div>
          <span className="text-[9px] text-indigo-400/80">Simulated -- not hardware-verified</span>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Filter by officer, badge ID, sector, GPS coordinates, or error code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
          <Filter className="w-3 h-3 text-slate-500" />
          {(['ALL', 'VERIFIED', 'FAILED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-md transition-all cursor-pointer ${
                filterStatus === status
                  ? status === 'VERIFIED'
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : status === 'FAILED'
                      ? 'bg-rose-950 text-rose-400 border border-rose-800'
                      : 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'text-slate-400 hover:text-slate-200 bg-slate-950 border border-slate-800'
              }`}
            >
              {status === 'FAILED' ? 'SECURITY ERRORS' : status}
            </button>
          ))}
        </div>
      </div>

      {/* TIMELINE DISPLAY MODE */}
      {displayMode === 'timeline' ? (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-800">
          {filteredAuditTrail.length === 0 ? (
            <div className="text-center py-8 bg-slate-900/50 border border-slate-800 rounded-xl p-6">
              <ShieldAlert className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-bold">No NFC badge verification records matched</p>
              <p className="text-[10px] text-slate-500 mt-1">
                Try adjusting your search criteria or trigger a new badge scan.
              </p>
            </div>
          ) : (
            filteredAuditTrail.map((record, index) => {
              const isVerified = record.status === 'VERIFIED';
              const eventDate = new Date(record.timestamp);
              const formattedTime = eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const formattedDate = eventDate.toLocaleDateString();

              return (
                <div key={record.id} className="relative group">
                  {/* Visual Timeline Node Dot */}
                  <div className={`absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    isVerified
                      ? 'bg-emerald-950 border-emerald-500 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                      : 'bg-rose-950 border-rose-500 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)] animate-pulse'
                  }`}>
                    {isVerified ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                  </div>

                  {/* Timeline Event Card */}
                  <div className={`p-4 rounded-xl border transition-all ${
                    isVerified
                      ? 'bg-slate-900/90 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-900'
                      : 'bg-rose-950/15 border-rose-900/50 hover:border-rose-700/70 hover:bg-rose-950/25'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                          isVerified
                            ? 'bg-emerald-950 border border-emerald-800 text-emerald-400'
                            : 'bg-rose-950 border border-rose-800 text-rose-400'
                        }`}>
                          {isVerified ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                          {isVerified ? 'VERIFIED' : 'FAILED ATTEMPT'}
                        </span>
                        <span className="text-xs font-black text-slate-100">
                          {record.officer}
                        </span>
                        <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {record.role} ({record.agency || 'CIPC'})
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-500" />
                          {formattedTime} • {formattedDate}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedEventModal(record)}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-indigo-400" />
                          <span>View Telemetry</span>
                        </button>
                      </div>
                    </div>

                    {/* Geolocation & Checkpoint Tag Bar */}
                    <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        {record.gpsCoordinates && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/70 border border-indigo-800/60 text-indigo-300 text-[10px] font-mono">
                            <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span>GPS: <strong>{record.gpsCoordinates}</strong></span>
                            <button
                              type="button"
                              onClick={() => handleCopyCoordinates(record.gpsCoordinates!, record.id)}
                              className="p-0.5 hover:text-white transition-colors cursor-pointer"
                              title="Copy GPS coordinates"
                            >
                              {copiedId === record.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-500 hover:text-slate-300" />}
                            </button>
                          </div>
                        )}

                        <span className="text-[10px] text-slate-400 flex items-center gap-1 font-sans">
                          <Compass className="w-3 h-3 text-slate-500" />
                          Sector: <strong>{record.patrolSector || record.location || 'Not recorded'}</strong>
                        </span>

                        {typeof record.accuracyMeters === 'number' && (
                          <span className="text-[10px] text-slate-500 font-mono">
                            (Acc: ±{record.accuracyMeters}m)
                          </span>
                        )}
                      </div>

                      <div className="text-[10px] text-slate-400 font-mono">
                        Hardware ID: <strong className="text-slate-200">{record.badgeId}</strong>
                      </div>
                    </div>

                    {/* Simulated failure details */}
                    {!isVerified && (
                      <div className="mt-3 p-2.5 bg-rose-950/40 border border-rose-900/60 rounded-lg text-xs space-y-1 font-mono">
                        <div className="font-bold text-rose-400 flex items-center gap-1.5 text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{record.errorCode || 'NO_VAULT_MATCH'}</span>
                        </div>
                        <p className="text-[10px] text-rose-300/90 font-sans">
                          {record.errorMessage || 'Did not match any credential in this device\'s local vault.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* CARD GRID DISPLAY MODE */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[480px] overflow-y-auto pr-1">
          {filteredAuditTrail.map((record) => {
            const isVerified = record.status === 'VERIFIED';
            const formattedTime = new Date(record.timestamp).toLocaleString();

            return (
              <div
                key={record.id}
                className={`p-3.5 border rounded-xl transition-all space-y-2.5 ${
                  isVerified 
                    ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/40' 
                    : 'bg-rose-950/15 border-rose-900/50 hover:border-rose-700/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg border ${
                      isVerified
                        ? 'bg-emerald-950 border-emerald-800 text-emerald-400'
                        : 'bg-rose-950 border-rose-800 text-rose-400'
                    }`}>
                      {isVerified ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-100">{record.officer}</div>
                      <div className="text-[10px] text-slate-400">{record.role}</div>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 text-[9px] font-black rounded uppercase ${
                    isVerified ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
                  }`}>
                    {isVerified ? 'VERIFIED' : 'FAILED'}
                  </span>
                </div>

                <div className="space-y-1 text-[10px] font-mono text-slate-400 border-t border-slate-800 pt-2">
                  <div className="flex justify-between">
                    <span>Badge ID:</span>
                    <span className="text-slate-200 font-bold">{record.badgeId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GPS:</span>
                    <span className="text-indigo-300">{record.gpsCoordinates || 'Not recorded'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sector:</span>
                    <span className="text-slate-300">{record.location || record.patrolSector || 'Not recorded'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Timestamp:</span>
                    <span>{formattedTime}</span>
                  </div>
                </div>

                {!isVerified && record.errorMessage && (
                  <div className="p-2 bg-rose-950/40 border border-rose-900/60 rounded text-[9.5px] text-rose-300 font-mono">
                    <strong>{record.errorCode}:</strong> {record.errorMessage}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Meta Summary */}
      <div className="flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-500 pt-3 border-t border-slate-800">
        <span>Displaying {filteredAuditTrail.length} of {auditTrail.length} compliance badge verifications</span>
        <span className="text-slate-400">Patrol Territory: {territory} Regional Catchment</span>
      </div>

    </div>
  );
}
