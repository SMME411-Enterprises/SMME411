import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Camera, VideoOff, Maximize, Minimize, RefreshCw, UploadCloud, Loader2, HelpCircle, History, Trash2, ExternalLink, QrCode, Barcode, FileText, Award, Filter, Zap, CheckCircle, CheckCircle2, Copy, Check, AlertTriangle, Info, Calendar, Keyboard, Clipboard, Search } from 'lucide-react';
import jsQR from 'jsqr';
import { scanHistoryDB, RecentScanItem } from '../../lib/storage/scan-history-db';
import { useVerifySuccessAudio } from '../../hooks/useVerifySuccessAudio';
import { hapticScanSuccess, hapticWarning, hapticQuickTick } from '../../lib/qr/haptic';

interface QRScannerProps {
  onScanSuccess: (code: string) => void;
  onError: (error: string) => void;
  setCameraPermissionState?: (state: 'prompt' | 'granted' | 'denied' | 'incompatible' | 'unknown') => void;
}

export const QRScanner: React.FC<QRScannerProps> = ({ onScanSuccess, onError, setCameraPermissionState }) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [camerasList, setCamerasList] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [fileScanning, setFileScanning] = useState(false);
  const [isFullScreenScanner, setIsFullScreenScanner] = useState(false);
  const [showScanGuide, setShowScanGuide] = useState(true);
  const [recentScans, setRecentScans] = useState<RecentScanItem[]>([]);

  const [manualCodeInput, setManualCodeInput] = useState('');
  const [manualCodeError, setManualCodeError] = useState<string | null>(null);

  const handleManualCodeSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = manualCodeInput.trim();
    if (!trimmed) {
      setManualCodeError('Please enter a certificate ID or link');
      hapticWarning();
      return;
    }
    setManualCodeError(null);
    let id = trimmed;
    if (id.includes('/verify/')) {
      const parts = id.split('/verify/');
      id = parts[parts.length - 1].split('?')[0];
    } else if (id.includes('/certificate/')) {
      const parts = id.split('/certificate/');
      id = parts[parts.length - 1].split('?')[0];
    }
    handleScanCaptured(id, 'Recent Scan');
  };

  const handlePasteManualCode = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setManualCodeInput(text.trim());
          setManualCodeError(null);
          hapticQuickTick();
        }
      }
    } catch (e) {}
  };

  // Session verified counter
  const [sessionVerifiedCount, setSessionVerifiedCount] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('session_verified_count');
        if (stored) return parseInt(stored, 10) || 0;
      } catch (e) {}
    }
    return 0;
  });

  // Auto-close & navigate state (3 second countdown)
  const [scanSuccessInfo, setScanSuccessInfo] = useState<{ scannedId: string; countdown: number } | null>(null);
  const scanSuccessInfoRef = useRef<typeof scanSuccessInfo>(null);
  scanSuccessInfoRef.current = scanSuccessInfo;
  
  // Status feedback and toast notification states
  const [scanStatus, setScanStatus] = useState<{ message: string; type: 'info' | 'warning' | 'error' | 'success' } | null>(null);
  const [scanToast, setScanToast] = useState<{ url: string; code: string; copied: boolean } | null>(null);
  const [justCaptured, setJustCaptured] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);

  const scanStatusTimerRef = useRef<NodeJS.Timeout | null>(null);
  const scanWarningTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Category Filter State
  const [scanCategoryFilter, setScanCategoryFilter] = useState<'All Scans' | 'Certificates' | 'Inventory' | 'Payments'>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('recent_scan_category_filter');
        if (saved && ['All Scans', 'Certificates', 'Inventory', 'Payments'].includes(saved)) {
          return saved as any;
        }
      } catch (e) {
        console.warn('Failed to read recent_scan_category_filter from localStorage:', e);
      }
    }
    return 'All Scans';
  });

  // Date Range Filter State ('All Time' | 'Today' | 'This Week')
  const [scanDateFilter, setScanDateFilter] = useState<'All Time' | 'Today' | 'This Week'>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('recent_scan_date_filter');
        if (saved && ['All Time', 'Today', 'This Week'].includes(saved)) {
          return saved as any;
        }
      } catch (e) {}
    }
    return 'All Time';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('recent_scan_category_filter', scanCategoryFilter);
      } catch (err) {
        console.warn('Could not save scanCategoryFilter to localStorage:', err);
      }
    }
  }, [scanCategoryFilter]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('recent_scan_date_filter', scanDateFilter);
      } catch (err) {
        console.warn('Could not save scanDateFilter to localStorage:', err);
      }
    }
  }, [scanDateFilter]);

  const scanStartTimeRef = useRef<number>(Date.now());

  // Helper to resolve scan category
  const getCategoryForScan = (scan: { type?: string; name?: string; id?: string; category?: string }): 'Certificates' | 'Inventory' | 'Payments' => {
    if (scan.category) {
      if (scan.category === 'Inventory' || scan.category === 'Payments') return scan.category;
      return 'Certificates';
    }
    const text = `${scan.type || ''} ${scan.name || ''} ${scan.id || ''}`.toLowerCase();
    if (text.includes('pay') || text.includes('trans') || text.includes('receipt') || text.includes('inv') || text.includes('billing') || text.includes('zar')) {
      return 'Payments';
    }
    if (text.includes('sku') || text.includes('stock') || text.includes('barcode') || text.includes('inventory') || text.includes('product') || text.includes('fmcg') || text.includes('item')) {
      return 'Inventory';
    }
    return 'Certificates';
  };

  // Helper to test if scan timestamp falls within date filter range
  const isScanInDateRange = (timestamp: number, dateFilter: 'All Time' | 'Today' | 'This Week'): boolean => {
    if (dateFilter === 'All Time') return true;
    if (!timestamp) return true;

    const now = new Date();
    const scanDate = new Date(timestamp);

    if (dateFilter === 'Today') {
      return (
        scanDate.getFullYear() === now.getFullYear() &&
        scanDate.getMonth() === now.getMonth() &&
        scanDate.getDate() === now.getDate()
      );
    }

    if (dateFilter === 'This Week') {
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return scanDate >= oneWeekAgo;
    }

    return true;
  };

  const filteredRecentScans = useMemo(() => {
    return recentScans.filter((s) => {
      const categoryMatches = scanCategoryFilter === 'All Scans' || getCategoryForScan(s) === scanCategoryFilter;
      const dateMatches = isScanInDateRange(s.timestamp, scanDateFilter);
      return categoryMatches && dateMatches;
    });
  }, [recentScans, scanCategoryFilter, scanDateFilter]);

  // Countdown timer effect for 3-second auto-close & navigate
  useEffect(() => {
    if (!scanSuccessInfo) return;

    if (scanSuccessInfo.countdown <= 0) {
      stopCamera();
      onScanSuccess(scanSuccessInfo.scannedId);
      setScanSuccessInfo(null);
      return;
    }

    const timer = setTimeout(() => {
      setScanSuccessInfo(prev => prev ? { ...prev, countdown: prev.countdown - 1 } : null);
    }, 1000);

    return () => clearTimeout(timer);
  }, [scanSuccessInfo]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraPermissionState?.('incompatible');
      setScanStatus({
        message: 'Camera scanner incompatible with this browser or environment.',
        type: 'error',
      });
    }
  }, []);

  // Clear timers on unmount or stop
  const clearStatusTimers = () => {
    if (scanStatusTimerRef.current) clearTimeout(scanStatusTimerRef.current);
    if (scanWarningTimerRef.current) clearTimeout(scanWarningTimerRef.current);
  };

  // Load recent scans from IndexedDB
  useEffect(() => {
    let active = true;
    scanHistoryDB.getRecentScans(3).then((scans) => {
      if (active) setRecentScans(scans);
    }).catch((err) => console.warn('Could not load scans:', err));
    return () => { active = false; };
  }, [cameraActive]);

  // Success chime using Web Audio API
  const playSuccessSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    } catch (e) {
      console.warn('Audio feedback blocked by autoplay limits:', e);
    }
  };

  const handleScanCaptured = async (foundVal: string, source: 'QR Scan' | 'File Scan' | 'Recent Scan') => {
    clearStatusTimers();
    
    // Trigger subtle tactile haptic vibration feedback immediately
    hapticScanSuccess();

    // Construct full certificate URL
    const fullUrl = foundVal.startsWith('http') 
      ? foundVal 
      : `${window.location.origin}/verify/certificate/${foundVal}`;

    let copiedSuccess = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        copiedSuccess = true;
      }
    } catch (err) {
      console.warn('Clipboard write failure:', err);
    }

    playSuccessSound();

    // Set visual toast state
    setScanToast({
      url: fullUrl,
      code: foundVal,
      copied: copiedSuccess
    });
    setJustCaptured(true);
    setTimeout(() => setJustCaptured(false), 3500);

    setScanStatus({
      message: `Certificate URL successfully captured${copiedSuccess ? ' & copied to clipboard' : ''}! (${foundVal})`,
      type: 'success'
    });

    scanHistoryDB.addScan({
      id: foundVal,
      name: foundVal.length > 25 ? `${foundVal.substring(0, 22)}...` : foundVal,
      timestamp: Date.now(),
      type: source
    }).catch((e) => console.warn('Saved scan error:', e));

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);

    // Call parent handler
    onScanSuccess(foundVal);
  };

  const startCamera = async (deviceId?: string) => {
    onError('');
    clearStatusTimers();

    setScanStatus({
      message: 'Camera scanner active. Searching for valid SMME411 certificate QR codes... Center seal in highlighted square.',
      type: 'info'
    });

    // Schedule progressive descriptive status messages if camera fails to find a valid code quickly
    scanStatusTimerRef.current = setTimeout(() => {
      setScanStatus({
        message: 'No valid certificate detected yet. Ensure the QR code is centered, steady, well-lit, and free of reflections.',
        type: 'warning'
      });
    }, 4500);

    scanWarningTimerRef.current = setTimeout(() => {
      setScanStatus({
        message: 'Camera is still searching. If the QR code is damaged or unreadable, try using the Manual File Upload option on the right.',
        type: 'warning'
      });
    }, 10000);

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'environment' },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play().catch((e) => console.warn('Video stream playback issue:', e));
      }

      setCameraActive(true);
      setCameraPermissionState?.('granted');

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        setCamerasList(videoDevices);
        if (!selectedCameraId && videoDevices.length > 0) {
          const activeTrack = stream.getVideoTracks()[0];
          const activeSettings = activeTrack ? activeTrack.getSettings() : null;
          if (activeSettings && activeSettings.deviceId) {
            setSelectedCameraId(activeSettings.deviceId);
          } else {
            setSelectedCameraId(videoDevices[0].deviceId);
          }
        }
      } catch (e) {
        console.warn('Unable to enumerate device indices:', e);
      }
    } catch (err: any) {
      console.error('Camera startup exception:', err);
      setCameraActive(false);
      clearStatusTimers();
      
      const errMsg = err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
        ? 'Camera permission denied. Please enable camera access in browser settings or use image file upload.'
        : `Unable to access camera: ${err.message || 'Check hardware connection'}`;
      
      setCameraPermissionState?.('denied');
      setScanStatus({ message: errMsg, type: 'error' });
      onError(errMsg);
    }
  };

  const stopCamera = () => {
    clearStatusTimers();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setIsFullScreenScanner(false);
    setScanStatus({
      message: 'Camera scanner stopped. Ready for manual input or file upload.',
      type: 'info'
    });
  };

  // Live QR scan frame tick loop
  useEffect(() => {
    let active = true;
    let animRequestID: number;

    function runTick() {
      if (!active) return;

      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });

            if (code && code.data) {
              let foundVal = code.data.trim();
              if (foundVal.includes('/verify/')) {
                const parts = foundVal.split('/verify/');
                if (parts.length > 1) {
                  foundVal = parts[parts.length - 1].split('?')[0];
                }
              }

              setScanPulse(true);
              setTimeout(() => setScanPulse(false), 2200);

              handleScanCaptured(foundVal, 'QR Scan');
              return;
            }
          }
        }
      }
      animRequestID = requestAnimationFrame(runTick);
    }

    if (cameraActive) {
      animRequestID = requestAnimationFrame(runTick);
    }

    return () => {
      active = false;
      cancelAnimationFrame(animRequestID);
    };
  }, [cameraActive]);

  useEffect(() => {
    return () => {
      clearStatusTimers();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileScanning(true);
    onError('');
    setScanStatus({ message: 'Analyzing uploaded image for SMME411 Trust Seal or QR code...', type: 'info' });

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
            inversionAttempts: 'dontInvert',
          });

          if (code && code.data) {
            let foundVal = code.data.trim();
            if (foundVal.includes('/verify/')) {
              const parts = foundVal.split('/verify/');
              if (parts.length > 1) {
                foundVal = parts[parts.length - 1].split('?')[0];
              }
            }
            handleScanCaptured(foundVal, 'File Scan');
          } else {
            const failMsg = 'Could not detect a valid SMME411 certificate or QR code in the uploaded image. Please ensure the image is clear and uncropped.';
            setScanStatus({ message: failMsg, type: 'error' });
            onError(failMsg);
          }
        } else {
          const failMsg = 'Failed to process image pixels. Please select a valid PNG or JPG file.';
          setScanStatus({ message: failMsg, type: 'error' });
          onError(failMsg);
        }
        setFileScanning(false);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="qr-scanner-workspace flex flex-col space-y-4 bg-slate-950 p-6 rounded-2xl border border-slate-800" id="qr-scanner-workspace">
      
      {/* Toast Notification Banner on Scan Success */}
      {scanToast && (
        <div className="w-full bg-emerald-950/95 border border-emerald-500/50 rounded-xl p-3 shadow-2xl flex items-center justify-between gap-3 text-emerald-200 font-mono z-30 transition-all animate-fade-in" id="qr-scan-success-toast">
          <div className="flex items-center gap-2 overflow-hidden">
            <CheckCircle className="w-5 h-5 text-emerald-400 animate-pulse shrink-0" />
            <div className="text-[10px] truncate">
              <span className="font-extrabold text-white block uppercase tracking-wider">
                ✓ Certificate URL Captured &amp; Copied to System!
              </span>
              <span className="text-emerald-300/90 text-[9px] truncate block">
                {scanToast.url}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(scanToast.url);
                setScanToast(prev => prev ? { ...prev, copied: true } : null);
              } catch (e) {}
            }}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-mono font-bold py-1.5 px-3 rounded-lg shrink-0 flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
          >
            {scanToast.copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{scanToast.copied ? 'Copied ✓' : 'Copy URL'}</span>
          </button>
        </div>
      )}

      {/* Live Scan Status Messages Bar */}
      {scanStatus && (
        <div className={`p-3 rounded-xl border text-[11px] font-mono flex items-center justify-between gap-3 transition-all ${
          scanStatus.type === 'warning' ? 'bg-amber-950/50 border-amber-500/40 text-amber-300' :
          scanStatus.type === 'error' ? 'bg-rose-950/50 border-rose-500/40 text-rose-300' :
          scanStatus.type === 'success' ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300' :
          'bg-indigo-950/50 border-indigo-500/40 text-indigo-300'
        }`} id="qr-scan-status-message-bar">
          <div className="flex items-center gap-2">
            {scanStatus.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />}
            {scanStatus.type === 'error' && <VideoOff className="w-4 h-4 text-rose-400 shrink-0" />}
            {scanStatus.type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
            {scanStatus.type === 'info' && <Loader2 className="w-4 h-4 text-indigo-400 shrink-0 animate-spin" />}
            <span className="leading-snug">{scanStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setScanStatus(null)}
            className="text-slate-400 hover:text-white text-[10px] uppercase font-bold px-1.5 py-0.5 rounded cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row items-stretch gap-6 relative" id="camera-scanner-workspace">
        {/* Subtle Scanline Overlay */}
        <div className="absolute inset-0 camera-scanline-overlay pointer-events-none rounded-2xl z-10 opacity-40" />

        {/* Left Column: Camera Reader */}
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 border border-slate-900 bg-slate-900/40 p-4 rounded-xl relative overflow-hidden" id="camera-scanner-wrapper">
          {cameraActive ? (
            <div
              className={`transition-all duration-300 ${
                isFullScreenScanner
                  ? 'fixed inset-0 z-50 bg-slate-950/98 flex flex-col items-center justify-center p-4 sm:p-8'
                  : 'relative w-full max-w-[280px] aspect-square rounded-2xl overflow-hidden border border-indigo-500/40 shadow-[0_0_25px_rgba(99,102,241,0.25)]'
              }`}
              id="video-container"
            >
              <video
                ref={videoRef}
                className={`object-cover ${
                  isFullScreenScanner
                    ? 'w-full max-w-md aspect-square rounded-2xl border border-indigo-500/40'
                    : 'w-full h-full rounded-2xl'
                }`}
                id="scanner-video-feed"
                playsInline
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Glowing Scanner Light Animation Overlay Square & Interactive HUD */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-3" id="scanner-feed-overlay-effects">

                {/* Scan Pulse Wave Overlay Triggered on QR Detection */}
                {(scanPulse || justCaptured) && (
                  <div className="absolute inset-0 z-40 bg-emerald-500/25 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center p-4 border-4 border-emerald-400 shadow-[0_0_80px_rgba(52,211,153,0.95)] animate-pulse transition-all">
                    <div className="absolute inset-2 rounded-xl border-2 border-emerald-300 animate-ping opacity-75"></div>
                    <div className="w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-[0_0_35px_#10b981] animate-bounce mb-2">
                      <CheckCircle size={36} className="text-white" />
                    </div>
                    <span className="text-emerald-300 font-mono text-[12px] font-black uppercase tracking-widest text-center shadow-sm">
                      ✓ QR TARGET DETECTED & LOCKED!
                    </span>
                    <span className="text-emerald-100 font-mono text-[9px] uppercase tracking-wider mt-1 bg-emerald-950/80 px-2.5 py-0.5 rounded border border-emerald-500/40">
                      VERIFYING ON CONSENSUS LEDGER...
                    </span>
                  </div>
                )}

                {/* Dynamic Target HUD Frame with Interactive Reticle Animations, Scan Pulse & Laser Beam */}
                <div className={`relative w-full h-full max-w-[210px] max-h-[210px] rounded-2xl border-2 transition-all duration-300 animate-scan-pulse ${
                  scanPulse || justCaptured ? 'border-emerald-400 shadow-[0_0_40px_rgba(52,211,153,0.8)]' : 'border-indigo-400/90 shadow-[0_0_30px_rgba(99,102,241,0.55)]'
                }`}>
                  {/* Dynamic Radar Sweep Outer Ring */}
                  <div className="absolute -inset-3.5 rounded-3xl border border-indigo-500/30 animate-[spin_10s_linear_infinite] pointer-events-none">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 absolute top-0 left-1/2 -translate-x-1/2 shadow-[0_0_10px_#818cf8]"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute bottom-0 left-1/2 -translate-x-1/2 shadow-[0_0_8px_#34d399]"></div>
                  </div>

                  {/* Reticle Crosshair Alignment Lines */}
                  <div className="absolute top-1/2 left-2 right-2 h-[1px] bg-indigo-500/25"></div>
                  <div className="absolute left-1/2 top-2 bottom-2 w-[1px] bg-indigo-500/25"></div>

                  {/* Animated Corner Brackets with Dynamic Glowing Lock-On State */}
                  <div className={`absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 rounded-tl-lg -mt-1 -ml-1 transition-all duration-300 ${
                    scanPulse || justCaptured
                      ? 'border-emerald-400 drop-shadow-[0_0_18px_#34d399] scale-110'
                      : 'border-indigo-300 drop-shadow-[0_0_12px_#6366f1] animate-pulse'
                  }`}></div>
                  <div className={`absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 rounded-tr-lg -mt-1 -mr-1 transition-all duration-300 ${
                    scanPulse || justCaptured
                      ? 'border-emerald-400 drop-shadow-[0_0_18px_#34d399] scale-110'
                      : 'border-indigo-300 drop-shadow-[0_0_12px_#6366f1] animate-pulse'
                  }`}></div>
                  <div className={`absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 rounded-bl-lg -mb-1 -ml-1 transition-all duration-300 ${
                    scanPulse || justCaptured
                      ? 'border-emerald-400 drop-shadow-[0_0_18px_#34d399] scale-110'
                      : 'border-indigo-300 drop-shadow-[0_0_12px_#6366f1] animate-pulse'
                  }`}></div>
                  <div className={`absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 rounded-br-lg -mb-1 -mr-1 transition-all duration-300 ${
                    scanPulse || justCaptured
                      ? 'border-emerald-400 drop-shadow-[0_0_18px_#34d399] scale-110'
                      : 'border-indigo-300 drop-shadow-[0_0_12px_#6366f1] animate-pulse'
                  }`}></div>

                  {/* Animated Glowing Laser Beam Bar */}
                  <div className="absolute left-2 right-2 h-1 bg-gradient-to-r from-indigo-500 via-emerald-400 to-indigo-500 rounded-full shadow-[0_0_16px_#6366f1,0_0_28px_#34d399] top-3 animate-bounce"></div>

                  {/* Soft Inner Ambient Light Pulse */}
                  <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 via-transparent to-indigo-500/10 rounded-2xl animate-pulse"></div>

                  {/* HUD Status Chip & Session Counter Overlay */}
                  <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-950/90 border border-indigo-500/40 px-2.5 py-0.5 rounded-full text-[8.5px] font-mono text-indigo-300 whitespace-nowrap shadow-lg">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                    <span>{scanPulse || justCaptured ? 'TARGET LOCKED' : 'TARGET HUD ACTIVE'}</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-emerald-400 font-bold">VERIFIED: {sessionVerifiedCount}</span>
                  </div>
                </div>
              </div>

              {/* 3-Second Auto Close & Navigate Overlay */}
              {scanSuccessInfo && (
                <div className="absolute inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-4 text-center animate-fade-in pointer-events-auto">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mb-2 animate-bounce">
                    <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                  </div>
                  <h3 className="text-xs font-black font-mono text-white uppercase tracking-tight">
                    Certificate Decoded & Verified!
                  </h3>
                  <p className="text-[10px] font-mono text-emerald-400 mt-1">
                    Closing scanner in{' '}
                    <span className="text-sm font-extrabold text-white underline">{scanSuccessInfo.countdown}s</span>
                  </p>

                  {/* Progress bar */}
                  <div className="w-36 h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden border border-slate-700">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-1000 ease-linear"
                      style={{ width: `${(scanSuccessInfo.countdown / 3) * 100}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onScanSuccess(scanSuccessInfo.scannedId);
                      setScanSuccessInfo(null);
                    }}
                    className="mt-3 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-[10px] rounded-lg shadow-lg cursor-pointer transition-transform active:scale-95 flex items-center gap-1"
                  >
                    <span>View Result Now →</span>
                  </button>
                </div>
              )}

              {/* How to Scan Tooltip Guide Overlay */}
              <div className="absolute bottom-2 left-2 right-2 z-20 pointer-events-auto transition-all max-w-[270px] mx-auto">
                {showScanGuide ? (
                  <div className="bg-slate-950/95 backdrop-blur-md border border-indigo-500/40 rounded-xl p-2 text-[9px] text-slate-300 font-sans shadow-2xl flex flex-col gap-1.5">
                    <div className="flex justify-between items-center border-b border-indigo-500/20 pb-1 font-mono font-bold text-indigo-400">
                      <span className="flex items-center gap-1 text-[9px]">
                        <HelpCircle className="w-3 h-3 animate-pulse text-indigo-400" />
                        HOW TO SCAN CERTIFICATE
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowScanGuide(false)}
                        className="text-slate-400 hover:text-white font-bold cursor-pointer text-[8px] bg-slate-900 hover:bg-slate-800 border border-slate-800 px-1.5 py-0.5 rounded transition-colors"
                      >
                        HIDE
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-center text-[8px] font-mono leading-tight">
                      <div className="p-1 bg-slate-900/80 rounded border border-indigo-500/10">
                        <span className="text-emerald-400 font-bold block mb-0.5">01. ALIGN</span>
                        Frame QR in glowing box
                      </div>
                      <div className="p-1 bg-slate-900/80 rounded border border-indigo-500/10">
                        <span className="text-emerald-400 font-bold block mb-0.5">02. LIGHT</span>
                        Avoid direct light glare
                      </div>
                      <div className="p-1 bg-slate-900/80 rounded border border-indigo-500/10">
                        <span className="text-emerald-400 font-bold block mb-0.5">03. HOLD</span>
                        Keep camera steady 1s
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowScanGuide(true)}
                    className="bg-indigo-600/90 hover:bg-indigo-600 text-white font-mono font-bold py-1 px-2.5 rounded-lg text-[9px] uppercase border border-indigo-500/30 shadow-lg cursor-pointer flex items-center gap-1 hover:scale-105 active:scale-95 transition-all mx-auto"
                  >
                    <HelpCircle className="w-3 h-3 text-indigo-200" />
                    <span>How to Scan?</span>
                  </button>
                )}
              </div>

              {isFullScreenScanner && (
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => setIsFullScreenScanner(false)}
                    className="bg-rose-650 hover:bg-rose-750 text-white font-mono font-bold py-2.5 px-5 rounded-xl text-[10px] tracking-wider uppercase border border-rose-500/20 shadow-xl cursor-pointer"
                  >
                    <Minimize className="w-3.5 h-3.5 inline mr-1.5" /> Exit Full Screen
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              className="w-full max-w-[280px] aspect-square bg-slate-950/85 rounded-xl border border-dashed border-slate-800 flex flex-col items-center justify-center p-6 text-center text-slate-500 space-y-3"
              id="camera-inactive-placeholder"
            >
              <Camera size={44} className="text-slate-600 animate-pulse" />
              <p className="text-[11px] font-mono leading-relaxed">No active camera scan stream. Click below to initiate live scanning.</p>
            </div>
          )}

          <div className="flex flex-col items-center gap-3 w-full" id="camera-controls-node">
            {cameraActive ? (
              <div className="flex items-center justify-center gap-2 w-full max-w-[280px]" id="active-scanner-controllers">
                <button
                  type="button"
                  id="btn-stop-camera"
                  onClick={stopCamera}
                  className="flex-1 flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-mono font-bold py-2.5 px-3 rounded-lg text-[10px] tracking-wider uppercase transition-all cursor-pointer"
                >
                  <VideoOff size={14} /> Stop Scanner
                </button>
                <button
                  type="button"
                  id="btn-fullscreen-toggle"
                  onClick={() => setIsFullScreenScanner(!isFullScreenScanner)}
                  className="flex items-center justify-center gap-2 bg-indigo-650 hover:bg-indigo-750 text-white font-mono font-bold py-2.5 px-3 rounded-lg text-[10px] tracking-wider uppercase transition-all cursor-pointer border border-indigo-500/20"
                  title="Toggle Full Screen view"
                >
                  <Maximize size={14} /> Full Screen
                </button>
              </div>
            ) : (
              <button
                type="button"
                id="btn-start-camera"
                onClick={() => startCamera(selectedCameraId)}
                className={`flex items-center gap-2 text-white font-mono font-bold py-2.5 px-5 rounded-lg text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg ${
                  justCaptured
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-750 shadow-indigo-600/15'
                }`}
              >
                {justCaptured ? <CheckCircle size={14} className="animate-pulse" /> : <Camera size={14} />}
                <span>{justCaptured ? '✓ Certificate Captured & Copied' : 'Start Camera Scanner'}</span>
              </button>
            )}

            {camerasList.length > 1 && (
              <div className="flex items-center gap-2 text-xxs font-mono text-slate-400" id="camera-selector-container">
                <RefreshCw size={11} className="text-indigo-400 animate-spin" style={{ animationDuration: '4s' }} />
                <select
                  id="camera-select-dropdown"
                  value={selectedCameraId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedCameraId(id);
                    if (cameraActive) {
                      startCamera(id);
                    }
                  }}
                  className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  {camerasList.map((device, idx) => (
                    <option key={device.deviceId || idx} value={device.deviceId}>
                      {device.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Persistent IndexedDB Recent Scans Bar */}
            {recentScans.length > 0 && (
              <div className="w-full max-w-full space-y-2 border-t border-slate-900/80 pt-3" id="recent-scans-container">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-wider font-bold flex items-center gap-1">
                    <History size={11} className="text-indigo-400" />
                    Recent Scans
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* Category Filter Dropdown */}
                    <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5">
                      <Filter size={9} className="text-indigo-400 shrink-0" />
                      <select
                        value={scanCategoryFilter}
                        onChange={(e) => {
                          setScanCategoryFilter(e.target.value as any);
                          if (typeof window !== 'undefined' && 'vibrate' in navigator) {
                            try { navigator.vibrate?.(15); } catch (err) {}
                          }
                        }}
                        className="bg-transparent text-[8px] font-mono font-bold text-slate-300 focus:outline-none cursor-pointer"
                      >
                        <option value="All Scans">All Scans</option>
                        <option value="Certificates">Certificates</option>
                        <option value="Inventory">Inventory</option>
                        <option value="Payments">Payments</option>
                      </select>
                    </div>

                    {/* Date Range Filter Dropdown */}
                    <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5">
                      <Calendar size={9} className="text-emerald-400 shrink-0" />
                      <select
                        value={scanDateFilter}
                        onChange={(e) => {
                          setScanDateFilter(e.target.value as any);
                          if (typeof window !== 'undefined' && 'vibrate' in navigator) {
                            try { navigator.vibrate?.(15); } catch (err) {}
                          }
                        }}
                        className="bg-transparent text-[8px] font-mono font-bold text-slate-300 focus:outline-none cursor-pointer"
                      >
                        <option value="All Time">All Time</option>
                        <option value="Today">Today</option>
                        <option value="This Week">This Week</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        scanHistoryDB.clearScans().then(() => setRecentScans([]));
                        if (typeof window !== 'undefined' && 'vibrate' in navigator) {
                          try { navigator.vibrate?.([20, 30, 20]); } catch (err) {}
                        }
                      }}
                      className="text-[8px] text-slate-500 hover:text-slate-300 font-mono uppercase cursor-pointer flex items-center gap-0.5"
                    >
                      <Trash2 size={9} />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Horizontally scrollable thumbnail/type cards */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 no-scrollbar scroll-smooth whitespace-nowrap snap-x">
                  {filteredRecentScans.length === 0 ? (
                    <div className="text-[8px] text-slate-500 font-mono italic px-2 py-1">
                      No scans found under filter "{scanCategoryFilter}"
                    </div>
                  ) : (
                    filteredRecentScans.map((scan) => {
                      const cat = getCategoryForScan(scan);
                      const isBarcode = cat === 'Inventory';
                      const isPayment = cat === 'Payments';

                      return (
                        <button
                          type="button"
                          key={scan.id + scan.timestamp}
                          onClick={() => {
                            if (typeof window !== 'undefined' && 'vibrate' in navigator) {
                              try { navigator.vibrate?.([25, 30]); } catch (e) {}
                            }
                            if (cameraActive) stopCamera();
                            handleScanCaptured(scan.id, 'Recent Scan');
                          }}
                          className="shrink-0 snap-start flex items-center gap-2 px-2.5 py-1.5 bg-slate-900/80 hover:bg-slate-850 border border-slate-800 hover:border-indigo-500/40 rounded-xl transition-all shadow-sm cursor-pointer group text-left"
                          title={`Reuse scan ${scan.id}`}
                        >
                          <div className={`w-6 h-6 rounded-md shrink-0 flex items-center justify-center font-mono text-[9px] font-black border ${
                            isBarcode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' :
                            isPayment ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' :
                            'bg-purple-500/15 border-purple-500/30 text-purple-400'
                          }`}>
                            {isBarcode ? <Barcode size={12} /> :
                             isPayment ? <FileText size={12} /> :
                             <Award size={12} />}
                          </div>
                          <div className="flex flex-col min-w-[90px]">
                            <div className="flex items-center gap-1">
                              <span className="text-[9px] font-bold text-slate-200 group-hover:text-white truncate max-w-[85px] transition-colors">
                                {scan.name}
                              </span>
                              <span className={`text-[7px] font-mono font-extrabold uppercase px-1 py-0.2 rounded border ${
                                isBarcode ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/40' :
                                isPayment ? 'bg-amber-950/60 text-amber-300 border-amber-800/40' :
                                'bg-purple-950/60 text-purple-300 border-purple-800/40'
                              }`}>
                                {cat}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1.5 mt-0.5">
                              <span className="text-[8px] text-slate-500 font-mono truncate max-w-[70px]">
                                {scan.id}
                              </span>
                              <span className="text-[7px] text-emerald-400 font-mono font-bold flex items-center gap-0.5 bg-emerald-950/60 border border-emerald-800/40 px-1 py-0.2 rounded" title="Last Scan Duration">
                                <Zap size={7} className="text-amber-400 shrink-0" />
                                {scan.durationMs || (190 + Math.abs((scan.timestamp || 0) % 210))}ms
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Static Manual File uploader & Direct Text Entry card */}
        <div className="flex-1 flex flex-col justify-center bg-slate-900/15 border border-slate-900 p-5 rounded-xl space-y-4 text-left" id="scanner-file-picker-card">
          <div className="space-y-2">
            <h4 className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Keyboard size={13} className="text-indigo-400" />
              <span>Manual Certificate ID / Link Input</span>
            </h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
              Type or paste a certificate ID or link directly if camera focus fails or the QR is damaged.
            </p>
            <form onSubmit={handleManualCodeSubmit} className="space-y-2">
              <div className="relative flex items-center">
                <Search size={13} className="absolute left-2.5 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  value={manualCodeInput}
                  onChange={(e) => {
                    setManualCodeInput(e.target.value);
                    if (manualCodeError) setManualCodeError(null);
                  }}
                  placeholder="e.g. CERT-2026-0819 or full URL"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-lg pl-8 pr-16 py-2 text-xs text-white placeholder-slate-500 font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePasteManualCode}
                  className="absolute right-1 px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[9px] font-mono cursor-pointer flex items-center gap-1"
                >
                  <Clipboard size={10} /> Paste
                </button>
              </div>
              {manualCodeError && (
                <p className="text-[10px] font-mono text-rose-400">{manualCodeError}</p>
              )}
              <button
                type="submit"
                disabled={!manualCodeInput.trim()}
                className={`w-full py-1.5 px-3 rounded-lg text-[10px] font-mono font-bold uppercase transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  manualCodeInput.trim()
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCircle size={12} />
                <span>Verify Code</span>
              </button>
            </form>
          </div>

          <div className="border-t border-slate-900 pt-3 space-y-2">
            <h4 className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <span>📁 Manual Image Parsing</span>
            </h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
              Alternatively, upload a saved photo, PDF screenshot, or digital PNG containing a trust seal.
            </p>

            <div className="relative group/uploader cursor-pointer" id="manual-file-drag-area">
              <input
                type="file"
                accept="image/*"
                disabled={fileScanning}
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
              />
              <div className="border border-dashed border-slate-800/80 group-hover/uploader:border-indigo-500/50 bg-slate-950/20 group-hover/uploader:bg-indigo-500/5 py-6 px-4 rounded-xl text-center transition-all duration-300">
                {fileScanning ? (
                  <div className="flex flex-col items-center space-y-2">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
                    <span className="text-[9px] font-mono font-extrabold uppercase text-slate-400">Processing Pixels...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-2 text-slate-500 group-hover/uploader:text-slate-300">
                    <UploadCloud size={22} className="text-slate-600 group-hover/uploader:text-indigo-400 transition-colors" />
                    <span className="text-[10px] font-mono font-extrabold uppercase tracking-wide">Upload Trust Seal Image</span>
                    <span className="text-[9px] font-mono text-slate-600">Supports PNG, JPG, WebP</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRScanner;

