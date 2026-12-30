// backend/routes/public.js
//
// Real, unauthenticated read-only data for public-site/ (the marketing/
// directory Next.js app at public-site/app/*) -- previously every one of
// its pages (homepage stats, directory listing, business profile,
// certificate verification) was 100% hardcoded mock data: a fabricated
// "24,852 Verified SMMEs" / "R 45.2M Aggregated Trust Capital" on the
// homepage, a fabricated named customer testimonial, six fake directory
// listings that never changed, and a certificate verification page that
// showed the exact same "AUTHENTIC CRYPTOGRAPHIC PASSPORT RESOLVED" result
// with a fake SHA-256 signature for literally any ID typed into the URL.
// Every route below reads real tables this session already made real
// (business_directory, certifications, investor_impact_summary), all of
// which already carry public-read RLS policies (028_business_directory.sql,
// 407_certificate_issuance_hardening.sql) -- this route exists so
// public-site doesn't need its own Supabase credentials, not because these
// reads require elevated privilege.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { CertificateEngine } from '../../src/lib/certificates/CertificateEngine.ts';
import { impactWarehouse } from '../../src/lib/warehouse/ImpactWarehouse.ts';
import { logWarn } from '../../src/lib/logger.js';
import { getCertificateSigner } from '../lib/certificate-signing.js';
// Real, previously-unused Redis-backed (Upstash, with an in-memory
// fallback) per-IP rate limiter -- these are this app's only fully
// unauthenticated, anonymous-writable-by-volume routes, so they're the
// ones actually worth guarding against scraping/abuse.
import { publicRateLimit } from '../../src/middleware/rate-limit.ts';

const router = Router();
// Same real signer certificates.js issues with, so /verify/:hash can
// actually check a certificate's RSA signature instead of just looking it
// up by hash and trusting whatever columns come back -- see
// CertificateEngine.verifyCertificate() for what this unlocks.
const engine = new CertificateEngine(supabase, getCertificateSigner() || undefined);

function mapListing(row) {
  return {
    id: row.id,
    businessId: row.business_id,
    slug: row.slug,
    title: row.listing_title,
    description: row.listing_description,
    tagline: row.tagline,
    logoUrl: row.logo_url,
    coverImageUrl: row.cover_image_url,
    publicEmail: row.public_email,
    publicPhone: row.public_phone,
    websiteUrl: row.website_url,
    industry: row.industry,
    subIndustry: row.sub_industry,
    yearEstablished: row.year_established,
    employeeCount: row.employee_count,
    city: row.city,
    province: row.province,
    trustScore: row.trust_score,
    trustLevel: row.trust_level,
    isVerified: row.is_verified,
    isFeatured: row.is_featured,
    categories: row.categories || [],
    services: row.services || [],
    updatedAt: row.updated_at,
    publishedAt: row.published_at
  };
}

// GET /api/public/stats -- real, aggregate-only platform numbers (no PII)
// for the public-site homepage. Reuses the same investor_impact_summary
// view already exposed publicly at GET /api/impact/investor-evidence.
router.get('/stats', publicRateLimit('/api/public/stats'), async (req, res) => {
  try {
    const evidence = await impactWarehouse.getInvestorEvidence();
    res.json({ success: true, ...evidence });
  } catch (err) {
    logWarn('[Public] /stats failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/public/newsletter-subscribe -- the one write among this
// file's otherwise read-only public routes. src/components/layout/
// FooterAboutUs.tsx's newsletter form used to report "Subscribed!" on
// every submit with no backend call at all; this is the real store it
// now writes to (499_newsletter_subscribers.sql). Idempotent on email --
// resubscribing just clears any prior unsubscribed_at rather than
// erroring, since from the subscriber's point of view submitting the
// form again should always mean "sign me up," not "you already did
// this."
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
router.post('/newsletter-subscribe', publicRateLimit('/api/public/newsletter-subscribe'), async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !EMAIL_RE.test(email) || email.length > 320) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    // No .upsert() here -- the backend/shared.js Supabase proxy only
    // implements select/insert/update/delete, so select-then-insert-or-
    // update (the same pattern pos-transactions.js's idempotency check
    // uses) is what actually works against it.
    const { data: existing, error: lookupError } = await supabase
      .from('newsletter_subscribers')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);

    if (existing) {
      const { error: updateError } = await supabase
        .from('newsletter_subscribers')
        .update({ subscribed_at: new Date().toISOString(), unsubscribed_at: null })
        .eq('email', email);
      if (updateError) throw new Error(updateError.message);
    } else {
      const { error: insertError } = await supabase
        .from('newsletter_subscribers')
        .insert({ email, subscribed_at: new Date().toISOString(), unsubscribed_at: null });
      // A concurrent duplicate submission can race past the lookup above --
      // a unique-violation here just means someone else's insert won first,
      // which is still a successful subscription from this caller's view.
      if (insertError && insertError.code !== '23505') throw new Error(insertError.message);
    }

    res.json({ success: true });
  } catch (err) {
    logWarn('[Public] /newsletter-subscribe failed:', err.message);
    res.status(500).json({ success: false, error: 'Could not save your subscription. Please try again.' });
  }
});

// GET /api/public/directory -- published, public listings only. Optional
// query filters: q (search), province, industry, trustLevel, limit, offset.
router.get('/directory', publicRateLimit('/api/public/directory'), async (req, res) => {
  try {
    const { q, province, industry, trustLevel, limit, offset } = req.query;

    let query = supabase
      .from('business_directory')
      .select('*')
      .eq('is_published', true)
      .eq('visibility', 'PUBLIC');

    if (province) query = query.eq('province', province);
    if (industry) query = query.eq('industry', industry);
    if (trustLevel) query = query.eq('trust_level', String(trustLevel).toUpperCase());

    const { data, error } = await query.order('trust_score', { ascending: false });
    if (error) {
      logWarn('[Public] /directory query failed:', error.message);
      return res.json({ success: true, listings: [], total: 0 });
    }

    let rows = data || [];
    if (q) {
      const needle = String(q).toLowerCase();
      rows = rows.filter((r) =>
        (r.listing_title || '').toLowerCase().includes(needle) ||
        (r.listing_description || '').toLowerCase().includes(needle) ||
        (r.city || '').toLowerCase().includes(needle) ||
        (r.industry || '').toLowerCase().includes(needle)
      );
    }

    const total = rows.length;
    const offsetNum = Math.max(0, parseInt(offset, 10) || 0);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const paginated = rows.slice(offsetNum, offsetNum + limitNum);

    res.json({
      success: true,
      listings: paginated.map(mapListing),
      total,
      hasMore: total > offsetNum + limitNum
    });
  } catch (err) {
    logWarn('[Public] /directory failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/public/directory/:slug -- a single published listing.
router.get('/directory/:slug', publicRateLimit('/api/public/directory/:slug'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('business_directory')
      .select('*')
      .eq('slug', req.params.slug)
      .eq('is_published', true)
      .eq('visibility', 'PUBLIC')
      .maybeSingle();

    if (error || !data) {
      return res.status(404).json({ success: false, error: 'Listing not found' });
    }

    res.json({ success: true, listing: mapListing(data) });
  } catch (err) {
    logWarn('[Public] /directory/:slug failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/public/business/:id -- a real, rate-limited public business
// profile + verification status, replacing PublicBusinessProfile.tsx's
// previous direct client-side Supabase + VerifiedDNA.ts read (no rate
// limiting, and -- found while building this -- VerifiedDNA.verifyBusiness()
// read `business.trustScore` (camelCase) off a real row that only ever has
// `trust_score` (snake_case), so every real business's verified score
// silently fell back to the 450 baseline regardless of its actual score.
// This route reads the real snake_case columns directly and fixes that.
function computeVerificationSources(business, bankVerified) {
  const cipcVerified = business.cipc_active === true && !!business.registration_number;
  const sarsVerified = business.sars_active === true && !!business.sars_number;
  // No real geofence/photo/utility-bill verification pipeline is wired up
  // anywhere in this app yet (confirmed elsewhere this session) -- these
  // can never honestly report verified.
  return [
    { type: 'cipc', status: cipcVerified ? 'verified' : 'pending' },
    { type: 'sars', status: sarsVerified ? 'verified' : 'pending' },
    { type: 'bank', status: bankVerified ? 'verified' : 'pending' },
    { type: 'gps', status: 'pending' },
    { type: 'photo', status: 'pending' },
    { type: 'utility', status: 'pending' }
  ];
}

router.get('/business/:id', publicRateLimit('/api/public/business/:id'), async (req, res) => {
  try {
    const { data: business, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error || !business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const [{ data: bankRow }, { data: directoryRow }, { data: certRows }] = await Promise.all([
      supabase.from('bank_accounts').select('id').eq('business_id', business.id).eq('verification_status', 'verified').limit(1).maybeSingle(),
      supabase.from('business_directory').select('listing_description, public_email, public_phone').eq('business_id', business.id).eq('is_published', true).eq('visibility', 'PUBLIC').maybeSingle(),
      supabase.from('certificates').select('certificate_number, level, issue_date, expiry_date, status').eq('business_id', business.id).eq('status', 'active').order('issue_date', { ascending: false })
    ]);

    const verificationSources = computeVerificationSources(business, !!bankRow);
    const trustScore = business.trust_score || 0;

    res.json({
      success: true,
      business: {
        id: business.id,
        name: business.business_name || null,
        ownerName: null, // No real public-facing owner-name field exists on businesses yet.
        sector: business.industry || null,
        location: business.location || null,
        email: directoryRow?.public_email || null,
        phone: directoryRow?.public_phone || null,
        address: null, // No real address field exists on businesses yet.
        established: business.created_at ? String(business.created_at).slice(0, 4) : null,
        employees: business.employee_count ?? null,
        cipcNumber: business.registration_number || null,
        registrationNumber: business.registration_number || null,
        industry: business.industry || null,
        description: directoryRow?.listing_description || null,
        isPublished: !!directoryRow
      },
      verifiedDNA: {
        trustScore,
        verificationSources,
        lastVerified: new Date().toISOString()
      },
      certificates: certRows || []
    });
  } catch (err) {
    logWarn('[Public] /business/:id failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/public/verify/:hash -- real certificate verification by hash,
// reusing CertificateEngine's own verifyCertificate (same logic the main
// app's own Verify Business flow uses): checks the certifications table,
// confirms status is active and not expired.
router.get('/verify/:hash', publicRateLimit('/api/public/verify/:hash'), async (req, res) => {
  try {
    const result = await engine.verifyCertificate(req.params.hash);
    if (!result.valid) {
      return res.status(404).json({ success: false, valid: false, message: result.message });
    }
    res.json({ success: true, valid: true, ...result });
  } catch (err) {
    logWarn('[Public] /verify/:hash failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/public/success-stories -- real, published success stories (see
// supabase/migrations/418_success_stories.sql). PublicSuccessStories.tsx
// used to hardcode 3 fake stories naming real companies (Nedbank, Tiger
// Brands) with fabricated named founders and fake audio testimonials.
router.get('/success-stories', publicRateLimit('/api/public/success-stories'), async (req, res) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const { data, error } = await supabase
      .from('success_stories')
      .select('*, businesses(business_name, location, industry)')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      logWarn('[Public] /success-stories query failed:', error.message);
      return res.json({ success: true, stories: [] });
    }

    const stories = (data || []).map((row) => ({
      id: row.id,
      storyType: row.story_type,
      title: row.title,
      description: row.description,
      businessName: row.businesses?.business_name || 'A verified SMME411 business',
      founderName: row.founder_name,
      province: row.businesses?.location || null,
      sector: row.businesses?.industry || null,
      beforeScore: row.before_score,
      afterScore: row.after_score,
      employeeCount: row.employee_count,
      fundingAmount: row.funding_amount,
      challenges: row.challenges,
      assistanceReceived: row.assistance_received,
      statusText: row.status_text,
      createdAt: row.created_at,
    }));

    res.json({ success: true, stories });
  } catch (err) {
    logWarn('[Public] /success-stories failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as publicRoutes, computeVerificationSources };
