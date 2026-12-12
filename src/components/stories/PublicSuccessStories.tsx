// src/components/stories/PublicSuccessStories.tsx
//
// This used to hardcode 3 fake success stories naming real companies
// (Nedbank, Tiger Brands) with fabricated named founders (including
// "Thokozani Nkwanyana"), fake audio testimonial transcripts with
// timestamped captions, and a fake "Platform Impact Metrics" panel
// (R75,200, "3 Major" corporate links) shown as real stats to public
// visitors of this live page (reachable via AboutPage.tsx). Its "Share
// Your Success Journey" form only ever saved to localStorage -- visible
// only in the submitter's own browser -- while telling them "your success
// journey is now live on the SMME411 platform!"
//
// Real fix: fetches real, published stories from GET
// /api/public/success-stories (backend/routes/public.js, reading the real
// success_stories table -- supabase/migrations/418_success_stories.sql)
// and submits new stories via POST /api/business/success-stories, which
// actually persists them for every visitor to see, not just the submitter.
import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Star,
  Plus,
  CheckCircle2,
  Heart,
  Share2,
  X,
  ChevronRight,
  HelpCircle,
  Eye,
  Loader2,
} from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { useAuth } from '../../lib/AuthContext';

interface SuccessStory {
  id: string;
  storyType: 'funding' | 'verification' | 'milestone' | 'certification';
  title: string;
  description: string;
  businessName: string;
  founderName: string | null;
  province: string | null;
  sector: string | null;
  beforeScore: number | null;
  afterScore: number | null;
  employeeCount: number | null;
  fundingAmount: string | null;
  challenges: string | null;
  assistanceReceived: string | null;
  statusText: string | null;
  createdAt: string;
}

interface PublicSuccessStoriesProps {
  onStartJourney?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function PublicSuccessStories({ onStartJourney, triggerNotification }: PublicSuccessStoriesProps) {
  const { user } = useAuth();
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ success: boolean; stories: SuccessStory[] }>('/public/success-stories')
      .then(res => setStories(res.stories || []))
      .catch(() => setLoadError('Could not load success stories right now.'))
      .finally(() => setLoading(false));
  }, []);

  // Filtering states
  const [filterType, setFilterType] = useState<'all' | 'funding' | 'certification' | 'verification' | 'sponsors'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Submit wizard states
  const [isSubmitFormOpen, setIsSubmitFormOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Form states
  const [formFounderName, setFormFounderName] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formBeforeScore, setFormBeforeScore] = useState(250);
  const [formAfterScore, setFormAfterScore] = useState(500);
  const [formEmployeeCount, setFormEmployeeCount] = useState(1);
  const [formFundingAmount, setFormFundingAmount] = useState('N/A');
  const [formChallenges, setFormChallenges] = useState('');
  const [formAssistance, setFormAssistance] = useState('');
  const [formStatusText, setFormStatusText] = useState('Active');
  const [formStoryType, setFormStoryType] = useState<'funding' | 'verification' | 'milestone' | 'certification'>('milestone');

  const openSubmitForm = () => {
    setPublishError(null);
    setFormFounderName('');
    setFormTitle('');
    setFormDescription('');
    setFormBeforeScore(250);
    setFormAfterScore(500);
    setFormEmployeeCount(1);
    setFormFundingAmount('N/A');
    setFormChallenges('');
    setFormAssistance('');
    setFormStatusText('Active');
    setFormStoryType('milestone');
    setWizardStep(1);
    setIsSubmitFormOpen(true);
  };

  const handlePublishStory = async () => {
    if (!formFounderName || !formTitle || !formDescription) {
      setPublishError('Please fill in Founder Name, Story Title, and Narrative.');
      return;
    }
    setIsPublishing(true);
    setPublishError(null);
    try {
      const res = await api.post<{ success: boolean; story: any }>('/business/success-stories', {
        storyType: formStoryType,
        title: formTitle,
        description: formDescription,
        founderName: formFounderName,
        beforeScore: formBeforeScore,
        afterScore: formAfterScore,
        employeeCount: formEmployeeCount,
        fundingAmount: formFundingAmount,
        challenges: formChallenges,
        assistanceReceived: formAssistance,
        statusText: formStatusText,
      });
      // Refetch the real published list rather than guessing the shape
      // the server stored (it joins in the real business_name/province).
      const refreshed = await api.get<{ success: boolean; stories: SuccessStory[] }>('/public/success-stories');
      setStories(refreshed.stories || []);
      setIsSubmitFormOpen(false);
      if (triggerNotification) {
        triggerNotification('Showcase Enlisted', 'Your success journey is now live on the SMME411 platform!', 'success');
      }
    } catch (err: any) {
      setPublishError(err?.message || (user ? 'Could not publish your story right now.' : 'Sign in to share your success story.'));
    } finally {
      setIsPublishing(false);
    }
  };

  // Real, computed aggregates from the actual published stories -- not a
  // fabricated fixed panel.
  const totalStories = stories.length;
  const avgImprovement = stories.length > 0
    ? Math.round(
        stories
          .filter(s => s.beforeScore != null && s.afterScore != null)
          .reduce((sum, s) => sum + ((s.afterScore || 0) - (s.beforeScore || 0)), 0) /
        Math.max(1, stories.filter(s => s.beforeScore != null && s.afterScore != null).length)
      )
    : 0;
  const fundingStoriesCount = stories.filter(s => s.storyType === 'funding').length;

  const filteredStories = stories.filter(story => {
    const matchesSearch =
      story.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (story.founderName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      story.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      story.description.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'all') return true;
    if (filterType === 'funding') return story.storyType === 'funding';
    if (filterType === 'certification') return story.storyType === 'certification';
    if (filterType === 'verification') return story.storyType === 'verification';
    if (filterType === 'sponsors') return story.storyType === 'milestone' || (story.employeeCount || 0) >= 5;
    return true;
  });

  return (
    <div className="space-y-8" id="full-directory">

      {/* Visual Hub Header */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden shadow-2xs">
        <div className="space-y-2 max-w-2xl">
          <span className="text-[10px] uppercase font-mono tracking-widest text-[#C18118] bg-[#E5A93B]/10 border border-[#E5A93B]/25 font-bold px-3 py-1 rounded-full inline-flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> Tangible Impact Showcases
          </span>
          <h2 className="text-xl md:text-3xl font-black text-slate-800 tracking-tight uppercase">Success Story Showcase</h2>
          <p className="text-xs md:text-sm text-slate-500 leading-relaxed font-medium">
            Real stories shared directly by verified SMME411 businesses.
          </p>
        </div>

        <button
          type="button"
          onClick={openSubmitForm}
          className="bg-[#006A4E] hover:bg-[#00523C] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer select-none shrink-0"
        >
          <Plus className="w-4 h-4" /> Share Your Success Journey
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left column: Real aggregate stats + Filters */}
        <div className="space-y-6 lg:col-span-1">

          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-5 border border-slate-800 shadow-lg space-y-4">
            <h3 className="text-xs font-black uppercase font-mono tracking-wider text-amber-400 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-amber-400" /> Showcase Stats
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Stories Shared</span>
                <span className="text-lg font-black text-emerald-400">{totalStories}</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Funding Stories</span>
                <span className="text-lg font-black text-[#E5A93B]">{fundingStoriesCount}</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10 col-span-2">
                <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-mono">Avg Score Improvement (self-reported)</span>
                <span className="text-lg font-black text-sky-400">{totalStories > 0 ? `+${avgImprovement} pts` : '--'}</span>
              </div>
            </div>
            <div className="text-[10px] text-slate-300 leading-relaxed pt-2 border-t border-white/10 font-medium">
              These stories are shared directly by SMME411 businesses, unverified beyond their own account authentication.
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 pb-2.5 border-b border-rose-100">
              <Eye className="w-4 h-4 text-[#006A4E]" /> Filter Showcase Focus
            </h3>
            <div className="relative">
              <input
                type="text"
                placeholder="Search business, founder, or town..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E] rounded-xl outline-none"
              />
              <span className="absolute left-2.5 top-3 text-slate-400 font-bold">&#x1F50D;</span>
            </div>

            <div className="space-y-1.5">
              {([
                { key: 'all', label: '🌍 All Stories', count: stories.length },
                { key: 'funding', label: '💰 Funding', count: stories.filter(s => s.storyType === 'funding').length },
                { key: 'sponsors', label: '🏢 Milestones', count: stories.filter(s => s.storyType === 'milestone' || (s.employeeCount || 0) >= 5).length },
                { key: 'certification', label: '🏅 Certification', count: stories.filter(s => s.storyType === 'certification').length },
              ] as const).map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilterType(opt.key)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                    filterType === opt.key
                      ? 'bg-[#006A4E]/5 text-[#006A4E] border-[#006A4E]/30'
                      : 'text-slate-600 hover:bg-slate-50 border-transparent hover:border-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2">{opt.label}</span>
                  <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-md font-mono text-slate-500">{opt.count}</span>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Right columns: Story feed */}
        <div className="lg:col-span-2 space-y-8">

          {loading ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-slate-200 shadow-2xs">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" />
            </div>
          ) : loadError ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-slate-200 shadow-2xs">
              <p className="text-xs text-rose-500 font-mono">{loadError}</p>
            </div>
          ) : filteredStories.length === 0 ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-slate-200 shadow-2xs space-y-4">
              <div className="w-12 h-12 bg-slate-50 border border-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto text-lg">&#x1F52D;</div>
              <p className="text-xs text-slate-500 font-mono">
                {stories.length === 0 ? 'No success stories published yet -- be the first to share yours!' : 'No success stories match the query parameters.'}
              </p>
              {stories.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setFilterType('all'); }}
                  className="text-xs font-bold text-[#006A4E] hover:underline"
                >
                  Reset Filter Parameters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              {filteredStories.map((story) => (
                <div key={story.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden transition-all duration-300 hover:shadow-md">
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-3">
                          <div className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm tracking-wider shadow-2xs bg-emerald-600 text-white">
                            {story.businessName ? story.businessName[0]?.toUpperCase() : 'B'}
                          </div>
                          <div className="text-left">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">{story.businessName}</h3>
                              {story.sector && <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold uppercase tracking-wide">{story.sector}</span>}
                            </div>
                            {story.founderName && (
                              <p className="text-[11px] text-slate-400 font-semibold font-mono">
                                Founder: <span className="text-slate-600 font-bold">{story.founderName}</span>{story.province ? ` (${story.province})` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-left">
                        <h4 className="text-xs font-black text-[#006A4E] uppercase tracking-tight flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {story.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">{story.description}</p>
                      </div>

                      {(story.challenges || story.assistanceReceived) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[11px] leading-relaxed">
                          {story.challenges && (
                            <div className="bg-red-50/20 border border-rose-100 p-3 rounded-xl text-left">
                              <span className="font-extrabold text-rose-800 block uppercase tracking-wider text-[9px] mb-1">⚠️ The Obstacle Faced</span>
                              <p className="text-slate-600 font-medium">"{story.challenges}"</p>
                            </div>
                          )}
                          {story.assistanceReceived && (
                            <div className="bg-[#006A4E]/5 border border-[#006A4E]/15 p-3 rounded-xl text-left">
                              <span className="font-extrabold text-[#006A4E] block uppercase tracking-wider text-[9px] mb-1">🎁 How SMME411 Assisted</span>
                              <p className="text-slate-600 font-medium">"{story.assistanceReceived}"</p>
                            </div>
                          )}
                        </div>
                      )}

                      {story.beforeScore != null && story.afterScore != null && (
                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-mono font-bold text-center">
                          <div>
                            <span className="text-[8px] text-slate-400 block uppercase tracking-wider">Before</span>
                            <span className="text-xs font-black text-rose-500">{story.beforeScore}</span>
                          </div>
                          <div className="border-x border-slate-100">
                            <span className="text-[8px] text-slate-400 block uppercase tracking-wider">Now</span>
                            <span className="text-xs font-black text-emerald-600">{story.afterScore}</span>
                          </div>
                          <div>
                            <span className="text-[8px] text-slate-400 block uppercase tracking-wider">Improvement</span>
                            <span className="text-xs font-black text-indigo-700">+{story.afterScore - story.beforeScore} pts</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {story.fundingAmount && story.fundingAmount !== 'N/A' && (
                          <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl px-2.5 py-1 text-[9px] font-bold tracking-wide uppercase">
                            🛡️ Capital Earned: {story.fundingAmount}
                          </span>
                        )}
                        {story.employeeCount != null && (
                          <span className="bg-slate-100 text-slate-500 rounded-xl px-2.5 py-1 text-[9px] font-bold tracking-wide uppercase">
                            👥 Staff: {story.employeeCount} active
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/success-stories/${story.id}`);
                          if (triggerNotification) triggerNotification('Link Copied', 'Shareable success URL copied to clipboard!', 'info');
                        }}
                        className="text-slate-400 hover:text-[#006A4E] transition-all"
                        title="Copy share link"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

      </div>

      {/* Share Journey Form Modal */}
      {isSubmitFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 text-slate-100 p-5 flex justify-between items-center shrink-0">
              <div className="space-y-1">
                <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-1.5 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" /> Share Your Business Success Story
                </h3>
                {!user && <p className="text-[10px] text-amber-300 leading-relaxed font-mono">Sign in to publish -- this needs your verified business account.</p>}
              </div>
              <button type="button" onClick={() => setIsSubmitFormOpen(false)} className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 md:p-8 overflow-y-auto flex-1 space-y-5 text-left">
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Your Name *</label>
                <input type="text" value={formFounderName} onChange={(e) => setFormFounderName(e.target.value)} className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Story Title *</label>
                <input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Your Story *</label>
                <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} rows={3} className="w-full text-xs p-3.5 border border-slate-200 rounded-xl focus:border-[#006A4E] focus:ring-1 focus:ring-[#006A4E]" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Story Type</label>
                  <select value={formStoryType} onChange={(e) => setFormStoryType(e.target.value as any)} className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white">
                    <option value="milestone">Milestone</option>
                    <option value="funding">Funding</option>
                    <option value="verification">Verification</option>
                    <option value="certification">Certification</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Funding Amount (if applicable)</label>
                  <input type="text" value={formFundingAmount} onChange={(e) => setFormFundingAmount(e.target.value)} className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Trust Score Before</label>
                  <input type="number" value={formBeforeScore} onChange={(e) => setFormBeforeScore(Number(e.target.value))} className="w-full text-xs p-1.5 border border-slate-200 rounded-md" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 block">Trust Score Now</label>
                  <input type="number" value={formAfterScore} onChange={(e) => setFormAfterScore(Number(e.target.value))} className="w-full text-xs p-1.5 border border-slate-200 rounded-md" />
                </div>
              </div>

              {publishError && (
                <div className="text-rose-600 text-xs bg-rose-50 border border-rose-100 rounded-xl p-3">{publishError}</div>
              )}
            </div>

            <div className="bg-slate-50 p-4 px-6 border-t border-slate-200 flex justify-end items-center shrink-0">
              <button
                type="button"
                onClick={handlePublishStory}
                disabled={isPublishing}
                className="bg-[#006A4E] hover:bg-[#00523C] disabled:bg-slate-300 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isPublishing ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Publishing...</> : <>Publish Showcase <ChevronRight className="w-3.5 h-3.5" /></>}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
