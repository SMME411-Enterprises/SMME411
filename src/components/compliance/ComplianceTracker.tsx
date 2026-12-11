import React, { useState, useEffect } from 'react';
import { ShieldCheck, FileCheck, Landmark, Clipboard, CheckCircle2, AlertTriangle, Printer, Trash2, Plus, ArrowRight, Sparkles, RefreshCw, Award, Lock, Unlock, Check, CheckCircle, HelpCircle, Eye, ShieldAlert, Users, ExternalLink } from 'lucide-react';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { BusinessInfo, SLAContract } from '../../types';
import { certificationLevels, CertificationLevel } from '../../lib/certificates/CertificationLevels';
import { certificateEngine, CertificationReadiness } from '../../lib/certificates/CertificateEngine';
import { certificationRevenue } from '../../lib/revenue/CertificationRevenue';
import { EmbeddableBadge } from '../badges/EmbeddableBadge';
import { IntegratedCertificate } from '../certificates/IntegratedCertificate';
import { supabase } from '../../lib/db/supabase';
import { api } from '../../lib/api/APIClient';
import { BeneficialOwnership } from './BeneficialOwnership';
import { DataSovereignty, RegionStatus } from '../../lib/compliance/data-sovereignty';
import EffortlessCompliance from './EffortlessCompliance';
import { Card } from '../ui/Card';
import { RealMunicipalLicenceApplication } from './RealMunicipalLicenceApplication';

interface ComplianceTrackerProps {
  businessInfo: BusinessInfo;
  contracts: SLAContract[];
  // newTrustScore, when present, is the real post-verification score
  // returned by the backend (trustService.verifyElement's pointsResult.
  // newScore) -- callers should prefer it over guessing their own delta.
  // simulated is true when the backend's own response indicates no live
  // CIPC/SARS registry is connected on this deployment (format-check only)
  // -- callers must not show an unconditional "Verified" claim when true.
  onCIPCRegister: (cipcNumber: string, sarsNum?: string, uifNum?: string, coidaNum?: string, newTrustScore?: number, simulated?: boolean) => void;
  onBankAccountOpen: (bankName: string, accountNum: string, newTrustScore?: number) => void;
  onApplyPermit: () => void;
  onSaveSLA: (contract: any) => void;
  onDeleteSLA: (id: string) => void;
  businessTier?: 'tier1' | 'tier2' | 'tier3';
}

export default function ComplianceTracker({
  businessInfo,
  contracts,
  onCIPCRegister,
  onBankAccountOpen,
  onApplyPermit,
  onSaveSLA,
  onDeleteSLA,
  businessTier = 'tier1'
}: ComplianceTrackerProps) {
  // Defaults to 'cipc' instead of 'effortless' -- the AI-chat/filing-calendar
  // tab accepts an onCIPCRegister prop it never actually calls, so a user
  // landing on this screen to register their CIPC number (the single most
  // common reason to open Compliance at all) used to need an extra click
  // just to reach the one sub-tab that can actually do that. All sub-tabs,
  // including 'effortless', stay equally one click away either way.
  const [activeSubTab, setActiveSubTab] = useState<'effortless' | 'cipc' | 'banking' | 'permit' | 'sla' | 'certification' | 'beneficial_ownership'>('cipc');

  const [readiness, setReadiness] = useState<CertificationReadiness[]>([]);
  const [loadingReadiness, setLoadingReadiness] = useState(false);
  const [activeCertificate, setActiveCertificate] = useState<any | null>(null);
  const [purchaseLoading, setPurchaseLoading] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [sovereigntyStatus, setSovereigntyStatus] = useState<RegionStatus | null>(null);

  // Municipal Operating Permit Wizard State
  const [licenceType, setLicenceType] = useState<'informal' | 'food' | 'zoning' | 'general'>('informal');
  const [muniId, setMuniId] = useState<'cpt' | 'jhb' | 'etu' | 'tsh' | 'nmb'>('cpt');
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [uploadedDocs, setUploadedDocs] = useState<{ cipc: boolean, identity: boolean, address: boolean }>({
    cipc: false,
    identity: false,
    address: false
  });
  const [mappedLocation, setMappedLocation] = useState<{ lat: number, lng: number, ward: string } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [captainInspection, setCaptainInspection] = useState<{ requested: boolean, completed: boolean }>({
    requested: false,
    completed: false
  });
  const [auditLoading, setAuditLoading] = useState(false);
  const [feePaid, setFeePaid] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  // Local-only wizard completion, deliberately never written to
  // businessInfo (see the subtab comment above).
  const checklistComplete = feePaid;

  // This used to render as an "OFFICIAL MUNICIPAL OPERATING PERMIT &
  // BYLAW AUTHORIZATION" titled "REPUBLIC OF SOUTH AFRICA MUNICIPAL
  // AUTHORITY", with a fake green "MUNICIPAL COUNCIL OFFICIAL TRADING
  // VERIFIED & ISSUED" seal and a "Director: Economic Planning & Bylaw
  // Coordination / Department of Informal Trade Protection" signature
  // block -- impersonating a real government permit for a checklist that
  // is, start to finish, self-reported by the trader with no municipal
  // backend integration anywhere in this codebase. It also claimed "a
  // perpetual legal right to trade, fully shielded from municipal
  // harassment or confiscation," which a real inspector would not
  // honour and a trader should never rely on. This is now an honest
  // summary of what the trader entered into this checklist, matching the
  // disclosure treatment already used for the CIPC summary and B-BBEE
  // draft affidavit in this same file.
  const handlePrintMunicipalPermit = async () => {
    try {
      const bId = businessInfo.id || 'b-gugulethu-trader';
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.8);
      doc.rect(8, 8, 194, 281);

      doc.setFillColor(30, 41, 59);
      doc.rect(12, 12, 186, 36, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);
      doc.text('SMME411 TRADING READINESS CHECKLIST', 20, 24);
      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'normal');
      doc.text('NOT AN OFFICIAL MUNICIPAL PERMIT', 20, 31);
      doc.text('Self-Reported Checklist Summary', 20, 37);

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('TRADER-REPORTED DETAILS', 15, 65);

      doc.setDrawColor(226, 232, 240);
      doc.line(15, 68, 195, 68);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);

      let y = 76;
      const drawField = (label: string, value: string) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 15, y);
        doc.setFont('helvetica', 'normal');
        doc.text(value, 65, y);
        y += 8;
      };

      const selectedMuniName = muniId === 'cpt' ? 'City of Cape Town' :
                               muniId === 'jhb' ? 'City of Johannesburg' :
                               muniId === 'etu' ? 'eThekwini Metropolitan' :
                               muniId === 'tsh' ? 'City of Tshwane' : 'Nelson Mandela Bay';

      drawField('Enterprise / Trading Name:', businessInfo.name);
      drawField('Reported Operator:', businessInfo.owner || 'Registered Trader');
      drawField('Municipal Region (self-selected):', selectedMuniName);
      drawField('Trading Category (self-selected):', licenceType.toUpperCase());
      drawField('SMME411 Reference:', `CHECKLIST-${bId.toUpperCase().slice(-6)}-${muniId.toUpperCase()}`);
      drawField('Device GPS at Checklist Time:', mappedLocation ? `LAT ${mappedLocation.lat.toFixed(4)}, LNG ${mappedLocation.lng.toFixed(4)}` : 'Not captured');
      drawField('Ward (self-reported):', mappedLocation ? mappedLocation.ward : 'Not set');
      drawField('Checklist Generated:', new Date().toLocaleDateString('en-ZA'));

      try {
        const verifyUrl = `${window.location.origin}/business/${bId}`;
        const qrUrl = await QRCode.toDataURL(verifyUrl, { width: 100, margin: 1 });
        doc.addImage(qrUrl, 'PNG', 150, 72, 35, 35);
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('Scan to View Business Profile', 148, 111);
      } catch (e) {
        console.error('QR Code generation error:', e);
      }

      y = 135;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('DISCLAIMER', 15, y);
      doc.line(15, y + 3, 195, y + 3);
      y += 11;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);

      const p1 = "This document summarises a self-reported readiness checklist completed by the trader named above on SMME411. It is not an official municipal trading permit, has not been issued by any municipality, and was not inspected by any municipal official or accredited agent.";
      const splitP1 = doc.splitTextToSize(p1, 180);
      doc.text(splitP1, 15, y);
      y += 24;

      const p2 = "This checklist does not grant a legal right to trade and provides no protection from municipal enforcement, zoning fines, or confiscation. To trade legally, apply for an informal trading permit directly with your local municipality.";
      const splitP2 = doc.splitTextToSize(p2, 180);
      doc.text(splitP2, 15, y);
      y += 24;

      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7.5);
      doc.text(`SMME411 Reference: CHECKLIST-${bId.toUpperCase().slice(-8)}`, 15, 274);
      doc.text('Generated by SMME411. Not affiliated with, issued by, or verified against any South African municipality.', 15, 279);

      doc.save(`SMME411-Trading-Checklist-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Failed to generate Trading Readiness Checklist PDF:', err);
    }
  };

  const handlePrintCor143 = async () => {
    try {
      const bId = businessInfo.id || 'b-gugulethu-trader';
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Borders
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.8);
      doc.rect(8, 8, 194, 281);

      // Header block
      doc.setFillColor(30, 41, 59);
      doc.rect(12, 12, 186, 36, 'F');

      // Title Text -- this is a summary generated by SMME411 from
      // self-reported / format-verified data, not an official CIPC
      // document. It used to be titled and branded as if issued by the
      // Companies and Intellectual Property Commission itself, with a fake
      // "CIPC OFFICIAL SEAL" and a "Registrar of Companies" signature block
      // -- effectively impersonating a real government certificate for a
      // registration that was, at best, only format-validated locally.
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('SMME411 COMPLIANCE SUMMARY', 20, 24);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text('NOT AN OFFICIAL CIPC DOCUMENT', 20, 31);
      doc.text('Self-Reported Registration Details', 20, 37);

      // Main certificate content
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('ENTERPRISE INFORMATION', 15, 65);

      doc.setDrawColor(226, 232, 240);
      doc.line(15, 68, 195, 68);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      
      let y = 76;
      const drawField = (label: string, value: string) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 15, y);
        doc.setFont('helvetica', 'normal');
        doc.text(value, 65, y);
        y += 8;
      };

      drawField('Enterprise Name:', `${businessInfo.name} (Pty) Ltd`);
      drawField('Registration Number:', businessInfo.cipcNumber || 'Not on file');
      drawField('Enterprise Type:', 'Private Company (Pty) Ltd');
      drawField('Summary Generated:', new Date().toLocaleDateString('en-ZA'));
      drawField('Country of Origin:', 'Republic of South Africa');
      drawField('Director & Shareholder:', businessInfo.owner || 'Registered Trader');
      drawField('SARS Tax Status:', businessInfo.sarsNumber ? `On file (${businessInfo.sarsNumber})` : 'Not on file');

      // Dynamic QR Code block
      try {
        const verifyUrl = `${window.location.origin}/business/${bId}`;
        const qrUrl = await QRCode.toDataURL(verifyUrl, { width: 100, margin: 1 });
        doc.addImage(qrUrl, 'PNG', 150, 72, 35, 35);
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('Scan to Verify Status', 150, 111);
      } catch (e) {
        console.error('QR Code generation error:', e);
      }

      // Disclaimer -- this used to read as an "OFFICIAL DECLARATION OF
      // INCORPORATION" falsely claiming Home Affairs pre-verification and
      // real-time CIPC synchronisation, backed by a fake vector "CIPC
      // OFFICIAL SEAL" and "Registrar of Companies" signature line. None of
      // that is true: at most, the registration number above passed local
      // format validation (see ComplianceTracker's CIPC form). This is a
      // summary of what's on file with SMME411, not a substitute for
      // checking the enterprise's actual status at bizportal.gov.za.
      y = 135;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('DISCLAIMER', 15, y);
      doc.line(15, y + 3, 195, y + 3);
      y += 11;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);

      const p1 = "This is a summary of the registration details this enterprise has recorded on SMME411, generated by SMME411 -- it is not an official CIPC certificate and was not issued by the Companies and Intellectual Property Commission.";
      const splitP1 = doc.splitTextToSize(p1, 180);
      doc.text(splitP1, 15, y);
      y += 24;

      const p2 = "The registration number above has only been checked for correct format on this deployment; it has not been cross-checked against the live CIPC registry. Verify the enterprise's actual registration status directly at bizportal.gov.za.";
      const splitP2 = doc.splitTextToSize(p2, 180);
      doc.text(splitP2, 15, y);
      y += 24;

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7.5);
      doc.text(`SMME411 Reference: SUMMARY-${bId.toUpperCase().slice(-8)}`, 15, 274);
      doc.text('Generated by SMME411. Not affiliated with or issued by the CIPC.', 15, 279);

      doc.save(`SMME411-Compliance-Summary-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Failed to generate COR14.3 PDF:', err);
    }
  };

  const handlePrintAffidavit = async () => {
    try {
      const bId = businessInfo.id || 'b-gugulethu-trader';
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Borders
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.8);
      doc.rect(8, 8, 194, 281);

      // Header block
      doc.setFillColor(15, 23, 42);
      doc.rect(12, 12, 186, 32, 'F');

      // Title Text -- this used to hardcode "4. The enterprise qualifies as
      // a Level 1 B-BBEE contributor on the basis of 100% Black Ownership"
      // as a pre-filled sworn declaration for every business regardless of
      // its actual ownership, and claimed the owner's ID number was
      // "Pre-verified with DHA via SMME411" (never true -- SMME411 has no
      // DHA integration). Presenting this as an already-true "SWORN
      // AFFIDAVIT" ready to print and sign risked the owner submitting a
      // false B-BBEE ownership declaration without ever having stated it
      // themselves. This is now an explicit unofficial DRAFT with the
      // ownership/identity fields left for the owner to fill in themselves
      // before it means anything.
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('DRAFT AFFIDAVIT - B-BBEE EXEMPTED MICRO ENTERPRISE', 20, 24);
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.text('UNOFFICIAL DRAFT -- REVIEW EVERY DECLARATION BEFORE SIGNING', 20, 31);
      doc.text('Not valid until signed before a Commissioner of Oaths', 20, 37);

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);

      let y = 58;
      doc.text('I, the undersigned,', 15, y);
      y += 8;

      const drawField = (label: string, value: string) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text(label, 15, y);
        doc.setFont('helvetica', 'normal');
        doc.text(value, 65, y);
        y += 7;
      };

      drawField('Full Name & Surname:', businessInfo.owner || 'Registered Trader');
      drawField('Identity Number:', '_________________________ (complete before signing)');
      drawField('Physical Address:', businessInfo.location || '_________________________');

      y += 3;
      doc.setFont('helvetica', 'bold');
      doc.text('Would declare under oath as follows (review and edit before signing):', 15, y);
      y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);

      const items = [
        `1. The contents of this statement are to the best of my knowledge a true and accurate reflection of the facts.`,
        `2. I am a member / director / owner of the following enterprise and am duly authorized to act on its behalf:`,
        `   • Enterprise Name: ${businessInfo.name} (Pty) Ltd`,
        `   • Registration Number: ${businessInfo.cipcNumber || 'Not on file'}`,
        `   • Physical Address: ${businessInfo.location}`,
        `3. The annual total revenue of the enterprise was less than or equal to R10,000,000.00 (Ten Million Rands). [Confirm against your own records -- this is not independently audited by SMME411.]`,
        `4. The enterprise's B-BBEE ownership level is: _________________________ [State actual ownership -- do not sign unless this reflects reality].`,
        `5. I understand that false declarations constitute a criminal offense punishable in terms of Section 9 of the Justices of the Peace and Commissioners of Oaths Act.`
      ];

      items.forEach(item => {
        const lines = doc.splitTextToSize(item, 178);
        doc.text(lines, 15, y);
        y += (lines.length * 4.5) + 2.5;
      });

      y += 2;
      doc.setDrawColor(203, 213, 225);
      doc.line(15, y, 195, y);
      y += 8;

      // Signatures
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('DEPONENT SIGNATURE', 15, y);
      doc.text('COMMISSIONER OF OATHS STAMP', 110, y);
      y += 18;

      doc.setLineWidth(0.3);
      doc.line(15, y, 85, y);
      doc.line(110, y, 185, y);
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text('Deponent (Digital Verification Stamp)', 15, y);
      doc.text('Commissioner of Oaths Signature & Seal', 110, y);
      
      y += 4;
      doc.setTextColor(100, 116, 139);
      doc.text(`Signed at: ${businessInfo.location.split(',')[0] || 'Cape Town'}`, 15, y);
      doc.text(`Designation: Practitioner / Ward Officer`, 110, y);

      y += 4;
      doc.text(`Date of Signature: ${new Date().toLocaleDateString('en-ZA')}`, 15, y);
      doc.text(`Official Stamp Date: ${new Date().toLocaleDateString('en-ZA')}`, 110, y);

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7.5);
      doc.text(`SMME411 Reference: DRAFT-${bId.toUpperCase().slice(-8)}`, 15, 274);
      doc.text('Unofficial draft generated by SMME411. Has no legal effect until reviewed, corrected, and signed before a Commissioner of Oaths.', 15, 279);

      doc.save(`B-BBEE-Affidavit-DRAFT-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Failed to generate Affidavit PDF:', err);
    }
  };

  const loadCertData = async () => {
    setLoadingReadiness(true);
    try {
      const bId = businessInfo.id || 'b-gugulethu-trader';
      const readData = await certificateEngine.getCertificationReadiness(bId);
      setReadiness(readData);
      
      const { data } = await supabase
        .from('certifications')
        .select('*')
        .eq('business_id', bId)
        .eq('status', 'active');
      if (data && data.length > 0) {
        // Find highest level active certificate
        setActiveCertificate(data[data.length - 1]);
      } else {
        setActiveCertificate(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingReadiness(false);
    }
  };

  useEffect(() => {
    loadCertData();

    const verifySovereignty = async () => {
      try {
        const ds = new DataSovereignty();
        const res = await ds.verifyRegion();
        setSovereigntyStatus(res);
      } catch (err) {
        console.warn('Sovereignty verification failed:', err);
      }
    };
    verifySovereignty();

    window.addEventListener('db_updated', loadCertData);
    return () => {
      window.removeEventListener('db_updated', loadCertData);
    };
  }, [businessInfo.id, activeSubTab]);

  const handlePurchase = async (level: CertificationLevel) => {
    setPurchaseLoading(level);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      // The backend resolves the caller's own business from their auth
      // token -- businessInfo.id is only used for the pre-flight readiness
      // display, never trusted for the actual issuance/payment.
      const res = await certificationRevenue.processCertificatePurchase(level);
      if (!res.success) {
        setErrorMessage(res.message || 'Upgrade failed. Please make sure requirements are checked.');
        return;
      }

      if (res.redirectUrl) {
        // Paid tier: hand off to the real Payfast payment page. The
        // certificate is only actually issued once Payfast's signed ITN
        // webhook confirms payment -- nothing is granted here yet.
        const ALLOWED_HOSTS = ['payfast.co.za'];
        const isSafeExternalUrl = (url: string, allowedHosts: string[]): boolean => {
          if (!url) return false;
          try {
            const parsed = new URL(String(url).replace(/[\t\n\r]/g, ''));
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
            return allowedHosts.some(function (h) {
              return parsed.hostname === h || parsed.hostname.endsWith('.' + h);
            });
          } catch (e) { return false; }
        };
        if (!isSafeExternalUrl(res.redirectUrl, ALLOWED_HOSTS)) {
          setErrorMessage('Received an invalid payment redirect address.');
          return;
        }
        window.location.href = res.redirectUrl;
        return;
      }

      setSuccessMessage(`Congratulations! Successfully upgraded to SMME411 ${level.toUpperCase()} Business Certification.`);
      await loadCertData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Transaction could not be completed.');
    } finally {
      setPurchaseLoading(null);
    }
  };

  // NOTE: this used to let a trader click a lock icon and self-certify any
  // requirement (including "Trust Score > 800") via a direct, unauthenticated
  // Supabase upsert into certification_requirements -- CertificateEngine no
  // longer even reads that table, but the write itself was the exploit, so
  // the toggle has been removed entirely. Requirements can only become "met"
  // through real actions elsewhere in the app (registering, verifying a bank
  // account, building trust score, etc).

  // CIPC/SARS form state -- SMME411 has no real CIPC/SARS filing
  // integration (no government API access), so this can only ever verify
  // the format of a registration number the owner already has (from
  // actually registering at CIPC BizPortal / SARS eFiling themselves), the
  // same real backend endpoint (/verification/verify/manual) the
  // onboarding wizard's passport step already uses.
  const [cipcForm, setCipcForm] = useState({
    registrationNumber: '',
    sarsTaxNumber: '',
  });
  const [isSubmitCipc, setIsSubmitCipc] = useState(false);
  const [cipcVerifyResult, setCipcVerifyResult] = useState<{ success: boolean; message: string; simulated?: boolean } | null>(null);

  // Bank Form State -- verifies a real account number the owner already
  // has via /verification/verify/bank; no account number is invented here.
  const [bankForm, setBankForm] = useState({
    bankName: '',
    accountNumber: '',
  });
  const [isSubmitBank, setIsSubmitBank] = useState(false);
  const [bankVerifyResult, setBankVerifyResult] = useState<{ success: boolean; message: string } | null>(null);

  // SLA Form State
  const [slaForm, setSlaForm] = useState({
    partnerName: 'Komani FMCG Cape Logistics',
    type: 'Bulk Supply' as 'Delivery' | 'Bulk Supply' | 'Store Rental',
    slaParameters: '98% on-time logistics; bulk rate fixed at 15% discount for 6 months.',
  });

  const handleCIPCSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const businessId = businessInfo.id;
    if (!businessId || !cipcForm.registrationNumber.trim()) return;

    setIsSubmitCipc(true);
    setCipcVerifyResult(null);
    try {
      const cipcRes = await api.post<any>('/verification/verify/manual', {
        businessId,
        type: 'CIPC',
        value: cipcForm.registrationNumber.trim()
      });

      let sarsRes: any = null;
      if (cipcForm.sarsTaxNumber.trim()) {
        sarsRes = await api.post<any>('/verification/verify/manual', {
          businessId,
          type: 'SARS',
          value: cipcForm.sarsTaxNumber.trim()
        });
      }

      const simulated = Boolean(
        cipcRes?.auditLogs?.some((l: string) => l.includes('SIMULATION MODE')) ||
        sarsRes?.auditLogs?.some((l: string) => l.includes('SIMULATION MODE'))
      );

      if (cipcRes?.success) {
        const realNewScore = (sarsRes?.success ? sarsRes.pointsResult?.newScore : undefined) ?? cipcRes.pointsResult?.newScore;
        onCIPCRegister(
          cipcForm.registrationNumber.trim(),
          sarsRes?.success ? cipcForm.sarsTaxNumber.trim() : undefined,
          undefined,
          undefined,
          typeof realNewScore === 'number' ? realNewScore : undefined,
          simulated
        );
        setCipcVerifyResult({
          success: true,
          simulated,
          message: simulated
            ? 'Registration number format verified and recorded. No live CIPC registry is connected on this deployment, so this confirms format only, not your actual live registration status.'
            : 'Registration number verified and recorded.'
        });
      } else {
        setCipcVerifyResult({ success: false, message: cipcRes?.error || 'Verification failed.' });
      }
    } catch (err: any) {
      setCipcVerifyResult({ success: false, message: err?.message || 'Could not reach the verification service.' });
    } finally {
      setIsSubmitCipc(false);
    }
  };

  const handleBankSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const businessId = businessInfo.id;
    if (!businessId || !bankForm.bankName.trim() || !bankForm.accountNumber.trim()) return;

    setIsSubmitBank(true);
    setBankVerifyResult(null);
    try {
      const res = await api.post<any>('/verification/verify/bank', {
        businessId,
        bankName: bankForm.bankName.trim(),
        accountNumber: bankForm.accountNumber.trim()
      });

      if (res?.success) {
        const realNewScore = res.pointsResult?.newScore;
        onBankAccountOpen(
          bankForm.bankName.trim(),
          bankForm.accountNumber.trim(),
          typeof realNewScore === 'number' ? realNewScore : undefined
        );
        setBankVerifyResult({ success: true, message: res?.message || 'Bank account recorded.' });
      } else {
        setBankVerifyResult({ success: false, message: res?.error || 'Verification failed.' });
      }
    } catch (err: any) {
      setBankVerifyResult({ success: false, message: err?.message || 'Could not reach the verification service.' });
    } finally {
      setIsSubmitBank(false);
    }
  };

  const handleSLASubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slaForm.partnerName.trim() || !slaForm.slaParameters.trim()) return;

    onSaveSLA({
      id: `sla-${Date.now()}`,
      partnerName: slaForm.partnerName,
      type: slaForm.type,
      slaParameters: slaForm.slaParameters,
      status: 'active',
      lastAuditTime: new Date().toLocaleDateString()
    });

    setSlaForm({
      partnerName: '',
      type: 'Bulk Supply',
      slaParameters: ''
    });
  };

  return (
    <Card radius="2xl" padding="none" className="shadow-xl" id="compliance-workspace-root">

      {/* SIDEBAR TABS */}
      <div className="bg-slate-950/80 border-b border-sidebar-border border-slate-800 px-5 py-3 flex gap-1.5 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab('effortless')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'effortless'
              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-100 bg-indigo-500/5'
          }`}
        >
          <Sparkles className="w-4 h-4 text-indigo-400" />
          Smart Compliance Hub
        </button>

        <button
          onClick={() => setActiveSubTab('cipc')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'cipc'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          1. Shop Registration (CIPC)
        </button>

        <button
          onClick={() => setActiveSubTab('banking')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'banking'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Landmark className="w-4 h-4" />
          2. Bank Account Opening
        </button>

        <button
          onClick={() => setActiveSubTab('permit')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'permit'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          3. Town Trading License
        </button>

        <button
          onClick={() => setActiveSubTab('sla')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'sla'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Clipboard className="w-4 h-4" />
          4. Supplier Agreements (SLA)
        </button>

        <button
          id="tab-btn-certifications"
          onClick={() => setActiveSubTab('certification')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'certification'
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Award className="w-4 h-4 text-purple-400" />
          5. SMME411 Certification
        </button>

        <button
          id="tab-btn-beneficial-ownership"
          onClick={() => setActiveSubTab('beneficial_ownership')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'beneficial_ownership'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          6. Beneficial Ownership
        </button>
      </div>

      <div className="p-6">
        
        {/* SMART EFFORTLESS COMPLIANCE HUB */}
        {activeSubTab === 'effortless' && (
          <EffortlessCompliance 
            businessInfo={businessInfo}
            businessTier={businessTier}
            onCIPCRegister={onCIPCRegister}
          />
        )}
        
        {/* SUBTAB 1: CIPC REGISTER */}
        {activeSubTab === 'cipc' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">CIPC Company Registration</h3>
                <p className="text-xxs text-slate-400">Register manually at BizPortal, then record your real numbers here</p>
              </div>

              {businessInfo.registered ? (
                <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Formally Registered: {businessInfo.cipcNumber}
                </div>
              ) : (
                <div className="bg-amber-500/15 text-amber-500 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Currently Informal Trader (Action Required)
                </div>
              )}
            </div>

            {businessInfo.registered ? (
              <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
                <span className="text-xs font-bold text-slate-200 block">Registration Details On File</span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xxs bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-slate-500 uppercase block">Registered Title</span>
                    <strong className="text-slate-100">{businessInfo.name} (Pty) Ltd</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block">CIPC Number</span>
                    <strong className="text-blue-400 font-mono">{businessInfo.cipcNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block">BBBEE Rating</span>
                    <strong className="text-emerald-400">{businessInfo.beeLevel}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block">Director Name</span>
                    <strong className="text-slate-100">{businessInfo.owner}</strong>
                  </div>
                  {businessInfo.sarsNumber && (
                    <div>
                      <span className="text-slate-500 uppercase block">SARS Income Tax No</span>
                      <strong className="text-indigo-400 font-mono">{businessInfo.sarsNumber}</strong>
                    </div>
                  )}
                  {businessInfo.uifNumber && (
                    <div>
                      <span className="text-slate-500 uppercase block">UIF Reference Number</span>
                      <strong className="text-pink-400 font-mono">{businessInfo.uifNumber}</strong>
                    </div>
                  )}
                  {businessInfo.coidaNumber && (
                    <div>
                      <span className="text-slate-500 uppercase block">COIDA Work Cover Status</span>
                      <strong className="text-amber-400 font-mono">ACTIVE ({businessInfo.coidaNumber})</strong>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handlePrintCor143}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Compliance Summary
                  </button>
                  <button
                    onClick={handlePrintAffidavit}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print B-BBEE Affidavit (Draft)
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-950 rounded-xl p-5 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold text-slate-200">How To Register: Do It Yourself At BizPortal (Free)</span>
                    <a
                      href="https://www.bizportal.gov.za"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-400 border border-blue-900/50 bg-blue-950/20 rounded-lg px-2.5 py-1 hover:text-blue-300"
                    >
                      Open bizportal.gov.za <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    SMME411 has no live connection to CIPC or SARS -- it can't file your registration for you. BizPortal is the real, official, free government portal for registering a company. Complete these steps there yourself, then come back and enter your numbers below.
                  </p>
                  <ol className="space-y-2 text-[11px] text-slate-300">
                    <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">1.</span> Create a free BizPortal account using your RSA ID number and a valid email/cellphone.</li>
                    <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">2.</span> Choose "Register a Company" and reserve a company name (or register with your ID number as the name, which is free and instant).</li>
                    <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">3.</span> Complete the CoR14.1 incorporation form and pay the CIPC fee (card or EFT, paid directly to CIPC via BizPortal -- SMME411 never handles this payment).</li>
                    <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">4.</span> Download your CoR14.3 registration certificate once CIPC issues it -- this has your real registration number (e.g. K2026/194828/07).</li>
                    <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">5.</span> Optional but recommended: register for SARS eFiling at efiling.sars.gov.za to get your 10-digit income tax reference number.</li>
                    <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">6.</span> Enter your real CIPC number (and SARS number, if you have one) in the form below. We check the format and save them to your profile.</li>
                  </ol>
                </div>

                <form onSubmit={handleCIPCSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
                  <div className="md:col-span-2 border-b border-slate-800 pb-2 space-y-1">
                    <span className="text-xs font-bold text-slate-300">Record Your Real CIPC / SARS Numbers</span>
                    <p className="text-[10px] text-slate-500">
                      Already registered at{' '}
                      <a href="https://www.bizportal.gov.za" target="_blank" rel="noreferrer" className="text-blue-400 underline">bizportal.gov.za</a>?{' '}
                      Enter your real numbers below -- we verify the format and add them to your profile.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xxs text-slate-400 mb-1">CIPC Registration Number</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. K2026/194828/07"
                      value={cipcForm.registrationNumber}
                      onChange={e => setCipcForm({...cipcForm, registrationNumber: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xxs text-slate-400 mb-1">SARS Tax Reference Number (optional)</label>
                    <input
                      type="text"
                      placeholder="10-digit tax reference number"
                      value={cipcForm.sarsTaxNumber}
                      onChange={e => setCipcForm({...cipcForm, sarsTaxNumber: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
                    />
                  </div>

                  {cipcVerifyResult && (
                    <div className={`md:col-span-2 rounded-lg px-3 py-2 text-[11px] ${cipcVerifyResult.success ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border border-red-500/30 text-red-300'}`}>
                      {cipcVerifyResult.message}
                    </div>
                  )}

                  <div className="md:col-span-2 pt-2 border-t border-slate-900 flex justify-between items-center">
                    <span className="text-[10px] text-slate-500">Format validation only -- no live CIPC/SARS registry is connected on this deployment.</span>
                    <button
                      type="submit"
                      disabled={isSubmitCipc}
                      className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95 disabled:bg-slate-800"
                    >
                      {isSubmitCipc ? 'Verifying...' : 'Verify & Save'} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* POPIA Data Sovereignty Check */}
            <div id="popia-sovereignty-audit-card" className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-400 animate-pulse" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-200 font-sans">POPIA Data Sovereignty Audit</h4>
                    <p className="text-[10px] text-slate-400 font-mono">South African Protection of Personal Information Act Compliance</p>
                  </div>
                </div>
                {sovereigntyStatus?.compliant ? (
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">
                    Compliant (af-south-1)
                  </span>
                ) : (
                  <span className="bg-rose-500/10 text-rose-400 border border-rose-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">
                    Non-Compliant ({sovereigntyStatus?.currentRegion || 'us-east-1'})
                  </span>
                )}
              </div>
              
              <p className="text-xxs text-slate-400 leading-relaxed">
                POPIA Section 72 regulates the transfer of personal information outside of South Africa.
                Hosting customer directories or transaction ledger records in US or EU data centres (such as <code className="text-slate-300 bg-slate-900 px-1 py-0.5 rounded font-mono">us-east-1</code>) without explicitly documented cross-border authorization exposes businesses to legal liabilities.
              </p>

              <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xxs">
                <div className="space-y-2">
                  <div>
                    <span className="text-slate-500 uppercase block font-mono text-[8px]">Current Database Region</span>
                    <strong className="text-slate-200 font-mono text-xs">{sovereigntyStatus?.currentRegion || 'us-east-1 (N. Virginia)'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block font-mono text-[8px]">Sovereignty Standing</span>
                    <strong className={sovereigntyStatus?.compliant ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                      {sovereigntyStatus?.compliant 
                        ? "Hosting conforms to localized data data-retention legal mandates (Cape Town af-south-1)." 
                        : "WARNING: Cross-border hosting detected. POPIA requires database migration to Cape Town."}
                    </strong>
                  </div>
                </div>
                {!sovereigntyStatus?.compliant && (
                  <button
                    type="button"
                    onClick={() => {
                      alert('To resolve POPIA Non-Compliance:\n\n1. Provision a new Supabase project in region Cape Town (af-south-1).\n2. Backup and restore your database schema and data.\n3. Update your project configuration with the Cape Town project URL and credentials.');
                    }}
                    className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 px-3 py-1.5 rounded-lg text-xxs font-bold transition-all active:scale-95 whitespace-nowrap"
                  >
                    Resolve Non-Compliance
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 2: BANKING APPLICATION */}
        {activeSubTab === 'banking' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">Commercial SMME Banking Wizard</h3>
                <p className="text-xxs text-slate-400">Open professional zero-monthly-fee enterprise commerce accounts</p>
              </div>

              {businessInfo.bankAccountOpened ? (
                <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5" />
                  Account Active: {businessInfo.bankAccountNumber}
                </div>
              ) : (
                <div className="bg-amber-500/15 text-amber-500 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  No Professional Bank account (Action Required)
                </div>
              )}
            </div>

            {businessInfo.bankAccountOpened ? (
              <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
                <span className="text-xs font-bold text-slate-200 block">Linked Commercial Bank Account</span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xxs bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                  <div>
                    <span className="text-slate-500 uppercase block">Institution</span>
                    <strong className="text-slate-100">{businessInfo.bankName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block">Account Number</span>
                    <strong className="text-blue-400 font-mono">{businessInfo.bankAccountNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block">Account Status</span>
                    <strong className="text-slate-100">Format Verified & Recorded</strong>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBankSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
                <div className="md:col-span-2 border-b border-slate-800 pb-2 space-y-1">
                  <span className="text-xs font-bold text-slate-300">Record Your Real Business Bank Account</span>
                  <p className="text-[10px] text-slate-500">
                    SMME411 doesn't open bank accounts -- open one with your bank of choice, then enter its real details below. We verify the format and add it to your profile.
                  </p>
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Bank Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Standard Bank"
                    value={bankForm.bankName}
                    onChange={e => setBankForm({...bankForm, bankName: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Account Number</label>
                  <input
                    type="text"
                    required
                    placeholder="Your real account number"
                    value={bankForm.accountNumber}
                    onChange={e => setBankForm({...bankForm, accountNumber: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>

                {bankVerifyResult && (
                  <div className={`md:col-span-2 rounded-lg px-3 py-2 text-[11px] ${bankVerifyResult.success ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border border-red-500/30 text-red-300'}`}>
                    {bankVerifyResult.message}
                  </div>
                )}

                <div className="md:col-span-2 pt-2 border-t border-slate-900 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">Format validation only -- no live bank verification is connected on this deployment.</span>
                  <button
                    type="submit"
                    disabled={isSubmitBank}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95 disabled:bg-slate-800"
                  >
                    {isSubmitBank ? (
                      <span className="flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying...
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        Verify & Save <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* SUBTAB 3: MUNICIPAL PERMIT -- this whole checklist is
            self-reported (the owner's own GPS location, their own
            document checkboxes, a sandboxed fee step) with no real
            municipal backend integration anywhere in this codebase. It
            used to set businessInfo.permitStatus: 'approved' and bump the
            real trust score shown everywhere else in the app -- that
            value is also read as a real compliance signal by
            CertificateEngine, ApplicationProcessor, FundingPassport,
            TransformationDashboard and EffortlessCompliance, so this was
            silently unlocking certificate eligibility and funding-score
            boosts too. Completion is now tracked purely in this
            component's own local wizard state (checklistComplete),
            never in businessInfo, and HomePortal's onApplyPermit sets
            permitStatus to 'pending' (self-reported, not verified)
            rather than 'approved'. */}
        {activeSubTab === 'permit' && (
          <div className="space-y-6">
            <RealMunicipalLicenceApplication businessId={businessInfo.id} />

            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">Informal Trading Readiness Checklist</h3>
                <p className="text-xxs text-slate-400">A self-reported checklist to help you prepare for municipal bylaw compliance -- not an official permit</p>
              </div>

              {checklistComplete ? (
                <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Checklist Complete (Self-Reported)
                </div>
              ) : (wizardStep > 1 || captainInspection.requested) ? (
                <div className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Checklist In Progress (Step {wizardStep}/4)
                </div>
              ) : (
                <div className="bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Checklist: Not Started
                </div>
              )}
            </div>

            {!checklistComplete ? (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden">
                {/* Wizard Header Progress Bar */}
                <div className="bg-slate-900/60 border-b border-slate-800 px-5 py-4">
                  <div className="flex items-center justify-between text-xxs font-mono text-slate-400 mb-2">
                    <span>PROGRESS TIMELINE</span>
                    <span className="text-indigo-400 font-bold">STAGE {wizardStep} of 4</span>
                  </div>
                  <div className="relative w-full h-1.5 bg-slate-950 rounded-full overflow-hidden flex">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-300"
                      style={{ width: `${(wizardStep / 4) * 100}%` }}
                    ></div>
                  </div>
                  
                  {/* Step labels */}
                  <div className="grid grid-cols-4 gap-1 text-center mt-3 text-[10px] font-mono">
                    <span className={`${wizardStep >= 1 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>1. Setup & Docs</span>
                    <span className={`${wizardStep >= 2 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>2. GPS Geotag</span>
                    <span className={`${wizardStep >= 3 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>3. Ward Check</span>
                    <span className={`${wizardStep >= 4 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>4. Bylaw Fee</span>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* STEP 1: License Type & Documents */}
                  {wizardStep === 1 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xxs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Target Municipality Metro</label>
                          <select
                            value={muniId}
                            onChange={(e) => setMuniId(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="cpt">🏛️ City of Cape Town (Western Cape)</option>
                            <option value="jhb">🏛️ City of Johannesburg (Gauteng)</option>
                            <option value="etu">🏛️ eThekwini Municipality (KwaZulu-Natal)</option>
                            <option value="tsh">🏛️ City of Tshwane (Gauteng)</option>
                            <option value="nmb">🏛️ Nelson Mandela Bay Metro (Eastern Cape)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xxs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Permit License Category</label>
                          <select
                            value={licenceType}
                            onChange={(e) => setLicenceType(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="informal">📦 Informal Street Trading Permit</option>
                            <option value="food">🍲 Certificate of Food Handling Acceptability</option>
                            <option value="zoning">🏠 Spatial Zoning Bylaw Consent Use</option>
                            <option value="general">💼 General Ward operating License</option>
                          </select>
                        </div>
                      </div>

                      <div className="border border-slate-800 bg-slate-900/40 rounded-xl p-4.5 space-y-3.5">
                        <span className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider block">Self-Reported Document Checklist (no file is actually uploaded)</span>

                        {/* CIPC registration proof */}
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <FileCheck className={`w-4 h-4 ${uploadedDocs.cipc ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <div>
                              <span className="text-slate-200 font-medium block">CIPC COR14.3 Registry Copy</span>
                              <span className="text-[10px] text-slate-500 font-mono block">Self-confirm you have this on hand</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setUploadedDocs(prev => ({ ...prev, cipc: !prev.cipc }))}
                            className={`px-2.5 py-1 rounded font-mono text-[9px] font-bold border transition-colors ${
                              uploadedDocs.cipc
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {uploadedDocs.cipc ? 'Confirmed ✓' : 'Confirm I Have This'}
                          </button>
                        </div>

                        {/* ID Document proof */}
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <Users className={`w-4 h-4 ${uploadedDocs.identity ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <div>
                              <span className="text-slate-200 font-medium block">Owner RSA Smart ID / Passport</span>
                              <span className="text-[10px] text-slate-500 font-mono block">Self-reported -- not checked against Home Affairs</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setUploadedDocs(prev => ({ ...prev, identity: !prev.identity }))}
                            className={`px-2.5 py-1 rounded font-mono text-[9px] font-bold border transition-colors ${
                              uploadedDocs.identity
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {uploadedDocs.identity ? 'Confirmed ✓' : 'Confirm I Have This'}
                          </button>
                        </div>

                        {/* Proof of address */}
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Landmark className={`w-4 h-4 ${uploadedDocs.address ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <div>
                              <span className="text-slate-200 font-medium block">Proof of Township Address / Ward Affidavit</span>
                              <span className="text-[10px] text-slate-500 font-mono block">Self-confirm you have this on hand</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setUploadedDocs(prev => ({ ...prev, address: !prev.address }))}
                            className={`px-2.5 py-1 rounded font-mono text-[9px] font-bold border transition-colors ${
                              uploadedDocs.address 
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' 
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {uploadedDocs.address ? 'Confirmed ✓' : 'Confirm I Have This'}
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          disabled={!uploadedDocs.cipc || !uploadedDocs.identity || !uploadedDocs.address}
                          onClick={() => setWizardStep(2)}
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          Continue to GPS Geotagging
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: GPS Spatial Geotagging */}
                  {wizardStep === 2 && (
                    <div className="space-y-4">
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-center space-y-4">
                        <div className="mx-auto w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                          <Landmark className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-slate-200 font-extrabold text-xs">Spatial Coordinate Mapping Check</h4>
                          <p className="text-xxs text-slate-400 max-w-md mx-auto leading-relaxed">
                            Informal operating permits are strictly linked to the physical GPS coordinates of your trading container. This prevents dual registrations and builds spatial integrity for local council databases.
                          </p>
                        </div>

                        {mappedLocation ? (
                          <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl max-w-sm mx-auto font-mono text-[11px] text-left space-y-2">
                            <div className="flex justify-between">
                              <span className="text-slate-500">LATITUDE:</span>
                              <span className="text-emerald-400 font-semibold">{mappedLocation.lat.toFixed(6)} S</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">LONGITUDE:</span>
                              <span className="text-emerald-400 font-semibold">{mappedLocation.lng.toFixed(6)} E</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-900 pt-2">
                              <span className="text-slate-500">WARD (SELF-REPORTED):</span>
                              <span className="text-indigo-400 font-bold">{mappedLocation.ward}</span>
                            </div>
                            <span className="text-[9px] text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded block text-center font-sans mt-2 font-bold">
                              ✓ Real device location captured
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setGeoLoading(true);
                              const wardNames: Record<string, string> = { cpt: 'Cape Town Ward (self-reported)', jhb: 'Johannesburg Ward (self-reported)', etu: 'eThekwini Ward (self-reported)', tsh: 'Tshwane Ward (self-reported)', nmb: 'Nelson Mandela Bay Ward (self-reported)' };
                              setGeoError(null);
                              if (typeof navigator === 'undefined' || !navigator.geolocation) {
                                setGeoLoading(false);
                                setGeoError('Your browser or device does not support location services.');
                                return;
                              }
                              navigator.geolocation.getCurrentPosition(
                                (position) => {
                                  setMappedLocation({
                                    lat: position.coords.latitude,
                                    lng: position.coords.longitude,
                                    ward: wardNames[muniId] || 'Local Township Ward (self-reported)'
                                  });
                                  setGeoLoading(false);
                                },
                                (geoErr) => {
                                  setGeoLoading(false);
                                  setGeoError(`Could not get your real location: ${geoErr.message}. Please allow location access and try again.`);
                                },
                                { enableHighAccuracy: true, timeout: 10000 }
                              );
                            }}
                            className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            {geoLoading ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                Requesting Device Location...
                              </>
                            ) : (
                              <>
                                <Landmark className="w-4 h-4 text-white" />
                                Capture Real GPS Coordinates
                              </>
                            )}
                          </button>
                        )}

                        {geoError && (
                          <p className="text-rose-400 text-[10px] font-mono max-w-sm mx-auto">{geoError}</p>
                        )}
                      </div>

                      <div className="flex justify-between pt-2">
                        <button
                          onClick={() => setWizardStep(1)}
                          className="px-4 py-2 border border-slate-800 text-slate-300 font-mono text-xs rounded-xl hover:bg-slate-900 transition-colors"
                        >
                          Back to Docs
                        </button>
                        <button
                          disabled={!mappedLocation}
                          onClick={() => setWizardStep(3)}
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          Continue to Ward Captain Inspection
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Ward Captain Safety Inspection */}
                  {wizardStep === 3 && (
                    <div className="space-y-4">
                      <div className="border border-slate-800 rounded-xl bg-slate-900/30 p-5 space-y-4">
                        <div className="flex items-start gap-3">
                          <Users className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <h4 className="text-slate-200 font-extrabold text-xs">Ward Captain Compliance Self-Check (Sandbox)</h4>
                            <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                              No real Zone Captain network is live on this platform yet, so no one will actually visit and inspect your kiosk. This step lets you self-check against the same structural, fire-safety, and hygiene criteria a future in-person inspection would use.
                            </p>
                          </div>
                        </div>

                        {captainInspection.requested ? (
                          <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3.5">
                            <div className="flex items-center justify-between text-xxs font-mono">
                              <span className="text-slate-500">AUDITOR:</span>
                              <span className="text-indigo-400 font-bold">Self-Check (Sandbox) -- no captain has been assigned</span>
                            </div>

                            <div className="space-y-2 border-t border-slate-900 pt-3">
                              <span className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider block">CAPTAIN ON-SITE CHECKLIST:</span>
                              
                              <div className="flex items-center gap-2 text-xs">
                                <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold ${captainInspection.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-600'}`}>✓</span>
                                <span className="text-slate-300">Structural integrity verification (Container/Brick anchoring)</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold ${captainInspection.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-600'}`}>✓</span>
                                <span className="text-slate-300">Basic safety & fire compliance (Standard dry-powder extinguisher present)</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold ${captainInspection.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-600'}`}>✓</span>
                                <span className="text-slate-300">Hygiene & public waste removal plan audit</span>
                              </div>
                            </div>

                            {captainInspection.completed ? (
                              <div className="bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-lg text-xxs text-emerald-400 font-sans">
                                <strong>Self-Check Confirmed (Sandbox):</strong> You've confirmed the structural, fire-safety, and hygiene items above yourself. No real inspection was performed.
                              </div>
                            ) : (
                              <div className="pt-2 flex justify-center">
                                <button
                                  onClick={() => {
                                    setAuditLoading(true);
                                    setTimeout(() => {
                                      setCaptainInspection(prev => ({ ...prev, completed: true }));
                                      setAuditLoading(false);
                                    }, 1500);
                                  }}
                                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                                >
                                  {auditLoading ? (
                                    <span className="flex items-center gap-1">
                                      <RefreshCw className="w-3 animate-spin" />
                                      Completing Inspection Report...
                                    </span>
                                  ) : "Simulate Captain Audit Approval ✓"}
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center pt-2">
                            <button
                              onClick={() => setCaptainInspection(prev => ({ ...prev, requested: true }))}
                              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              Dispatch Ward Captain Compliance Request
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-between pt-2">
                        <button
                          onClick={() => setWizardStep(2)}
                          className="px-4 py-2 border border-slate-800 text-slate-300 font-mono text-xs rounded-xl hover:bg-slate-900 transition-colors"
                        >
                          Back to GPS
                        </button>
                        <button
                          disabled={!captainInspection.completed}
                          onClick={() => setWizardStep(4)}
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          Continue to Fee Payment
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: Municipal Fee & Final Issue */}
                  {wizardStep === 4 && (
                    <div className="space-y-4">
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                        <div className="text-center space-y-1">
                          <h4 className="text-slate-200 font-extrabold text-xs">Sandbox Fee Step (Not a Real Payment)</h4>
                          <p className="text-xxs text-slate-400 max-w-sm mx-auto">
                            No real municipal billing system is connected here yet -- this step only simulates what a bylaw administration fee step might look like.
                          </p>
                        </div>

                        <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl max-w-xs mx-auto font-mono text-xs text-slate-400 space-y-2">
                          <div className="flex justify-between">
                            <span>Licence Type:</span>
                            <span className="text-slate-200 font-semibold">{licenceType.toUpperCase()} PERMIT</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Municipality Region:</span>
                            <span className="text-slate-200 font-semibold">{muniId.toUpperCase()} METRO</span>
                          </div>
                          <div className="flex justify-between border-t border-slate-900 pt-2 text-slate-300 font-bold">
                            <span>Illustrative Fee:</span>
                            <span className="text-emerald-400">R 120.00 ZAR</span>
                          </div>
                        </div>

                        <div className="text-center">
                          {feePaid ? (
                            <span className="text-xxs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full inline-block">
                              ✓ Sandbox Fee Step Marked Complete
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                setPayLoading(true);
                                setTimeout(() => {
                                  setFeePaid(true);
                                  setPayLoading(false);
                                }, 1200);
                              }}
                              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              {payLoading ? (
                                <>
                                  <RefreshCw className="w-4 h-4 animate-spin" />
                                  Marking Sandbox Step Complete...
                                </>
                              ) : "Simulate Fee Payment (Sandbox)"}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between pt-2">
                        <button
                          onClick={() => setWizardStep(3)}
                          className="px-4 py-2 border border-slate-800 text-slate-300 font-mono text-xs rounded-xl hover:bg-slate-900 transition-colors"
                        >
                          Back to Inspection
                        </button>
                        <button
                          disabled={!feePaid}
                          onClick={() => {
                            if (onApplyPermit) {
                              onApplyPermit();
                            }
                          }}
                          className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/15 transition-all"
                        >
                          <Award className="w-4 h-4" />
                          Mark Checklist Complete (Self-Reported)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* SELF-REPORTED CHECKLIST COMPLETE CARD -- this is not a real
                 municipal permit. It used to be titled "SA MUNICIPAL
                 TRADING PERMIT CLEARED" and claim "a perpetual legal
                 right to trade, fully shielded from municipal harassment
                 or confiscation" -- a dangerous claim for an informal
                 trader to rely on, since no real municipal integration
                 exists anywhere in this codebase to back it. */
              <div className="bg-slate-950 border border-emerald-500/25 rounded-2xl p-6 relative overflow-hidden space-y-5">
                <div className="absolute right-4 bottom-4 opacity-[0.03] text-emerald-400 pointer-events-none">
                  <Landmark className="w-48 h-48" />
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl flex items-center justify-center">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">READINESS CHECKLIST COMPLETE (SELF-REPORTED)</span>
                      <h4 className="text-slate-100 font-extrabold text-base">{businessInfo.name}</h4>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-slate-500 font-semibold bg-slate-900 border border-slate-800 px-3 py-1 rounded">
                    REF: SMME411-CHECKLIST-{businessInfo.id?.toUpperCase().slice(-6) || 'TRADER'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-900 pt-5">
                  <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">YOUR CAPTURED COORDINATES</span>
                    <span className="text-[11px] font-mono font-bold text-slate-300 block">
                      {mappedLocation ? `${mappedLocation.lat.toFixed(4)} S, ${mappedLocation.lng.toFixed(4)} E` : 'Not captured'}
                    </span>
                  </div>

                  <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">WARD (SELF-REPORTED)</span>
                    <span className="text-[11px] font-mono font-bold text-slate-300 block">
                      {mappedLocation ? mappedLocation.ward : 'Not set'}
                    </span>
                  </div>

                  <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">CHECKLIST STATUS</span>
                    <span className="text-[11px] font-sans font-bold text-emerald-400 flex items-center gap-1 block">
                      <Check className="w-3.5 h-3.5 stroke-[3px]" />
                      SELF-REPORTED COMPLETE
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl flex items-start gap-3 text-xxs text-slate-400 leading-relaxed font-sans">
                  <Award className="text-amber-400 w-5 h-5 shrink-0" />
                  <div>
                    <strong>Not an official permit:</strong> This checklist is entirely self-reported by you and has not been verified by any municipality. It does not grant a trading permit, a legal right to trade, or any protection from municipal enforcement. Apply for your actual trading permit directly with your local municipality.
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-slate-900 pt-4.5">
                  <button
                    onClick={handlePrintMunicipalPermit}
                    className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-600/10 flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    Download Readiness Checklist Summary PDF
                  </button>
                  <button
                    onClick={() => {
                      setWizardStep(1);
                      setUploadedDocs({ cipc: false, identity: false, address: false });
                      setMappedLocation(null);
                      setCaptainInspection({ requested: false, completed: false });
                      setFeePaid(false);
                    }}
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 font-mono text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Reset Checklist
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUBTAB 4: SLA hub */}
        {activeSubTab === 'sla' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">Service Level Agreement (SLA) Hub</h3>
                <p className="text-xxs text-slate-400">Lock legal binding logistics and supplier parameters</p>
              </div>

              <span className="text-xxs bg-blue-500/10 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full font-semibold">
                SLA Compliance: {contracts.length} active agreements
              </span>
            </div>

            {/* SLA MANAGER CREATE FORM */}
            <form onSubmit={handleSLASubmit} className="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
              <div>
                <label className="block text-xxs text-slate-400 mb-1">Contractor / Wholesaler Name</label>
                <input
                  type="text"
                  required
                  value={slaForm.partnerName}
                  onChange={e => setSlaForm({...slaForm, partnerName: e.target.value})}
                  placeholder="e.g. Kasi Bulk Traders Cape Town"
                  className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xxs text-slate-400 mb-1">Contract SLA Sector</label>
                <select
                  value={slaForm.type}
                  onChange={e => setSlaForm({...slaForm, type: e.target.value as any})}
                  className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                >
                  <option value="Bulk Supply">Bulk supply logistics SLA</option>
                  <option value="Delivery">Joint local freight Delivery SLA</option>
                  <option value="Store Rental">Store asset rent lease SLA</option>
                </select>
              </div>

              <div className="md:col-span-3 flex flex-col gap-1">
                <label className="block text-xxs text-slate-400 mb-1">Binding Operational Commitments (SLA rules)</label>
                <textarea
                  required
                  rows={2}
                  value={slaForm.slaParameters}
                  onChange={e => setSlaForm({...slaForm, slaParameters: e.target.value})}
                  placeholder="Insert on-time freight threshold, return of items clauses, pricing guarantees, etc..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                />
              </div>

              <div className="md:col-span-3 flex justify-end">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xxs py-1.5 px-4 rounded-lg flex items-center gap-1 shadow hover:scale-[1.01] transition-all active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Bind SLA Document
                </button>
              </div>
            </form>

            {/* SLA LISTING DISPLAY */}
            <div className="space-y-3.5">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Currently Audited Contracts:</span>

              {contracts.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs italic bg-slate-950 rounded-xl border border-slate-800">
                  No active SLA links. Select or add details above to bind agreements.
                </div>
              ) : (
                contracts.map(contract => (
                  <div key={contract.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl hover:border-slate-800 transition-all flex flex-col justify-between gap-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <strong className="text-slate-100 text-xs block">{contract.partnerName}</strong>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Category: {contract.type} • Last audit date: {contract.lastAuditTime}</span>
                      </div>

                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/20 uppercase shrink-0">
                        {contract.status}
                      </span>
                    </div>

                    <p className="text-xxs text-slate-400 italic bg-slate-900/40 p-2.5 rounded border border-slate-800 leading-relaxed font-sans">
                      "{contract.slaParameters}"
                    </p>

                    <div className="flex justify-between items-center pt-2.5 border-t border-slate-900 leading-none">
                      <span className="text-[9px] text-slate-500">Legal stamp verified via Block ledger hash</span>
                      <button
                        onClick={() => onDeleteSLA(contract.id)}
                        className="text-xxs text-rose-400 hover:text-rose-500 p-1 rounded hover:bg-rose-500/10 transition-all"
                        title="Void contract"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SUBTAB 5: SMME411 CERTIFICATION */}
        {activeSubTab === 'certification' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">SMME411 Certification Levels Program</h3>
                <p className="text-xxs text-slate-400">Unlock official trust badges, embed code widgets, and recurring compliance status reports</p>
              </div>

              {activeCertificate ? (
                <div className="bg-purple-500/10 text-purple-400 border border-purple-500/30 px-3.5 py-1 rounded-full text-xxs font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 animate-bounce" />
                  Active Level: {activeCertificate.level.toUpperCase()}
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-xxs font-mono text-slate-400">
                  Uncertified Member Starters (Basic)
                </div>
              )}
            </div>

            {successMessage && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-400 text-xxs flex items-start gap-2.5 animate-fadeIn">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-4 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-400 text-xxs flex items-start gap-2.5 animate-fadeIn">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              {certificationLevels.map((l, index) => {
                const readRecord = readiness.find(r => r.level === l.level);
                const isCurrent = readRecord?.current || (activeCertificate && activeCertificate.level === l.level);
                const isAvailable = readRecord?.available ?? false;
                
                // No subscription-tier discount is applied here anymore --
                // there is no real server-side subscription-tier record to
                // verify one against, and the backend always charges the
                // full listed price (see CertificationRevenue.ts), so
                // showing a discounted price the payment step won't
                // actually honor would just be a new fake-success bug.
                const displayPrice = l.price;
                const discountText = "";

                // Color mapping for cards
                const borderColors: Record<string, string> = {
                  blue: 'border-blue-500/20 bg-blue-950/5 hover:border-blue-500/40',
                  green: 'border-emerald-500/20 bg-emerald-950/5 hover:border-emerald-500/40',
                  amber: 'border-amber-500/20 bg-amber-950/5 hover:border-amber-500/40',
                  purple: 'border-purple-500/20 bg-purple-950/5 hover:border-purple-500/40'
                };

                const badgeColors: Record<string, string> = {
                  blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
                  green: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
                  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
                  purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                };

                return (
                  <div key={l.level} className={`border rounded-xl p-4 flex flex-col justify-between transition-all duration-300 relative overflow-hidden ${borderColors[l.color]}`}>
                    {isCurrent && (
                      <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[8px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-bl">
                        Active Tier
                      </div>
                    )}
                    
                    <div className="space-y-4">
                      {/* Level Identity */}
                      <div>
                        <span className={`text-[9px] font-mono font-extrabold border px-2 py-0.5 rounded-full uppercase tracking-wider ${badgeColors[l.color]}`}>
                          {l.name}
                        </span>
                        <div className="flex items-baseline gap-1 mt-2.5 flex-wrap">
                          <span className="text-xl font-bold text-slate-100">R {displayPrice}</span>
                          <span className="text-[10px] text-slate-500 font-mono">/ year</span>
                          {discountText && (
                            <span className="text-[8px] font-mono text-emerald-400 border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 rounded ml-1 font-bold">
                              {discountText}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Requirements Check Checklist */}
                      <div className="space-y-2 pt-2 border-t border-slate-800/60">
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Requirements Needed:</span>
                        <div className="space-y-1.5">
                          {l.requirements.map((req) => {
                            const isMet = readRecord?.requirementsMet?.find(rm => rm.requirement === req)?.met ?? false;
                            return (
                              <div key={req} className="flex items-start gap-1.5 leading-tight group">
                                <span
                                  className="shrink-0 mt-0.5"
                                  title={isMet ? 'Requirement met' : 'Not yet met -- complete this elsewhere in the app'}
                                >
                                  {isMet ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Lock className="w-3 h-3 text-slate-600" />
                                  )}
                                </span>
                                <span className={`text-[10px] font-sans ${isMet ? 'text-slate-300' : 'text-slate-500'}`}>
                                  {req}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Benefits Perks */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Unlocked Benefits:</span>
                        <div className="space-y-1">
                          {l.benefits.map((benefit) => (
                            <div key={benefit} className="flex items-center gap-1.5 leading-none shadow-xs">
                              <span className="w-1 h-1 bg-indigo-500 rounded-full shrink-0"></span>
                              <span className="text-[10px] text-slate-400">{benefit}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-800/60">
                      {isCurrent ? (
                        <button
                          disabled
                          className="w-full bg-slate-900 border border-slate-800 text-slate-400 font-extrabold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Subscribed
                        </button>
                      ) : isAvailable ? (
                        <button
                          onClick={() => handlePurchase(l.level)}
                          disabled={purchaseLoading !== null}
                          className="w-full bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase tracking-wider hover:shadow-lg hover:shadow-indigo-500/10 transition-all cursor-pointer"
                        >
                          {purchaseLoading === l.level ? 'Processing...' : 'Upgrade Now'}
                        </button>
                      ) : (
                        <button
                          disabled
                          className="w-full bg-slate-950 border border-slate-900 text-slate-600 font-semibold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase cursor-not-allowed"
                          title="Fulfill all requirements checklist to subscribe"
                        >
                          <Lock className="w-3.5 h-3.5" /> Locked
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Ledger Card & Embeddable Badge Row */}
            <div className="pt-8 border-t border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Live Verifiable Certificate Card */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-slate-100">Business Passport</h4>
                  <p className="text-xxs text-slate-400">Your portable compliance identity containing certified trust anchors, downloadable as a PDF record or shareable via a secure link.</p>
                </div>
                <div className="flex justify-center">
                  <IntegratedCertificate 
                    certificate={{
                      id: activeCertificate?.id || `CERT-${(businessInfo.id || 'GUGU').toUpperCase().slice(-5)}-MEMBER`,
                      businessId: businessInfo.id || 'b-gugulethu-trader',
                      businessName: businessInfo.name || 'Gugulethu Spaza Traders',
                      category: businessInfo.industry || 'Retail Trade',
                      issuedAt: activeCertificate?.created_at || activeCertificate?.issued_at || new Date().toISOString(),
                      issuer: 'SMME411 Consensus Network',
                      trustLevel: activeCertificate?.level || 'MEMBER',
                      trustScore: businessInfo.trustScore
                    }}
                  />
                </div>
              </div>

              {/* Right Column: Embeddable badge widget */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-slate-100">Embed Verification Badges</h4>
                  <p className="text-xxs text-slate-400">Embed this iframe code directly on your online shop or website footer to verify your trustworthy status live to bulk wholesalers & retail clients.</p>
                </div>
                <EmbeddableBadge businessId={businessInfo.id || 'b-gugulethu-trader'} initialLevel={activeCertificate?.level || CertificationLevel.MEMBER} />
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 6: BENEFICIAL OWNERSHIP */}
        {activeSubTab === 'beneficial_ownership' && (
          businessInfo.id ? (
            <BeneficialOwnership businessId={businessInfo.id} />
          ) : (
            // beneficial_owners/securities_register/beneficial_declarations'
            // business_id column is a UUID FK -- passing the
            // 'b-gugulethu-trader' demo fallback here (a non-UUID string)
            // would error against the real schema rather than just showing
            // demo data. Shows a loading state instead until the real
            // business profile is available.
            <div className="flex flex-col items-center justify-center py-12 space-y-3 text-slate-400">
              <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
              <span className="text-xs">Loading your business profile...</span>
            </div>
          )
        )}

      </div>

    </Card>
  );
}
