import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import {
  ShieldCheck,
  Camera,
  X,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Loader2,
  RefreshCw,
  Search,
  Clipboard,
  Keyboard,
  XCircle,
  Building2,
  Calendar,
  KeyRound
} from 'lucide-react';
import { OfflineQRVerifier, OfflineVerificationResult } from '../../lib/security/OfflineQRVerifier';
import { hapticScanSuccess, hapticQuickTick, hapticWarning } from '../../lib/qr/haptic';

interface OfflineCertScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

// Real, zero-network RSA-SHA256 verification of a certificate QR/NFC
// payload -- see src/lib/security/OfflineQRVerifier.ts. This modal never
// calls the network: it only decodes and cryptographically checks whatever
// payload the camera or manual entry produces, which is the whole point of
// an "offline" scanner (field agents working in cell network outages).
export function OfflineCertScannerModal({ isOpen, onClose, onTriggerNotification }: OfflineCertScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState<boolean>(false);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [result, setResult] = useState<OfflineVerificationResult | null>(null);
  const [manualPayload, setManualPayload] = useState<string>('');
  const animationFrameRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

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
      setCameraError('Camera access unavailable. Use manual entry below -- offline verification works the same either way.');
      setScanning(false);
      setCameraActive(false);
    }
  };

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
        const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });

        if (code && code.data) {
          handlePayload(code.data);
          stopCamera();
          return;
        }
      }
    }
    animationFrameRef.current = requestAnimationFrame(scanFrame);
  };

  const handlePayload = async (payload: string) => {
    setScanning(false);
    setVerifying(true);
    try {
      const verification = await OfflineQRVerifier.verifyOfflinePayload(payload);
      setResult(verification);
      if (verification.isValid) {
        hapticScanSuccess();
        onTriggerNotification?.(`✅ Certificate verified offline: ${verification.certificateId}`, 'success');
      } else {
        hapticWarning();
        onTriggerNotification?.(
          verification.error || (verification.tamperCheckPassed === false ? 'Certificate signature invalid' : 'Certificate is not valid'),
          'alert'
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleManualSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!manualPayload.trim()) {
      hapticWarning();
      return;
    }
    handlePayload(manualPayload.trim());
  };

  const handlePasteManualPayload = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setManualPayload(text.trim());
          hapticQuickTick();
        } else {
          hapticWarning();
        }
      }
    } catch {
      // ignore clipboard permission error
    }
  };

  useEffect(() => {
    if (isOpen) {
      setResult(null);
      setManualPayload('');
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in font-mono">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5 text-slate-100 relative">
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-950 border border-indigo-800 text-indigo-400 rounded-2xl">
              <WifiOff className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                Offline Certificate Scanner
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
                  ZERO NETWORK
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-sans">
                Verifies a certificate's real RSA-SHA256 signature on-device -- works with no cell signal or Wi-Fi.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 bg-slate-800 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!result ? (
          <div className="space-y-4">
            <div className="relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden min-h-[260px] flex flex-col items-center justify-center">
              <video ref={videoRef} className={`w-full h-64 object-cover ${cameraActive ? 'block' : 'hidden'}`} />
              <canvas ref={canvasRef} className="hidden" />

              {cameraActive && (
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  <div className="w-56 h-56 border-2 border-dashed border-indigo-400 rounded-2xl relative flex items-center justify-center">
                    <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute animate-pulse shadow-lg"></div>
                  </div>
                  <span className="text-[10px] bg-slate-900/90 text-indigo-300 border border-indigo-800 px-3 py-1 rounded-full mt-3 font-bold">
                    Scanning for Certificate QR Code...
                  </span>
                </div>
              )}

              {verifying && (
                <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                  <span className="text-xs text-slate-300">Verifying signature on-device...</span>
                </div>
              )}

              {!cameraActive && !verifying && (
                <div className="p-6 text-center space-y-3">
                  <div className="w-16 h-16 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center mx-auto text-indigo-400">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="text-xs text-slate-300 max-w-sm mx-auto">
                    {cameraError || 'Initializing camera feed...'}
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

            {/* Manual Payload Entry */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="offline-cert-manual-input" className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Manual QR / NFC Payload Entry</span>
                </label>
                <span className="text-[9px] text-slate-500">Camera focus / damaged QR fallback</span>
              </div>
              <form onSubmit={handleManualSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="offline-cert-manual-input"
                    type="text"
                    value={manualPayload}
                    onChange={(e) => setManualPayload(e.target.value)}
                    placeholder="Paste SMME411:// payload or raw JSON..."
                    className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl pl-8 pr-16 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handlePasteManualPayload}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-[9px] text-slate-300 rounded font-mono cursor-pointer flex items-center gap-1"
                  >
                    <Clipboard className="w-2.5 h-2.5" /> Paste
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!manualPayload.trim() || verifying}
                  className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition cursor-pointer flex items-center gap-1.5 ${
                    manualPayload.trim() && !verifying
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {verifying && <Loader2 className="w-3 h-3 animate-spin" />}
                  {verifying ? 'Verifying...' : 'Verify'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* Verification Result View */
          <div className="space-y-5 animate-fade-in">
            <div
              className={`bg-slate-950 border rounded-2xl p-4 space-y-3 ${
                result.isValid ? 'border-emerald-900/60' : 'border-rose-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {result.isValid ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
                )}
                <div>
                  <span
                    className={`text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded border ${
                      result.isValid
                        ? 'text-emerald-400 bg-emerald-950 border-emerald-800'
                        : 'text-rose-400 bg-rose-950 border-rose-800'
                    }`}
                  >
                    {result.isValid ? 'Signature Verified Offline' : 'Not Valid'}
                  </span>
                  {result.certificateId && <h4 className="text-sm font-bold text-white mt-1 font-mono">{result.certificateId}</h4>}
                </div>
              </div>

              {result.error && (
                <div className="bg-rose-950/40 border border-rose-800 rounded-xl p-2.5 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-rose-200">{result.error}</p>
                </div>
              )}

              {result.certificateId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1"><Building2 className="w-3 h-3" /> Business ID</span>
                    <span className="font-bold text-slate-200 block mt-0.5 truncate">{result.businessId}</span>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400">Certification Level</span>
                    <span className="font-bold text-slate-200 block mt-0.5 uppercase">{result.level}</span>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Expires</span>
                    <span className={`font-bold block mt-0.5 ${result.isExpired ? 'text-rose-400' : 'text-slate-200'}`}>
                      {result.expiresAt ? new Date(result.expiresAt).toLocaleDateString() : 'Unknown'}
                      {result.isExpired ? ' (Expired)' : ''}
                    </span>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1"><KeyRound className="w-3 h-3" /> Signature</span>
                    <span className={`font-bold flex items-center gap-1 mt-0.5 ${result.tamperCheckPassed ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {result.tamperCheckPassed ? <ShieldCheck className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      {result.tamperCheckPassed ? `Valid (${result.signatureAlgorithm})` : 'Invalid / Tampered'}
                    </span>
                  </div>
                </div>
              )}

              <div className="bg-amber-950/30 border border-amber-900/50 rounded-xl p-2.5 flex items-start gap-2">
                <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-200/90">{result.note}</p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  setResult(null);
                  setManualPayload('');
                  startCamera();
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Scan Another Certificate
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
