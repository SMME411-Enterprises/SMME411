// backend/routes/core-legacy.js
import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createSupabaseClient } from '../../src/lib/supabase/safeCreateClient';
import { requireAdminRole, requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { supabase as serviceSupabase } from '../shared.js';
import { logWarn } from '../../src/lib/logger.js';

const router = Router();

// Lazy Supabase init
let supabaseClient = null;
function getSupabase() {
  if (!supabaseClient) {
    const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    supabaseClient = createSupabaseClient(url, key);
  }
  return supabaseClient;
}

function mapRowToSMME(row) {
  if (!row) return null;
  return {
    id: row.id,
    businessName: row.business_name || row.name || row.businessName || 'Unnamed Business',
    registrationNumber: row.registration_number || row.registrationNumber || 'PENDING-001',
    ownerName: row.owner_name || row.ownerName || row.owner || 'Unnamed Owner',
    sector: row.sector || 'Other',
    province: row.province || 'Gauteng',
    employees: Number(row.employees) || 1,
    email: row.email || '',
    phone: row.phone || '',
    registeredAt: row.created_at || row.registeredAt || new Date().toISOString(),
    sarsActive: row.sars_active ?? row.sarsActive ?? true,
    beeAffidavit: row.bee_affidavit ?? row.beeAffidavit ?? false,
    coidaActive: row.coida_active ?? row.coidaActive ?? false,
    cipcActive: row.cipc_active ?? row.cipcActive ?? true,
    sedaRegistered: row.seda_registered ?? row.sedaRegistered ?? false
  };
}

// Environment variables schema for validation
const envSchema = {
  VITE_SUPABASE_URL: { required: true, type: 'url' },
  VITE_SUPABASE_ANON_KEY: { required: true, type: 'string' },
  GEMINI_API_KEY: { required: false, type: 'string' },
  UPSTASH_REDIS_REST_URL: { required: false, type: 'url' },
  UPSTASH_REDIS_REST_TOKEN: { required: false, type: 'string' },
  WHATSAPP_API_KEY: { required: false, type: 'string' }
};

function validateValue(key, value, type) {
  if (!value) return { isValid: false, message: 'Value is empty' };
  if (type === 'url') {
    try {
      new URL(value);
      return { isValid: true, message: 'Valid URL format' };
    } catch {
      return { isValid: false, message: 'Must be a valid URL string' };
    }
  }
  return { isValid: true, message: 'Valid string format' };
}

// POST /api/register - Register a new business. Confirmed unused by any
// frontend code (the real, authenticated creation path is
// getOrCreateOwnBusiness via backend/routes/onboarding.js) -- gated
// behind auth rather than removed outright, since a client-supplied
// businessName/ownerName/phone with no session at all let anyone inject
// arbitrary business records.
router.post('/register', requireAuthenticatedUser, async (req, res) => {
  try {
    const { businessName, ownerName, phone, email, location, businessType, sector, province, employees } = req.body;

    if (!businessName || !ownerName || !phone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const supabase = getSupabase();
    // `businesses` has no `name`, `owner_name`, `owner`, `phone`, `email`,
    // `sector` or `employees` column anywhere in supabase/migrations/*.sql
    // -- a payload containing any of them made PostgREST reject this
    // whole insert, and `industry` (the real, NOT NULL column `sector`
    // was meant to map to) was never set at all, so this always failed
    // even after dropping the others. `error` was already checked and
    // returned honestly here (not silently swallowed), but the insert
    // itself could never succeed -- mapped onto the real columns instead,
    // and `user_id` set from the real signed-in caller (this route
    // requires requireAuthenticatedUser, unlike business.js's /register,
    // which registers a business on behalf of someone else with no
    // account yet).
    const { data, error } = await supabase
      .from('businesses')
      .insert({
        id: crypto.randomUUID(),
        user_id: req.user.id,
        business_name: businessName,
        location: location || 'South Africa',
        industry: sector || 'Retail',
        business_type: businessType || 'spaza',
        employee_count: Number(employees) || 1,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ success: false, error: `Could not register business: ${error.message}` });
    }

    res.json({ success: true, business: mapRowToSMME(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/businesses - List businesses
//
// Previously reachable with no auth at all -- unlike every sibling route
// in backend/routes/business.js (GET /, GET /:id, GET /search, GET
// /public/:id), which were deliberately gated to a signed-in caller this
// same session after confirming they leaked every business's full row.
// RLS on the anon-key client this file uses (businesses_owner_select:
// `auth.uid() = user_id`) already meant an unauthenticated caller got
// back no real rows rather than another business's data, but gating this
// explicitly removes the stray inconsistency rather than relying on RLS
// alone as the only defense.
router.get('/businesses', requireAuthenticatedUser, async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.from('businesses').select('*').limit(50);
    if (error) {
      return res.status(500).json({ success: false, error: `Could not load businesses: ${error.message}` });
    }
    res.json({ success: true, businesses: (data || []).map(mapRowToSMME) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/business/:id - Get single business
//
// Same auth gap as GET /businesses above (see its comment) -- also
// shadowed in practice by backend/routes/business.js's own GET /:id,
// which server.js mounts at the `/api/business` prefix before this bare
// `/api` router, so this specific route is unreachable dead code today.
// Gated for consistency regardless, rather than leaving a stray
// unauthenticated handler on the books.
router.get('/business/:id', requireAuthenticatedUser, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabase();
    const { data, error } = await supabase.from('businesses').select('*').eq('id', id).single();
    if (error || !data) {
      return res.status(404).json({ success: false, error: `No business found with id "${id}"` });
    }
    res.json({ success: true, business: mapRowToSMME(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const MASKED_ENV_VALUE = '••••••••';

// Writing live secrets through an admin HTTP endpoint is inherently
// risky (a compromised/phished admin session becomes full secret
// read/write), so the write path is locked down everywhere except a
// deliberately non-production environment. FLY_APP_NAME covers Fly's
// specific ephemeral-filesystem case with its own actionable message;
// any other NODE_ENV=production deployment (the documented VPS target
// included) is now refused too, rather than only Fly -- the VPS case
// used to be the one path where this dangerous write actually succeeded
// in production. Set ALLOW_ADMIN_ENV_WRITES=true (never in production)
// to use this endpoint on a real server for one-off local/staging setup.
function getEnvWriteBlockReason() {
  if (process.env.FLY_APP_NAME) {
    return "This deployment runs on Fly.io, where the filesystem is ephemeral and not shared across Machines. Saving here would appear to succeed but silently revert on the next deploy/restart and never reach other running Machines. Use `fly secrets set KEY=value` from a machine with the Fly CLI instead.";
  }
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_ADMIN_ENV_WRITES !== 'true') {
    return 'Writing secrets through this admin panel is disabled in production. A compromised admin session would otherwise be able to read and overwrite live secrets with no additional control. Edit the server\'s real .env.local file directly (with your own infrastructure access) and restart the process instead.';
  }
  return null;
}

async function logEnvAudit({ action, details, executedBy, severity }) {
  try {
    await serviceSupabase.from('governance_audit_logs').insert({
      action,
      target_type: 'ENV_VAR',
      target_id: 'admin-env-config',
      target_name: 'Environment Configuration',
      details,
      executed_by: executedBy || 'unknown',
      severity
    });
  } catch (err) {
    logWarn('[Admin Env] Failed to write audit log entry:', err.message);
  }
}

// GET /api/admin/env - Fetch admin environment configuration
router.get('/admin/env', requireAdminRole, async (req, res) => {
  try {
    const writeBlockedReason = getEnvWriteBlockReason();
    const variables = Object.keys(envSchema).map((key) => {
      const schema = envSchema[key];
      const value = process.env[key] || '';
      const validation = validateValue(key, value, schema.type);
      return {
        key,
        value: value ? MASKED_ENV_VALUE : '',
        required: schema.required,
        type: schema.type,
        validated: !!value,
        isValid: validation.isValid,
        validationMessage: value ? validation.message : ''
      };
    });

    res.json({ success: true, variables, writesDisabled: !!writeBlockedReason, writesDisabledReason: writeBlockedReason });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/env - Save env variables
// GET /admin/env never returns a real secret value, only MASKED_ENV_VALUE
// when one is set -- this used to write that literal masked string back
// into .env.local and process.env for every untouched field whenever the
// admin saved (even a save with zero edits), permanently destroying every
// already-configured secret. Now any field still carrying the mask is
// left alone; only fields with a real, changed value are written.
router.post('/admin/env', requireAdminRole, async (req, res) => {
  const writeBlockedReason = getEnvWriteBlockReason();
  if (writeBlockedReason) {
    await logEnvAudit({
      action: 'ADMIN_ENV_WRITE_BLOCKED',
      details: `Write attempt refused: ${writeBlockedReason}`,
      executedBy: req.adminUser?.email,
      severity: 'warning'
    });
    return res.status(501).json({ success: false, error: writeBlockedReason });
  }

  try {
    const { variables } = req.body;
    if (!variables || !Array.isArray(variables)) {
      return res.status(400).json({ success: false, error: 'Invalid body format: expected variables array' });
    }

    // Only the documented, known configuration keys may ever be written
    // here -- this used to accept and persist ANY key name the client
    // sent, with no whitelist at all. A compromised/malicious admin
    // session (or a CSRF against this route) could inject an arbitrary
    // env var into the live process and onto disk -- not just edit one
    // of the 6 known integration keys, but set something like
    // NODE_TLS_REJECT_UNAUTHORIZED or a redirected DATABASE_URL. Any
    // unrecognized key is now rejected outright rather than silently
    // written.
    const unknownKeys = variables.filter((v) => v && v.key && !Object.prototype.hasOwnProperty.call(envSchema, v.key)).map((v) => v.key);
    if (unknownKeys.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Unknown environment variable key(s): ${unknownKeys.join(', ')}. Only documented keys (${Object.keys(envSchema).join(', ')}) may be set here.`
      });
    }

    let envContent = '# SMME411 Environment Variables\n';
    envContent += `# Generated: ${new Date().toISOString()}\n\n`;
    const changedKeys = [];

    variables.forEach((v) => {
      if (!v.key) return;
      const existing = process.env[v.key] || '';
      const incoming = (v.value === undefined || v.value === null) ? '' : v.value;
      const finalValue = incoming === MASKED_ENV_VALUE ? existing : incoming;
      if (finalValue) {
        envContent += `${v.key}=${finalValue}\n`;
        if (finalValue !== existing) changedKeys.push(v.key);
        process.env[v.key] = finalValue;
      }
    });

    const envPath = path.resolve(process.cwd(), '.env.local');
    fs.writeFileSync(envPath, envContent, 'utf8');

    // Logs which KEYS changed, never the values themselves -- this audit
    // trail (governance_audit_logs, already real and admin-RLS-protected)
    // is what makes "heavily guarded" mean something beyond the
    // requireAdminRole check alone: every secret write is now traceable
    // to a specific admin account and timestamp after the fact.
    await logEnvAudit({
      action: 'ADMIN_ENV_WRITE',
      details: changedKeys.length > 0
        ? `Updated environment variable(s): ${changedKeys.join(', ')}.`
        : 'Save triggered with no actual value changes.',
      executedBy: req.adminUser?.email,
      severity: 'critical'
    });

    res.json({ success: true, message: 'Environment variables saved successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/admin/env/validate - Validate env variables
router.post('/admin/env/validate', requireAdminRole, async (req, res) => {
  try {
    const { variables } = req.body;
    if (!variables || !Array.isArray(variables)) {
      return res.status(400).json({ success: false, error: 'Invalid body format: expected variables array' });
    }

    const result = {
      success: true,
      errors: [],
      warnings: [],
      results: []
    };

    variables.forEach((v) => {
      const schema = envSchema[v.key] || {};
      const value = v.value || '';

      if (schema.required && !value) {
        result.success = false;
        result.errors.push(`Required variable "${v.key}" is missing.`);
        result.results.push({ key: v.key, isValid: false, message: 'Required variable is missing' });
      } else if (!value) {
        result.results.push({ key: v.key, isValid: true, message: 'Optional parameter not set' });
      } else {
        const validation = validateValue(v.key, value, schema.type);
        result.results.push({ key: v.key, isValid: validation.isValid, message: validation.message });
        if (!validation.isValid) {
          if (schema.required) {
            result.success = false;
            result.errors.push(`Required variable "${v.key}" has invalid format: ${validation.message}`);
          } else {
            result.warnings.push(`Optional variable "${v.key}" has invalid format: ${validation.message}`);
          }
        }
      }
    });

    res.json({ success: true, result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
