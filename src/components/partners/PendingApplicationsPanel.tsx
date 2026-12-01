// src/components/partners/PendingApplicationsPanel.tsx
//
// Admin-only review panel for partner_applications rows submitted via the
// public PartnerApplicationForm.tsx -> POST /api/partners/applications.
// Self-contained (own fetch/approve/reject logic) so it can be mounted
// into PartnerPortal.tsx without touching that file's existing state.
// Approving calls the real POST /applications/:id/approve route, which
// creates a genuine agency_partners row via the same createAgencyPartner()
// path admin "Add Partner" uses -- never a client-side fabricated success.
import React, { useEffect, useState } from 'react';
import { Inbox, Check, X, Loader2, AlertTriangle } from 'lucide-react';
import { agencyDistributionNetwork } from '../../lib/partners/AgencyDistribution';
import { Card } from '../ui/Card';

export function PendingApplicationsPanel() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadApplications = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await agencyDistributionNetwork.getApplications('pending');
      setApplications(rows);
    } catch (err: any) {
      setLoadError(err?.message || 'Could not load pending applications.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleApprove = async (applicationId: string) => {
    setActioningId(applicationId);
    try {
      await agencyDistributionNetwork.approveApplication(applicationId);
      setApplications((prev) => prev.filter((a) => a.id !== applicationId));
    } catch (err: any) {
      setLoadError(err?.message || 'Could not approve application.');
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (applicationId: string) => {
    setActioningId(applicationId);
    try {
      await agencyDistributionNetwork.rejectApplication(applicationId, rejectReason.trim() || undefined);
      setApplications((prev) => prev.filter((a) => a.id !== applicationId));
      setRejectingId(null);
      setRejectReason('');
    } catch (err: any) {
      setLoadError(err?.message || 'Could not reject application.');
    } finally {
      setActioningId(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 flex items-center gap-2 text-xs text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading pending partner applications...
      </div>
    );
  }

  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Inbox className="w-4 h-4 text-amber-400" /> Pending Partner Applications
          {applications.length > 0 && (
            <span className="text-[10px] font-mono bg-amber-900/40 text-amber-300 border border-amber-800/50 px-1.5 py-0.5 rounded">
              {applications.length}
            </span>
          )}
        </h2>
      </div>

      {loadError && (
        <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-3 flex items-start gap-2 text-xs text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {loadError}
        </div>
      )}

      {applications.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono">No pending applications -- you're all caught up.</p>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <Card key={app.id} padding="sm" className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-slate-100">{app.businessName}</p>
                  <p className="text-xs text-slate-400">{app.contactName} &middot; {app.contactEmail}{app.contactPhone ? ` · ${app.contactPhone}` : ''}</p>
                  {app.partnerType && (
                    <span className="inline-block text-[9px] font-mono uppercase bg-indigo-950/50 text-indigo-300 border border-indigo-900/40 px-1.5 py-0.5 rounded">
                      {app.partnerType}
                    </span>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleApprove(app.id)}
                    disabled={actioningId === app.id}
                    className="p-2 bg-emerald-900/40 hover:bg-emerald-900/70 border border-emerald-800/50 rounded-lg text-emerald-300 disabled:opacity-50"
                    title="Approve and create partner"
                  >
                    {actioningId === app.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setRejectingId(rejectingId === app.id ? null : app.id)}
                    disabled={actioningId === app.id}
                    className="p-2 bg-red-900/40 hover:bg-red-900/70 border border-red-800/50 rounded-lg text-red-300 disabled:opacity-50"
                    title="Reject"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {app.message && (
                <p className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-lg p-2.5">{app.message}</p>
              )}

              {rejectingId === app.id && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason (optional)"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-red-600"
                  />
                  <button
                    onClick={() => handleReject(app.id)}
                    disabled={actioningId === app.id}
                    className="px-3 py-1.5 bg-red-900/60 hover:bg-red-900 border border-red-800 text-[10px] font-mono font-bold text-red-100 rounded-lg disabled:opacity-50"
                  >
                    Confirm reject
                  </button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
