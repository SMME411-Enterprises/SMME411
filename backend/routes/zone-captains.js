// backend/routes/zone-captains.js
//
// Real Zone Captain applications. HomePortal.tsx's handleCaptainSubmit used
// to only call setZoneCaptainStatus('applied') locally and show "Application
// Sent... Review period takes 24 hours" with no backend call at all --
// nothing was ever persisted and the application vanished on reload. This
// is the real store (500_zone_captain_applications.sql) it now writes to
// and reads its status from, mirroring the select-then-insert-or-update
// pattern peer-referrals.js/pos-transactions.js already use (the backend's
// Supabase proxy wrapper has no .upsert()).

import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();

const VALID_WARDS = ['Ward 39', 'Ward 40', 'Ward 89'];

// GET /api/zone-captains/status -- the caller's own real application
// status, so it survives a reload instead of resetting to 'none' every time.
router.get('/status', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase
      .from('zone_captain_applications')
      .select('ward, coverage_estimate, status')
      .eq('business_id', business.id)
      .maybeSingle();
    if (error) throw new Error(error.message);

    res.json({ success: true, application: data || null });
  } catch (err) {
    logError('[ZoneCaptains] /status failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/zone-captains -- submit a real Zone Captain application against
// the caller's own business. Resubmitting while still pending updates the
// ward/coverage choice; an already-approved application is left as-is.
router.post('/', requireAuthenticatedUser, async (req, res) => {
  try {
    const ward = String(req.body?.ward || '');
    const coverageEstimate = Number(req.body?.coverageEstimate);
    if (!VALID_WARDS.includes(ward)) {
      return res.status(400).json({ success: false, error: 'Please select a valid ward.' });
    }
    if (!Number.isFinite(coverageEstimate) || coverageEstimate <= 0) {
      return res.status(400).json({ success: false, error: 'Please select a coverage estimate.' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: existing, error: lookupError } = await supabase
      .from('zone_captain_applications')
      .select('id, status')
      .eq('business_id', business.id)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);

    if (existing && existing.status === 'approved') {
      return res.json({ success: true, application: { ward, coverage_estimate: coverageEstimate, status: 'approved' } });
    }

    if (existing) {
      const { error: updateError } = await supabase
        .from('zone_captain_applications')
        .update({ ward, coverage_estimate: coverageEstimate, status: 'pending', updated_at: new Date().toISOString() })
        .eq('business_id', business.id);
      if (updateError) throw new Error(updateError.message);
    } else {
      const { error: insertError } = await supabase
        .from('zone_captain_applications')
        .insert({ business_id: business.id, ward, coverage_estimate: coverageEstimate, status: 'pending' });
      // A concurrent duplicate submission can race past the lookup above --
      // a unique-violation here just means the first insert already won.
      if (insertError && insertError.code !== '23505') throw new Error(insertError.message);
    }

    res.json({ success: true, application: { ward, coverage_estimate: coverageEstimate, status: 'pending' } });
  } catch (err) {
    logWarn('[ZoneCaptains] POST / failed:', err.message);
    res.status(500).json({ success: false, error: 'Could not submit your application. Please try again.' });
  }
});

export { router as zoneCaptainRoutes };
