// src/components/public/BusinessDirectory.tsx
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  SlidersHorizontal, 
  Award, 
  Sparkles, 
  ShieldCheck, 
  Building2, 
  ArrowUpRight,
  TrendingUp,
  Briefcase,
  X 
} from 'lucide-react';
import PublicBusinessProfile from './PublicBusinessProfile';
import { SEOHead } from '../seo/SEOHead';
import { BusinessSearchIntegration } from '../../lib/gemini/business-integration';
import { GeminiFileSearchService } from '../../lib/gemini/file-search-service';

interface Business {
  id: string;
  name: string;
  owner: string;
  location: string;
  industry: 'Retail' | 'Services' | 'Manufacturing' | 'Agri-Processing';
  township: 'Soweto' | 'Gugulethu' | 'Alexandra' | 'Khayelitsha' | 'Mitchells Plain' | 'Umlazi';
  trustScore: number;
  verificationState: 'verified' | 'unverified';
  employees: number;
  category: string;
}

// Seed dynamic data
const SAMPLE_BUSINESSES: Business[] = [
  {
    id: 'b-gugulethu-trader',
    name: "Gugulethu Spaza Traders",
    owner: "Thokozani Nkwanyana",
    location: "Gugulethu, Cape Town",
    township: "Gugulethu",
    industry: "Retail",
    trustScore: 785,
    verificationState: "verified",
    employees: 4,
    category: "Fresh Produce & Groceries"
  },
  {
    id: 'b-soweto-bakery',
    name: "Soweto Crust & Crumb Bakery",
    owner: "Naledi Dlamini",
    location: "Orlando West, Soweto",
    township: "Soweto",
    industry: "Manufacturing",
    trustScore: 840,
    verificationState: "verified",
    employees: 8,
    category: "Baked Goods Wholesale"
  },
  {
    id: 'b-alex-mechanic',
    name: "Alex Auto-Grid Specialists",
    owner: "Sipho Khumalo",
    location: "Alexandra, Johannesburg",
    township: "Alexandra",
    industry: "Services",
    trustScore: 690,
    verificationState: "verified",
    employees: 3,
    category: "Automotive Repair"
  },
  {
    id: 'b-khayelitsha-farm',
    name: "Green-Greens Hydro Farm",
    owner: "Luvuyo Mthembu",
    location: "Khayelitsha, Cape Town",
    township: "Khayelitsha",
    industry: "Agri-Processing",
    trustScore: 810,
    verificationState: "verified",
    employees: 12,
    category: "Organic Hydroponics"
  },
  {
    id: 'b-mitchells-tailor',
    name: "Plain Elegance Garments",
    owner: "Feroza Hendricks",
    location: "Mitchells Plain, Cape Town",
    township: "Mitchells Plain",
    industry: "Manufacturing",
    trustScore: 615,
    verificationState: "verified",
    employees: 5,
    category: "Custom Fashion Design"
  },
  {
    id: 'b-umlazi-shisanyama',
    name: "Eyadini Grill House",
    owner: "Muzi Zuma",
    location: "Umlazi, Durban",
    township: "Umlazi",
    industry: "Retail",
    trustScore: 740,
    verificationState: "verified",
    employees: 15,
    category: "Food Service / BBQ"
  },
  {
    id: 'b-soweto-solar',
    name: "Kasi Solar Power Solutions",
    owner: "Bongani Cele",
    location: "Pimville, Soweto",
    township: "Soweto",
    industry: "Services",
    trustScore: 885,
    verificationState: "verified",
    employees: 6,
    category: "Renewable Off-Grid Energy"
  }
];

export function BusinessDirectory() {
  const [search, setSearch] = useState('');
  const [selectedTownship, setSelectedTownship] = useState<string>('');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('');
  const [minTrustScore, setMinTrustScore] = useState<number>(0);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);

  // Initialize Gemini AI Business Search Service
  useEffect(() => {
    try {
      const searchIntegration = new BusinessSearchIntegration();
      const fileService = new GeminiFileSearchService();
      fileService.getFileStats().catch(() => {});
    } catch (e) {
      // Graceful fallback
    }
  }, []);

  // Filter listings
  const filteredBusinesses = useMemo(() => {
    return SAMPLE_BUSINESSES.filter(bz => {
      const matchQuery = bz.name.toLowerCase().includes(search.toLowerCase()) || 
                         bz.owner.toLowerCase().includes(search.toLowerCase()) || 
                         bz.category.toLowerCase().includes(search.toLowerCase());
      
      const matchTownship = !selectedTownship || bz.township === selectedTownship;
      const matchIndustry = !selectedIndustry || bz.industry === selectedIndustry;
      const matchScore = bz.trustScore >= minTrustScore;

      return matchQuery && matchTownship && matchIndustry && matchScore;
    });
  }, [search, selectedTownship, selectedIndustry, minTrustScore]);

  // Unique townships & industries count
  const distinctTownships = Array.from(new Set(SAMPLE_BUSINESSES.map(b => b.township)));
  const distinctIndustries = Array.from(new Set(SAMPLE_BUSINESSES.map(b => b.industry)));

  const scoreTheme = (score: number) => {
    if (score >= 800) return { text: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20", tag: "Platinum" };
    if (score >= 700) return { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", tag: "Gold" };
    return { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", tag: "Premium" };
  };

  return (
    <div className="space-y-6" id="business-directory-root">
      <SEOHead 
        title="Verified South African SMME Directory | SMME411"
        description="Search fully verified South African SMMEs, township spaza shops, and formal enterprises across Soweto, Gugulethu, Alexandra, Umlazi, and Khayelitsha filtered by CIPC status, B-BBEE level, and Trust Score."
        canonicalUrl="https://smme411.biz/directory/public"
      />
      
      {/* Header Panel */}
      <div className="bg-slate-950 border border-slate-850 p-6 md:p-8 rounded-3xl relative overflow-hidden">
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
            Discover verified South African micro-enterprises and informal traders that maintain standard compliance ledgers, audited GPS operations and capital-ready Trust scores.
          </p>

          <div className="flex flex-wrap gap-4 pt-1 text-xxs font-mono text-slate-400 uppercase tracking-widest">
            <span className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <strong className="text-white">{SAMPLE_BUSINESSES.length}</strong> Register Base
            </span>
            <span className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <strong className="text-white">{distinctTownships.length}</strong> Townships Map
            </span>
            <span className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <strong className="text-white">{distinctIndustries.length}</strong> Industry Sectors
            </span>
          </div>
        </div>
      </div>

      {/* Filters Hub */}
      <div className="bg-slate-950 border border-slate-850 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        
        {/* Text Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
          <input 
            type="text"
            placeholder="Search by name, owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xxs text-white focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>

        {/* Location Township Filter */}
        <select 
          value={selectedTownship}
          onChange={(e) => setSelectedTownship(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xxs text-slate-300 focus:outline-none focus:border-indigo-500 font-mono"
        >
          <option value="">All Townships</option>
          {distinctTownships.map(val => (
            <option key={val} value={val}>{val}</option>
          ))}
        </select>

        {/* Industry Filter */}
        <select 
          value={selectedIndustry}
          onChange={(e) => setSelectedIndustry(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xxs text-slate-300 focus:outline-none focus:border-indigo-500 font-mono"
        >
          <option value="">All Industries</option>
          {distinctIndustries.map(val => (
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
          <option value={600} className="text-emerald-400">600+ (Funding Ready)</option>
          <option value={700} className="text-amber-400">700+ (Gold Class)</option>
          <option value={800} className="text-indigo-400">800+ (Platinum Class)</option>
        </select>

      </div>

      {/* Grid List */}
      {filteredBusinesses.length === 0 ? (
        <div className="border border-slate border-dashed border-slate-800 rounded-2xl py-12 text-center text-slate-500 font-mono text-xs">
          No verified businesses found matching constraints. Check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="directory-grid-view">
          {filteredBusinesses.map((bz) => {
            const theme = scoreTheme(bz.trustScore);
            return (
              <div 
                key={bz.id} 
                className="bg-slate-950 border border-slate-850 hover:border-slate-800 rounded-3xl p-5 flex flex-col justify-between space-y-4 hover:shadow-xl transition-all"
                id={`directory-card-${bz.id}`}
              >
                
                {/* Header */}
                <div className="space-y-1">
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-[10px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-400 font-mono uppercase tracking-widest leading-none">
                      {bz.category}
                    </span>
                    <div className="flex gap-1">
                      <span className={`text-[9px] ${theme.bg} ${theme.text} ${theme.border} border px-1.5 py-0.5 rounded uppercase font-mono font-bold leading-none`}>
                        {theme.tag}
                      </span>
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    </div>
                  </div>

                  <h3 className="text-white font-bold text-sm pt-2 hover:text-indigo-450 transition-colors leading-snug">
                    {bz.name}
                  </h3>
                  
                  <p className="text-[10px] text-slate-450 font-sans">
                    Owner: <strong>{bz.owner}</strong> — {bz.employees} employees
                  </p>
                </div>

                {/* Score meters & meta */}
                <div className="flex justify-between items-center bg-slate-900/60 p-3 rounded-2xl border border-slate-850">
                  <div className="flex items-center gap-1.5 text-slate-400 font-sans text-xs">
                    <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate max-w-32">{bz.location}</span>
                  </div>

                  <div className="text-right flex items-center gap-2">
                    <div className="font-mono text-right">
                      <span className="block text-[8px] text-slate-500 uppercase tracking-wider font-mono">TRUST SCORE</span>
                      <strong className={`text-xs ${theme.text} font-bold font-mono`}>{bz.trustScore}</strong>
                    </div>
                  </div>
                </div>

                {/* Button Action */}
                <button 
                  onClick={() => setSelectedBusinessId(bz.id)}
                  className="w-full bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-white font-mono text-xxs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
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
