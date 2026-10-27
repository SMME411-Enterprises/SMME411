import React, { useCallback, useEffect, useState } from 'react';
import { Gift, Copy, ShieldAlert } from 'lucide-react';
import { ModalShell } from '../ui/ModalShell';
import { BusinessInfo } from '../../types';
import { referralNetwork, ReferralStats } from '../../lib/network/referrals';

interface ReferralTabProps {
  businessInfo?: BusinessInfo;
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function ReferralTab({ businessInfo, triggerNotification }: ReferralTabProps) {
  const [referralStats, setReferralStats] = useState<ReferralStats | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [showReferModal, setShowReferModal] = useState(false);
  const [refBizName, setRefBizName] = useState('');
  const [refPhone, setRefPhone] = useState('');
  const [refLinkCopied, setRefLinkCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!businessInfo?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [stats, code] = await Promise.all([referralNetwork.getReferralStats(), referralNetwork.getReferralCode()]);
    setReferralStats(stats);
    setReferralCode(code);
    setLoading(false);
  }, [businessInfo?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refBizName.trim() || !refPhone.trim()) return;

    setSubmitting(true);
    try {
      const result = await referralNetwork.referBusiness(refBizName.trim(), refPhone.trim());
      if (!result.success) {
        triggerNotification?.('Could Not Send Referral', result.error || 'Please try again.', 'alert');
        return;
      }

      setShowReferModal(false);
      setRefBizName('');
      setRefPhone('');
      loadAll();

      if (result.whatsappNotified) {
        triggerNotification?.('Referral WhatsApp Sent 📲', `WhatsApp onboarding invite dispatched to ${refBizName}. R100 credit applies once they register.`, 'success');
      } else {
        triggerNotification?.('Referral Saved', `${refBizName} has been added to your referrals. Share the invite with them directly -- WhatsApp auto-send isn't configured in this environment.`, 'info');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyReferralLink = () => {
    if (!referralCode) return;
    const link = `${window.location.origin}/ref/${referralCode}`;
    navigator.clipboard.writeText(link);
    setRefLinkCopied(true);
    setTimeout(() => setRefLinkCopied(false), 2500);
    triggerNotification?.('Referral Code Copied 📋', 'Share with township peers to earn airtime & trust points.', 'info');
  };

  if (!businessInfo?.id) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-2">
        <Gift className="mx-auto text-slate-600" size={32} />
        <p className="text-sm text-slate-400">Complete your business profile to refer neighbouring businesses and track your rewards.</p>
      </div>
    );
  }

  const stats = referralStats || { given: 0, received: 0, conversionRate: 0, rewards: 0 };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Gift className="text-pink-400" size={20} />
              <span>Township Entrepreneur Referral & Airtime Engine</span>
            </h2>
            <p className="text-xs text-slate-400">
              Earn R100 credit for every neighbouring business you refer that actually registers on SMME411.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowReferModal(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono font-bold text-xs uppercase rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all shrink-0"
          >
            <Gift size={16} />
            <span>Refer Enterprise</span>
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400 animate-pulse">Loading your referral stats...</div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase">Referrals Sent</span>
                <span className="text-2xl font-extrabold font-mono text-slate-100 block">{stats.given}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase">Onboarded SMMEs</span>
                <span className="text-2xl font-extrabold font-mono text-emerald-400 block">{stats.received}</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase">Conversion Rate</span>
                <span className="text-2xl font-extrabold font-mono text-amber-400 block">{Math.round(stats.conversionRate * 100)}%</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                <span className="text-xs font-mono text-slate-400 uppercase">Rewards Earned</span>
                <span className="text-2xl font-extrabold font-mono text-pink-400 block">R{stats.rewards}</span>
              </div>
            </div>

            {/* Share Link Box */}
            <div className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
              <span className="text-xs font-mono text-slate-300 font-bold block uppercase">Your Referral Code</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={referralCode ? `${window.location.origin}/ref/${referralCode}` : ''}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
                />
                <button
                  type="button"
                  onClick={copyReferralLink}
                  disabled={!referralCode}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <Copy size={14} />
                  <span>{refLinkCopied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-500 flex items-center gap-1">
                <ShieldAlert size={10} />
                <span>Quote this code when you refer someone directly -- the fastest way to get credit is the "Refer Enterprise" form above.</span>
              </span>
            </div>
          </>
        )}
      </div>

      {/* MODAL: REFER A BUSINESS */}
      <ModalShell
        isOpen={showReferModal}
        onClose={() => setShowReferModal(false)}
        maxWidth="md"
        closeOnBackdropClick={false}
        panelClassName="p-6 space-y-4 shadow-2xl"
      >
            <h3 className="text-base font-bold text-slate-100">Refer a Neighboring Enterprise</h3>
            <p className="text-xs text-slate-400">
              Enter their business name and WhatsApp number. We'll try to send them an instant onboarding invite.
            </p>

            <form onSubmit={handleReferSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Nyanga Hardware & Paints"
                  value={refBizName}
                  onChange={(e) => setRefBizName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Owner WhatsApp Number</label>
                <input
                  type="text"
                  required
                  placeholder="+27 82 000 0000"
                  value={refPhone}
                  onChange={(e) => setRefPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReferModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Send Invite'}
                </button>
              </div>
            </form>
      </ModalShell>
    </div>
  );
}
