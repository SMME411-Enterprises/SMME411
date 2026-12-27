// src/components/agency/ReferralLanding.tsx
//
// Public landing page for a partner's referral link
// (https://smme411.biz/ref/:partnerId -- the link shown in
// AgencyPortal.tsx / PartnerPortal.tsx). Looks up the partner via the
// public, deliberately minimal GET /partners/:partnerId/public endpoint
// (id/name/type/status only -- never api_key/webhook_url/bank_*/email/
// phone/contactPerson/commission) and honestly reports whether the link
// is real and currently active, rather than assuming or fabricating a
// partnership. The actual signup-attribution call happens in
// ReferralAttributionCapture.tsx (mounted globally in App.tsx) once the
// visitor is actually signed in; this page's job is to show who they're
// joining via, store the partner id for that capture step, and get them
// to sign up.
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AlertTriangle, Handshake, Loader2 } from 'lucide-react';
import { agencyDistributionNetwork } from '../../lib/partners/AgencyDistribution';
import { useAuth } from '../../lib/AuthContext';
import AuthModal from '../AuthModal';
import { REFERRAL_PARTNER_STORAGE_KEY } from './referral-storage';
import { Card } from '../ui/Card';

interface PublicPartnerInfo {
  id: string;
  name: string;
  type: string;
  status: string;
}

export default function ReferralLanding() {
  const { partnerId } = useParams<{ partnerId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [partner, setPartner] = useState<PublicPartnerInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [authNotice, setAuthNotice] = useState<{ title: string; desc: string; type: 'success' | 'alert' | 'info' } | null>(null);

  useEffect(() => {
    if (!partnerId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const info = await agencyDistributionNetwork.getPublicPartnerInfo(partnerId);
        if (!cancelled) setPartner(info);
      } catch (err: any) {
        if (!cancelled) setLoadError(err?.message || 'This referral link could not be verified.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [partnerId]);

  const isActive = !!partner && partner.status === 'active';

  useEffect(() => {
    // Only store a link that's actually real and active -- an invalid or
    // inactive partner id is never written (and clears anything stale
    // left over from a previous valid link), so
    // ReferralAttributionCapture never calls /attribute for a link that
    // was never going to count anyway.
    if (loading || typeof window === 'undefined') return;
    try {
      if (isActive && partner) {
        window.localStorage.setItem(REFERRAL_PARTNER_STORAGE_KEY, partner.id);
      } else {
        window.localStorage.removeItem(REFERRAL_PARTNER_STORAGE_KEY);
      }
    } catch (err) {
      // best-effort only
    }
  }, [loading, isActive, partner]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <Card radius="3xl" padding="lg" className="max-w-md w-full space-y-6 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-900/40 border border-indigo-700/40 flex items-center justify-center">
          <Handshake className="w-7 h-7 text-indigo-300" />
        </div>

        {authNotice && (
          <div
            className={`text-left text-xs rounded-xl p-3 border ${
              authNotice.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
                : authNotice.type === 'alert'
                ? 'bg-red-950/40 border-red-800/50 text-red-300'
                : 'bg-indigo-950/40 border-indigo-800/50 text-indigo-300'
            }`}
          >
            <strong className="font-bold block">{authNotice.title}</strong>
            {authNotice.desc}
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Checking referral link...
          </div>
        )}

        {!loading && isActive && partner && (
          <>
            <h1 className="text-xl font-black text-slate-100">You're joining SMME411 via {partner.name}</h1>
            <p className="text-sm text-slate-400">
              Sign up for a free SMME411 account and your business will be linked to {partner.name}'s referral program.
            </p>
            {user ? (
              <button
                onClick={() => navigate('/')}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3 rounded-xl transition-colors"
              >
                You're signed in -- Continue to SMME411
              </button>
            ) : (
              <>
                <button
                  onClick={() => { setAuthMode('signup'); setAuthModalOpen(true); }}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3 rounded-xl transition-colors"
                >
                  Sign Up Now
                </button>
                <button
                  onClick={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                  className="w-full text-slate-400 hover:text-slate-200 text-xs font-mono"
                >
                  Already have an account? Sign in
                </button>
              </>
            )}
          </>
        )}

        {!loading && partner && !isActive && (
          <>
            <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
            <h1 className="text-lg font-bold text-slate-100">This referral link is not currently active</h1>
            <p className="text-sm text-slate-400">
              {partner.name} isn't currently set up to receive referral credit, but you're welcome to sign up for SMME411 directly.
            </p>
            <Link to="/" className="block w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm py-3 rounded-xl transition-colors">
              Continue to SMME411
            </Link>
          </>
        )}

        {!loading && !partner && (
          <>
            <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
            <h1 className="text-lg font-bold text-slate-100">Invalid referral link</h1>
            <p className="text-sm text-slate-400">
              {loadError || "We couldn't find this referral partner."} You can still sign up for SMME411 directly.
            </p>
            <Link to="/" className="block w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm py-3 rounded-xl transition-colors">
              Continue to SMME411
            </Link>
          </>
        )}
      </Card>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authMode={authMode}
        setAuthMode={setAuthMode}
        onAuthenticated={() => navigate('/', { replace: true })}
        triggerNotification={(title, desc, type) => setAuthNotice({ title, desc, type })}
      />
    </div>
  );
}
