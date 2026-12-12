// backend/routes/admin/business-rules.js
//
// Minimal admin CRUD over business_rules (supabase/migrations/103_rules_db.sql),
// the table src/lib/rules/rules-engine.ts reads. No admin UI existed to
// manage rules at all; this is the real, admin-gated surface for it.
import { Router } from 'express';
import { randomUUID } from 'crypto';
import { supabase } from '../../shared.js';
import { requireAdminRole } from '../../middleware/adminAuth.js';

const router = Router();
router.use(requireAdminRole);

// GET /api/admin/business-rules?rulesetId=trust_score_updates
router.get('/', async (req, res) => {
  try {
    let query = supabase.from('business_rules').select('*').order('priority', { ascending: false });
    if (req.query.rulesetId) query = query.eq('ruleset_id', req.query.rulesetId);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, rules: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/business-rules
router.post('/', async (req, res) => {
  try {
    const { ruleset_id, name, conditions, actions, priority } = req.body || {};
    if (!ruleset_id || !name || !conditions || !actions) {
      return res.status(400).json({ success: false, error: 'ruleset_id, name, conditions, and actions are required' });
    }
    const row = { id: randomUUID(), ruleset_id, name, conditions, actions, priority: priority || 0 };
    const { error } = await supabase.from('business_rules').insert(row);
    if (error) throw error;
    res.json({ success: true, rule: row });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/admin/business-rules/:id
router.patch('/:id', async (req, res) => {
  try {
    const { name, conditions, actions, priority } = req.body || {};
    const update = {};
    if (name !== undefined) update.name = name;
    if (conditions !== undefined) update.conditions = conditions;
    if (actions !== undefined) update.actions = actions;
    if (priority !== undefined) update.priority = priority;
    const { error } = await supabase.from('business_rules').update(update).eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/admin/business-rules/:id
router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase.from('business_rules').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as adminBusinessRulesRoutes };
