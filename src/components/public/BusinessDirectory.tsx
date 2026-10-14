// src/components/public/BusinessDirectory.tsx
//
// This used to render 7 hardcoded SAMPLE_BUSINESSES (fake owners, trust
// scores, employee counts) -- and this exact page (routed at /directory/
// public) is the one SEOHead's own schema.org SearchAction target points
// search engines and the site's own search box at, so real visitors and
// crawlers were being funneled to entirely invented businesses. Now a
// thin client over the real, published business_directory table via the
// same GET /api/public/directory endpoint public-site's own directory
// page and src/lib/network/discovery-engine.ts already use.
import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  MapPin,
  Award,
  Sparkles,
  ShieldCheck,
  Building2,
  ArrowUpRight,
  X
} from 'lucide-react';
import PublicBusinessProfile from './PublicBusinessProfile';
import { getTrustTier } from '../../lib/score/trustScale';
import { SEOHead } from '../seo/SEOHead';

interface DirectoryListing {
  id: string;
  businessId: string;
  title: string;
  description?: string;
  industry?: string;
  subIndustry?: string;
  employeeCount?: number;
  city?: string;
  province?: string;
  trustScore?: number;
  trustLevel?: string;
  isVerified?: boolean;
}

const PROVINCES = ['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape', 'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape'];

export function BusinessDirectory() {
  const [listings, setListings] = useState<DirectoryListing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedProvince, setSelectedProvince] = useState<string>('');
  const [minTrustScore, setMinTrustScore] = useState<number>(0);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const qs = new URLSearchParams({ limit: '100' });
        if (search.trim()) qs.set('q', search.trim());
        if (selectedProvince) qs.set('province', selectedProvince);

        const res = await fetch(`/api/public/directory?${qs.toString()}`);
        const json = await res.json();
        if (cancelled) return;

        if (!res.ok || json.success === false) {
          setListings([]);
          setTotal(0);
          setLoadError('Could not load the directory right now. Please try again shortly.');
          return;
        }

        setListings(Array.isArray(json.listings) ? json.listings : []);
        setTotal(typeof json.total === 'number' ? json.total : (json.listings || []).length);
      } catch (err) {
        if (!cancelled) {
          setListings([]);
          setTotal(0);
          setLoadError('Could not load the directory right now. Please try again shortly.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
    // search/province are sent to the real query itself; minTrustScore is
    // applied client-side below against whatever page of real results came back.
  }, [search, selectedProvince]);

  const filteredBusinesses = useMemo(() => {
    return listings.filter(l => (l.trustScore ?? 0) >= minTrustScore);
  }, [listings, minTrustScore]);

  const distinctIndustries = useMemo(
    () => Array.from(new Set(listings.map(l => l.industry).filter((v): v is string => !!v))),
    [listings]
  );

  const scoreTheme = (score: number) => {
    const tier = getTrustTier(score);
    if (tier.id === 'platinum' || tier.id === 'diamond') return { text: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20", tag: tier.name };
    if (tier.id === 'gold') return { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", tag: tier.name };
    return { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", tag: tier.name };
  };

  return (
    <div className="space-y-6" id="business-directory-root">
      <SEOHead
        title="Verified South African SMME Directory | SMME411"
        description="Search published, verified South African SMMEs and informal traders filtered by province, industry, and Trust Score."
        canonicalUrl="https://smme411.biz/directory/public"
      />

      {/* Header Panel */}
      <div className="bg-slate-950 border border-slate-800 p-6 md:p-8 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Building2 className="w-48 h-48 text-indigo-400" />
        </div>

        <div className="space-y-4 max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" /> Public Business Ecosystem
          </div>
          <h1 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-sans">
            SMME411 Business Directory
          </h1>
          <p className="text-xs md:text-sm text-slate-400 leading-relaxed font-sans">
            Published South African SMMEs and informal traders who have opted into the public directory, with their real Trust Score.
          </p>

          <div className="flex flex-wrap gap-4 pt-1 text-xxs font-mono text-slate-400 uppercase tracking-widest">
            <span className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <strong className="text-white">{total}</strong> Published Listings
            </span>
            <span className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <strong className="text-white">{distinctIndustries.length}</strong> Industry Sectors Shown
            </span>
          </div>
        </div>
      </div>

      {/* Filters Hub */}
      <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4 items-center">

        {/* Text Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by name, city, industry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xxs text-white focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>

        {/* Province Filter */}
        <select
          value={selectedProvince}
          onChange={(e) => setSelectedProvince(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xxs text-slate-300 focus:outline-none focus:border-indigo-500 font-mono"
        >
          <option value="">All Provinces</option>
          {PROVINCES.map(val => (
            <option key={val} value={val}>{val}</option>
          ))}
        </select>

        {/* Trust Score Threshold */}
        <select
          value={minTrustScore}
          onChange={(e) => setMinTrustScore(Number(e.target.value))}
          className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xxs text-amber-400 font-bold focus:outline-none focus:border-indigo-500 font-mono"
        >
          <option value={0} className="text-slate-300">Min Trust Score (Any)</option>
          <option value={600} className="text-emerald-400">600+ (Silver)</option>
          <option value={700} className="text-emerald-400">700+ (Funding Ready)</option>
          <option value={750} className="text-amber-400">750+ (Gold)</option>
          <option value={850} className="text-indigo-400">850+ (Platinum)</option>
        </select>

      </div>

      {/* Grid List */}
      {loading ? (
        <div className="border border-slate border-dashed border-slate-800 rounded-2xl py-12 text-center text-slate-500 font-mono text-xs">
          Loading published directory listings...
        </div>
      ) : loadError ? (
        <div className="border border-dashed border-rose-800/60 bg-rose-950/10 rounded-2xl py-12 text-center text-rose-400 font-mono text-xs">
          {loadError}
        </div>
      ) : filteredBusinesses.length === 0 ? (
        <div className="border border-slate border-dashed border-slate-800 rounded-2xl py-12 text-center text-slate-500 font-mono text-xs">
          {search || selectedProvince || minTrustScore > 0
            ? 'No published listings match these filters yet.'
            : 'No published directory listings yet. Businesses appear here once their listing is verified and published.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="directory-grid-view">
          {filteredBusinesses.map((bz) => {
            const theme = scoreTheme(bz.trustScore ?? 0);
            const location = [bz.city, bz.province].filter(Boolean).join(', ') || 'South Africa';
            return (
              <div
                key={bz.id}
                className="bg-slate-950 border border-slate-800 hover:border-slate-800 rounded-3xl p-5 flex flex-col justify-between space-y-4 hover:shadow-xl transition-all"
                id={`directory-card-${bz.id}`}
              >

                {/* Header */}
                <div className="space-y-1">
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-[10px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-400 font-mono uppercase tracking-widest leading-none">
                      {bz.subIndustry || bz.industry || 'General'}
                    </span>
                    <div className="flex gap-1">
                      <span className={`text-[9px] ${theme.bg} ${theme.text} ${theme.border} border px-1.5 py-0.5 rounded uppercase font-mono font-bold leading-none`}>
                        {theme.tag}
                      </span>
                      {bz.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                  </div>

                  <h3 className="text-white font-bold text-sm pt-2 hover:text-indigo-400 transition-colors leading-snug">
                    {bz.title}
                  </h3>

                  {typeof bz.employeeCount === 'number' && bz.employeeCount > 0 && (
                    <p className="text-[10px] text-slate-400 font-sans">
                      {bz.employeeCount} {bz.employeeCount === 1 ? 'employee' : 'employees'}
                    </p>
                  )}
                </div>

                {/* Score meters & meta */}
                <div className="flex justify-between items-center bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-slate-400 font-sans text-xs">
                    <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate max-w-32">{location}</span>
                  </div>

                  <div className="text-right flex items-center gap-2">
                    <div className="font-mono text-right">
                      <span className="block text-[8px] text-slate-500 uppercase tracking-wider font-mono">TRUST SCORE</span>
                      <strong className={`text-xs ${theme.text} font-bold font-mono`}>{bz.trustScore ?? '--'}</strong>
                    </div>
                  </div>
                </div>

                {/* Button Action */}
                <button
                  onClick={() => setSelectedBusinessId(bz.businessId)}
                  className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white font-mono text-xxs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  Inspect Public DNA
                  <ArrowUpRight className="w-3.5 h-3.5 text-indigo-400" />
                </button>

              </div>
            );
          })}
        </div>
      )}

      {/* Inline DNA Dialog Modal */}
      {selectedBusinessId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl max-h-[85vh] overflow-y-auto bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl p-6">

            <button
              onClick={() => setSelectedBusinessId(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-all cursor-pointer z-10"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mt-4">
              <PublicBusinessProfile
                businessId={selectedBusinessId}
                onClose={() => setSelectedBusinessId(null)}
                triggerNotification={(msg, type) => console.log(`[Eco DNA Notify]: ${msg}`)}
              />
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
