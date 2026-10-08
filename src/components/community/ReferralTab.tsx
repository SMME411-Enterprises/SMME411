import React, { useState } from 'react';
import { Gift, Copy } from 'lucide-react';
import { referralNetwork, ReferralStats } from '../../lib/network/referrals';

interface ReferralTabProps {
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function ReferralTab({ triggerNotification }: ReferralTabProps) {
  const [referralStats, setReferralStats] = useState<ReferralStats>({
    given: 12,
    received: 8,
    conversionRate: 0.75,
    rewards: 1200,
  });

  const [showReferModal, setShowReferModal] = useState(false);
  const [refBizName, setRefBizName] = useState('');
  const [refPhone, setRefPhone] = useState('');
  const [refLinkCopied, setRefLinkCopied] = useState(false);

  const handleReferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refBizName || !refPhone) return;

    referralNetwork.trackReferral('b-gugulethu-trader', refBizName);
    setReferralStats((prev) => ({
      ...prev,
      given: prev.given + 1,
      rewards: prev.rewards + 100,
    }));

    setShowReferModal(false);
    setRefBizName('');
    setRefPhone('');

    if (triggerNotification) {
      triggerNotification('Referral WhatsApp Sent 📲', `WhatsApp onboarding link dispatched to ${refBizName}. R100 airtime credit pending registration.`, 'success');
    }
  };

  const copyReferralLink = () => {
    navigator.clipboard.writeText('https://smme411.biz/ref/gugulethu-785');
    setRefLinkCopied(true);
    setTimeout(() => setRefLinkCopied(false), 2500);
    if (triggerNotification) {
      triggerNotification('Referral Link Copied 📋', 'Share with township peers to earn airtime & trust points.', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Gift className="text-pink-400" size={20} />
              <span>Township Entrepreneur Referral & Airtime Engine</span>
            </h2>
            <p className="text-xs text-slate-400">
              Earn R100 instant airtime or Kazang wallet credits for every neighboring business you register on SMME411.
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

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase">Referrals Sent</span>
            <span className="text-2xl font-extrabold font-mono text-white block">{referralStats.given}</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase">Onboarded SMMEs</span>
            <span className="text-2xl font-extrabold font-mono text-emerald-400 block">{referralStats.received}</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase">Conversion Rate</span>
            <span className="text-2xl font-extrabold font-mono text-amber-400 block">{Math.round(referralStats.conversionRate * 100)}%</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase">Total Rewards</span>
            <span className="text-2xl font-extrabold font-mono text-pink-400 block">R{referralStats.rewards}</span>
          </div>
        </div>

        {/* Share Link Box */}
        <div className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
          <span className="text-xs font-mono text-slate-300 font-bold block uppercase">Your Unique WhatsApp Referral Link</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value="https://smme411.biz/ref/gugulethu-785"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
            />
            <button
              type="button"
              onClick={copyReferralLink}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <Copy size={14} />
              <span>{refLinkCopied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: REFER A BUSINESS */}
      {showReferModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Refer a Neighboring Enterprise</h3>
            <p className="text-xs text-slate-400">
              Enter their business name and WhatsApp number. We will send them an instant onboarding invite.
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer"
                >
                  Send WhatsApp Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
