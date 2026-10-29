// backend/routes/awards.js
//
// Real backend for the National SMME411 Township Business Awards
// (src/components/community/AwardsTab.tsx). Previously
// src/lib/awards/{selection-process,prize-delivery,nomination-system}.ts
// ran entirely client-side against the anon/authenticated Supabase key
// and:
//   1. Passed a string category id (e.g. 'business-of-the-year') into a
//      UUID column (award_categories.id / award_nominations.category_id /
//      award_winners.category_id) -- rejected outright by Postgres, so
//      none of these inserts ever actually succeeded.
//   2. Had no RLS policy granting the anon/authenticated role write
//      access to award_nominations/award_winners/prize_deliveries anyway
//      (RLS was enabled with zero policies -- total lockout).
//   3. Let the "Submit Nomination" form's trustScore/revenue/employees
//      fields be freely user-edited numbers with no connection to the
//      caller's real business -- any signed-in user could just type in
//      "Trust Score: 1000" and feed that straight into the judging
//      algorithm.
//   4. Exposed "Run Automated Judging" (writes permanent award_winners
//      rows) and "Schedule Sample Payout" (writes prize_deliveries rows)
//      to any visitor to the Community tab, with no admin gate at all.
//
// This route fixes all four: category ids are looked up by their real,
// stable slug (supabase/migrations/442_fix_awards_category_ids.sql);
// nominations are scoped to the caller's own business (self) or recorded
// with their real auth.uid() (third-party); judging only ever uses the
// business's REAL trust_score column, never a client-supplied number;
// and winner-selection/prize-delivery are admin-gated, service-role
// writes.
import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAuthenticatedUser, requireAdminRole } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { logInfo, logError } from '../../src/lib/logger.js';

const router = Router();

async function getCategoryBySlug(slug) {
  const { data, error } = await supabase
    .from('award_categories')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// GET /api/awards/winners?categoryId=<slug> -- public. Joins the real
// award_winners + businesses + award_categories rows rather than
// returning an in-memory fabricated list.
router.get('/winners', async (req, res) => {
  try {
    const { categoryId } = req.query;
    let query = supabase
      .from('award_winners')
      .select('id, business_id, category_id, position, score, prize, awarded_at, businesses(business_name, location, industry), award_categories(name, slug)')
      .order('awarded_at', { ascending: false });

    if (categoryId) {
      const category = await getCategoryBySlug(categoryId);
      if (!category) return res.json({ success: true, winners: [] });
      query = query.eq('category_id', category.id);
    }

    const { data, error } = await query;
    if (error) throw error;

    const winners = (data || []).map((row) => ({
      id: row.id,
      businessId: row.business_id,
      businessName: row.businesses?.business_name || 'SMME411 Member Business',
      categoryId: row.award_categories?.slug || row.category_id,
      categoryName: row.award_categories?.name || 'Award Category',
      province: row.businesses?.location || 'South Africa',
      sector: row.businesses?.industry || 'General',
      position: row.position,
      score: Number(row.score || 0),
      prize: row.prize,
      awardedAt: row.awarded_at
    }));

    res.json({ success: true, winners });
  } catch (err) {
    logError('[Awards] GET /winners failed:', err);
    res.status(500).json({ success: false, error: 'Could not load award winners.' });
  }
});

// GET /api/awards/nominations?categoryId=<slug> -- public, matches the
// existing UI (nominations are shown openly alongside winners).
router.get('/nominations', async (req, res) => {
  try {
    const { categoryId } = req.query;
    let query = supabase
      .from('award_nominations')
      .select('id, business_id, category_id, nomination_type, reason, nomination_data, score, status, created_at, award_categories(slug)')
      .order('created_at', { ascending: false });

    if (categoryId) {
      const category = await getCategoryBySlug(categoryId);
      if (!category) return res.json({ success: true, nominations: [] });
      query = query.eq('category_id', category.id);
    }

    const { data, error } = await query;
    if (error) throw error;

    const nominations = (data || []).map((row) => ({
      id: row.id,
      businessId: row.business_id,
      categoryId: row.award_categories?.slug || row.category_id,
      nominationType: row.nomination_type,
      reason: row.reason,
      nominationData: row.nomination_data,
      score: row.score,
      status: row.status,
      createdAt: row.created_at
    }));

    res.json({ success: true, nominations });
  } catch (err) {
    logError('[Awards] GET /nominations failed:', err);
    res.status(500).json({ success: false, error: 'Could not load award nominations.' });
  }
});

// POST /api/awards/nominations -- self-nomination (for the caller's own
// business) or third-party nomination (nominatorId is always the real
// signed-in user, never a client-supplied value).
router.post('/nominations', requireAuthenticatedUser, async (req, res) => {
  try {
    const { categoryId, nominationType, reason, targetBusinessId, nominatorName } = req.body || {};
    if (!categoryId || !reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, error: 'categoryId and reason are required' });
    }
    if (!['self', 'third_party'].includes(nominationType)) {
      return res.status(400).json({ success: false, error: "nominationType must be 'self' or 'third_party'" });
    }

    const category = await getCategoryBySlug(categoryId);
    if (!category) {
      return res.status(404).json({ success: false, error: `Unknown award category "${categoryId}"` });
    }

    let businessId;
    let nominatorId = null;
    if (nominationType === 'self') {
      const business = await getOrCreateOwnBusiness(req.user.id);
      businessId = business.id;
    } else {
      if (!targetBusinessId) {
        return res.status(400).json({ success: false, error: 'targetBusinessId is required for a third-party nomination' });
      }
      businessId = targetBusinessId;
      nominatorId = req.user.id;
    }

    // Real, verifiable context for the judge/admin to see -- never a
    // client-supplied trust score, which used to be a freely editable
    // number field that fed directly into the scoring formula.
    const { data: business } = await supabase
      .from('businesses')
      .select('business_name, trust_score, location')
      .eq('id', businessId)
      .maybeSingle();

    const nominationData = {
      businessName: business?.business_name || 'SMME411 Member Business',
      realTrustScore: Number(business?.trust_score || 0),
      location: business?.location || null,
      nominatorName: nominatorName || undefined
    };

    const { data: inserted, error } = await supabase
      .from('award_nominations')
      .insert({
        business_id: businessId,
        category_id: category.id,
        nomination_type: nominationType,
        reason,
        nominator_id: nominatorId,
        nomination_data: nominationData,
        status: 'pending'
      })
      .select('*')
      .single();

    if (error) throw error;

    logInfo('[Awards] Nomination recorded', { businessId, categoryId, nominationType });
    res.json({ success: true, nomination: inserted });
  } catch (err) {
    logError('[Awards] POST /nominations failed:', err);
    res.status(500).json({ success: false, error: 'Could not record nomination.' });
  }
});

// POST /api/awards/categories/:categoryId/select-winners -- admin-gated.
// Scores REAL submitted nominations for this category using the
// business's REAL trust_score (re-read here, never trusted from the
// nomination's own stored snapshot, in case it's since changed) plus
// nomination-quality signals that can't be spoofed by a number field
// (nomination type, reason length). Writes real award_winners rows with
// the real category UUID.
router.post('/categories/:categoryId/select-winners', requireAdminRole, async (req, res) => {
  try {
    const { categoryId } = req.params;
    const category = await getCategoryBySlug(categoryId);
    if (!category) {
      return res.status(404).json({ success: false, error: `Unknown award category "${categoryId}"` });
    }

    const { data: nominations, error: nomError } = await supabase
      .from('award_nominations')
      .select('*, businesses(trust_score)')
      .eq('category_id', category.id)
      .in('status', ['pending', 'shortlisted']);
    if (nomError) throw nomError;

    if (!nominations || nominations.length === 0) {
      return res.json({ success: true, winners: [], message: 'No pending nominations for this category.' });
    }

    const scored = nominations.map((nom) => {
      const trustScore = Number(nom.businesses?.trust_score || 0);
      let score = (trustScore / 1000) * 70; // real, verified signal
      if (nom.nomination_type === 'third_party') score += 15; // harder to fake than self-report
      if (nom.reason && nom.reason.length > 30) score += 15;
      return { ...nom, computedScore: Math.min(100, Math.round(score * 10) / 10) };
    });
    scored.sort((a, b) => b.computedScore - a.computedScore);

    const winnerNom = scored[0];
    const runnersUpNoms = scored.slice(1, 4);
    const results = [];

    async function writeWinner(nom, position) {
      const { data, error } = await supabase
        .from('award_winners')
        .insert({
          business_id: nom.business_id,
          category_id: category.id,
          position,
          score: nom.computedScore,
          prize: position === 'winner' ? category.prize : null,
          awarded_at: new Date().toISOString()
        })
        .select('*')
        .single();
      if (error) throw error;
      await supabase.from('award_nominations').update({ status: position, reviewed_at: new Date().toISOString() }).eq('id', nom.id);
      return data;
    }

    results.push(await writeWinner(winnerNom, 'winner'));
    for (const nom of runnersUpNoms) {
      results.push(await writeWinner(nom, 'runner_up'));
    }

    logInfo('[Awards] Winners selected', { categoryId, count: results.length, by: req.adminUser.id });
    res.json({ success: true, winners: results });
  } catch (err) {
    logError('[Awards] POST /select-winners failed:', err);
    res.status(500).json({ success: false, error: 'Could not run award judging.' });
  }
});

// GET /api/awards/deliveries?winnerId=<id> -- public, matches the
// existing "Prize Payout & Delivery Ledger" display.
router.get('/deliveries', async (req, res) => {
  try {
    const { winnerId } = req.query;
    let query = supabase.from('prize_deliveries').select('*').order('created_at', { ascending: false });
    if (winnerId) query = query.eq('winner_id', winnerId);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, deliveries: data || [] });
  } catch (err) {
    logError('[Awards] GET /deliveries failed:', err);
    res.status(500).json({ success: false, error: 'Could not load prize deliveries.' });
  }
});

// POST /api/awards/winners/:winnerId/deliver-prize -- admin-gated. Real
// prize_deliveries rows, always starting 'scheduled' -- never pre-marked
// as 'delivered'/'completed' the moment this is clicked.
router.post('/winners/:winnerId/deliver-prize', requireAdminRole, async (req, res) => {
  try {
    const { winnerId } = req.params;
    const { data: winner, error: winnerError } = await supabase
      .from('award_winners')
      .select('*, award_categories(slug)')
      .eq('id', winnerId)
      .maybeSingle();
    if (winnerError) throw winnerError;
    if (!winner) return res.status(404).json({ success: false, error: 'Award winner not found' });

    const cashValue = Number(winner.prize?.value || 0);
    const tasks = [];
    if (cashValue > 0) {
      const { data, error } = await supabase
        .from('prize_deliveries')
        .insert({
          winner_id: winnerId,
          type: 'cash',
          amount: cashValue,
          description: winner.prize?.description || `R${cashValue.toLocaleString()} award prize`,
          status: 'scheduled',
          scheduled_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        })
        .select('*')
        .single();
      if (error) throw error;
      tasks.push(data);
    }

    logInfo('[Awards] Prize delivery scheduled', { winnerId, by: req.adminUser.id });
    res.json({ success: true, deliveries: tasks });
  } catch (err) {
    logError('[Awards] POST /deliver-prize failed:', err);
    res.status(500).json({ success: false, error: 'Could not schedule prize delivery.' });
  }
});

export { router as awardsRoutes };
