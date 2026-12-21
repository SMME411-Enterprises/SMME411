// src/components/agency/AgencyPortal.tsx
//
// This used to default to a fully hardcoded fake agency ("Khanya
// Development Agency", a stock photo "logo", a fake referral code) and
// seed fake "clients" (fabricated business names, trust scores, funding
// amounts, and a made-up commission formula) and fake "leads" -- and its
// one real-data attempt, `supabase.from('businesses')` with no `.select()`
// call, never actually resolved to real rows at all (a bare PostgREST
// query builder isn't awaitable the way this code assumed), so that fake
// seed data was the only thing ever shown. It also claimed a specific
// real bank ("FNB Electronic Funds Transfer Verified") was a confirmed
// live payout channel, and fabricated a "next payout in 7 days" date.
//
// Real fix: reads the real agency_partners/partner_referrals/
// agency_commission_payouts tables via backend/routes/partners.js (the
// same real schema AgencyDistribution.ts talks to) rather than direct
// Supabase client reads -- agency_commission_payouts has no "authenticated
// select" RLS policy at all, so the old direct read of it always silently
// returned empty, and agency_partners/partner_referrals' old "any
// authenticated user" policies let any signed-in user read another
// partner's bank details/API keys/pipeline (tightened in
// 435_agency_partner_accounts.sql). Two modes: with no :agencyId route
// param, this is the signed-in agency user's own dashboard (GET
// /partners/me*); with :agencyId present, it's an admin inspecting a
// specific partner by id (GET /partners/:partnerId*, admin-gated
// server-side). Honestly reports "not found" / empty states rather than a
// fabricated default identity or fabricated client roster.
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Users,
  Coins,
  TrendingUp,
  Copy,
  Check,
  Layers,
  LinkIcon,
  ShieldCheck,
  Award,
  Search,
  Loader2,
  KeyRound,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { agencyDistributionNetwork, AgencyPartner, PartnerReferral, CommissionSummary } from '../../lib/partners/AgencyDistribution';
import { getAgencyTier } from '../../lib/journey/roleProgress';

interface AgencyPortalProps {
  agencyId?: string;
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}

export function AgencyPortal({ agencyId: agencyIdProp, onTriggerNotification }: AgencyPortalProps) {
  const params = useParams<{ agencyId?: string }>();
  const agencyId = agencyIdProp || params.agencyId;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [partner, setPartner] = useState<AgencyPartner | null>(null);
  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);
  const [commissionSummary, setCommissionSummary] = useState<CommissionSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [keyCopied, setKeyCopied] = useState(false);
  const [confirmingRotate, setConfirmingRotate] = useState(false);
  const [rotatingKey, setRotatingKey] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRealAgencyData() {
      setLoading(true);
      setLoadError(null);
      try {
        const [partnerRow, referralRows, summary] = agencyId
          ? await Promise.all([
              agencyDistributionNetwork.getPartner(agencyId),
              agencyDistributionNetwork.getCompletedReferrals(agencyId),
              agencyDistributionNetwork.getCommissionSummary(agencyId),
            ])
          : await Promise.all([
              agencyDistributionNetwork.getMyPartner(),
              agencyDistributionNetwork.getMyReferrals(),
              agencyDistributionNetwork.getMyCommissionSummary(),
            ]);
        setPartner(partnerRow);
        setReferrals(referralRows);
        setCommissionSummary(summary);
      } catch (err: any) {
        console.warn('[AgencyPortal] Failed to load real agency data:', err);
        setPartner(null);
        setReferrals([]);
        setCommissionSummary(null);
        setLoadError(err?.message || 'Could not load agency data.');
      } finally {
        setLoading(false);
      }
    }
    loadRealAgencyData();
  }, [agencyId]);

  const referralCode = partner?.id;
  // lifetimeCommission counts every verified (onboarded/funded) referral's
  // commission, paid or not; unpaidCommission is the subset not yet
  // batched/confirmed -- so their difference is what's actually been paid
  // to date, without needing a dedicated "list confirmed payouts" read.
  const confirmedPayoutTotal = commissionSummary
    ? Math.max(0, commissionSummary.lifetimeCommission - commissionSummary.unpaidCommission)
    : 0;
  const totalCommissionPending = commissionSummary?.unpaidCommission ?? 0;

  // Progressive disclosure: the referral link / billing / API sections stay
  // hidden while the partner is pending (the backend already 403s the
  // referral-link endpoint itself until status === 'active', so hiding
  // these is just being honest about that); the API & Integration section
  // additionally waits for at least one verified (onboarded/funded)
  // referral, a real admin-confirmed action. See src/lib/journey/roleProgress.ts.
  const verifiedReferralCount = referrals.filter((r) => r.status === 'onboarded' || r.status === 'funded').length;
  const agencyTier = partner ? getAgencyTier({ status: partner.status }, verifiedReferralCount) : 'pending';

  const handleCopyLink = () => {
    const linkText = `https://smme411.biz/ref/${referralCode}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(linkText).catch(() => fallbackCopyText(linkText));
      } else {
        fallbackCopyText(linkText);
      }
    } catch (e) {
      console.warn('Failed to copy link:', e);
    }
    setCopied(true);
    if (onTriggerNotification) {
      onTriggerNotification('Referral key copied to clipboard!', 'success');
    }
    setTimeout(() => setCopied(false), 2000);
  };

  const fallbackCopyText = (text: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    } catch (err) {
      console.warn('Fallback copying failed:', err);
    }
  };

  const filteredReferrals = referrals.filter((r) =>
    r.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyKey = () => {
    if (!partner?.apiKey) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(partner.apiKey).catch(() => fallbackCopyText(partner.apiKey!));
      } else {
        fallbackCopyText(partner.apiKey);
      }
    } catch (e) {
      console.warn('Failed to copy API key:', e);
    }
    setKeyCopied(true);
    setTimeout(() => setKeyCopied(false), 2000);
  };

  const handleRotateKey = async () => {
    if (agencyId) return; // Rotation is self-service only, not available when admin is inspecting another partner.
    setRotatingKey(true);
    setRotateError(null);
    try {
      const newKey = await agencyDistributionNetwork.regenerateMyApiKey();
      setPartner((prev) => (prev ? { ...prev, apiKey: newKey } : prev));
      setConfirmingRotate(false);
      if (onTriggerNotification) {
        onTriggerNotification('API key rotated. Update any integrations using the old key.', 'success');
      }
    } catch (err: any) {
      setRotateError(err?.message || 'Could not rotate API key.');
    } finally {
      setRotatingKey(false);
    }
  };

  if (loading) {
    return (
      <div className="agency-portal bg-slate-900 border border-slate-800 rounded-3xl p-10 flex items-center justify-center text-slate-400 text-xs">
        <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading agency data...
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="agency-portal bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center space-y-2">
        <p className="text-sm text-slate-300 font-bold">
          {agencyId ? `No agency partner found for "${agencyId}".` : 'No agency partner account is linked to this user yet.'}
        </p>
        <p className="text-xs text-slate-500">
          {loadError || 'Agency partners are onboarded by SMME411 admin -- contact your account manager to get your dashboard linked.'}
        </p>
      </div>
    );
  }

  return (
    <div className="agency-portal bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-6 space-y-6">

      <div className="flex flex-col lg:flex-row lg:items-center justify-between border-b border-slate-800 pb-5 gap-4">
        <div className="flex items-center gap-4 agency-brand">
          <div className="w-12 h-12 rounded-xl bg-indigo-900 flex items-center justify-center text-indigo-300 font-extrabold text-lg border border-indigo-700">
            {partner.name[0]?.toUpperCase() || 'A'}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider font-extrabold text-blue-400 uppercase bg-blue-950/60 border border-blue-900/50 px-2 py-0.5 rounded">
                {partner.type} -- {partner.status}
              </span>
              <span className="text-[10px] font-mono font-medium text-slate-400 uppercase tracking-widest">Powered by SMME411</span>
            </div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">{partner.name}</h1>
          </div>
        </div>

        <div className="flex gap-4 agency-stats">
          <div className="bg-slate-950 border border-slate-800 px-4 py-2 rounded-2xl flex items-center gap-3">
            <Coins className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-500 uppercase block font-mono">Confirmed Payouts</span>
              <span className="text-base font-extrabold text-slate-100 font-mono">R {confirmedPayoutTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 px-4 py-2 rounded-2xl flex items-center gap-3">
            <Users className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-500 uppercase block font-mono">Referrals</span>
              <span className="text-base font-extrabold text-slate-200">{referrals.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-950/40 border border-slate-800 rounded-2xl p-5 space-y-4 agency-crm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" /> Your Referrals
            </h2>
            <p className="text-xs text-slate-400">Businesses you've referred to SMME411.</p>
          </div>
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 max-w-xs w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search referral..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-xs text-slate-300 focus:outline-none placeholder-slate-500 w-full"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 grid client-table">
          <table className="w-full text-left text-xs min-w-[500px]">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono text-[10px] uppercase">
                <th className="py-3 px-4">Business</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredReferrals.map((r) => (
                <tr key={r.id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-200">{r.businessName}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-indigo-950/50 text-indigo-300 border border-indigo-900/40 status-badge capitalize">
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-400 font-mono font-semibold">
                    {r.status === 'rejected' ? 'R 0' : `+R ${Number(r.commission).toLocaleString()}`}
                  </td>
                </tr>
              ))}
              {filteredReferrals.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-slate-500 font-mono text-xs">
                    No referrals submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 agency-leads">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" /> Referral Pipeline
            </h2>
            <p className="text-xs text-slate-400">Real status of businesses you've referred.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lead-funnel">
            {(['pending', 'onboarded', 'funded', 'rejected'] as const).map((status) => (
              <div key={status} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1 text-center">
                <span className="text-[10px] font-mono text-slate-500 uppercase">{status}</span>
                <div className="text-lg font-bold text-slate-200">{referrals.filter(r => r.status === status).length}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 agency-referrals">
          {agencyTier === 'pending' ? (
            <div className="text-center py-4 space-y-2">
              <div className="w-10 h-10 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto">
                <Lock className="w-4 h-4 text-slate-500" />
              </div>
              <h3 className="text-xs font-bold text-slate-200">Referral link not unlocked yet</h3>
              <p className="text-[11px] text-slate-500">Your partner application is still pending approval -- the referral link and commission rate activate once an admin approves it.</p>
            </div>
          ) : (
            <>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-teal-400" /> Referral Link Key
                </h2>
                <p className="text-xs text-slate-400">Share this link -- new signups through it are tracked as your referrals.</p>
              </div>

              <div className="flex bg-slate-950 border border-slate-800 rounded-xl overflow-hidden p-2 justify-between items-center referral-link-box">
                <code className="text-[10px] text-teal-300 font-mono tracking-tight font-semibold overflow-x-auto scrollbar-none whitespace-nowrap pl-1 pr-2">
                  https://smme411.biz/ref/{referralCode}
                </code>
                <button
                  onClick={handleCopyLink}
                  className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono rounded-lg transition-colors cursor-pointer flex items-center gap-1 min-w-[70px] justify-center"
                >
                  {copied ? (
                    <><Check className="w-3 h-3 text-emerald-400" /><span className="text-emerald-400 font-bold">Copied</span></>
                  ) : (
                    <><Copy className="w-3 h-3 text-slate-400" /><span>Copy</span></>
                  )}
                </button>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xxs font-mono text-slate-400 commission-structure">
                <h3 className="text-[11px] font-extrabold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-indigo-400" /> Commission Rate
                </h3>
                <div className="flex justify-between">
                  <span>Your negotiated rate:</span>
                  <span className="text-slate-200">R {Number(partner.commission).toLocaleString()} per confirmed referral</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {!agencyId && agencyTier === 'verified' && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4 agency-api-key">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-400" /> API &amp; Integration
            </h2>
            <p className="text-xs text-slate-400">Used to authenticate your own systems against the SMME411 partner API.</p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-mono text-slate-500 uppercase">API Key</span>
            {partner.apiKey ? (
              <div className="flex bg-slate-950 border border-slate-800 rounded-xl overflow-hidden p-2 justify-between items-center">
                <code className="text-[10px] text-amber-300 font-mono tracking-tight font-semibold overflow-x-auto scrollbar-none whitespace-nowrap pl-1 pr-2">
                  {partner.apiKey}
                </code>
                <button
                  onClick={handleCopyKey}
                  className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono rounded-lg transition-colors cursor-pointer flex items-center gap-1 min-w-[70px] justify-center shrink-0"
                >
                  {keyCopied ? (
                    <><Check className="w-3 h-3 text-emerald-400" /><span className="text-emerald-400 font-bold">Copied</span></>
                  ) : (
                    <><Copy className="w-3 h-3 text-slate-400" /><span>Copy</span></>
                  )}
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500 font-mono">No API key issued yet.</p>
            )}
          </div>

          {partner.webhookUrl && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Webhook URL</span>
              <code className="block text-[10px] text-slate-300 font-mono bg-slate-950 border border-slate-800 rounded-xl p-2.5 break-all">
                {partner.webhookUrl}
              </code>
            </div>
          )}

          <div className="pt-1 border-t border-slate-800/80 space-y-2">
            {!confirmingRotate ? (
              <button
                onClick={() => setConfirmingRotate(true)}
                className="text-[10px] font-mono text-slate-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Rotate API key
              </button>
            ) : (
              <div className="bg-amber-950/30 border border-amber-900/50 rounded-xl p-3 space-y-2">
                <p className="text-[11px] text-amber-300 font-semibold">
                  Rotating immediately invalidates your current key. Any integration using it will stop working until updated.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleRotateKey}
                    disabled={rotatingKey}
                    className="py-1.5 px-3 bg-amber-900/60 hover:bg-amber-900 border border-amber-800 text-[10px] font-mono rounded-lg transition-colors cursor-pointer text-amber-100 font-bold disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {rotatingKey && <Loader2 className="w-3 h-3 animate-spin" />}
                    {rotatingKey ? 'Rotating...' : 'Confirm rotate'}
                  </button>
                  <button
                    onClick={() => { setConfirmingRotate(false); setRotateError(null); }}
                    disabled={rotatingKey}
                    className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono rounded-lg transition-colors cursor-pointer text-slate-300 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {rotateError && (
              <p className="text-[10px] text-rose-400 font-mono">{rotateError}</p>
            )}
          </div>
        </div>
      )}

      {!agencyId && agencyTier !== 'verified' && agencyTier !== 'pending' && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 flex items-center gap-3 agency-api-key">
          <div className="w-8 h-8 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center shrink-0">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <p className="text-xs text-slate-400">
            <span className="font-bold text-slate-200">API & Integration</span> unlocks once you have at least one verified (onboarded or funded) referral.
          </p>
        </div>
      )}

      {agencyTier === 'pending' ? (
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex items-center gap-3 agency-billing">
          <div className="w-8 h-8 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center shrink-0">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <p className="text-xs text-slate-400">Payouts activate once your partner application is approved.</p>
        </div>
      ) : (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 agency-billing">
        <div className="space-y-1">
          <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono font-medium">
            Payout Status
          </span>
          <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold mt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            {confirmedPayoutTotal > 0
              ? `R ${confirmedPayoutTotal.toLocaleString()} confirmed and paid to date`
              : 'No confirmed payouts yet -- pending referrals need to be onboarded/funded and batched first'}
          </div>
        </div>
        <div className="text-right text-xs font-mono text-slate-400 shrink-0 space-y-0.5 billing-summary">
          <div>Pending Commission (unpaid): <span className="text-slate-200 font-bold">R {totalCommissionPending.toLocaleString()}</span></div>
        </div>
      </div>
      )}

    </div>
  );
}
