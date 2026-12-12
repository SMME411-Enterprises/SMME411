// src/components/admin/VerificationReviewQueue.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Building2
} from 'lucide-react';
import { api } from '../../lib/api/APIClient';

interface VerificationRequestRow {
  id: string;
  business_id: string;
  verification_type: 'cipc' | 'sars' | 'identity' | 'bank' | 'address';
  document_urls: string[];
  status: 'pending' | 'processing' | 'review' | 'verified' | 'rejected' | 'expired';
  metadata?: Record<string, any>;
  review_notes?: string | null;
  created_at: string;
  businesses?: { id: string; business_name: string; location: string; industry: string } | null;
}

const TYPE_LABEL: Record<string, string> = {
  cipc: 'CIPC Registration',
  sars: 'SARS Tax',
  identity: 'Identity (ID)',
  bank: 'Bank Statement',
  address: 'Address'
};

// The other half of the honest "queued for manual review" pipeline built
// into backend/routes/trust/verification.js's /submit and
// /bank-statement/upload -- until this existed, a real document a real
// user uploaded had no way to ever leave 'pending', since nothing anywhere
// could approve or reject it. Backed by PUT /api/admin/verification/queue
// and POST /api/admin/verification/:id/approve|reject
// (backend/routes/admin/verification-review.js), gated server-side by
// requireAdminRole -- this panel is only reachable at all from within
// CommandCentre, which is itself admin-only.
export function VerificationReviewQueue() {
  const [requests, setRequests] = useState<VerificationRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'pending,processing' | 'verified' | 'rejected' | 'all'>('pending,processing');
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api.get<{ success: boolean; requests: VerificationRequestRow[] }>(`/admin/verification/queue?status=${statusFilter}`)
      .then(res => setRequests(res.requests || []))
      .catch(err => setError(err?.message || 'Failed to load verification queue'))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (id: string) => {
    setActingId(id);
    try {
      await api.post(`/admin/verification/${id}/approve`, {});
      load();
    } catch (err: any) {
      setError(err?.message || 'Failed to approve request');
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) return;
    setActingId(id);
    try {
      await api.post(`/admin/verification/${id}/reject`, { reason: rejectReason.trim() });
      setRejectingId(null);
      setRejectReason('');
      load();
    } catch (err: any) {
      setError(err?.message || 'Failed to reject request');
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-mono text-xs text-slate-300 shadow-2xl">
      <div className="bg-slate-900 px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider">
              Document Verification Queue
            </h4>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Real CIPC/SARS/ID/bank documents submitted by traders, queued for manual review -- no automated extraction is performed.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-950 border border-slate-800 p-1 rounded-lg flex items-center gap-1">
            {([
              { key: 'pending,processing', label: 'Pending' },
              { key: 'verified', label: 'Approved' },
              { key: 'rejected', label: 'Rejected' },
              { key: 'all', label: 'All' }
            ] as const).map(f => (
              <button
                key={f.key}
                onClick={() => setStatusFilter(f.key)}
                className={`px-2.5 py-1 text-[9px] font-extrabold uppercase rounded-md transition-all cursor-pointer ${
                  statusFilter === f.key ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            onClick={load}
            className="p-2 bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
            title="Reload"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-rose-500/5 border border-rose-500/15 rounded-xl flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-rose-200/90">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-500">Loading queue...</div>
      ) : requests.length === 0 ? (
        <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center space-y-3">
          <FileText className="w-8 h-8 text-slate-700" />
          <p className="font-bold text-slate-400">No requests in this view</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-900">
          {requests.map(r => (
            <div key={r.id} className="p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px] font-bold text-indigo-300">
                      {TYPE_LABEL[r.verification_type] || r.verification_type}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                      r.status === 'verified' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' :
                      r.status === 'rejected' ? 'bg-rose-500/10 text-rose-400 border-rose-500/25' :
                      r.status === 'review' && r.metadata?.disputeReason ? 'bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/25' :
                      'bg-amber-500/10 text-amber-400 border-amber-500/25'
                    }`}>
                      {r.status === 'verified' && <CheckCircle2 className="w-2.5 h-2.5" />}
                      {r.status === 'rejected' && <XCircle className="w-2.5 h-2.5" />}
                      {(r.status === 'pending' || r.status === 'processing' || r.status === 'review') && <Clock className="w-2.5 h-2.5" />}
                      {r.status === 'review' && r.metadata?.disputeReason ? 'disputed' : r.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-200 font-bold text-[12px]">
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    {r.businesses?.business_name || 'Unknown business'}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {r.businesses?.location || 'Location unknown'} · Submitted {new Date(r.created_at).toLocaleString()}
                  </div>
                  {r.metadata?.disputeReason && (
                    <div className="text-[10px] text-fuchsia-300/90 bg-fuchsia-500/5 border border-fuchsia-500/20 rounded-lg px-2 py-1.5 mt-1 max-w-md">
                      <span className="font-extrabold uppercase block mb-0.5">Business's dispute reason</span>
                      {r.metadata.disputeReason}
                      {r.review_notes && (
                        <div className="mt-1 text-slate-400">
                          <span className="font-bold text-slate-300">Original rejection reason:</span> {r.review_notes}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {(r.status === 'pending' || r.status === 'processing' || r.status === 'review') && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(r.id)}
                      disabled={actingId === r.id}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer"
                    >
                      {actingId === r.id ? 'Working...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => { setRejectingId(rejectingId === r.id ? null : r.id); setRejectReason(''); }}
                      disabled={actingId === r.id}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-rose-900/50 text-rose-400 disabled:opacity-50 rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>

              {r.document_urls && r.document_urls.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {r.document_urls.map((url, i) => (
                    <a
                      key={i}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      Document {i + 1} <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                </div>
              )}

              {rejectingId === r.id && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    placeholder="Reason for rejection (shown in the trader's review notes)"
                    className="flex-grow bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/50"
                  />
                  <button
                    onClick={() => handleReject(r.id)}
                    disabled={!rejectReason.trim() || actingId === r.id}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer shrink-0"
                  >
                    Confirm Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default VerificationReviewQueue;
