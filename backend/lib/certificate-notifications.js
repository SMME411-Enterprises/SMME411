// backend/lib/certificate-notifications.js
//
// certificateIssued (backend/config/email-templates.js) was built but never
// called by the real certificate-issuance flow -- docs/email_plan.md
// Phase 5.1. backend/routes/certificates.js's three real issuance call
// sites (POST /issue, POST /purchase/initiate's free-tier branch, and
// POST /payfast-itn after a confirmed Payfast payment) all funnel through
// CertificateEngine.issueCertificate() -- but that engine
// (src/lib/certificates/CertificateEngine.ts) is a confirmed real frontend
// dependency (it exports a singleton for browser callers), so it can't
// import backend/config/email.js itself without risking that Node-only
// code into the Vite bundle. This helper lives in backend/ instead,
// called from certificates.js right after issueCertificate() returns.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logWarn } from '../../src/lib/logger.js';

// Fire-and-forget: never throws, never blocks the caller's response.
export async function maybeSendCertificateIssuedEmail(businessId, levelName) {
  try {
    const { data: business } = await supabase
      .from('businesses')
      .select('name, business_name, email, user_id')
      .eq('id', businessId)
      .maybeSingle();

    if (!business) return;

    // Field-agent-onboarded businesses carry a real email on the row
    // itself; self-service accounts never set one -- fall back to the
    // owning Supabase Auth user's own account email (same pattern as
    // backend/lib/trust-score-notifications.js).
    let recipientEmail = business.email;
    if (!recipientEmail && business.user_id && typeof supabase?.auth?.admin?.getUserById === 'function') {
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(business.user_id);
        recipientEmail = userData?.user?.email;
      } catch (err) {
        logWarn('[CertificateNotify] Could not resolve owner email:', err.message);
      }
    }
    if (!recipientEmail) return;

    const displayName = business.name || business.business_name || 'your business';
    await emailQueue.enqueue({
      to: recipientEmail,
      subject: `Your ${levelName} Certificate Is Ready`,
      html: emailTemplates.certificateIssued(displayName, levelName),
      from: defaultFrom
    });
  } catch (err) {
    logWarn('[CertificateNotify] Failed to send certificate issued email:', err.message);
  }
}
