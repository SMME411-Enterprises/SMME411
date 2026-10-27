import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Plus, ThumbsUp, MessageCircle } from 'lucide-react';
import { ModalShell } from '../ui/ModalShell';
import { BusinessInfo } from '../../types';
import { forumNetwork, ForumPost, ForumComment, ForumCategory } from '../../lib/network/forum';

interface ForumTabProps {
  businessInfo?: BusinessInfo;
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

const CATEGORIES: ForumCategory[] = ['Trade Deals', 'Compliance', 'Funding Tips', 'Ward Captains', 'General'];

export function ForumTab({ businessInfo, triggerNotification }: ForumTabProps) {
  const [forumCategory, setForumCategory] = useState<string>('All');
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [myVotedIds, setMyVotedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [voteBusy, setVoteBusy] = useState<string | null>(null);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<ForumCategory>('Trade Deals');
  const [newPostContent, setNewPostContent] = useState('');
  const [publishing, setPublishing] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [postList, votes] = await Promise.all([
      forumNetwork.listPosts(),
      businessInfo?.id ? forumNetwork.getOwnVotes() : Promise.resolve<string[]>([])
    ]);
    setPosts(postList);
    setMyVotedIds(new Set(votes));
    setLoading(false);
  }, [businessInfo?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpvotePost = async (post: ForumPost) => {
    if (!businessInfo?.id) return;
    setVoteBusy(post.id);
    try {
      const voted = await forumNetwork.toggleVote(post.id);
      setMyVotedIds((prev) => {
        const next = new Set(prev);
        if (voted) next.add(post.id);
        else next.delete(post.id);
        return next;
      });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, upvotes: p.upvotes + (voted ? 1 : -1) } : p)));
    } catch (err: any) {
      triggerNotification?.('Could Not Update Vote', err.message || 'Please try again.', 'alert');
    } finally {
      setVoteBusy(null);
    }
  };

  const handleToggleComments = async (post: ForumPost) => {
    if (expandedPostId === post.id) {
      setExpandedPostId(null);
      return;
    }
    setExpandedPostId(post.id);
    setCommentsLoading(true);
    const list = await forumNetwork.getComments(post.id);
    setComments(list);
    setCommentsLoading(false);
  };

  const handleAddComment = async (postId: string) => {
    if (!newCommentText.trim() || !businessInfo?.id) return;
    setCommentSubmitting(true);
    try {
      const comment = await forumNetwork.addComment(postId, newCommentText.trim());
      setComments((prev) => [...prev, comment]);
      setNewCommentText('');
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p)));
    } catch (err: any) {
      triggerNotification?.('Could Not Post Comment', err.message || 'Please try again.', 'alert');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostTitle.trim() || !newPostContent.trim()) return;

    setPublishing(true);
    try {
      const post = await forumNetwork.createPost(newPostCategory, newPostTitle.trim(), newPostContent.trim());
      setPosts((prev) => [post, ...prev]);
      setShowNewPostModal(false);
      setNewPostTitle('');
      setNewPostContent('');
      triggerNotification?.('Discussion Published 💬', 'Your topic has been posted to the SMME411 Community Town Hall.', 'success');
    } catch (err: any) {
      triggerNotification?.('Could Not Publish Post', err.message || 'Please try again.', 'alert');
    } finally {
      setPublishing(false);
    }
  };

  const filteredPosts = posts.filter((p) => forumCategory === 'All' || p.category === forumCategory);

  if (!businessInfo?.id) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-2">
        <MessageSquare className="mx-auto text-slate-600" size={32} />
        <p className="text-sm text-slate-400">Complete your business profile to join the Peer Forum.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <MessageSquare className="text-sky-400" size={20} />
              <span>Township SMME Peer Forum & Q&A</span>
            </h2>
            <p className="text-xs text-slate-400">
              Ask questions, share supplier warnings, or post trade opportunities with fellow township entrepreneurs.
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
          {['All', ...CATEGORIES].map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setForumCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                forumCategory === cat
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Posts List */}
        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400 animate-pulse">Loading discussions...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400 border border-dashed border-slate-800 rounded-2xl">
            No discussions yet. Be the first to start one.
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {filteredPosts.map((post) => {
              const isVoted = myVotedIds.has(post.id);
              const isExpanded = expandedPostId === post.id;
              return (
                <div key={post.id} className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/30 flex items-center justify-center font-mono font-bold text-sky-300 text-xs">
                        {post.businessName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-100">{post.businessName}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono block">{post.township} • {new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[10px] font-mono font-bold">
                      {post.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-100">{post.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">{post.content}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-xs font-mono">
                    <button
                      type="button"
                      disabled={voteBusy === post.id}
                      onClick={() => handleUpvotePost(post)}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-all cursor-pointer disabled:opacity-50 ${
                        isVoted
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-bold'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
                      }`}
                    >
                      <ThumbsUp size={13} />
                      <span>{post.upvotes} Upvotes</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleComments(post)}
                      className="flex items-center gap-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                    >
                      <MessageCircle size={13} />
                      <span>{post.commentsCount} Comments</span>
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-900 space-y-3">
                      {commentsLoading ? (
                        <div className="text-[10px] font-mono text-slate-500 animate-pulse">Loading comments...</div>
                      ) : comments.length === 0 ? (
                        <div className="text-[10px] font-mono text-slate-500">No comments yet.</div>
                      ) : (
                        <div className="space-y-2">
                          {comments.map((c) => (
                            <div key={c.id} className="bg-slate-900 rounded-xl p-2.5 text-xs">
                              <span className="font-bold text-slate-200">{c.author}</span>
                              <p className="text-slate-400 mt-0.5">{c.content}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Add a comment..."
                          value={newCommentText}
                          onChange={(e) => setNewCommentText(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none font-mono"
                        />
                        <button
                          type="button"
                          disabled={commentSubmitting || !newCommentText.trim()}
                          onClick={() => handleAddComment(post.id)}
                          className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs uppercase rounded-xl cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          Post
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL: NEW FORUM THREAD */}
      <ModalShell
        isOpen={showNewPostModal}
        onClose={() => setShowNewPostModal(false)}
        maxWidth="lg"
        closeOnBackdropClick={false}
        panelClassName="p-6 space-y-4 shadow-2xl"
      >
            <h3 className="text-base font-bold text-slate-100">Start a Community Discussion Thread</h3>
            <form onSubmit={handleCreatePost} className="space-y-3">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">Category</label>
                <select
                  value={newPostCategory}
                  onChange={(e: any) => setNewPostCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none font-mono"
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-sans"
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
                  disabled={publishing}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-mono font-bold uppercase shadow-lg cursor-pointer disabled:opacity-50"
                >
                  {publishing ? 'Publishing...' : 'Publish Post'}
                </button>
              </div>
            </form>
      </ModalShell>
    </div>
  );
}
