import React, { useState, useEffect } from 'react';
import { Building2, MapPin, Coins, Sparkles, ArrowRight, Award } from 'lucide-react';
import { supabase } from '../../lib/db/supabase';

interface HeroSectionProps {
  onCtaClick?: () => void;
  businessScore?: number;
}

// Snappy cubic ease-out count-up animation component
function AnimatedNumber({ 
  value, 
  duration = 1500, 
  format 
}: { 
  value: number; 
  duration?: number; 
  format: (val: number) => string; 
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startValue = displayValue;
    // Snappy transition start to avoid long-tail load
    if (startValue === 0 && value > 10) {
      startValue = Math.floor(value * 0.85); 
    }
    
    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Cubic easeOut for dynamic organic pacing
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (value - startValue) * easeProgress;
      setDisplayValue(current);
      
      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [value, duration]);

  return <>{format(displayValue)}</>;
}

export function HeroSection({ onCtaClick, businessScore }: HeroSectionProps) {
  // No fabricated baseline -- this used to start at 2,500 businesses /
  // 23 townships / R12.4M funding and only ever count *up* from there,
  // so an empty or fresh database still claimed those exact numbers to
  // every visitor. Reporting the real counts instead.
  const [stats, setStats] = useState({
    businesses: 0,
    townships: 0,
    funding: 0,
  });
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    async function fetchStats() {
      try {
        setIsUpdating(true);
        // Fetch all businesses from simulated db
        const { data: businessesList } = await supabase.from('businesses').select('*');
        const list = businessesList || [];

        // Extract townships from location fields
        const locations = list
          .map((b: any) => (b.location || '').toLowerCase().split(',')[0].trim())
          .filter(Boolean);
        const uniqueLocationsCount = new Set(locations).size;

        // Fetch approved funding total. Uses the public_funding_summary
        // view (supabase/migrations/440_fix_critical_rls_gaps.sql) rather
        // than selecting raw fact_business_funding rows directly -- this
        // page is reachable by anonymous visitors, and the raw table
        // carries individual businesses' funding amounts by business_id,
        // which anon should never be able to enumerate.
        const { data: fundingSummary } = await supabase.from('public_funding_summary').select('total_approved_funding').single();
        const totalApproved = Number(fundingSummary?.total_approved_funding || 0);

        setStats({
          businesses: list.length,
          townships: uniqueLocationsCount,
          funding: totalApproved,
        });

        // Trigger a temporary glow animation
        setTimeout(() => setIsUpdating(false), 800);
      } catch (err) {
        console.error('Error calculating hero stats:', err);
        setIsUpdating(false);
      }
    }

    fetchStats();

    // Listen to real-time updates from simulated database
    window.addEventListener('db_updated', fetchStats);
    return () => {
      window.removeEventListener('db_updated', fetchStats);
    };
  }, []);

  return (
    <section 
      className="relative overflow-hidden rounded-3xl p-8 sm:p-12 lg:p-16 shadow-2xl border border-slate-800/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/25 via-slate-950 to-slate-950" 
      id="home-messaging-hero"
    >
      {/* Background Decorative Radial Glows */}
      <div className="absolute top-0 left-1/4 -translate-y-1/2 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none animate-pulse duration-[8s]" />
      <div className="absolute bottom-0 right-1/4 translate-y-1/2 w-96 h-96 bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none animate-pulse duration-[10s]" />
      
      {/* Subtle digital grid pattern representing the operating system & growth network */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto space-y-8">
        
        {/* Sovereign Badge & Business Score */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div 
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 border border-blue-500/25 rounded-full text-blue-400 text-[10px] font-mono font-black uppercase tracking-widest leading-none"
            id="hero-sovereign-badge"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-yellow-400" />
            South Africa's Small Business Operating System
          </div>

          {businessScore !== undefined && (
            <div 
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/25 rounded-full text-emerald-400 text-[10px] font-mono font-black uppercase tracking-widest leading-none animate-fade-in"
              id="hero-business-score-badge"
            >
              <Award className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              SMME Trust Score: {Math.round(businessScore)}/1000
            </div>
          )}
        </div>

        {/* Dynamic Typography Title */}
        <h1
          className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-100 leading-tight sm:leading-none font-sans"
          id="home-hero-heading"
        >
          The Operating System for <br className="hidden sm:inline" />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-400 light:from-blue-600 light:via-indigo-600 light:to-emerald-600">
            South African Entrepreneurs
          </span>
        </h1>
        
        {/* Paragraph Description */}
        <p 
          className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed font-sans" 
          id="home-hero-description"
        >
          SMME411 is <strong className="text-slate-100">South Africa's Small Business Operating System</strong>. Register, get funded, track compliance, map your supply chain, and scale from a single unified hub. Everything you need to start, run, and grow is built-in.
        </p>

        {/* Interactive Main Call-to-Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto" id="hero-actions-container">
          <button 
            className="group w-full sm:w-auto bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 hover:from-emerald-400 hover:via-teal-400 hover:to-blue-500 active:scale-95 text-white font-extrabold text-xs tracking-wider uppercase px-8 py-4 rounded-xl flex items-center justify-center gap-2.5 shadow-xl shadow-emerald-950/25 transition-all duration-300 cursor-pointer border border-emerald-400/20 hover:border-emerald-400/40"
            onClick={onCtaClick} 
            id="hero-cta-btn"
          >
            Start Growing Your Business 
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
          
          <button 
            className="w-full sm:w-auto bg-slate-900/85 hover:bg-slate-800 active:scale-95 text-slate-300 hover:text-slate-100 border border-slate-800 hover:border-slate-700 text-xs font-bold uppercase tracking-wide px-6 py-4 rounded-xl transition-all cursor-pointer backdrop-blur-sm"
            onClick={() => {
              const roadmapEl = document.getElementById('welcome-growth-portal');
              if (roadmapEl) roadmapEl.scrollIntoView({ behavior: 'smooth' });
            }}
            id="hero-secondary-btn"
          >
            Explore Roadmaps
          </button>
        </div>
        
        {/* High-Fidelity Stats Cards Row */}
        <div 
          className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full pt-10 border-t border-slate-900/60" 
          id="home-hero-stats-row"
        >
          {/* Stat 1: Businesses */}
          <div 
            className={`bg-slate-900/30 backdrop-blur-md border ${
              isUpdating ? 'border-blue-500/60 shadow-lg shadow-blue-500/5 scale-[1.01]' : 'border-slate-800/60'
            } hover:border-blue-500/40 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center gap-4 text-left transition-all duration-350 hover:scale-[1.02] group`} 
            id="hero-stat-businesses"
          >
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl group-hover:bg-blue-500/20 group-hover:text-blue-300 transition-colors shadow-inner">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight leading-none">
                <AnimatedNumber
                  value={stats.businesses}
                  format={(val) => Math.floor(val).toLocaleString() + '+'} 
                />
              </span>
              <span className="block text-xs text-slate-400 font-medium tracking-wide mt-2">Businesses Onboarded</span>
            </div>
          </div>

          {/* Stat 2: Townships */}
          <div 
            className={`bg-slate-900/30 backdrop-blur-md border ${
              isUpdating ? 'border-emerald-500/60 shadow-lg shadow-emerald-500/5 scale-[1.01]' : 'border-slate-800/60'
            } hover:border-emerald-500/40 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center gap-4 text-left transition-all duration-350 hover:scale-[1.02] group`} 
            id="hero-stat-townships"
          >
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl group-hover:bg-emerald-500/20 group-hover:text-emerald-300 transition-colors shadow-inner">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight leading-none">
                <AnimatedNumber
                  value={stats.townships}
                  format={(val) => Math.floor(val).toString()} 
                />
              </span>
              <span className="block text-xs text-slate-400 font-medium tracking-wide mt-2">Townships & Towns</span>
            </div>
          </div>

          {/* Stat 3: Funding */}
          <div 
            className={`bg-slate-900/30 backdrop-blur-md border ${
              isUpdating ? 'border-amber-500/60 shadow-lg shadow-amber-500/5 scale-[1.01]' : 'border-slate-800/60'
            } hover:border-amber-500/40 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center gap-4 text-left transition-all duration-350 hover:scale-[1.02] group`} 
            id="hero-stat-funding"
          >
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl group-hover:bg-amber-500/20 group-hover:text-amber-400 transition-colors shadow-inner">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight leading-none">
                <AnimatedNumber
                  value={stats.funding}
                  format={(val) => 'R ' + (val / 1000000).toFixed(1) + 'M'} 
                />
              </span>
              <span className="block text-xs text-slate-400 font-medium tracking-wide mt-2">Funding Unlocked</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
