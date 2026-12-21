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
import { CipcTab } from './tracker/CipcTab';
import { BankingTab } from './tracker/BankingTab';
import { MunicipalPermitTab } from './tracker/MunicipalPermitTab';
import { SlaTab } from './tracker/SlaTab';
import { CertificationTab } from './tracker/CertificationTab';
import { printMunicipalPermitPdf, printCor143Pdf, printAffidavitPdf } from './tracker/pdfGenerators';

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
  const handlePrintMunicipalPermit = () =>
    printMunicipalPermitPdf(businessInfo, { licenceType, muniId, mappedLocation });

  const handlePrintCor143 = () => printCor143Pdf(businessInfo);

  const handlePrintAffidavit = () => printAffidavitPdf(businessInfo);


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
      <div className="px-5 pt-5 pb-2">
        <h1 className="text-2xl font-black text-slate-100">Compliance</h1>
      </div>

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
          <CipcTab
            businessInfo={businessInfo}
            cipcForm={cipcForm}
            setCipcForm={setCipcForm}
            isSubmitCipc={isSubmitCipc}
            cipcVerifyResult={cipcVerifyResult}
            onSubmit={handleCIPCSubmit}
            onPrintCor143={handlePrintCor143}
            onPrintAffidavit={handlePrintAffidavit}
            sovereigntyStatus={sovereigntyStatus}
          />
        )}

        {/* SUBTAB 2: BANKING APPLICATION */}
        {activeSubTab === 'banking' && (
          <BankingTab
            businessInfo={businessInfo}
            bankForm={bankForm}
            setBankForm={setBankForm}
            isSubmitBank={isSubmitBank}
            bankVerifyResult={bankVerifyResult}
            onSubmit={handleBankSubmit}
          />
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
          <MunicipalPermitTab
            businessInfo={businessInfo}
            licenceType={licenceType}
            setLicenceType={setLicenceType}
            muniId={muniId}
            setMuniId={setMuniId}
            wizardStep={wizardStep}
            setWizardStep={setWizardStep}
            uploadedDocs={uploadedDocs}
            setUploadedDocs={setUploadedDocs}
            mappedLocation={mappedLocation}
            setMappedLocation={setMappedLocation}
            geoLoading={geoLoading}
            setGeoLoading={setGeoLoading}
            geoError={geoError}
            setGeoError={setGeoError}
            captainInspection={captainInspection}
            setCaptainInspection={setCaptainInspection}
            auditLoading={auditLoading}
            setAuditLoading={setAuditLoading}
            feePaid={feePaid}
            setFeePaid={setFeePaid}
            payLoading={payLoading}
            setPayLoading={setPayLoading}
            checklistComplete={checklistComplete}
            onApplyPermit={onApplyPermit}
            onPrintPermit={handlePrintMunicipalPermit}
          />
        )}

        {/* SUBTAB 4: SLA hub */}
        {activeSubTab === 'sla' && (
          <SlaTab
            contracts={contracts}
            slaForm={slaForm}
            setSlaForm={setSlaForm}
            onSubmit={handleSLASubmit}
            onDeleteSLA={onDeleteSLA}
          />
        )}

        {/* SUBTAB 5: SMME411 CERTIFICATION */}
        {activeSubTab === 'certification' && (
          <CertificationTab
            businessInfo={businessInfo}
            readiness={readiness}
            activeCertificate={activeCertificate}
            purchaseLoading={purchaseLoading}
            successMessage={successMessage}
            errorMessage={errorMessage}
            onPurchase={handlePurchase}
          />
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
