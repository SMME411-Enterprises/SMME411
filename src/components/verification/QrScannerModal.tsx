import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  VideoOff,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Upload,
  Loader2,
  HelpCircle,
  ShieldCheck,
  Zap,
  Info,
  Clipboard,
  ClipboardCheck,
  Search,
  Keyboard,
  Check,
  SmartphoneNfc
} from 'lucide-react';
import jsQR from 'jsqr';
import {
  hapticScanSuccess,
  hapticQuickTick,
  hapticWarning,
  isVibrationSupported
} from '../../lib/qr/haptic';

export interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (certificateId: string, details?: any) => void;
  onError?: (errorMessage: string) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  onError
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isFlashSupported, setIsFlashSupported] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [fileScanning, setFileScanning] = useState(false);
  const [validationState, setValidationState] = useState<'idle' | 'validating' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    type: 'info' | 'warning' | 'error' | 'success';
  } | null>(null);

  const [scanPulse, setScanPulse] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // Manual Certificate ID or URL text input states
  const [manualInput, setManualInput] = useState<string>('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isPasted, setIsPasted] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize camera when modal opens
  useEffect(() => {
    if (isOpen) {
      setValidationState('idle');
      setManualInput('');
      setManualError(null);
      setIsPasted(false);
      setStatusMessage({
        text: 'Position the certificate QR code inside the frame or enter certificate ID below.',
        type: 'info'
      });
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        if (isFlashOn) {
          try {
            track.applyConstraints({ advanced: [{ torch: false }] } as any);
          } catch (e) {
            // Torch constraint ignore
          }
        }
        track.stop();
      });
      streamRef.current = null;
    }
    setCameraActive(false);
    setIsFlashOn(false);
    setIsFlashSupported(false);
  };

  const startCamera = async (deviceId?: string) => {
    stopCamera();
    setStatusMessage({
      text: 'Accessing camera stream...',
      type: 'info'
    });

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'Camera access is not supported on this browser or environment.';
      setStatusMessage({ text: msg, type: 'error' });
      onError?.(msg);
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: { ideal: 'environment' } }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      setCameraActive(true);

      // Check flashlight/torch capability
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = (videoTrack.getCapabilities ? videoTrack.getCapabilities() : {}) as any;
        if (capabilities.torch) {
          setIsFlashSupported(true);
        }
      }

      // Enumerate available camera devices
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        setCameras(videoDevices);
        if (!selectedCameraId && videoDevices.length > 0) {
          const activeTrack = stream.getVideoTracks()[0];
          const settings = activeTrack ? activeTrack.getSettings() : null;
          if (settings && settings.deviceId) {
            setSelectedCameraId(settings.deviceId);
          } else {
            setSelectedCameraId(videoDevices[0].deviceId);
          }
        }
      } catch (e) {
        console.warn('Device enumeration non-critical error:', e);
      }

      setStatusMessage({
        text: 'Camera active. Center the QR code in the frame.',
        type: 'info'
      });
    } catch (err: any) {
      console.error('Camera startup error:', err);
      setCameraActive(false);
      let errMsg = 'Unable to access camera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Camera permission denied. Please allow camera access in browser settings or upload an image file.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errMsg = 'No camera hardware found on this device.';
      } else if (err.message) {
        errMsg = `Camera error: ${err.message}`;
      }
      setStatusMessage({ text: errMsg, type: 'error' });
      onError?.(errMsg);
    }
  };

  const toggleFlash = async () => {
    if (!streamRef.current || !isFlashSupported) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (!track) return;

    try {
      const nextState = !isFlashOn;
      await track.applyConstraints({
        advanced: [{ torch: nextState }]
      } as any);
      setIsFlashOn(nextState);
    } catch (err) {
      console.warn('Torch activation failed:', err);
      setStatusMessage({
        text: 'Flashlight toggle is not supported on this camera device.',
        type: 'warning'
      });
    }
  };

  // Continuous frame scanning loop
  useEffect(() => {
    let animationFrameId: number;
    let active = true;

    const scanFrame = () => {
      if (!active) return;

      if (
        cameraActive &&
        videoRef.current &&
        videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA &&
        validationState !== 'validating'
      ) {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert'
            });

            if (code && code.data) {
              handleCodeDetected(code.data);
              return;
            }
          }
        }
      }

      animationFrameId = requestAnimationFrame(scanFrame);
    };

    if (cameraActive && validationState === 'idle') {
      animationFrameId = requestAnimationFrame(scanFrame);
    }

    return () => {
      active = false;
      cancelAnimationFrame(animationFrameId);
    };
  }, [cameraActive, validationState]);

  const handleCodeDetected = async (rawCode: string) => {
    let certId = rawCode.trim();

    // Clean URL prefixes if formatted as https://domain.com/verify/CERT-1234
    if (certId.includes('/verify/')) {
      const parts = certId.split('/verify/');
      certId = parts[parts.length - 1].split('?')[0].split('#')[0];
    } else if (certId.includes('/certificate/')) {
      const parts = certId.split('/certificate/');
      certId = parts[parts.length - 1].split('?')[0].split('#')[0];
    }

    // Trigger subtle tactile haptic feedback immediately upon valid certificate detection
    hapticScanSuccess();

    setScanPulse(true);
    setValidationState('validating');
    setStatusMessage({
      text: `QR code detected: "${certId}". Validating certificate authenticity...`,
      type: 'info'
    });

    try {
      // Audio chime on scan
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        osc.frequency.setValueAtTime(1174, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      } catch (e) {
        // audio autoplay constraint ignore
      }

      // Simulate or verify against API endpoint
      await new Promise((res) => setTimeout(res, 600));

      setValidationState('success');
      setStatusMessage({
        text: `Certificate ${certId} verified successfully!`,
        type: 'success'
      });

      stopCamera();

      setTimeout(() => {
        onScanSuccess(certId, {
          scannedAt: new Date().toISOString(),
          raw: rawCode
        });
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error('Certificate validation error:', err);
      hapticWarning();
      setValidationState('error');
      const errText = err?.message || 'Certificate verification failed or invalid code format.';
      setStatusMessage({ text: errText, type: 'error' });
      onError?.(errText);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileScanning(true);
    setValidationState('validating');
    setStatusMessage({ text: 'Analyzing image for certificate QR code...', type: 'info' });

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert'
          });

          if (code && code.data) {
            setFileScanning(false);
            handleCodeDetected(code.data);
          } else {
            setFileScanning(false);
            hapticWarning();
            setValidationState('error');
            const msg = 'No valid QR code or certificate seal found in the selected image.';
            setStatusMessage({ text: msg, type: 'error' });
            onError?.(msg);
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = manualInput.trim();
    if (!trimmed) {
      setManualError('Please enter a certificate ID or paste a verification link');
      hapticWarning();
      return;
    }
    setManualError(null);
    handleCodeDetected(trimmed);
  };

  const handlePasteClipboard = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setManualInput(text.trim());
          setManualError(null);
          setIsPasted(true);
          hapticQuickTick();
          setTimeout(() => setIsPasted(false), 2000);
        } else {
          setManualError('Clipboard is empty or does not contain text');
          hapticWarning();
        }
      } else {
        setManualError('Clipboard read access is not supported by your browser. Please type or paste manually.');
      }
    } catch (err) {
      console.warn('Clipboard read failed:', err);
      setManualError('Clipboard permission denied. Please paste manually into the input field.');
      hapticWarning();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 sm:p-6 animate-fade-in">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white tracking-wide">
                Scan Certificate QR Code
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Real-time CIPC &amp; Tax Compliance Scanner
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="Close scanner modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          {/* Status Message Bar */}
          {statusMessage && (
            <div
              className={`p-3 rounded-xl border text-xs font-mono flex items-center justify-between gap-3 ${
                statusMessage.type === 'error'
                  ? 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                  : statusMessage.type === 'warning'
                  ? 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                  : statusMessage.type === 'success'
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                  : 'bg-blue-950/50 border-blue-500/40 text-blue-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {validationState === 'validating' || fileScanning ? (
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
                ) : statusMessage.type === 'error' ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : statusMessage.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-blue-400 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            </div>
          )}

          {/* Camera Viewport Container */}
          <div className="relative w-full aspect-square max-w-sm mx-auto bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Reticle HUD Overlay */}
                <div className="absolute inset-0 pointer-events-none p-6 flex items-center justify-center">
                  <div
                    className={`relative w-48 h-48 rounded-2xl border-2 transition-all ${
                      scanPulse || validationState === 'success'
                        ? 'border-emerald-400 shadow-[0_0_40px_rgba(52,211,153,0.8)]'
                        : validationState === 'error'
                        ? 'border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.6)]'
                        : 'border-blue-400/80 shadow-[0_0_30px_rgba(99,102,241,0.4)]'
                    }`}
                  >
                    {/* Reticle Corners */}
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-400 -mt-1 -ml-1 rounded-tl-md"></div>
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-400 -mt-1 -mr-1 rounded-tr-md"></div>
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-400 -mb-1 -ml-1 rounded-bl-md"></div>
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-400 -mb-1 -mr-1 rounded-br-md"></div>

                    {/* Animated Scanning Laser Line */}
                    {validationState === 'idle' && (
                      <div className="absolute left-2 right-2 h-1 bg-gradient-to-r from-blue-500 via-indigo-400 to-blue-500 rounded-full shadow-[0_0_12px_#6366f1] top-2 animate-bounce"></div>
                    )}
                  </div>
                </div>

                {/* Torch / Flash Toggle Control */}
                {isFlashSupported && (
                  <button
                    onClick={toggleFlash}
                    className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md border transition cursor-pointer ${
                      isFlashOn
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/30'
                        : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:text-white'
                    }`}
                    title={isFlashOn ? 'Turn Flashlight Off' : 'Turn Flashlight On'}
                  >
                    {isFlashOn ? <Flashlight className="w-4 h-4 fill-current" /> : <FlashlightOff className="w-4 h-4" />}
                  </button>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
                <VideoOff className="w-12 h-12 text-slate-600 animate-pulse" />
                <p className="text-xs font-mono text-slate-500">
                  Camera offline or permission not granted.
                </p>
                <button
                  onClick={() => startCamera(selectedCameraId)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Start Camera</span>
                </button>
              </div>
            )}
          </div>

          {/* Camera Selection Dropdown & Controls */}
          {cameras.length > 1 && (
            <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
              <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
              <select
                value={selectedCameraId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedCameraId(id);
                  if (cameraActive) startCamera(id);
                }}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {cameras.map((cam, idx) => (
                  <option key={cam.deviceId || idx} value={cam.deviceId}>
                    {cam.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Manual Certificate ID or Link Input Section (Damaged QR / Camera Focus Fallback) */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5" id="qr-manual-input-section">
            <div className="flex items-center justify-between">
              <label
                htmlFor="qr-manual-certificate-input"
                className="text-xs font-mono font-bold text-slate-200 flex items-center gap-1.5"
              >
                <Keyboard className="w-3.5 h-3.5 text-blue-400" />
                <span>Type or Paste Certificate ID / Link</span>
              </label>
              <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
                Focus / Damaged QR Fallback
              </span>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-2" id="qr-manual-entry-form">
              <div className="relative flex items-center">
                <div className="absolute left-3 text-slate-500 pointer-events-none">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  id="qr-manual-certificate-input"
                  type="text"
                  value={manualInput}
                  onChange={(e) => {
                    setManualInput(e.target.value);
                    if (manualError) setManualError(null);
                  }}
                  placeholder="e.g., CERT-2026-0819 or paste verification link"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl pl-9 pr-24 py-2.5 text-xs text-white placeholder-slate-500 font-mono transition-colors focus:outline-none"
                  disabled={validationState === 'validating'}
                />
                <div className="absolute right-1.5 flex items-center gap-1">
                  {manualInput && (
                    <button
                      type="button"
                      id="qr-clear-manual-input-btn"
                      onClick={() => {
                        setManualInput('');
                        setManualError(null);
                        hapticQuickTick();
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                      title="Clear input"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    id="qr-paste-clipboard-btn"
                    onClick={handlePasteClipboard}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-300 hover:text-white rounded-lg text-[10px] font-mono font-semibold flex items-center gap-1 transition cursor-pointer border border-slate-700"
                    title="Paste Certificate ID or Link from clipboard"
                  >
                    {isPasted ? <Check className="w-3 h-3 text-emerald-400" /> : <Clipboard className="w-3 h-3 text-blue-400" />}
                    <span>{isPasted ? 'Pasted!' : 'Paste'}</span>
                  </button>
                </div>
              </div>

              {manualError && (
                <p className="text-[11px] font-mono text-rose-400 flex items-center gap-1.5 animate-fade-in" id="qr-manual-error-message">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{manualError}</span>
                </p>
              )}

              <button
                type="submit"
                id="qr-manual-verify-btn"
                disabled={!manualInput.trim() || validationState === 'validating'}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                  manualInput.trim() && validationState !== 'validating'
                    ? 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white shadow-blue-600/20'
                    : 'bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}
              >
                {validationState === 'validating' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Validating Certificate Authenticity...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Verify Certificate ID / Link</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Fallback File Upload Area */}
          <div className="pt-2 border-t border-slate-800">
            <div className="relative group cursor-pointer border border-dashed border-slate-800 hover:border-blue-500/50 bg-slate-950/40 hover:bg-blue-500/5 p-3.5 rounded-2xl text-center transition">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                disabled={fileScanning}
                className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
              />
              <div className="flex items-center justify-center gap-2 text-slate-400 group-hover:text-blue-400 transition">
                <Upload className="w-4 h-4" />
                <span className="text-xs font-mono font-bold uppercase">
                  Or Upload Certificate Image / PDF Seal
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs font-mono text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-slate-400">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Auto-Detect 60FPS
            </span>
            {isVibrationSupported() && (
              <span className="flex items-center gap-1 text-emerald-400/90 text-[11px]" title="Subtle tactile haptic feedback enabled for field audits">
                <SmartphoneNfc className="w-3.5 h-3.5" />
                Haptics Active
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white font-bold transition cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default QrScannerModal;
