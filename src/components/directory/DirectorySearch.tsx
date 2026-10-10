import { useState } from 'react';
import { Search, MapPin, Briefcase, Star } from 'lucide-react';

interface BusinessItem {
  id: string;
  businessName: string;
  location: string;
  industry: string;
  trustScore: number;
  verificationLevel: string;
  fundingReady: boolean;
  products?: string[];
}

export function DirectorySearch() {
  const [filters, setFilters] = useState({
    query: '',
    location: '',
    industry: '',
    minTrustScore: 0,
    verificationLevel: ''
  });
  const [results, setResults] = useState<BusinessItem[]>([]);
  const [loading, setLoading] = useState(false);
  
  const handleSearch = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/directory/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(filters)
      });
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Error performing directory search:', err);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="directory-search space-y-6" id="directory-component-container">
      <div className="search-header space-y-2">
        <h1 className="text-xl md:text-2xl font-black text-white font-sans uppercase">Business Directory</h1>
        <p className="text-xs text-slate-400 font-sans">Find and filter verified South African township businesses and suppliers</p>
      </div>
      
      <div className="search-filters grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl items-end font-mono text-xxs">
        <div className="flex flex-col space-y-1.5">
          <label className="text-slate-400 font-bold uppercase">Name Search</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Business name..."
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-white focus:outline-none focus:border-indigo-500 text-xxs font-mono"
            />
          </div>
        </div>
        
        <div className="flex flex-col space-y-1.5">
          <label className="text-slate-400 font-bold uppercase">Location</label>
          <div className="relative">
            <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="City, township..."
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-white focus:outline-none focus:border-indigo-500 text-xxs font-mono"
            />
          </div>
        </div>
        
        <div className="flex flex-col space-y-1.5">
          <label className="text-slate-400 font-bold uppercase">Sector</label>
          <div className="relative">
            <Briefcase size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={filters.industry}
              onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
              className="w-full bg-slate-955 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-300 focus:outline-none focus:border-indigo-500 text-xxs font-mono"
            >
              <option value="">All Industries</option>
              <option value="retail">Retail</option>
              <option value="manufacturing">Manufacturing</option>
              <option value="services">Services</option>
              <option value="agriculture">Agriculture</option>
              <option value="technology">Technology</option>
            </select>
          </div>
        </div>
        
        <div className="flex flex-col space-y-1.5">
          <label className="text-slate-400 font-bold uppercase">Rating Status</label>
          <div className="relative">
            <Star size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={filters.minTrustScore}
              onChange={(e) => setFilters({ ...filters, minTrustScore: parseInt(e.target.value) })}
              className="w-full bg-slate-955 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-amber-400 font-bold focus:outline-none focus:border-indigo-500 text-xxs font-mono"
            >
              <option value="0" className="text-slate-300">All Scores (Any)</option>
              <option value="600" className="text-yellow-450">600+ (Silver)</option>
              <option value="700" className="text-emerald-400">700+ (Funding Ready)</option>
              <option value="750" className="text-amber-400">750+ (Gold)</option>
              <option value="850" className="text-indigo-400">850+ (Platinum)</option>
            </select>
          </div>
        </div>
        
        <button onClick={handleSearch} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-mono font-bold py-2 rounded-xl text-xxs transition-all cursor-pointer">
          SEARCH REGISTER
        </button>
      </div>
      
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-4">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-center font-mono text-xs text-slate-500">Querying live registries...</div>
        </div>
      ) : (
        <div className="results-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.length === 0 ? (
            <div className="md:col-span-3 text-center border border-slate-850 border-dashed rounded-2xl py-12 font-mono text-xs text-slate-500">
              No verified micro-enterprises found matching conditions. Try searching or expanding parameters.
            </div>
          ) : (
            results.map((business) => (
              <div key={business.id} className="business-card bg-slate-900 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-3">
                    <h3 className="text-white font-bold text-sm leading-snug">{business.businessName}</h3>
                    <div className="bg-indigo-500/10 text-indigo-400 text-xxs font-mono px-2 py-0.5 rounded border border-indigo-500/20">
                      Score: {business.trustScore}
                    </div>
                  </div>
                  
                  <div className="space-y-1 font-mono text-xxs text-slate-400">
                    <div className="flex items-center gap-1">
                      <MapPin size={12} className="text-rose-500 inline" />
                      {business.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Briefcase size={12} className="text-indigo-405 inline" />
                      {business.industry}
                    </div>
                  </div>
                </div>
                
                {business.fundingReady && (
                  <div className="funding-badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase tracking-wider text-center">
                    ✓ Funding Ready status confirmed
                  </div>
                )}
                
                <button className="w-full bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-white font-mono text-xxs py-2 rounded-xl transition-all cursor-pointer">
                  View Profile details
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
