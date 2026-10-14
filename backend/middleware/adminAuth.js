// backend/middleware/adminAuth.js
import { supabase } from '../shared.js';
import { logWarn } from '../../src/lib/logger.js';

// Real enforcement for backend/admin surfaces (Command Centre, etc). The
// client-side login screen only decides what to *show* -- every request
// here proves itself independently, since anyone can call these routes
// directly with curl regardless of what the UI does. A signed-in Supabase
// user whose profiles.role is 'admin' passes; everyone else, including an
// unauthenticated caller, gets 401/403. There is no password fallback: if
// Supabase Auth can't verify the token, the request is rejected.
export async function requireAdminRole(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing bearer token' });
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired session' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profileError) {
      logWarn('[Admin Auth] Failed to look up profile role:', profileError.message);
    }

    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Forbidden: admin role required' });
    }

    req.adminUser = { id: userData.user.id, email: userData.user.email, role: profile.role };
    return next();
  } catch (err) {
    logWarn('[Admin Auth] Verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Unauthorized: session verification failed' });
  }
}

// Same shape as requireAdminRole, but for field agents onboarding OTHER
// people's businesses (src/components/agent/FieldAgentApp.tsx) -- a
// distinct real role (profiles.role = 'agent', see
// 414_field_agent_role.sql), not full admin access. Admins may also act as
// agents, since they already have broader access than this role grants.
export async function requireFieldAgentRole(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing bearer token' });
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired session' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profileError) {
      logWarn('[Agent Auth] Failed to look up profile role:', profileError.message);
    }

    if (!profile || (profile.role !== 'agent' && profile.role !== 'admin')) {
      return res.status(403).json({ success: false, error: 'Forbidden: field agent role required' });
    }

    req.agentUser = { id: userData.user.id, email: userData.user.email, role: profile.role };
    return next();
  } catch (err) {
    logWarn('[Agent Auth] Verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Unauthorized: session verification failed' });
  }
}

// Same shape again, for a real agency-partner contact (SEDA/SEFA/NYDA/dti/
// municipality) managing their OWN referral dashboard (profiles.role =
// 'agency') -- distinct from requireAdminRole's full partner-directory
// access. Routes using this still resolve the caller's own agency_partners
// row via its user_id column (435_agency_partner_accounts.sql); this
// middleware only proves who they are, not which partner they are.
export async function requireAgencyRole(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing bearer token' });
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired session' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profileError) {
      logWarn('[Agency Auth] Failed to look up profile role:', profileError.message);
    }

    if (!profile || (profile.role !== 'agency' && profile.role !== 'admin')) {
      return res.status(403).json({ success: false, error: 'Forbidden: agency partner role required' });
    }

    req.agencyUser = { id: userData.user.id, email: userData.user.email, role: profile.role };
    return next();
  } catch (err) {
    logWarn('[Agency Auth] Verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Unauthorized: session verification failed' });
  }
}

// Lighter-weight than requireAdminRole: any signed-in Supabase user passes,
// no role check. Used by routes that act on the caller's own data (e.g. a
// trader managing their own business record) rather than admin surfaces.
export async function requireAuthenticatedUser(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing bearer token' });
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired session' });
    }

    req.user = { id: userData.user.id, email: userData.user.email };
    return next();
  } catch (err) {
    logWarn('[Auth] Verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Unauthorized: session verification failed' });
  }
}
