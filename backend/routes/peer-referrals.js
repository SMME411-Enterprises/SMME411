// backend/routes/peer-referrals.js
//
// Real SMME-to-SMME peer referrals. Replaces ReferralTab.tsx's hardcoded
// stats (given: 12, received: 8, conversionRate: 0.75, rewards: 1200) and
// src/lib/network/referrals.ts's trackReferral(), which pushed into an
// in-memory array that getReferralStats() never read. Distinct from
// backend/routes/referrals.js, which is the admin-operated agency/field-
// agent commission pipeline -- this is any trader referring a neighbouring
// business, with no agent involved.
//
// Conversion is detected for real: when the referred person actually
// signs up and a business gets auto-created for them (getOrCreateOwnBusiness
// in backend/lib/business-ownership.js), their phone number is checked
// against this table's pending referrals. There is no fabricated "pending
// registration" counter here -- "Onboarded SMMEs" only ever counts a real
// match.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { sendWhatsAppMessage } from '../../src/lib/whatsapp/whatchimp-client.js';

const router = Router();

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

// GET /api/peer-referrals/stats -- the caller's own real referral stats,
// computed from their actual business_referrals rows (never a hardcoded
// number).
router.get('/stats', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase
      .from('business_referrals')
      .select('status, reward_amount')
      .eq('referrer_business_id', business.id);

    if (error) {
      logWarn('[PeerReferrals] Failed to load stats:', error.message);
      return res.json({ success: true, stats: { given: 0, received: 0, conversionRate: 0, rewards: 0 } });
    }

    const rows = data || [];
    const given = rows.length;
    const converted = rows.filter((r) => r.status === 'converted');
    const received = converted.length;
    const rewards = converted.reduce((sum, r) => sum + Number(r.reward_amount || 0), 0);
    const conversionRate = given > 0 ? received / given : 0;

    res.json({ success: true, stats: { given, received, conversionRate, rewards } });
  } catch (err) {
    logError('[PeerReferrals] /stats failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/peer-referrals/link -- a real, unique referral identifier tied
// to the caller's own business (there is no dedicated public landing page
// for it yet, so it is presented as the trader's referral code to quote,
// not a guaranteed-functional tracking URL).
router.get('/link', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    res.json({ success: true, referralCode: business.id });
  } catch (err) {
    logError('[PeerReferrals] /link failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/peer-referrals -- refer a real neighbouring business by name
// and WhatsApp number. Persists a real pending row and makes a best-effort
// real WhatsApp invite -- never claims a notification went out unless
// sendWhatsAppMessage() actually reports 'sent' or 'queued'.
router.post('/', requireAuthenticatedUser, async (req, res) => {
  try {
    const { businessName, phone } = req.body;
    if (!businessName || !String(businessName).trim() || !phone || !String(phone).trim()) {
      return res.status(400).json({ success: false, error: 'businessName and phone are required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const normalized = normalizePhone(phone);
    if (normalized.length < 9) {
      return res.status(400).json({ success: false, error: 'Please enter a valid WhatsApp number' });
    }

    const { data: referral, error: insertErr } = await supabase
      .from('business_referrals')
      .insert({
        referrer_business_id: business.id,
        referred_business_name: String(businessName).trim(),
        referred_phone: String(phone).trim(),
        referred_phone_normalized: normalized
      })
      .select()
      .single();

    if (insertErr) {
      return res.status(500).json({ success: false, error: insertErr.message });
    }

    let whatsappNotified = false;
    try {
      const result = await sendWhatsAppMessage(
        String(phone).trim(),
        `👋 ${business.business_name || 'A fellow township trader'} thinks SMME411 could help grow your business -- free trust-building and funding-readiness tools for South African SMMEs. Join here: https://smme411.biz`
      );
      whatsappNotified = result?.status === 'sent' || result?.status === 'queued';
    } catch (waErr) {
      logWarn('[PeerReferrals] WhatsApp invite attempt failed:', waErr.message);
    }

    if (whatsappNotified) {
      await supabase.from('business_referrals').update({ whatsapp_notified: true }).eq('id', referral.id);
    }

    res.json({ success: true, referral: { id: referral.id }, whatsappNotified });
  } catch (err) {
    logError('[PeerReferrals] POST / failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as peerReferralRoutes };
