// src/components/agent/field/BulkCertificateScannerModal.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  VideoOff,
  X,
  RefreshCw,
  UploadCloud,
  Loader2,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Sparkles,
  Zap,
  Trash2,
  Download,
  Copy,
  Check,
  Smartphone,
  Layers,
  ArrowRight,
  ShieldCheck,
  Building2,
  Plus,
  Play,
  Pause,
  Sun,
  Clipboard
} from 'lucide-react';
import jsQR from 'jsqr';
import { useVerifySuccessAudio } from '../../../hooks/useVerifySuccessAudio';
import { hapticScanSuccess, hapticWarning, hapticQuickTick } from '../../../lib/qr/haptic';
import { offlineFirstEngine, OfflineQueueItem } from '../../../lib/offline-first';
import { exportSyncDiagnosticsCsv } from '../../../lib/reports/SyncDiagnosticsCsvExporter';
import { parseScannedPayload } from '../../../lib/qr/parseScannedPayload';
import { verifyScannedCertificate } from '../../../lib/certificates/verifyScannedCertificate';

export interface ScannedBatchItem {
  id: string;
  certificateNumber: string;
  businessName?: string;
  level?: string;
  timestamp: string;
  rawPayload: string;
  // Whether a real certificate record was actually found for this scan --
  // this used to be hardcoded 'verified' for literally any scanned/typed
  // text, with a fabricated businessName/trustLevel/trustScore and no
  // backend check at all, before being queued into the real offline sync
  // pipeline as VERIFIED_ON_PATROL.
  status: 'verified' | 'unverified';
}

interface BulkCertificateScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBatchProcessed?: (count: number) => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

export function BulkCertificateScannerModal({
  isOpen,
  onClose,
  onBatchProcessed,
  onTriggerNotification
}: BulkCertificateScannerModalProps) {
  const [isScanningActive, setIsScanningActive] = useState(true);
  const [camerasList, setCamerasList] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [scannedBatch, setScannedBatch] = useState<ScannedBatchItem[]>([]);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [scanPulse, setScanPulse] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const duplicateCooldownRef = useRef<Map<string, number>>(new Map());

  const { playVerifySuccessSound } = useVerifySuccessAudio();

  // Extracts the candidate certificate id a scanned/typed payload points
  // at -- the actual verification (businessName/level/status) only ever
  // comes from the real lookup in handleCodeCaptured below, never from
  // fields a QR's own JSON payload merely claims about itself.
  const extractCandidateCertificateId = (rawCode: string): string => {
    const trimmed = rawCode.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        const claimed = parsed.certificateNumber || parsed.certNumber || parsed.id;
        if (claimed) return String(claimed);
      } catch (e) {
        // Not valid JSON -- fall through to URL / bare-string parsing
      }
    }
    return parseScannedPayload(trimmed).id;
  };

  // Enumerate cameras
  const enumerateCameras = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      setCamerasList(videoDevices);

      if (videoDevices.length > 0 && !selectedCameraId) {
        // Prefer rear/environment camera for physical certificate scanning
        const backCamera = videoDevices.find(d => 
          d.label.toLowerCase().includes('back') || 
          d.label.toLowerCase().includes('rear') || 
          d.label.toLowerCase().includes('environment')
        );
        setSelectedCameraId(backCamera ? backCamera.deviceId : videoDevices[0].deviceId);
      }
    } catch (err) {
      console.warn('Error listing cameras:', err);
    }
  }, [selectedCameraId]);

  // Start camera stream
  const startCamera = useCallback(async (deviceId?: string) => {
    setCameraError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId 
          ? { deviceId: { exact: deviceId } } 
          : { facingMode: { ideal: 'environment' } },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      // Check for torch capability
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && typeof (videoTrack.getCapabilities as any) === 'function') {
        const capabilities = (videoTrack.getCapabilities as any)();
        setHasTorch(!!capabilities?.torch);
      } else {
        setHasTorch(false);
      }
    } catch (err: any) {
      console.warn('Failed to start camera:', err);
      setCameraError(err?.message || 'Unable to access camera. Please check permissions or upload QR image file.');
    }
  }, []);

  // Stop camera stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setTorchEnabled(false);
  }, []);

  // Process a successfully captured code. Runs a real backend lookup
  // before marking anything "verified" -- an unmatched scan is now queued
  // honestly as unverified instead of a fabricated full compliance record.
  const handleCodeCaptured = useCallback(async (rawCode: string, source: string = 'Camera') => {
    const now = Date.now();
    const lastSeen = duplicateCooldownRef.current.get(rawCode) || 0;

    // Cooldown check (1.8 seconds between scanning same QR code)
    if (now - lastSeen < 1800) {
      return;
    }
    duplicateCooldownRef.current.set(rawCode, now);

    const candidateId = extractCandidateCertificateId(rawCode);

    // Audio & tactile feedback -- a code was captured, confirmation follows
    playVerifySuccessSound();
    hapticScanSuccess();

    // Trigger green viewfinder pulse animation
    setScanPulse(true);
    setLastScannedCode(candidateId);
    setTimeout(() => setScanPulse(false), 500);

    const lookup = await verifyScannedCertificate(candidateId);

    // Generate batch item
    const newItem: ScannedBatchItem = {
      id: `batch_scan_${now}_${Math.random().toString(36).substring(2, 6)}`,
      certificateNumber: lookup.certificateNumber,
      businessName: lookup.found ? lookup.businessName : undefined,
      level: lookup.found ? lookup.level : undefined,
      timestamp: new Date().toISOString(),
      rawPayload: rawCode,
      status: lookup.found ? 'verified' : 'unverified'
    };

    setScannedBatch(prev => [newItem, ...prev]);

    // Also auto-record the inspection into the offline queue for field
    // synchronization -- status honestly reflects whether the certificate
    // was actually found, not an assumed pass.
    const queueRecord: OfflineQueueItem = {
      id: `queue_cert_scan_${now}`,
      action: 'score',
      data: {
        businessName: newItem.businessName,
        businessId: lookup.businessId,
        certificateNumber: newItem.certificateNumber,
        level: newItem.level,
        scannedAt: newItem.timestamp,
        fieldScannerMode: 'BULK_SEQUENTIAL',
        scanSource: source,
        status: lookup.found ? 'VERIFIED_ON_PATROL' : 'UNVERIFIED_SCAN_LOGGED'
      },
      timestamp: newItem.timestamp,
      retries: 0,
      synced: false,
      priority: lookup.found ? 'high' : 'medium'
    };

    const currentQueue = offlineFirstEngine.getQueue();
    offlineFirstEngine.saveQueue([queueRecord, ...currentQueue]);

    if (onTriggerNotification) {
      if (lookup.found) {
        onTriggerNotification(`Verified certificate "${newItem.certificateNumber}" for ${newItem.businessName} (#${scannedBatch.length + 1} in batch).`, 'info');
      } else {
        onTriggerNotification(`Scanned code "${newItem.certificateNumber}" could not be verified -- no matching certificate found.`, 'alert');
      }
    }
  }, [playVerifySuccessSound, onTriggerNotification, scannedBatch.length]);

  // Main QR detection frame loop
  const scanFrameLoop = useCallback(() => {
    if (!isScanningActive || !videoRef.current || !canvasRef.current) {
      animationFrameRef.current = requestAnimationFrame(scanFrameLoop);
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
      canvas.height = video.videoHeight;
      canvas.width = video.videoWidth;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert'
      });

      if (code && code.data && code.data.trim()) {
        handleCodeCaptured(code.data.trim(), 'Live Camera');
      }
    }

    animationFrameRef.current = requestAnimationFrame(scanFrameLoop);
  }, [isScanningActive, handleCodeCaptured]);

  // Toggle torch / flash
  const handleToggleTorch = async () => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (videoTrack && typeof (videoTrack.applyConstraints as any) === 'function') {
      try {
        const nextState = !torchEnabled;
        await (videoTrack.applyConstraints as any)({
          advanced: [{ torch: nextState }]
        });
        setTorchEnabled(nextState);
        hapticQuickTick();
      } catch (err) {
        console.warn('Failed to toggle torch:', err);
      }
    }
  };

  // Image file drop / upload scan handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessingFile(true);
    let scannedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        
        await new Promise<void>((resolve, reject) => {
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const qr = jsQR(imgData.data, imgData.width, imgData.height);
              if (qr && qr.data) {
                handleCodeCaptured(qr.data.trim(), `File: ${file.name}`);
                scannedCount++;
              }
            }
            URL.revokeObjectURL(objectUrl);
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve();
          };
          img.src = objectUrl;
        });
      } catch (err) {
        console.warn('Error reading image file:', err);
      }
    }

    setIsProcessingFile(false);
    e.target.value = '';

    if (scannedCount > 0 && onTriggerNotification) {
      onTriggerNotification(`Decoded ${scannedCount} QR code(s) from uploaded image files.`, 'success');
    } else if (scannedCount === 0 && onTriggerNotification) {
      onTriggerNotification('No valid QR codes detected in selected image(s).', 'alert');
    }
  };

  // Manual code submit
  const handleManualAdd = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = manualInput.trim();
    if (!trimmed) {
      hapticWarning();
      return;
    }
    handleCodeCaptured(trimmed, 'Manual Keypad Entry');
    setManualInput('');
  };

  // Clipboard paste
  const handlePasteClipboard = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setManualInput(text.trim());
          hapticQuickTick();
        }
      }
    } catch (e) {
      console.warn('Clipboard read error:', e);
    }
  };

  // Remove single item from batch
  const handleRemoveBatchItem = (id: string) => {
    setScannedBatch(prev => prev.filter(item => item.id !== id));
    hapticQuickTick();
  };

  // Clear active batch
  const handleClearBatch = () => {
    if (scannedBatch.length === 0) return;
    if (confirm(`Clear all ${scannedBatch.length} scanned items from this batch?`)) {
      setScannedBatch([]);
      if (onTriggerNotification) {
        onTriggerNotification('Bulk scan batch cleared.', 'info');
      }
    }
  };

  // Export Batch to CSV
  const handleExportBatchCsv = () => {
    if (scannedBatch.length === 0) return;
    const fakeQueueRecords: OfflineQueueItem[] = scannedBatch.map(b => ({
      id: b.id,
      action: 'score',
      data: {
        businessName: b.businessName,
        certificateNumber: b.certificateNumber,
        level: b.level,
        status: b.status
      },
      timestamp: b.timestamp,
      retries: 0,
      synced: false,
      priority: b.status === 'verified' ? 'high' : 'medium'
    }));

    exportSyncDiagnosticsCsv(fakeQueueRecords, {
      fileNamePrefix: 'Bulk_Scanned_Batch_Report'
    });

    if (onTriggerNotification) {
      onTriggerNotification(`Exported ${scannedBatch.length} scanned certificate records to CSV!`, 'success');
    }
  };

  // Finalize Batch and Trigger Sync
  const handleFinishAndSyncBatch = () => {
    const totalCount = scannedBatch.length;
    if (onBatchProcessed) {
      onBatchProcessed(totalCount);
    }
    if (onTriggerNotification) {
      onTriggerNotification(`Bulk scanning complete! ${totalCount} records queued for cloud ledger synchronization.`, 'success');
    }
    onClose();
  };

  // Lifecycle effects
  useEffect(() => {
    if (isOpen) {
      enumerateCameras();
      startCamera(selectedCameraId);
      animationFrameRef.current = requestAnimationFrame(scanFrameLoop);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera, scanFrameLoop, enumerateCameras, selectedCameraId]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      id="bulk-certificate-scanner-modal-overlay"
    >
      <div 
        className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden font-sans"
        id="bulk-certificate-scanner-modal"
      >
        {/* Modal Header with Batch Counter Banner */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-indigo-500/20 to-emerald-500/20 border border-indigo-500/40 text-indigo-400 rounded-2xl shadow-inner">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-100 flex items-center gap-2">
                  Continuous Bulk QR Scanner
                </h3>
                <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Loop Active
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Scan multiple certificates sequentially without closing the viewfinder.
              </p>
            </div>
          </div>

          {/* Prominent Scanned Count Badge */}
          <div className="flex items-center gap-3">
            <div 
              id="bulk-scanner-batch-counter"
              className="px-3.5 py-1.5 bg-emerald-950/90 border-2 border-emerald-500/60 rounded-2xl flex items-center gap-2 text-emerald-300 font-mono shadow-lg shadow-emerald-950/40"
            >
              <Layers className="w-4 h-4 text-emerald-400" />
              <div className="text-right">
                <div className="text-[9px] uppercase tracking-wider font-bold text-emerald-400/80">Batch Count</div>
                <div className="text-base font-black text-slate-100 leading-tight">{scannedBatch.length} SCANNED</div>
              </div>
            </div>

            <button
              type="button"
              id="bulk-scanner-close-btn"
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Close Bulk Scanner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Split Screen (Left: Viewfinder & Controls, Right: Scanned Items List) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* Left Column: Live Camera Viewfinder & Controls (7 cols) */}
          <div className="lg:col-span-7 p-4 sm:p-5 space-y-4 flex flex-col justify-between">
            {/* Viewfinder Frame */}
            <div className="relative rounded-2xl overflow-hidden bg-black border-2 border-slate-700/80 aspect-video sm:aspect-[4/3] flex items-center justify-center shadow-inner group">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                muted
                autoPlay
                playsInline
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Viewfinder Target HUD Overlay */}
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                {/* Aiming Reticle Box */}
                <div 
                  className={`w-48 h-48 sm:w-56 sm:h-56 rounded-2xl border-2 transition-all duration-300 relative flex items-center justify-center ${
                    scanPulse 
                      ? 'border-emerald-400 scale-105 shadow-[0_0_30px_rgba(16,185,129,0.6)] bg-emerald-500/10' 
                      : 'border-indigo-400/70 shadow-[0_0_15px_rgba(99,102,241,0.2)]'
                  }`}
                >
                  {/* Corner Accents */}
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                  <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                  {/* Horizontal Scan Beam Animation */}
                  {isScanningActive && (
                    <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_10px_#10b981] animate-bounce" />
                  )}
                </div>

                {/* Subtitle Scan Guide */}
                <div className="mt-3 px-3 py-1 bg-slate-950/80 backdrop-blur-md rounded-full border border-slate-700/60 text-[11px] font-mono font-bold text-slate-200 shadow-md">
                  {lastScannedCode ? (
                    <span className="text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Scanned: {lastScannedCode}
                    </span>
                  ) : (
                    'Align certificate QR code within target'
                  )}
                </div>
              </div>

              {/* Viewfinder Top Badges & Controls Overlay */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsScanningActive(!isScanningActive)}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold uppercase transition-colors flex items-center gap-1 cursor-pointer ${
                      isScanningActive 
                        ? 'bg-emerald-600 text-white shadow-md' 
                        : 'bg-amber-600 text-white'
                    }`}
                  >
                    {isScanningActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{isScanningActive ? 'Scanning Live' : 'Paused'}</span>
                  </button>

                  {hasTorch && (
                    <button
                      type="button"
                      onClick={handleToggleTorch}
                      className={`p-1.5 rounded-xl text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                        torchEnabled 
                          ? 'bg-amber-500 text-slate-950' 
                          : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                      }`}
                      title="Toggle Torch / Flashlight"
                    >
                      <Sun className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Camera Selector Dropdown */}
                {camerasList.length > 1 && (
                  <select
                    value={selectedCameraId}
                    onChange={(e) => {
                      setSelectedCameraId(e.target.value);
                      startCamera(e.target.value);
                    }}
                    className="bg-slate-950/90 text-slate-200 text-[10px] font-mono border border-slate-700 rounded-xl px-2 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {camerasList.map((cam, idx) => (
                      <option key={cam.deviceId || idx} value={cam.deviceId}>
                        {cam.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Camera Error Message */}
              {cameraError && (
                <div className="absolute inset-0 bg-slate-950/90 p-5 flex flex-col items-center justify-center text-center text-rose-400 gap-2">
                  <AlertCircle className="w-8 h-8" />
                  <p className="text-xs font-mono font-semibold max-w-xs">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => startCamera(selectedCameraId)}
                    className="mt-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Retry Camera Access
                  </button>
                </div>
              )}
            </div>

            {/* Alternative Input Methods: Upload Photos & Manual Keypad */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* File Upload Button */}
                <label className="flex items-center justify-center gap-2 p-2.5 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-300 cursor-pointer transition-colors shadow-xs">
                  {isProcessingFile ? (
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  ) : (
                    <UploadCloud className="w-4 h-4 text-indigo-400" />
                  )}
                  <span>Upload QR Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Direct Paste from Clipboard */}
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  className="flex items-center justify-center gap-2 p-2.5 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-300 cursor-pointer transition-colors shadow-xs"
                  title="Paste QR text payload or verification link from clipboard"
                >
                  <Clipboard className="w-4 h-4 text-amber-400" />
                  <span>Paste From Clipboard</span>
                </button>
              </div>

              {/* Manual Entry Form */}
              <form onSubmit={handleManualAdd} className="flex gap-2">
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Enter Certificate ID (e.g., CERT-411-9821)..."
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 font-mono focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!manualInput.trim()}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-mono font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Active Scanned Batch Records List & Finalization (5 cols) */}
          <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between space-y-4 bg-slate-950/40">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                    Scanned Batch Items ({scannedBatch.length})
                  </h4>
                </div>

                {scannedBatch.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearBatch}
                    className="text-[10px] font-mono text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All
                  </button>
                )}
              </div>

              {/* Items List Container */}
              <div className="mt-3 space-y-2 max-h-[320px] sm:max-h-[380px] overflow-y-auto pr-1">
                {scannedBatch.length === 0 ? (
                  <div className="py-12 px-4 text-center border border-dashed border-slate-800 rounded-2xl text-slate-500">
                    <QrCode className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                    <p className="text-xs font-mono font-bold text-slate-400">Batch is Empty</p>
                    <p className="text-[10px] text-slate-500 mt-1 max-w-[200px] mx-auto">
                      Aim the camera at certificate QR cards. Each code will be recorded here automatically.
                    </p>
                  </div>
                ) : (
                  scannedBatch.map((item, index) => {
                    const isCopied = copiedId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2.5 text-xs hover:border-slate-700 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                            #{scannedBatch.length - index}
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-mono font-bold truncate ${item.status === 'verified' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                {item.certificateNumber}
                              </span>
                              <span className={`px-1.5 py-0.2 text-[9px] font-mono font-bold rounded border ${
                                item.status === 'verified'
                                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              }`}>
                                {item.status === 'verified' ? (item.level || 'VERIFIED') : 'NOT FOUND'}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">
                              {item.businessName || 'No matching certificate on record'} • {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </div>
                          </div>
                        </div>

                        {/* Item Row Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(item.certificateNumber);
                              setCopiedId(item.id);
                              setTimeout(() => setCopiedId(null), 2000);
                            }}
                            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Copy Certificate ID"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveBatchItem(item.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Remove from batch"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Bottom Batch Actions & Finalize Buttons */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  id="btn-export-scanned-batch-csv"
                  onClick={handleExportBatchCsv}
                  disabled={scannedBatch.length === 0}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-mono font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                >
                  <Download className="w-3.5 h-3.5 text-slate-400" />
                  <span>Export Batch CSV</span>
                </button>

                <button
                  type="button"
                  id="btn-finish-bulk-scan-batch"
                  onClick={handleFinishAndSyncBatch}
                  className="px-3 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-mono font-black uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-emerald-950/40 cursor-pointer hover:scale-[1.02] active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finish & Sync ({scannedBatch.length})</span>
                </button>
              </div>

              <div className="text-[10px] text-center text-slate-500 font-mono">
                Scanned certificates are continuously saved to local memory and queue ledger.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
