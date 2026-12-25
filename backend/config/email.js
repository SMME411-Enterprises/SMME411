// backend/config/email.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { supabase } from '../shared.js';
import { integrationHealth } from '../../src/lib/resilience/integrationHealth.ts';

// See the matching note in backend/server.js -- `.env.local`, not `.env`,
// is where local/dev credentials actually live in this repo, and loading
// it is skipped under Jest so a developer's real local secrets (e.g. real
// Titan SMTP credentials) can't leak into test runs and silently turn a
// "not configured, simulates" test into a real SMTP connection attempt.
if (!process.env.JEST_WORKER_ID) {
  dotenv.config({ path: '.env.local' });
}
dotenv.config();

// Titan Mail SMTP configuration. Titan (titan.email) is a standalone email
// hosting product with its own native SMTP endpoint -- smtp.titan.email,
// port 587 (STARTTLS) or 465 (SSL) -- separate from the GoDaddy-resold
// variant this app used to point at (smtpout.secureserver.net). Generic
// SMTP_* vars stay the primary names (no code outside this file needed to
// change); TITAN_SMTP_* is accepted as an alias for operators who prefer
// provider-named vars, mirroring the GODADDY_SMTP_* alias this replaces.
export const emailConfig = {
  host: process.env.SMTP_HOST || process.env.TITAN_SMTP_HOST || 'smtp.titan.email',
  port: parseInt(process.env.SMTP_PORT || process.env.TITAN_SMTP_PORT || '587', 10),
  secure: process.env.TITAN_SMTP_SECURE === 'true', // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USERNAME || process.env.TITAN_SMTP_USER || '',
    pass: process.env.SMTP_PASSWORD || process.env.TITAN_SMTP_PASS || '',
  },
  // Titan's SMTP host carries a standard, publicly-trusted certificate --
  // disabling certificate validation here would have no real reason to
  // exist and would leave every real SMTP send vulnerable to a MITM swap
  // of the TLS connection. nodemailer's secure default
  // (rejectUnauthorized: true) applies; this is not overridden.
  // Titan's real per-plan sending ceiling varies by plan/reseller (its
  // published ranges run roughly 250-1000/day depending on tier) -- unlike
  // the old GoDaddy Pro Plus numbers this replaces, there is no single
  // verified hard limit to buffer below for an arbitrary Titan account.
  // These defaults are a conservative placeholder, not a confirmed cap for
  // this specific mailbox: set EMAIL_MAX_PER_DAY/EMAIL_MAX_PER_HOUR to a
  // safe margin below whatever your actual Titan plan documentation states.
  rateLimit: {
    maxPerDay: Number(process.env.EMAIL_MAX_PER_DAY || 300),
    maxPerHour: Number(process.env.EMAIL_MAX_PER_HOUR || 50),
  },
  defaultFrom: process.env.EMAIL_FROM || 'SMME411 <noreply@smme411.biz>',
};

export const transporter = nodemailer.createTransport(emailConfig);

// Named senders for the forwarding aliases documented in
// docs/email_plan.md (Phase 2, Step 4) -- an alias only needs real "send
// mail as" permission on its mailbox in the Titan control panel for this
// From: header to actually authenticate (SPF/DKIM cover the whole
// smme411.biz domain either way); forwarding alone does not grant that.
// Callers pick one of these instead of hardcoding a "Name <address>"
// string; defaultFrom (noreply) stays the fallback everywhere a caller
// passes no `from` at all.
export const defaultFrom = emailConfig.defaultFrom;
export const supportFrom = 'SMME411 Support <support@smme411.biz>';
export const marketingFrom = 'SMME411 Updates <newsletter@smme411.biz>';
export const teamFrom = 'SMME411 Team <team@smme411.biz>';
export const billingFrom = 'SMME411 Billing <billing@smme411.biz>';
export const verificationFrom = 'SMME411 Verification <verification@smme411.biz>';
export const alertsFrom = 'SMME411 Alerts <alerts@smme411.biz>';

export const fromMap = {
  noreply: defaultFrom,
  support: supportFrom,
  marketing: marketingFrom,
  team: teamFrom,
  billing: billingFrom,
  verification: verificationFrom,
  alerts: alertsFrom,
};

// In-memory stats and logs store for instant dashboard and monitoring
const emailState = {
  dailyCount: 0,
  hourlyCount: 0,
  lastReset: Date.now(),
  lastHourlyReset: Date.now(),
  logs: [],
  queue: []
};

// Keep a persistent log history limit of 100 entries in-memory
const addLog = (log) => {
  emailState.logs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    timestamp: new Date().toISOString(),
    ...log
  });
  if (emailState.logs.length > 100) {
    emailState.logs.pop();
  }
};

// Real SendGrid keys always start with "SG." (scripts/validate-env.js's own
// validate() rule for this var) -- used here to tell a real key apart from
// .env.example's placeholder ("your_sendgrid_api_key") or an unset value.
function hasRealSendGridKey() {
  const key = process.env.SENDGRID_API_KEY || '';
  return key.startsWith('SG.');
}

// "Name <email@example.com>" -> { name, email }. SendGrid's v3 API wants
// the from/personalization fields structured, not a single header string.
function parseFromAddress(from) {
  const match = /^(.*)<(.+)>$/.exec(from || '');
  if (match) {
    return { name: match[1].trim().replace(/^"|"$/g, '') || undefined, email: match[2].trim() };
  }
  return { email: (from || '').trim() || 'noreply@smme411.biz' };
}

// Real SendGrid v3 Mail Send API call -- no @sendgrid/mail dependency
// needed, matching this codebase's existing pattern of hand-rolled HTTP
// calls against a provider's documented REST API (backend/lib/sentry.js,
// the WhatChimp/Kazang clients) rather than adding an SDK. Throws on any
// non-2xx response or network failure -- callers must not catch this into
// a fabricated success.
async function sendViaSendGrid({ to, subject, html, from }) {
  const apiKey = process.env.SENDGRID_API_KEY;
  const fromAddress = parseFromAddress(from);

  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: fromAddress,
      subject,
      content: [{ type: 'text/html', value: html }]
    }),
    // SendGrid's own API has no documented SLA for response time -- a hung
    // call must not stall whatever triggered this send indefinitely.
    signal: AbortSignal.timeout(15000)
  });

  if (!res.ok) {
    // SendGrid returns a JSON { errors: [{ message, field, help }] } body
    // on failure; surface the real reason rather than a bare status code.
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.errors?.length) {
        detail = body.errors.map((e) => e.message).join('; ');
      }
    } catch {
      // Non-JSON error body -- the bare status code above is all we have.
    }
    throw new Error(`SendGrid API error: ${detail}`);
  }

  // SendGrid's v3 API returns 202 Accepted with an empty body on success;
  // the real delivery/message id is only in this response header.
  return { messageId: res.headers.get('x-message-id') || `sendgrid_${Date.now()}` };
}

export class EmailService {
  constructor() {
    this.config = emailConfig;
    // Lazy transporter initialization to prevent crashing on missing keys
    this._transporter = null;
  }

  get transporter() {
    if (!this._transporter) {
      if (!this.config.auth.user || !this.config.auth.pass) {
        logWarn('⚠️ Titan SMTP Credentials missing. Email service will run in simulated/sandboxed mode.');
        this._transporter = null;
      } else {
        try {
          this._transporter = nodemailer.createTransport(this.config);
        } catch (e) {
          logError('❌ Failed to initialize NodeMailer transporter:', e);
          this._transporter = null;
        }
      }
    }
    return this._transporter;
  }

  checkRateLimits() {
    const now = Date.now();
    // Reset daily count
    if (now - emailState.lastReset > 24 * 60 * 60 * 1000) {
      emailState.dailyCount = 0;
      emailState.lastReset = now;
    }
    // Reset hourly count
    if (now - emailState.lastHourlyReset > 60 * 60 * 1000) {
      emailState.hourlyCount = 0;
      emailState.lastHourlyReset = now;
    }

    if (emailState.dailyCount >= this.config.rateLimit.maxPerDay) {
      throw new Error(`Daily email limit reached (${emailState.dailyCount}/${this.config.rateLimit.maxPerDay})`);
    }
    if (emailState.hourlyCount >= this.config.rateLimit.maxPerHour) {
      throw new Error(`Hourly email limit reached (${emailState.hourlyCount}/${this.config.rateLimit.maxPerHour})`);
    }
  }

  async sendEmail(to, subject, html, from = 'SMME411 <noreply@smme411.biz>', isMarketing = false) {
    const provider = (process.env.ACTIVE_EMAIL_PROVIDER || 'titan').toLowerCase();
    const mailFrom = from || `SMME411 <${this.config.auth.user || 'noreply@smme411.biz'}>`;

    // 1. ACTIVE_EMAIL_PROVIDER=sendgrid routes BOTH transactional and
    // marketing sends through SendGrid's real v3 API -- marketing used to
    // be hardcoded to always simulate via a "Hybrid Route" that never
    // actually called anything, regardless of this setting. SendGrid's own
    // account-level throughput, not this Titan mailbox's own daily/hourly
    // buffer, applies here, so checkRateLimits() is intentionally not
    // called on this path.
    if (provider === 'sendgrid') {
      if (!hasRealSendGridKey()) {
        // Explicitly selected but not configured -- simulate honestly
        // rather than silently falling back to a provider the operator
        // didn't choose.
        logInfo(`🧪 [SendGrid Simulation] ACTIVE_EMAIL_PROVIDER=sendgrid but SENDGRID_API_KEY is not set -- simulating send to ${to} | Subject: "${subject}"`);
        addLog({
          to,
          from: mailFrom,
          subject,
          status: 'simulated',
          service: 'SendGrid (not configured -- simulated)',
          isMarketing,
          messageId: `simulated_${Date.now()}`
        });
        return { success: true, simulated: true, service: 'SendGrid (not configured -- simulated)', messageId: `simulated_${Date.now()}` };
      }

      try {
        const { messageId } = await sendViaSendGrid({ to, subject, html, from: mailFrom });
        logInfo(`✅ SendGrid email sent to ${to}: ${messageId}`);
        addLog({
          to,
          from: mailFrom,
          subject,
          status: 'delivered',
          service: 'SendGrid (Live)',
          isMarketing,
          messageId
        });
        integrationHealth.recordSuccess('email');
        return { success: true, simulated: false, service: 'SendGrid (Live)', messageId };
      } catch (error) {
        logError('❌ SendGrid email send failed:', error);
        integrationHealth.recordFailure('email', error);
        addLog({
          to,
          from: mailFrom,
          subject,
          status: 'failed',
          error: error.message,
          service: 'SendGrid (Live)',
          isMarketing
        });
        throw error;
      }
    }

    // 2. ACTIVE_EMAIL_PROVIDER=titan (the default) -- Titan SMTP via
    // nodemailer, for both transactional and marketing sends. Rate-limited
    // against this Titan mailbox's own plan ceiling (see emailConfig.rateLimit
    // above); any value other than 'sendgrid' falls through to this branch.
    this.checkRateLimits();

    const mailOptions = {
      from: mailFrom,
      to,
      subject,
      html,
      headers: {
        'X-SMME411-Environment': process.env.NODE_ENV || 'development',
      }
    };

    // If transporter is not fully configured, perform a highly robust sandbox simulation
    if (!this.transporter) {
      logInfo(`🧪 [Titan SMTP Simulation] Sending email to ${to} | Subject: "${subject}"`);
      emailState.dailyCount++;
      emailState.hourlyCount++;

      addLog({
        to,
        from: mailOptions.from,
        subject,
        status: 'simulated',
        service: 'Titan SMTP (Simulated)',
        isMarketing,
        messageId: `simulated_${Date.now()}`
      });

      return {
        success: true,
        simulated: true,
        service: 'Titan SMTP (Simulated)',
        messageId: `simulated_${Date.now()}`
      };
    }

    try {
      const info = await this.transporter.sendMail(mailOptions);
      emailState.dailyCount++;
      emailState.hourlyCount++;

      logInfo(`✅ Titan SMTP email sent to ${to}: ${info.messageId}`);

      addLog({
        to,
        from: mailOptions.from,
        subject,
        status: 'delivered',
        service: 'Titan SMTP (Live)',
        isMarketing,
        messageId: info.messageId
      });

      integrationHealth.recordSuccess('email');
      return { success: true, simulated: false, service: 'Titan SMTP (Live)', ...info };
    } catch (error) {
      logError('❌ Titan SMTP email send failed:', error);
      integrationHealth.recordFailure('email', error);

      addLog({
        to,
        from: mailOptions.from,
        subject,
        status: 'failed',
        error: error.message,
        service: 'Titan SMTP (Live)',
        isMarketing
      });

      throw error;
    }
  }

  // Retrieve current counters and logs
  getStats() {
    const now = Date.now();
    // Do resets if needed
    if (now - emailState.lastReset > 24 * 60 * 60 * 1000) {
      emailState.dailyCount = 0;
      emailState.lastReset = now;
    }
    if (now - emailState.lastHourlyReset > 60 * 60 * 1000) {
      emailState.hourlyCount = 0;
      emailState.lastHourlyReset = now;
    }

    return {
      dailyCount: emailState.dailyCount,
      hourlyCount: emailState.hourlyCount,
      maxPerDay: this.config.rateLimit.maxPerDay,
      maxPerHour: this.config.rateLimit.maxPerHour,
      lastReset: new Date(emailState.lastReset).toISOString(),
      lastHourlyReset: new Date(emailState.lastHourlyReset).toISOString(),
      activeProvider: (process.env.ACTIVE_EMAIL_PROVIDER || 'titan').toLowerCase(),
      isSMTPConfigured: !!(this.config.auth.user && this.config.auth.pass),
      isSendGridConfigured: hasRealSendGridKey(),
      logs: emailState.logs,
      queueLength: emailState.queue.length
    };
  }

  clearLogs() {
    emailState.logs = [];
    return true;
  }
}

// Best-effort persistence to email_queue (466_email_queue_persistence.sql).
// Email durability is lower-stakes than, say, the ledger (backend/routes/
// business.js), so a DB write failure here degrades to in-memory-only
// operation (logged, not thrown) rather than failing the caller's request --
// the goal is "a restart shouldn't silently lose a queued email", not
// "every send must block on Supabase being up".
async function persistQueueItem(item) {
  try {
    await supabase.from('email_queue').upsert({
      id: item.id,
      to_address: item.to,
      subject: item.subject,
      html: item.html,
      from_address: item.from,
      is_marketing: !!item.isMarketing,
      attempts: item.attempts,
      status: item.status === 'processing' ? 'queued' : item.status, // never persist the transient 'processing' state
      last_error: item.lastError || null,
      next_attempt_at: new Date(item.nextAttemptAt || Date.now()).toISOString(),
      updated_at: new Date().toISOString()
    });
  } catch (err) {
    logWarn('[EmailQueue] Could not persist queue item (continuing in-memory only):', err.message);
  }
}

async function removeQueueItemFromDb(id, finalStatus) {
  try {
    await supabase.from('email_queue').update({ status: finalStatus, updated_at: new Date().toISOString() }).eq('id', id);
  } catch (err) {
    logWarn('[EmailQueue] Could not mark queue item finished in DB:', err.message);
  }
}

// Atomically claims a queued row before sending it. fly.toml runs
// min_machines_running = 2, and each Machine's EmailQueue independently
// calls hydrateFromDb() + process() -- `email.status = 'processing'`
// below used to be an in-memory-only flag; persistQueueItem() always
// writes the DB row back to 'queued' even while retrying ("never persist
// the transient 'processing' state"), so the DB never recorded that any
// Machine had picked an item up. If Machine B restarted or ran its own
// process() loop while Machine A was mid-send on the same row, B's
// hydrateFromDb() would pick it up too and send the same email twice.
// This claims the row with an UPDATE ... WHERE status IN (...) RETURNING
// id, matching the claim-then-process pattern already used by
// backend/routes/kazang.js/certificates.js -- only the Machine whose
// UPDATE actually affects a row proceeds to send.
async function claimQueueItem(id) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .update({ status: 'processing', updated_at: new Date().toISOString() })
      .eq('id', id)
      .in('status', ['queued', 'retry_pending'])
      .select('id');
    if (error) {
      // DB unreachable/not configured -- this module already degrades to
      // in-memory-only operation in that case (see persistQueueItem's own
      // comment), so fail open rather than blocking every send because
      // the claim itself couldn't be recorded.
      logWarn('[EmailQueue] Could not claim queue item in DB, sending anyway:', error.message);
      return true;
    }
    return (data || []).length > 0;
  } catch (err) {
    logWarn('[EmailQueue] Could not claim queue item in DB, sending anyway:', err.message);
    return true;
  }
}

// Global singleton instance of the Email Queue as specified in section 4.4
class EmailQueue {
  constructor() {
    this.isProcessing = false;
    // Only 3 of these are ever actually reachable: the permanent-failure
    // check (attempts > 3) fires on the same failure that would need a
    // 4th delay, so a trailing 60000 here was always dead.
    this.retryDelays = [5000, 15000, 30000];
    this.emailService = new EmailService();
    this.hydrated = this.hydrateFromDb();
  }

  get queue() {
    return emailState.queue;
  }

  // Rehydrates any email that was queued/retrying when the process last
  // stopped -- without this, a restart or redeploy while anything was
  // queued silently dropped it (it only ever lived in this process's
  // memory). Runs once at construction; process() always awaits it first
  // so nothing new is enqueued/sent before the restart-recovered items are
  // back in the in-memory queue.
  async hydrateFromDb() {
    try {
      const { data, error } = await supabase
        .from('email_queue')
        .select('*')
        .in('status', ['queued', 'retry_pending'])
        .order('created_at', { ascending: true });
      if (error || !data) return;

      for (const row of data) {
        if (this.queue.some((q) => q.id === row.id)) continue;
        this.queue.push({
          id: row.id,
          to: row.to_address,
          subject: row.subject,
          html: row.html,
          from: row.from_address,
          isMarketing: !!row.is_marketing,
          attempts: row.attempts || 0,
          addedAt: new Date(row.created_at).getTime(),
          status: row.status,
          lastError: row.last_error || undefined,
          nextAttemptAt: row.next_attempt_at ? new Date(row.next_attempt_at).getTime() : Date.now()
        });
      }
      if (data.length > 0) {
        logInfo(`[EmailQueue] Rehydrated ${data.length} queued/retrying email(s) from a previous run.`);
        this.process();
      }
    } catch (err) {
      logWarn('[EmailQueue] Could not rehydrate queue from DB:', err.message);
    }
  }

  async enqueue(email) {
    const queueItem = {
      id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      to: email.to,
      subject: email.subject,
      html: email.html,
      from: email.from || 'SMME411 <noreply@smme411.biz>',
      isMarketing: !!email.isMarketing,
      attempts: 0,
      addedAt: Date.now(),
      status: 'queued',
      nextAttemptAt: Date.now()
    };

    this.queue.push(queueItem);
    console.log(`📥 Email enqueued for processing. Queue length: ${this.queue.length}`);
    persistQueueItem(queueItem).catch(() => {});

    // Trigger non-blocking async process call
    this.process();
    return queueItem;
  }

  async process() {
    await this.hydrated;
    if (this.isProcessing || this.queue.length === 0) return;

    // Pick the first item that's actually ready to send, not always
    // queue[0] -- a failing item sitting in its retry backoff (up to 30s)
    // used to hold `isProcessing` for that whole delay, blocking every
    // other, unrelated email behind it in the queue from sending at all.
    // One slow/failing recipient could add up to ~50s of pure delay to
    // every email queued after it.
    const now = Date.now();
    const index = this.queue.findIndex((item) => (item.nextAttemptAt || 0) <= now);
    if (index === -1) {
      const soonest = Math.min(...this.queue.map((item) => item.nextAttemptAt || now));
      setTimeout(() => this.process(), Math.max(50, soonest - now));
      return;
    }

    this.isProcessing = true;
    const email = this.queue[index];
    email.status = 'processing';

    const claimed = await claimQueueItem(email.id);
    if (!claimed) {
      // Another Machine already claimed (and is sending or has sent) this
      // row -- drop it from this Machine's in-memory queue rather than
      // sending a duplicate.
      logInfo(`[EmailQueue] Skipping ${email.id}: already claimed by another worker.`);
      this.queue.splice(index, 1);
      this.isProcessing = false;
      if (this.queue.length > 0) {
        setTimeout(() => this.process(), 50);
      }
      return;
    }

    try {
      const result = await this.emailService.sendEmail(
        email.to,
        email.subject,
        email.html,
        email.from,
        email.isMarketing
      );

      // Remove from queue on success
      this.queue.splice(index, 1);
      removeQueueItemFromDb(email.id, 'sent').catch(() => {});
      console.log(`✅ Email sent from queue. Message ID: ${result.messageId}`);
    } catch (error) {
      email.attempts++;
      email.status = 'retry_pending';
      email.lastError = error.message;

      if (email.attempts > 3) {
        this.queue.splice(index, 1); // Remove permanent failures
        removeQueueItemFromDb(email.id, 'failed').catch(() => {});
        console.error(`❌ Email permanently failed in queue: ${error.message}`);
        addLog({
          to: email.to,
          from: email.from,
          subject: email.subject,
          status: 'failed',
          error: `Queue failure: ${error.message}`,
          service: 'Email Queue Manager',
          isMarketing: email.isMarketing
        });
      } else {
        const delay = this.retryDelays[email.attempts - 1] || 60000;
        email.nextAttemptAt = Date.now() + delay;
        console.log(`⏳ Retrying email in ${delay/1000}s (attempt ${email.attempts}/3)`);
        persistQueueItem(email).catch(() => {});
      }
    }

    this.isProcessing = false;
    if (this.queue.length > 0) {
      setTimeout(() => this.process(), 50);
    }
  }
}

export const emailQueue = new EmailQueue();
