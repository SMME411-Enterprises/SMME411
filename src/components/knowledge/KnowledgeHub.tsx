// src/components/knowledge/KnowledgeHub.tsx
import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Sparkles,
  Calendar,
  Award,
  MapPin,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  FileText,
  ChevronRight,
  Bookmark,
  Users
} from 'lucide-react';
import { timeline as businessTimeline, TimelineEvent } from '../../lib/timeline/BusinessTimeline';
import { successStoryEngine, SuccessStory } from '../../lib/stories/SuccessStoryEngine';
import { KnowledgeBaseRepository } from './KnowledgeBaseRepository';

interface KnowledgeHubProps {
  businessId: string;
}

export function KnowledgeHub({ businessId }: KnowledgeHubProps) {
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [repoSearchQuery, setRepoSearchQuery] = useState('');

  function openGuide(searchTerm: string) {
    setRepoSearchQuery(searchTerm);
    document.getElementById('knowledge-base-repository')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const events = await businessTimeline.getTimeline(businessId);
        // Sort events latest first
        const sortedEvents = [...events].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setTimelineEvents(sortedEvents);

        const featuredStories = await successStoryEngine.getFeaturedStories();
        setStories(featuredStories);
      } catch (err) {
        console.error('Failed to load user-facing knowledge data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [businessId]);

  return (
    <div className="space-y-8 text-slate-100">

      {/* HEADER HERO */}
      <div className="bg-[#003425] text-white p-7 rounded-3xl text-left shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2 relative z-10">
          <span className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-3 py-1 rounded-full font-black uppercase tracking-widest">
            SMME Knowledge Hub
          </span>
          <h2 className="text-xl md:text-2xl font-black tracking-tight mt-2">
            Your Sovereign Compliance Journey
          </h2>
          <p className="text-xs text-emerald-100/75 mt-1 max-w-xl">
            Track recorded digital footprint milestones, read verified regional success stories, and acquire targeted operational templates.
          </p>
        </div>

        <div className="bg-emerald-950/45 border border-emerald-800/40 p-3 rounded-2xl flex items-center gap-2.5 relative z-10 shrink-0">
          <div className="w-10 h-10 bg-emerald-500/15 text-emerald-400 rounded-full flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="text-left">
            <span className="text-[9px] text-emerald-300 uppercase block font-bold tracking-widest">Compliance Milestones Logged</span>
            <strong className="text-base font-black text-white">
              {loading ? '...' : timelineEvents.filter((e) => e.type === 'milestone' || e.type === 'achievement').length}
            </strong>
          </div>
        </div>

        {/* Decorative corner background element */}
        <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial from-emerald-500/10 to-transparent pointer-events-none" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* TIMELINE SECTION - LEFT (2/3) */}
        <div className="lg:col-span-2 space-y-5 text-left">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-emerald-400 light:text-[#006A4E]" /> Historical Business Milestones
            </h3>
            <span className="text-xxs text-slate-500 font-medium">Auto-recorded actions</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500 font-mono">Loading dynamic milestones...</div>
          ) : timelineEvents.length === 0 ? (
            <div className="bg-slate-800/60 rounded-2xl p-8 border border-slate-800 text-center text-xs text-slate-500">
              No recorded journey milestones found for this business profile.
            </div>
          ) : (
            <div className="relative border-l border-slate-800 pl-6 ml-3 space-y-6">
              {timelineEvents.map((event) => (
                <div key={event.id} className="relative group text-left">
                  {/* Bullet indicator */}
                  <div className={`absolute -left-[31px] top-1 w-5 h-5 rounded-full border-2 border-slate-900 light:border-white flex items-center justify-center text-white ${
                    event.type === 'milestone' ? 'bg-[#006A4E]' :
                    event.type === 'achievement' ? 'bg-amber-500' :
                    event.type === 'alert' ? 'bg-rose-500' :
                    'bg-sky-500'
                  }`}>
                    {event.type === 'achievement' ? (
                      <Award className="w-2.5 h-2.5" />
                    ) : (
                      <ShieldCheck className="w-2.5 h-2.5" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xxs font-bold text-slate-500 font-mono">
                        {new Date(event.date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                      <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-wider select-none ${
                        event.type === 'milestone' ? 'bg-emerald-500/10 text-emerald-400 light:bg-[#006A4E]/10 light:text-[#006A4E]' :
                        event.type === 'achievement' ? 'bg-amber-900/30 text-amber-300 light:bg-amber-100 light:text-amber-800' :
                        event.type === 'alert' ? 'bg-red-950/40 text-red-400 light:bg-red-50/70 light:text-red-700' :
                        'bg-sky-950/40 text-sky-400 light:bg-sky-50 light:text-sky-700'
                      }`}>
                        {event.type}
                      </span>
                      {event.scoreImpact && (
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/40 light:text-emerald-600 light:bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          +{event.scoreImpact} pts
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-black text-slate-100 group-hover:text-emerald-400 light:group-hover:text-[#006A4E] transition-colors">{event.title}</h4>
                    <p className="text-xxs text-slate-400 leading-relaxed max-w-xl">{event.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SIDE STORIES & HELP RESOURCES Column - RIGHT (1/3) */}
        <div className="space-y-6 text-left">

          {/* STORIES */}
          <div className="bg-slate-800/60 rounded-2xl border border-slate-800 p-5 space-y-4">
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-800">
              <Users className="w-4 h-4 text-emerald-400 light:text-[#006A4E]" /> Verified SMME Success Stories
            </h4>

            <div className="space-y-3.5">
              {loading ? (
                <div className="text-center font-mono py-6 text-xxs text-slate-500">Loading stories...</div>
              ) : stories.slice(0, 3).map((story) => (
                <div key={story.businessId} className="text-left space-y-1 group cursor-pointer block hover:bg-slate-800/40 p-2 rounded-xl transition-all">
                  <span className="text-[8px] bg-emerald-500/10 text-emerald-400 light:bg-[#006A4E]/10 light:text-[#006A4E] px-1.5 py-0.5 rounded font-black tracking-widest uppercase">
                    {story.location}
                  </span>
                  <h5 className="text-xs font-black text-slate-100 group-hover:text-emerald-400 light:group-hover:text-[#006A4E] transition-colors">{story.businessName}</h5>
                  <p className="text-xxs text-slate-400 line-clamp-2 leading-relaxed">{story.quote}</p>
                  <div className="text-[10px] text-emerald-400 light:text-[#006A4E] font-extrabold flex items-center gap-0.5 pt-1">
                    Read verification journey <ChevronRight className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* HELP RESOURCES */}
          <div className="bg-[#006A4E]/5 rounded-2xl border border-[#006A4E]/10 p-5 space-y-4">
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-[#006A4E]/10">
              <BookOpen className="w-4 h-4 text-emerald-400 light:text-[#006A4E]" /> Helpful South African Guides
            </h4>

            <div className="space-y-2.5">
              {[
                { title: 'CIPC Fast-track guide', desc: 'Secure company name & digital directorship', searchTerm: 'CIPC' },
                { title: 'POPIA compliance check', desc: 'Sovereign consumer data privacy protection rules', searchTerm: 'POPIA' },
                { title: 'SARS Tax clearance guide', desc: 'Tendering compliance levels for public bids', searchTerm: 'SARS' }
              ].map((guide, i) => (
                <button
                  key={i}
                  onClick={() => openGuide(guide.searchTerm)}
                  className="w-full flex gap-2.5 items-start p-1.5 rounded-xl hover:bg-slate-800/40 cursor-pointer transition-all text-left"
                >
                  <div className="w-6.5 h-6.5 bg-emerald-500/10 text-emerald-400 light:bg-[#006A4E]/10 light:text-[#006A4E] rounded-lg flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    {i + 1}
                  </div>
                  <div className="text-left">
                    <h5 className="text-xxs font-black text-slate-100">{guide.title}</h5>
                    <p className="text-[9px] text-slate-400 mt-0.5">{guide.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* FULL KNOWLEDGE REPOSITORY & ARTICLE ARCHIVE */}
      <div className="pt-6 border-t border-slate-800">
        <KnowledgeBaseRepository initialSearchQuery={repoSearchQuery} />
      </div>

    </div>
  );
}
