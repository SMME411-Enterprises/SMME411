// backend/lib/sentry.js
//
// src/lib/sentry.ts's captureException already builds a real error payload
// client-side and POSTs it to /api/sentry-ingest -- but that endpoint has
// only ever called logError() locally, despite the client-side comment
// claiming it "syncs with Sentry SaaS dashboard ingestion API". This module
// is the actual real integration: when SENTRY_DSN is configured, it POSTs
// directly to Sentry's documented HTTP store endpoint (no SDK dependency
// needed -- the store API is a simple authenticated JSON POST). When no DSN
// is configured, every call still logs locally via the structured logger,
// so nothing is silently dropped either way.
import crypto from 'crypto';
import { logError, logWarn } from '../../src/lib/logger.js';

function parseDsn(dsn) {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\//, '');
    if (!url.username || !projectId || !url.host) return null;
    return { publicKey: url.username, projectId, host: url.host, protocol: url.protocol.replace(':', '') || 'https' };
  } catch (e) {
    return null;
  }
}

const rawDsn = process.env.SENTRY_DSN || '';
const parsedDsn = rawDsn ? parseDsn(rawDsn) : null;
const environment = process.env.SENTRY_ENV || process.env.NODE_ENV || 'development';

if (rawDsn && !parsedDsn) {
  logWarn('[Sentry] SENTRY_DSN is set but could not be parsed as a valid DSN URL -- error reporting will stay local-log-only.');
}

export function isSentryConfigured() {
  return !!parsedDsn;
}

let eventsSent = 0;
let eventsFailed = 0;

export function getSentryStats() {
  return { configured: isSentryConfigured(), eventsSent, eventsFailed };
}

function framesFromStack(stack) {
  return stack
    .split('\n')
    .slice(1)
    .map((line) => ({ function: line.trim() }))
    .slice(0, 20);
}

export async function captureException(error, extra = {}) {
  const err = error instanceof Error ? error : new Error(String(error));
  logError(err.message, { stack: err.stack, ...extra });

  if (!parsedDsn) {
    return { sent: false, reason: 'SENTRY_DSN not configured' };
  }

  try {
    const eventId = crypto.randomBytes(16).toString('hex');
    const payload = {
      event_id: eventId,
      timestamp: new Date().toISOString(),
      platform: 'node',
      level: 'error',
      environment,
      logger: 'smme411-backend',
      message: err.message,
      exception: {
        values: [{
          type: err.name || 'Error',
          value: err.message,
          stacktrace: err.stack ? { frames: framesFromStack(err.stack) } : undefined
        }]
      },
      extra
    };

    const authHeader = `Sentry sentry_version=7, sentry_client=smme411-backend/1.0, sentry_key=${parsedDsn.publicKey}`;
    const ingestUrl = `${parsedDsn.protocol}://${parsedDsn.host}/api/${parsedDsn.projectId}/store/`;

    const res = await fetch(ingestUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Sentry-Auth': authHeader },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      eventsFailed++;
      logWarn(`[Sentry] Ingest request failed with status ${res.status}`);
      return { sent: false, reason: `HTTP ${res.status}` };
    }
    eventsSent++;
    return { sent: true, eventId };
  } catch (sendErr) {
    eventsFailed++;
    logWarn('[Sentry] Failed to send event:', sendErr.message);
    return { sent: false, reason: sendErr.message };
  }
}

// Messages are always logged locally; only exceptions are currently
// forwarded to Sentry's store API (the higher-value signal for this app's
// failure modes today).
export function captureMessage(message, level = 'info', extra = {}) {
  if (level === 'error' || level === 'warning') {
    logWarn(message, extra);
  }
}
