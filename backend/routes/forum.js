// backend/routes/forum.js
//
// Real peer discussion forum. Replaces ForumTab.tsx's 3 hardcoded posts
// (fake authors, businesses, trust scores, upvote/comment counts, and a
// fake voice-note player with no real audio behind it) and its
// handleCreatePost(), which hardcoded the poster as "Thokozani Nkwanyana"
// for every caller and never persisted anywhere.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();

const CATEGORIES = ['Trade Deals', 'Compliance', 'Funding Tips', 'Ward Captains', 'General'];

function mapPostRow(row, upvotes, commentsCount) {
  const biz = row.businesses || {};
  return {
    id: row.id,
    businessId: row.business_id,
    author: biz.business_name || biz.name || 'A township business',
    businessName: biz.business_name || biz.name || 'A township business',
    township: biz.location || 'South Africa',
    trustScore: typeof biz.trust_score === 'number' ? biz.trust_score : 0,
    category: row.category,
    title: row.title,
    content: row.content,
    upvotes,
    commentsCount,
    createdAt: row.created_at
  };
}

// GET /api/forum/posts -- public forum feed with real upvote/comment
// counts (separate aggregate queries, same pattern as stokvels pool
// member counts).
router.get('/posts', async (req, res) => {
  try {
    const { data: posts, error } = await supabase
      .from('forum_posts')
      .select('*, businesses(business_name, location, trust_score)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      logWarn('[Forum] Failed to list posts:', error.message);
      return res.json({ success: true, posts: [] });
    }

    const postIds = (posts || []).map((p) => p.id);
    let voteCounts = {};
    let commentCounts = {};
    if (postIds.length > 0) {
      const [{ data: votes }, { data: comments }] = await Promise.all([
        supabase.from('forum_post_votes').select('post_id').in('post_id', postIds),
        supabase.from('forum_post_comments').select('post_id').in('post_id', postIds)
      ]);
      voteCounts = (votes || []).reduce((acc, v) => {
        acc[v.post_id] = (acc[v.post_id] || 0) + 1;
        return acc;
      }, {});
      commentCounts = (comments || []).reduce((acc, c) => {
        acc[c.post_id] = (acc[c.post_id] || 0) + 1;
        return acc;
      }, {});
    }

    res.json({
      success: true,
      posts: (posts || []).map((p) => mapPostRow(p, voteCounts[p.id] || 0, commentCounts[p.id] || 0))
    });
  } catch (err) {
    logError('[Forum] /posts failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/forum/votes/mine -- which post IDs the caller's own business
// has already upvoted, so the UI can show a real "voted" state.
router.get('/votes/mine', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase.from('forum_post_votes').select('post_id').eq('business_id', business.id);

    if (error) {
      logWarn('[Forum] Failed to list own votes:', error.message);
      return res.json({ success: true, postIds: [] });
    }

    res.json({ success: true, postIds: (data || []).map((v) => v.post_id) });
  } catch (err) {
    logError('[Forum] /votes/mine failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/forum/posts -- publish a real post as the caller's own
// business.
router.post('/posts', requireAuthenticatedUser, async (req, res) => {
  try {
    const { category, title, content } = req.body;
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, error: 'Invalid category' });
    }
    if (!title || !String(title).trim() || !content || !String(content).trim()) {
      return res.status(400).json({ success: false, error: 'title and content are required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: post, error } = await supabase
      .from('forum_posts')
      .insert({
        business_id: business.id,
        category,
        title: String(title).trim(),
        content: String(content).trim()
      })
      .select('*, businesses(business_name, location, trust_score)')
      .single();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    res.json({ success: true, post: mapPostRow(post, 0, 0) });
  } catch (err) {
    logError('[Forum] POST /posts failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/forum/posts/:id/vote -- toggles the caller's own upvote on a
// real post (insert if not yet voted, delete if already voted).
router.post('/posts/:id/vote', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: existing } = await supabase
      .from('forum_post_votes')
      .select('id')
      .eq('post_id', req.params.id)
      .eq('business_id', business.id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('forum_post_votes').delete().eq('id', existing.id);
      if (error) return res.status(500).json({ success: false, error: error.message });
      return res.json({ success: true, voted: false });
    }

    const { error } = await supabase.from('forum_post_votes').insert({ post_id: req.params.id, business_id: business.id });
    if (error) {
      if (error.code === '23505') {
        return res.json({ success: true, voted: true });
      }
      return res.status(500).json({ success: false, error: error.message });
    }

    res.json({ success: true, voted: true });
  } catch (err) {
    logError('[Forum] POST /posts/:id/vote failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/forum/posts/:id/comments -- real comments on a post, with
// real author identity via a join.
router.get('/posts/:id/comments', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('forum_post_comments')
      .select('*, businesses(business_name)')
      .eq('post_id', req.params.id)
      .order('created_at', { ascending: true });

    if (error) {
      logWarn('[Forum] Failed to list comments:', error.message);
      return res.json({ success: true, comments: [] });
    }

    res.json({
      success: true,
      comments: (data || []).map((c) => ({
        id: c.id,
        author: c.businesses?.business_name || 'A township business',
        content: c.content,
        createdAt: c.created_at
      }))
    });
  } catch (err) {
    logError('[Forum] /posts/:id/comments failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/forum/posts/:id/comments -- add a real comment as the
// caller's own business.
router.post('/posts/:id/comments', requireAuthenticatedUser, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !String(content).trim()) {
      return res.status(400).json({ success: false, error: 'content is required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: comment, error } = await supabase
      .from('forum_post_comments')
      .insert({ post_id: req.params.id, business_id: business.id, content: String(content).trim() })
      .select('*, businesses(business_name)')
      .single();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    res.json({
      success: true,
      comment: { id: comment.id, author: comment.businesses?.business_name || 'A township business', content: comment.content, createdAt: comment.created_at }
    });
  } catch (err) {
    logError('[Forum] POST /posts/:id/comments failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as forumRoutes };
