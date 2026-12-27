import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, AlertTriangle, RefreshCw, Lock } from 'lucide-react';
import { supabase } from '@/lib/db/supabase';
import { Card } from '@/components/ui/Card';

interface ConsentRecord {
  id: string;
  consent_type: string;
  consent_given: boolean;
  updated_at: string;
}

interface AuditLog {
  id: string;
  action: string;
  created_at: string;
}

export interface POPIADashboardProps {
  businessId: string;
}

export default function POPIADashboard({ businessId }: POPIADashboardProps) {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  // Tracks whether reads/writes are actually reaching the real
  // popia_consent table, or silently falling back to this browser tab only
  // (e.g. a blocked RLS policy or network failure) -- replaces a
  // previous unconditional "100% SECURE CHECK" badge shown regardless of
  // whether anything was really saved.
  const [syncStatus, setSyncStatus] = useState<'loading' | 'synced' | 'local-only'>('loading');

  useEffect(() => {
    fetchConsents();
  }, [businessId]);

  const fetchConsents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('popia_consent')
        .select('*')
        .eq('business_id', businessId);

      if (error) {
        throw error;
      }

      if (data && data.length > 0) {
        setConsents(data.map((item: any) => ({
          id: String(item.id),
          consent_type: item.consent_type,
          consent_given: !!item.consent_given,
          updated_at: item.updated_at || new Date().toISOString()
        })));
        setSyncStatus('synced');
      } else {
        // Create default consent records
        const defaultConsents = [
          { business_id: businessId, consent_type: 'Ledger Audit Trails Sync', consent_given: true },
          { business_id: businessId, consent_type: 'Marketing Outbound Campaigns', consent_given: false },
          { business_id: businessId, consent_type: 'Third-Party Credit Funder Vetting', consent_given: true }
        ];

        const { data: inserted, error: insertError } = await supabase
          .from('popia_consent')
          .insert(defaultConsents)
          .select();

        if (insertError) throw insertError;

        if (inserted) {
          setConsents(inserted.map((item: any) => ({
            id: String(item.id),
            consent_type: item.consent_type,
            consent_given: !!item.consent_given,
            updated_at: item.updated_at || new Date().toISOString()
          })));
        }
        setSyncStatus('synced');
      }
    } catch (error) {
      console.warn('Failed to fetch consents from Supabase. Falling back to local, non-persisted defaults.', error);
      setConsents([
        { id: '1', consent_type: 'Ledger Audit Trails Sync', consent_given: true, updated_at: new Date().toISOString() },
        { id: '2', consent_type: 'Marketing Outbound Campaigns', consent_given: false, updated_at: new Date().toISOString() },
        { id: '3', consent_type: 'Third-Party Credit Funder Vetting', consent_given: true, updated_at: new Date().toISOString() },
      ]);
      setSyncStatus('local-only');
    } finally {
      setLoading(false);
    }
  };

  const toggleConsent = async (id: string, current: boolean) => {
    setSavingId(id);
    try {
      const { error } = await supabase
        .from('popia_consent')
        .update({
          consent_given: !current,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;

      setSyncStatus('synced');
      setConsents(prev =>
        prev.map(c => c.id === id ? { ...c, consent_given: !current, updated_at: new Date().toISOString() } : c)
      );

      const targetConsent = consents.find(c => c.id === id);
      const consentName = targetConsent ? targetConsent.consent_type : 'preference';

      setAuditLogs(prev => [
        {
          id: Math.random().toString(),
          action: `Consent modified for "${consentName}": ${!current ? 'GRANTED' : 'REVOKED'}`,
          created_at: new Date().toISOString()
        },
        ...prev
      ]);
    } catch (error) {
      console.warn('Failed to update consent preferences on remote Supabase. Updating screen locally only -- this change was NOT saved.', error);
      setSyncStatus('local-only');
      // Local-only: NOT persisted to the server. Reflected honestly in the
      // Compliance Status card and the audit log entry below, instead of
      // silently pretending this was a real, durable save.
      setConsents(prev =>
        prev.map(c => c.id === id ? { ...c, consent_given: !current, updated_at: new Date().toISOString() } : c)
      );

      const targetConsent = consents.find(c => c.id === id);
      const consentName = targetConsent ? targetConsent.consent_type : 'preference';

      setAuditLogs(prev => [
        {
          id: Math.random().toString(),
          action: `Local state updated: "${consentName}" set to ${!current ? 'ENABLED' : 'DISABLED'}`,
          created_at: new Date().toISOString()
        },
        ...prev
      ]);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Card radius="3xl" padding="none" id="popia-dashboard-root" className="p-6 md:p-8 space-y-6 text-slate-100">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-5" id="popia-dashboard-header">
        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl">
          <Shield className="w-6 h-6 text-indigo-400" />
        </div>
        <div>
          <span className="text-[10px] bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full font-mono font-bold text-indigo-400">ZA POPI ACT COMPLIANCE</span>
          <h2 className="text-lg font-black uppercase tracking-tight text-slate-100 mt-1">POPIA Data Protection Dashboard</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="popia-stats-row">
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
          <span className="text-xxs font-mono text-slate-500 uppercase tracking-wider block">Sync Status</span>
          <div className="flex items-center gap-2 mt-2">
            {syncStatus === 'synced' ? (
              <>
                <CheckCircle className="w-5 h-5 text-emerald-400" />
                <span className="text-sm font-bold text-slate-100">Saved to your account</span>
              </>
            ) : syncStatus === 'local-only' ? (
              <>
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <span className="text-sm font-bold text-slate-100">Local only -- not saved</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-5 h-5 text-slate-500 animate-spin" />
                <span className="text-sm font-bold text-slate-100">Checking...</span>
              </>
            )}
          </div>
        </div>
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
          <span className="text-xxs font-mono text-slate-500 uppercase tracking-wider block">Consent Locks</span>
          <div className="flex items-center gap-2 mt-2">
            <Lock className="w-5 h-5 text-indigo-400" />
            <span className="text-sm font-bold text-slate-100">{consents.filter(c => c.consent_given).length} Active Agreements</span>
          </div>
        </div>
      </div>

      <div className="space-y-4" id="popia-consent-management-section">
        <h3 className="font-extrabold text-slate-100 text-xs uppercase tracking-wider font-mono">My Active Personal Consents</h3>
        <p className="text-xxs text-slate-400 leading-relaxed max-w-xl">
          Under South African POPIA regulations, you hold sovereign authority to enable or terminate standard data sharing tunnels at any point.
        </p>

        <div className="space-y-3" id="consent-options-wrapper">
          {consents.map(consent => (
            <div key={consent.id} className="flex items-center justify-between p-4 bg-slate-950 rounded-2xl border border-slate-800 transition hover:border-slate-800" id={`consent-row-${consent.id}`}>
              <div>
                <h4 className="font-bold text-xs text-slate-200">{consent.consent_type}</h4>
                <p className="text-xxs text-slate-500 pt-0.5">Last updated: {new Date(consent.updated_at).toLocaleString()}</p>
              </div>
              <button
                onClick={() => toggleConsent(consent.id, consent.consent_given)}
                disabled={savingId !== null}
                className={`text-xxs font-mono font-bold uppercase py-2 px-4 rounded-xl border transition-all cursor-pointer ${
                  consent.consent_given 
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 hover:bg-emerald-500/20' 
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                }`}
                id={`btn-toggle-consent-${consent.id}`}
              >
                {savingId === consent.id ? 'Saving...' : consent.consent_given ? '✓ CONSENT OK' : '✕ DISABLED'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2" id="popia-footer-actions-grid">
        <div className="space-y-3" id="popia-audit-logs-column">
          <h4 className="font-extrabold text-slate-100 text-xxs uppercase tracking-wider font-mono">POPIA Security Audit Trail</h4>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 max-h-[140px] overflow-y-auto space-y-2 font-mono scrollbar-thin" id="audit-trail-scroller">
            {auditLogs.length === 0 ? (
              <p className="text-[10px] text-slate-500 italic">No consent changes yet in this session.</p>
            ) : (
              auditLogs.map(log => (
                <div key={log.id} className="text-[10px] text-slate-400 border-b border-slate-900 pb-1.5" id={`audit-log-${log.id}`}>
                  <span className="text-indigo-400 block font-bold">[{new Date(log.created_at).toLocaleTimeString()}]</span>
                  <span className="block mt-0.5">{log.action}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between gap-4" id="privacy-leverage-box">
          <div>
            <h4 className="font-extrabold text-slate-100 text-xxs uppercase tracking-wider font-mono flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Direct Data Sovereignty Tools
            </h4>
            <p className="text-xxs text-slate-400 pt-1.5 leading-relaxed">
              Export your data or request a permanent erasure of your records from the <strong className="text-slate-300">Data Subject Rights</strong> tab on the left.
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
