import { Metadata } from 'next';
import { getPublicStats, getDirectoryListings, DirectoryListing } from '../lib/api';

export const metadata: Metadata = {
  title: 'SMME411 - South African Small Business Operating System',
  description: 'The platform that helps South African SMMEs become fundable, compliant, and scalable.',
  alternates: { canonical: 'https://www.smme411.co.za/' },
  openGraph: {
    title: 'SMME411',
    description: 'South African Small Business Operating System',
    type: 'website',
    siteName: 'SMME411',
    url: 'https://www.smme411.co.za/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SMME411',
    description: 'South African Small Business Operating System',
  },
};

function formatRand(amount: number): string {
  if (amount >= 1_000_000) return `R ${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `R ${(amount / 1_000).toFixed(0)}k`;
  return `R ${amount.toLocaleString()}`;
}

function HeroSection({ totalBusinesses }: { totalBusinesses: number | null }) {
  return (
    <section className="relative overflow-hidden py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 bg-emerald-950/50 border border-emerald-900/30 px-3.5 py-1.5 rounded-full text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
            <span>🇿🇦 National SMME Infrastructure</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Building South Africa&apos;s Most Trusted <span className="text-emerald-400">Small Business Graph</span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg max-w-xl leading-relaxed">
            SMME411 is a compliance and trust-scoring platform that links verified spaza shops, township retailers, and local contractors with suppliers, funders, and municipalities.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <a href="/dashboard" className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20">
              Onboard Your Business
            </a>
            <a href="/directory" className="px-6 py-3 border border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-300 font-semibold text-sm rounded-xl transition-all">
              Search Public Directory
            </a>
          </div>
        </div>
        <div className="bg-slate-900/50 border border-slate-800 p-6 sm:p-8 rounded-2xl space-y-6 font-mono text-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 blur-3xl rounded-full"></div>

          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <span className="font-bold text-slate-400 uppercase tracking-wider">LIVE PLATFORM LEDGER</span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold animate-pulse text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span> LIVE DATA
            </span>
          </div>

          {totalBusinesses === null ? (
            <p className="text-slate-500 text-[11px] leading-relaxed">
              Live platform numbers are temporarily unavailable. Please check back shortly.
            </p>
          ) : (
            <div className="bg-slate-950/40 p-3 border border-slate-800/50 rounded-xl">
              <span className="text-slate-500 text-[10px] uppercase block">Registered Businesses</span>
              <span className="text-2xl font-black text-slate-200">{totalBusinesses.toLocaleString()}</span>
              <p className="text-[9px] text-slate-500 mt-1">See the current count and details in the public directory →</p>
            </div>
          )}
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
          Introducing the SMME411 Trust Score
        </h2>
        <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          A trust score built from compliance status, verified identity signals, and real operating history -- designed to help South African small businesses access funding and supply chains without traditional collateral.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-slate-900/40 border border-slate-800 p-6 sm:p-8 rounded-2xl space-y-4">
          <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 flex items-center justify-center rounded-xl text-lg font-black font-mono">
            01
          </div>
          <h3 className="text-lg font-bold text-slate-200">Legal Compliance</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Structured CIPC registration and SARS tax-compliance verification workflows to help merchants formalize their trading status.
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800 p-6 sm:p-8 rounded-2xl space-y-4">
          <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 flex items-center justify-center rounded-xl text-lg font-black font-mono">
            02
          </div>
          <h3 className="text-lg font-bold text-slate-200">Operational Integrity</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Phone verification and geographic location anchoring help confirm a business&apos;s physical presence and operating footprint.
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800 p-6 sm:p-8 rounded-2xl space-y-4">
          <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 flex items-center justify-center rounded-xl text-lg font-black font-mono">
            03
          </div>
          <h3 className="text-lg font-bold text-slate-200">Financial History</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Recorded sales activity and bank verification build a track record funders can review alongside traditional credit checks.
          </p>
        </div>
      </div>
    </section>
  );
}

function DirectoryPreview({ listings }: { listings: DirectoryListing[] }) {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-slate-950">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
        <div className="space-y-3">
          <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">PUBLIC DIRECTORY</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Local Merchants, Verified Trust
          </h2>
          <p className="text-slate-400 text-sm max-w-xl">
            Browse published, verified listings from businesses on SMME411.
          </p>
        </div>
        <a href="/directory" className="px-5 py-2.5 border border-slate-800 hover:bg-slate-900 text-emerald-400 font-mono text-xs font-bold rounded-xl transition-all">
          Explore All Listings
        </a>
      </div>

      {listings.length === 0 ? (
        <div className="max-w-7xl mx-auto bg-slate-950 border border-slate-900 rounded-2xl p-8 text-center text-slate-500 text-sm font-mono">
          No published directory listings yet. Check back soon as more businesses complete verification.
        </div>
      ) : (
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {listings.map((b) => (
            <a key={b.id} href={`/business/${b.slug}`} className="bg-slate-950 border border-slate-800 p-5 rounded-2xl relative overflow-hidden group block">
              <div className="absolute top-0 right-0 h-1.5 w-full bg-slate-800"></div>
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] text-slate-500 font-mono uppercase font-black">{b.industry || 'General'}</span>
                  {b.trustLevel && (
                    <span className="px-2 py-0.5 text-[8px] font-mono font-bold rounded border bg-slate-900 border-slate-800 text-emerald-400">
                      {b.trustLevel}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-200 line-clamp-1 group-hover:text-emerald-400 transition-colors">{b.title}</h3>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">Location: {b.city}{b.province ? `, ${b.province}` : ''}</p>
                </div>
                {typeof b.trustScore === 'number' && (
                  <div className="flex justify-between items-center border-t border-slate-900 pt-3">
                    <span className="text-[10px] text-slate-400 font-mono">Trust Score</span>
                    <span className="text-xs font-black font-mono text-emerald-400">{b.trustScore} / 1000</span>
                  </div>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

function ImpactSection({ stats }: { stats: Awaited<ReturnType<typeof getPublicStats>> }) {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-900 bg-slate-900/40">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-3">
          <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">REAL PLATFORM NUMBERS</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Live Impact Metrics
          </h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            These numbers are read directly from SMME411&apos;s live database, not estimated or projected.
          </p>
        </div>
        {stats ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-center space-y-1">
              <span className="text-2xl font-mono font-black text-emerald-400">{stats.total_businesses.toLocaleString()}</span>
              <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Registered Businesses</p>
            </div>
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-center space-y-1">
              <span className="text-2xl font-mono font-black text-emerald-400">{formatRand(stats.total_funding_unlocked)}</span>
              <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Funding Unlocked</p>
            </div>
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-center space-y-1">
              <span className="text-2xl font-mono font-black text-emerald-400">{stats.jobs_created.toLocaleString()}</span>
              <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Jobs Recorded</p>
            </div>
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-center space-y-1">
              <span className="text-2xl font-mono font-black text-emerald-400">{stats.compliance_achieved.toLocaleString()}</span>
              <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider font-bold">Compliance Milestones</p>
            </div>
          </div>
        ) : (
          <p className="text-center text-slate-500 text-sm font-mono">Live metrics are temporarily unavailable.</p>
        )}
      </div>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-950 text-center">
      <div className="max-w-4xl mx-auto space-y-6 bg-gradient-to-r from-emerald-950/20 via-slate-900/50 to-indigo-950/20 border border-slate-800 p-8 sm:p-12 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/5 blur-2xl rounded-full"></div>
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-indigo-500/5 blur-2xl rounded-full"></div>

        <h2 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
          Ready to scale your business?
        </h2>
        <p className="text-slate-400 text-sm max-w-xl mx-auto leading-relaxed">
          Onboard in minutes. Build your digital footprint, earn your Trust Score, and qualify for South Africa&apos;s funding and enterprise networks.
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

export default async function HomePage() {
  const [stats, directoryResult] = await Promise.all([
    getPublicStats(),
    getDirectoryListings({ limit: 3 })
  ]);

  return (
    <>
      <HeroSection totalBusinesses={stats?.total_businesses ?? null} />
      <TrustScoreSection />
      <DirectoryPreview listings={directoryResult.listings} />
      <ImpactSection stats={stats} />
      <CtaSection />
    </>
  );
}
