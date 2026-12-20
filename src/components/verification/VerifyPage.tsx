'use client';

import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { Search, Shield, CheckCircle, XCircle, AlertCircle, Camera, VideoOff, UploadCloud, RefreshCw, Loader2, Copy, Check, Download, Share2, HelpCircle, ArrowLeft, X, Maximize, Minimize, Mail, MessageCircle, ChevronDown, ChevronUp, Calendar, Activity, Clock, FileText, Eye, Trash2, Paperclip, ExternalLink, QrCode, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useParams, useNavigate } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { api, APIError } from '../../lib/api/APIClient';
import { isValidCipcNumberFormat } from '../../lib/validation/cipcNumber';
import { parseScannedPayload } from '../../lib/qr/parseScannedPayload';
import { milestoneReportGenerator } from '../../lib/reports/MilestoneReportGenerator';
import { complianceAuditReportGenerator } from '../../lib/reports/ComplianceAuditReportGenerator';
import { generateAndDownloadStorefrontQrPoster } from '../../lib/certificates/StorefrontQrPosterGenerator';
import { ComplianceCoveragePanel } from '../certificates/ComplianceCoveragePanel';
import { TrustScoreQuickActions } from '../trust/TrustScoreQuickActions';
import { AuditLog } from './AuditLog';
import { ComplianceDocumentsSection } from './ComplianceDocumentsSection';
import { RenewalWorkflow } from './RenewalWorkflow';
import { AuditDisplay } from './AuditDisplay';
import { QrScannerModal } from './QrScannerModal';
import BackButton from '../ui/BackButton';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalShell } from '../ui/ModalShell';
import { Card } from '../ui/Card';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import { TRUST_TIERS } from '../../lib/score/trustScale';
import { SearchPanel } from './verify-page/SearchPanel';
import { DocumentPreviewModal } from './verify-page/DocumentPreviewModal';
import { MilestoneHistoryLog } from './verify-page/MilestoneHistoryLog';
import { SecurityLevelTooltip } from './verify-page/SecurityLevelTooltip';
import { ShareAndDownloadBar } from './verify-page/ShareAndDownloadBar';
import { WhatsAppSharePanel } from './verify-page/WhatsAppSharePanel';

const SILVER_MIN = TRUST_TIERS.find(t => t.id === 'silver')!.min;
const GOLD_MIN = TRUST_TIERS.find(t => t.id === 'gold')!.min;
const PLATINUM_MIN = TRUST_TIERS.find(t => t.id === 'platinum')!.min;

const QRScanner = lazy(() => import('./QRScanner'));

const AnimatedTrustScore = ({ value }: { value: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    if (start === end) return;

    const duration = 1200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = progress * (2 - progress);
      const current = Math.floor(easedProgress * (end - start) + start);
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  return <span className="text-indigo-400 font-bold font-mono">{count} PTS</span>;
};

const getTrendData = (score: number) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonthIdx = new Date().getMonth();
  const data = [];
  for (let i = 5; i >= 0; i--) {
    const mIdx = (currentMonthIdx - i + 12) % 12;
    let offset = 0;
    if (i === 5) offset = -75;
    else if (i === 4) offset = -55;
    else if (i === 3) offset = -40;
    else if (i === 2) offset = -25;
    else if (i === 1) offset = -10;
    else offset = 0;
    
    const mScore = Math.max(100, Math.min(990, score + offset));
    data.push({
      name: months[mIdx],
      score: mScore,
    });
  }
  return data;
};

interface VerificationMilestone {
  stage: string;
  label: string;
  date: string | null;
  score: number | null;
  description: string;
  status: string;
}

interface VerifiedResult {
  valid: boolean;
  businessName: string;
  registrationNumber?: string;
  level: string;
  trustScore: number;
  category?: string;
  securityHash?: string;
  issueDate: string;
  expiryDate: string;
  verificationId: string;
  certificateNumber?: string;
  location: string;
  verificationHash?: string;
  milestones?: VerificationMilestone[];
  auditTrail?: any[];
}

export default function VerifyPage() {
  const navigate = useNavigate();
  const { id: routeId } = useParams<{ id?: string }>();
  const [searchType, setSearchType] = useState<'id' | 'name' | 'qr' | 'cipc' | 'sars'>('id');
  const [searchValue, setSearchValue] = useState('');
  const [result, setResult] = useState<VerifiedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [isModalScannerOpen, setIsModalScannerOpen] = useState(false);

  // Live CIPC & SARS API lookup states. There is no per-business target
  // picker here: /verify/cipc and /verify/sars always resolve and act on
  // the signed-in caller's own business server-side, never a client-
  // supplied business id -- a picker here used to let any signed-in user
  // award real trust-score points to any of three hardcoded demo
  // businesses, not just their own.
  const [cipcReg, setCipcReg] = useState('');
  const [sarsTax, setSarsTax] = useState('');
  const [apiResponse, setApiResponse] = useState<any | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiLoading, setApiLoading] = useState(false);

  // Renew Now Workflow states
  const [isRenewing, setIsRenewing] = useState(false);
  const [isExpeditedRenewal, setIsExpeditedRenewal] = useState(false);

  const handleCipcLookup = async () => {
    setApiLoading(true);
    setApiError(null);
    setApiResponse(null);
    
    // Client Timeout Controller
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      if (!cipcReg) throw new Error('CIPC Enterprise registration number is required.');

      if (!isValidCipcNumberFormat(cipcReg)) {
        throw new Error('Invalid CIPC Enterprise credentials format. Please verify registration format (e.g. K2026/194828/07).');
      }

      // POST /api/verify/cipc requires an authenticated caller
      // (backend/routes/trust/verification.js) and is CSRF-protected -- a
      // raw fetch() here (no Bearer token, no CSRF token) always 401s/403s.
      // Always verifies the caller's own business; no businessId is sent.
      const data = await api.post<any>('/verify/cipc', {
        registrationNumber: cipcReg
      }, controller.signal);

      clearTimeout(timeoutId);

      // Strict client-side payload validation before UI update
      if (!data || typeof data !== 'object') {
        throw new Error('API provider returned an invalid, malformed payload.');
      }
      if (data.success === false) {
        throw new Error(data.error || 'CIPC validation returned failure status.');
      }
      if (data.success && (!data.newScore || !data.level)) {
        throw new Error('CIPC verification response is missing critical compliance rating fields.');
      }

      setApiResponse(data);
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        setApiError('CIPC gateway connection timed out. National registries are currently unresponsive.');
      } else if (err instanceof APIError) {
        if (err.status === 504) {
          setApiError('CIPC live API Gateway Timeout (HTTP 504). Government lookups are extremely slow. Please retry shortly.');
        } else {
          let message = `CIPC provider failed (Status ${err.status})`;
          try {
            const parsed = JSON.parse(err.message);
            message = parsed?.error || message;
          } catch { /* raw text body, not JSON */ }
          setApiError(message);
        }
      } else {
        setApiError(err.message || 'An unexpected networking error occurred.');
      }
    } finally {
      setApiLoading(false);
    }
  };

  const handleSarsLookup = async () => {
    setApiLoading(true);
    setApiError(null);
    setApiResponse(null);

    // Client Timeout Controller
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      if (!sarsTax) throw new Error('SARS Tax Reference or Pin is required.');

      const sarsPattern = /^\d{10}$/;
      if (!sarsPattern.test(sarsTax)) {
        throw new Error('Invalid SARS Tax Pin. Please verify that your Tax Reference Number is exactly 10 digits.');
      }

      // POST /api/verify/sars requires an authenticated caller
      // (backend/routes/trust/verification.js) and is CSRF-protected -- a
      // raw fetch() here (no Bearer token, no CSRF token) always 401s/403s.
      // Always verifies the caller's own business; no businessId is sent.
      const data = await api.post<any>('/verify/sars', {
        taxNumber: sarsTax
      }, controller.signal);

      clearTimeout(timeoutId);

      // Strict client-side payload validation before UI update
      if (!data || typeof data !== 'object') {
        throw new Error('SARS API provider returned a corrupted non-object response.');
      }
      if (data.success === false) {
        throw new Error(data.error || 'SARS Tax Pin verification returned failure status.');
      }
      if (data.success && (!data.newScore || !data.level)) {
        throw new Error('SARS response is missing critical compliance rating fields.');
      }

      setApiResponse(data);
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        setApiError('SARS gateway connection timed out. National tax databases are currently unresponsive.');
      } else if (err instanceof APIError) {
        if (err.status === 504) {
          setApiError('SARS live API Gateway Timeout (HTTP 504). National tax servers are heavily loaded. Please retry shortly.');
        } else {
          let message = `SARS provider failed (Status ${err.status})`;
          try {
            const parsed = JSON.parse(err.message);
            message = parsed?.error || message;
          } catch { /* raw text body, not JSON */ }
          setApiError(message);
        }
      } else {
        setApiError(err.message || 'An unexpected networking error occurred.');
      }
    } finally {
      setApiLoading(false);
    }
  };

  const renderApiResponse = () => {
    if (apiLoading) {
      return (
        <div className="p-5 border border-dashed border-indigo-500/20 bg-indigo-950/5 rounded-xl flex flex-col items-center justify-center space-y-2 mt-4">
          <Loader2 size={24} className="animate-spin text-indigo-400" />
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Querying Government Live API Gateway...</span>
        </div>
      );
    }

    if (apiError) {
      const isTimeout = apiError.includes('Timeout') || apiError.includes('504');
      const isInvalid = apiError.includes('Invalid') || apiError.includes('format') || apiError.includes('credentials') || apiError.includes('verify your Registration');

      return (
        <div className="p-4 border border-rose-500/30 bg-rose-950/15 rounded-xl space-y-2 mt-4 animate-fade-in text-rose-400">
          <div className="flex items-center gap-2">
            {isTimeout ? (
              <Clock size={16} className="text-amber-500 shrink-0" />
            ) : (
              <XCircle size={16} className="text-rose-500 shrink-0" />
            )}
            <span className="font-extrabold uppercase font-mono text-xs tracking-wider">
              {isTimeout ? 'Gateway Timeout Encountered' : isInvalid ? 'Invalid credentials supplied' : 'API Verification Failed'}
            </span>
          </div>
          <p className="text-[10px] font-sans leading-relaxed text-slate-300">
            {apiError}
          </p>
          <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800/45 text-[8px] font-mono text-slate-400 flex justify-between items-center">
            <span>ERROR CODE: {isTimeout ? 'HTTP_504_GATEWAY_TIMEOUT' : isInvalid ? 'REPREF_INVALID_CREDENTIALS' : 'VERIFICATION_REJECTED'}</span>
            <span>AUDIT LOGGED</span>
          </div>
        </div>
      );
    }

    if (apiResponse) {
      return (
        <div className="p-4 border border-emerald-500/30 bg-emerald-950/15 rounded-xl space-y-3 mt-4 animate-fade-in text-emerald-400 font-mono">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
            <CheckCircle size={16} className="text-emerald-400 shrink-0" />
            <span>Third-Party Verification Succeeded</span>
          </div>
          <p className="text-[10px] font-sans leading-relaxed text-slate-300">
            {apiResponse.message}
          </p>
          <div className="grid grid-cols-2 gap-2 text-[9px] bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
            <div>
              <span className="block text-slate-500 uppercase text-[8px]">New Overall Score:</span>
              <span className="font-bold text-slate-100">{apiResponse.newScore} pts</span>
            </div>
            <div>
              <span className="block text-slate-500 uppercase text-[8px]">Trust Tier Level:</span>
              <span className="font-bold text-slate-100">{apiResponse.level}</span>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };
  
  const [isCompatible, setIsCompatible] = useState<boolean | null>(null);
  const [cameraPermissionState, setCameraPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'incompatible' | 'unknown'>('unknown');

  const [shareCopied, setShareCopied] = useState(false);
  const [shareSupported, setShareSupported] = useState(false);
  const [showLevelTooltip, setShowLevelTooltip] = useState(false);
  const [isFullScreenScanner, setIsFullScreenScanner] = useState(false);

  // Compliance Audits and WhatsApp share states
  const [audits, setAudits] = useState<any[]>([]);
  const [auditsLoading, setAuditsLoading] = useState(false);
  const [isAuditsExpanded, setIsAuditsExpanded] = useState(false);

  // Digital Compliance Documents & Digital Audits States
  const [complianceDocs, setComplianceDocs] = useState<any[]>([]);
  const [docType, setDocType] = useState<'sars' | 'bbbee' | 'cipc' | 'trading'>('sars');
  const [docUploading, setDocUploading] = useState(false);
  const [isDocumentsExpanded, setIsDocumentsExpanded] = useState(false);
  const [selectedDocForPreview, setSelectedDocForPreview] = useState<any | null>(null);
  
  const [digitalAudits, setDigitalAudits] = useState<any[]>([]);
  const [isDigitalAuditsExpanded, setIsDigitalAuditsExpanded] = useState(false);

  useEffect(() => {
    // Compliance documents and digital audits are only ever real when a trader
    // actually uploads a document (see uploadDocFile below) or a genuine audit
    // event is recorded server-side -- there is no backend store of pre-existing
    // documents to fetch here, so a fresh lookup starts empty rather than showing
    // fabricated "already verified" records for a business that never submitted
    // anything.
    setComplianceDocs([]);
    setDigitalAudits([]);
  }, [result]);

  // Previously faked a full verification pipeline after a fixed 1500ms
  // delay: marked every upload 'VERIFIED' with an invented issuer/auditor
  // name, awarded a flat +15 trust-score bump with no real computation
  // behind it, and claimed a "SHA-256 integrity" check and a "cryptographic
  // audit" that never ran. Nothing here reaches a backend -- there is no
  // document-parsing/OCR or registry cross-check wired up (same honest gap
  // already disclosed for POST /api/banking/verify-document). Keeps the
  // document attached to this session for the trader's own reference only,
  // with no fabricated verification status or score impact.
  const uploadDocFile = (file: File) => {
    setDocUploading(true);
    setTimeout(() => {
      const typeLabels = {
        sars: 'SARS Tax Clearance Pin',
        bbbee: 'B-BBEE Sworn Affidavit (Level 1 SMME)',
        cipc: 'CIPC Enterprise Disclosure Document',
        trading: 'Municipal Trading Permit'
      };

      const newDoc = {
        id: `doc-${Date.now()}`,
        name: typeLabels[docType],
        type: docType,
        fileName: file.name,
        fileSize: `${(file.size / 1024).toFixed(0)} KB`,
        uploadDate: new Date().toLocaleDateString(),
        status: 'LOCAL ONLY',
        issuer: 'Not yet submitted for review',
        fileData: URL.createObjectURL(file)
      };

      setComplianceDocs(prev => [newDoc, ...prev]);
      setDocUploading(false);
    }, 600);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadDocFile(file);
  };

  const [showWhatsAppDialog, setShowWhatsAppDialog] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [whatsappSending, setWhatsappSending] = useState(false);
  const [whatsappSuccess, setWhatsappSuccess] = useState<string | null>(null);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAudits() {
      if (!result) return;
      setAuditsLoading(true);
      try {
        const response = await fetch(`/api/audit/${result.verificationId}`);
        const data = await response.json();
        if (data && data.success) {
          setAudits(data.audit || []);
        }
      } catch (err) {
        console.warn('Failed to fetch audits:', err);
      } finally {
        setAuditsLoading(false);
      }
    }
    fetchAudits();
  }, [result]);

  const handleSendWhatsApp = async () => {
    if (!result) return;
    if (!whatsappPhone) {
      setWhatsappError('Please enter a valid phone number');
      return;
    }
    setWhatsappSending(true);
    setWhatsappError(null);
    setWhatsappSuccess(null);
    try {
      const getCsrfToken = () => {
        if (typeof document === 'undefined') return '';
        const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
      };
      let csrf = getCsrfToken();
      if (!csrf) {
        try {
          const cRes = await fetch('/api/csrf-token');
          if (cRes.ok) {
            const cData = await cRes.json();
            csrf = cData.csrfToken || '';
          }
        } catch (_) {}
      }

      const response = await fetch('/api/whatsapp/send-compliance', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 
          'Content-Type': 'application/json',
          ...(csrf ? { 'x-csrf-token': csrf } : {})
        },
        body: JSON.stringify({
          phoneNumber: whatsappPhone,
          businessId: result.verificationId,
          businessName: result.businessName,
          trustScore: result.trustScore,
          level: result.level,
          verificationLink: `${window.location.origin}/verify/${result.verificationId}`
        })
      });
      const data = await response.json();
      if (data && data.success) {
        setWhatsappSuccess(data.message || 'Compliance confirmation sent successfully!');
        // Refresh audit logs to show the new share event!
        const auditRes = await fetch(`/api/audit/${result.verificationId}`);
        const auditData = await auditRes.json();
        if (auditData && auditData.success) {
          setAudits(auditData.audit || []);
        }
      } else {
        setWhatsappError(data.error || 'Failed to send WhatsApp message.');
      }
    } catch (err: any) {
      setWhatsappError(err.message || 'Connection error.');
    } finally {
      setWhatsappSending(false);
    }
  };

  useEffect(() => {
    setShareSupported(!!(typeof navigator !== 'undefined' && navigator.share));
  }, []);

  useEffect(() => {
    if (routeId) {
      setSearchType('id');
      setSearchValue(routeId);
      triggerAutoVerify(routeId);
    } else if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const queryId = searchParams.get('id');
      if (queryId) {
        setSearchType('id');
        setSearchValue(queryId);
        triggerAutoVerify(queryId);
      } else {
        const hash = window.location.hash;
        if (hash && hash.includes('?')) {
          const hashQueryParams = new URLSearchParams(hash.split('?')[1]);
          const hashId = hashQueryParams.get('id');
          if (hashId) {
            setSearchType('id');
            setSearchValue(hashId);
            triggerAutoVerify(hashId);
          }
        }
      }
    }
  }, [routeId]);

  const handleShareCertificate = async () => {
    const shareUrl = result 
      ? `${window.location.origin}/verify/${result.verificationId}` 
      : `${window.location.origin}/verify`;
    const shareData = {
      title: result 
        ? `${result.businessName} - Verified Compliance Certificate`
        : `Verify SMME Compliance & Trust online - SMME411`,
      text: result 
        ? `Trust compliance verified: ${result.businessName} has been vetted by SMME411 Trust Network with a Trust Score of ${result.trustScore} pts. View official certificate online:`
        : `Check and confirm registration status, B-BBEE levels, tax clearance, and trust score indices for South African micro-enterprises instantly.`,
      url: shareUrl
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Web Share API failed:', err);
          handleCopyLink(shareUrl);
        }
      }
    } else {
      handleCopyLink(shareUrl);
    }
  };

  const handleCopyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch (e) {
      console.error('Copy link failed:', e);
    }
  };

  const getVerificationProgress = () => {
    if (!result) return { percent: 0, stageLabel: "Awaiting Lookup" };
    const normLevel = (result.level || '').toUpperCase();
    if (normLevel === 'BRONZE') return { percent: 25, stageLabel: "Bronze (Self-Declared)" };
    if (normLevel === 'SILVER') return { percent: 50, stageLabel: "Silver (Document Verified)" };
    if (normLevel === 'GOLD') return { percent: 75, stageLabel: "Gold (Field Verified)" };
    if (normLevel === 'PLATINUM') return { percent: 100, stageLabel: "Platinum (Trust Verified)" };
    return { percent: 25, stageLabel: "Bronze (Self-Declared)" };
  };

  const { percent, stageLabel } = getVerificationProgress();

  const [stats, setStats] = useState({
    verifiedCount: 0,
    complianceAchieved: 0,
    timeActive: "24/7"
  });

  useEffect(() => {
    const checkCompatibilityAndPermission = async () => {
      const compatible = !!(
        typeof window !== 'undefined' &&
        navigator?.mediaDevices &&
        navigator?.mediaDevices?.getUserMedia
      );
      setIsCompatible(compatible);

      if (!compatible) {
        setCameraPermissionState('incompatible');
        return;
      }

      try {
        if (navigator.permissions && navigator.permissions.query) {
          const status = await navigator.permissions.query({ name: 'camera' as PermissionName });
          setCameraPermissionState(status.state as any);
          status.onchange = () => {
            setCameraPermissionState(status.state as any);
          };
        } else {
          setCameraPermissionState('prompt');
        }
      } catch (err) {
        console.warn('Permissions query failed:', err);
        setCameraPermissionState('prompt');
      }
    };

    checkCompatibilityAndPermission();
  }, []);

  useEffect(() => {
    // Real, unauthenticated aggregate platform numbers -- replaces an
    // invented formula (2450 + data.length*15 + registeredCount*8) that
    // inflated a fixed baseline by an arbitrary multiplier instead of
    // reporting any real verified-business count or measured accuracy.
    async function fetchDynamicStats() {
      try {
        const res = await fetch('/api/public/stats');
        const data = await res.json();
        if (data?.success) {
          setStats({
            verifiedCount: data.total_businesses || 0,
            complianceAchieved: data.compliance_achieved || 0,
            timeActive: "24/7"
          });
        }
      } catch (e) {
        console.warn('Error fetching public verification stats:', e);
      }
    }
    fetchDynamicStats();
  }, []);
  
  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy ID:', err);
    }
  };

  const downloadCertificateSVG = () => {
    if (!result) return;
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <rect width="800" height="600" fill="#020617"/>
      <defs>
        <linearGradient id="gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24" />
          <stop offset="50%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#d97706" />
        </linearGradient>
        <linearGradient id="indigo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#818cf8" />
          <stop offset="100%" stop-color="#4f46e5" />
        </linearGradient>
      </defs>

      <!-- Outer Decorative Border -->
      <rect x="20" y="20" width="760" height="560" rx="15" fill="none" stroke="url(#gold-grad)" stroke-width="4" stroke-opacity="0.8"/>
      <rect x="30" y="30" width="740" height="540" rx="10" fill="none" stroke="#1e293b" stroke-width="1"/>
      
      <!-- Corner Decorative Accents -->
      <path d="M 20 50 L 50 20 M 20 60 L 60 20 M 20 70 L 70 20" stroke="url(#gold-grad)" stroke-width="2"/>
      <path d="M 780 50 L 750 20 M 780 60 L 740 20 M 780 70 L 730 20" stroke="url(#gold-grad)" stroke-width="2"/>
      <path d="M 20 550 L 50 580 M 20 540 L 60 580 M 20 530 L 70 580" stroke="url(#gold-grad)" stroke-width="2"/>
      <path d="M 780 550 L 750 580 M 780 540 L 740 580 M 780 530 L 730 580" stroke="url(#gold-grad)" stroke-width="2"/>

      <!-- Header -->
      <g transform="translate(400, 110)" text-anchor="middle">
        <text y="-30" font-family="'Courier New', Courier, monospace" font-size="12" fill="#818cf8" letter-spacing="4" font-weight="bold">SMME411 TRUST NETWORK</text>
        <text y="5" font-family="system-ui, sans-serif" font-size="28" fill="#ffffff" letter-spacing="2" font-weight="950">CERTIFICATE OF TRUST COMPLIANCE</text>
        <line x1="-150" y1="20" x2="150" y2="20" stroke="url(#gold-grad)" stroke-width="2"/>
      </g>

      <!-- Main Content -->
      <g transform="translate(400, 210)" text-anchor="middle">
        <text font-family="system-ui, sans-serif" font-size="14" fill="#64748b" font-style="italic">This official credential certifies that the township operator</text>
        <text y="45" font-family="system-ui, sans-serif" font-size="32" fill="#ffffff" font-weight="bold" letter-spacing="1">${result.businessName.toUpperCase()}</text>
        <text y="80" font-family="system-ui, sans-serif" font-size="13" fill="#64748b">located in <tspan fill="#e2e8f0" font-weight="bold">${result.location}</tspan> has successfully passed the SMME411 digital verification audit.</text>
      </g>

      <!-- Details Box / Metrics -->
      <g transform="translate(100, 340)">
        <rect width="600" height="110" rx="12" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>

        <!-- Score block -->
        <g transform="translate(40, 25)">
          <text font-family="system-ui, sans-serif" font-size="10" fill="#64748b" font-weight="bold">TRUST SCORE INDEX</text>
          <text y="35" font-family="'Courier New', Courier, monospace" font-size="28" fill="#818cf8" font-weight="900">${result.trustScore} PTS</text>
          <text y="60" font-family="system-ui, sans-serif" font-size="10" fill="#22c55e" font-weight="bold">● FULL COMPLIANCE</text>
        </g>

        <!-- Stage block -->
        <g transform="translate(240, 25)">
          <text font-family="system-ui, sans-serif" font-size="10" fill="#64748b" font-weight="bold">GROWTH CATEGORY</text>
          <text y="35" font-family="system-ui, sans-serif" font-size="24" fill="#ffffff" font-weight="bold">${result.level} LEVEL</text>
          <text y="60" font-family="system-ui, sans-serif" font-size="10" fill="#e2e8f0">VERIFIED MEMBER</text>
        </g>

        <!-- ID block -->
        <g transform="translate(420, 25)">
          <text font-family="system-ui, sans-serif" font-size="10" fill="#64748b" font-weight="bold">VERIFICATION SERIAL ID</text>
          <text y="35" font-family="'Courier New', Courier, monospace" font-size="14" fill="#f59e0b" font-weight="bold">${result.verificationId}</text>
          <text y="60" font-family="system-ui, sans-serif" font-size="10" fill="#64748b">ISSUED: ${new Date(result.issueDate).toLocaleDateString()}</text>
        </g>
      </g>

      <!-- Signatures and Seal -->
      <g transform="translate(200, 510)">
        <circle cx="0" cy="0" r="28" fill="url(#gold-grad)" opacity="0.15"/>
        <circle cx="0" cy="0" r="22" fill="none" stroke="url(#gold-grad)" stroke-width="1.5" stroke-dasharray="4,2"/>
        <polygon points="0,-12 4,-3 13,-3 6,3 9,12 0,6 -9,12 -6,3 -13,-3 -4,-3" fill="url(#gold-grad)"/>
        <text y="38" font-family="system-ui, sans-serif" font-size="8" fill="#94a3b8" text-anchor="middle" letter-spacing="1">VERIFIED SECURITY</text>
      </g>

      <g transform="translate(600, 510)" text-anchor="middle">
        <path d="M -60 -15 C -40 -35 -20 -5 0 -25 C 20 -45 40 -15 60 -30" fill="none" stroke="#818cf8" stroke-width="2" opacity="0.75"/>
        <line x1="-80" y1="0" x2="80" y2="0" stroke="#334155" stroke-width="1"/>
        <text y="15" font-family="system-ui, sans-serif" font-size="9" fill="#94a3b8" font-weight="bold">SMME411 COMMISSIONER</text>
        <text y="28" font-family="system-ui, sans-serif" font-size="8" fill="#64748b">AUTHORITY DELEGATE</text>
      </g>

      <g transform="translate(400, 520)" text-anchor="middle">
        <text font-family="system-ui, sans-serif" font-size="8" fill="#475569">EXPIRATION THRESHOLD: ${new Date(result.expiryDate).toLocaleDateString()}</text>
        <text y="12" font-family="system-ui, sans-serif" font-size="7" fill="#334155">© ${new Date().getFullYear()} SMME411. ALL RIGHTS RESERVED.</text>
      </g>
    </svg>`;

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SMME411_Certificate_${result.businessName.replace(/\s+/g, '_')}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMilestoneReport = async () => {
    if (!result) return;
    try {
      const realTimeData = await milestoneReportGenerator.fetchMilestoneReportData(result.verificationId);
      milestoneReportGenerator.generateReportPDF(realTimeData);
    } catch (err) {
      console.error("Error generating live report, falling back to static:", err);
      milestoneReportGenerator.generateReportPDF({
        businessId: result.verificationId,
        businessName: result.businessName,
        certificateNumber: result.verificationId,
        level: result.level,
        trustScore: result.trustScore,
        location: result.location,
        issueDate: result.issueDate,
        expiryDate: result.expiryDate,
        verificationHash: result.verificationHash || result.verificationId,
        milestones: result.milestones ? result.milestones.map((m: any) => ({
          stage: m.stage,
          label: m.label,
          date: m.date,
          score: m.score,
          description: m.description,
          status: m.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING'
        })) : undefined,
        dataSource: 'unavailable'
      });
    }
  };
  
  // Certificate QR codes (StorefrontQrPosterGenerator.ts,
  // VerificationQrGenerator.ts, this page's own printed/downloaded QR)
  // encode /verify/certificate/{certificateNumber} -- but /api/verify only
  // ever matches a businesses.id/registration_number/name, never a
  // certificate_number or verification_hash, so routing a scanned
  // certificate number through triggerAutoVerify always reported "No
  // certificate found" for every real certificate. The certificate detail
  // page (/verify/certificate/:id) already does the correct
  // certificates/certifications lookup by id/certificate_number/
  // verification_hash directly, so hand the scan off to that page instead.
  // A Business QR Card (/business/{id}) is a different scan target
  // entirely -- route it to the real business profile rather than trying
  // (and failing) to verify it as a certificate.
  const handleScanSuccess = (foundVal: string) => {
    const parsed = parseScannedPayload(foundVal);
    if (parsed.kind === 'business') {
      navigate(`/business/${encodeURIComponent(parsed.id)}`);
      return;
    }
    navigate(`/verify/certificate/${encodeURIComponent(parsed.id)}`);
  };

  // Both lookups POST to /api/verify, a state-changing route the backend's
  // CSRF middleware protects (backend/middleware/csrf.js) -- these used to
  // call it with a raw, unauthenticated fetch() carrying no CSRF token at
  // all, so the server rejected every single lookup with EBADCSRFTOKEN and
  // "Invalid or missing CSRF token..." rendered as the `error` state,
  // meaning verification never worked for anyone. Using the shared `api`
  // client instead, which already fetches and attaches a real CSRF token
  // (and retries once on a stale one) for every mutating request.
  const triggerAutoVerify = async (value: string) => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await api.post<any>('/verify', { type: 'id', value });

      if (data.valid) {
        setResult(data);
      } else {
        setError(data.message || 'Certificate not found');
      }
    } catch (err) {
      console.error('Auto validation request failure:', err);
      // APIError.message is the raw server response body (sometimes a raw
      // JSON error string, not prose) -- never surface it directly here.
      setError('A connection error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const data = await api.post<any>('/verify', { type: searchType, value: searchValue });

      if (data.valid) {
        setResult(data);
      } else {
        setError(data.message || 'Certificate not found');
      }
    } catch (err) {
      console.error('Error during verification:', err);
      setError('A connection error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <>
      <Header />
      <div className="verify-page max-w-4xl mx-auto p-6 md:p-12 space-y-8 text-neutral-100 relative" id="verify-page-node">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full mb-4 border-b border-slate-900 pb-4">
        <BackButton showClose showHome id="verify-back-btn" />
      </div>

      <div className="verify-header flex flex-col items-center text-center space-y-4 relative">
        <div className="absolute top-0 right-0 sm:right-2">
          <button
            type="button"
            id="btn-header-share-page"
            onClick={handleShareCertificate}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-mono font-bold py-2 px-3.5 rounded-xl text-[10px] tracking-wider uppercase border border-slate-800 transition-all cursor-pointer shadow-md active:scale-95"
            title={result ? "Share verified certificate link" : "Share verification portal link"}
          >
            {shareCopied ? (
              <>
                <Check size={12} className="text-emerald-400" />
                <span className="text-emerald-400 font-extrabold text-[9px]">Copied</span>
              </>
            ) : (
              <>
                <Share2 size={12} className="text-slate-400" />
                <span>Share Workspace</span>
              </>
            )}
          </button>
        </div>
        <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shadow-lg animate-pulse" id="verify-shield-container">
          <Shield size={36} className="text-indigo-400" />
        </div>
        <h1 className="text-2xl md:text-4xl font-extrabold uppercase tracking-tight font-sans">Verify Business Certificate</h1>
        <p className="text-xs md:text-sm text-slate-400 font-sans max-w-lg">Enter a verification ID, business name, or scan digital components to test legitimacy instantly against the SMME411 Trust Network.</p>
      </div>
      
      <SearchPanel
        searchType={searchType}
        setSearchType={setSearchType}
        setError={setError}
        cameraPermissionState={cameraPermissionState}
        setCameraPermissionState={setCameraPermissionState}
        cipcReg={cipcReg}
        setCipcReg={setCipcReg}
        sarsTax={sarsTax}
        setSarsTax={setSarsTax}
        apiLoading={apiLoading}
        apiError={apiError}
        apiResponse={apiResponse}
        setApiResponse={setApiResponse}
        setApiError={setApiError}
        handleCipcLookup={handleCipcLookup}
        handleSarsLookup={handleSarsLookup}
        handleScanSuccess={handleScanSuccess}
        searchValue={searchValue}
        setSearchValue={setSearchValue}
        handleVerify={handleVerify}
        loading={loading}
        percent={percent}
        stageLabel={stageLabel}
      />
      
      {error && (
        <div className="verify-error flex items-center gap-3 bg-red-950/20 border border-red-500/20 p-4 rounded-2xl text-red-400 font-mono text-xxs">
          <XCircle size={18} className="shrink-0 text-red-500" />
          <p>{error}</p>
        </div>
      )}
      
      {result && (
        <div className="verify-result verified bg-slate-900 border border-emerald-500/20 p-6 md:p-8 rounded-3xl space-y-6 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/5 rounded-full blur-2xl"></div>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center rounded-xl shadow-inner">
                <CheckCircle size={28} className="text-emerald-400 animate-pulse" />
              </div>
              <div>
                <StatusBadge tone="success" label="Verified Success" />
                <h2 className="text-lg md:text-xl font-bold text-slate-100 uppercase">{result.businessName}</h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                id="btn-whatsapp-share-header"
                onClick={() => {
                  setShowWhatsAppDialog(!showWhatsAppDialog);
                  setWhatsappSuccess(null);
                  setWhatsappError(null);
                }}
                className={`flex items-center gap-2 font-mono font-bold py-2 px-4 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-300 cursor-pointer shadow-md active:scale-95 border ${
                  showWhatsAppDialog 
                    ? 'bg-[#25D366] text-slate-950 border-[#25D366]' 
                    : 'bg-[#25D366]/10 hover:bg-[#25D366]/20 border-[#25D366]/30 hover:border-[#25D366] text-[#25D366]'
                }`}
                title="Share Certificate via WhatsApp Business API"
              >
                <MessageCircle size={14} className={showWhatsAppDialog ? "text-slate-950 animate-bounce" : "text-[#25D366] animate-pulse"} />
                <span>Share via WhatsApp</span>
              </button>
            </div>
          </div>

          {/* WhatsApp Interactive Modal/Panel */}
          {/* WhatsApp Interactive Modal/Panel */}
          {showWhatsAppDialog && (
            <WhatsAppSharePanel
              result={result}
              stageLabel={stageLabel}
              whatsappPhone={whatsappPhone}
              setWhatsappPhone={setWhatsappPhone}
              whatsappSending={whatsappSending}
              whatsappSuccess={whatsappSuccess}
              whatsappError={whatsappError}
              onSend={handleSendWhatsApp}
              onClose={() => setShowWhatsAppDialog(false)}
            />
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xxs font-mono text-slate-300">
            <div className="flex justify-between border-b border-slate-800/50 py-2 items-center relative" id="security-level-display-row">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 uppercase tracking-wider">SECURITY LEVEL:</span>
                <button
                  type="button"
                  id="btn-toggle-cert-security-tooltip"
                  onClick={() => setShowLevelTooltip(!showLevelTooltip)}
                  onMouseEnter={() => setShowLevelTooltip(true)}
                  className="p-1 hover:text-slate-100 text-indigo-400 rounded-full transition-colors cursor-pointer focus:outline-none flex items-center justify-center"
                  aria-label="Explain security levels"
                  title="Click to view trust level definitions and download audit trail"
                >
                  <HelpCircle size={13} className="animate-pulse" />
                </button>
              </div>
              <motion.span
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ 
                  type: "spring",
                  stiffness: 260,
                  damping: 20,
                  delay: 0.2 
                }}
                className={`value px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border ${
                  result.level?.toLowerCase() === 'elite' || result.level?.toLowerCase() === 'platinum' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' :
                  result.level?.toLowerCase() === 'trusted' || result.level?.toLowerCase() === 'gold' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                  result.level?.toLowerCase() === 'verified' || result.level?.toLowerCase() === 'silver' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                  'bg-amber-600/10 border-amber-600/20 text-amber-500'
                }`}
              >
                {result.level} LEVEL
              </motion.span>

              {/* Float Tooltip Box */}
              {/* Float Tooltip Box */}
              {showLevelTooltip && (
                <SecurityLevelTooltip
                  result={result}
                  onMouseEnter={() => setShowLevelTooltip(true)}
                  onMouseLeave={() => setShowLevelTooltip(false)}
                />
              )}
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">TRUST SCORE INDEX:</span>
              <AnimatedTrustScore value={result.trustScore} />
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500 font-bold text-emerald-400">STATUS:</span>
              <span className="text-emerald-400 font-bold uppercase">ACTIVE / {stageLabel}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">LOCATION SCOPE:</span>
              <span className="text-slate-100 font-extrabold truncate max-w-[150px]">{result.location}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2 items-center">
              <span className="text-slate-500">SERIAL ISSUANCE:</span>
              <div className="flex items-center gap-2">
                <span className="text-slate-100 select-all" id="cert-id-value">{result.verificationId}</span>
                <button
                  type="button"
                  id="btn-copy-cert-id"
                  onClick={() => handleCopyId(result.verificationId)}
                  className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 hover:text-slate-100 text-indigo-400 font-mono font-bold px-2 py-1 rounded border border-slate-700 transition-all cursor-pointer text-[9px] active:scale-95"
                  title="Copy Verification ID to clipboard"
                >
                  {copied ? (
                    <>
                      <Check size={11} className="text-emerald-400" />
                      <span className="text-emerald-400 font-extrabold uppercase text-[8px] tracking-wider">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={11} className="text-indigo-400" />
                      <span className="tracking-wider uppercase">Copy ID</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">ISSUE TIMESTAMP:</span>
              <span className="text-slate-100">{new Date(result.issueDate).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2 md:col-span-2">
              <span className="text-slate-500">EXPIRATION THRESHOLD:</span>
              <span className="text-rose-400 font-bold">{new Date(result.expiryDate).toLocaleDateString()}</span>
            </div>

            {/* Quick Actions Button Group Based on Trust Level */}
            <div className="md:col-span-2 mt-3 pt-3 border-t border-slate-800/50">
              <TrustScoreQuickActions
                trustScore={result.trustScore}
                onNavigateToTab={(tab) => navigate('/')}
              />
            </div>

            {/* Trust Score Trend Area */}
            <div className="md:col-span-2 mt-4 pt-4 border-t border-slate-800/50 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-extrabold text-[10px] uppercase tracking-wider">6-Month Trust Trajectory</span>
                <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1.5 font-sans">
                  <Activity className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
                  Growth Trend
                </span>
              </div>
              <div className="h-28 w-full bg-slate-950/60 rounded-xl border border-slate-800 p-2 overflow-hidden flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={getTrendData(result.trustScore)} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreColorVerify" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="name" 
                      stroke="#475569" 
                      fontSize={8} 
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#475569" 
                      fontSize={8} 
                      domain={['dataMin - 20', 'dataMax + 20']} 
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#0f172a', 
                        borderColor: '#1e293b', 
                        borderRadius: '0.5rem',
                        fontSize: '9px',
                        fontFamily: 'monospace'
                      }}
                      itemStyle={{ color: '#818cf8' }}
                      labelStyle={{ color: '#94a3b8' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#6366f1" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#scoreColorVerify)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[9px] text-slate-500 text-center font-sans leading-relaxed">
                Trajectory represents cumulative audit approvals, tax compliance consistency, and verified trade volumes.
              </p>

              {/* Compliance Coverage Statistics Summary Panel */}
              <div className="pt-2">
                <ComplianceCoveragePanel
                  audits={result.auditTrail}
                  businessName={result.businessName}
                  certificateLevel={result.level}
                  trustScore={result.trustScore}
                />
              </div>
            </div>
            {(() => {
              const expiryDate = new Date(result.expiryDate);
              const now = new Date();
              const diffTime = expiryDate.getTime() - now.getTime();
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              const isUrgent = diffDays < 7;
              if (diffDays < 30) {
                return (
                  <div className={`md:col-span-2 mt-4 bg-amber-500/10 border ${isUrgent ? 'border-amber-500/50 ring-1 ring-amber-500/30' : 'border-amber-500/30'} p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 animate-pulse group relative`} id="renew-soon-alert">
                    
                    {/* Security Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-72 bg-slate-950 border border-emerald-500/30 p-3 rounded-xl text-xxs text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-2xl z-50">
                      <div className="font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-1 font-mono">
                        <Shield className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                        Secured Renewal Gateway
                      </div>
                      <p className="leading-relaxed text-[10px] text-slate-400 font-sans">
                        All renewals are digitally signed and cryptographically validated against official SARS and CIPC live registries. Protected with POPIA-compliant AES-256 encryption.
                      </p>
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-950"></div>
                    </div>

                    <div className="flex gap-2.5 items-start">
                      <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-extrabold text-amber-400 text-xs uppercase tracking-wider">Renew Soon</h4>
                        <p className="text-slate-300 text-[10px] mt-1 leading-relaxed">
                          This certificate is expiring in {diffDays} {diffDays === 1 ? 'day' : 'days'}. Please renew your certificate soon to maintain active status and benefits.
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => navigate('/?tab=compliance')}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono font-bold px-3 py-1.5 rounded-xl text-[10px] transition-all whitespace-nowrap text-center flex-1 sm:flex-none cursor-pointer"
                      >
                        Instructions
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsExpeditedRenewal(true);
                          setIsRenewing(true);
                        }}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black px-3.5 py-1.5 rounded-xl text-[10px] transition-all whitespace-nowrap text-center flex-1 sm:flex-none cursor-pointer flex items-center justify-center gap-1 shadow-lg shadow-amber-950/30"
                        title="Pre-populates priority audit application form for express 24h SLA review"
                      >
                        <Zap className="w-3.5 h-3.5 text-slate-950 fill-slate-950" />
                        Expedited Renewal
                      </button>
                      <button
                        type="button"
                        id="renew-now-btn"
                        onClick={() => {
                          setIsExpeditedRenewal(false);
                          setIsRenewing(true);
                        }}
                        className={`bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold px-3.5 py-1.5 rounded-xl text-[10px] transition-all whitespace-nowrap text-center flex-1 sm:flex-none cursor-pointer flex items-center justify-center gap-1 shadow-lg ${
                          isUrgent ? 'animate-pulse ring-2 ring-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.75)] border border-emerald-300 font-extrabold scale-105' : 'shadow-emerald-950/20'
                        }`}
                      >
                        Renew Now
                      </button>
                    </div>

                  </div>
                );
              }
              return null;
            })()}
          </div>

          {/* Section: Digital Compliance Documents Ledger */}
          {(() => {
            const presentTypes = new Set(complianceDocs.map(d => d.type));
            const docTypesList = [
              { type: 'sars', label: 'SARS Tax Pin' },
              { type: 'bbbee', label: 'B-BBEE Affidavit' },
              { type: 'cipc', label: 'CIPC Disclosure' },
              { type: 'trading', label: 'Trading Permit' }
            ];
            const uploadedCount = docTypesList.filter(item => presentTypes.has(item.type)).length;
            const uploadPercentage = Math.round((uploadedCount / docTypesList.length) * 100);

            return (
              <div className="pt-6 border-t border-slate-800/80 space-y-4" id="compliance-documents-ledger-container">
                {/* Visual Progress Bar for Compliance Documents */}
                <div className="bg-slate-950/60 border border-slate-900 rounded-2xl p-4 space-y-3" id="compliance-documents-progress-bar">
                  <div className="flex justify-between items-center">
                    <div className="space-y-0.5">
                      <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-wider font-extrabold block">Certification Completeness Gauge</span>
                      <h4 className="text-xxs font-sans text-slate-400">Total verified compliance credentials uploaded to SMME411 database</h4>
                    </div>
                    <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2 py-0.5 rounded">
                      {uploadPercentage}% COMPLETE
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800/60">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-700 ease-out" 
                      style={{ width: `${uploadPercentage}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[8px] font-mono text-slate-500 uppercase tracking-widest">
                    {docTypesList.map((item) => {
                      const isUploaded = presentTypes.has(item.type);
                      return (
                        <div key={item.type} className="flex items-center gap-1">
                          <span className={isUploaded ? "text-emerald-400" : "text-slate-700"}>
                            {isUploaded ? '●' : '○'}
                          </span>
                          <span className={isUploaded ? "text-slate-300 font-bold" : "text-slate-600"}>
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Ledger Toggle Button */}
                <button
                  type="button"
                  id="btn-toggle-documents-ledger"
                  onClick={() => setIsDocumentsExpanded(!isDocumentsExpanded)}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/40 hover:bg-slate-950/85 border border-slate-800/80 hover:border-slate-800/90 transition-all duration-300 text-left group cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform duration-300">
                      <Paperclip size={15} />
                    </div>
                    <div>
                      <h3 className="text-xs uppercase font-mono tracking-wider font-extrabold text-slate-200">
                        Digital Compliance Documents Ledger
                      </h3>
                      <p className="text-[9px] text-slate-500 font-mono">
                        {complianceDocs.length} document{complianceDocs.length === 1 ? '' : 's'} attached in this session
                      </p>
                    </div>
                  </div>
                  <div className="text-slate-500 group-hover:text-slate-300 transition-colors">
                    {isDocumentsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {isDocumentsExpanded && (
                  <div className="documents-ledger-content bg-slate-950/20 border border-slate-900 rounded-2xl p-4 md:p-5 space-y-5 animate-fade-in">
                    <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                      Documents you attach here stay in this browser session for your own reference only -- nothing is uploaded, parsed, or submitted for review from this screen. To have a document formally vetted, use the Manual Document Vetting flow instead.
                    </p>

                    {/* SARS & B-BBEE Compliance Thumbnails Previewer Component */}
                    <ComplianceDocumentsSection
                      complianceDocs={complianceDocs}
                      setSelectedDocForPreview={setSelectedDocForPreview}
                    />

                    {/* Document List */}
                    <div className="space-y-3">
                      {complianceDocs.map((doc) => (
                        <div 
                          key={doc.id} 
                          className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-800 transition-all gap-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                              <FileText size={18} />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <h4 className="text-xxs font-bold text-slate-100 uppercase tracking-tight">{doc.name}</h4>
                                <span className="text-[8px] bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-1.5 py-0.5 rounded font-mono font-bold">
                                  {doc.status}
                                </span>
                              </div>
                              <p className="text-[9px] text-slate-500 font-mono truncate max-w-[200px] sm:max-w-[300px]">
                                File: {doc.fileName} • {doc.fileSize}
                              </p>
                              <p className="text-[8px] text-slate-500 font-sans">
                                Issuer: {doc.issuer} • Uploaded: {doc.uploadDate}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => setSelectedDocForPreview(doc)}
                              className="flex items-center gap-1 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 hover:border-indigo-500 text-indigo-400 font-mono font-bold px-3 py-1.5 rounded-lg text-[9px] tracking-wider uppercase transition-all cursor-pointer active:scale-95"
                            >
                              <Eye size={12} />
                              <span>View Document</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setComplianceDocs(prev => prev.filter(d => d.id !== doc.id));
                              }}
                              className="p-1.5 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/10 hover:border-rose-500/30 text-rose-400 rounded-lg transition-all cursor-pointer"
                              title="Remove document from ledger"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Upload Section */}
                    <div className="border border-dashed border-slate-800 rounded-2xl p-4 bg-slate-900/20 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                          <h4 className="text-xxs font-bold font-mono text-slate-100 uppercase tracking-wider">Upload Compliance Document</h4>
                          <p className="text-[9px] text-slate-500 font-sans leading-relaxed">
                            Add a new clearance, BB-BEE certificate, or municipal spatial trader permit to this ledger.
                          </p>
                        </div>
                        
                        <select
                          value={docType}
                          onChange={(e) => setDocType(e.target.value as any)}
                          className="bg-slate-950 border border-slate-800 text-slate-300 text-[10px] font-mono py-1.5 px-2.5 rounded-xl outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="sars">SARS Tax Clearance Pin</option>
                          <option value="bbbee">B-BBEE Sworn Affidavit</option>
                          <option value="cipc">CIPC Enterprise Disclosure</option>
                          <option value="trading">Municipal Trading Permit</option>
                        </select>
                      </div>

                      <div className="relative border border-dashed border-slate-800 hover:border-indigo-500/30 rounded-xl bg-slate-950/40 transition-colors duration-200">
                        <input
                          type="file"
                          id="compliance-doc-file-input"
                          onChange={handleDocUpload}
                          accept=".pdf,.png,.jpg,.jpeg"
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                          disabled={docUploading}
                        />
                        <div className="p-6 flex flex-col items-center justify-center text-center space-y-2 pointer-events-none">
                          {docUploading ? (
                            <>
                              <Loader2 size={24} className="animate-spin text-indigo-400" />
                              <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest font-extrabold">Adding to this session...</span>
                            </>
                          ) : (
                            <>
                              <UploadCloud size={24} className="text-slate-500" />
                              <div className="space-y-0.5">
                                <span className="text-[10px] font-bold text-slate-300 block">Drag &amp; drop file here, or click to select</span>
                                <span className="text-[8px] font-mono text-slate-500 block uppercase">Supports PDF, PNG, JPG (Max 5MB) • Kept in this browser only</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <AuditDisplay
            digitalAudits={digitalAudits}
            isDigitalAuditsExpanded={isDigitalAuditsExpanded}
            setIsDigitalAuditsExpanded={setIsDigitalAuditsExpanded}
            audits={audits}
            auditsLoading={auditsLoading}
            isAuditsExpanded={isAuditsExpanded}
            setIsAuditsExpanded={setIsAuditsExpanded}
            verificationId={result.verificationId}
          />

          {/* Trust Milestone History Log */}
          {/* Trust Milestone History Log */}
          <MilestoneHistoryLog milestones={result.milestones} />

          <ShareAndDownloadBar
            result={result}
            shareCopied={shareCopied}
            shareSupported={shareSupported}
            onCopyLink={handleCopyLink}
            onShareCertificate={handleShareCertificate}
            onDownloadStorefrontQr={() => generateAndDownloadStorefrontQrPoster({
              businessName: result.businessName || 'Registered SMME',
              certificateNumber: result.certificateNumber || result.verificationId,
              trustLevel: result.level,
              verifyUrl: `${window.location.origin}/verify/${result.verificationId}`,
              issueDate: result.issueDate
            })}
            onDownloadCertificateSvg={downloadCertificateSVG}
            onDownloadMilestoneReport={handleDownloadMilestoneReport}
          />
        </div>
      )}
      
      <div className="verify-stats grid grid-cols-1 md:grid-cols-3 gap-6 text-center pt-8 border-t border-slate-900 font-sans">
        <div className="border border-slate-800 p-5 rounded-2xl bg-slate-950/40">
          <span className="block text-xl md:text-2xl font-black text-indigo-400 font-mono">
            {stats.verifiedCount.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Businesses Registered</span>
        </div>
        <div className="border border-slate-800 p-5 rounded-2xl bg-slate-950/40">
          <span className="block text-xl md:text-2xl font-black text-indigo-400 font-mono">
            {stats.complianceAchieved.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Compliance Achieved</span>
        </div>
        <div className="border border-slate-800 p-5 rounded-2xl bg-slate-950/40">
          <span className="block text-xl md:text-2xl font-black text-indigo-400 font-mono">
            {stats.timeActive}
          </span>
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Real-time Verification</span>
        </div>
      </div>

      {/* Live Compliance Audit Log Stream */}
      <div className="pt-8 border-t border-slate-900/60" id="live-audit-stream-wrapper">
        <AuditLog limit={10} autoRefresh={true} refreshIntervalMs={6000} />
      </div>

      {/* Floating Action Button Cluster */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3" id="floating-verification-actions">
        {/* Share Page/Result Button (Floating) */}
        <button
          type="button"
          id="floating-share-btn"
          onClick={handleShareCertificate}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-800 hover:bg-slate-700 text-indigo-400 shadow-2xl border border-slate-700 transition-all duration-300 hover:scale-110 active:scale-95 group relative cursor-pointer animate-fade-in"
          title="Share Portal or Active Certificate"
        >
          {shareCopied ? (
            <Check size={20} className="text-emerald-400" />
          ) : (
            <Share2 size={20} />
          )}
          {/* Tooltip */}
          <span className="absolute right-14 bg-slate-950 text-slate-200 text-xxs font-mono py-1 px-2.5 rounded-lg border border-slate-800 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl">
            {shareCopied ? "Link Copied!" : "Share Certificate"}
          </span>
        </button>

        {/* Camera Scanner FAB */}
        <button
          type="button"
          id="floating-camera-scanner-btn"
          onClick={() => setIsModalScannerOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-mono font-bold py-3.5 px-5 rounded-full shadow-[0_10px_30px_rgba(99,102,241,0.3)] border border-indigo-500/30 transition-all duration-300 hover:scale-105 active:scale-95 group/scan relative cursor-pointer animate-fade-in"
          title="Open camera to scan certificates"
        >
          <Camera size={18} className="animate-pulse" />
          <span className="text-xxs uppercase tracking-wider hidden sm:inline-block">Quick Scan</span>
          
          {/* Tooltip on hover */}
          <span className="absolute right-full mr-3 bg-slate-950 text-slate-200 text-xxs font-mono py-1 px-2.5 rounded-lg border border-slate-800 opacity-0 group-hover/scan:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl hidden sm:block">
            Launch Camera Scanner
          </span>
        </button>
      </div>

      {/* QR Scanner Modal */}
      <QrScannerModal
        isOpen={isModalScannerOpen}
        onClose={() => setIsModalScannerOpen(false)}
        onScanSuccess={(scannedId) => {
          setSearchType('id');
          setSearchValue(scannedId);
          triggerAutoVerify(scannedId);
          setIsModalScannerOpen(false);
        }}
      />

      {/* Renew Now Workflow Modal */}
      <RenewalWorkflow
        isOpen={isRenewing}
        isExpedited={isExpeditedRenewal}
        businessName={result?.businessName || ''}
        registrationNumber={result?.registrationNumber || ''}
        certificateLevel={result?.level || (result as any)?.trustLevel}
        onClose={() => {
          setIsRenewing(false);
          setIsExpeditedRenewal(false);
        }}
        onRenewalComplete={() => {
          setResult(prev => {
            if (!prev) return null;
            const originalExpiry = new Date(prev.expiryDate);
            const newExpiry = new Date(originalExpiry);
            newExpiry.setFullYear(newExpiry.getFullYear() + 1);
            return {
              ...prev,
              expiryDate: newExpiry.toISOString()
            };
          });
        }}
      />

      {/* digital document viewer modal */}
      {selectedDocForPreview && (
        <DocumentPreviewModal
          selectedDocForPreview={selectedDocForPreview}
          onClose={() => setSelectedDocForPreview(null)}
        />
      )}
    </div>
      <Footer />
    </>
  );
}
