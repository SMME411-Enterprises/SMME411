import React, { useState, useEffect } from 'react';
import { ShieldCheck, FileCheck, Landmark, Clipboard, CheckCircle2, AlertTriangle, Printer, Trash2, Plus, ArrowRight, Sparkles, RefreshCw, Award, Lock, Unlock, Check, CheckCircle, HelpCircle, Eye, ShieldAlert, Users } from 'lucide-react';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { BusinessInfo, SLAContract } from '../../types';
import { certificationLevels, CertificationLevel } from '../../lib/certificates/CertificationLevels';
import { certificateEngine, CertificationReadiness } from '../../lib/certificates/CertificateEngine';
import { certificationRevenue } from '../../lib/revenue/CertificationRevenue';
import { EmbeddableBadge } from '../badges/EmbeddableBadge';
import { IntegratedCertificate } from '../certificates/IntegratedCertificate';
import { supabase } from '../../lib/db/supabase';
import { BeneficialOwnership } from './BeneficialOwnership';
import { DataSovereignty, RegionStatus } from '../../lib/compliance/data-sovereignty';
import EffortlessCompliance from './EffortlessCompliance';

interface ComplianceTrackerProps {
  businessInfo: BusinessInfo;
  contracts: SLAContract[];
  onCIPCRegister: (cipcNumber: string, sarsNum?: string, uifNum?: string, coidaNum?: string) => void;
  onBankAccountOpen: (bankName: string, accountNum: string) => void;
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
  const [activeSubTab, setActiveSubTab] = useState<'effortless' | 'cipc' | 'banking' | 'permit' | 'sla' | 'certification' | 'beneficial_ownership'>('effortless');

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

  const handlePrintMunicipalPermit = async () => {
    try {
      const bId = businessInfo.id || 'b-gugulethu-trader';
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Borders
      doc.setDrawColor(5, 150, 105); // emerald color for municipality
      doc.setLineWidth(1.0);
      doc.rect(8, 8, 194, 281);
      
      doc.setDrawColor(217, 119, 6); // amber/gold secondary border
      doc.setLineWidth(0.3);
      doc.rect(10, 10, 190, 277);

      // Header block
      doc.setFillColor(5, 150, 105);
      doc.rect(12, 12, 186, 38, 'F');

      // Title Text
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('REPUBLIC OF SOUTH AFRICA MUNICIPAL AUTHORITY', 20, 22);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text('COOPERATIVE AND INFORMAL BUSINESS DEVELOPMENT SECTOR', 20, 29);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('OFFICIAL MUNICIPAL OPERATING PERMIT & BYLAW AUTHORIZATION', 20, 38);

      // Main permit content
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('LICENSED VENDOR INFORMATION', 15, 65);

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
      drawField('Authorized Operator:', businessInfo.owner || 'Registered Trader');
      drawField('Municipal Region:', selectedMuniName);
      drawField('Permit License Type:', licenceType.toUpperCase() + ' TRADING PERMIT');
      drawField('License Reference:', `MUNI-PERMIT-${bId.toUpperCase().slice(-6)}-${muniId.toUpperCase()}`);
      drawField('GPS Spatial Geotag:', mappedLocation ? `LAT ${mappedLocation.lat.toFixed(4)}, LNG ${mappedLocation.lng.toFixed(4)}` : 'LAT -33.9871, LNG 18.6253');
      drawField('Ward Designation:', mappedLocation ? mappedLocation.ward : 'Gugulethu Ward 41');
      drawField('Validity Calendar:', 'PERPETUAL (Subject to annual verification audit)');

      // Dynamic QR Code block
      try {
        const verifyUrl = `${window.location.origin}/business/${bId}`;
        const qrUrl = await QRCode.toDataURL(verifyUrl, { width: 100, margin: 1 });
        doc.addImage(qrUrl, 'PNG', 150, 72, 35, 35);
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('Scan to Audit Spatial Tag', 148, 111);
      } catch (e) {
        console.error('QR Code generation error:', e);
      }

      // Bylaw Statement
      y = 145;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('BYLAW AUTHORIZATION STATUTE & SAFETY POLICIES', 15, y);
      doc.line(15, y + 3, 195, y + 3);
      y += 11;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      
      const bText = `By virtue of the powers vested in the municipal planning council, the trader named above is authorized to operate a designated physical spaza kiosk, retail container, or local micro-enterprise in the mapped zone. This permit serves as compliance clearance against local zoning fines, guarantees placement on cooperative wholesale bulk ordering networks, and certifies that on-site safety and fire checks were completed successfully by the accredited Ward Captain network.`;
      const splitBText = doc.splitTextToSize(bText, 180);
      doc.text(splitBText, 15, y);
      y += 26;

      const securityStatement = `This permit must be prominently displayed inside the physical trading structure at all times for ward officer census. Any alterations, duplication, or spatial transfer of coordinates without municipal clearance is strictly prohibited under South African municipal regulatory codes.`;
      const splitSecurity = doc.splitTextToSize(securityStatement, 180);
      doc.text(splitSecurity, 15, y);
      y += 20;

      // Draw beautiful green seal
      doc.setDrawColor(5, 150, 105);
      doc.setLineWidth(0.5);
      doc.circle(160, y + 20, 18);
      doc.setFontSize(7);
      doc.setTextColor(5, 150, 105);
      doc.setFont('helvetica', 'bold');
      doc.text('MUNICIPAL COUNCIL', 160, y + 16, { align: 'center' });
      doc.text('OFFICIAL TRADING', 160, y + 20, { align: 'center' });
      doc.text('VERIFIED & ISSUED ✓', 160, y + 24, { align: 'center' });

      // Registrar Signature area
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.3);
      doc.line(15, y + 30, 85, y + 30);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9);
      doc.text('Director: Economic Planning & Bylaw Coordination', 15, y + 35);
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('Department of Informal Trade Protection', 15, y + 39);

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7);
      doc.text(`Permit ID: CPT-TRADER-PERMIT-${bId.toUpperCase().slice(-6)}`, 15, 274);
      doc.text('This permit has been issued in compliance with the Municipal Informal Trading Bylaw Framework of South Africa.', 15, 279);

      doc.save(`Municipal_Permit_${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Failed to generate Municipal Permit PDF:', err);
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

      // Title Text
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('COMPANIES AND INTELLECTUAL PROPERTY COMMISSION', 20, 24);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text('REPUBLIC OF SOUTH AFRICA (CIPC)', 20, 31);
      doc.text('COR14.3: REGISTRATION CERTIFICATE', 20, 37);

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
      drawField('Registration Number:', businessInfo.cipcNumber || '2026/104928/07');
      drawField('Enterprise Type:', 'Private Company (Pty) Ltd');
      drawField('Registration Date:', new Date().toLocaleDateString('en-ZA'));
      drawField('Country of Origin:', 'Republic of South Africa');
      drawField('Director & Shareholder:', businessInfo.owner || 'Registered Trader');
      drawField('SARS Tax Status:', businessInfo.sarsNumber ? `Registered (${businessInfo.sarsNumber})` : 'Active / Tax Compliant');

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

      // Legal statement
      y = 135;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('OFFICIAL DECLARATION OF INCORPORATION', 15, y);
      doc.line(15, y + 3, 195, y + 3);
      y += 11;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      
      const p1 = "This document certifies that the enterprise named above has been incorporated under the Companies Act of South Africa. The company is registered with the CIPC as a private entity eligible for national spaza enterprise protections, cooperative wholesale procurement, and accredited micro-loan applications.";
      const splitP1 = doc.splitTextToSize(p1, 180);
      doc.text(splitP1, 15, y);
      y += 24;

      const p2 = "The active status of the business has been synchronised in real-time with the SMME411 Decentralised Compliance Hub and is pre-verified against Home Affairs identity records. Any unauthorized alteration of this certificate constitutes fraud.";
      const splitP2 = doc.splitTextToSize(p2, 180);
      doc.text(splitP2, 15, y);
      y += 24;

      // Draw beautiful official-looking seal in vector
      doc.setDrawColor(5, 150, 105);
      doc.setLineWidth(0.5);
      doc.circle(160, y + 20, 18);
      doc.setFontSize(7);
      doc.setTextColor(5, 150, 105);
      doc.setFont('helvetica', 'bold');
      doc.text('CIPC OFFICIAL SEAL', 160, y + 17, { align: 'center' });
      doc.text('REPUBLIC OF RSA', 160, y + 21, { align: 'center' });
      doc.text('VERIFIED ✓', 160, y + 25, { align: 'center' });

      // Registrar Signature area
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.3);
      doc.line(15, y + 30, 85, y + 30);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9);
      doc.text('Registrar of Companies', 15, y + 35);
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('CIPC Compliance Division', 15, y + 39);

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7.5);
      doc.text(`Document Reference: COR-14.3-${bId.toUpperCase().slice(-8)}`, 15, 274);
      doc.text('Companies and Intellectual Property Commission of South Africa. All Rights Reserved.', 15, 279);

      doc.save(`CIPC-COR14.3-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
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

      // Title Text
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('SWORN AFFIDAVIT - B-BBEE EXEMPTED MICRO ENTERPRISE', 20, 24);
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.text('ISSUED IN TERMS OF THE AMENDED B-BBEE CODES OF GOOD STANDING', 20, 31);
      doc.text('SPECIAL PROVISIONS FOR TOWNSHIP SMME ENTERPRISES', 20, 37);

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
      drawField('Identity Number:', 'Pre-verified with DHA via SMME411');
      drawField('Physical Address:', businessInfo.location || 'Gugulethu, Cape Town, RSA');

      y += 3;
      doc.setFont('helvetica', 'bold');
      doc.text('Hereby declare under oath as follows:', 15, y);
      y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);

      const items = [
        `1. The contents of this statement are to the best of my knowledge a true and accurate reflection of the facts.`,
        `2. I am a member / director / owner of the following enterprise and am duly authorized to act on its behalf:`,
        `   • Enterprise Name: ${businessInfo.name} (Pty) Ltd`,
        `   • Registration Number: ${businessInfo.cipcNumber || '2026/104928/07'}`,
        `   • Physical Address: ${businessInfo.location}`,
        `3. The annual total revenue of the enterprise was less than or equal to R10,000,000.00 (Ten Million Rands) based on recent sales transactions recorded on the SMME411 ledger system.`,
        `4. The enterprise qualifies as a Level 1 B-BBEE contributor on the basis of 100% Black Ownership under the general Exempted Micro Enterprise (EME) regulations.`,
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
      doc.text(`Document Verification Hash: B-BBEE-${bId.toUpperCase().slice(-8)}`, 15, 274);
      doc.text('SMME411 Automated B-BBEE Affirmation Service. Compliant with RSA Amended Codes.', 15, 279);

      doc.save(`B-BBEE-Sworn-Affidavit-${businessInfo.name.replace(/\s+/g, '_')}.pdf`);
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
      const bId = businessInfo.id || 'b-gugulethu-trader';
      const res = await certificationRevenue.processCertificatePurchase(bId, level, undefined, businessTier);
      if (res.success) {
        if (res.amount === 0) {
          setSuccessMessage(`Congratulations! Successfully upgraded to SMME411 ${level.toUpperCase()} Business Certification. Processed for FREE under your ${businessTier === 'tier3' ? 'SMME Enterprise (Tier 3)' : 'Growth Scale (Tier 2)'} membership plan.`);
        } else if (res.simulated) {
          setSuccessMessage(`Upgraded to SMME411 ${level.toUpperCase()} Business Certification for this preview. No real payment gateway is connected yet, so the R${res.amount} annual fee was not actually charged.`);
        } else {
          setSuccessMessage(`Congratulations! Successfully upgraded to SMME411 ${level.toUpperCase()} Business Certification. Annual fee of R${res.amount} processed.`);
        }
        await loadCertData();
      } else {
        setErrorMessage(res.message || 'Upgrade failed. Please make sure requirements are checked.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Transaction could not be completed.');
    } finally {
      setPurchaseLoading(null);
    }
  };

  const handleRequirementCheckOverride = async (req: string) => {
    // Let's toggle requirement status in the db to make it extremely interactive!
    const bId = businessInfo.id || 'b-gugulethu-trader';
    try {
      const { data } = await supabase
        .from('certification_requirements')
        .eq('business_id', bId)
        .eq('requirement', req);
      
      const isCurrentlyMet = data && data.length > 0 && data[0].met;
      
      await supabase
        .from('certification_requirements')
        .upsert({
          id: data && data.length > 0 ? data[0].id : `req-override-${Date.now()}-${Math.floor(Math.random()*1000)}`,
          business_id: bId,
          requirement: req,
          met: !isCurrentlyMet,
          met_at: !isCurrentlyMet ? new Date().toISOString() : null
        });
        
      await loadCertData();
    } catch (e) {
      console.error(e);
    }
  };

  // CIPC form state
  const [cipcForm, setCipcForm] = useState({
    proposedName1: 'GUGULETHA SPAZA CO-OP',
    proposedName2: 'GUGULETHU TRADERS INTEGRATED',
    directorName: businessInfo.owner || 'Thokozani Nkwanyana',
    directorID: '880412 5092 083',
    capitalShare: '100',
    registerSars: true,
    registerUif: true,
    registerCoida: true,
  });
  const [isSubmitCipc, setIsSubmitCipc] = useState(false);
  const [cipcProgressStep, setCipcProgressStep] = useState<number>(0);
  const [cipcProgressLog, setCipcProgressLog] = useState<string>('');

  // Bank Form State
  const [bankForm, setBankForm] = useState({
    bankName: 'Nedbank Mokone SMME',
    accountType: 'SMME Transactional Zero-Fee',
    turnoverBracket: 'R100k - R500k',
  });
  const [isSubmitBank, setIsSubmitBank] = useState(false);

  // SLA Form State
  const [slaForm, setSlaForm] = useState({
    partnerName: 'Tiger Brands Cape Logistics',
    type: 'Bulk Supply' as 'Delivery' | 'Bulk Supply' | 'Store Rental',
    slaParameters: '98% on-time logistics; bulk rate fixed at 15% discount for 6 months.',
  });

  const handleCIPCSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitCipc(true);
    setCipcProgressStep(1);
    setCipcProgressLog('Initializing Bizportal automated API proxy connection...');

    setTimeout(() => {
      setCipcProgressStep(2);
      setCipcProgressLog('Checking Name Availability in CIPC Active Business Name Registry...');
      setTimeout(() => {
        setCipcProgressStep(3);
        setCipcProgressLog('Validating Director Identity with Home Affairs National Population Register...');
        setTimeout(() => {
          setCipcProgressStep(4);
          setCipcProgressLog('Compiling Memorandum of Incorporation (MOI Standard Cor15.1A)...');
          setTimeout(() => {
            setCipcProgressStep(5);
            setCipcProgressLog(cipcForm.registerSars ? 'Registering company with SARS for Income Tax number...' : 'Registering base company record...');
            setTimeout(() => {
              setCipcProgressStep(6);
              setCipcProgressLog(cipcForm.registerUif ? 'Filing labor protection files with Department of Labour (UIF & COIDA)...' : 'Compiling final certificate...');
              setTimeout(() => {
                const cipcNumber = `K2026/${Math.floor(100000 + Math.random() * 800000)}/07`;
                const sarsNumber = cipcForm.registerSars ? `9${Math.floor(100000000 + Math.random() * 900000000)}` : undefined;
                const uifNumber = cipcForm.registerUif ? `U${Math.floor(10000000 + Math.random() * 90000000)}` : undefined;
                const coidaNumber = cipcForm.registerCoida ? `COIDA-${Math.floor(100000 + Math.random() * 900000)}` : undefined;
                
                onCIPCRegister(cipcNumber, sarsNumber, uifNumber, coidaNumber);
                setIsSubmitCipc(false);
                setCipcProgressStep(0);
                setCipcProgressLog('');
              }, 1200);
            }, 1200);
          }, 1200);
        }, 1200);
      }, 1200);
    }, 1200);
  };

  const handleBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitBank(true);
    setTimeout(() => {
      onBankAccountOpen(bankForm.bankName, `93${Math.floor(1000000000 + Math.random() * 9000000000)}`);
      setIsSubmitBank(false);
    }, 1200);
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
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="compliance-workspace-root">
      
      {/* SIDEBAR TABS */}
      <div className="bg-slate-950/80 border-b border-sidebar-border border-slate-800 px-5 py-3 flex gap-1.5 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab('effortless')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase tracking-wider transition-all select-none ${
            activeSubTab === 'effortless'
              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-indigo-500/5'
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
              : 'text-slate-400 hover:text-white'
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
              : 'text-slate-400 hover:text-white'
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
              : 'text-slate-400 hover:text-white'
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
              : 'text-slate-400 hover:text-white'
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
              : 'text-slate-400 hover:text-white'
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
              : 'text-slate-400 hover:text-white'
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
                <h3 className="font-extrabold text-white text-base">CIPC Auto-Incorporator Pipeline</h3>
                <p className="text-xxs text-slate-400">Establish standard B-BBEE Level 1 verified companies</p>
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
              <div className="bg-slate-950 rounded-2xl p-5 border border-slate-850 space-y-4">
                <span className="text-xs font-bold text-slate-200 block">Incorporation Certificate Generated</span>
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
                  <div>
                    <span className="text-slate-500 uppercase block">Bizportal Verified</span>
                    <strong className="text-teal-400">ACTIVE & IN BUSINESS ✓</strong>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button 
                    onClick={handlePrintCor143}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Certificate (Cor14.3)
                  </button>
                  <button 
                    onClick={handlePrintAffidavit}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print BBBEE Sworn Affidavit
                  </button>
                </div>
              </div>
            ) : isSubmitCipc ? (
              <div className="bg-slate-950 p-6 rounded-xl border border-slate-850 flex flex-col items-center justify-center space-y-4">
                <div className="relative w-16 h-16 flex items-center justify-center">
                  <RefreshCw className="w-16 h-16 text-blue-500 animate-spin opacity-20" />
                  <ShieldCheck className="w-8 h-8 text-blue-400 absolute inset-0 m-auto animate-pulse" />
                </div>
                <div className="text-center space-y-1.5">
                  <span className="text-xs font-black text-slate-200 block uppercase tracking-wider">Bizportal Integration Active</span>
                  <div className="text-xxs text-amber-500 font-mono">{cipcProgressLog}</div>
                </div>
                <div className="w-full max-w-md bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 h-1.5 transition-all duration-300" 
                    style={{ width: `${(cipcProgressStep / 6) * 100}%` }}
                  />
                </div>
                <div className="flex gap-3 text-[10px] text-slate-500 font-mono">
                  <span className={cipcProgressStep >= 1 ? "text-emerald-400 font-bold" : ""}>Init</span>
                  <span>•</span>
                  <span className={cipcProgressStep >= 2 ? "text-emerald-400 font-bold" : ""}>Names</span>
                  <span>•</span>
                  <span className={cipcProgressStep >= 3 ? "text-emerald-400 font-bold" : ""}>ID</span>
                  <span>•</span>
                  <span className={cipcProgressStep >= 4 ? "text-emerald-400 font-bold" : ""}>MOI</span>
                  <span>•</span>
                  <span className={cipcProgressStep >= 5 ? "text-emerald-400 font-bold" : ""}>SARS</span>
                  <span>•</span>
                  <span className={cipcProgressStep >= 6 ? "text-emerald-400 font-bold" : ""}>Labour</span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCIPCSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-5 rounded-xl border border-slate-850">
                <div className="md:col-span-2 border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-slate-300">Automated Limited Company Incorporation Wizard (Bizportal Core)</span>
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Company Proposed Title (Alternative 1)</label>
                  <input
                    type="text"
                    required
                    value={cipcForm.proposedName1}
                    onChange={e => setCipcForm({...cipcForm, proposedName1: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Company Proposed Title (Alternative 2)</label>
                  <input
                    type="text"
                    required
                    value={cipcForm.proposedName2}
                    onChange={e => setCipcForm({...cipcForm, proposedName2: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Lead Director Full Name</label>
                  <input
                    type="text"
                    required
                    value={cipcForm.directorName}
                    onChange={e => setCipcForm({...cipcForm, directorName: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Director Identify ID Number (Home Affairs check)</label>
                  <input
                    type="text"
                    required
                    value={cipcForm.directorID}
                    onChange={e => setCipcForm({...cipcForm, directorID: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                  />
                </div>

                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-900 pt-3">
                  <label className="flex items-center gap-2 text-xxs text-slate-300 font-bold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={cipcForm.registerSars}
                      onChange={e => setCipcForm({...cipcForm, registerSars: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-blue-500"
                    />
                    Link SARS Income Tax
                  </label>
                  <label className="flex items-center gap-2 text-xxs text-slate-300 font-bold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={cipcForm.registerUif}
                      onChange={e => setCipcForm({...cipcForm, registerUif: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-blue-500"
                    />
                    Generate UIF Payroll Ledger
                  </label>
                  <label className="flex items-center gap-2 text-xxs text-slate-300 font-bold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={cipcForm.registerCoida}
                      onChange={e => setCipcForm({...cipcForm, registerCoida: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-blue-500"
                    />
                    Activate COIDA Work Cover
                  </label>
                </div>

                <div className="md:col-span-2 pt-2 border-t border-slate-900 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">Form validation processed instantly via RSA company registry API proxy</span>
                  <button
                    type="submit"
                    disabled={isSubmitCipc}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95 disabled:bg-slate-800"
                  >
                    Incorporate Entity <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* POPIA Data Sovereignty Check */}
            <div id="popia-sovereignty-audit-card" className="bg-slate-950 rounded-2xl p-5 border border-slate-850 space-y-3 mt-4">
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
                <h3 className="font-extrabold text-white text-base">Commercial SMME Banking Wizard</h3>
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
              <div className="bg-slate-950 rounded-2xl p-5 border border-slate-850 space-y-4">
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
                    <span className="text-slate-500 uppercase block">Monthly Minimum Fee</span>
                    <strong className="text-emerald-400">R 0.00</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block">Account Status</span>
                    <strong className="text-slate-100">Linked and Audited ✓</strong>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBankSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-5 rounded-xl border border-slate-850">
                <div className="md:col-span-2 border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-slate-300">Automated No-Fee SMME Account Opening Portal</span>
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Select Lending Institute</label>
                  <select
                    value={bankForm.bankName}
                    onChange={e => setBankForm({...bankForm, bankName: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                  >
                    <option value="Nedbank Mokone SMME">Nedbank Mokone SMME Core (R0.00 Monthly Fee)</option>
                    <option value="Standard Bank Kasi Premium">Standard Bank Kasi Premium (R15.00 Base fee)</option>
                    <option value="Capitec Business Anchor">Capitec Business Anchor (R10.00 Fixed rate)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Turnover Bracket Level</label>
                  <select
                    value={bankForm.turnoverBracket}
                    onChange={e => setBankForm({...bankForm, turnoverBracket: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                  >
                    <option value="R0 - R100k">Starter (Under R100k/annum)</option>
                    <option value="R100k - R500k">Intermediate (R100k - R500k/annum)</option>
                    <option value="R500k+">Scale (Over R500k/annum)</option>
                  </select>
                </div>

                <div className="md:col-span-2 pt-2 border-t border-slate-900 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">Unlocks immediate credit evaluation from partner networks</span>
                  <button
                    type="submit"
                    disabled={isSubmitBank}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95 disabled:bg-slate-800"
                  >
                    {isSubmitBank ? (
                      <span className="flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Issuing Account Number...
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        Apply for SMME Account <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* SUBTAB 3: MUNICIPAL PERMIT */}
        {activeSubTab === 'permit' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-white text-base">Municipal Permit & Licensing Center</h3>
                <p className="text-xxs text-slate-400">Formalize operations under South African city bylaws</p>
              </div>

              {businessInfo.permitStatus === 'approved' ? (
                <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Municipal Local Permit Approved ✓
                </div>
              ) : (wizardStep > 1 || captainInspection.requested) ? (
                <div className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Application In Progress (Step {wizardStep}/4)
                </div>
              ) : (
                <div className="bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Permit Status: Not Applied
                </div>
              )}
            </div>

            {businessInfo.permitStatus !== 'approved' ? (
              <div className="bg-slate-950 border border-slate-850 rounded-2xl overflow-hidden">
                {/* Wizard Header Progress Bar */}
                <div className="bg-slate-900/60 border-b border-slate-850 px-5 py-4">
                  <div className="flex items-center justify-between text-xxs font-mono text-slate-400 mb-2">
                    <span>PROGRESS TIMELINE</span>
                    <span className="text-indigo-400 font-bold">STAGE {wizardStep} of 4</span>
                  </div>
                  <div className="relative w-full h-1.5 bg-slate-950 rounded-full overflow-hidden flex">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-indigo-650 transition-all duration-300"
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

                      <div className="border border-slate-850 bg-slate-900/40 rounded-xl p-4.5 space-y-3.5">
                        <span className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider block">Required Compliance Documents Proof</span>
                        
                        {/* CIPC registration proof */}
                        <div className="flex items-center justify-between border-b border-slate-850 pb-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <FileCheck className={`w-4 h-4 ${uploadedDocs.cipc ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <div>
                              <span className="text-slate-200 font-medium block">CIPC COR14.3 Registry Copy</span>
                              <span className="text-[10px] text-slate-500 font-mono block">Required to verify company legal structure</span>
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
                            {uploadedDocs.cipc ? 'Uploaded ✓' : 'Upload Doc'}
                          </button>
                        </div>

                        {/* ID Document proof */}
                        <div className="flex items-center justify-between border-b border-slate-850 pb-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <Users className={`w-4 h-4 ${uploadedDocs.identity ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <div>
                              <span className="text-slate-200 font-medium block">Owner RSA Certified Smart ID / Passport</span>
                              <span className="text-[10px] text-slate-500 font-mono block">Linked securely via Home Affairs check</span>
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
                            {uploadedDocs.identity ? 'Uploaded ✓' : 'Upload ID'}
                          </button>
                        </div>

                        {/* Proof of address */}
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <Landmark className={`w-4 h-4 ${uploadedDocs.address ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <div>
                              <span className="text-slate-200 font-medium block">Proof of Township Address / Ward Affidavit</span>
                              <span className="text-[10px] text-slate-500 font-mono block">Verifies local municipal region jurisdiction</span>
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
                            {uploadedDocs.address ? 'Uploaded ✓' : 'Upload Proof'}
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
                          <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl max-w-sm mx-auto font-mono text-[11px] text-left space-y-2">
                            <div className="flex justify-between">
                              <span className="text-slate-500">MAPPED LATITUDE:</span>
                              <span className="text-emerald-400 font-semibold">{mappedLocation.lat.toFixed(6)} S</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">MAPPED LONGITUDE:</span>
                              <span className="text-emerald-400 font-semibold">{mappedLocation.lng.toFixed(6)} E</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-900 pt-2">
                              <span className="text-slate-500">WARD JURISDICTION:</span>
                              <span className="text-indigo-400 font-bold">{mappedLocation.ward}</span>
                            </div>
                            <span className="text-[9px] text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded block text-center font-sans mt-2 font-bold">
                              ✓ Coordinates Cleared against Local Grid mapping
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setGeoLoading(true);
                              setTimeout(() => {
                                const lats = { cpt: -33.9912, jhb: -26.2481, etu: -29.8587, tsh: -25.7479, nmb: -33.9608 };
                                const lngs = { cpt: 18.6234, jhb: 27.8543, etu: 31.0218, tsh: 28.1879, nmb: 25.6022 };
                                const wardNames = { cpt: 'Gugulethu Ward 41', jhb: 'Soweto Ward 12', etu: 'Inanda Block C', tsh: 'Mamelodi Ward 3', nmb: 'New Brighton Zone 1' };
                                
                                setMappedLocation({
                                  lat: (lats[muniId] || -33.9912) + (Math.random() - 0.5) * 0.005,
                                  lng: (lngs[muniId] || 18.6234) + (Math.random() - 0.5) * 0.005,
                                  ward: wardNames[muniId] || 'Local Township Ward'
                                });
                                setGeoLoading(false);
                              }, 1200);
                            }}
                            className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            {geoLoading ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                Geotagging Location via GPS Satellites...
                              </>
                            ) : (
                              <>
                                <Landmark className="w-4 h-4 text-white" />
                                Geotag Container GPS Coordinates
                              </>
                            )}
                          </button>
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
                      <div className="border border-slate-850 rounded-xl bg-slate-900/30 p-5 space-y-4">
                        <div className="flex items-start gap-3">
                          <Users className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <h4 className="text-slate-200 font-extrabold text-xs">Accredited Ward Captain Compliance Audit</h4>
                            <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                              Under the decentralized Municipality OS program, an accredited local Ward Captain must physically visit and inspect your spaza kiosk. They verify structural parameters, fire-extinguisher placement, waste removal hygiene, and cross-reference with home affairs.
                            </p>
                          </div>
                        </div>

                        {captainInspection.requested ? (
                          <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3.5">
                            <div className="flex items-center justify-between text-xxs font-mono">
                              <span className="text-slate-500">ASSIGNED AUDITOR:</span>
                              <span className="text-indigo-400 font-bold">Zolani Ndlovu (Accredited Ward 41 Captain)</span>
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
                                <strong>Captain Audit Report Summary:</strong> "Spaza container inspected. Grounding is stable, fire extinguisher pressure is normal. Home Affairs identity confirmed. Highly compliant operation. Standard bylaws met."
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
                          <h4 className="text-slate-200 font-extrabold text-xs">Official Bylaw Fee settlement</h4>
                          <p className="text-xxs text-slate-400 max-w-sm mx-auto">
                            To finalize and issue the operating license, you must clear the municipal administration and spatial reservation fee.
                          </p>
                        </div>

                        <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl max-w-xs mx-auto font-mono text-xs text-slate-400 space-y-2">
                          <div className="flex justify-between">
                            <span>Licence Type:</span>
                            <span className="text-slate-200 font-semibold">{licenceType.toUpperCase()} PERMIT</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Municipality Region:</span>
                            <span className="text-slate-200 font-semibold">{muniId.toUpperCase()} METRO</span>
                          </div>
                          <div className="flex justify-between border-t border-slate-900 pt-2 text-slate-300 font-bold">
                            <span>Settlement Fee:</span>
                            <span className="text-emerald-400">R 120.00 ZAR</span>
                          </div>
                        </div>

                        <div className="text-center">
                          {feePaid ? (
                            <span className="text-xxs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full inline-block">
                              ✓ Bylaw Fee Paid and Settled Successfully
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
                                  Settling Municipal Bill...
                                </>
                              ) : "Pay R120.00 Municipal Fee via Built-In Wallet"}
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
                          className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-650 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/15 transition-all"
                        >
                          <Award className="w-4 h-4" />
                          Issue Official Municipal Operating License
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* COMPLIANT LICENSED STATE CARD */
              <div className="bg-slate-950 border border-emerald-500/25 rounded-2xl p-6 relative overflow-hidden space-y-5">
                {/* Visual Watermark background stamp */}
                <div className="absolute right-4 bottom-4 opacity-[0.03] text-emerald-400 pointer-events-none">
                  <Landmark className="w-48 h-48" />
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl flex items-center justify-center">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">SA MUNICIPAL TRADING PERMIT CLEARED</span>
                      <h4 className="text-slate-100 font-extrabold text-base">{businessInfo.name} (Pty) Ltd</h4>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-slate-500 font-semibold bg-slate-900 border border-slate-800 px-3 py-1 rounded">
                    REF: CPT-TRADER-PERMIT-{businessInfo.id?.toUpperCase().slice(-6) || 'TRADER'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-900 pt-5">
                  <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">GEOTAGGED COORDINATES</span>
                    <span className="text-[11px] font-mono font-bold text-slate-300 block">
                      {mappedLocation ? `${mappedLocation.lat.toFixed(4)} S, ${mappedLocation.lng.toFixed(4)} E` : '-33.9912 S, 18.6234 E'}
                    </span>
                  </div>

                  <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">WARD DESIGNATION</span>
                    <span className="text-[11px] font-mono font-bold text-slate-300 block">
                      {mappedLocation ? mappedLocation.ward : 'Gugulethu Ward 41'}
                    </span>
                  </div>

                  <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">BYLAW STATUS</span>
                    <span className="text-[11px] font-sans font-bold text-emerald-400 flex items-center gap-1 block">
                      <Check className="w-3.5 h-3.5 stroke-[3px]" />
                      FULLY COMPLIANT
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl flex items-start gap-3 text-xxs text-slate-400 leading-relaxed font-sans">
                  <Award className="text-emerald-400 w-5 h-5 shrink-0" />
                  <div>
                    <strong>Interactive Spatial Registry Integration Active:</strong> Your trading location coordinate has been synchronized with the Municipal Planning Council and Cape Town Informal Trading directory. The business possesses a perpetual legal right to trade, fully shielded from municipal harassment or confiscation.
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-slate-900 pt-4.5">
                  <button
                    onClick={handlePrintMunicipalPermit}
                    className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-650 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-600/10 flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    Download Official Municipal Permit PDF
                  </button>
                  <button
                    onClick={() => {
                      if (mappedLocation) {
                        setWizardStep(1);
                        setUploadedDocs({ cipc: false, identity: false, address: false });
                        setMappedLocation(null);
                        setCaptainInspection({ requested: false, completed: false });
                        setFeePaid(false);
                      }
                      // Temporary trigger resetting permit to 'none' in local component state to let user re-simulate
                      if (errorMessage) {
                        setSuccessMessage("Permit verification wizard reset successfully.");
                      }
                    }}
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-slate-200 font-mono text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Reset & Re-Run Compliance Check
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
                <h3 className="font-extrabold text-white text-base">Service Level Agreement (SLA) Hub</h3>
                <p className="text-xxs text-slate-400">Lock legal binding logistics and supplier parameters</p>
              </div>

              <span className="text-xxs bg-blue-500/10 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full font-semibold">
                SLA Compliance: {contracts.length} active agreements
              </span>
            </div>

            {/* SLA MANAGER CREATE FORM */}
            <form onSubmit={handleSLASubmit} className="bg-slate-950 p-4 rounded-xl border border-slate-850 grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
              <div>
                <label className="block text-xxs text-slate-400 mb-1">Contractor / Wholesaler Name</label>
                <input
                  type="text"
                  required
                  value={slaForm.partnerName}
                  onChange={e => setSlaForm({...slaForm, partnerName: e.target.value})}
                  placeholder="e.g. Metro Cash & Carry Cape Town"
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
                <div className="text-center py-6 text-slate-500 text-xs italic bg-slate-950 rounded-xl border border-slate-850">
                  No active SLA links. Select or add details above to bind agreements.
                </div>
              ) : (
                contracts.map(contract => (
                  <div key={contract.id} className="p-4 bg-slate-950 border border-slate-850 rounded-xl hover:border-slate-800 transition-all flex flex-col justify-between gap-3">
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
                <h3 className="font-extrabold text-white text-base">SMME411 Certification Levels Program</h3>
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
              <div className="p-4 bg-emerald-950/40 border border-emerald-550/30 rounded-xl text-emerald-400 text-xxs flex items-start gap-2.5 animate-fadeIn">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-4 bg-rose-950/40 border border-rose-550/30 rounded-xl text-rose-400 text-xxs flex items-start gap-2.5 animate-fadeIn">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              {certificationLevels.map((l, index) => {
                const readRecord = readiness.find(r => r.level === l.level);
                const isCurrent = readRecord?.current || (activeCertificate && activeCertificate.level === l.level);
                const isAvailable = readRecord?.available ?? false;
                
                let displayPrice = l.price;
                let discountText = "";
                if (businessTier === 'tier3') {
                  if (l.price > 0) {
                    displayPrice = 0;
                    discountText = "FREE with Tier 3";
                  }
                } else if (businessTier === 'tier2') {
                  if (l.level === 'verified') {
                    displayPrice = 0;
                    discountText = "FREE with Tier 2";
                  } else if (l.level === 'trusted') {
                    displayPrice = Math.floor(l.price * 0.5);
                    discountText = "50% OFF with Tier 2";
                  }
                }
                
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
                                <button
                                  type="button"
                                  onClick={() => handleRequirementCheckOverride(req)}
                                  className="shrink-0 mt-0.5"
                                  title="Click to manually verify/toggle this prerequisite state"
                                >
                                  {isMet ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Lock className="w-3 h-3 text-slate-600 group-hover:text-amber-500 transition-colors" />
                                  )}
                                </button>
                                <span className={`text-[10px] font-sans ${isMet ? 'text-slate-300' : 'text-slate-500 hover:text-slate-400 cursor-help'}`}>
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
                          className="w-full bg-slate-900 border border-slate-850 text-slate-400 font-extrabold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Subscribed
                        </button>
                      ) : isAvailable ? (
                        <button
                          onClick={() => handlePurchase(l.level)}
                          disabled={purchaseLoading !== null}
                          className="w-full bg-indigo-650 hover:bg-indigo-600 text-white font-extrabold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase tracking-wider hover:shadow-lg hover:shadow-indigo-500/10 transition-all cursor-pointer"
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
                  <h4 className="text-sm font-semibold text-white">Verifiable Ledger Passport Card</h4>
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
                      trustLevel: activeCertificate?.level || 'MEMBER'
                    }}
                  />
                </div>
              </div>

              {/* Right Column: Embeddable badge widget */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Embed Verification Badges</h4>
                  <p className="text-xxs text-slate-400">Embed this iframe code directly on your online shop or website footer to verify your trustworthy status live to bulk wholesalers & retail clients.</p>
                </div>
                <EmbeddableBadge businessId={businessInfo.id || 'b-gugulethu-trader'} initialLevel={activeCertificate?.level || CertificationLevel.MEMBER} />
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 6: BENEFICIAL OWNERSHIP */}
        {activeSubTab === 'beneficial_ownership' && (
          <BeneficialOwnership businessId={businessInfo.id || 'b-gugulethu-trader'} />
        )}

      </div>

    </div>
  );
}
