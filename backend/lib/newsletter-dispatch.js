// backend/lib/newsletter-dispatch.js
//
// Real send-to-subscribers function for the newsletter channel in
// content_approval_queue (migration 504). newsletter_subscribers
// (migration 499) has existed since this session's earlier audit but
// nothing ever actually emailed anyone on it -- this is the first real
// dispatch, admin-triggered via POST /api/agents/content/send-newsletter
// (backend/routes/agents.js), never automatic. Mirrors the exact
// established per-subscriber emailQueue.enqueue() pattern from
// backend/lib/investor-weekly-report.js.
import { supabase } from '../shared.js';
import { emailQueue, marketingFrom } from '../config/email.js';
import { logInfo, logWarn } from '../../src/lib/logger.js';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapNewsletterHtml(subject, bodyText) {
  const paragraphs = String(bodyText || '')
    .split('\n')
    .filter(Boolean)
    .map((line) => `<p style="color:#94a3b8;font-size:14px;line-height:1.6;margin:0 0 16px;">${escapeHtml(line)}</p>`)
    .join('');
  return `
<div style="font-family:'Helvetica Neue',Arial,sans-serif;background:#0b1329;padding:40px 0;">
  <div style="max-width:600px;margin:0 auto;background:#111e3b;border-radius:16px;border:1px solid #1e294b;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#4f46e5,#3b82f6);padding:28px 32px;">
      <div style="font-size:22px;font-weight:900;color:#fff;">SMME411</div>
    </div>
    <div style="padding:32px;">
      <h2 style="color:#fff;font-size:18px;margin:0 0 16px;">${escapeHtml(subject)}</h2>
      ${paragraphs}
      <p style="color:#64748b;font-size:11px;margin-top:24px;">You're receiving this because you subscribed at smme411.biz. Unsubscribe anytime by replying STOP.</p>
    </div>
  </div>
</div>`;
}

export async function sendNewsletterToSubscribers(subject, bodyText) {
  const { data: subscribers, error } = await supabase
    .from('newsletter_subscribers')
    .select('email')
    .is('unsubscribed_at', null);

  if (error) {
    logWarn('[NewsletterDispatch] Could not list subscribers:', error.message);
    return { sent: 0, checked: 0 };
  }
  if (!subscribers || subscribers.length === 0) {
    logInfo('[NewsletterDispatch] No active subscribers -- nothing to send.');
    return { sent: 0, checked: 0 };
  }

  const html = wrapNewsletterHtml(subject, bodyText);
  let sent = 0;
  for (const subscriber of subscribers) {
    try {
      await emailQueue.enqueue({
        to: subscriber.email,
        subject,
        html,
        from: marketingFrom,
        isMarketing: true,
      });
      sent++;
    } catch (err) {
      logWarn(`[NewsletterDispatch] Failed to queue email for ${subscriber.email}:`, err.message);
    }
  }

  logInfo(`[NewsletterDispatch] Checked ${subscribers.length} subscriber(s), queued ${sent} email(s).`);
  return { sent, checked: subscribers.length };
}
