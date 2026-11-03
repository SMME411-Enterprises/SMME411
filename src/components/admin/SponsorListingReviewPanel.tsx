// src/components/admin/SponsorListingReviewPanel.tsx
//
// The sponsor strip (src/components/sponsors/SlidingSponsorStrip.tsx) and
// its backend (backend/routes/sponsors.js) already handle payment
// confirmation correctly via the real Payfast ITN webhook -- but until
// now there was no screen anywhere for an operator to see unpaid/stuck
// listings or to pull a live listing down (abuse, a bad link, a
// chargeback). This is that missing admin review surface (onboarding/
// pipeline audit item #12). There is no real sponsor-user identity/auth
// system yet (see supabase/migrations/432_investors_and_sponsor_
// listings.sql's own note), so this is a platform-admin action, the same
// gating used for every other admin-only surface in this app.
import React, { useEffect, useState, useCallback } from 'react';
import { Megaphone, CheckCircle2, XCircle, RefreshCw, AlertTriangle, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { StatusBadge } from '../ui/StatusBadge';

interface SponsorListingRow {
  id: string;
  name: string;
  url: string;
  feePaid: number;
  durationDays: number;
  expiryDate: string | null;
  paymentConfirmed: boolean;
  createdAt: string;
}

export function SponsorListingReviewPanel() {
  const [listings, setListings] = useState<SponsorListingRow[]>([]);
  const [source, setSource] = useState<'database' | 'memory-cache-only' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<{ success: boolean; listings: SponsorListingRow[]; source: 'database' | 'memory-cache-only' }>('/sponsor/admin/listings');
      setListings(data?.listings || []);
      setSource(data?.source || null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load sponsor listings.');
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleSetStatus = async (id: string, confirmed: boolean) => {
    setUpdatingId(id);
    try {
      await api.post(`/sponsor/admin/listings/${id}/set-status`, { confirmed });
      await loadListings();
    } catch (err: any) {
      setError(err?.message || `Failed to update listing "${id}".`);
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = listings.filter(l => !l.paymentConfirmed).length;
  const liveCount = listings.filter(l => l.paymentConfirmed).length;

  return (
    <div className="space-y-5" id="sponsor-listing-review-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-amber-400" />
            Sponsor Listing Review
          </h3>
          <p className="text-xxs text-slate-500 font-mono mt-1">
            {liveCount} live (payment confirmed) · {pendingCount} unpaid/pending. Payment confirmation still only
            happens via the real Payfast ITN webhook -- this screen is for visibility and manual takedown/restore.
          </p>
        </div>
        <button
          type="button"
          onClick={loadListings}
          className="p-2 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {source === 'memory-cache-only' && (
        <div className="flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl p-3 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>No database is configured -- showing this server process's in-memory cache only. Listings will not survive a restart and may differ from other server instances.</p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl p-3 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-slate-500 text-xs font-mono">Loading sponsor listings...</div>
      ) : listings.length === 0 ? (
        <div className="text-center py-10 text-slate-500 text-xs font-mono border border-slate-900 rounded-2xl bg-slate-950/40">
          No sponsor listings yet.
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => (
            <div key={listing.id} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-100 truncate">{listing.name}</span>
                  <StatusBadge
                    label={listing.paymentConfirmed ? 'Live (Paid)' : 'Pending Payment'}
                    tone={listing.paymentConfirmed ? 'success' : 'warning'}
                    size="xs"
                  />
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                  R{listing.feePaid} · {listing.durationDays}d · expires {listing.expiryDate || 'unset'}
                  {listing.url && listing.url !== '#' && (
                    <a href={listing.url} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-0.5 ml-1">
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {listing.paymentConfirmed ? (
                  <button
                    type="button"
                    disabled={updatingId === listing.id}
                    onClick={() => handleSetStatus(listing.id, false)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xxs uppercase rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Take Down
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={updatingId === listing.id}
                    onClick={() => handleSetStatus(listing.id, true)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xxs uppercase rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Paid
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
export default SponsorListingReviewPanel;
