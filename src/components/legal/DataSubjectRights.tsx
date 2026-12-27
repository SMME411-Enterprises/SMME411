// src/components/legal/DataSubjectRights.tsx
import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Download, 
  Trash2, 
  FileLock2, 
  Sliders, 
  HelpCircle, 
  ClipboardCheck, 
  Users, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';
import { supabase } from '../../lib/db/supabase';
import { Card } from '../ui/Card';
import { exportUserData, deleteUserData } from '../../lib/compliance/gdpr-popia';
import { safeStorage as localStorage } from '../../lib/safeStorage';

interface DataSubjectRightsProps {
  businessId: string;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function DataSubjectRights({ businessId, triggerNotification }: DataSubjectRightsProps) {
  const [consents, setConsents] = useState({
    marketing: false,
    analytics: true,
    creditSharing: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [hasConfirmDelete, setHasConfirmDelete] = useState(false);

  // Load saved consent settings if any
  useEffect(() => {
    const saved = localStorage.getItem(`consent_${businessId}`);
    if (saved) {
      setConsents(JSON.parse(saved));
    }
  }, [businessId]);

  const exportData = async () => {
    setIsLoading(true);
    if (triggerNotification) {
      triggerNotification("Compiling Ledger Archive...", "Generating your POPIA data export bundle.", "info");
    }

    try {
      const fullExportBundle = await exportUserData(businessId);
      const blob = new Blob([JSON.stringify(fullExportBundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smme411-popia-export-${businessId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setIsLoading(false);
      if (triggerNotification) {
        triggerNotification("Export Complete ✓", "POPIA portfolio download initiated inside your browser.", "success");
      }
    } catch (e) {
      console.error("Export failed:", e);
      setIsLoading(false);
      if (triggerNotification) {
        triggerNotification("Export Failed", "Failed to compile compliant package.", "alert");
      }
    }
  };

  const deleteAccount = async () => {
    if (!hasConfirmDelete) {
      setHasConfirmDelete(true);
      return;
    }

    if (triggerNotification) {
      triggerNotification("Redacting Profile...", "Wiping all structured registries and files under POPIA section 7.", "alert");
    }

    try {
      await deleteUserData(businessId, 'DELETE MY DATA');
      // Clear associated local records
      localStorage.removeItem(`consent_${businessId}`);
      localStorage.removeItem(`supabase_businesses`);
      localStorage.removeItem(`supabase_business_passports`);
      localStorage.removeItem(`supabase_sales`);
      
      if (triggerNotification) {
        triggerNotification("Profile Purged Permanently", "All PII registers successfully redacted.", "success");
      }
      
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (e) {
      console.error("Deletion failed:", e);
      if (triggerNotification) {
        triggerNotification("Redaction Failed", "Failed to complete security erasure.", "alert");
      }
    }
  };

  const manageConsent = async (consentType: keyof typeof consents, value: boolean) => {
    const updated = {
      ...consents,
      [consentType]: value
    };
    setConsents(updated);
    localStorage.setItem(`consent_${businessId}`, JSON.stringify(updated));

    // Previously wrote to a `consents` table that does not exist anywhere
    // in this codebase's migrations, and never checked the write's `error`
    // -- so "Consent Registered" fired unconditionally even though nothing
    // was ever actually saved. Writes to the real popia_consent table
    // (the same one POPIADashboard.tsx uses) instead, and only claims
    // success when the write actually succeeds.
    const { error } = await supabase.from('popia_consent').upsert({
      business_id: businessId,
      consent_type: consentType,
      consent_given: value,
      updated_at: new Date().toISOString()
    }, { onConflict: 'business_id,consent_type' });

    if (triggerNotification) {
      if (error) {
        console.warn('Failed to save consent preference to popia_consent:', error);
        triggerNotification(
          "Consent Not Saved",
          `Could not save your preference for ${consentType} -- saved in this browser only. Try again later.`,
          "alert"
        );
      } else {
        triggerNotification(
          "Consent Registered ✓",
          `POPIA profile preferences for ${consentType} updated.`,
          "success"
        );
      }
    }
  };

  return (
    <Card radius="3xl" padding="none" className="p-5 shadow-xl space-y-6" id="popia-compliance-card">
      
      {/* CARD BANNER */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="p-2 bg-emerald-600/10 text-emerald-400 rounded-lg">
          <FileLock2 className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h3 className="font-extrabold text-slate-100 text-base">ZA POPIA Client Data Protection</h3>
          <p className="text-xxs text-slate-400 font-sans mt-0.5">Control your statutory data subject rights in compliance with Act 4 of 2013</p>
        </div>
      </div>

      {/* POPIA DIRECTIVE DESCRIPTION */}
      <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5 text-xxs leading-relaxed font-sans text-slate-400">
        <div className="flex items-center gap-1.5 font-bold text-slate-100 uppercase text-[10px] font-mono mb-1">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Active Statutory Protections</span>
        </div>
        <p>
          SMME411 operates on strict decentralized storage guidelines. Under South African POPIA regulations, you retain absolute authority to export, restrict sharing, or request immediate redaction of your ledger records.
        </p>
        <div className="flex flex-wrap gap-2 pt-1 font-mono text-[9px] font-black uppercase text-indigo-400">
          <span className="bg-slate-900 py-0.5 px-2 rounded border border-slate-800">Section 23: Access Rights</span>
          <span className="bg-slate-900 py-0.5 px-2 rounded border border-slate-800">Section 24: Rectification</span>
          <span className="bg-slate-900 py-0.5 px-2 rounded border border-slate-800">Section 11: Objections</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* EXPORT AND DATA INDICATION */}
        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-3 text-xxs font-sans">
          <div className="space-y-1 text-left">
            <span className="font-extrabold text-slate-100 text-xs block">Export Portable File Format</span>
            <p className="text-slate-400 leading-normal">
              Download your continuous spaza ledger audits, verified B-BBEE affidavits, and historical Trust Snapshots in a portable structured JSON format.
            </p>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 space-y-1.5 font-mono text-[9px] text-slate-500">
            <span className="text-slate-300 block font-bold uppercase">Archive Composition:</span>
            <span className="block">✓ Interactive registers (CIPC)</span>
            <span className="block">✓ Daily Operations transactions ledger</span>
            <span className="block">✓ Historical Trust score snapshot series</span>
          </div>

          <button
            onClick={exportData}
            disabled={isLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-600 text-white font-black py-2 rounded-xl text-xxs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition-all active:scale-[0.98]"
          >
            <Download className="w-3.5 h-3.5" />
            {isLoading ? 'Compiling Package...' : 'Download My Full Portfolio (JSON)'}
          </button>
        </div>

        {/* CONSENT PREFERENCES */}
        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-3 text-xxs font-sans">
          <div className="space-y-1 text-left">
            <span className="font-extrabold text-slate-100 text-xs block">Manage consent profile</span>
            <p className="text-slate-400 leading-normal">
              Establish matching and marketing integrations. Revoking consent will restrict automatic SMME debt matching channels.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/40 border border-slate-800 cursor-pointer select-none">
              <span className="text-slate-300 font-medium">Allow Wholesale Credit Enquiries</span>
              <input 
                type="checkbox" 
                checked={consents.creditSharing} 
                onChange={(e) => manageConsent('creditSharing', e.target.checked)}
                className="w-4 h-4 text-emerald-500 bg-slate-950 border-slate-800 rounded focus:ring-emerald-500 focus:ring-2"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/40 border border-slate-800 cursor-pointer select-none">
              <span className="text-slate-300 font-medium">Automatic Funder Leads Matching</span>
              <input 
                type="checkbox" 
                checked={consents.analytics} 
                onChange={(e) => manageConsent('analytics', e.target.checked)}
                className="w-4 h-4 text-emerald-500 bg-slate-950 border-slate-800 rounded focus:ring-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/40 border border-slate-800 cursor-pointer select-none">
              <span className="text-slate-300 font-medium">Regional Donor Marketing Broadcasts</span>
              <input 
                type="checkbox" 
                checked={consents.marketing} 
                onChange={(e) => manageConsent('marketing', e.target.checked)}
                className="w-4 h-4 text-emerald-500 bg-slate-950 border-slate-800 rounded focus:ring-emerald-500"
              />
            </label>
          </div>
        </div>
      </div>

      {/* PERMANENT REDACTION PANEL */}
      <div className="bg-rose-950/10 border-2 border-dashed border-rose-500/25 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xxs font-sans leading-relaxed">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-rose-400 font-black uppercase text-[10px] font-mono">
            <AlertTriangle className="w-4 h-4 animate-pulse" />
            <span>Right to be Forgotten (Section 24)</span>
          </div>
          <p className="text-slate-400 max-w-lg leading-normal">
            Request permanent erasure of all structured data files, transaction histories, B-BBEE sworn certificates, and linked bank accounts mapping coordinates. <strong>This action is irreversible.</strong>
          </p>
        </div>

        <button
          onClick={deleteAccount}
          className={`py-2 px-4 rounded-xl font-bold uppercase tracking-wider text-[10px] transition-all whitespace-nowrap self-start sm:self-center shadow ${
            hasConfirmDelete 
              ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
              : 'bg-transparent border border-rose-500/40 hover:bg-rose-500/10 text-rose-400'
          }`}
        >
          {hasConfirmDelete ? 'Yes, Confirmed Erasure ✕' : 'Request Registry Redaction'}
        </button>
      </div>

    </Card>
  );
}
