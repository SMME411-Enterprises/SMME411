// backend/config/email.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';

// See the matching note in backend/server.js -- `.env.local`, not `.env`,
// is where local/dev credentials actually live in this repo.
dotenv.config({ path: '.env.local' });
dotenv.config();

// GoDaddy SMTP configuration from user's technical spec
export const emailConfig = {
  host: process.env.SMTP_HOST || process.env.GODADDY_SMTP_HOST || 'smtpout.secureserver.net',
  port: parseInt(process.env.SMTP_PORT || process.env.GODADDY_SMTP_PORT || '587', 10),
  secure: process.env.GODADDY_SMTP_SECURE === 'true', // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USERNAME || process.env.GODADDY_SMTP_USER || '',
    pass: process.env.SMTP_PASSWORD || process.env.GODADDY_SMTP_PASS || '',
  },
  tls: {
    rejectUnauthorized: false,
  },
  // Rate limiting - respect GoDaddy Pro Plus 500/day limit
  rateLimit: {
    maxPerDay: 500, // Pro Plus daily limit
    maxPerHour: 100, // Safety buffer
  },
  defaultFrom: process.env.EMAIL_FROM || 'SMME411 <noreply@smme411.biz>',
};

export const transporter = nodemailer.createTransport(emailConfig);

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

export class EmailService {
  constructor() {
    this.config = emailConfig;
    // Lazy transporter initialization to prevent crashing on missing keys
    this._transporter = null;
  }

  get transporter() {
    if (!this._transporter) {
      if (!this.config.auth.user || !this.config.auth.pass) {
        logWarn('⚠️ GoDaddy SMTP Credentials missing. Email service will run in simulated/sandboxed mode.');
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
    // 1. Determine if this should use the Hybrid Marketing external delivery route
    if (isMarketing) {
      // No SendGrid (or any other) integration actually exists anywhere in
      // this codebase -- SENDGRID_API_KEY is checked for format in
      // scripts/validate-env.js but never read by any real HTTP call, and
      // ACTIVE_EMAIL_PROVIDER is never branched on here. This path always
      // simulates, regardless of configuration -- the return value already
      // discloses `simulated: true`, but the log entry below used to record
      // status: 'delivered' unconditionally, which would mislead any future
      // dashboard reading this log into reporting a real send that never
      // happened. Logging the true status instead.
      logInfo(`🧪 [Marketing Email Simulation] No real SendGrid/marketing-relay integration exists yet -- simulating send to ${to} | Subject: "${subject}"`);
      addLog({
        to,
        from: 'SMME411 Campaigns <campaigns@smme411.biz>',
        subject,
        status: 'simulated',
        service: 'SendGrid (not integrated -- simulated)',
        isMarketing: true,
        messageId: `marketing_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
      });
      return { success: true, simulated: true, service: 'SendGrid (not integrated -- simulated)', messageId: `marketing_${Date.now()}` };
    }

    // 2. Transactional email through GoDaddy SMTP
    this.checkRateLimits();

    const mailOptions = {
      from: from || `SMME411 <${this.config.auth.user || 'noreply@smme411.biz'}>`,
      to,
      subject,
      html,
      headers: {
        'X-SMME411-Environment': process.env.NODE_ENV || 'development',
      }
    };

    // If transporter is not fully configured, perform a highly robust sandbox simulation
    if (!this.transporter) {
      logInfo(`🧪 [GoDaddy SMTP Simulation] Sending transactional email to ${to} | Subject: "${subject}"`);
      emailState.dailyCount++;
      emailState.hourlyCount++;
      
      addLog({
        to,
        from: mailOptions.from,
        subject,
        status: 'delivered',
        service: 'GoDaddy SMTP (Simulated)',
        isMarketing: false,
        messageId: `simulated_${Date.now()}`
      });

      return {
        success: true,
        simulated: true,
        service: 'GoDaddy SMTP (Simulated)',
        messageId: `simulated_${Date.now()}`
      };
    }

    try {
      const info = await this.transporter.sendMail(mailOptions);
      emailState.dailyCount++;
      emailState.hourlyCount++;
      
      logInfo(`✅ GoDaddy SMTP email sent to ${to}: ${info.messageId}`);
      
      addLog({
        to,
        from: mailOptions.from,
        subject,
        status: 'delivered',
        service: 'GoDaddy SMTP (Live)',
        isMarketing: false,
        messageId: info.messageId
      });

      return info;
    } catch (error) {
      logError('❌ GoDaddy SMTP email send failed:', error);
      
      addLog({
        to,
        from: mailOptions.from,
        subject,
        status: 'failed',
        error: error.message,
        service: 'GoDaddy SMTP (Live)',
        isMarketing: false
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
      activeProvider: process.env.ACTIVE_EMAIL_PROVIDER || 'godaddy',
      externalService: process.env.EXTERNAL_EMAIL_SERVICE || 'SendGrid',
      isSMTPConfigured: !!(this.config.auth.user && this.config.auth.pass),
      logs: emailState.logs,
      queueLength: emailState.queue.length
    };
  }

  clearLogs() {
    emailState.logs = [];
    return true;
  }
}

// Global singleton instance of the Email Queue as specified in section 4.4
class EmailQueue {
  constructor() {
    this.isProcessing = false;
    this.retryDelays = [5000, 15000, 30000, 60000];
    this.emailService = new EmailService();
  }

  get queue() {
    return emailState.queue;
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
      status: 'queued'
    };

    this.queue.push(queueItem);
    console.log(`📥 Email enqueued for processing. Queue length: ${this.queue.length}`);
    
    // Trigger non-blocking async process call
    this.process();
    return queueItem;
  }

  async process() {
    if (this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    const email = this.queue[0];
    email.status = 'processing';

    try {
      const result = await this.emailService.sendEmail(
        email.to,
        email.subject,
        email.html,
        email.from,
        email.isMarketing
      );
      
      // Remove from queue on success
      this.queue.shift();
      console.log(`✅ Email sent from queue. Message ID: ${result.messageId}`);
    } catch (error) {
      email.attempts++;
      email.status = 'retry_pending';
      email.lastError = error.message;
      
      if (email.attempts > 3) {
        this.queue.shift(); // Remove permanent failures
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
        console.log(`⏳ Retrying email in ${delay/1000}s (attempt ${email.attempts}/3)`);
        
        setTimeout(() => {
          this.isProcessing = false;
          this.process();
        }, delay);
        return;
      }
    }

    this.isProcessing = false;
    if (this.queue.length > 0) {
      setTimeout(() => this.process(), 100);
    }
  }
}

export const emailQueue = new EmailQueue();
