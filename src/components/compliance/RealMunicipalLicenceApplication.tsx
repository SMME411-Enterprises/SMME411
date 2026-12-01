// src/components/compliance/RealMunicipalLicenceApplication.tsx
//
// Distinct from the "Informal Trading Readiness Checklist" elsewhere in
// ComplianceTracker.tsx, which is an intentionally self-reported,
// not-a-real-permit preparation tool. This component is the real pipeline:
// src/lib/integrations/municipal/municipal-integration.ts persists a real
// licence_applications row (supabase/migrations/448_licence_applications.sql)
// and a platform admin (src/components/admin/MunicipalPermitReviewPanel.tsx)
// records a real approve/reject decision against it -- there is no
// per-municipality staff login yet, so admin review is the honest
// stand-in rather than pretending a municipality itself decided.
import React, { useEffect, useState, useCallback } from 'react';
import { Landmark, Send, RefreshCw, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { StatusBadge } from '../ui/StatusBadge';
import { Card } from '../ui/Card';

interface RealMunicipalLicenceApplicationProps {
  businessId?: string;
}

interface LicenceApplicationRow {
  application_id: string;
  municipality_id: string;
  licence_type: string;
  status: 'pending' | 'approved' | 'rejected';
  decision_notes: string | null;
  decided_at: string | null;
  created_at: string;
}

const MUNICIPALITIES = [
  { id: 'cpt', name: 'City of Cape Town' },
  { id: 'jhb', name: 'City of Johannesburg' },
  { id: 'etu', name: 'eThekwini' },
  { id: 'tsh', name: 'City of Tshwane' },
  { id: 'nmb', name: 'Nelson Mandela Bay' }
];

const LICENCE_TYPES = [
  { id: 'informal', label: 'Informal Trading Permit' },
  { id: 'food', label: 'Food Handling Certificate' },
  { id: 'zoning', label: 'Spatial Zoning Consent' },
  { id: 'general', label: 'General Operating Licence' }
];

export function RealMunicipalLicenceApplication({ businessId }: RealMunicipalLicenceApplicationProps) {
  const [municipalityId, setMunicipalityId] = useState('cpt');
  const [licenceType, setLicenceType] = useState('informal');
  const [applications, setApplications] = useState<LicenceApplicationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const data = await api.get<{ success: boolean; applications: LicenceApplicationRow[] }>(`/municipal/licence/status/${businessId}`);
      setApplications(data?.applications || []);
    } catch (err: any) {
      console.warn('Failed to load licence application status:', err);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSubmit = async () => {
    if (!businessId) {
      setError('No business record is linked to this account yet.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.post('/municipal/licence/apply', {
        businessId,
        municipalityId,
        licenceType,
        applicationData: {}
      });
      await loadStatus();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit the application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-950/60 border border-indigo-500/20 rounded-2xl p-5 space-y-4" id="real-municipal-licence-application">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
          <Landmark className="w-4 h-4 text-indigo-400" />
          Submit a Real Municipal Application
        </h4>
        <button
          type="button"
          onClick={loadStatus}
          className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
          title="Refresh status"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
      <p className="text-xxs text-slate-400 leading-relaxed">
        This is separate from the self-reported checklist above: it submits a real, persisted application that a
        platform reviewer approves or rejects (there is no per-municipality staff login yet, so a platform
        administrator stands in for the municipality). Processing is not instant.
      </p>

      {error && (
        <div className="flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg p-2.5 text-xxs">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <select
          value={municipalityId}
          onChange={(e) => setMunicipalityId(e.target.value)}
          className="flex-1 bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-indigo-500 cursor-pointer"
        >
          {MUNICIPALITIES.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select
          value={licenceType}
          onChange={(e) => setLicenceType(e.target.value)}
          className="flex-1 bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-indigo-500 cursor-pointer"
        >
          {LICENCE_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <button
          type="button"
          disabled={submitting || !businessId}
          onClick={handleSubmit}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xxs uppercase rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" /> {submitting ? 'Submitting...' : 'Submit Application'}
        </button>
      </div>

      {applications.length > 0 && (
        <div className="space-y-2 border-t border-slate-900 pt-3">
          <span className="text-[10px] font-mono text-slate-500 uppercase block">Your Real Applications</span>
          {applications.map((app) => (
            <Card key={app.application_id} radius="xl" padding="none" className="flex items-center justify-between px-3 py-2 text-xxs">
              <div>
                <span className="text-slate-200 font-semibold">
                  {LICENCE_TYPES.find(t => t.id === app.licence_type)?.label || app.licence_type}
                </span>
                <span className="text-slate-500 ml-2">{app.municipality_id.toUpperCase()}</span>
                {app.decision_notes && <p className="text-slate-500 mt-0.5">"{app.decision_notes}"</p>}
              </div>
              <StatusBadge
                label={app.status}
                tone={app.status === 'approved' ? 'success' : app.status === 'rejected' ? 'error' : 'warning'}
                size="xs"
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
export default RealMunicipalLicenceApplication;
