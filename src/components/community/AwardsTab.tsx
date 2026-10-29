import React, { useState, useEffect } from 'react';
import { ModalShell } from '../ui/ModalShell';
import {
  Award,
  Star,
  Gift,
  Share2,
  Sparkles,
  Bot,
  Filter,
  MapPin,
  Building2,
  Send,
  Copy,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { AWARD_CATEGORIES, AwardCategory } from '../../lib/awards/categories';
import { NON_CASH_INCENTIVES } from '../../lib/awards/prizes';
import { awardNominationSystem, NominationRequest } from '../../lib/awards/nomination-system';
import { awardSelectionProcess, WinnerResult } from '../../lib/awards/selection-process';
import { prizeDeliverySystem, PrizeDeliveryTask } from '../../lib/awards/prize-delivery';
import { AgencyInABox } from '../../lib/agency';
import { parseApiErrorMessage } from '../../lib/api/APIClient';
import { useAuth } from '../../lib/AuthContext';

interface AwardsTabProps {
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function AwardsTab({ triggerNotification }: AwardsTabProps) {
  // "Run Automated Judging" and "Schedule Sample Payout" are admin-gated
  // server-side (backend/routes/awards.js, 403 for anyone else) -- they
  // used to render as live, clickable buttons for every visitor to this
  // tab regardless of role, which just produced a confusing permission
  // error for ordinary traders. Hiding them for non-admins instead.
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [awardSubTab, setAwardSubTab] = useState<'categories' | 'winners' | 'deliveries' | 'social_generator'>('categories');
  const [showNominateModal, setShowNominateModal] = useState(false);
  const [nomCategory, setNomCategory] = useState<string>('business-of-the-year');
  const [nomType, setNomType] = useState<'self' | 'third_party'>('self');
  const [nomBizName, setNomBizName] = useState('');
  const [nomReason, setNomReason] = useState('');

  // Filtering Options
  const [selectedProvince, setSelectedProvince] = useState<string>('All Provinces');
  const [selectedSector, setSelectedSector] = useState<string>('All Sectors');

  const PROVINCES = [
    'All Provinces',
    'Gauteng',
    'Western Cape',
    'KwaZulu-Natal',
    'Eastern Cape',
    'Free State',
    'Mpumalanga',
    'Limpopo',
    'North West',
    'Northern Cape'
  ];

  const SECTORS = [
    'All Sectors',
    'Retail & Spaza',
    'Agriculture & Fresh Produce',
    'Tech & Logistics',
    'Manufacturing',
    'Services',
    'Construction & Trades'
  ];

  // AI Agent & Data State -- aiAgencyLog used to seed 3 "already completed"
  // claims on mount, before any user had run a single campaign. It now
  // starts empty and only ever records what this session actually ran.
  const [agencyInABox] = useState(() => new AgencyInABox());
  const [aiAgencyLog, setAiAgencyLog] = useState<string[]>([]);
  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [generatedAiArticle, setGeneratedAiArticle] = useState<string>('');
  const [articleAiGenerated, setArticleAiGenerated] = useState<boolean>(false);
  const [showGeneratedArticle, setShowGeneratedArticle] = useState<boolean>(false);
  const [generatedSnippets, setGeneratedSnippets] = useState<Record<string, string> | null>(null);

  const [nominationsList, setNominationsList] = useState<NominationRequest[]>([]);
  const [winnersList, setWinnersList] = useState<WinnerResult[]>([]);
  const [deliveriesList, setDeliveriesList] = useState<PrizeDeliveryTask[]>([]);
  const [selectedSocialWinner, setSelectedSocialWinner] = useState<WinnerResult | null>(null);
  const [socialPlatform, setSocialPlatform] = useState<'linkedin' | 'facebook' | 'twitter' | 'instagram'>('linkedin');
  const [socialTextCopied, setSocialTextCopied] = useState(false);

  useEffect(() => {
    loadAwardsData();
  }, []);

  const loadAwardsData = async () => {
    try {
      const noms = await awardNominationSystem.getNominations();
      const wins = await awardSelectionProcess.getWinners();
      const delis = await prizeDeliverySystem.getDeliveries();
      setNominationsList(noms);
      setWinnersList(wins);
      setDeliveriesList(delis);
      if (wins.length > 0 && !selectedSocialWinner) {
        setSelectedSocialWinner(wins[0]);
      }
    } catch (err) {
      console.warn('Error loading awards data:', err);
    }
  };

  const handleRunAiAgencyMarketing = async (winner?: WinnerResult) => {
    setIsAiGenerating(true);
    const targetWinner = winner || selectedSocialWinner || winnersList[0];
    const winnerName = targetWinner?.businessName || 'National SMME Award Winners';
    const catName = targetWinner?.categoryName || 'Township Business Awards';
    const provinceName = targetWinner?.province || 'Gauteng';

    try {
      const blogTopic = `National SMME Awards Spotlight: How ${winnerName} (${provinceName}) Won ${catName}`;
      const { content: blogContent, aiGenerated } = await agencyInABox.generateBlogPost(blogTopic, 'inspiring & authoritative');
      setGeneratedAiArticle(blogContent);
      setArticleAiGenerated(aiGenerated);

      const snippets = await agencyInABox.generateSocialSnippets({
        title: `${winnerName} Crowned ${catName} winner in ${provinceName}`,
        url: `https://smme411.biz/awards/winners/${targetWinner?.id || 'win-01'}`,
        keyPoints: [
          `Top performer in ${provinceName} ${targetWinner?.sector || 'Sector'}`,
          `Trust DNA Score of ${targetWinner?.score || 95}/100`,
          `Recipients of R25,000 cash grant & executive ESD accelerator coaching`
        ]
      });
      setGeneratedSnippets(snippets);

      setAiAgencyLog(prev => [
        `✨ [AgencyInABox] Campaign generated for ${winnerName} (${aiGenerated ? 'live AI blog' : 'fallback template blog -- live AI unavailable'}):`,
        `  • LinkedIn: "${snippets.linkedin?.slice(0, 80) || ''}..."`,
        `  • Twitter: "${snippets.twitter?.slice(0, 70) || ''}..."`,
        `  • Facebook, Instagram & WhatsApp drafts also ready (no real broadcast/posting integration exists to auto-publish them yet)`,
        ...prev
      ]);

      if (triggerNotification) {
        triggerNotification(
          'Agency in a Box Automated Campaign 🤖',
          `AI Agent generated multi-channel PR & social media snippets for ${winnerName}.`,
          'success'
        );
      }
    } catch (err: any) {
      console.error('Agency in a Box campaign error:', err);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleNominateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomReason) return;

    try {
      if (nomType === 'self') {
        // Previously hardcoded to always nominate 'b-gugulethu-trader'
        // regardless of who was actually signed in. The backend now
        // resolves the caller's own real business server-side
        // (requireAuthenticatedUser + getOrCreateOwnBusiness) -- no
        // business id is passed from here at all.
        await awardNominationSystem.selfNominate(nomCategory, nomReason);
      } else {
        await awardNominationSystem.nominateBusiness(nomBizName, nomCategory, nomReason, 'Ward Captain / Peer');
      }

      await loadAwardsData();
      setShowNominateModal(false);
      setNomReason('');

      const categoryObj = AWARD_CATEGORIES[nomCategory];

      if (triggerNotification) {
        triggerNotification(
          'Award Nomination Submitted 🏆',
          `Nomination for "${categoryObj?.name || nomCategory}" recorded! Verified Trust DNA Score audited.`,
          'success'
        );
      }
    } catch (err: any) {
      if (triggerNotification) {
        triggerNotification('Nomination Error', parseApiErrorMessage(err, 'Failed to record nomination'), 'alert');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div id="national-smme-awards-container" className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono font-bold text-[10px] uppercase">
                National Recognition Engine
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-mono font-bold text-[10px] uppercase">
                2026 Season Open
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-[10px] uppercase flex items-center gap-1">
                <Bot size={11} />
                <span>Agency in a Box Automated</span>
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
              <Award className="text-amber-400" size={24} />
              <span>National SMME411 Township Business Awards</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Celebrating small business growth, women entrepreneurs, township innovations, and local job creators with up to R25,000 cash growth grants, executive coaching, PR coverage, and ESD accelerator access.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNominateModal(true)}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-mono font-bold text-xs uppercase rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all"
            >
              <Award size={16} />
              <span>Submit Nomination</span>
            </button>
          </div>
        </div>

        {/* Subtab Navigation */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setAwardSubTab('categories')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              awardSubTab === 'categories'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-inner'
                : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
            }`}
          >
            <Award size={14} />
            <span>Award Categories ({Object.keys(AWARD_CATEGORIES).length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAwardSubTab('winners')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              awardSubTab === 'winners'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-inner'
                : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
            }`}
          >
            <Star size={14} />
            <span>Winners Hall of Fame ({winnersList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAwardSubTab('deliveries')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              awardSubTab === 'deliveries'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-inner'
                : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
            }`}
          >
            <Gift size={14} />
            <span>Prize Delivery Tracker ({deliveriesList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAwardSubTab('social_generator')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              awardSubTab === 'social_generator'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-inner'
                : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
            }`}
          >
            <Share2 size={14} />
            <span>Media & PR Social Generator</span>
          </button>
        </div>

        {/* SUBTAB 1: AWARD CATEGORIES */}
        {awardSubTab === 'categories' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(AWARD_CATEGORIES).map(([catId, category]) => (
                <div key={catId} className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4 hover:border-amber-500/40 transition-all flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xl p-2 rounded-xl bg-slate-900 border border-slate-800">{category.icon}</span>
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase border ${
                        category.frequency === 'annual'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : category.frequency === 'quarterly'
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      }`}>
                        {category.frequency}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-100">{category.name}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{category.description}</p>
                    </div>

                    {/* Criteria Badges */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-900">
                      <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Eligibility Criteria:</span>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                        {category.criteria.trustScore && (
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            Trust DNA: ≥{category.criteria.trustScore}
                          </span>
                        )}
                        {category.criteria.growth && (
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            Growth: ≥{category.criteria.growth}%
                          </span>
                        )}
                        {category.criteria.revenue && (
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            Rev: ≥R{category.criteria.revenue.toLocaleString()}
                          </span>
                        )}
                        {category.criteria.womenOwned && (
                          <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
                            👩‍💼 Women-Owned
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Prize Box */}
                  <div className="pt-3 border-t border-slate-900 space-y-2">
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                      <span className="text-[10px] font-mono text-amber-400 uppercase font-bold block">Grand Prize Package:</span>
                      <span className="text-xs font-extrabold text-emerald-400 font-mono block">R{category.prize.value.toLocaleString()} Value</span>
                      <p className="text-[10px] text-slate-300 font-sans">{category.prize.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setNomCategory(catId);
                        setShowNominateModal(true);
                      }}
                      className="w-full py-2 bg-amber-600/80 hover:bg-amber-600 text-white font-mono font-bold text-[11px] uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Award size={13} />
                      <span>Nominate for this Award</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Non-Cash Incentives Highlight */}
            <div className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
              <h3 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Sparkles size={16} />
                <span>Included Corporate & Enterprise Non-Cash ESD Incentives</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.entries(NON_CASH_INCENTIVES).map(([key, item]) => (
                  <div key={key} className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-300">
                      <span className="capitalize">{key.replace('-', ' ')}</span>
                      <span className="text-emerald-400">R{item.value.toLocaleString()}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 2: WINNERS HALL OF FAME */}
        {awardSubTab === 'winners' && (
          <div className="space-y-4">
            {/* Winner Filter Dropdown Header */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                    <Filter size={14} />
                    <span>Filter Winners by Province & Sector</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Explore South African SMME award winners across all 9 provinces and industry sectors.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                  {/* Province Filter Dropdown */}
                  <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100">
                    <MapPin size={14} className="text-amber-400 shrink-0" />
                    <select
                      value={selectedProvince}
                      onChange={(e) => setSelectedProvince(e.target.value)}
                      className="bg-transparent text-slate-100 font-mono text-xs focus:outline-none cursor-pointer"
                    >
                      {PROVINCES.map((prov) => (
                        <option key={prov} value={prov} className="bg-slate-900 text-slate-100">
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Industry Sector Filter Dropdown */}
                  <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100">
                    <Building2 size={14} className="text-amber-400 shrink-0" />
                    <select
                      value={selectedSector}
                      onChange={(e) => setSelectedSector(e.target.value)}
                      className="bg-transparent text-slate-100 font-mono text-xs focus:outline-none cursor-pointer"
                    >
                      {SECTORS.map((sec) => (
                        <option key={sec} value={sec} className="bg-slate-900 text-slate-100">
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        // Real judging is admin-gated server-side too
                        // (backend/routes/awards.js) -- it permanently
                        // writes award_winners rows from real submitted
                        // nominations, scored by real trust scores. This
                        // client-side isAdmin check is a UX nicety, not the
                        // real security boundary.
                        try {
                          await awardSelectionProcess.selectWinners('quarterly-growth');
                          await loadAwardsData();
                          if (triggerNotification) {
                            triggerNotification('Quarterly Judging Process Run ⚖️', 'Scored real submitted nominations and recorded the top winner(s).', 'info');
                          }
                        } catch (err: any) {
                          if (triggerNotification) {
                            triggerNotification('Judging Failed', parseApiErrorMessage(err, 'Could not run award judging.'), 'alert');
                          }
                        }
                      }}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono font-bold uppercase rounded-xl cursor-pointer"
                    >
                      Run Automated Judging
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Filtered Winners Cards */}
            {(() => {
              const filteredWinners = winnersList.filter((winner) => {
                const matchProv = selectedProvince === 'All Provinces' || winner.province === selectedProvince;
                const matchSec = selectedSector === 'All Sectors' || winner.sector === selectedSector;
                return matchProv && matchSec;
              });

              if (filteredWinners.length === 0) {
                return (
                  <div className="p-8 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-2">
                    <Award size={32} className="text-slate-600 mx-auto" />
                    <h4 className="text-sm font-bold text-slate-100">No Award Winners Match Filter</h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      There are currently no award recipients listed for <span className="text-amber-400">{selectedProvince}</span> in <span className="text-amber-400">{selectedSector}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProvince('All Provinces');
                        setSelectedSector('All Sectors');
                      }}
                      className="mt-2 px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-xl cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredWinners.map((winner) => (
                    <div
                      key={winner.id}
                      className="award-winner-card bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3 hover:scale-[1.02] hover:border-amber-400 hover:shadow-[0_0_25px_rgba(245,158,11,0.25)] hover:shadow-amber-500/20 transition-all duration-300 cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-extrabold text-amber-300 font-mono text-sm shrink-0">
                            🏆
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                              <span>{winner.businessName}</span>
                            </h4>
                            <span className="text-[10px] font-mono text-amber-400 block">{winner.categoryName}</span>
                          </div>
                        </div>

                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold shrink-0">
                          Score: {winner.score}/100
                        </span>
                      </div>

                      {/* Province & Sector Badges */}
                      <div className="flex items-center gap-2 text-[10px] font-mono">
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-1">
                          <MapPin size={11} className="text-amber-400" />
                          <span>{winner.province}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-1">
                          <Building2 size={11} className="text-amber-400" />
                          <span>{winner.sector}</span>
                        </span>
                      </div>

                      {winner.prize && (
                        <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 space-y-1 text-xs">
                          <span className="text-[10px] font-mono text-slate-400 uppercase block font-bold">Awarded Prize Package:</span>
                          <p className="text-slate-200 font-sans">{winner.prize.description}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 text-[10px] font-mono text-slate-400 border-t border-slate-900">
                        <span>Award Date: {winner.awardedAt}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSocialWinner(winner);
                            setAwardSubTab('social_generator');
                            handleRunAiAgencyMarketing(winner);
                          }}
                          className="text-amber-400 hover:underline cursor-pointer flex items-center gap-1 font-bold"
                        >
                          <Bot size={12} className="text-amber-400" />
                          <span>AI Agency Social Post</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* SUBTAB 3: PRIZE DELIVERY TRACKER */}
        {awardSubTab === 'deliveries' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold text-emerald-400 uppercase">Prize Payout & Delivery Ledger</h3>
              {isAdmin && winnersList.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    // Admin-gated server-side too (backend/routes/awards.js)
                    // -- writes a real, durable prize_deliveries row
                    // starting 'scheduled', never pre-marked as delivered.
                    try {
                      await prizeDeliverySystem.deliverPrize(winnersList[0].id);
                      await loadAwardsData();
                      if (triggerNotification) {
                        triggerNotification('Prize Delivery Tasks Scheduled', 'Created a real scheduled delivery task for this winner -- no EFT or fund transfer has been dispatched yet; that still requires a real payout step.', 'info');
                      }
                    } catch (err: any) {
                      if (triggerNotification) {
                        triggerNotification('Scheduling Failed', parseApiErrorMessage(err, 'Could not schedule prize delivery.'), 'alert');
                      }
                    }
                  }}
                  className="px-3 py-1.5 bg-emerald-600/80 hover:bg-emerald-600 text-white text-[10px] font-mono font-bold uppercase rounded-lg cursor-pointer"
                >
                  Schedule Payout for Top Winner
                </button>
              )}
            </div>

            <div className="space-y-3">
              {deliveriesList.map((del) => (
                <div key={del.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono font-bold uppercase text-amber-400">
                        {del.type}
                      </span>
                      <span className="text-xs font-bold text-slate-100">{del.description}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 block">Scheduled Date: {del.scheduledDate}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {del.amount && (
                      <span className="text-xs font-extrabold font-mono text-emerald-400">R{del.amount.toLocaleString()}</span>
                    )}

                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase border ${
                      del.status === 'delivered' || del.status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : del.status === 'processing'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                    }`}>
                      {del.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBTAB 4: MEDIA & PR SOCIAL GENERATOR */}
        {awardSubTab === 'social_generator' && (
          <div className="space-y-6">
            <div className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <Bot className="text-amber-400" size={18} />
                    <span>Agency in a Box - Automated Marketing & PR Bot</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Generates press releases, social media blurbs, and WhatsApp broadcast messages for National Award winners.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRunAiAgencyMarketing()}
                  disabled={isAiGenerating}
                  className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-mono font-bold text-xs uppercase rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all shrink-0"
                >
                  <Sparkles size={14} />
                  <span>{isAiGenerating ? 'Generating...' : 'Auto-Generate Campaign'}</span>
                </button>
              </div>

              {selectedSocialWinner && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
                  {/* Left Column: Winner Selector */}
                  <div className="space-y-3">
                    <label className="text-[10px] font-mono text-slate-300 block uppercase font-bold">Select Winner for AI Agency Campaign:</label>
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {winnersList.map((win) => (
                        <button
                          key={win.id}
                          type="button"
                          onClick={() => {
                            setSelectedSocialWinner(win);
                            handleRunAiAgencyMarketing(win);
                          }}
                          className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            selectedSocialWinner?.id === win.id
                              ? 'bg-amber-500/15 border-amber-500/50 text-white font-bold'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <span className="text-xs block font-bold">{win.businessName}</span>
                          <span className="text-[10px] font-mono text-amber-400 block">{win.categoryName}</span>
                          <span className="text-[9px] font-mono text-slate-400">{win.province} • {win.sector}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Platform Tabs & Live Generated Template */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                      {(['linkedin', 'facebook', 'twitter', 'instagram'] as const).map((plat) => (
                        <button
                          type="button"
                          key={plat}
                          onClick={() => {
                            setSocialPlatform(plat);
                            setSocialTextCopied(false);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold capitalize transition-all cursor-pointer ${
                            socialPlatform === plat
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-slate-900 text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          {plat}
                        </button>
                      ))}
                    </div>

                    {/* Generated Post Box -- renders the real AgencyInABox.generateSocialSnippets()
                        output for the selected winner, instead of a separate template fed
                        fabricated trustScore/growth/employees numbers that no WinnerResult
                        actually carries. */}
                    {generatedSnippets ? (
                      (() => {
                        const currentText = generatedSnippets[socialPlatform] || generatedSnippets.linkedin || generatedSnippets.twitter || '';

                        return (
                          <div className="space-y-3">
                            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-200 font-sans whitespace-pre-wrap leading-relaxed">
                              {currentText || `No ${socialPlatform} draft was generated for this platform.`}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(currentText);
                                  setSocialTextCopied(true);
                                  setTimeout(() => setSocialTextCopied(false), 2000);
                                  if (triggerNotification) {
                                    triggerNotification('PR Announcement Copied 📋', `Ready for posting on ${socialPlatform.toUpperCase()}.`, 'info');
                                  }
                                }}
                                disabled={!currentText}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                              >
                                <Copy size={14} />
                                <span>{socialTextCopied ? 'Copied to Clipboard!' : 'Copy PR Text'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRunAiAgencyMarketing(selectedSocialWinner)}
                                disabled={isAiGenerating}
                                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                              >
                                <Bot size={14} />
                                <span>Regenerate Content</span>
                              </button>
                            </div>

                            {generatedAiArticle && (
                              <div className="pt-2 border-t border-slate-800 space-y-2">
                                <button
                                  type="button"
                                  onClick={() => setShowGeneratedArticle(v => !v)}
                                  className="text-[10px] font-mono text-amber-400 hover:text-amber-300 font-bold uppercase tracking-wider cursor-pointer flex items-center gap-1"
                                >
                                  <ChevronRight size={12} className={showGeneratedArticle ? 'rotate-90 transition-transform' : 'transition-transform'} />
                                  <span>{showGeneratedArticle ? 'Hide' : 'Show'} Full Generated Blog Article ({articleAiGenerated ? 'Live AI' : 'Fallback Template -- live AI unavailable'})</span>
                                </button>
                                {showGeneratedArticle && (
                                  <div className="space-y-2">
                                    <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-200 font-sans whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                                      {generatedAiArticle}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(generatedAiArticle);
                                        if (triggerNotification) {
                                          triggerNotification('Blog Article Copied 📋', 'Full article text copied to clipboard.', 'info');
                                        }
                                      }}
                                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                                    >
                                      <Copy size={14} />
                                      <span>Copy Full Article</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="space-y-3">
                        <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-500 italic">
                          No campaign generated yet for this winner. Click "Auto-Generate Campaign" above to run AgencyInABox.
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRunAiAgencyMarketing(selectedSocialWinner)}
                          disabled={isAiGenerating}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Bot size={14} />
                          <span>{isAiGenerating ? 'Generating...' : 'Generate Content'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* AI Agent Execution Log */}
              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <span className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider block">Agency in a Box System Console Logs:</span>
                <div className="font-mono text-[11px] text-slate-300 space-y-1 max-h-36 overflow-y-auto">
                  {aiAgencyLog.map((log, lIdx) => (
                    <div key={lIdx} className="leading-snug">{log}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: NOMINATE AWARD */}
      <ModalShell
        isOpen={showNominateModal}
        onClose={() => setShowNominateModal(false)}
        maxWidth="lg"
        closeOnBackdropClick={false}
        panelClassName="p-6 space-y-4 shadow-2xl"
      >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Award className="text-amber-400" size={20} />
                <span>Nominate for National SMME Awards</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNominateModal(false)}
                className="text-slate-400 hover:text-slate-100 text-xs font-mono cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Nomination Type Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setNomType('self')}
                className={`py-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  nomType === 'self' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Self-Nomination
              </button>
              <button
                type="button"
                onClick={() => setNomType('third_party')}
                className={`py-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  nomType === 'third_party' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Nominate a Peer / SMME
              </button>
            </div>

            <form onSubmit={handleNominateSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1 font-bold">Award Category</label>
                <select
                  value={nomCategory}
                  onChange={(e) => setNomCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 font-mono"
                >
                  {Object.entries(AWARD_CATEGORIES).map(([catId, cat]) => (
                    <option key={catId} value={catId}>
                      {cat.icon} {cat.name} ({cat.frequency.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Category Info Box -- the old "✓ Meets Eligibility"
                  badge compared the category's criteria against whatever
                  Trust Score/Revenue/Employees numbers the nominator had
                  just freely typed into the form below, which fed directly
                  into the judging score -- i.e. a signed-in user could
                  self-certify eligibility for anything by typing a bigger
                  number. Judging now only ever uses the business's real,
                  server-side trust_score (backend/routes/awards.js), so
                  this box just states the real prize, not a spoofable
                  eligibility check. */}
              {(() => {
                const selectedCat = AWARD_CATEGORIES[nomCategory] || AWARD_CATEGORIES['business-of-the-year'];
                return (
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <span className="text-amber-400 font-bold text-[11px] font-mono">Prize Value: R{selectedCat.prize.value.toLocaleString()}</span>
                    <p className="text-[10px] text-slate-400 font-sans">{selectedCat.description}</p>
                  </div>
                );
              })()}

              {nomType === 'self' ? (
                <p className="text-[10px] text-slate-500 font-mono bg-slate-950/60 border border-slate-800 rounded-xl p-2.5">
                  This nomination is for your own business. Judging uses your business's real, verified Trust Score -- not a number you enter here.
                </p>
              ) : (
                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1 font-bold">Business ID</label>
                  <input
                    type="text"
                    required
                    placeholder="The exact business id you're nominating"
                    value={nomBizName}
                    onChange={(e) => setNomBizName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1 font-bold">Reason for Nomination & Business Story</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe sales growth, local job creation, digital innovation, or community impact..."
                  value={nomReason}
                  onChange={(e) => setNomReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-amber-500 font-sans"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNominateModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer"
                >
                  Submit Official Nomination
                </button>
              </div>
            </form>
      </ModalShell>
    </div>
  );
}
