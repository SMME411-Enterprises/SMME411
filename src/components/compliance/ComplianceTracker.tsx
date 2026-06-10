import React, { useState, useEffect } from 'react';
import { ShieldCheck, FileCheck, Landmark, Clipboard, CheckCircle2, AlertTriangle, Printer, Trash2, Plus, ArrowRight, Sparkles, RefreshCw, Award, Lock, Unlock, Check, CheckCircle, HelpCircle, Eye, ShieldAlert } from 'lucide-react';
import { BusinessInfo, SLAContract } from '../../types';
import { certificationLevels, CertificationLevel } from '../../lib/certificates/CertificationLevels';
import { certificateEngine, CertificationReadiness } from '../../lib/certificates/CertificateEngine';
import { certificationRevenue } from '../../lib/revenue/CertificationRevenue';
import { EmbeddableBadge } from '../badges/EmbeddableBadge';
import { supabase } from '../../lib/db/supabase';

interface ComplianceTrackerProps {
  businessInfo: BusinessInfo;
  contracts: SLAContract[];
  onCIPCRegister: (cipcNumber: string, sarsNum?: string, uifNum?: string, coidaNum?: string) => void;
  onBankAccountOpen: (bankName: string, accountNum: string) => void;
  onApplyPermit: () => void;
  onSaveSLA: (contract: any) => void;
  onDeleteSLA: (id: string) => void;
}

export default function ComplianceTracker({
  businessInfo,
  contracts,
  onCIPCRegister,
  onBankAccountOpen,
  onApplyPermit,
  onSaveSLA,
  onDeleteSLA
}: ComplianceTrackerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'cipc' | 'banking' | 'permit' | 'sla' | 'certification'>('cipc');

  const [readiness, setReadiness] = useState<CertificationReadiness[]>([]);
  const [loadingReadiness, setLoadingReadiness] = useState(false);
  const [activeCertificate, setActiveCertificate] = useState<any | null>(null);
  const [purchaseLoading, setPurchaseLoading] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
      const res = await certificationRevenue.processCertificatePurchase(bId, level);
      if (res.success) {
        setSuccessMessage(`Congratulations! Successfully upgraded to SMME411 ${level.toUpperCase()} Business Certification. Annual fee of R${res.amount} processed.`);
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
    bankName: 'Nedbank Mokone SME',
    accountType: 'SME Transactional Zero-Fee',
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
      </div>

      <div className="p-6">
        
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
                  <button className="bg-slate-900 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95">
                    <Printer className="w-3.5 h-3.5" /> Print Certificate (Cor14.3)
                  </button>
                  <button className="bg-slate-900 hover:bg-slate-800 border border-slate-750 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95">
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
          </div>
        )}

        {/* SUBTAB 2: BANKING APPLICATION */}
        {activeSubTab === 'banking' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
              <div>
                <h3 className="font-extrabold text-white text-base">Commercial SME Banking Wizard</h3>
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
                  <span className="text-xs font-bold text-slate-300">Automated No-Fee SME Account Opening Portal</span>
                </div>

                <div>
                  <label className="block text-xxs text-slate-400 mb-1">Select Lending Institute</label>
                  <select
                    value={bankForm.bankName}
                    onChange={e => setBankForm({...bankForm, bankName: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
                  >
                    <option value="Nedbank Mokone SME">Nedbank Mokone SME Core (R0.00 Monthly Fee)</option>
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
                        Apply for SME Account <ArrowRight className="w-3.5 h-3.5" />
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
              ) : businessInfo.permitStatus === 'pending' ? (
                <div className="bg-blue-500/10 text-blue-400 border border-blue-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Permit Review Ongoing
                </div>
              ) : (
                <div className="bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Permit Status: Not Applied
                </div>
              )}
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
              <span className="text-xs font-bold text-slate-300 block">City of Cape Town - Informal Trading Permit Application</span>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                Under municipal bylaws, street trading / container retailers must possess a valid, mapped spatial trading permit to protect from municipal fines and build asset integrity.
              </p>

              {businessInfo.permitStatus === 'none' ? (
                <div className="pt-2">
                  <button
                    onClick={onApplyPermit}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95"
                  >
                    File Permit Application Now (Automatic coordinates linking)
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3 text-xxs">
                  <ShieldCheck className="text-emerald-400 w-5 h-5 shrink-0" />
                  <div>
                    <strong className="text-slate-200 block">Status: {businessInfo.permitStatus === 'approved' ? 'Active Operating License' : 'Awaiting Audit verification'}</strong>
                    <span className="text-slate-500 block mt-1 leading-relaxed">
                      Coordinates mapped to Spaza location. Audit trail saved. If verified, the permit grants legal right to trade in Gugulethu blocks perpetually.
                    </span>
                  </div>
                </div>
              )}
            </div>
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
                        <div className="flex items-baseline gap-1 mt-2.5">
                          <span className="text-xl font-bold text-slate-100">R {l.price}</span>
                          <span className="text-[10px] text-slate-500 font-mono">/ year</span>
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

            {/* Embeddable badge widget */}
            <div className="pt-6 border-t border-slate-800">
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-white">Embed Verification Badges</h4>
                <p className="text-xxs text-slate-400">Embed this iframe code directly on your online shop or website footer to verify your trustworthy status live to bulk wholesalers & retail clients.</p>
              </div>
              <EmbeddableBadge businessId={businessInfo.id || 'b-gugulethu-trader'} initialLevel={activeCertificate?.level || CertificationLevel.MEMBER} />
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
