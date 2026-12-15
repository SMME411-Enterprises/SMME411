import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SMME411 Insights - Knowledge Hub for South African Small Business',
  description: 'Learn how to boost your business compliance, increase your Trust Score, and qualify for enterprise funding programs.',
  alternates: { canonical: 'https://www.smme411.co.za/blog' },
};

// Planned topics, not yet written -- no /blog/[slug] route exists for
// any of these, so they previously carried a specific past "date" and a
// fabricated "read time" for content that doesn't exist (and that date
// drifting into the past while the card still said "Coming soon" was
// self-contradictory). Real fields only: title, excerpt, and category.
const blogPosts = [
  {
    title: "Navigating SARS Compliance for Spaza Shops & Township Retailers",
    excerpt: "Tax clearance can seem daunting, but it remains the most reliable trigger to unlock government grants and major commercial wholesale credit. Here is a step-by-step roadmap.",
    category: "TAX & COMPLIANCE"
  },
  {
    title: "Alternative Credit Underwriting: Why Traditional Collateral is Obsolete",
    excerpt: "Traditional commercial banks require property assets to secure funding. Modern fintech networks utilize inventory turnover metrics, geo-locations, and supplier relationships instead.",
    category: "ACCESS TO FINANCE"
  },
  {
    title: "Understanding POPI Act Guidelines for Township Merchant Registries",
    excerpt: "Your commercial customer lists and transaction ledgers hold tremendous corporate value. Learn how sovereign privacy-first platforms ensure your data rights are legally protected.",
    category: "REGULATORY COMPLIANCE"
  }
];

export default function BlogPage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      
      {/* Header */}
      <div className="space-y-3 border-b border-slate-900 pb-8">
        <span className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest block">KNOWLEDGE CENTER</span>
        <h1 className="text-3xl font-black text-white sm:text-4xl">Township Economy Insights</h1>
        <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
          Operational resources, business guides, and compliance toolkits to help South African merchants scale securely -- the topics below are in progress and will publish here as they&apos;re ready.
        </p>
      </div>

      {/* Main Blog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {blogPosts.map((post, index) => (
          <article 
            key={index} 
            className="bg-slate-900/20 border border-slate-900 hover:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between p-6 transition-all group font-mono text-xs"
          >
            <div className="space-y-4">
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold">
                <span className="text-emerald-400">{post.category}</span>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-200 group-hover:text-emerald-400 transition-colors leading-snug">
                  {post.title}
                </h3>
                <p className="text-slate-400 text-[11px] leading-relaxed font-sans line-clamp-3">
                  {post.excerpt}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-900 pt-4 mt-6 text-[10px]">
              <span className="text-slate-600 font-bold">Coming soon</span>
            </div>
          </article>
        ))}
      </div>

      {/* CTA banner -- links to the real onboarding flow rather than a
          non-functional subscribe form with no backend behind it. */}
      <div className="bg-slate-950 border border-slate-900 p-8 rounded-3xl text-center max-w-3xl mx-auto space-y-4">
        <h3 className="text-base font-bold text-slate-200 font-mono">Stay Ahead of Compliance Deadlines</h3>
        <p className="text-xs text-slate-400 max-w-lg mx-auto font-sans">
          Onboard your business on SMME411 to track your compliance status and Trust Score in one place.
        </p>
        <a
          href="/dashboard"
          className="inline-block px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition-all font-mono whitespace-nowrap"
        >
          Open Merchant Portal
        </a>
      </div>

    </div>
  );
}
