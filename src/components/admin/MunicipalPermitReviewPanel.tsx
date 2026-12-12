// src/components/admin/MunicipalPermitReviewPanel.tsx
//
// The real municipal trading-licence pipeline (src/lib/integrations/
// municipal/municipal-integration.ts + backend/routes/municipal.js) could
// accept an application and report its status, but nothing anywhere could
// ever move an application out of 'pending' -- there was no review/decide
// endpoint and no admin screen to use one (onboarding/pipeline audit item
// #11). This panel is that missing decision step. There is no real
// per-municipality staff identity/tenant mapping yet (see
// MunicipalityOS.tsx's own disclosure that municipality-to-business
// linkage isn't built out), so this is gated as a platform-admin action
// behind requireAdminRole, the same gating already used for funder loan
// decisions and disbursement confirmation elsewhere in this app -- not a
// per-municipality self-service screen.
import React, { useEffect, useState, useCallback } from 'react';
import { Building2, CheckCircle2, XCircle, RefreshCw, Clock, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { StatusBadge } from '../ui/StatusBadge';
import { Card } from '../ui/Card';

interface LicenceApplication {
  id: string;
  application_id: string;
  business_id: string;
  municipality_id: string;
  licence_type: string;
  status: 'pending' | 'approved' | 'rejected';
  decision_notes: string | null;
  decided_at: string | null;
  created_at: string;
  businesses?: { business_name?: string; location?: string } | null;
}

const LICENCE_TYPE_LABEL: Record<string, string> = {
  informal: 'Informal Trading Permit',
  food: 'Food Handling Certificate',
  liquor: 'Liquor Licence',
  zoning: 'Spatial Zoning Consent',
  general: 'General Operating Licence'
};

export function MunicipalPermitReviewPanel() {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [applications, setApplications] = useState<LicenceApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = statusFilter === 'all' ? '' : `?status=${statusFilter}`;
      const data = await api.get<{ success: boolean; applications: LicenceApplication[] }>(`/municipal/licence/applications${query}`);
      setApplications(data?.applications || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load licence applications.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleDecide = async (applicationId: string, decision: 'approved' | 'rejected') => {
    setDecidingId(applicationId);
    try {
      await api.post(`/municipal/licence/${applicationId}/decide`, {
        decision,
        notes: notesDraft[applicationId] || undefined
      });
      await loadApplications();
    } catch (err: any) {
      setError(err?.message || `Failed to record decision for ${applicationId}.`);
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <div className="space-y-5" id="municipal-permit-review-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400" />
            Municipal Permit Review
          </h3>
          <p className="text-xxs text-slate-500 font-mono mt-1">
            Real trading-licence applications submitted via /municipal/licence/apply. There is no per-municipality
            staff login yet, so this platform-admin queue is the only place a decision can be recorded.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-slate-900 border border-slate-800 text-slate-200 text-xs font-mono rounded-lg px-3 py-2 outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All</option>
          </select>
          <button
            type="button"
            onClick={loadApplications}
            className="p-2 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl p-3 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-slate-500 text-xs font-mono">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="text-center py-10 text-slate-500 text-xs font-mono border border-slate-900 rounded-2xl bg-slate-950/40">
          No {statusFilter === 'all' ? '' : statusFilter} licence applications.
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <Card key={app.id} radius="2xl" padding="sm" className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-100">
                      {app.businesses?.business_name || app.business_id}
                    </span>
                    <StatusBadge
                      label={app.status}
                      tone={app.status === 'approved' ? 'success' : app.status === 'rejected' ? 'error' : 'warning'}
                      size="xs"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {LICENCE_TYPE_LABEL[app.licence_type] || app.licence_type} · {app.municipality_id.toUpperCase()} · {app.application_id}
                  </p>
                </div>
                <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(app.created_at).toLocaleDateString()}
                </span>
              </div>

              {app.status === 'pending' ? (
                <div className="flex flex-col sm:flex-row gap-2 border-t border-slate-900 pt-3">
                  <input
                    type="text"
                    placeholder="Decision notes (optional)"
                    value={notesDraft[app.application_id] || ''}
                    onChange={(e) => setNotesDraft(prev => ({ ...prev, [app.application_id]: e.target.value }))}
                    className="flex-1 bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={decidingId === app.application_id}
                    onClick={() => handleDecide(app.application_id, 'approved')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xxs uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={decidingId === app.application_id}
                    onClick={() => handleDecide(app.application_id, 'rejected')}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xxs uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              ) : (
                <div className="text-[10px] text-slate-400 font-mono border-t border-slate-900 pt-3">
                  Decided {app.decided_at ? new Date(app.decided_at).toLocaleString() : ''}
                  {app.decision_notes ? ` -- "${app.decision_notes}"` : ''}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
export default MunicipalPermitReviewPanel;
