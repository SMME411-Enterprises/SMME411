'use client';

import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { Search, Shield, CheckCircle, XCircle, Camera, VideoOff, RefreshCw, Loader2, Check, Download, Share2, ArrowLeft, X, Maximize, Minimize, Mail, Calendar, Clock, ExternalLink, QrCode } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, APIError } from '../../lib/api/APIClient';
import { isValidCipcNumberFormat } from '../../lib/validation/cipcNumber';
import { parseScannedPayload } from '../../lib/qr/parseScannedPayload';
import { milestoneReportGenerator } from '../../lib/reports/MilestoneReportGenerator';
import { complianceAuditReportGenerator } from '../../lib/reports/ComplianceAuditReportGenerator';
import { generateAndDownloadStorefrontQrPoster } from '../../lib/certificates/StorefrontQrPosterGenerator';
import { downloadCertificateSvg } from '../../lib/certificates/CertificateSvgGenerator';
import { AuditLog } from './AuditLog';
import { RenewalWorkflow } from './RenewalWorkflow';
import { AuditDisplay } from './AuditDisplay';
import { QrScannerModal } from './QrScannerModal';
import BackButton from '../ui/BackButton';
import { ModalShell } from '../ui/ModalShell';
import { Card } from '../ui/Card';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import { SearchPanel } from './verify-page/SearchPanel';
import { DocumentPreviewModal } from './verify-page/DocumentPreviewModal';
import { MilestoneHistoryLog } from './verify-page/MilestoneHistoryLog';
import { ShareAndDownloadBar } from './verify-page/ShareAndDownloadBar';
import { VerificationResultSummary } from './verify-page/VerificationResultSummary';
import { ComplianceDocumentsLedger } from './verify-page/ComplianceDocumentsLedger';
import { VerifiedResult } from './verify-page/types';

const QRScanner = lazy(() => import('./QRScanner'));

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
          <VerificationResultSummary
            result={result}
            stageLabel={stageLabel}
            copied={copied}
            onCopyId={handleCopyId}
            showWhatsAppDialog={showWhatsAppDialog}
            setShowWhatsAppDialog={setShowWhatsAppDialog}
            whatsappPhone={whatsappPhone}
            setWhatsappPhone={setWhatsappPhone}
            whatsappSending={whatsappSending}
            whatsappSuccess={whatsappSuccess}
            setWhatsappSuccess={setWhatsappSuccess}
            whatsappError={whatsappError}
            setWhatsappError={setWhatsappError}
            onSendWhatsApp={handleSendWhatsApp}
            showLevelTooltip={showLevelTooltip}
            setShowLevelTooltip={setShowLevelTooltip}
            onStartRenewal={(expedited) => {
              setIsExpeditedRenewal(expedited);
              setIsRenewing(true);
            }}
          />

          {/* Section: Digital Compliance Documents Ledger */}
          <ComplianceDocumentsLedger
            complianceDocs={complianceDocs}
            setComplianceDocs={setComplianceDocs}
            setSelectedDocForPreview={setSelectedDocForPreview}
            isDocumentsExpanded={isDocumentsExpanded}
            setIsDocumentsExpanded={setIsDocumentsExpanded}
            docType={docType}
            setDocType={setDocType}
            docUploading={docUploading}
            handleDocUpload={handleDocUpload}
          />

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
            onDownloadCertificateSvg={() => result && downloadCertificateSvg(result)}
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
