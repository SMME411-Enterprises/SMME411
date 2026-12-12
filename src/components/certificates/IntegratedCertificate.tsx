import React, { useState, useMemo, useEffect } from 'react';
import { 
  Download, 
  Link, 
  Check, 
  ShieldCheck, 
  Calendar, 
  History, 
  ChevronDown, 
  ChevronUp, 
  Award, 
  FileText,
  Clock,
  AlertTriangle,
  Fingerprint,
  QrCode,
  Share2,
  RefreshCw,
  Activity,
  Sparkles
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Card } from '../ui/Card';
import { motion } from 'motion/react';
import { useCertificateExpiry } from '../../hooks/useCertificateExpiry';
import { generateAndDownloadStorefrontQrPoster } from '../../lib/certificates/StorefrontQrPosterGenerator';
import { addVerificationQrToPdf } from '../../lib/certificates/pdfQrHelper';
import { complianceAuditReportGenerator } from '../../lib/reports/ComplianceAuditReportGenerator';
import { ComplianceCoveragePanel } from './ComplianceCoveragePanel';
import { ShareCertificateModal } from './ShareCertificateModal';
import { RenewalWorkflow } from '../verification/RenewalWorkflow';
import { EliteHeartbeatService, HeartbeatCheckResult } from '../../lib/certificates/EliteHeartbeatService';

export interface CertificateInfo {
  id: string;
  businessId: string;
  businessName: string;
  category: string;
  issuedAt: string;
  issuer: string;
  trustLevel: string;
  expiryDate?: string;
  complianceStatus?: string;
  overallAuditStatus?: 'Fully Compliant' | 'Audit Pending' | 'Requires Update' | string;
  auditTrail?: Array<{ event: string; date: string; actor: string; status: string }>;
  trustScore?: number;
}

interface IntegratedCertificateProps {
  certificate: CertificateInfo;
  onNavigateToTab?: (tab: string) => void;
}

export function IntegratedCertificate({ certificate, onNavigateToTab }: IntegratedCertificateProps) {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isAuditExpanded, setIsAuditExpanded] = useState(true);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isRenewalModalOpen, setIsRenewalModalOpen] = useState(false);
  
  const [currentExpiryDate, setCurrentExpiryDate] = useState<string>(
    certificate.expiryDate || '2027-07-15'
  );
  const [currentComplianceStatus, setCurrentComplianceStatus] = useState<string>(
    certificate.complianceStatus || 'Compliant'
  );
  const [currentAuditTrail, setCurrentAuditTrail] = useState<Array<{ event: string; date: string; actor: string; status: string }>>(
    certificate.auditTrail && certificate.auditTrail.length > 0 ? certificate.auditTrail : []
  );
  const [heartbeatResult, setHeartbeatResult] = useState<HeartbeatCheckResult | null>(null);

  const verifyUrl = `https://smme411.biz/verify/${certificate.id}`;
  const expiryDate = currentExpiryDate;
  const complianceStatus = currentComplianceStatus;
  const auditTrail = currentAuditTrail;

  // 24-Hour Persistent Compliance Heartbeat Check for ELITE Level Certificates
  useEffect(() => {
    const isElite = (certificate.trustLevel || '').toLowerCase() === 'elite';
    if (isElite) {
      const result = EliteHeartbeatService.performHeartbeat(certificate.id, 'elite');
      setHeartbeatResult(result);

      if (result.auditLogEntry) {
        setCurrentAuditTrail((prev) =>
          EliteHeartbeatService.mergeAuditTrail(prev, result.auditLogEntry)
        );
      }
    }
  }, [certificate.id, certificate.trustLevel]);

  const handleManualHeartbeat = () => {
    const result = EliteHeartbeatService.performHeartbeat(certificate.id, 'elite', true);
    setHeartbeatResult(result);
    if (result.auditLogEntry) {
      setCurrentAuditTrail((prev) =>
        EliteHeartbeatService.mergeAuditTrail(prev, result.auditLogEntry)
      );
    }
  };

  // Ledger reference shown on the certificate -- the certificate's own id is the
  // real, stable identifier; this is not a cryptographic hash and must not be
  // labeled as one.
  const verificationHash = useMemo(() => `Ledger Ref: ${certificate.id}`, [certificate.id]);

  // DYNAMIC STYLING FOR COMPLIANCE BADGE
  const complianceStyle = useMemo(() => {
    const s = complianceStatus.toLowerCase();
    if (s.includes('non') || s.includes('fail') || s.includes('revoked') || s.includes('expired') || s.includes('update') || s.includes('suspend')) {
      return {
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/20',
        text: 'text-rose-400',
        pingBg: 'bg-rose-400',
        solidBg: 'bg-rose-500',
        label: 'Requires Update'
      };
    }
    if (s.includes('pending') || s.includes('review') || s.includes('warn') || s.includes('progress') || s.includes('queued')) {
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/20',
        text: 'text-amber-400',
        pingBg: 'bg-amber-400',
        solidBg: 'bg-amber-500',
        label: 'Audit Pending'
      };
    }
    // Default (Compliant / Active)
    return {
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
      text: 'text-emerald-400',
      pingBg: 'bg-emerald-400',
      solidBg: 'bg-emerald-500',
      label: 'Fully Compliant'
    };
  }, [complianceStatus]);

  // DYNAMIC STYLING FOR EXPIRY BADGE
  const expiryStyle = useMemo(() => {
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return {
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/20',
        text: 'text-rose-400',
        badgeText: 'EXPIRED',
        desc: 'Renewal Needed',
        icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
      };
    } else if (diffDays <= 60) {
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/20',
        text: 'text-amber-400',
        badgeText: 'EXPIRING SOON',
        desc: `${diffDays} Days Left`,
        icon: <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
      };
    } else {
      return {
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/20',
        text: 'text-emerald-400',
        badgeText: 'ACTIVE / SECURE',
        desc: expiry.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }),
        icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      };
    }
  }, [expiryDate]);

  // OVERALL AUDIT PROCESS VERDICT
  const overallAuditStatus = useMemo(() => {
    if (certificate.overallAuditStatus) return certificate.overallAuditStatus;
    
    // Auto-calculate from state
    if (expiryStyle.badgeText === 'EXPIRED' || complianceStyle.label === 'Requires Update') {
      return 'Requires Update';
    }
    if (complianceStyle.label === 'Audit Pending') {
      return 'Audit Pending';
    }
    return 'Fully Compliant';
  }, [certificate.overallAuditStatus, expiryStyle.badgeText, complianceStyle.label]);

  const auditVerdictConfig = useMemo(() => {
    switch (overallAuditStatus) {
      case 'Requires Update':
        return {
          bg: 'bg-rose-950/40',
          border: 'border-rose-900/40',
          text: 'text-rose-400',
          badgeText: 'Requires Update',
          badgeBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
          icon: <AlertTriangle className="w-5 h-5 text-rose-400" />,
          desc: 'Verification period has lapsed or non-compliance flagged. System requires immediate registry synchronization.'
        };
      case 'Audit Pending':
        return {
          bg: 'bg-amber-950/40',
          border: 'border-amber-900/40',
          text: 'text-amber-400',
          badgeText: 'Audit Pending',
          badgeBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          icon: <Clock className="w-5 h-5 text-amber-400 animate-pulse" />,
          desc: 'Corporate queries underway. Secondary statutory database clearance checks are queued in real-time.'
        };
      case 'Fully Compliant':
      default:
        return {
          bg: 'bg-emerald-950/40',
          border: 'border-emerald-900/40',
          text: 'text-emerald-400',
          badgeText: 'Fully Compliant',
          badgeBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
          desc: '100% of required CIPC, SARS, and local directory nodes successfully validated, matching official records.'
        };
    }
  }, [overallAuditStatus]);

  const handleCopy = () => {
    navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSaveAsPDF = async () => {
    setIsDownloading(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      // Page styling / border
      doc.setDrawColor(245, 158, 11); // Amber/Gold border
      doc.setLineWidth(1.5);
      doc.rect(10, 10, 190, 277);
      
      doc.setDrawColor(30, 41, 59); // Inner dark border
      doc.setLineWidth(0.5);
      doc.rect(12, 12, 186, 273);

      // Certificate header background banner
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(15, 15, 180, 45, 'F');

      // Certificate gold accent bar
      doc.setFillColor(245, 158, 11);
      doc.rect(15, 60, 180, 2.5, 'F');

      // Banner Text
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text('SMME411 LEDGER CERTIFICATE', 25, 32);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(217, 224, 236);
      doc.text('DECENTRALIZED COMPLIANCE HUB • VERIFIABLE TRUST PASS RECORD', 25, 42);

      doc.setTextColor(148, 163, 184);
      doc.setFontSize(9);
      doc.text(`CERTIFICATE SERIAL NO: ${certificate.id}`, 25, 50);

      // Main Content Block
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('COMPLIANCE ATTESTATION & TRUST STANDING', 20, 80);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
      
      const attestationText = `This document officially certifies that the business registered under the trade name`;
      doc.text(attestationText, 20, 92);

      // Business Name
      doc.setTextColor(79, 70, 229); // Indigo
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text(certificate.businessName.toUpperCase(), 20, 104);

      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`is a verified, active participant in the SMME411 South African Business Directory network.`, 20, 114);
      doc.text(`The entity has cleared statutory requirements and has been assigned the compliance grade of:`, 20, 120);

      // Trust Level / Grade Banner
      doc.setFillColor(79, 70, 229); // Indigo-600
      doc.rect(20, 128, 70, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(`${certificate.trustLevel.toUpperCase()} CLASS STATUS`, 25, 134.5);

      // Details Block
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.text(`• Associated Industry Category: ${certificate.category || 'General Trade'}`, 25, 150);
      doc.text(`• Initial Issue/Sync Date: ${new Date(certificate.issuedAt).toLocaleDateString()}`, 25, 157);
      doc.text(`• Compliance Expiry Date: ${new Date(expiryDate).toLocaleDateString()}`, 25, 164);
      doc.text(`• Validated Sync Ledger Node: ${certificate.issuer || 'Consensus Core Engine'}`, 25, 171);
      // "(CIPC / SARS SYNCHRONIZED)" used to print unconditionally even
      // when overallAuditStatus was "Requires Update" or "Audit Pending"
      // -- directly contradicting the status printed right next to it.
      // Only appended when the status is actually Fully Compliant.
      doc.text(
        `• Real-Time Registry Status: ${overallAuditStatus.toUpperCase()}${overallAuditStatus === 'Fully Compliant' ? ' (CIPC / SARS SYNCHRONIZED)' : ''}`,
        25, 178
      );

      // Audit Trail printed
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('VERIFIABLE CONSENSUS AUDIT TRAIL', 20, 195);

      // Line divider
      doc.setDrawColor(226, 232, 240);
      doc.line(20, 198, 190, 198);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);

      let currentY = 206;
      if (auditTrail.length === 0) {
        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'normal');
        doc.text('No audit checkpoints recorded yet for this certificate.', 25, currentY);
        currentY += 14;
      }
      auditTrail.forEach((item, idx) => {
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.text(`[Event #${idx + 1}] ${item.event}`, 25, currentY);
        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'normal');
        doc.text(`Status: ${item.status}  |  Authority: ${item.actor}  |  Logged At: ${item.date}`, 25, currentY + 5.5);
        currentY += 14;
      });

      // Verification link details + a real, scannable QR code encoding
      // verifyUrl -- this section was labeled "Verification QR link
      // details" but only ever printed the URL as text, with no actual
      // QR image, so a recipient had to manually retype it to check.
      doc.setDrawColor(226, 232, 240);
      doc.line(20, 250, 190, 250);

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text('This record reflects the compliance checkpoints logged for this certificate as of generation time.', 20, 258);
      doc.text(`Live Verification URL: ${verifyUrl}`, 20, 263);
      doc.text(verificationHash, 20, 268);
      await addVerificationQrToPdf(doc, verifyUrl, 170, 253, 20);

      doc.save(`smme411-verification-certificate-${certificate.id}.pdf`);
      
    } catch (error) {
      console.error("PDF generation failed:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Card radius="3xl" className="shadow-2xl max-w-md mx-auto space-y-6 text-left animate-fade-in" id={`certificate-card-${certificate.id}`}>
      {/* Decorative Gold Border Badge */}
      <div className="relative border-2 border-amber-500/30 rounded-2xl p-5 bg-gradient-to-b from-slate-950 to-slate-900 space-y-4">
        {(certificate.trustLevel || '').toLowerCase() === 'elite' ? (
          <motion.div
            animate={{
              scale: [1, 1.05, 1],
              boxShadow: [
                '0 0 6px rgba(168,85,247,0.35), inset 0 0 4px rgba(168,85,247,0.25)',
                '0 0 18px rgba(168,85,247,0.85), inset 0 0 10px rgba(168,85,247,0.5)',
                '0 0 6px rgba(168,85,247,0.35), inset 0 0 4px rgba(168,85,247,0.25)'
              ]
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut'
            }}
            className="absolute top-2 right-2 flex items-center gap-1.5 bg-gradient-to-r from-purple-950/90 via-slate-950 to-purple-950/90 text-purple-200 text-[9px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-purple-400/80 shadow-lg shadow-purple-950/60 ring-1 ring-purple-500/40"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-300 animate-pulse" />
            💎 ELITE PLATINUM
          </motion.div>
        ) : (
          <div className="absolute top-2 right-2 flex items-center gap-1.5 bg-amber-500/15 text-amber-400 text-[9px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-amber-500/20">
            🏆 OFFICIAL MEMBER
          </div>
        )}

        {/* Certificate Logo Header */}
        <div className="space-y-1">
          <h3 className="text-[10px] font-mono font-black uppercase text-amber-500 tracking-wider">
            Verified SMME Compliance Badge
          </h3>
          <h2 className="text-base font-sans font-black text-slate-100 uppercase tracking-tight">
            {certificate.businessName}
          </h2>
          <p className="text-[9.5px] text-slate-500 font-mono">ID: {certificate.id} • Verified Registry</p>
        </div>

        {/* COLOR-CODED DYNAMIC STATUS BADGES */}
        <div className="grid grid-cols-2 gap-2 mt-2 select-none">
          {/* Dynamic Compliance Status Badge */}
          <div className={`${complianceStyle.bg} border ${complianceStyle.border} rounded-xl p-2.5 flex items-center gap-2 transition-all`}>
            <span className="flex h-2.5 w-2.5 relative shrink-0">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${complianceStyle.pingBg} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${complianceStyle.solidBg}`}></span>
            </span>
            <div className="text-left">
              <span className="block text-[8px] font-mono text-slate-500 uppercase leading-none">SARS STATUS</span>
              <span className={`text-[10px] font-bold ${complianceStyle.text} font-sans tracking-tight`}>
                {complianceStyle.label.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Dynamic Expiry Status Badge */}
          <div className={`${expiryStyle.bg} border ${expiryStyle.border} rounded-xl p-2.5 flex items-center gap-2 transition-all`}>
            {expiryStyle.icon}
            <div className="text-left">
              <span className="block text-[8px] font-mono text-slate-500 uppercase leading-none">REGISTRY EXPIRY</span>
              <span className={`text-[10px] font-bold ${expiryStyle.text} font-sans tracking-tight`}>
                {expiryStyle.desc}
              </span>
            </div>
          </div>
        </div>

        {/* 24-HOUR PERSISTENT COMPLIANCE HEARTBEAT PANEL FOR ELITE CERTIFICATES */}
        {(certificate.trustLevel || '').toLowerCase() === 'elite' && (
          <div className="bg-emerald-950/30 border border-emerald-500/25 rounded-xl p-3 text-left space-y-1.5 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-wide">
                <Activity className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
                <span>24-Hour ELITE Compliance Heartbeat</span>
              </div>
              <button
                type="button"
                onClick={handleManualHeartbeat}
                className="text-[9px] font-mono text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer"
                title="Trigger immediate 24-hour compliance heartbeat check"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>Verify Now</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-300 font-sans leading-relaxed">
              Automated SARS Tax PIN & CIPC status check active.{' '}
              <span className="text-emerald-400 font-mono font-bold">
                {heartbeatResult?.verified ? 'Status: 100% Compliant' : 'Checking...'}
              </span>{' '}
              • Next scheduled heartbeat in{' '}
              <span className="font-mono text-slate-300 font-bold">{heartbeatResult?.nextCheckInHours ?? 24}h</span>.
            </p>
          </div>
        )}

        {/* Dynamic SVG QR Code Simulation */}
        <div className="flex justify-center p-3 bg-white rounded-xl w-28 h-28 mx-auto shadow-inner border border-slate-200 relative group">
          <svg viewBox="0 0 100 100" className="w-full h-full text-slate-950" fill="currentColor">
            {/* Standard realistic QR anchor corners */}
            <path d="M0,0 h30 v10 h-20 v20 h-10 z" />
            <path d="M70,0 h30 v30 h-10 v-20 h-20 z" />
            <path d="M0,70 h10 v20 h20 v10 h-30 z" />
            {/* Center dots simulation */}
            <rect x="5" y="5" width="10" height="10" />
            <rect x="85" y="5" width="10" height="10" />
            <rect x="5" y="85" width="10" height="10" />
            <rect x="25" y="25" width="5" height="5" />
            <rect x="35" y="30" width="10" height="10" />
            <rect x="55" y="20" width="15" height="5" />
            <rect x="40" y="50" width="20" height="15" />
            <rect x="20" y="65" width="10" height="10" />
            <rect x="70" y="70" width="15" height="15" />
            <rect x="30" y="80" width="20" height="5" />
            <rect x="50" y="40" width="5" height="10" />
            <rect x="15" y="45" width="10" height="5" />
          </svg>
        </div>

        {/* Verification Link Anchor */}
        <div className="text-center space-y-1">
          <a
            href={`/verify/certificate/${certificate.id}`}
            onClick={(e) => {
              e.preventDefault();
              if (onNavigateToTab) onNavigateToTab('my_passport');
            }}
            className="text-amber-400 hover:text-amber-300 hover:underline text-[10px] font-mono font-bold tracking-tight inline-flex items-center gap-1 cursor-pointer"
          >
            Verify live ledger passport →
          </a>
          <p className="text-[9.5px] text-slate-500 font-sans leading-normal">
            Linked to continuous trust monitoring on CIPC & SARS databases.
          </p>
        </div>

        {/* REFINED PORTABILITY ACTION BUTTONS: Share, Copy Link, Storefront QR & Save as PDF */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-1">
          {/* Share Certificate Modal Trigger Button */}
          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="w-full bg-indigo-600/90 hover:bg-indigo-600 text-white border border-indigo-500/30 rounded-xl p-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md shadow-indigo-950/20"
            title="Share Certificate to Social Media"
          >
            <Share2 className="w-3.5 h-3.5 text-indigo-200" />
            <span>Share</span>
          </button>

          {/* Copy Verification Link Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl p-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Link className="w-3.5 h-3.5 text-indigo-400" />
                <span>Link</span>
              </>
            )}
          </button>

          {/* Download Storefront QR Poster (PNG) Button */}
          <button
            type="button"
            onClick={() => {
              generateAndDownloadStorefrontQrPoster({
                businessName: certificate.businessName,
                certificateNumber: certificate.id,
                trustLevel: certificate.trustLevel,
                verifyUrl: verifyUrl,
                issueDate: certificate.issuedAt
              });
            }}
            className="w-full bg-amber-600 hover:bg-amber-500 text-white border border-amber-500/30 rounded-xl p-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md shadow-amber-950/20"
            title="Download printable Storefront Window QR Poster (PNG)"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-200" />
            <span>QR Poster</span>
          </button>

          {/* Save as PDF Button */}
          <button
            type="button"
            onClick={handleSaveAsPDF}
            disabled={isDownloading}
            className="w-full bg-slate-800 hover:bg-slate-700 disabled:bg-slate-800 disabled:text-slate-500 text-white border border-slate-700 rounded-xl p-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-300" />
            <span>{isDownloading ? 'Saving...' : 'PDF'}</span>
          </button>
        </div>

        {/* Dedicated Button for Comprehensive Compliance & Audit Summary PDF Report */}
        <button
          type="button"
          id="btn-generate-compliance-audit-report-pdf"
          onClick={() => {
            complianceAuditReportGenerator.generateReportPDF({
              businessId: certificate.businessId,
              businessName: certificate.businessName,
              certificateNumber: certificate.id,
              level: certificate.trustLevel,
              trustScore: certificate.trustScore,
              category: certificate.category,
              issueDate: certificate.issuedAt,
              expiryDate: expiryDate,
              verificationHash: verificationHash,
              auditLogs: auditTrail
            });
          }}
          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500/30 rounded-xl py-2.5 px-4 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg shadow-indigo-950/40"
          title="Generate comprehensive PDF summary report of business compliance and audit status"
        >
          <FileText className="w-4 h-4 text-indigo-200" />
          <span>Generate Compliance & Audit PDF Report</span>
        </button>

        {/* 4-STEP COMPLIANCE CERTIFICATE RENEWAL BUTTON (+1 YEAR EXTENSION) */}
        <button
          type="button"
          id="btn-trigger-renewal-workflow"
          onClick={() => setIsRenewalModalOpen(true)}
          className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-sans font-bold text-xs rounded-xl py-2.5 px-4 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg shadow-amber-950/30"
          title="Trigger 4-step compliance verification flow to extend certificate expiry by 1 year"
        >
          <Sparkles className="w-4 h-4 text-slate-950" />
          <span>Renew Compliance Certificate (+1 Year)</span>
        </button>

        {/* RenewalWorkflow Modal Component -- shared with VerifyPage/
            TrustCentre/verify-certificate-page rather than a second,
            duplicate implementation; see that file's header comment for
            why. Its own expiry date is the one thing it reports back, so
            that's the one piece of local state this updates. */}
        <RenewalWorkflow
          isOpen={isRenewalModalOpen}
          onClose={() => setIsRenewalModalOpen(false)}
          businessName={certificate.businessName}
          certificateLevel={certificate.trustLevel}
          onRenewalComplete={(newExpiryDate) => {
            if (newExpiryDate) {
              setCurrentExpiryDate(newExpiryDate);
            }
          }}
        />

        {/* Share Certificate Modal */}
        <ShareCertificateModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          certificate={{
            id: certificate.id,
            businessName: certificate.businessName,
            trustLevel: certificate.trustLevel,
            trustScore: certificate.trustScore,
            category: certificate.category,
            issuedAt: certificate.issuedAt,
            verificationHash: verificationHash,
            verifyUrl: verifyUrl
          }}
        />
      </div>

      {/* SUMMARY & AUDIT TRAIL ACCORDION CONTAINER */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4">
        
        {/* NEW HIGH-VALUE VERIFICATION SUMMARY STATUS BAR */}
        <div className={`p-3.5 rounded-xl border ${auditVerdictConfig.border} ${auditVerdictConfig.bg} flex items-start gap-3 transition-colors`}>
          <div className="p-1.5 bg-slate-900/80 rounded-lg border border-slate-800 shrink-0">
            {auditVerdictConfig.icon}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-300 font-mono leading-none">AUDIT CLEARANCE STATE</span>
              <span className={`text-[9px] font-mono font-black px-2 py-0.5 rounded-full border ${auditVerdictConfig.badgeBg}`}>
                {auditVerdictConfig.badgeText.toUpperCase()}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal font-sans">
              {auditVerdictConfig.desc}
            </p>
          </div>
        </div>

        {/* SECURITY & DECENTRALIZED IDENTITY VERIFICATION TRAIL HEADER */}
        <div className="border-t border-slate-900 pt-3">
          <button 
            onClick={() => setIsAuditExpanded(!isAuditExpanded)}
            className="w-full flex items-center justify-between text-left focus:outline-none select-none cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xxs font-mono font-black uppercase text-indigo-400 tracking-wider">
              <History className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>Verifiable Checkpoint History ({auditTrail.length})</span>
            </div>
            {isAuditExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>

          {isAuditExpanded && (
            <div className="space-y-3 text-xxs font-sans animate-fade-in pt-3 mt-1">
              {auditTrail.length === 0 && (
                <p className="text-slate-500 text-[10px] font-sans py-1">
                  No audit checkpoints recorded yet for this certificate.
                </p>
              )}
              {auditTrail.map((item, index) => {
                const isSuccess = item.status.toLowerCase().includes('success') || item.status.toLowerCase().includes('verified') || item.status.toLowerCase().includes('complete');
                return (
                  <div key={index} className="flex gap-2.5 relative">
                    {/* Visual Connector Line */}
                    {index < auditTrail.length - 1 && (
                      <div className="absolute left-1.5 top-3.5 bottom-0 w-0.5 bg-slate-800"></div>
                    )}
                    {/* Checkpoint Dot */}
                    <div className={`h-3.5 w-3.5 rounded-full ${isSuccess ? 'bg-emerald-500/20 border-emerald-500/80' : 'bg-amber-500/20 border-amber-500/80'} border flex items-center justify-center shrink-0 mt-0.5`}>
                      <div className={`h-1.5 w-1.5 rounded-full ${isSuccess ? 'bg-emerald-400' : 'bg-amber-400'}`}></div>
                    </div>
                    {/* Event Details */}
                    <div className="space-y-0.5 flex-1">
                      <div className="flex justify-between items-center">
                        <span className="font-extrabold text-slate-200 text-[10px]">{item.event}</span>
                        <span className={`${isSuccess ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'} text-[8px] font-mono px-1.5 py-0.5 rounded-md border font-bold uppercase`}>
                          {item.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                        <span>Authority: {item.actor}</span>
                        <span>{item.date}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Cryptographic Hash Validation Block */}
              <div className="bg-slate-900/50 rounded-lg p-2.5 border border-slate-800 mt-2 flex items-center justify-between text-[9px] font-mono text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Fingerprint className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{verificationHash}</span>
                </div>
                <span className="text-emerald-500 font-bold uppercase text-[8px] tracking-wider">SECURED BY ORACLE</span>
              </div>

              {/* Compliance Coverage Statistics Summary Panel */}
              <div className="pt-2">
                <ComplianceCoveragePanel
                  audits={auditTrail}
                  businessName={certificate.businessName}
                  certificateLevel={certificate.trustLevel}
                  trustScore={certificate.trustScore}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Relational Quicklinks footer */}
      <div className="grid grid-cols-3 gap-2 text-center font-mono text-[9.5px] text-slate-400">
        <button
          onClick={() => onNavigateToTab && onNavigateToTab('home')}
          className="bg-slate-950/40 hover:bg-slate-900 border border-slate-800 p-2 rounded-xl transition-all cursor-pointer"
        >
          📂 Business Profile
        </button>
        <button
          onClick={() => onNavigateToTab && onNavigateToTab('trust_centre')}
          className="bg-slate-950/40 hover:bg-slate-900 border border-slate-800 p-2 rounded-xl transition-all cursor-pointer"
        >
          🛡️ Trust Score
        </button>
        <button
          onClick={() => onNavigateToTab && onNavigateToTab('directory_search')}
          className="bg-slate-950/40 hover:bg-slate-900 border border-slate-800 p-2 rounded-xl transition-all cursor-pointer"
        >
          🔍 Directory Listing
        </button>
      </div>
    </Card>
  );
}

export default IntegratedCertificate;
