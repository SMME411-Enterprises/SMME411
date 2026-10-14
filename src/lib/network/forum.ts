// src/lib/network/forum.ts
//
// ForumTab used to seed 3 hardcoded discussion posts (fake authors,
// businesses, trust scores, upvote/comment counts, and a fake voice-note
// player with no real audio behind it), and handleCreatePost() hardcoded
// the poster as "Thokozani Nkwanyana" for every caller with nothing ever
// persisted. Now a thin client over the real backend/routes/forum.js
// endpoints (real forum_posts, forum_post_votes, forum_post_comments
// tables).

import { api } from '../api/APIClient';

export type ForumCategory = 'Trade Deals' | 'Compliance' | 'Funding Tips' | 'Ward Captains' | 'General';

export interface ForumPost {
  id: string;
  businessId: string;
  author: string;
  businessName: string;
  township: string;
  trustScore: number;
  category: ForumCategory;
  title: string;
  content: string;
  upvotes: number;
  commentsCount: number;
  createdAt: string;
}

export interface ForumComment {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export class ForumNetwork {
  async listPosts(): Promise<ForumPost[]> {
    try {
      const res = await api.get<{ posts: ForumPost[] }>('/forum/posts');
      return res.posts || [];
    } catch (err) {
      console.error('[Forum] Failed to load posts:', err);
      return [];
    }
  }

  async getOwnVotes(): Promise<string[]> {
    try {
      const res = await api.get<{ postIds: string[] }>('/forum/votes/mine');
      return res.postIds || [];
    } catch (err) {
      console.error('[Forum] Failed to load own votes:', err);
      return [];
    }
  }

  async createPost(category: ForumCategory, title: string, content: string): Promise<ForumPost> {
    const res = await api.post<{ success: boolean; post?: ForumPost; error?: string }>('/forum/posts', { category, title, content });
    if (!res.success || !res.post) {
      throw new Error(res.error || 'Could not publish your post');
    }
    return res.post;
  }

  async toggleVote(postId: string): Promise<boolean> {
    const res = await api.post<{ success: boolean; voted?: boolean; error?: string }>(`/forum/posts/${postId}/vote`, {});
    if (!res.success) {
      throw new Error(res.error || 'Could not update your vote');
    }
    return !!res.voted;
  }

  async getComments(postId: string): Promise<ForumComment[]> {
    try {
      const res = await api.get<{ comments: ForumComment[] }>(`/forum/posts/${postId}/comments`);
      return res.comments || [];
    } catch (err) {
      console.error('[Forum] Failed to load comments:', err);
      return [];
    }
  }

  async addComment(postId: string, content: string): Promise<ForumComment> {
    const res = await api.post<{ success: boolean; comment?: ForumComment; error?: string }>(`/forum/posts/${postId}/comments`, { content });
    if (!res.success || !res.comment) {
      throw new Error(res.error || 'Could not post your comment');
    }
    return res.comment;
  }
}

export const forumNetwork = new ForumNetwork();
