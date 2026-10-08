import React, { useState } from 'react';
import { MessageSquare, Plus, Mic, ThumbsUp, MessageCircle } from 'lucide-react';

export interface DiscussionPost {
  id: string;
  author: string;
  businessName: string;
  township: string;
  category: 'Trade Deals' | 'Compliance' | 'Funding Tips' | 'Ward Captains' | 'General';
  title: string;
  content: string;
  hasVoiceNote?: boolean;
  upvotes: number;
  commentsCount: number;
  timeAgo: string;
  trustScore: number;
  userVoted?: boolean;
}

interface ForumTabProps {
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function ForumTab({ triggerNotification }: ForumTabProps) {
  const [forumCategory, setForumCategory] = useState<string>('All');
  const [posts, setPosts] = useState<DiscussionPost[]>([
    {
      id: 'post-1',
      author: 'Sipho Dube',
      businessName: 'Dube Wholesale Spaza',
      township: 'Soweto, GP',
      category: 'Trade Deals',
      title: 'Bulk Maize Meal Offer: 3 spots remaining in Soweto buying pool',
      content: 'We negotiated a direct mill rate with Premier Foods at R68/bag for 12kg Iwisa. Need 3 more spaza shops to hit the 200-bag pallet limit before Friday pickup.',
      hasVoiceNote: true,
      upvotes: 24,
      commentsCount: 9,
      timeAgo: '2 hours ago',
      trustScore: 840,
    },
    {
      id: 'post-2',
      author: 'Nomvula Khumalo',
      businessName: 'Guguletu Fresh Produce',
      township: 'Gugulethu, WC',
      category: 'Compliance',
      title: 'Guide: How we passed Cape Town Metro health permit inspection in 3 days',
      content: 'Local entrepreneurs! Make sure your municipal trading bay registration matches your CIPC certificate address exactly. Ward 11 captain helped fast-track our inspection.',
      hasVoiceNote: false,
      upvotes: 41,
      commentsCount: 15,
      timeAgo: '1 day ago',
      trustScore: 785,
    },
    {
      id: 'post-3',
      author: 'Bheki Cele',
      businessName: 'Cele Kasi Logistics',
      township: 'Umlazi, KZN',
      category: 'Funding Tips',
      title: 'SEFA R50k Micro-grant approval timeline & required bank ledger docs',
      content: 'Just received our SEFA loan disbursement notification! The key was exporting our 90-day SMME411 Trust Passport directly through the WhatsApp Bot.',
      hasVoiceNote: true,
      upvotes: 56,
      commentsCount: 22,
      timeAgo: '2 days ago',
      trustScore: 890,
    }
  ]);

  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<'Trade Deals' | 'Compliance' | 'Funding Tips' | 'Ward Captains' | 'General'>('Trade Deals');
  const [newPostContent, setNewPostContent] = useState('');

  const handleUpvotePost = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id === postId) {
          const voted = post.userVoted;
          return {
            ...post,
            upvotes: voted ? post.upvotes - 1 : post.upvotes + 1,
            userVoted: !voted,
          };
        }
        return post;
      })
    );
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostTitle || !newPostContent) return;

    const post: DiscussionPost = {
      id: `post-${Date.now()}`,
      author: 'Thokozani Nkwanyana',
      businessName: 'Gugulethu Spaza Traders',
      township: 'Gugulethu, WC',
      category: newPostCategory,
      title: newPostTitle,
      content: newPostContent,
      upvotes: 1,
      commentsCount: 0,
      timeAgo: 'Just now',
      trustScore: 785,
      userVoted: true,
    };

    setPosts([post, ...posts]);
    setShowNewPostModal(false);
    setNewPostTitle('');
    setNewPostContent('');
    if (triggerNotification) {
      triggerNotification('Discussion Published 💬', 'Your topic has been posted to the SMME411 Community Town Hall.', 'success');
    }
  };

  const filteredPosts = posts.filter((p) => forumCategory === 'All' || p.category === forumCategory);

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <MessageSquare className="text-sky-400" size={20} />
              <span>Township SMME Peer Forum & Q&A</span>
            </h2>
            <p className="text-xs text-slate-400">
              Ask questions, share supplier warnings, post trade opportunities, or hear voice updates from local Ward Captains.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewPostModal(true)}
            className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all shrink-0"
          >
            <Plus size={16} />
            <span>Start Discussion</span>
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          {['All', 'Trade Deals', 'Compliance', 'Funding Tips', 'Ward Captains', 'General'].map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setForumCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                forumCategory === cat
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Posts List */}
        <div className="space-y-4 pt-2">
          {filteredPosts.map((post) => (
            <div key={post.id} className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/30 flex items-center justify-center font-mono font-bold text-sky-300 text-xs">
                    {post.author.substring(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{post.author}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({post.businessName})</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono block">{post.township} • {post.timeAgo}</span>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[10px] font-mono font-bold">
                  {post.category}
                </span>
              </div>

              <h3 className="text-sm font-bold text-slate-100">{post.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">{post.content}</p>

              {post.hasVoiceNote && (
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (triggerNotification) {
                        triggerNotification('Playing Voice Note 🎙️', 'Audio explanation attached by Ward Captain.', 'info');
                      }
                    }}
                    className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Mic size={14} />
                  </button>
                  <div className="flex-1">
                    <span className="text-[10px] font-mono text-slate-400 block">Voice Note Attachment (0:42)</span>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mt-1">
                      <div className="h-full bg-indigo-500 w-1/3"></div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => handleUpvotePost(post.id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-all cursor-pointer ${
                    post.userVoted
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-bold'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  <ThumbsUp size={13} />
                  <span>{post.upvotes} Upvotes</span>
                </button>

                <div className="flex items-center gap-1 text-slate-400">
                  <MessageCircle size={13} />
                  <span>{post.commentsCount} Comments</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: NEW FORUM THREAD */}
      {showNewPostModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Start a Community Discussion Thread</h3>
            <form onSubmit={handleCreatePost} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Category</label>
                <select
                  value={newPostCategory}
                  onChange={(e: any) => setNewPostCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none font-mono"
                >
                  <option value="Trade Deals">Trade Deals & Bulk Offers</option>
                  <option value="Compliance">Compliance & Permits</option>
                  <option value="Funding Tips">Funding Tips & SEFA</option>
                  <option value="Ward Captains">Ward Captains Update</option>
                  <option value="General">General Discussion</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Topic Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bulk flour discount available in Gugulethu..."
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Discussion Details</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide context or details for township entrepreneurs..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPostModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer"
                >
                  Publish Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
