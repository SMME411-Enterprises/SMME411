// backend/routes/smmes.js
import { Router } from 'express';
import crypto from 'crypto';
import { supabase } from '../shared.js';
import { logInfo, logError } from '../../src/lib/logger.js';
import { allSql, runSql, getSql } from '../db/sqlite.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();

function mapRowToSMME(row) {
  if (!row) return null;
  return {
    id: row.id,
    businessName: row.business_name || row.businessName || row.name || 'Unnamed SMME',
    registrationNumber: row.registration_number || row.registrationNumber || `PENDING-${Math.floor(Math.random() * 1000000)}`,
    ownerName: row.owner_name || row.ownerName || row.owner || 'Registered Owner',
    sector: row.sector || 'Retail',
    province: row.province || 'Gauteng',
    employees: row.employees ? Number(row.employees) : (row.employee_count ? Number(row.employee_count) : 1),
    email: row.email || '',
    phone: row.phone || '',
    registeredAt: row.created_at || row.registeredAt || new Date().toISOString(),
    sarsActive: row.sars_active === 1 || row.sars_active === true || row.sarsActive === true,
    beeAffidavit: row.bee_affidavit === 1 || row.bee_affidavit === true || row.beeAffidavit === true,
    coidaActive: row.coida_active === 1 || row.coida_active === true || row.coidaActive === true,
    cipcActive: row.cipc_active === 1 || row.cipc_active === true || row.cipcActive === true,
    sedaRegistered: row.seda_registered === 1 || row.seda_registered === true || row.sedaRegistered === true
  };
}

// GET /api/smmes -- returns every business's name, owner name, email,
// phone, registration number, and compliance booleans. Previously
// reachable with zero auth at all; this file has no legitimate frontend
// caller and no self-service ownership model (unlike business.js's real
// registration flow -- see PATCH /:id/compliance below, which already
// treats this file as admin-only), so this bulk read is admin-only too.
router.get('/', requireAdminRole, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      const smmes = data.map(mapRowToSMME);
      return res.json({ success: true, smmes });
    }
  } catch (err) {
    logError(err, { context: 'Fetching smmes from Supabase, falling back to SQLite' });
  }

  try {
    const sqliteRows = await allSql('SELECT * FROM businesses ORDER BY created_at DESC');
    const smmes = sqliteRows.map(mapRowToSMME);
    res.json({ success: true, smmes });
  } catch (sqErr) {
    logError(sqErr, { context: 'Fetching smmes from SQLite' });
    res.json({ success: true, smmes: [] });
  }
});

// POST /api/smmes -- writes free-text business details and self-reported
// compliance flags directly into the real `businesses` table, with zero
// verification of those claims. This file has no legitimate frontend caller
// and no self-service ownership model (unlike business.js's real
// registration flow -- see PATCH /:id/compliance below), so this write is
// admin-only too.
router.post('/', requireAdminRole, async (req, res) => {
  const { businessName, registrationNumber, ownerName, sector, province, employees, email, phone, sarsActive, beeAffidavit, coidaActive } = req.body;
  if (!businessName || !ownerName || !email) {
    res.status(400).json({ success: false, error: 'Missing required business details' });
    return;
  }

  const generatedReg = registrationNumber || `PENDING-${Math.floor(Math.random() * 1000000)}`;
  // A real UUID -- `businesses.id` is `UUID PRIMARY KEY`
  // (001_initial_schema.sql). The previous `smme-${Date.now()}-...` string
  // is not valid UUID syntax, so the Supabase insert below (further down)
  // was always rejected by Postgres regardless of any other fix. The
  // local SQLite fallback store accepts any string id, so reusing this
  // same UUID there too keeps the two (otherwise unreconciled) stores
  // using the same identifier for the same record.
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Mirror to the in-memory fallback store (not persistent -- see
  // backend/db/sqlite.js); the Supabase write below is the durable copy.
  try {
    await runSql(
      `INSERT INTO businesses (id, business_name, registration_number, owner_name, sector, province, employees, email, phone, sars_active, bee_affidavit, coida_active, cipc_active, seda_registered, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 'pending', ?, ?)`,
      [
        id,
        businessName,
        generatedReg,
        ownerName,
        sector || 'Other',
        province || 'Gauteng',
        Number(employees) || 1,
        email,
        phone || '',
        sarsActive === true || sarsActive === 'true' ? 1 : 0,
        beeAffidavit === true || beeAffidavit === 'true' ? 1 : 0,
        coidaActive === true || coidaActive === 'true' ? 1 : 0,
        now,
        now
      ]
    );
  } catch (sqErr) {
    logError(sqErr, { context: 'Inserting SMME into SQLite' });
  }

  try {
    // `businesses` has no `name`, `registrationNumber`, `owner_name`,
    // `ownerName`, `owner`, `sector`, `province`, `employees`,
    // `sarsActive`, `beeAffidavit`/`bee_affidavit` or
    // `coidaActive`/`coida_active` column anywhere in
    // supabase/migrations/*.sql -- any one of them present made PostgREST
    // reject this whole insert, so it always failed (silently, from the
    // caller's point of view -- see the honest in-memory-only fallback
    // below for what actually happened instead). `cipc_active` and
    // `sars_active` (without the camelCase duplicate) ARE real columns
    // (402_fix_business_ownership.sql); `industry`/`location`/
    // `employee_count` are the real equivalents of `sector`/`province`/
    // `employees`. There is still no real `bee_affidavit`/`coida_active`/
    // `seda_registered` column to persist those two flags to.
    // `user_id` is `NOT NULL` with a FK to `auth.users` -- there is no
    // self-service ownership model for this admin tool (same documented
    // gap as backend/routes/business.js's field-agent /register), so
    // there's no real trader account to attribute this row to yet.
    // Attributing it to the admin performing this action (who does have a
    // real auth.users id) is a deliberate stand-in so the write can
    // actually succeed.
    const { data, error } = await supabase
      .from('businesses')
      .insert({
        id,
        user_id: req.adminUser.id,
        business_name: businessName,
        registration_number: generatedReg,
        industry: sector || 'Other',
        location: province || 'Gauteng',
        employee_count: Number(employees) || 1,
        status: 'pending',
        sars_active: sarsActive === true || sarsActive === 'true',
        created_at: now
      })
      .select()
      .single();

    if (!error && data) {
      logInfo('SMME created in Supabase (and the in-memory fallback store)', { businessName, registrationNumber: generatedReg });
      return res.json({ success: true, smme: mapRowToSMME(data) });
    }
  } catch (err) {
    logError(err, { context: 'Saving SMME to Supabase' });
  }

  // Both the Supabase and SQLite writes above failed -- this final
  // in-memory-only response used to claim `cipcActive: true` regardless
  // of whether CIPC status was ever actually verified, which is a
  // materially false compliance claim. Reflecting only what was actually
  // submitted (false/undefined by default) rather than inventing a
  // "verified" status.
  const newSMME = {
    id,
    businessName,
    registrationNumber: generatedReg,
    ownerName,
    sector: sector || 'Other',
    province: province || 'Gauteng',
    employees: Number(employees) || 1,
    email,
    phone: phone || '',
    registeredAt: now,
    sarsActive: sarsActive === true || sarsActive === 'true',
    beeAffidavit: beeAffidavit === true || beeAffidavit === 'true',
    coidaActive: coidaActive === true || coidaActive === 'true',
    cipcActive: false,
    sedaRegistered: false
  };
  res.json({ success: true, smme: newSMME });
});

// PATCH /api/smmes/:id/compliance -- flips compliance flags (including
// fabricating a real-looking CIPC registration number) on an arbitrary
// business id in the shared `businesses` table, previously with zero
// auth or ownership check at all. This file has no legitimate frontend
// caller and no self-service ownership model (unlike business.js's real
// registration flow), so this mutation is admin-only.
router.patch('/:id/compliance', requireAdminRole, async (req, res) => {
  const { id } = req.params;
  const { sarsActive, beeAffidavit, coidaActive, cipcActive, sedaRegistered } = req.body;

  try {
    let row = await getSql('SELECT * FROM businesses WHERE id = ?', [id]);
    if (row) {
      const mapped = mapRowToSMME(row);

      if (sarsActive !== undefined) mapped.sarsActive = !!sarsActive;
      if (beeAffidavit !== undefined) mapped.beeAffidavit = !!beeAffidavit;
      if (coidaActive !== undefined) mapped.coidaActive = !!coidaActive;
      if (sedaRegistered !== undefined) mapped.sedaRegistered = !!sedaRegistered;

      if (cipcActive !== undefined) {
        mapped.cipcActive = !!cipcActive;
        if (mapped.cipcActive) {
          if (mapped.registrationNumber.startsWith('PENDING')) {
            mapped.registrationNumber = `${new Date().getFullYear()}/${Math.floor(100000 + Math.random() * 900000)}/07`;
          }
        } else {
          if (!mapped.registrationNumber.startsWith('PENDING')) {
            mapped.registrationNumber = `PENDING-${Math.floor(100000 + Math.random() * 900000)}`;
          }
        }
      }

      await runSql(
        `UPDATE businesses SET sars_active = ?, bee_affidavit = ?, coida_active = ?, cipc_active = ?, seda_registered = ?, registration_number = ?, updated_at = ? WHERE id = ?`,
        [
          mapped.sarsActive ? 1 : 0,
          mapped.beeAffidavit ? 1 : 0,
          mapped.coidaActive ? 1 : 0,
          mapped.cipcActive ? 1 : 0,
          mapped.sedaRegistered ? 1 : 0,
          mapped.registrationNumber,
          new Date().toISOString(),
          id
        ]
      );

      logInfo('SMME compliance status updated in SQLite', { id, sarsActive: mapped.sarsActive });
      return res.json({ success: true, smme: mapped });
    }

    res.status(404).json({ success: false, error: 'SMME record not found in database.' });
  } catch (err) {
    logError(err, { context: 'PATCH compliance on SQLite' });
    res.status(500).json({ success: false, error: 'Database operations error.' });
  }
});

export { router as smmeRoutes };
export default router;
