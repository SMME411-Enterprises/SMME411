import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import {
  QrCode,
  Camera,
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Building,
  User,
  FileText,
  Banknote,
  Award,
  Loader2,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Search,
  Check,
  Clipboard,
  SmartphoneNfc,
  Keyboard
} from 'lucide-react';
import {
  hapticScanSuccess,
  hapticQuickTick,
  hapticWarning,
  isVibrationSupported
} from '../../lib/qr/haptic';
import { ModalShell } from '../ui/ModalShell';
import { api } from '../../lib/api/APIClient';

export interface QrComplianceRecord {
  businessId: string;
  businessName: string;
  registrationNumber: string;
  ownerName: string;
  province: string;
  city: string;
  sarsActive: boolean;
  cipcActive: boolean;
  idVerified: boolean;
  bankVerified: boolean;
  trustScore: number;
  trustLevel: string;
  lastAuditDate: string;
  // True only for the hardcoded "Quick Scan Sample" entries below, used to
  // test the camera/UI flow. Never set for a real backend-resolved lookup.
  // The compliance breakdown and "Approve & Record Audit" action used to
  // show identically for both -- a field agent could approve a completely
  // invented compliance record for whatever they scanned, since any
  // unmatched QR payload silently fell back to a fabricated record (a copy
  // of the first sample, relabeled with the scanned text and a trustScore
  // of 92). This flag lets the UI refuse to let demo data be "approved" as
  // a real audit.
  isDemo: boolean;
}

interface QrComplianceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuditApproved?: (record: QrComplianceRecord) => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

// For testing the scanner/camera flow only -- never returned as the result
// of a real scan. See isDemo above.
const SAMPLE_QR_RECORDS: QrComplianceRecord[] = [
  {
    businessId: 'demo-gugulethu-trader',
    businessName: 'Gugulethu Spaza Traders (Demo)',
    registrationNumber: '2023/485938/07',
    ownerName: 'Thokozani Nkwanyana',
    province: 'Western Cape',
    city: 'Cape Town (Gugulethu)',
    sarsActive: true,
    cipcActive: true,
    idVerified: true,
    bankVerified: true,
    trustScore: 94,
    trustLevel: 'ELITE',
    lastAuditDate: new Date().toLocaleDateString(),
    isDemo: true
  },
  {
    businessId: 'demo-soweto-fresh',
    businessName: 'Soweto Fresh Produce Co-op (Demo)',
    registrationNumber: '2022/104928/07',
    ownerName: 'Lindiwe Dube',
    province: 'Gauteng',
    city: 'Johannesburg (Soweto)',
    sarsActive: true,
    cipcActive: true,
    idVerified: true,
    bankVerified: true,
    trustScore: 88,
    trustLevel: 'ELITE',
    lastAuditDate: '2026-07-28',
    isDemo: true
  },
  {
    businessId: 'demo-diepkloof-bakery',
    businessName: 'Diepkloof Artisanal Bakery (Demo)',
    registrationNumber: '2024/991823/07',
    ownerName: 'Sipho Zuma',
    province: 'Gauteng',
    city: 'Soweto (Diepkloof)',
    sarsActive: true,
    cipcActive: true,
    idVerified: true,
    bankVerified: false,
    trustScore: 76,
    trustLevel: 'GOLD',
    lastAuditDate: '2026-07-25',
    isDemo: true
  }
];

const COMPLIANCE_LABELS = {
  cipc: 'CIPC Registration',
  sars: 'SARS Tax Clearance',
  id: 'Owner ID Verification',
  bank: 'Bank Account Verified'
};

// Resolves a scanned/typed payload to a real business record via the
// backend (GET /api/business/:id for the profile fields, GET
// /api/business/health-check/:id for the real compliance booleans -- both
// read the same Supabase-backed businesses table). Falls back to a search
// by registration number / name when the payload isn't a direct business
// id (e.g. a CIPC number typed into the manual lookup box). Returns null
// if nothing real matches -- the caller must show an honest "not found"
// state rather than inventing a record.
//
// Uses the authenticated `api` client (not raw fetch) because these three
// routes now require a signed-in session -- they used to be fully
// unauthenticated, letting anyone on the internet enumerate every real
// business's id/registration number/owner name/trust score with no login
// at all.
async function resolveBusinessRecord(payload: string): Promise<QrComplianceRecord | null> {
  const urlMatch = payload.match(/\/business\/([A-Za-z0-9_-]+)/);
  const directId = urlMatch ? urlMatch[1] : payload.trim();

  let businessId: string | null = null;
  try {
    await api.get(`/business/${encodeURIComponent(directId)}`);
    businessId = directId;
  } catch {
    // not found (or network error) -- fall through to search
  }

  if (!businessId) {
    try {
      const searchJson = await api.get<{ success: boolean; businesses?: any[] }>(`/business/search?q=${encodeURIComponent(payload)}`);
      const first = searchJson?.businesses?.[0];
      if (first?.id) businessId = first.id;
    } catch {
      // network/auth error -- treat as not found
    }
  }

  if (!businessId) return null;

  let biz: any;
  try {
    const bizJson = await api.get<{ success: boolean; business?: any }>(`/business/${encodeURIComponent(businessId)}`);
    biz = bizJson.business || bizJson;
  } catch {
    return null;
  }

  let missingDocuments: string[] = [];
  try {
    const healthJson = await api.get<{ success: boolean; health?: { missingDocuments?: string[] } }>(`/business/health-check/${encodeURIComponent(businessId)}`);
    missingDocuments = healthJson?.health?.missingDocuments || [];
  } catch {
    // if the health check fails, conservatively treat all items as unverified
    missingDocuments = Object.values(COMPLIANCE_LABELS);
  }

  return {
    businessId,
    businessName: biz.business_name || biz.name || 'Unregistered Business',
    registrationNumber: biz.registration_number || 'Not registered with CIPC',
    ownerName: biz.owner_name || 'Not on file',
    province: biz.province || 'Unknown',
    city: biz.city || biz.location || 'Unknown',
    sarsActive: !missingDocuments.includes(COMPLIANCE_LABELS.sars),
    cipcActive: !missingDocuments.includes(COMPLIANCE_LABELS.cipc),
    idVerified: !missingDocuments.includes(COMPLIANCE_LABELS.id),
    bankVerified: !missingDocuments.includes(COMPLIANCE_LABELS.bank),
    trustScore: typeof biz.trust_score === 'number' ? biz.trust_score : 0,
    trustLevel: biz.trust_level || 'UNRANKED',
    lastAuditDate: new Date().toLocaleDateString(),
    isDemo: false
  };
}

export function QrComplianceScannerModal({
  isOpen,
  onClose,
  onAuditApproved,
  onTriggerNotification
}: QrComplianceScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedRecord, setScannedRecord] = useState<QrComplianceRecord | null>(null);
  const [scanning, setScanning] = useState<boolean>(false);
  const [resolving, setResolving] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState<string>('');
  const [auditNote, setAuditNote] = useState<string>('');
  const animationFrameRef = useRef<number | null>(null);

  // Stop camera stream safely
  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Start real camera stream & QR frame processor
  const startCamera = async () => {
    setCameraError(null);
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraActive(true);
        scanFrame();
      }
    } catch (err: any) {
      console.warn('Camera access error or restricted iframe:', err);
      setCameraError('Camera access unavailable or iframe restricted. Choose sample QR code below for instant verification.');
      setScanning(false);
      setCameraActive(false);
    }
  };

  // Frame scanning loop via jsQR
  const scanFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code && code.data) {
          handleQrDecoded(code.data);
          stopCamera();
          return;
        }
      }
    }
    animationFrameRef.current = requestAnimationFrame(scanFrame);
  };

  // Decode payload & pull up compliance record. Looks up the real business
  // via the backend -- an unmatched scan now honestly reports "not found"
  // instead of fabricating a record the agent could approve as real.
  const handleQrDecoded = async (payload: string) => {
    hapticScanSuccess();
    setScanning(false);
    setLookupError(null);

    const demoMatch = SAMPLE_QR_RECORDS.find(r =>
      payload.includes(r.businessId) ||
      payload.includes(r.registrationNumber) ||
      payload.toLowerCase().includes(r.businessName.toLowerCase())
    );
    if (demoMatch) {
      setScannedRecord(demoMatch);
      if (onTriggerNotification) {
        onTriggerNotification(`📷 Demo record loaded: ${demoMatch.businessName}`, 'info');
      }
      return;
    }

    setResolving(true);
    try {
      const record = await resolveBusinessRecord(payload);
      if (!record) {
        setLookupError(`No verified business found for "${payload.substring(0, 60)}". Confirm the code or registration number and try again.`);
        hapticWarning();
        return;
      }
      setScannedRecord(record);
      if (onTriggerNotification) {
        onTriggerNotification(`📷 QR Code scanned! Pulled up record for ${record.businessName}`, 'success');
      }
    } catch (err: any) {
      setLookupError(`Lookup failed: ${err.message || 'network error'}. Try again once connected.`);
      hapticWarning();
    } finally {
      setResolving(false);
    }
  };

  const handleManualSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!manualQuery.trim()) {
      hapticWarning();
      return;
    }
    handleQrDecoded(manualQuery.trim());
  };

  const handlePasteManualQuery = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setManualQuery(text.trim());
          hapticQuickTick();
        } else {
          hapticWarning();
        }
      }
    } catch (e) {
      // ignore clipboard permission error
    }
  };

  // Trigger camera on open
  useEffect(() => {
    if (isOpen) {
      setScannedRecord(null);
      setLookupError(null);
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => { stopCamera(); onClose(); }}
      maxWidth="2xl"
      closeOnBackdropClick={false}
      panelClassName="p-6 space-y-5 text-slate-100 font-mono"
    >
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-950 border border-indigo-800 text-indigo-400 rounded-2xl">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                Field Audit QR Scanner
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                  LIVE COMPLIANCE LOOKUP
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-sans">
                Scan business QR passport or select record to instantly inspect CIPC, SARS & Bank audit standing.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 bg-slate-800 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lookup error -- an unmatched scan/search, shown instead of a fabricated record */}
        {lookupError && !scannedRecord && (
          <div className="bg-amber-950/40 border border-amber-800 rounded-2xl p-3.5 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-200">{lookupError}</p>
          </div>
        )}

        {/* Camera Feed / Scanner View */}
        {!scannedRecord ? (
          <div className="space-y-4">
            <div className="relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden min-h-[260px] flex flex-col items-center justify-center">
              
              {/* HTML5 Video & Hidden Canvas */}
              <video ref={videoRef} className={`w-full h-64 object-cover ${cameraActive ? 'block' : 'hidden'}`} />
              <canvas ref={canvasRef} className="hidden" />

              {/* Laser Scan Animation Overlay */}
              {cameraActive && (
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  <div className="w-56 h-56 border-2 border-dashed border-indigo-400 rounded-2xl relative flex items-center justify-center">
                    <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute animate-pulse shadow-lg"></div>
                  </div>
                  <span className="text-[10px] bg-slate-900/90 text-indigo-300 border border-indigo-800 px-3 py-1 rounded-full mt-3 font-bold">
                    Scanning for SMME QR Code...
                  </span>
                </div>
              )}

              {/* Camera Offline / Fallback Display */}
              {!cameraActive && (
                <div className="p-6 text-center space-y-3">
                  <div className="w-16 h-16 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center mx-auto text-indigo-400">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="text-xs text-slate-300 max-w-sm mx-auto">
                    {cameraError || 'Initializing camera feed for field audit compliance check...'}
                  </p>
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 mx-auto cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Restart Camera Stream</span>
                  </button>
                </div>
              )}
            </div>

            {/* Manual Certificate or Registration Lookup Form */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="agent-manual-qr-input" className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Manual Certificate ID or Registration Lookup</span>
                </label>
                <span className="text-[9px] text-slate-500">Camera focus / damaged QR fallback</span>
              </div>
              <form onSubmit={handleManualSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="agent-manual-qr-input"
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="Enter Certificate ID, CIPC # or URL..."
                    className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl pl-8 pr-16 py-2 text-xs text-slate-100 placeholder-slate-500 font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handlePasteManualQuery}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-[9px] text-slate-300 rounded font-mono cursor-pointer flex items-center gap-1"
                  >
                    <Clipboard className="w-2.5 h-2.5" /> Paste
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!manualQuery.trim() || resolving}
                  className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition cursor-pointer flex items-center gap-1.5 ${
                    manualQuery.trim() && !resolving
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {resolving && <Loader2 className="w-3 h-3 animate-spin" />}
                  {resolving ? 'Looking up...' : 'Lookup'}
                </button>
              </form>
            </div>

            {/* Quick Sample Selector -- for testing the scanner flow only. These are
                never real businesses; isDemo on the resulting record disables the
                "Approve & Record Audit" action below. */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Demo Passports (scanner testing only, not real businesses):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SAMPLE_QR_RECORDS.map((record) => (
                  <button
                    key={record.businessId}
                    onClick={() => handleQrDecoded(record.businessId)}
                    className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 rounded-xl text-left transition space-y-1 cursor-pointer"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-100 truncate">{record.businessName}</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 font-bold">
                        {record.trustScore} pts
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 block font-mono">
                      CIPC: {record.registrationNumber}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Scanned Compliance Verification Record View */
          <div className="space-y-5 animate-fade-in">
            {scannedRecord.isDemo && (
              <div className="bg-amber-950/40 border border-amber-800 rounded-2xl p-3 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <p className="text-[11px] text-amber-200 font-bold">
                  DEMO DATA -- this is a sample record for testing the scanner, not a real business. It cannot be approved as a real audit.
                </p>
              </div>
            )}

            {/* Record Summary Banner */}
            <div className={`bg-slate-950 border rounded-2xl p-4 space-y-3 ${scannedRecord.isDemo ? 'border-amber-900/60' : 'border-emerald-900/60'}`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className={`text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded border ${scannedRecord.isDemo ? 'text-amber-400 bg-amber-950 border-amber-800' : 'text-emerald-400 bg-emerald-950 border-emerald-800'}`}>
                    {scannedRecord.isDemo ? 'DEMO RECORD' : 'VERIFIED COMPLIANCE AUDIT'}
                  </span>
                  <h4 className="text-lg font-bold text-slate-100 mt-1">{scannedRecord.businessName}</h4>
                  <p className="text-xs text-slate-400">{scannedRecord.city}, {scannedRecord.province}</p>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-black text-emerald-400">{scannedRecord.trustScore}</div>
                  <span className="text-[10px] font-bold text-emerald-300">{scannedRecord.trustLevel} STANDING</span>
                </div>
              </div>

              {/* Compliance Breakdown Grid -- each badge reflects the real
                  cipc_active/sars_active/id_verified/bank_account_opened
                  columns on the businesses table (via health-check), not a
                  hardcoded "Active" shown regardless of actual status. */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">CIPC Status</span>
                  <span className={`font-bold flex items-center gap-1 mt-0.5 ${scannedRecord.cipcActive ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {scannedRecord.cipcActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    {scannedRecord.cipcActive ? 'Active' : 'Not Verified'}
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">SARS Tax Status</span>
                  <span className={`font-bold flex items-center gap-1 mt-0.5 ${scannedRecord.sarsActive ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {scannedRecord.sarsActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    {scannedRecord.sarsActive ? 'Good Standing' : 'Not Verified'}
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Owner ID</span>
                  <span className={`font-bold flex items-center gap-1 mt-0.5 ${scannedRecord.idVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {scannedRecord.idVerified ? <User className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    {scannedRecord.idVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Bank Account</span>
                  <span className={`font-bold flex items-center gap-1 mt-0.5 ${scannedRecord.bankVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {scannedRecord.bankVerified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    {scannedRecord.bankVerified ? 'Linked' : 'Pending Sync'}
                  </span>
                </div>
              </div>
            </div>

            {/* Audit Notes Input */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Field Audit Inspection Note:</label>
              <textarea
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
                placeholder="Enter field observation notes (e.g., Physical signage confirmed, SARS certificate verified on site)..."
                rows={3}
                disabled={scannedRecord.isDemo}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-sans disabled:opacity-50"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => { setScannedRecord(null); setLookupError(null); }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Scan Another Code
              </button>

              {!scannedRecord.isDemo && (
                <button
                  onClick={() => {
                    if (onAuditApproved) onAuditApproved(scannedRecord);
                    if (onTriggerNotification) {
                      onTriggerNotification(`Field Audit Approved for ${scannedRecord.businessName}`, 'success');
                    }
                    onClose();
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950"
                >
                  <Check className="w-4 h-4" />
                  <span>Approve & Record Audit</span>
                </button>
              )}
            </div>
          </div>
        )}
    </ModalShell>
  );
}
