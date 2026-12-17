// backend/routes/partnerships.js
//
// Real backing for the institutional BD pipeline PartnershipPipeline/
// MorningOperations.salesOutreach() report on (see
// supabase/migrations/503_partnership_pipeline.sql). Admin-only: this is
// SMME411's own outreach to municipalities/banks/corporates/funders, not
// a business's own customer data (that's the real per-merchant CRM in
// backend/routes/crm.js). A human logs real research and real outreach
// here; nothing in this route invents a contact or claims a call happened.
import { Router } from 'express';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { supabase } from '../shared.js';
import { logWarn } from '../../src/lib/logger.js';
import { GoogleGenAI } from '@google/genai';

const router = Router();
router.use(requireAdminRole);

const FOLLOW_UP_STALE_DAYS = 7;

router.get('/prospects', async (req, res) => {
  try {
    const { category, stage } = req.query;
    let query = supabase.from('partnership_prospects').select('*').order('updated_at', { ascending: false });
    if (category) query = query.eq('category', category);
    if (stage) query = query.eq('stage', stage);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, prospects: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/prospects', async (req, res) => {
  try {
    const { name, category, stage, priority, contactName, contactEmail, contactPhone, contactRole, notes } = req.body || {};
    if (!name || !category) {
      return res.status(400).json({ success: false, error: 'name and category are required' });
    }
    const { data, error } = await supabase
      .from('partnership_prospects')
      .insert({
        name,
        category,
        stage: stage || 'researching',
        priority: priority ?? 5,
        contact_name: contactName || null,
        contact_email: contactEmail || null,
        contact_phone: contactPhone || null,
        contact_role: contactRole || null,
        notes: notes || null,
        created_by: req.adminUser.id,
      })
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, prospect: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/prospects/:id', async (req, res) => {
  try {
    const { name, category, stage, priority, contactName, contactEmail, contactPhone, contactRole, notes } = req.body || {};
    const updates = { updated_at: new Date().toISOString() };
    if (name !== undefined) updates.name = name;
    if (category !== undefined) updates.category = category;
    if (stage !== undefined) updates.stage = stage;
    if (priority !== undefined) updates.priority = priority;
    if (contactName !== undefined) updates.contact_name = contactName;
    if (contactEmail !== undefined) updates.contact_email = contactEmail;
    if (contactPhone !== undefined) updates.contact_phone = contactPhone;
    if (contactRole !== undefined) updates.contact_role = contactRole;
    if (notes !== undefined) updates.notes = notes;

    const { data, error } = await supabase
      .from('partnership_prospects')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, prospect: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/prospects/:id', async (req, res) => {
  try {
    const { error } = await supabase.from('partnership_prospects').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/prospects/:id/activities', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('partnership_activities')
      .select('*')
      .eq('prospect_id', req.params.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, activities: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/prospects/:id/activities', async (req, res) => {
  try {
    const { type, summary, details, outcome, scheduledAt, completedAt } = req.body || {};
    if (!type || !summary) {
      return res.status(400).json({ success: false, error: 'type and summary are required' });
    }
    const { data, error } = await supabase
      .from('partnership_activities')
      .insert({
        prospect_id: req.params.id,
        type,
        summary,
        details: details || null,
        outcome: outcome || null,
        scheduled_at: scheduledAt || null,
        completed_at: completedAt || null,
        created_by: req.adminUser.id,
      })
      .select()
      .single();
    if (error) throw error;

    // A logged real activity is itself a real update to the prospect's
    // standing -- bump updated_at so "needs follow-up" below (which keys
    // off recency of real activity) reflects it immediately.
    await supabase.from('partnership_prospects').update({ updated_at: new Date().toISOString() }).eq('id', req.params.id);

    res.json({ success: true, activity: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Real stale-contact query: a prospect actively being pursued
// (contacted/meeting_scheduled) with no logged activity in
// FOLLOW_UP_STALE_DAYS, or whose most recent activity has a scheduled_at
// in the past with no completed_at -- i.e. a follow-up that was due and
// never logged as done.
router.get('/needs-follow-up', async (req, res) => {
  try {
    const staleCutoff = new Date(Date.now() - FOLLOW_UP_STALE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const nowIso = new Date().toISOString();

    const { data: activeProspects, error } = await supabase
      .from('partnership_prospects')
      .select('*')
      .in('stage', ['contacted', 'meeting_scheduled']);
    if (error) throw error;

    const needsFollowUp = [];
    for (const prospect of activeProspects || []) {
      const { data: activities } = await supabase
        .from('partnership_activities')
        .select('scheduled_at, completed_at, created_at')
        .eq('prospect_id', prospect.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const latest = activities && activities[0];
      const overdueFollowUp = latest && latest.scheduled_at && latest.scheduled_at < nowIso && !latest.completed_at;
      const stale = !latest || latest.created_at < staleCutoff;

      if (overdueFollowUp || stale) {
        needsFollowUp.push({ ...prospect, reason: overdueFollowUp ? 'overdue_follow_up' : 'no_recent_activity' });
      }
    }

    res.json({ success: true, prospects: needsFollowUp });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Drafts a follow-up email for a real prospect and logs it as a real
// activity -- never sends it. Same honest Gemini-or-labeled-fallback
// pattern as src/lib/agents/sales-agent.ts: a human reviews and sends this
// themselves through their own email client, this never emails an
// external institution automatically.
router.post('/prospects/:id/draft-follow-up', async (req, res) => {
  try {
    const { data: prospect, error: fetchError } = await supabase
      .from('partnership_prospects')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (fetchError || !prospect) {
      return res.status(404).json({ success: false, error: 'Prospect not found' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    let draft;
    let aiGenerated = false;
    if (apiKey) {
      try {
        const gemini = new GoogleGenAI({ apiKey });
        const prompt = `Write a brief, professional follow-up email from SMME411 (a South African SMME support platform) to ${prospect.contact_name || 'the contact'} at ${prospect.name} (${prospect.category}). Current stage: ${prospect.stage}. Notes: ${prospect.notes || 'none'}. Keep it under 150 words, polite, and propose a concrete next step.`;
        const response = await gemini.models.generateContent({ model: 'gemini-2.0-flash', contents: prompt });
        draft = response.text;
        aiGenerated = !!draft;
      } catch (err) {
        logWarn('[Partnerships] Gemini draft failed, using fallback:', err.message);
      }
    }
    if (!draft) {
      draft = `⚠️ [Template -- live AI generation unavailable]\n\nHi ${prospect.contact_name || 'there'},\n\nFollowing up on our conversation with ${prospect.name}. We'd love to find a time to continue discussing how SMME411 can work with you. Let me know what works on your end.\n\nBest regards,\nSMME411`;
    }

    const { data: activity, error: insertError } = await supabase
      .from('partnership_activities')
      .insert({
        prospect_id: prospect.id,
        type: 'outreach_email_drafted',
        summary: `Follow-up email drafted${aiGenerated ? '' : ' (template fallback)'}`,
        details: draft,
        created_by: req.adminUser.id,
      })
      .select()
      .single();
    if (insertError) throw insertError;

    res.json({ success: true, draft, aiGenerated, activity });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as partnershipsRoutes };
