// backend/routes/mentorship.js
//
// Real peer-mentorship network. Replaces src/lib/network/mentorship.ts's
// hardcoded 2-mentor list (identical for every business) and
// requestMentorship()'s always-succeeds fake "you will receive a WhatsApp
// invitation shortly" response, which never made any real call anywhere.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { sendWhatsAppMessage } from '../../src/lib/whatsapp/whatchimp-client.js';

const router = Router();

function mapMentorRow(row) {
  const biz = row.businesses || {};
  return {
    id: row.id,
    businessId: row.business_id,
    name: biz.business_name || biz.name || 'Business',
    industry: biz.industry || 'General',
    trustScore: typeof biz.trust_score === 'number' ? biz.trust_score : 0,
    bio: row.bio || '',
    specialties: row.specialties || '',
    availability: row.availability
  };
}

// GET /api/mentorship/mentors -- public directory of active mentors, real
// identity/industry/trust score via a join to the businesses table.
router.get('/mentors', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('mentors')
      .select('*, businesses(business_name, industry, trust_score)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      logWarn('[Mentorship] Failed to list mentors:', error.message);
      return res.json({ success: true, mentors: [] });
    }

    res.json({ success: true, mentors: (data || []).map(mapMentorRow) });
  } catch (err) {
    logError('[Mentorship] /mentors failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/mentorship/mentors/me -- the caller's own mentor profile, if any.
router.get('/mentors/me', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase
      .from('mentors')
      .select('*, businesses(business_name, industry, trust_score)')
      .eq('business_id', business.id)
      .maybeSingle();

    if (error) {
      logWarn('[Mentorship] Failed to load own mentor profile:', error.message);
      return res.json({ success: true, mentor: null });
    }

    res.json({ success: true, mentor: data ? mapMentorRow(data) : null });
  } catch (err) {
    logError('[Mentorship] /mentors/me failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/mentorship/mentors -- opt the caller's own business in as a
// mentor (or update their existing profile). This is the real counterpart
// to the public directory above -- without it, the directory could never
// have any real entries.
router.post('/mentors', requireAuthenticatedUser, async (req, res) => {
  try {
    const { bio, specialties, availability } = req.body;
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data, error } = await supabase
      .from('mentors')
      .upsert(
        {
          business_id: business.id,
          bio: bio || null,
          specialties: specialties || null,
          availability: availability || 'By arrangement',
          is_active: true,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'business_id' }
      )
      .select('*, businesses(business_name, industry, trust_score)')
      .single();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    res.json({ success: true, mentor: mapMentorRow(data) });
  } catch (err) {
    logError('[Mentorship] POST /mentors failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/mentorship/mentors/me -- deactivate (opt out) or reactivate.
router.put('/mentors/me', requireAuthenticatedUser, async (req, res) => {
  try {
    const { isActive } = req.body;
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data, error } = await supabase
      .from('mentors')
      .update({ is_active: !!isActive, updated_at: new Date().toISOString() })
      .eq('business_id', business.id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
    if (!data) {
      return res.status(404).json({ success: false, error: 'No mentor profile found for this business' });
    }

    res.json({ success: true });
  } catch (err) {
    logError('[Mentorship] PATCH /mentors/me failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/mentorship/request -- the caller's own business requests
// mentorship from a real mentor row. Persists a real row (instead of the
// old fake "success" with nothing stored anywhere), and only claims a
// WhatsApp notification went out if a real send actually succeeded --
// the mentor's phone comes from profiles.phone via their business's
// user_id, same lookup pattern as message-processor.ts.
router.post('/request', requireAuthenticatedUser, async (req, res) => {
  try {
    const { mentorId, goal } = req.body;
    if (!mentorId || !goal || !String(goal).trim()) {
      return res.status(400).json({ success: false, error: 'mentorId and goal are required' });
    }

    const requesterBusiness = await getOrCreateOwnBusiness(req.user.id);

    const { data: mentorRow, error: mentorErr } = await supabase
      .from('mentors')
      .select('*, businesses(id, business_name, user_id)')
      .eq('id', mentorId)
      .eq('is_active', true)
      .maybeSingle();

    if (mentorErr || !mentorRow) {
      return res.status(404).json({ success: false, error: 'Mentor not found or no longer active' });
    }
    if (mentorRow.business_id === requesterBusiness.id) {
      return res.status(400).json({ success: false, error: 'You cannot request mentorship from your own mentor profile' });
    }

    const { data: requestRow, error: insertErr } = await supabase
      .from('mentorship_requests')
      .insert({
        mentor_id: mentorId,
        requester_business_id: requesterBusiness.id,
        goal: String(goal).trim()
      })
      .select()
      .single();

    if (insertErr) {
      return res.status(500).json({ success: false, error: insertErr.message });
    }

    // Best-effort real WhatsApp notification -- never fabricate success.
    let whatsappNotified = false;
    try {
      const mentorUserId = mentorRow.businesses?.user_id;
      if (mentorUserId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('phone')
          .eq('id', mentorUserId)
          .maybeSingle();

        if (profile?.phone) {
          const result = await sendWhatsAppMessage(
            profile.phone,
            `👋 New mentorship request on SMME411 from ${requesterBusiness.business_name || 'a fellow trader'}: "${String(goal).trim().slice(0, 200)}". Open the Community Hub to respond.`
          );
          // Only a genuine delivery counts -- 'simulated' means no real
          // WhatChimp credentials are configured, so nothing actually sent.
          whatsappNotified = result?.status === 'sent' || result?.status === 'queued';
        }
      }
    } catch (waErr) {
      logWarn('[Mentorship] WhatsApp notify attempt failed:', waErr.message);
    }

    if (whatsappNotified) {
      await supabase.from('mentorship_requests').update({ whatsapp_notified: true }).eq('id', requestRow.id);
    }

    res.json({
      success: true,
      request: { id: requestRow.id, status: requestRow.status },
      whatsappNotified
    });
  } catch (err) {
    logError('[Mentorship] POST /request failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/mentorship/requests/incoming -- requests directed at the
// caller's own mentor profile (so a mentor can see who's asked).
router.get('/requests/incoming', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data: mentorRow } = await supabase
      .from('mentors')
      .select('id')
      .eq('business_id', business.id)
      .maybeSingle();

    if (!mentorRow) {
      return res.json({ success: true, requests: [] });
    }

    const { data, error } = await supabase
      .from('mentorship_requests')
      .select('*, businesses:requester_business_id(business_name, industry)')
      .eq('mentor_id', mentorRow.id)
      .order('created_at', { ascending: false });

    if (error) {
      logWarn('[Mentorship] Failed to list incoming requests:', error.message);
      return res.json({ success: true, requests: [] });
    }

    res.json({
      success: true,
      requests: (data || []).map((r) => ({
        id: r.id,
        requesterBusinessName: r.businesses?.business_name || 'A business',
        requesterIndustry: r.businesses?.industry || null,
        goal: r.goal,
        status: r.status,
        whatsappNotified: r.whatsapp_notified,
        createdAt: r.created_at
      }))
    });
  } catch (err) {
    logError('[Mentorship] /requests/incoming failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/mentorship/requests/:id -- mentor accepts/declines/completes a
// request directed at them. RLS also enforces this, but checking here
// gives a clean error instead of a silent no-op update.
router.put('/requests/:id', requireAuthenticatedUser, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'declined', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, error: 'status must be accepted, declined, or completed' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data: mentorRow } = await supabase
      .from('mentors')
      .select('id')
      .eq('business_id', business.id)
      .maybeSingle();

    if (!mentorRow) {
      return res.status(403).json({ success: false, error: 'You do not have a mentor profile' });
    }

    const { data, error } = await supabase
      .from('mentorship_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('mentor_id', mentorRow.id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
    if (!data) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }

    res.json({ success: true });
  } catch (err) {
    logError('[Mentorship] PATCH /requests/:id failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as mentorshipRoutes };
