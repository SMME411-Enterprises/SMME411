import React, { useEffect, useState } from 'react';
import { MapPin, Award, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';

// This used to headline "Verified Local Success Stories -- Real growth
// metrics from active traders" over 3 entirely hardcoded, fictional case
// studies (Soweto spaza, Musina farm stall, Makhanda tech startup) shown
// as real to every visitor, including funders/investors browsing the
// homepage. The real success-stories system already exists (GET
// /api/public/success-stories, backend/routes/public.js, reading the
// real success_stories table) and is used honestly by
// PublicSuccessStories.tsx on /about -- this now reads the same real
// endpoint instead of its own fictional cards.
interface SuccessStory {
  id: string;
  title: string;
  description: string;
  businessName: string;
  province: string | null;
  storyType: string;
  beforeScore: number | null;
  afterScore: number | null;
}

export function RegionalCoverage() {
  const regions = [
    'Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape',
    'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape'
  ];

  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.get<{ success: boolean; stories: SuccessStory[] }>('/public/success-stories')
      .then(res => {
        if (!cancelled) setStories((res.stories || []).slice(0, 3));
      })
      .catch(() => { /* stays empty -- honest empty state below */ })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="space-y-10 text-left" id="home-regional-coverage">
      
      {/* Provinces Tag Cloud Container */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <h2 
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2"
            id="regional-coverage-heading"
          >
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block" />
            Across All 9 Provinces
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-medium" id="regional-coverage-subtitle">
            From Soweto to Musina, Khayelitsha to Makhanda
          </p>
        </div>
        
        <div 
          className="flex flex-wrap gap-2.5" 
          id="provinces-tags-container"
        >
          {regions.map(region => (
            <span 
              key={region} 
              className="px-4 py-2 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 hover:bg-slate-800 cursor-pointer transition-all duration-200 select-none shadow-sm"
              id={`region-tag-${region.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
            >
              🇿🇦 {region}
            </span>
          ))}
        </div>
      </div>
      
      {/* Success Stories Sub-section */}
      <div className="space-y-5" id="regional-success-stories">
        <div className="space-y-1">
          <h3 
            className="text-lg font-bold text-slate-100 flex items-center gap-2"
            id="success-stories-heading"
          >
            <Award className="w-5 h-5 text-yellow-400" />
            Local Success Stories
          </h3>
          <p className="text-xxs uppercase tracking-wider font-mono font-black text-slate-500">
            Shared directly by SMME411 businesses
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : stories.length === 0 ? (
          <Card radius="2xl" padding="md" className="text-center space-y-2">
            <p className="text-xs text-slate-400">No success stories published yet -- be the first to share yours.</p>
            <a href="/about" className="text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1">
              Share Your Success Journey <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </Card>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
            id="success-stories-grid"
          >
            {stories.map(story => (
              <Card
                key={story.id}
                radius="2xl"
                padding="md"
                className="space-y-4 shadow-xl transition-all duration-300 hover:scale-[1.01] hover:border-emerald-500/30 select-none"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold font-sans">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    {story.businessName}{story.province ? `, ${story.province}` : ''}
                  </div>
                  <StatusBadge tone="success" size="xs" label={story.storyType} />
                </div>

                <div className="space-y-1">
                  <h4 className="text-base font-extrabold text-slate-100">{story.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{story.description}</p>
                </div>

                {story.beforeScore != null && story.afterScore != null && (
                  <div className="pt-3 border-t border-slate-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold text-emerald-400 font-mono tracking-tight">
                      Trust Score {story.beforeScore} → {story.afterScore}
                    </span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

    </section>
  );
}
