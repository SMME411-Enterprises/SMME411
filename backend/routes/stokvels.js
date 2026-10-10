// backend/routes/stokvels.js
//
// Real cooperative bulk-buying pools. Replaces StokvelsTab.tsx's 3
// hardcoded pools (fake member counts, a fake "estimated savings" figure,
// a fake lead captain name) and its handleCreatePool()/handleToggleJoinPool(),
// which only ever mutated local component state -- nothing was ever
// persisted, so every visitor saw the same 3 pools and "joining" one did
// nothing real.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();

function mapPoolRow(row, memberCount) {
  const captain = row.businesses || {};
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    region: row.region,
    minOrder: row.min_order,
    nextOrderDate: row.next_order_date,
    savingsEstimate: row.savings_estimate,
    leadCaptain: captain.business_name || captain.name || 'A township business',
    captainBusinessId: row.captain_business_id,
    membersCount: memberCount
  };
}

// GET /api/stokvels/pools -- public directory of active buying pools, with
// a real member count (a second query against stokvel_pool_members, since
// Supabase's embedded-count syntax needs its own select).
router.get('/pools', async (req, res) => {
  try {
    const { data: pools, error } = await supabase
      .from('stokvel_pools')
      .select('*, businesses(business_name)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      logWarn('[Stokvels] Failed to list pools:', error.message);
      return res.json({ success: true, pools: [] });
    }

    const poolIds = (pools || []).map((p) => p.id);
    let countsByPool = {};
    if (poolIds.length > 0) {
      const { data: members, error: memberErr } = await supabase
        .from('stokvel_pool_members')
        .select('pool_id')
        .in('pool_id', poolIds);
      if (!memberErr) {
        countsByPool = (members || []).reduce((acc, m) => {
          acc[m.pool_id] = (acc[m.pool_id] || 0) + 1;
          return acc;
        }, {});
      }
    }

    res.json({
      success: true,
      pools: (pools || []).map((p) => mapPoolRow(p, countsByPool[p.id] || 0))
    });
  } catch (err) {
    logError('[Stokvels] /pools failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/stokvels/pools/mine -- the pool IDs the caller's own business
// has joined, so the frontend can mark "Joined" accurately instead of
// guessing from local state.
router.get('/pools/mine', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase
      .from('stokvel_pool_members')
      .select('pool_id')
      .eq('business_id', business.id);

    if (error) {
      logWarn('[Stokvels] Failed to list own memberships:', error.message);
      return res.json({ success: true, poolIds: [] });
    }

    res.json({ success: true, poolIds: (data || []).map((m) => m.pool_id) });
  } catch (err) {
    logError('[Stokvels] /pools/mine failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/stokvels/pools -- form a new buying pool captained by the
// caller's own business. The captain is auto-joined as the first member,
// same as a real co-op founder.
router.post('/pools', requireAuthenticatedUser, async (req, res) => {
  try {
    const { name, category, region, minOrder, nextOrderDate, savingsEstimate } = req.body;
    if (!name || !String(name).trim() || !category || !region) {
      return res.status(400).json({ success: false, error: 'name, category, and region are required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: pool, error } = await supabase
      .from('stokvel_pools')
      .insert({
        captain_business_id: business.id,
        name: String(name).trim(),
        category,
        region,
        min_order: minOrder || null,
        next_order_date: nextOrderDate || null,
        savings_estimate: savingsEstimate || null
      })
      .select('*, businesses(business_name)')
      .single();

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    const { error: joinErr } = await supabase
      .from('stokvel_pool_members')
      .insert({ pool_id: pool.id, business_id: business.id });
    if (joinErr) {
      logWarn('[Stokvels] Captain auto-join failed:', joinErr.message);
    }

    res.json({ success: true, pool: mapPoolRow(pool, 1) });
  } catch (err) {
    logError('[Stokvels] POST /pools failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/stokvels/pools/:id/join -- the caller's own business joins a
// real pool. RLS also enforces the business_id = own-business constraint;
// this just turns a duplicate-join into a clean error instead of a 500.
router.post('/pools/:id/join', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: pool } = await supabase
      .from('stokvel_pools')
      .select('id')
      .eq('id', req.params.id)
      .eq('is_active', true)
      .maybeSingle();
    if (!pool) {
      return res.status(404).json({ success: false, error: 'Pool not found or no longer active' });
    }

    const { error } = await supabase
      .from('stokvel_pool_members')
      .insert({ pool_id: req.params.id, business_id: business.id });

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ success: false, error: 'Already joined this pool' });
      }
      return res.status(500).json({ success: false, error: error.message });
    }

    res.json({ success: true });
  } catch (err) {
    logError('[Stokvels] POST /pools/:id/join failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/stokvels/pools/:id/leave -- the caller's own business leaves.
router.post('/pools/:id/leave', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { error } = await supabase
      .from('stokvel_pool_members')
      .delete()
      .eq('pool_id', req.params.id)
      .eq('business_id', business.id);

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    res.json({ success: true });
  } catch (err) {
    logError('[Stokvels] POST /pools/:id/leave failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as stokvelRoutes };
