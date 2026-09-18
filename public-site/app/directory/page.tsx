import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SMME411 Public Directory - Verified SA Businesses',
  description: 'Browse the national directory of verified South African SMMEs, spaza shops, and contractors.',
};

const sampleSMMEs = [
  { id: "SB-26-000001", name: "Sizwe's Spaza Superstore", sector: "Retail & FMCG", area: "Soweto", province: "Gauteng", score: 840, level: "GOLD", slug: "sizwe-spaza" },
  { id: "SB-26-000002", name: "Khayelitsha Tech Hub", sector: "ICT Services", area: "Khayelitsha", province: "Western Cape", score: 910, level: "PLATINUM", slug: "khayelitsha-tech" },
  { id: "SB-26-000003", name: "Dube Bakery & Confectionery", sector: "Agri-processing", area: "Tembisa", province: "Gauteng", score: 710, level: "BRONZE", slug: "dube-bakery" },
  { id: "SB-26-000004", name: "Gugulethu Logistics & Transport", sector: "Logistics", area: "Gugulethu", province: "Western Cape", score: 680, level: "BRONZE", slug: "gugu-logistics" },
  { id: "SB-26-000005", name: "Tshwane Solar Installers", sector: "Engineering & Energy", area: "Soshanguve", province: "Gauteng", score: 820, level: "GOLD", slug: "tshwane-solar" },
  { id: "SB-26-000006", name: "eThekwini Fresh Produce", sector: "Agriculture", area: "Umlazi", province: "KwaZulu-Natal", score: 790, level: "GOLD", slug: "ethekwini-produce" },
];

export default function DirectoryPage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      
      {/* Header */}
      <div className="space-y-3 border-b border-slate-900 pb-8">
        <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">NATIONAL REGISTER</span>
        <h1 className="text-3xl font-black text-white sm:text-4xl">Verified SMME Directory</h1>
        <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
          Verify South African small, medium, and micro enterprises (SMMEs). All listed merchants maintain active compliance verifications and certified Trust Scores.
        </p>
      </div>

      {/* Directory Search & Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side Filters (Mocked) */}
        <div className="space-y-6 lg:col-span-1 bg-slate-950 border border-slate-900 p-5 rounded-2xl h-fit">
          <h2 className="text-xs font-bold font-mono text-slate-200 uppercase tracking-wider pb-3 border-b border-slate-900">
            Search Filters
          </h2>
          
          <div className="space-y-4 text-xs font-mono">
            {/* Search Input */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase font-black">Keyword Search</label>
              <input 
                type="text" 
                placeholder="Search business, sector..." 
                className="w-full bg-slate-900 border border-slate-850 p-2 rounded-lg text-slate-300 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Province Selection */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase font-black">Province</label>
              <select className="w-full bg-slate-900 border border-slate-850 p-2 rounded-lg text-slate-300 focus:outline-none">
                <option>All Provinces</option>
                <option>Gauteng</option>
                <option>Western Cape</option>
                <option>KwaZulu-Natal</option>
                <option>Eastern Cape</option>
              </select>
            </div>

            {/* Sector Selection */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase font-black">Sector</label>
              <select className="w-full bg-slate-900 border border-slate-850 p-2 rounded-lg text-slate-300 focus:outline-none">
                <option>All Sectors</option>
                <option>Retail & FMCG</option>
                <option>ICT Services</option>
                <option>Agri-processing</option>
                <option>Logistics</option>
                <option>Engineering & Energy</option>
              </select>
            </div>

            {/* Trust Level Selection */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase font-black">Trust Tier</label>
              <div className="space-y-1 pt-1">
                <label className="flex items-center gap-2 text-slate-400 font-normal">
                  <input type="checkbox" defaultChecked className="rounded accent-emerald-500" />
                  <span>Platinum (900+)</span>
                </label>
                <label className="flex items-center gap-2 text-slate-400 font-normal">
                  <input type="checkbox" defaultChecked className="rounded accent-emerald-500" />
                  <span>Gold (800+)</span>
                </label>
                <label className="flex items-center gap-2 text-slate-400 font-normal">
                  <input type="checkbox" defaultChecked className="rounded accent-emerald-500" />
                  <span>Bronze (600+)</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side List of Businesses */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex justify-between items-center text-xs text-slate-500 font-mono">
            <span>SHOWING 6 VERIFIED RECORDS</span>
            <span>SORT: HIGHEST TRUST SCORE</span>
          </div>

          <div className="space-y-4">
            {sampleSMMEs.map((item) => (
              <div 
                key={item.id} 
                className="bg-slate-900/30 border border-slate-900 hover:border-slate-800 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all relative overflow-hidden group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[9px] font-mono font-bold bg-slate-950 px-2 py-0.5 border border-slate-850 text-slate-400 rounded-lg">
                      {item.id}
                    </span>
                    <span className="text-slate-600 font-mono font-black text-[10px]">|</span>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">{item.sector}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Location: {item.area}, {item.province}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-start sm:items-end justify-between sm:justify-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-900">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-[8px] font-mono font-bold rounded border ${
                      item.level === 'PLATINUM' ? 'bg-indigo-950/40 border-indigo-900/50 text-indigo-400' :
                      item.level === 'GOLD' ? 'bg-amber-950/40 border-amber-900/50 text-amber-400' :
                      'bg-orange-950/40 border-orange-900/50 text-orange-400'
                    }`}>
                      {item.level}
                    </span>
                    <span className="text-sm font-black font-mono text-emerald-400">{item.score}</span>
                  </div>
                  <div className="flex gap-2">
                    <a 
                      href={`/business/${item.slug}`} 
                      className="px-3 py-1.5 border border-slate-800 hover:bg-slate-950 text-[10px] font-mono font-bold text-slate-300 rounded-lg transition-all"
                    >
                      Profile
                    </a>
                    <a 
                      href={`/verify/${item.id}`} 
                      className="px-3 py-1.5 bg-emerald-600/10 hover:bg-emerald-600 hover:text-slate-950 border border-emerald-900/30 text-[10px] font-mono font-bold text-emerald-400 rounded-lg transition-all"
                    >
                      Verify Passport
                    </a>
                  </div>
                </div>

              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
}
