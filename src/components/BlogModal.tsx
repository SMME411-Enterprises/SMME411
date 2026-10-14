import React from 'react';
import { X, Calendar, User, ArrowLeft, Lightbulb, BookOpen, ExternalLink, ThumbsUp } from 'lucide-react';

interface BlogModalProps {
  blogId: string | null;
  onClose: () => void;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

const BLOG_POSTS: Record<string, {
  title: string;
  category: string;
  date: string;
  author: string;
  readTime: string;
  content: string[];
}> = {
  'post-1': {
    title: "Unlocking Wholesaling Cooperatives in Mitchells Plain & Gugulethu",
    category: "Procurement B2B",
    date: "June 02, 2026",
    author: "Zanele Mabuza (Ecosystem Finance Advisor)",
    readTime: "4 min read",
    content: [
      "Operating a spaza shop or local tuckshop in Cape Town's active townships is traditionally a high-margin game with massive supply-chain friction. Individual traders buy from traditional distributors at up to a 22% markup over tier-1 bulk prices.",
      "The solution is Shared Buying Cooperatives. By pooling lists over the SMME411 platform, neighborhood traders collectively purchase a single pallet of wheat flour, paraffin or white bread, bypassing sub-distributors completely.",
      "In this article, we outline how our Cape Town Ward 39 Captive pools successfully cut wholesale costs per unit by 18.5%, boosting local spaza monthly margins directly into liquid expansion reserves."
    ]
  },
  'post-2': {
    title: "Obtaining Your Cape Town Municipal Informal Trader Permits Hassle-Free",
    category: "Regulatory Bylaws",
    date: "May 28, 2026",
    author: "Cllr Siphiwe Dumisani",
    readTime: "6 min read",
    content: [
      "Operating high-capacity street kiosks or municipal bays legally in South Africa requires local land-use compliance. Under the Cape Town Informal Trading bylaws, spaza shops must possess valid municipal operator permits.",
      "Historically, obtaining these permits took weeks of manually standing in regional ward offices or paying agency fees. Township Connected OS integrates these requirements into our CIPC & Municipal application workflows.",
      "Check out our SLA checklists and the Compliance and Permits dashboard tab to auto-draft municipal permit requests in 1 click, verified with your active Trust DNA Score."
    ]
  },
  'post-3': {
    title: "Double Ledger Cashbook Verification and How It Unlocks Capital Loans",
    category: "Alternative Credit",
    date: "May 15, 2026",
    author: "Thokozani Nkwanyana",
    readTime: "5 min read",
    content: [
      "Traditional commercial banks check for audited three-year profit and loss statements and hard collateral before issuing business lines of credit. For informal micro-traders, this is an impossible barrier.",
      "Ecosystem microfinance institutions use alternative credit verification models. Your active transaction ledger velocity — daily cashbooks, stock replenishment loops, and customer receipts — serves as digital proof of continuous trade.",
      "Keep operations posted daily in the Ledger and Stock module to maintain your Trust DNA certificate, which automatically pre-qualifies you for SMME411 merchant reorder loans."
    ]
  }
};

export default function BlogModal({ blogId, onClose, triggerNotification }: BlogModalProps) {
  if (!blogId || !BLOG_POSTS[blogId]) return null;

  const post = BLOG_POSTS[blogId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in" id="blog-reading-overlay">
      <div 
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative flex flex-col gap-4 font-sans max-h-[90vh] overflow-y-auto"
        id="blog-modal-layout"
      >
        {/* Top navigate back bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <button 
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
              id="blog-back-btn"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-xxs bg-blue-500/15 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
              {post.category}
            </span>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
            id="blog-close-btn"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Blog Post Content */}
        <div className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
            {post.title}
          </h2>

          <div className="flex flex-wrap gap-4 text-[11px] text-slate-400 border-y border-slate-800/45 py-2.5 font-mono">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-blue-400" /> {post.date}</span>
            <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-sky-400" /> Written by {post.author}</span>
            <span className="text-slate-500">• {post.readTime}</span>
          </div>

          <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-sans pt-2">
            {post.content.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          {/* Call to actions at bottom */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-center gap-3 mt-6">
            <div className="flex items-center gap-2.5 text-left">
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">Apply This Wisdom</span>
                <span className="text-[11px] text-slate-200 block font-medium">Auto-assess your Trust DNA score metrics now.</span>
              </div>
            </div>
            
            <button 
              onClick={() => {
                triggerNotification("Post Liked", "Your upvote helps filter high-impact township commerce reads.", "success");
              }}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 px-3.5 py-1.5 rounded-xl font-bold text-xxs transition-all flex items-center gap-1 uppercase"
            >
              <ThumbsUp className="w-3.5 h-3.5 text-blue-400" /> Like Article
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
