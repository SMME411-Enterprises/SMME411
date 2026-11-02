import { Metadata } from 'next';
import { getDirectoryListings } from '../../lib/api';

export const metadata: Metadata = {
  title: 'SMME411 Public Directory - Verified SA Businesses',
  description: 'Browse the national directory of verified South African SMMEs, spaza shops, and contractors.',
  alternates: { canonical: 'https://www.smme411.co.za/directory' },
};

const PROVINCES = ['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape', 'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape'];

export default async function DirectoryPage({
  searchParams
}: {
  searchParams?: Promise<{ q?: string; province?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const q = resolvedSearchParams?.q || '';
  const province = resolvedSearchParams?.province || '';

  const { listings, total } = await getDirectoryListings({ q: q || undefined, province: province || undefined, limit: 50 });

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: listings.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `https://www.smme411.co.za/business/${item.slug}`,
      name: item.title,
    })),
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {listings.length > 0 && (
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}

      {/* Header */}
      <div className="space-y-3 border-b border-slate-900 pb-8">
        <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">NATIONAL REGISTER</span>
        <h1 className="text-3xl font-black text-white sm:text-4xl">Verified SMME Directory</h1>
        <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
          Published, verified South African small, medium, and micro enterprises (SMMEs) with an active Trust Score.
        </p>
      </div>

      {/* Directory Search & Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

        {/* Left Side Filters */}
        <form method="get" className="space-y-6 lg:col-span-1 bg-slate-950 border border-slate-900 p-5 rounded-2xl h-fit">
          <h2 className="text-xs font-bold font-mono text-slate-200 uppercase tracking-wider pb-3 border-b border-slate-900">
            Search Filters
          </h2>

          <div className="space-y-4 text-xs font-mono">
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase font-black" htmlFor="dir-search-q">Keyword Search</label>
              <input
                id="dir-search-q"
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Search business, sector..."
                className="w-full bg-slate-900 border border-slate-800 p-2 rounded-lg text-slate-300 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase font-black" htmlFor="dir-province">Province</label>
              <select id="dir-province" name="province" defaultValue={province} className="w-full bg-slate-900 border border-slate-800 p-2 rounded-lg text-slate-300 focus:outline-none">
                <option value="">All Provinces</option>
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-[11px] rounded-lg transition-all">
              Apply Filters
            </button>
          </div>
        </form>

        {/* Right Side List of Businesses */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex justify-between items-center text-xs text-slate-500 font-mono">
            <span>{total === 0 ? 'NO RECORDS FOUND' : `SHOWING ${listings.length} OF ${total} VERIFIED RECORDS`}</span>
            <span>SORT: HIGHEST TRUST SCORE</span>
          </div>

          {listings.length === 0 ? (
            <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-8 text-center text-slate-500 text-sm font-mono">
              {q || province
                ? 'No published listings match these filters yet.'
                : 'No published directory listings yet. Businesses appear here once their listing is verified and published.'}
            </div>
          ) : (
            <div className="space-y-4">
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-900/30 border border-slate-900 hover:border-slate-800 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all relative overflow-hidden group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">{item.industry || 'General'}</span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">
                        Location: {item.city}{item.province ? `, ${item.province}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-start sm:items-end justify-between sm:justify-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-900">
                    <div className="flex items-center gap-2">
                      {item.trustLevel && (
                        <span className="px-2 py-0.5 text-[8px] font-mono font-bold rounded border bg-slate-900 border-slate-800 text-emerald-400">
                          {item.trustLevel}
                        </span>
                      )}
                      {typeof item.trustScore === 'number' && (
                        <span className="text-sm font-black font-mono text-emerald-400">{item.trustScore}</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={`/business/${item.slug}`}
                        className="px-3 py-1.5 border border-slate-800 hover:bg-slate-950 text-[10px] font-mono font-bold text-slate-300 rounded-lg transition-all"
                      >
                        Profile
                      </a>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
