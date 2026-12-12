import React from 'react';
import { MapPin, CheckCircle2, Award, ShieldCheck, Globe } from 'lucide-react';

export function RegionalCoverage() {
  const regions = [
    'Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape',
    'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape'
  ];
  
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
            Verified Local Success Stories
          </h3>
          <p className="text-xxs uppercase tracking-wider font-mono font-black text-slate-500">
            Real growth metrics from active traders
          </p>
        </div>

        <div 
          className="grid grid-cols-1 md:grid-cols-3 gap-5" 
          id="success-stories-grid"
        >
          {/* Story 1: Soweto */}
          <div 
            className="group relative bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 hover:border-emerald-500/30 rounded-2xl p-6 shadow-xl space-y-4 transition-all duration-300 hover:scale-[1.01] select-none" 
            id="story-soweto"
          >
            {/* Header with status badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold font-sans">
                <MapPin className="w-4 h-4 text-rose-500" />
                Soweto, Gauteng
              </div>
              <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono font-black uppercase tracking-widest leading-none">
                🟢 Funded
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-slate-500 font-mono uppercase tracking-wider">Business Type</div>
              <h4 className="text-base font-extrabold text-slate-100">Spaza Shop</h4>
            </div>

            <div className="pt-3 border-t border-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-bold text-emerald-400 font-mono tracking-tight">R 25,000 funding approved</span>
            </div>
            
            {/* Ambient hover line */}
            <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-gradient-to-r from-emerald-500/0 via-emerald-500/30 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>

          {/* Story 2: Musina */}
          <div 
            className="group relative bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 hover:border-blue-500/30 rounded-2xl p-6 shadow-xl space-y-4 transition-all duration-300 hover:scale-[1.01] select-none" 
            id="story-musina"
          >
            {/* Header with status badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold font-sans">
                <MapPin className="w-4 h-4 text-rose-500" />
                Musina, Limpopo
              </div>
              <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/25 px-2.5 py-0.5 rounded-full font-mono font-black uppercase tracking-widest leading-none">
                🔵 Compliant
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-slate-500 font-mono uppercase tracking-wider">Business Type</div>
              <h4 className="text-base font-extrabold text-slate-100">Farm Stall</h4>
            </div>

            <div className="pt-3 border-t border-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-xs font-bold text-blue-400 font-mono tracking-tight">Formalized business registration</span>
            </div>
            
            {/* Ambient hover line */}
            <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-gradient-to-r from-blue-500/0 via-blue-500/30 to-blue-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>

          {/* Story 3: Makhanda */}
          <div 
            className="group relative bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 hover:border-indigo-500/30 rounded-2xl p-6 shadow-xl space-y-4 transition-all duration-300 hover:scale-[1.01] select-none" 
            id="story-makhanda"
          >
            {/* Header with status badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold font-sans">
                <MapPin className="w-4 h-4 text-rose-500" />
                Makhanda, Eastern Cape
              </div>
              <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-mono font-black uppercase tracking-widest leading-none">
                ⭐ Score Ready
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-slate-500 font-mono uppercase tracking-wider">Business Type</div>
              <h4 className="text-base font-extrabold text-slate-100">Tech Startup</h4>
            </div>

            <div className="pt-3 border-t border-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="text-xs font-bold text-indigo-400 font-mono tracking-tight">Trust Score 720 → funding ready</span>
            </div>
            
            {/* Ambient hover line */}
            <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-gradient-to-r from-indigo-500/0 via-indigo-500/30 to-indigo-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
        </div>
      </div>

    </section>
  );
}
