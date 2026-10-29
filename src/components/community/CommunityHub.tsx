import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  Users,
  Search,
  ShoppingBag,
  Handshake,
  MessageSquare,
  Gift,
  Award,
  Share2,
  AlertTriangle
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { getInvestorEvidence, InvestorEvidence } from '../../lib/investor/InvestorCommitments';
import { mentorshipNetwork } from '../../lib/network/mentorship';
import { stokvelNetwork } from '../../lib/network/stokvels';

const DiscoveryTab = lazy(() => import('./DiscoveryTab').then(m => ({ default: m.DiscoveryTab })));
const StokvelsTab = lazy(() => import('./StokvelsTab').then(m => ({ default: m.StokvelsTab })));
const MentorshipTab = lazy(() => import('./MentorshipTab').then(m => ({ default: m.MentorshipTab })));
const ForumTab = lazy(() => import('./ForumTab').then(m => ({ default: m.ForumTab })));
const ReferralTab = lazy(() => import('./ReferralTab').then(m => ({ default: m.ReferralTab })));
const AwardsTab = lazy(() => import('./AwardsTab').then(m => ({ default: m.AwardsTab })));

interface CommunityHubProps {
  businessInfo?: BusinessInfo;
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function CommunityHub({ businessInfo, triggerNotification }: CommunityHubProps) {
  const [activeTab, setActiveTab] = useState<
    'discovery' | 'stokvels' | 'mentorship' | 'forum' | 'referrals' | 'awards'
  >('discovery');

  // The hero stats bar below used to hardcode all four tiles ("1,480+
  // Verified Peers", "28 Live" stokvel pools, "45 Leaders" mentors,
  // "R245k Dispatched" referral rewards) under a "Real-time Community
  // Stats" label -- none of it backed by any real count. "Verified Peers"
  // is wired to the real investor_impact_summary view's
  // compliance_achieved count (the same aggregate OpsConsole.tsx's founder
  // metrics panel uses). "Mentors Available" is wired to the real mentors
  // directory (backend/routes/mentorship.js), and "Active Stokvel Pools"
  // to the real buying-pool directory (backend/routes/stokvels.js).
  // "Referral Rewards" stays honestly unavailable here -- ReferralTab now
  // has a real backend (backend/routes/peer-referrals.js), but referral
  // records are private per-business (RLS-scoped to their own referrer),
  // not a public directory, so there is no real platform-wide total to
  // show in this public hero bar.
  const [evidence, setEvidence] = useState<InvestorEvidence | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(true);
  const [mentorCount, setMentorCount] = useState<number | null>(null);
  const [mentorCountLoading, setMentorCountLoading] = useState(true);
  const [poolCount, setPoolCount] = useState<number | null>(null);
  const [poolCountLoading, setPoolCountLoading] = useState(true);

  useEffect(() => {
    getInvestorEvidence()
      .then(setEvidence)
      .catch((e) => console.warn('Investor evidence fetch notice:', e))
      .finally(() => setEvidenceLoading(false));

    mentorshipNetwork
      .findMentors()
      .then((mentors) => setMentorCount(mentors.length))
      .catch((e) => console.warn('Mentor count fetch notice:', e))
      .finally(() => setMentorCountLoading(false));

    stokvelNetwork
      .listPools()
      .then((pools) => setPoolCount(pools.length))
      .catch((e) => console.warn('Pool count fetch notice:', e))
      .finally(() => setPoolCountLoading(false));
  }, []);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 text-slate-100 p-2 sm:p-4" id="community-hub-root">
      {/* Top Banner / Community Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-mono font-bold uppercase tracking-wider">
              <Users size={14} className="text-indigo-400" />
              <span>Township B2B Peer Ecosystem</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">
              SMME411 Community & Network Hub
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Connect directly with verified township suppliers, join cooperative bulk buying stokvels, access peer mentorship, and participate in the National SMME Business Awards.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('referrals')}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono font-bold text-xs uppercase rounded-xl border border-emerald-400/40 shadow-lg cursor-pointer flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
              <Share2 size={15} />
              <span>Refer & Earn R100</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('awards')}
              className="px-4 py-2.5 bg-indigo-600/80 hover:bg-indigo-500 text-white font-mono font-bold text-xs uppercase rounded-xl border border-indigo-400/30 shadow-lg cursor-pointer flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
              <Award size={15} className="text-amber-400" />
              <span>National SMME Awards</span>
            </button>
          </div>
        </div>

        {/* Community Stats Bar -- see the comment above for which tiles
            have a real backing source today. */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
            <span className="text-xs font-mono text-slate-400 block font-semibold uppercase">Verified Peers</span>
            {evidence ? (
              <span className="text-lg font-extrabold text-indigo-400 font-mono">{evidence.compliance_achieved.toLocaleString()}</span>
            ) : evidenceLoading ? (
              <span className="text-[10px] font-bold text-slate-500 mt-1 block">Loading...</span>
            ) : (
              <span className="flex items-center justify-center gap-1 text-amber-400 mt-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">Not yet available</span>
              </span>
            )}
          </div>
          <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
            <span className="text-xs font-mono text-slate-400 block font-semibold uppercase">Active Stokvel Pools</span>
            {poolCount !== null ? (
              <span className="text-lg font-extrabold text-emerald-400 font-mono">{poolCount.toLocaleString()}</span>
            ) : poolCountLoading ? (
              <span className="text-[10px] font-bold text-slate-500 mt-1 block">Loading...</span>
            ) : (
              <span className="flex items-center justify-center gap-1 text-amber-400 mt-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">Not yet available</span>
              </span>
            )}
          </div>
          <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
            <span className="text-xs font-mono text-slate-400 block font-semibold uppercase">Mentors Available</span>
            {mentorCount !== null ? (
              <span className="text-lg font-extrabold text-amber-400 font-mono">{mentorCount.toLocaleString()}</span>
            ) : mentorCountLoading ? (
              <span className="text-[10px] font-bold text-slate-500 mt-1 block">Loading...</span>
            ) : (
              <span className="flex items-center justify-center gap-1 text-amber-400 mt-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">Not yet available</span>
              </span>
            )}
          </div>
          <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800">
            <span className="text-xs font-mono text-slate-400 block font-semibold uppercase">Referral Rewards</span>
            <span className="flex items-center justify-center gap-1 text-amber-400 mt-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold">Not yet available</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-900/90 p-2 rounded-2xl border border-slate-800 shadow-lg overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('discovery')}
          className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'discovery'
              ? 'bg-indigo-600 text-white border border-indigo-400 shadow-md'
              : 'bg-slate-950/50 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Search size={14} />
          <span>Business Discovery</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('stokvels')}
          className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'stokvels'
              ? 'bg-indigo-600 text-white border border-indigo-400 shadow-md'
              : 'bg-slate-950/50 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <ShoppingBag size={14} className="text-emerald-400" />
          <span>Buying Pools (Stokvels)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('mentorship')}
          className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'mentorship'
              ? 'bg-indigo-600 text-white border border-indigo-400 shadow-md'
              : 'bg-slate-950/50 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Handshake size={14} className="text-amber-400" />
          <span>Mentorship</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('forum')}
          className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'forum'
              ? 'bg-indigo-600 text-white border border-indigo-400 shadow-md'
              : 'bg-slate-950/50 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <MessageSquare size={14} className="text-sky-400" />
          <span>Peer Forum</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('referrals')}
          className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'referrals'
              ? 'bg-indigo-600 text-white border border-indigo-400 shadow-md'
              : 'bg-slate-950/50 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Gift size={14} className="text-pink-400" />
          <span>Referral Engine</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('awards')}
          className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'awards'
              ? 'bg-amber-600 text-white border border-amber-400 shadow-md'
              : 'bg-slate-950/50 text-slate-400 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Award size={14} className="text-amber-400" />
          <span>National SMME Awards</span>
        </button>
      </div>

      {/* Tab Content Panels with Lazy Suspense Fallback */}
      <Suspense fallback={
        <div className="p-12 text-center text-xs font-mono text-slate-400 bg-slate-900/50 rounded-3xl border border-slate-800 animate-pulse">
          Loading SMME411 Community Module...
        </div>
      }>
        {activeTab === 'discovery' && <DiscoveryTab businessInfo={businessInfo} triggerNotification={triggerNotification} />}
        {activeTab === 'stokvels' && <StokvelsTab businessInfo={businessInfo} triggerNotification={triggerNotification} />}
        {activeTab === 'mentorship' && <MentorshipTab businessInfo={businessInfo} triggerNotification={triggerNotification} />}
        {activeTab === 'forum' && <ForumTab businessInfo={businessInfo} triggerNotification={triggerNotification} />}
        {activeTab === 'referrals' && <ReferralTab businessInfo={businessInfo} triggerNotification={triggerNotification} />}
        {activeTab === 'awards' && <AwardsTab triggerNotification={triggerNotification} />}
      </Suspense>
    </div>
  );
}
