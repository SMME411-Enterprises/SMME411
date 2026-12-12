// src/components/directory/DirectorySearch.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  MapPin,
  Star,
  Building,
  Users,
  Award,
  Crown,
  Gem,
  Shield,
  ChevronDown,
  ChevronUp,
  X,
  Loader2,
  RefreshCw,
  Mail,
  Phone,
  Globe,
  ExternalLink,
  ShieldAlert,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import { getDirectoryService, DirectoryListing } from '../../lib/directory/directory-service';
import { DirectoryUpgrade } from './DirectoryUpgrade';

interface SearchFilters {
  query: string;
  categories: string[];
  province: string;
  city: string;
  trustLevel: string;
  minTrustScore: number;
  isFeatured: boolean;
  isVerified: boolean;
  sortBy: string;
}

interface FacetData {
  categories: Array<{ name: string; count: number }>;
  provinces: Array<{ name: string; count: number }>;
  trustLevels: Array<{ level: string; count: number }>;
}

export function DirectorySearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navbarQuery = searchParams.get('q') || '';
  const navbarSector = searchParams.get('sector') || '';
  const navbarTier = searchParams.get('tier') || '';
  const navbarArea = searchParams.get('area') || '';
  const isNavSearch = searchParams.get('fromNavbar') === 'true';

  const [listings, setListings] = useState<DirectoryListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [filters, setFilters] = useState<SearchFilters>({
    query: navbarQuery || '',
    categories: navbarSector ? [navbarSector] : [],
    province: navbarArea || '',
    city: '',
    trustLevel: navbarTier || '',
    minTrustScore: 0,
    isFeatured: false,
    isVerified: false,
    sortBy: 'trust_score'
  });

  useEffect(() => {
    if (navbarQuery || navbarSector || navbarTier || navbarArea) {
      setFilters(prev => ({
        ...prev,
        query: navbarQuery,
        province: navbarArea,
        categories: navbarSector ? [navbarSector] : [],
        trustLevel: navbarTier || prev.trustLevel
      }));
    }
  }, [navbarQuery, navbarSector, navbarTier, navbarArea]);
  const [facets, setFacets] = useState<FacetData | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState<DirectoryListing | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // Self-contained debounced query state
  const [debouncedQuery, setDebouncedQuery] = useState(filters.query);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(filters.query);
    }, 300);
    return () => clearTimeout(handler);
  }, [filters.query]);

  const searchListings = useCallback(async (resetOffset: boolean = true) => {
    const currentOffset = resetOffset ? 0 : offset;
    setLoading(true);

    try {
      // Direct call to our robust local client directoryService which handles full-text queries in the browser perfectly
      const service = getDirectoryService();
      const res = await service.searchListings({
        query: debouncedQuery,
        categories: filters.categories,
        province: filters.province,
        city: filters.city,
        trustLevel: filters.trustLevel,
        minTrustScore: filters.minTrustScore,
        isFeatured: filters.isFeatured ? true : undefined,
        isVerified: filters.isVerified ? true : undefined,
        sortBy: filters.sortBy as any,
        limit: 20,
        offset: currentOffset
      });

      if (resetOffset) {
        setListings(res.listings);
      } else {
        setListings(prev => [...prev, ...res.listings]);
      }
      setTotal(res.total);
      setHasMore(res.hasMore);
      setOffset(currentOffset + 20);
      setFacets(res.facets || null);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedQuery, offset]);

  useEffect(() => {
    searchListings(true);
  }, [debouncedQuery, filters.categories, filters.province, filters.city, filters.trustLevel, filters.minTrustScore, filters.sortBy]);

  const loadMore = () => {
    if (!loading && hasMore) {
      searchListings(false);
    }
  };

  const getTrustLevelIcon = (level: string) => {
    const icons: Record<string, any> = {
      BRONZE: Award,
      SILVER: Star,
      GOLD: Crown,
      PLATINUM: Gem,
      DIAMOND: Shield
    };
    const Icon = icons[level] || Building;
    return <Icon className="w-3.5 h-3.5" />;
  };

  const getTrustLevelColor = (level: string) => {
    const colors: Record<string, string> = {
      BRONZE: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      SILVER: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
      GOLD: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
      PLATINUM: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
      DIAMOND: 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20'
    };
    return colors[level] || 'text-slate-400 bg-slate-400/10 border-slate-400/20';
  };

  return (
    <div className="space-y-6 text-left" id="directory-search-node">
      {/* Header card with styling */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative space-y-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/10 text-indigo-400 rounded-full text-[10px] font-mono uppercase tracking-wider font-extrabold">
            <Shield className="w-3 h-3" /> Public Business Registry
          </span>
          <h2 className="text-xl font-extrabold text-slate-100">South African Business Directory</h2>
          <p className="text-xs text-slate-400 max-w-xl">
            Vetted, compliant enterprises across South Africa. Discover local services, query POPIA-registered information officers, and explore verified trust profiles.
          </p>
        </div>
      </div>

      {/* Main filter query controls and search bar */}
      <div className="space-y-4 bg-slate-950/90 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
          <h3 className="text-xs font-black uppercase tracking-wider font-mono text-indigo-400 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-indigo-400" />
            <span>Search Directory by Business Name & Sector</span>
          </h3>
          <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">Real-Time Registry Query Node</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search directory by business name, services, industry, or CIPC ref..."
              value={filters.query}
              onChange={(e) => setFilters(prev => ({ ...prev, query: e.target.value }))}
              className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
            />
            {filters.query && (
              <button
                onClick={() => setFilters(prev => ({ ...prev, query: '' }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-slate-100"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className="px-4 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-mono font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4 fill-current" />
            <span>Elite Upgrade</span>
          </button>
        </div>

        {/* Integrated Relocated Filter Bar for Directory Search */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono pt-1 border-t border-slate-900">
          <div className="space-y-1">
            <label className="text-slate-400 uppercase tracking-wider text-[10px] font-bold flex items-center gap-1">
              <Filter className="w-3 h-3 text-indigo-400" /> Category
            </label>
            <select
              value={filters.categories[0] || ''}
              onChange={(e) => setFilters(prev => ({
                ...prev,
                categories: e.target.value ? [e.target.value] : []
              }))}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
            >
              <option value="">All Categories</option>
              {facets?.categories.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Province</label>
            <select
              value={filters.province}
              onChange={(e) => setFilters(prev => ({ ...prev, province: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
            >
              <option value="">All Provinces</option>
              {facets?.provinces.map(prov => (
                <option key={prov.name} value={prov.name}>
                  {prov.name} ({prov.count})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Trust Standing</label>
            <select
              value={filters.trustLevel}
              onChange={(e) => setFilters(prev => ({ ...prev, trustLevel: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
            >
              <option value="">All Standing Levels</option>
              {facets?.trustLevels.map(level => (
                <option key={level.level} value={level.level}>
                  {level.level} ({level.count})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Sort By</label>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs"
            >
              <option value="trust_score">Highest Trust Score</option>
              <option value="recent">Recently Added</option>
              <option value="view_count">Most Visited Profiles</option>
              <option value="featured">Featured Enterprises First</option>
            </select>
          </div>
        </div>

        {/* Quick Checkbox Options & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs font-mono border-t border-slate-900/60">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
              <input
                type="checkbox"
                checked={filters.isVerified}
                onChange={(e) => setFilters(prev => ({ ...prev, isVerified: e.target.checked }))}
                className="w-3.5 h-3.5 accent-indigo-500 rounded cursor-pointer"
              />
              <span>Verified Only</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
              <input
                type="checkbox"
                checked={filters.isFeatured}
                onChange={(e) => setFilters(prev => ({ ...prev, isFeatured: e.target.checked }))}
                className="w-3.5 h-3.5 accent-amber-500 rounded cursor-pointer"
              />
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Featured Only
              </span>
            </label>
          </div>

          {(filters.categories.length > 0 || filters.province || filters.trustLevel || filters.isVerified || filters.isFeatured || filters.query) && (
            <button
              onClick={() => setFilters({
                query: '',
                categories: [],
                province: '',
                city: '',
                trustLevel: '',
                minTrustScore: 0,
                isFeatured: false,
                isVerified: false,
                sortBy: 'trust_score'
              })}
              className="text-[10px] text-rose-400 hover:text-rose-300 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Clear All Filters
            </button>
          )}
        </div>
      </div>

      {/* Elite Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden my-8 shadow-2xl">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-100">
                  Directory Upgrade & Supporting Documentation
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="p-1 text-slate-400 hover:text-slate-100 bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[80vh] overflow-y-auto scrollbar-thin">
              <DirectoryUpgrade onUpgrade={() => setShowUpgradeModal(false)} />
            </div>
          </div>
        </div>
      )}


      {/* Quick Sector Shortcuts */}
      <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1 font-mono">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Sector Shortcuts
          </span>
          {filters.categories.length > 0 && (
            <button
              type="button"
              onClick={() => setFilters(prev => ({ ...prev, categories: [] }))}
              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-mono font-bold cursor-pointer"
            >
              Reset Sector Filter
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Retail', icon: '🛒' },
            { label: 'ICT', icon: '💻' },
            { label: 'Agriculture', icon: '🌾' },
            { label: 'Technology', icon: '⚡' },
            { label: 'Manufacturing', icon: '⚙️' },
            { label: 'Food & Beverage', icon: '🍔' },
            { label: 'Professional Services', icon: '💼' }
          ].map(sec => {
            const isSelected = filters.categories.includes(sec.label);
            return (
              <button
                key={sec.label}
                type="button"
                onClick={() => {
                  setFilters(prev => ({
                    ...prev,
                    categories: isSelected ? [] : [sec.label]
                  }));
                }}
                className={`text-xs px-3 py-1.5 rounded-xl border font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-400 font-bold shadow-md shadow-indigo-500/30'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <span>{sec.icon}</span>
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {isNavSearch && (
        <div className="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl flex items-center justify-between gap-4 animate-pulse-subtle shadow-lg shadow-indigo-950/20">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
            </span>
            <div className="text-xs text-indigo-200">
              <span className="font-bold text-slate-100">Global Search Active:</span> Displaying matches for{' '}
              {navbarQuery ? <span className="text-slate-100 font-semibold">"{navbarQuery}"</span> : <span className="text-slate-100 font-semibold">all listings</span>}
              {navbarSector && <> under Sector <span className="text-indigo-400 bg-indigo-500/15 px-1.5 py-0.5 rounded font-mono font-bold text-[10px]">{navbarSector}</span></>}
              {navbarArea && <> in Area <span className="text-indigo-400 bg-indigo-500/15 px-1.5 py-0.5 rounded font-mono font-bold text-[10px]">{navbarArea}</span></>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs bg-indigo-500/25 border border-indigo-500/35 px-2.5 py-1 rounded-full text-indigo-300 font-mono font-bold">
              {total} matches
            </span>
            <button
              onClick={() => {
                setSearchParams({});
                setFilters({
                  query: '',
                  categories: [],
                  province: '',
                  city: '',
                  trustLevel: '',
                  minTrustScore: 0,
                  isFeatured: false,
                  isVerified: false,
                  sortBy: 'trust_score'
                });
              }}
              className="text-indigo-400 hover:text-slate-100 transition-colors"
              title="Clear Global Search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Meta feedback line */}
      <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 bg-slate-950/40 px-4 py-2 border border-slate-800 rounded-xl">
        <span>{loading ? 'Searching...' : `Discovered ${total} verified enterprise matches`}</span>
        <button
          onClick={() => searchListings(true)}
          className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          Reload
        </button>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {listings.map((listing) => {
          return (
            <div
              key={listing.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
              onClick={() => {
                setSelectedListing(listing);
                setShowDetail(true);
              }}
            >
              {/* Card top banner */}
              <div className="relative h-28 bg-gradient-to-br from-indigo-950 to-slate-900 flex items-center justify-center border-b border-slate-800">
                <div className="absolute right-0 bottom-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl" />
                <div className="text-3xl">🏢</div>
                
                {/* Visual badges */}
                <div className="absolute top-3 right-3 flex gap-1">
                  {listing.isFeatured && (
                    <span className="px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[8px] font-mono font-extrabold uppercase rounded">
                      Featured
                    </span>
                  )}
                  {listing.isVerified && (
                    <span className="px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[8px] font-mono font-extrabold uppercase rounded">
                      ✓ Vetted
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-xs text-slate-100 group-hover:text-indigo-400 transition truncate max-w-[150px]">
                      {listing.listingTitle}
                    </h4>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[8px] font-mono font-extrabold rounded border ${getTrustLevelColor(listing.trustLevel)}`}>
                      {getTrustLevelIcon(listing.trustLevel)}
                      {listing.trustScore} PTS
                    </span>
                  </div>
                  {listing.tagline && (
                    <p className="text-[10px] text-slate-400 leading-tight italic line-clamp-1">{listing.tagline}</p>
                  )}
                </div>

                <div className="space-y-1.5 border-t border-slate-800/60 pt-2 text-[10px] text-slate-400">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{listing.city}, {listing.province}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-500" />
                    <span>{listing.industry || 'General Industry'}</span>
                  </div>
                </div>

                {listing.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1.5">
                    {listing.categories.slice(0, 2).map(category => (
                      <span
                        key={category}
                        className="px-1.5 py-0.5 bg-slate-950 text-slate-400 text-[8px] font-mono rounded"
                      >
                        {category}
                      </span>
                    ))}
                    {listing.categories.length > 2 && (
                      <span className="px-1.5 py-0.5 bg-slate-950 text-slate-500 text-[8px] font-mono rounded">
                        +{listing.categories.length - 2}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {listings.length === 0 && !loading && (
        <div className="text-center py-16 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
          <ShieldAlert className="w-10 h-10 text-slate-600 mx-auto" />
          <h4 className="font-bold text-sm text-slate-300">No Enterprise Matches Found</h4>
          <p className="text-[10px] text-slate-500">Adjust your criteria or query string to search alternative vectors.</p>
        </div>
      )}

      {/* DETAIL MODAL */}
      {showDetail && selectedListing && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto relative shadow-2xl" id="listing-detail-modal">
            {/* Close */}
            <button 
              onClick={() => setShowDetail(false)} 
              className="absolute right-5 top-5 p-1 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Profile banner */}
            <div className="h-32 bg-gradient-to-r from-indigo-950 to-slate-900 border-b border-slate-800 flex items-end p-5 relative">
              <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl" />
              <div className="flex items-center gap-4 relative">
                <div className="w-14 h-14 bg-indigo-600 border-2 border-slate-800 rounded-xl flex items-center justify-center text-2xl">
                  🏢
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-100">{selectedListing.listingTitle}</h3>
                  <p className="text-[10px] text-slate-300">{selectedListing.tagline || 'Verified Local SMME'}</p>
                </div>
              </div>
            </div>

            {/* Content body */}
            <div className="p-6 space-y-6 text-xs text-slate-300">
              {/* About description */}
              <div className="space-y-1.5">
                <h5 className="font-bold uppercase tracking-wider text-[10px] text-indigo-400 font-mono">Company Profile Overview</h5>
                <p className="leading-relaxed text-slate-400 font-sans">{selectedListing.listingDescription}</p>
              </div>

              {/* Trust breakdown card */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <div className="text-[9px] font-mono text-slate-500 uppercase">Trust Standing</div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-slate-100 font-mono">{selectedListing.trustScore} Pts</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-extrabold uppercase border ${getTrustLevelColor(selectedListing.trustLevel)}`}>
                      {selectedListing.trustLevel} Level
                    </span>
                  </div>
                </div>

                <div className="text-center sm:text-right space-y-1 font-mono text-[9px] text-slate-500">
                  <div>
                    Verification Status:{' '}
                    {selectedListing.isVerified ? (
                      <span className="text-emerald-400 font-extrabold">VERIFIED✓</span>
                    ) : (
                      <span className="text-slate-400 font-extrabold">UNVERIFIED</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Enterprise particulars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-2">
                  <h6 className="font-bold text-[10px] uppercase text-slate-400 font-mono">Contact Details</h6>
                  <div className="space-y-1.5 font-mono text-[10px] text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      <a href={`mailto:${selectedListing.publicEmail}`} className="hover:text-slate-100 truncate">{selectedListing.publicEmail}</a>
                    </div>
                    {selectedListing.publicPhone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-500" />
                        <span>{selectedListing.publicPhone}</span>
                      </div>
                    )}
                    {selectedListing.websiteUrl && (
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-500" />
                        <a href={selectedListing.websiteUrl} target="_blank" rel="noreferrer" className="hover:text-slate-100 flex items-center gap-1">
                          Website <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl space-y-2">
                  <h6 className="font-bold text-[10px] uppercase text-slate-400 font-mono">Business Registry Data</h6>
                  <div className="space-y-1.5 font-mono text-[10px] text-slate-400">
                    <div>Industry: <span className="text-slate-100">{selectedListing.industry}</span></div>
                    {selectedListing.businessType && <div>Type: <span className="text-slate-100">{selectedListing.businessType}</span></div>}
                    {selectedListing.yearEstablished && <div>Established: <span className="text-slate-100">{selectedListing.yearEstablished}</span></div>}
                    {selectedListing.employeeCount && <div>Employee Count: <span className="text-slate-100">{selectedListing.employeeCount}</span></div>}
                  </div>
                </div>
              </div>

              {/* Categories, Tags & Services */}
              <div className="space-y-3">
                {selectedListing.services.length > 0 && (
                  <div className="space-y-1.5">
                    <h6 className="font-bold uppercase tracking-wider text-[9px] text-slate-400 font-mono">Services Offered</h6>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedListing.services.map(service => (
                        <span key={service} className="px-2 py-1 bg-slate-950 text-slate-300 rounded font-mono text-[10px]">
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
