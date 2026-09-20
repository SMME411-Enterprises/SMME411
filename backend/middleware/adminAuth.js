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
