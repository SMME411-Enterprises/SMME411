import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SMME411 Insights - Knowledge Hub for South African Small Business',
  description: 'Learn how to boost your business compliance, increase your Trust Score, and qualify for enterprise funding programs.',
};

const blogPosts = [
  {
    title: "Navigating SARS Compliance for Spaza Shops & Township Retailers",
    excerpt: "Tax clearance can seem daunting, but it remains the most reliable trigger to unlock government grants and major commercial wholesale credit. Here is a step-by-step roadmap.",
    category: "TAX & COMPLIANCE",
    date: "July 12, 2026",
    readTime: "5 min read",
    slug: "sars-compliance-spaza"
  },
  {
    title: "Alternative Credit Underwriting: Why Traditional Collateral is Obsolete",
    excerpt: "Traditional commercial banks require property assets to secure funding. Modern fintech networks utilize inventory turnover metrics, geo-locations, and supplier relationships instead.",
    category: "ACCESS TO FINANCE",
    date: "June 28, 2026",
    readTime: "7 min read",
    slug: "alternative-credit-underwriting"
  },
  {
    title: "Understanding POPI Act Guidelines for Township Merchant Registries",
    excerpt: "Your commercial customer lists and transaction ledgers hold tremendous corporate value. Learn how sovereign privacy-first platforms ensure your data rights are legally protected.",
    category: "REGULATORY COMPLIANCE",
    date: "May 15, 2026",
    readTime: "4 min read",
    slug: "popia-township-registries"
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
          Operational resources, business guides, and compliance toolkits compiled by industry leaders to help South African merchants scale securely.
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
                <span>{post.readTime}</span>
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

            <div className="flex justify-between items-center border-t border-slate-900 pt-4 mt-6 text-[10px]">
              <span className="text-slate-500">{post.date}</span>
              <span className="text-emerald-400 font-black cursor-pointer group-hover:underline">Read Article →</span>
            </div>
          </article>
        ))}
      </div>

      {/* Subscription banner */}
      <div className="bg-slate-950 border border-slate-900 p-8 rounded-3xl text-center max-w-3xl mx-auto space-y-4">
        <h3 className="text-base font-bold text-slate-200 font-mono">Join the SMME411 Compliance Circular</h3>
        <p className="text-xs text-slate-400 max-w-lg mx-auto font-sans">
          Receive direct WhatsApp notifications containing regional municipality tenders, grant cycles, and legal updates matching your business sector.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto pt-2">
          <input 
            type="text" 
            placeholder="Your WhatsApp Phone Number" 
            className="bg-slate-900 border border-slate-800 px-4 py-2 text-xs rounded-xl text-slate-300 focus:outline-none focus:border-emerald-500 font-mono w-full sm:w-64"
          />
          <button className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition-all font-mono whitespace-nowrap cursor-pointer">
            Subscribe Now
          </button>
        </div>
      </div>

    </div>
  );
}
