import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'SMME411 - South African Small Business Operating System',
  description: 'The platform that helps South African SMMEs become fundable, compliant, and scalable.',
  openGraph: {
    title: 'SMME411',
    description: 'South African Small Business Operating System',
    type: 'website',
    siteName: 'SMME411',
  },
};

// Loading fallback component
function Loading() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="w-10 h-10 border-4 border-slate-800 border-t-emerald-500 rounded-full animate-spin"></div>
    </div>
  );
}

// Subcomponents for Homepage
function HeroSection() {
  return (
    <section className="relative overflow-hidden py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 bg-emerald-950/50 border border-emerald-900/30 px-3.5 py-1.5 rounded-full text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
            <span>🇿🇦 National SMME Infrastructure</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Building South Africa's Most Trusted <span className="text-emerald-400">Small Business Graph</span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg max-w-xl leading-relaxed">
            SMME411 is the premier decentralization and compliance platform that links verified spaza shops, township retailers, and local contractors directly with suppliers, banks, and municipalities.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <a href="/dashboard" className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20">
              Onboard Your Business
            </a>
            <a href="/directory" className="px-6 py-3 border border-slate-800 hover:border-slate-750 hover:bg-slate-900 text-slate-300 font-semibold text-sm rounded-xl transition-all">
              Search Public Directory
            </a>
          </div>
        </div>
        <div className="bg-slate-900/50 border border-slate-800 p-6 sm:p-8 rounded-2xl space-y-6 font-mono text-xs relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 blur-3xl rounded-full"></div>
          
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <span className="font-bold text-slate-400 uppercase tracking-wider">LIVE STATUS LEDGER</span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold animate-pulse text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span> ACTIVE NETWORK
            </span>
          </div>

          <div className="space-y-3.5">
            <div className="flex justify-between items-center bg-slate-950/40 p-3 border border-slate-850/50 rounded-xl">
              <div>
                <span className="text-slate-500 text-[10px] uppercase block">Verified SMMEs</span>
                <span className="text-sm font-black text-slate-200">24,852</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 text-[10px] uppercase block">Growth YoY</span>
                <span className="text-sm font-bold text-emerald-400">+142%</span>
              </div>
            </div>

            <div className="flex justify-between items-center bg-slate-950/40 p-3 border border-slate-850/50 rounded-xl">
              <div>
                <span className="text-slate-500 text-[10px] uppercase block">Aggregated Trust Capital</span>
                <span className="text-sm font-black text-slate-200">R 45.2M</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 text-[10px] uppercase block">Fundability Rate</span>
                <span className="text-sm font-bold text-blue-400">92.4%</span>
              </div>
            </div>

            <div className="flex justify-between items-center bg-slate-950/40 p-3 border border-slate-850/50 rounded-xl">
              <div>
                <span className="text-slate-500 text-[10px] uppercase block">Municipalities Integrated</span>
                <span className="text-sm font-black text-slate-200">12 Districts</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 text-[10px] uppercase block">Cellular Coverage</span>
                <span className="text-sm font-bold text-indigo-400">99.8%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustScoreSection() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-slate-950">
      <div className="max-w-7xl mx-auto text-center space-y-4 mb-16">
        <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">HOW IT WORKS</span>
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Introducing the National Business Trust Score
        </h2>
        <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          We aggregate decentralized datasets to generate a robust metric that allows South African small businesses to access funding and corporate supply chains without traditional collateral.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-slate-900/40 border border-slate-850 p-6 sm:p-8 rounded-2xl space-y-4">
          <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 flex items-center justify-center rounded-xl text-lg font-black font-mono">
            01
          </div>
          <h3 className="text-lg font-bold text-slate-200">Legal Compliance</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Real-time integrations with the CIPC (Companies and Intellectual Property Commission), SARS (Tax Clearance), and COIDA to ensure merchant transparency.
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-850 p-6 sm:p-8 rounded-2xl space-y-4">
          <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 flex items-center justify-center rounded-xl text-lg font-black font-mono">
            02
          </div>
          <h3 className="text-lg font-bold text-slate-200">Operational Integrity</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            On-the-ground visual, phone, and geographic location mapping verifies physical presence, inventory levels, and commercial operations within South African territories.
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-850 p-6 sm:p-8 rounded-2xl space-y-4">
          <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 flex items-center justify-center rounded-xl text-lg font-black font-mono">
            03
          </div>
          <h3 className="text-lg font-bold text-slate-200">Financial History</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Alternative underwriting models analyze micro-transaction volumes, supplier payment promptness, and bank-statement cash flows for risk mitigation.
          </p>
        </div>
      </div>
    </section>
  );
}

function DirectoryPreview() {
  const previewBusinesses = [
    { name: "Sizwe's Spaza Superstore", sector: "Retail & FMCG", area: "Soweto, GP", score: 840, level: "GOLD" },
    { name: "Khayelitsha Tech Hub", sector: "ICT Services", area: "Khayelitsha, WC", score: 910, level: "PLATINUM" },
    { name: "Dube Bakery & Confectionery", sector: "Agri-processing", area: "Tembisa, GP", score: 710, level: "BRONZE" },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-slate-950">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
        <div className="space-y-3">
          <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">PARTNERSHIPS & INCLUSION</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Local Merchants, Global Trust
          </h2>
          <p className="text-slate-400 text-sm max-w-xl">
            Corporate funders and bulk FMCG suppliers query the public directory to source local enterprise and supplier development (ESD) partners.
          </p>
        </div>
        <a href="/directory" className="px-5 py-2.5 border border-slate-800 hover:bg-slate-900 text-emerald-400 font-mono text-xs font-bold rounded-xl transition-all">
          Explore All Verified SMMEs
        </a>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        {previewBusinesses.map((b, idx) => (
          <div key={idx} className="bg-slate-950 border border-slate-850 p-5 rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-1.5 w-full bg-slate-800"></div>
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[10px] text-slate-500 font-mono uppercase font-black">{b.sector}</span>
                <span className={`px-2 py-0.5 text-[8px] font-mono font-bold rounded border ${
                  b.level === 'PLATINUM' ? 'bg-indigo-950/40 border-indigo-900/50 text-indigo-400' :
                  b.level === 'GOLD' ? 'bg-amber-950/40 border-amber-900/50 text-amber-400' :
                  'bg-orange-950/40 border-orange-900/50 text-orange-400'
                }`}>
                  {b.level}
                </span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-200 line-clamp-1">{b.name}</h3>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">Location: {b.area}</p>
              </div>
              <div className="flex justify-between items-center border-t border-slate-900 pt-3">
                <span className="text-[10px] text-slate-400 font-mono">Trust Score</span>
                <span className="text-xs font-black font-mono text-emerald-400">{b.score} / 1000</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SuccessStories() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-slate-900/40">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-5">
          <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">PROVEN SOCIOECONOMIC IMPACT</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Transforming Township Economies One Record At A Time
          </h2>
          <blockquote className="space-y-4">
            <p className="text-slate-300 text-sm italic leading-relaxed">
              "As a spaza shop owner in Soweto, obtaining cash flow financing was impossible without residential collateral. Through SMME411, my phone-verified inventory logs and CIPC verification allowed me to receive corporate support to expand my grocery store, hiring three youth apprentices."
            </p>
            <footer className="text-xs font-mono">
              <strong className="text-slate-200">Lindiwe Dube</strong>
              <span className="text-slate-500 block">Owner, Dube Grocery Mart</span>
            </footer>
          </blockquote>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-950 border border-slate-850 p-6 rounded-2xl text-center space-y-1">
            <span className="text-2xl font-mono font-black text-emerald-400">R 12M+</span>
            <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Unsecured Funding Facilitated</p>
          </div>
          <div className="bg-slate-950 border border-slate-850 p-6 rounded-2xl text-center space-y-1">
            <span className="text-2xl font-mono font-black text-emerald-400">1,200+</span>
            <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Spaza Shops Registered</p>
          </div>
          <div className="bg-slate-950 border border-slate-850 p-6 rounded-2xl text-center space-y-1 col-span-2">
            <span className="text-2xl font-mono font-black text-emerald-400">100% POPI Act</span>
            <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Compliant & Secure Sovereign Ledger Data</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-950 text-center">
      <div className="max-w-4xl mx-auto space-y-6 bg-gradient-to-r from-emerald-950/20 via-slate-900/50 to-indigo-950/20 border border-slate-850 p-8 sm:p-12 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/5 blur-2xl rounded-full"></div>
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-indigo-500/5 blur-2xl rounded-full"></div>

        <h2 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
          Ready to scale your business?
        </h2>
        <p className="text-slate-400 text-sm max-w-xl mx-auto leading-relaxed">
          Onboard in minutes. Build your digital footprint, earn your Trust Score, and qualify for South Africa's leading funding and enterprise networks.
        </p>
        <div className="pt-4">
          <a href="/dashboard" className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-xl shadow-emerald-500/10">
            Open Merchant Portal
          </a>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <HeroSection />
      <TrustScoreSection />
      <DirectoryPreview />
      <SuccessStories />
      <CtaSection />
    </Suspense>
  );
}
