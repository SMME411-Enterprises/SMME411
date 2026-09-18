import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verified Business Profile | SMME411',
  description: 'View the active compliance footprint, verifications, and Trust Score rating of local South African merchants.',
};

export default function BusinessProfilePage({ params }: { params: { slug: string } }) {
  const slug = params?.slug || "sizwe-spaza";

  // Mock business data based on South African Township retailer structures
  const mockBusiness = {
    name: slug === "khayelitsha-tech" ? "Khayelitsha Tech Hub" :
          slug === "dube-bakery" ? "Dube Bakery & Confectionery" : 
          "Sizwe's Spaza Superstore",
    sector: slug === "khayelitsha-tech" ? "ICT Services" :
            slug === "dube-bakery" ? "Agri-processing" : 
            "Retail & FMCG",
    area: slug === "khayelitsha-tech" ? "Khayelitsha, WC" :
          slug === "dube-bakery" ? "Tembisa, GP" : 
          "Soweto, GP",
    description: slug === "khayelitsha-tech" ? "Providing local developers, digital freelancers, and schools with robust workspace solutions, tech literacy masterclasses, and digital product consulting." :
                 slug === "dube-bakery" ? "Baking local artisanal bread, cakes, and pastries daily. Proudly sourcing our wheat from regional cooperative smallholding farms." : 
                 "Your one-stop community convenience shop. We distribute bulk-purchased household essentials, cold refreshments, and fresh agricultural products to township residents.",
    ownerName: slug === "khayelitsha-tech" ? "Vuyo Myoli" :
               slug === "dube-bakery" ? "Lindiwe Dube" : 
               "Sizwe Dlamini",
    phone: "+27 76 888 3000",
    email: "info@townshippower.co.za",
    employees: slug === "khayelitsha-tech" ? 8 :
               slug === "dube-bakery" ? 5 : 
               3,
    cipcStatus: "ACTIVE_REGISTERED",
    sarsStatus: "COMPLIANT",
    trustScore: slug === "khayelitsha-tech" ? 910 :
                 slug === "dube-bakery" ? 710 : 
                 840,
    trustTier: slug === "khayelitsha-tech" ? "PLATINUM" :
                slug === "dube-bakery" ? "BRONZE" : 
                "GOLD",
    establishedYear: "2024",
    verifications: [
      { name: "CIPC Active Match", status: true, score: "150 pts" },
      { name: "Sovereign OTP Phone Verification", status: true, score: "50 pts" },
      { name: "Geographic Location Anchor Verified", status: true, score: "100 pts" },
      { name: "FNB Merchant Bank Statement Verified", status: true, score: "150 pts" },
      { name: "Sovereign POPI Act Disclosure Compliance", status: true, score: "100 pts" },
    ],
    timeline: [
      { date: "Jan 2026", title: "CIPC Compliance Check Passed", desc: "Automated API verification matching government business registers." },
      { date: "Feb 2026", title: "Trust Score Gold Achieved", desc: "Score surpassed 800+ threshold following bank verification audits." },
      { date: "May 2026", title: "Expanded Supply Chain Partnership", desc: "Supplier agreements linked with national FMCG wholesale networks." },
    ]
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10 font-mono text-xs">
      
      {/* Grid Layout: Profile Info vs. Trust Scorecard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Business info card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/30 border border-slate-900 p-6 sm:p-8 rounded-3xl space-y-6">
            
            {/* Sector / Status */}
            <div className="flex justify-between items-center border-b border-slate-900 pb-4 flex-wrap gap-2">
              <span className="text-emerald-400 font-bold uppercase tracking-wider text-[10px]">
                {mockBusiness.sector}
              </span>
              <span className="px-2 py-0.5 text-[8px] font-bold rounded border bg-emerald-950/40 border-emerald-900/50 text-emerald-400 uppercase tracking-widest">
                VERIFIED OPERATIONAL
              </span>
            </div>

            {/* Business Title */}
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-black text-white">{mockBusiness.name}</h1>
              <p className="text-slate-400 leading-normal text-[11px] font-sans">
                {mockBusiness.description}
              </p>
            </div>

            {/* Metadata Fields */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-900 pt-5 text-[10px]">
              <div>
                <span className="text-slate-500 block uppercase font-bold">Owner / Principal</span>
                <span className="text-slate-300 font-bold">{mockBusiness.ownerName}</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase font-bold">Trading Location</span>
                <span className="text-slate-300 font-bold">{mockBusiness.area}</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase font-bold">Established</span>
                <span className="text-slate-300 font-bold">{mockBusiness.establishedYear}</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase font-bold">Local Employment</span>
                <span className="text-slate-300 font-bold">{mockBusiness.employees} Employees</span>
              </div>
            </div>

          </div>

          {/* Timeline / Milestones */}
          <div className="bg-slate-900/30 border border-slate-900 p-6 sm:p-8 rounded-3xl space-y-5">
            <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider pb-3 border-b border-slate-900 flex items-center gap-1.5">
              <span>🚀 Operational Timeline & Milestones</span>
            </h2>

            <div className="space-y-5 relative pl-4 border-l border-slate-850">
              {mockBusiness.timeline.map((event, index) => (
                <div key={index} className="space-y-1 relative">
                  {/* Circle marker */}
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-950"></span>
                  
                  <div className="flex justify-between items-center text-[9px]">
                    <span className="text-slate-500 font-bold">{event.date}</span>
                  </div>
                  <h4 className="text-slate-200 font-bold">{event.title}</h4>
                  <p className="text-slate-400 text-[10px] leading-relaxed font-sans">{event.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Trust Scorecard & contact info */}
        <div className="space-y-6">
          
          {/* Trust Score Card */}
          <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-5 text-center">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest block">
              NATIONAL TRUST SCORECARD
            </span>
            
            <div className="py-4 space-y-2">
              <span className="text-4xl font-black text-emerald-400 block tracking-tight">
                {mockBusiness.trustScore}
              </span>
              <span className={`px-2.5 py-0.5 text-[8px] font-bold rounded-full inline-block border ${
                mockBusiness.trustTier === 'PLATINUM' ? 'bg-indigo-950/50 border-indigo-900/50 text-indigo-400 animate-pulse' :
                mockBusiness.trustTier === 'GOLD' ? 'bg-amber-950/50 border-amber-900/50 text-amber-400' :
                'bg-orange-950/50 border-orange-900/50 text-orange-400'
              }`}>
                {mockBusiness.trustTier} TRUST TIER
              </span>
            </div>

            <div className="text-left space-y-2.5 border-t border-slate-900 pt-5 text-[10px]">
              {mockBusiness.verifications.map((v, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <span className="text-emerald-400">✓</span> {v.name}
                  </span>
                  <span className="text-emerald-400 font-bold">{v.score}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Contact Representative */}
          <div className="bg-slate-950 border border-slate-900 p-6 rounded-3xl space-y-4">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-900 pb-3">
              Contact Verified Merchant
            </h3>
            
            <div className="space-y-2 text-[10px]">
              <div>
                <span className="text-slate-500 block">WhatsApp:</span>
                <span className="text-slate-300 font-bold">{mockBusiness.phone}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Email Address:</span>
                <span className="text-slate-300 font-bold">{mockBusiness.email}</span>
              </div>
            </div>

            <p className="text-[9px] text-slate-500 leading-normal font-sans pt-2">
              To preserve security and data rights, all corporate procurement contracts or direct funding inquiries are audited for POPIA compliance before communication channels are unlocked.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
