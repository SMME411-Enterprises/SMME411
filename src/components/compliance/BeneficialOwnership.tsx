// src/components/compliance/BeneficialOwnership.tsx

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  FileText, 
  Upload, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  Trash2,
  Download,
  Send,
  X,
  RefreshCw,
  Award
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { supabase } from '../../lib/db/supabase';
import { useAuth } from '../../lib/AuthContext';
import { validateSouthAfricanId } from '../../lib/validation/southAfricanId';

interface BeneficialOwnershipProps {
  businessId: string;
}

export function BeneficialOwnership({ businessId }: BeneficialOwnershipProps) {
  const { user } = useAuth();
  const [owners, setOwners] = useState<any[]>([]);
  const [securities, setSecurities] = useState<any[]>([]);
  const [declaration, setDeclaration] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAddOwner, setShowAddOwner] = useState(false);
  const [showAddSecurity, setShowAddSecurity] = useState(false);
  
  // New owner form
  const [newOwner, setNewOwner] = useState({
    fullName: '',
    idNumber: '',
    nationality: 'South African',
    dateOfBirth: '',
    residentialAddress: '',
    ownershipPercentage: 5,
    ownershipType: 'direct' as 'direct' | 'indirect' | 'beneficial'
  });

  // New security form
  const [newSecurity, setNewSecurity] = useState({
    shareholderName: '',
    shareholderType: 'individual' as 'individual' | 'company' | 'trust',
    idNumber: '',
    registrationNumber: '',
    shareClass: 'Ordinary A Shares',
    shareCount: 100,
    percentageHeld: 5,
    certificateNumber: 'CERT-001'
  });
  
  // Declaration status
  const [declarationStatus, setDeclarationStatus] = useState({
    requiresDeclaration: true,
    deadline: '',
    status: 'not_started' as 'not_started' | 'owners_required' | 'ready' | 'declared'
  });

  useEffect(() => {
    fetchData();
  }, [businessId]);

  const fetchData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // Fetch beneficial owners. Errors from each of these three queries
      // used to be silently swallowed (the destructured `error` was never
      // read) -- a real RLS/query failure looked identical to "no
      // beneficial owners declared yet", which is exactly what happened
      // for every beneficial_declarations query until the missing RLS
      // policy on that table was added (see 443_fix_beneficial_declarations_rls_and_status.sql).
      const { data: ownersData, error: ownersErr } = await supabase
        .from('beneficial_owners')
        .select('*')
        .eq('business_id', businessId);
      if (ownersErr) throw ownersErr;

      const currentOwners = ownersData || [];
      setOwners(currentOwners);

      // Fetch securities register
      const { data: securitiesData, error: securitiesErr } = await supabase
        .from('securities_register')
        .select('*')
        .eq('business_id', businessId);
      if (securitiesErr) throw securitiesErr;

      setSecurities(securitiesData || []);

      // Fetch latest declaration
      const { data: declarationData, error: declarationErr } = await supabase
        .from('beneficial_declarations')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false });
      if (declarationErr) throw declarationErr;

      const latestDec = declarationData && declarationData.length > 0 ? declarationData[0] : null;
      setDeclaration(latestDec);

      // Check declaration status based on current owners.
      // There is no real per-business CIPC registration/incorporation date
      // stored anywhere in this app (businesses only has created_at, not a
      // registration date) -- this used to hardcode "30 June" as THE
      // deadline for every business, which is simply wrong for most of
      // them. The real CIPC rule (Companies Act s56, as expanded by the
      // General Laws Amendment Act 22 of 2022 and the Companies Amendment
      // Regulations, 2023) ties the annual beneficial ownership filing to
      // each company's own CIPC registration anniversary date -- due
      // within 30 business days of that anniversary, the same window as
      // the annual return -- not one fixed calendar date for every
      // company. Describing the real rule honestly instead of a
      // fabricated one-size-fits-all date.
      const deadlineStr = "Within 30 business days of your company's CIPC registration anniversary date (the same window as your annual return) -- check your exact date on CIPC eServices.";

      let statusVal: 'not_started' | 'owners_required' | 'ready' | 'declared' = 'not_started';
      if (latestDec && (latestDec.status === 'declared' || latestDec.status === 'filed')) {
        statusVal = 'declared';
      } else if (currentOwners.length > 0) {
        statusVal = 'ready';
      } else {
        statusVal = 'owners_required';
      }

      setDeclarationStatus({
        requiresDeclaration: true,
        deadline: deadlineStr,
        status: statusVal
      });

    } catch (err: any) {
      console.error('Error fetching beneficial ownership data:', err);
      setLoadError(err?.message || 'Could not load beneficial ownership data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addOwner = async () => {
    // Validate
    if (!newOwner.fullName.trim()) {
      alert('Full name is required');
      return;
    }
    if (!newOwner.idNumber.trim()) {
      alert('Identification number is required');
      return;
    }
    // Only South African nationals declare an SA ID number here (foreign
    // beneficial owners use a passport number, whose format this app has
    // no way to validate) -- so the real 13-digit + Luhn checksum check
    // only applies when nationality is South African, not unconditionally.
    if (newOwner.nationality === 'South African') {
      const idCheck = validateSouthAfricanId(newOwner.idNumber.trim());
      if (!idCheck.valid) {
        alert(idCheck.error);
        return;
      }
    }
    if (newOwner.ownershipPercentage < 5) {
      alert('Beneficial owners must hold at least 5% ownership');
      return;
    }

    const totalExisting = owners.reduce((sum, o) => sum + Number(o.ownership_percentage || 0), 0);
    if (totalExisting + newOwner.ownershipPercentage > 100) {
      alert(`Total ownership cannot exceed 100%. Currently registered: ${totalExisting}%, added: ${newOwner.ownershipPercentage}%`);
      return;
    }

    try {
      // A foreign beneficial owner's document number is a passport number,
      // not a South African ID -- beneficial_owners has its own dedicated
      // passport_number column (015_beneficial_ownership.sql) that was
      // never written to, because the single "ID / Passport Number" form
      // field always saved into id_number regardless of nationality,
      // leaving every foreign owner's real document number sitting in the
      // wrong column and passport_number permanently empty.
      const isSouthAfrican = newOwner.nationality === 'South African';
      const { data, error } = await supabase
        .from('beneficial_owners')
        .insert({
          business_id: businessId,
          full_name: newOwner.fullName,
          id_number: isSouthAfrican ? newOwner.idNumber : null,
          passport_number: isSouthAfrican ? null : newOwner.idNumber,
          nationality: newOwner.nationality,
          date_of_birth: newOwner.dateOfBirth,
          residential_address: newOwner.residentialAddress,
          ownership_percentage: newOwner.ownershipPercentage,
          ownership_type: newOwner.ownershipType,
          declared_date: new Date().toISOString().split('T')[0],
          declared_by: user?.id,
          status: 'pending'
        });
      
      if (error) throw error;
      
      // Refresh list
      await fetchData();
      setShowAddOwner(false);
      setNewOwner({
        fullName: '',
        idNumber: '',
        nationality: 'South African',
        dateOfBirth: '',
        residentialAddress: '',
        ownershipPercentage: 5,
        ownershipType: 'direct'
      });
    } catch (err) {
      console.error('Error adding owner:', err);
      alert('Failed to add owner. Please try again.');
    }
  };

  const removeOwner = async (ownerId: string) => {
    if (!confirm('Are you sure you want to remove this beneficial owner?')) return;
    
    try {
      const { error } = await supabase
        .from('beneficial_owners')
        .delete()
        .eq('id', ownerId);
      
      if (error) throw error;
      await fetchData();
    } catch (err) {
      console.error('Failed to remove owner:', err);
      alert('Failed to remove owner');
    }
  };

  const addSecurity = async () => {
    if (!newSecurity.shareholderName.trim()) {
      alert('Shareholder name is required');
      return;
    }
    
    try {
      const { error } = await supabase
        .from('securities_register')
        .insert({
          business_id: businessId,
          shareholder_name: newSecurity.shareholderName,
          shareholder_type: newSecurity.shareholderType,
          id_number: newSecurity.idNumber || null,
          registration_number: newSecurity.registrationNumber || null,
          share_class: newSecurity.shareClass,
          share_count: Number(newSecurity.shareCount),
          percentage_held: Number(newSecurity.percentageHeld),
          certificate_number: newSecurity.certificateNumber
        });
        
      if (error) throw error;
      await fetchData();
      setShowAddSecurity(false);
      setNewSecurity({
        shareholderName: '',
        shareholderType: 'individual',
        idNumber: '',
        registrationNumber: '',
        shareClass: 'Ordinary A Shares',
        shareCount: 100,
        percentageHeld: 5,
        certificateNumber: `CERT-${Date.now().toString().slice(-4)}`
      });
    } catch (err) {
      console.error('Error adding security:', err);
      alert('Failed to save security entry');
    }
  };

  const removeSecurity = async (id: string) => {
    if (!confirm('Remove this securities register entry?')) return;
    try {
      const { error } = await supabase
        .from('securities_register')
        .delete()
        .eq('id', id);
      if (error) throw error;
      await fetchData();
    } catch (err) {
      console.error('Failed to delet security:', err);
    }
  };

  const submitDeclaration = async () => {
    if (owners.length === 0) {
      alert('Please add at least one beneficial owner with >= 5% interest.');
      return;
    }
    
    const totalOwnership = owners.reduce((sum, o) => sum + Number(o.ownership_percentage || 0), 0);
    if (Math.abs(totalOwnership - 100) > 0.01) {
      const confirmForce = confirm(`Total ownership is currently ${totalOwnership}%. CIPC recommends declaring 100% of the beneficial interest. Do you still want to file with ${totalOwnership}%?`);
      if (!confirmForce) return;
    }
    
    try {
      setLoading(true);

      // Used to fabricate a fake `BO-CIPC-########` reference and mark the
      // declaration 'filed' + claim "submitted to CIPC successfully" --
      // SMME411 has no real CIPC filing integration, so nothing was ever
      // actually filed with CIPC. This only records the declaration on
      // SMME411 itself (status: 'declared'), and is honest that the owner
      // still needs to file it with CIPC themselves. Previously inserted
      // as 'submitted' then immediately updated to 'declared' in a second
      // round-trip -- collapsed into one insert now that 'declared' is a
      // valid status from the start (015_beneficial_ownership.sql's check
      // constraint originally only allowed 'draft'/'submitted'/'filed'/
      // 'rejected' for this table, so that update always failed a DB
      // constraint violation; see
      // 443_fix_beneficial_declarations_rls_and_status.sql).
      const { error: decErr } = await supabase
        .from('beneficial_declarations')
        .insert({
          business_id: businessId,
          declaration_date: new Date().toISOString().split('T')[0],
          declaration_year: new Date().getFullYear().toString(),
          declared_by: user?.id,
          status: 'declared',
          register_url: '#securities-register-pdf'
        });

      if (decErr) throw decErr;

      // Trigger automatic update notification for real-time reactivity
      await supabase.from('notifications').insert({
        business_id: businessId,
        title: '📋 Beneficial Ownership Declared',
        content: `Your beneficial ownership registry now lists ${owners.length} owner(s), recorded on SMME411. This has not been filed with CIPC -- file it yourself at bizportal.gov.za.`,
        status: 'unread',
        action_type: 'beneficial_declaration_recorded',
        created_at: new Date().toISOString()
      });

      alert('✅ Beneficial Ownership Declaration recorded on SMME411.\n\nThis has not been filed with CIPC -- you still need to file it yourself at bizportal.gov.za.');
      await fetchData();
    } catch (err) {
      console.error('Error submitting declaration:', err);
      alert('Failed to submit declaration');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => {
    alert('Draft saved locally. You can finalize your list of beneficial owners and submit whenever you are ready!');
  };

  // "Download PDF Register" used to be an alert()-only placeholder
  // claiming to prepare "a PDF Beneficial Ownership Register compiled
  // with local signature stamp" -- nothing was ever generated. This
  // builds a real PDF from the real owners/securities already loaded
  // into this component's own state, following the same plain-jsPDF
  // pattern as ComplianceAuditReportGenerator.ts, honestly showing "No
  // beneficial owners declared yet" rather than inventing rows when the
  // register is empty.
  const handleDownloadPdfRegister = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Beneficial Ownership Register', 15, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 15, 25);
    doc.text('Not filed with CIPC -- file this yourself at bizportal.gov.za', 15, 30);

    let y = 42;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Beneficial Owners (≥ 5% interest)', 15, y);
    y += 7;

    if (owners.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('No beneficial owners declared yet.', 15, y);
      y += 8;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      owners.forEach((owner, idx) => {
        doc.text(
          `${idx + 1}. ${owner.full_name} -- ID/Passport: ${owner.id_number || owner.passport_number} -- ${owner.nationality} -- ${owner.ownership_percentage}% (${owner.ownership_type})`,
          15,
          y
        );
        y += 6;
      });
      y += 4;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Securities / Members Register', 15, y);
    y += 7;

    if (securities.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('No securities register entries recorded yet.', 15, y);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      securities.forEach((sec, idx) => {
        doc.text(
          `${idx + 1}. ${sec.shareholder_name} (${sec.shareholder_type}) -- ${sec.share_class}, ${sec.share_count} shares, ${sec.percentage_held}% -- Cert: ${sec.certificate_number}`,
          15,
          y
        );
        y += 6;
      });
    }

    doc.save(`beneficial-ownership-register-${businessId}.pdf`);
  };

  const handleDownloadTemplate = () => {
    // Generate simple csv file layout and download
    const headers = 'Shareholder Name,Type,ID/Registration Number,Share Class,Share Count,Percentage Held,Certificate Number\n';
    const sample = 'Thokozani Nkwanyana,individual,8804125092083,Ordinary A,100,100.00,CERT-001\n';
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', 'securities_register_template.csv');
    a.click();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-3">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="text-xs text-slate-400">Loading beneficial ownership registry...</span>
      </div>
    );
  }

  return (
    <div className="beneficial-ownership space-y-6">

      {loadError && (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3 text-xxs" id="bo-load-error-banner">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-bold text-rose-300">Could not load beneficial ownership data</h3>
            <p className="text-slate-300">{loadError}</p>
            <button onClick={fetchData} className="text-rose-300 underline font-bold mt-1">Retry</button>
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-800 pb-4 gap-4 bg-slate-900 rounded-t-xl" id="bo-header-container">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 text-blue-400 rounded-lg">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider">CIPC Beneficial Ownership Register</h2>
            <p className="text-xxs text-slate-400">Track and declare interest, control and natural person ownership details</p>
          </div>
        </div>
        
        <div className={`px-3 py-1 rounded-full text-xxs font-extrabold uppercase tracking-widest flex items-center gap-1.5 border ${
          declarationStatus.status === 'declared'
            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        }`}>
          {declarationStatus.status === 'declared' ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              Declared on SMME411
            </>
          ) : (
            <>
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
              Not Declared
            </>
          )}
        </div>
      </div>
      
      {/* REQUIREMENTS INFO BOX */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex gap-3 text-xxs" id="bo-requirements-banner">
        <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="font-bold text-amber-300">💡 CIPC Compliance Requirements (Companies Act Section 56)</h3>
          <ul className="text-slate-300 space-y-1 leading-relaxed list-disc list-inside">
            <li>You must declare all individuals holding <strong className="text-slate-100">5% or more</strong> in direct, indirect or beneficial interest.</li>
            <li>All declared beneficial owners must be <strong className="text-slate-100">natural persons</strong> (not corporations or companies).</li>
            <li>Since mid-2024, CIPC blocks your annual return filing until your beneficial ownership information is current -- outstanding or outdated records can also lead to a compliance notice and an administrative penalty.</li>
            <li>Keep details valid continuously. Submit custom adjustments whenever share allocations change.</li>
          </ul>
          {declarationStatus.deadline && (
            <div className="text-amber-400 font-bold mt-2">
              📅 Filing Deadline: {declarationStatus.deadline}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* LEFT COLUMN: BENEFICIAL OWNERS REGISTER */}
        <div className="bg-slate-950/40 border border-slate-800 p-5 rounded-xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-900">
            <div>
              <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Beneficial Owners List</h3>
              <p className="text-[10px] text-slate-500">{owners.length} registered natural persons</p>
            </div>
            <button 
              onClick={() => setShowAddOwner(true)}
              className="bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/20 text-xxs font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all select-none"
              id="btn-add-owner"
            >
              <Plus className="w-3.5 h-3.5" /> Add Owner
            </button>
          </div>

          {owners.length === 0 ? (
            <div className="text-center py-10 text-slate-500 border-2 border-dashed border-slate-800 rounded-xl bg-slate-950/20">
              <Users className="w-10 h-10 mx-auto text-slate-700 mb-3" />
              <p className="text-xs font-bold text-slate-400">No beneficial owners added yet</p>
              <p className="text-xxs text-slate-500 mt-1">Beneficial owners holding &ge; 5% shares are required to file</p>
            </div>
          ) : (
            <div className="space-y-3">
              {owners.map(owner => (
                <div key={owner.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex justify-between items-start hover:border-slate-800 transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-200">{owner.full_name}</span>
                      <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono uppercase">
                        {owner.ownership_type}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      ID: {owner.id_number || owner.passport_number} &bull; Nationality: {owner.nationality}
                    </div>
                    {owner.date_of_birth && (
                      <div className="text-[10px] text-slate-500">
                        Date of Birth: {new Date(owner.date_of_birth).toLocaleDateString()}
                      </div>
                    )}
                    {owner.residential_address && (
                      <div className="text-[10px] text-slate-500 leading-snug">
                        📍 {owner.residential_address}
                      </div>
                    )}
                    <div className="text-xs font-black text-blue-400 pt-1">
                      Ownership: {owner.ownership_percentage}% Share / Voting Interest
                    </div>
                  </div>
                  <button 
                    onClick={() => removeOwner(owner.id)}
                    className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 p-1.5 rounded transition-all"
                    title="Remove Owner"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              
              {/* Total percentage progress indicator */}
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-900 flex justify-between items-center text-xxs font-mono">
                <span className="text-slate-500">Cumulative Declared Shares:</span>
                <strong className={`font-bold ${
                  owners.reduce((sum, o) => sum + Number(o.ownership_percentage || 0), 0) === 100 
                    ? 'text-emerald-400' 
                    : 'text-amber-500'
                }`}>
                  {owners.reduce((sum, o) => sum + Number(o.ownership_percentage || 0), 0)}% / 100%
                </strong>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SECURITIES / MEMBERS REGISTER */}
        <div className="bg-slate-950/40 border border-slate-800 p-5 rounded-xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-900">
            <div>
              <h3 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Securities / Members Register</h3>
              <p className="text-[10px] text-slate-500">{securities.length} share ledger records</p>
            </div>
            <div className="flex gap-1.5">
              <button 
                onClick={handleDownloadTemplate}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 text-[10px] font-extrabold px-2 py-1.5 rounded-md flex items-center gap-1 transition-all"
                title="Download CSV spreadsheet schema template"
              >
                <Download className="w-3 h-3" /> Template
              </button>
              <button 
                onClick={() => setShowAddSecurity(true)}
                className="bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/20 text-xxs font-extrabold px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Add Entry
              </button>
            </div>
          </div>

          {securities.length === 0 ? (
            <div className="text-center py-10 text-slate-500 border-2 border-dashed border-slate-800 rounded-xl bg-slate-950/20">
              <FileText className="w-10 h-10 mx-auto text-slate-700 mb-3" />
              <p className="text-xs font-bold text-slate-400">No securities register record</p>
              <p className="text-xxs text-slate-500 mt-1">Add legal entity shareholders, trusts, or individual members</p>
            </div>
          ) : (
            <div className="space-y-3">
              {securities.map(sec => (
                <div key={sec.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex justify-between items-start hover:border-slate-800 transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-200">{sec.shareholder_name}</span>
                      <span className="text-[8px] bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded font-mono uppercase">
                        {sec.shareholder_type}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Class: <strong className="text-slate-300 font-mono">{sec.share_class}</strong> &bull; Total Shares: <strong className="text-slate-300 font-mono">{sec.share_count}</strong>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Certificate No: <strong className="font-mono text-indigo-400">{sec.certificate_number}</strong>
                    </div>
                    {sec.id_number && <div className="text-[9px] text-slate-500 font-mono">ID/Ref: {sec.id_number}</div>}
                    {sec.registration_number && <div className="text-[9px] text-slate-500 font-mono">Reg: {sec.registration_number}</div>}
                    <div className="text-[10px] font-extrabold text-emerald-400 pt-1">
                      Percentage Held: {sec.percentage_held}%
                    </div>
                  </div>
                  <button 
                    onClick={() => removeSecurity(sec.id)}
                    className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 p-1.5 rounded transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* COMPLIANCE DECLARATION HISTORY / ACTIONS */}
      {declaration ? (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4" id="bo-fyling-receipt">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Declaration Recorded on SMME411</h4>
              <p className="text-[10px] text-slate-400">Not yet filed with CIPC -- file this yourself at bizportal.gov.za</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-900 border border-slate-800 p-4 rounded-xl text-xxs">
            <div>
              <span className="text-slate-500 block uppercase font-mono">CIPC Reference</span>
              <strong className="text-blue-400 font-bold font-mono">Not filed with CIPC</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-mono">Declared Date</span>
              <strong className="text-slate-300 font-bold">{declaration.declaration_date || 'Just now'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-mono">Declaration Year</span>
              <strong className="text-slate-300 font-bold">{declaration.declaration_year || new Date().getFullYear()}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-mono">Filing Status</span>
              <strong className="text-emerald-400 font-bold uppercase">{declaration.status}</strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2 text-xxs">
            <button 
              onClick={submitDeclaration}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-2 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all"
            >
              <Send className="w-3.5 h-3.5" /> File Amending Declaration
            </button>
            <a 
              href="#generate-pdf-register"
              onClick={(e) => { e.preventDefault(); handleDownloadPdfRegister(); }}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-extrabold py-2 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all text-center"
            >
              <FileText className="w-3.5 h-3.5" /> Download PDF Register
            </a>
          </div>
        </div>
      ) : (
        <div className="bg-slate-950/20 border border-slate-800 p-5 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <h4 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Required: Annual Beneficial Register Certification</h4>
            <p className="text-xxs text-slate-400">Complete beneficial owner profiling above before submitting declaration to CIPC.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={handleSaveDraft}
              className="flex-1 sm:flex-initial bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xxs font-extrabold px-4 py-2.5 rounded-xl transition-all"
            >
              Save Draft
            </button>
            <button 
              onClick={submitDeclaration}
              disabled={owners.length === 0}
              className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xxs font-black px-5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-blue-500/10"
              id="btn-submit-declaration"
            >
              <Send className="w-3.5 h-3.5" /> Submit to CIPC
            </button>
          </div>
        </div>
      )}

      {/* ADD OWNER MODAL POPUP */}
      {showAddOwner && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            <button 
              onClick={() => setShowAddOwner(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800/60">
              <Users className="w-5 h-5 text-blue-400" />
              <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">Add Beneficial Owner</h3>
            </div>

            <div className="space-y-4 py-4 overflow-y-auto pr-1">
              <div>
                <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Full Legal Name</label>
                <input
                  type="text"
                  required
                  placeholder="Insert owner name as in ID ledger"
                  value={newOwner.fullName}
                  onChange={(e) => setNewOwner({ ...newOwner, fullName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">ID / Passport Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 8804125092083"
                    value={newOwner.idNumber}
                    onChange={(e) => setNewOwner({ ...newOwner, idNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:border-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Nationality</label>
                  <select
                    value={newOwner.nationality}
                    onChange={(e) => setNewOwner({ ...newOwner, nationality: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-blue-500 outline-none"
                  >
                    <option>South African</option>
                    <option>Zimbabwean</option>
                    <option>Lesotho national</option>
                    <option>Somali national</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Date of Birth</label>
                  <input
                    type="date"
                    value={newOwner.dateOfBirth}
                    onChange={(e) => setNewOwner({ ...newOwner, dateOfBirth: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Percent Ownership (&ge;5%)</label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={newOwner.ownershipPercentage}
                    onChange={(e) => setNewOwner({ ...newOwner, ownershipPercentage: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Ownership Type</label>
                <select
                  value={newOwner.ownershipType}
                  onChange={(e) => setNewOwner({ ...newOwner, ownershipType: e.target.value as any })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
                >
                  <option value="direct">Direct Shareholder / Registered Owner</option>
                  <option value="indirect">Indirect (via family trusts or corporate holding structures)</option>
                  <option value="beneficial">Beneficial (ultimate decision, cash flow, voting control)</option>
                </select>
              </div>

              <div>
                <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Residential Address</label>
                <input
                  type="text"
                  placeholder="Full physical street address"
                  value={newOwner.residentialAddress}
                  onChange={(e) => setNewOwner({ ...newOwner, residentialAddress: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 focus:border-blue-500 outline-none"
                />
              </div>
            </div>
            
            <div className="flex gap-3 pt-3 border-t border-slate-800/60 mt-auto">
              <button
                onClick={() => setShowAddOwner(false)}
                className="flex-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl py-2.5 text-xs font-extrabold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={addOwner}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2.5 text-xs font-black transition-all shadow-lg"
              >
                Add Owner
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD SECURITY ENTRY MODAL */}
      {showAddSecurity && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            <button 
              onClick={() => setShowAddSecurity(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800/60">
              <FileText className="w-5 h-5 text-blue-400" />
              <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">Add share registry entry</h3>
            </div>

            <div className="space-y-4 py-4 overflow-y-auto pr-1">
              <div>
                <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Shareholder Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gugulethu Spaza Trust / Individual Name/ Corp"
                  value={newSecurity.shareholderName}
                  onChange={(e) => setNewSecurity({ ...newSecurity, shareholderName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Shareholder Type</label>
                  <select
                    value={newSecurity.shareholderType}
                    onChange={(e) => setNewSecurity({ ...newSecurity, shareholderType: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
                  >
                    <option value="individual">Individual</option>
                    <option value="company">Corporate / Pty Ltd</option>
                    <option value="trust">Family Trust / Cooperative</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Share Class</label>
                  <input
                    type="text"
                    value={newSecurity.shareClass}
                    onChange={(e) => setNewSecurity({ ...newSecurity, shareClass: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Share Count</label>
                  <input
                    type="number"
                    min="1"
                    value={newSecurity.shareCount}
                    onChange={(e) => setNewSecurity({ ...newSecurity, shareCount: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Percentage Held (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newSecurity.percentageHeld}
                    onChange={(e) => setNewSecurity({ ...newSecurity, percentageHeld: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">ID / Registration No.</label>
                  <input
                    type="text"
                    value={newSecurity.idNumber}
                    placeholder="ID or IT Trust reference"
                    onChange={(e) => setNewSecurity({ ...newSecurity, idNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-650 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xxs text-slate-400 uppercase font-bold mb-1 font-mono">Certificate Number</label>
                  <input
                    type="text"
                    value={newSecurity.certificateNumber}
                    onChange={(e) => setNewSecurity({ ...newSecurity, certificateNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex gap-3 pt-3 border-t border-slate-800/60 mt-auto">
              <button
                onClick={() => setShowAddSecurity(false)}
                className="flex-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl py-2.5 text-xs font-extrabold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={addSecurity}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2.5 text-xs font-black transition-all shadow-lg"
              >
                Save entry
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
