import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDirectoryListing } from '../../../lib/api';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getDirectoryListing(slug);
  if (!listing) {
    return { title: 'Business Not Found | SMME411' };
  }
  const description = listing.description || `${listing.title} is a verified business on the SMME411 directory.`;
  return {
    title: `${listing.title} | SMME411 Verified Business`,
    description,
    alternates: { canonical: `https://www.smme411.co.za/business/${listing.slug}` },
    openGraph: {
      title: listing.title,
      description,
      type: 'profile',
    },
  };
}

export default async function BusinessProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const listing = await getDirectoryListing(slug);

  if (!listing) {
    notFound();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: listing.title,
    description: listing.description,
    address: {
      '@type': 'PostalAddress',
      addressLocality: listing.city,
      addressRegion: listing.province,
      addressCountry: 'ZA',
    },
    ...(listing.publicPhone ? { telephone: listing.publicPhone } : {}),
    ...(listing.publicEmail ? { email: listing.publicEmail } : {}),
    ...(listing.websiteUrl ? { url: listing.websiteUrl } : {}),
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10 font-mono text-xs">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left column: Business info card */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/30 border border-slate-900 p-6 sm:p-8 rounded-3xl space-y-6">

            <div className="flex justify-between items-center border-b border-slate-900 pb-4 flex-wrap gap-2">
              <span className="text-emerald-400 font-bold uppercase tracking-wider text-[10px]">
                {listing.industry || 'General'}
              </span>
              {listing.isVerified && (
                <span className="px-2 py-0.5 text-[8px] font-bold rounded border bg-emerald-950/40 border-emerald-900/50 text-emerald-400 uppercase tracking-widest">
                  VERIFIED
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-black text-white">{listing.title}</h1>
              {listing.description && (
                <p className="text-slate-400 leading-normal text-[11px] font-sans">
                  {listing.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-900 pt-5 text-[10px]">
              <div>
                <span className="text-slate-500 block uppercase font-bold">Trading Location</span>
                <span className="text-slate-300 font-bold">{listing.city}{listing.province ? `, ${listing.province}` : ''}</span>
              </div>
              {listing.yearEstablished && (
                <div>
                  <span className="text-slate-500 block uppercase font-bold">Established</span>
                  <span className="text-slate-300 font-bold">{listing.yearEstablished}</span>
                </div>
              )}
              {typeof listing.employeeCount === 'number' && listing.employeeCount > 0 && (
                <div>
                  <span className="text-slate-500 block uppercase font-bold">Local Employment</span>
                  <span className="text-slate-300 font-bold">{listing.employeeCount} Employees</span>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Right column: Trust Scorecard & contact info */}
        <div className="space-y-6">

          <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-5 text-center">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest block">
              TRUST SCORECARD
            </span>

            <div className="py-4 space-y-2">
              <span className="text-4xl font-black text-emerald-400 block tracking-tight">
                {typeof listing.trustScore === 'number' ? listing.trustScore : '—'}
              </span>
              {listing.trustLevel && (
                <span className="px-2.5 py-0.5 text-[8px] font-bold rounded-full inline-block border bg-slate-900 border-slate-800 text-emerald-400">
                  {listing.trustLevel} TIER
                </span>
              )}
            </div>

            {/* This page intentionally stays basic (fast, SEO-indexed,
                no app bundle) -- the full verification breakdown, issued
                certificates, and funding-introduction flow live on the
                main app. Without this link, a visitor landing here saw a
                noticeably thinner profile than someone handed the app's
                own /business/:id link for the exact same business, with
                no way to reach the fuller one. */}
            {listing.businessId && (
              <a
                href={`https://smme411.biz/business/${listing.businessId}`}
                className="block w-full text-center text-[9px] font-bold uppercase tracking-wider text-emerald-400 hover:text-emerald-300 border border-emerald-900/50 bg-emerald-950/20 rounded-xl py-2 transition-colors"
              >
                View Full Verified Profile →
              </a>
            )}
          </div>

          {(listing.publicPhone || listing.publicEmail) && (
            <div className="bg-slate-950 border border-slate-900 p-6 rounded-3xl space-y-4">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-900 pb-3">
                Contact Verified Merchant
              </h3>

              <div className="space-y-2 text-[10px]">
                {listing.publicPhone && (
                  <div>
                    <span className="text-slate-500 block">Phone:</span>
                    <span className="text-slate-300 font-bold">{listing.publicPhone}</span>
                  </div>
                )}
                {listing.publicEmail && (
                  <div>
                    <span className="text-slate-500 block">Email Address:</span>
                    <span className="text-slate-300 font-bold">{listing.publicEmail}</span>
                  </div>
                )}
              </div>

              <p className="text-[9px] text-slate-500 leading-normal font-sans pt-2">
                To preserve security and data rights, all corporate procurement contracts or direct funding inquiries are subject to POPIA compliance review before communication channels are unlocked.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
