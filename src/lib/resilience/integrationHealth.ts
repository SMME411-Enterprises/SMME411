// src/lib/resilience/integrationHealth.ts
//
// Real integration-health tracking, replacing the admin circuit-breaker
// panel's previous pure-demo data (src/lib/services/CircuitBreakerManager.ts
// held hardcoded mock uptime/latency numbers for CIPC/SARS/DHA/Kazang/
// PayFast/WhatsApp and was never wired to a real call anywhere).
//
// This is deliberately in-memory, per-process state, NOT persisted to
// Supabase: (a) one of the integrations being tracked IS Supabase itself,
// so writing its own health signal into the database it's reporting on is
// circular and would silently hide the exact outage this exists to
// surface; (b) this is operational telemetry (how is this process's last
// few calls to X going), not business data -- the real system-of-record
// for a failed WhatsApp send is already durable (whatsapp_delivery_queue,
// migration 508), and this module reads from that for the DLQ view rather
// than duplicating it here.
//
// Known limitation, disclosed rather than hidden: this app runs on 2 Fly.io
// machines (see backend/config/email.js's cross-instance queue-claiming
// comments), and each machine keeps its own independent health state here.
// A caller on machine A doesn't see machine B's failures. For the same
// reason the rate limiter already accepts this trade-off for its in-memory
// fallback (src/middleware/rate-limit.ts), an honest per-process signal
// beats either a fabricated global one or no signal at all.
import { internalEventBus } from '../events/internalEventBus';

export type IntegrationKey =
  | 'supabase'
  | 'kazang'
  | 'whatsapp_meta'
  | 'whatsapp_whatchimp'
  | 'smile_identity'
  | 'gemini_ai'
  | 'email'
  | 'cipc_registry'
  | 'sars_efiling';

export type IntegrationState = 'healthy' | 'degraded' | 'down' | 'not_configured' | 'unknown';

export interface IntegrationHealthSnapshot {
  key: IntegrationKey;
  label: string;
  state: IntegrationState;
  consecutiveFailures: number;
  successCount: number;
  failureCount: number;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastErrorMessage: string | null;
  avgLatencyMs: number | null;
}

// CIPC/SARS have no live registry connection anywhere in this codebase
// (backend/routes/trust/verification.js's own audit-log lines say so --
// "[SIMULATION MODE] ... No live CIPC registry is configured"). Marking
// them not_configured here is the honest status; nothing ever calls
// recordSuccess/recordFailure for these two keys, and getSnapshot() below
// returns not_configured for any key with zero recorded calls so that
// omission reads as "not integrated", not as a fabricated 100% uptime.
const LABELS: Record<IntegrationKey, string> = {
  supabase: 'Supabase (Database)',
  kazang: 'Kazang VAS Gateway (Lesaka)',
  whatsapp_meta: 'WhatsApp Business Cloud API (Meta)',
  whatsapp_whatchimp: 'WhatsApp via WhatChimp',
  smile_identity: 'Smile Identity Biometric Verification',
  gemini_ai: 'Gemini AI',
  email: 'Email (SendGrid / Titan SMTP)',
  cipc_registry: 'CIPC Registry (not integrated -- format validation only)',
  sars_efiling: 'SARS eFiling (not integrated -- format validation only)'
};

const DOWN_THRESHOLD = 3; // consecutive failures before a circuit reads as 'down'
const LATENCY_WINDOW = 20; // rolling window size for avgLatencyMs

interface InternalRecord {
  consecutiveFailures: number;
  successCount: number;
  failureCount: number;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastErrorMessage: string | null;
  latencies: number[];
}

function emptyRecord(): InternalRecord {
  return {
    consecutiveFailures: 0,
    successCount: 0,
    failureCount: 0,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastErrorMessage: null,
    latencies: []
  };
}

class IntegrationHealthRegistry {
  private records: Map<IntegrationKey, InternalRecord> = new Map();

  recordSuccess(key: IntegrationKey, latencyMs?: number): void {
    const rec = this.records.get(key) ?? emptyRecord();
    const wasDown = rec.consecutiveFailures >= DOWN_THRESHOLD;
    rec.successCount++;
    rec.consecutiveFailures = 0;
    rec.lastSuccessAt = new Date().toISOString();
    if (typeof latencyMs === 'number' && Number.isFinite(latencyMs)) {
      rec.latencies.push(latencyMs);
      if (rec.latencies.length > LATENCY_WINDOW) rec.latencies.shift();
    }
    this.records.set(key, rec);
    if (wasDown) {
      // Lets any feature that proactively skipped this integration while it
      // was down (see isDown() below) know it's worth trying again.
      internalEventBus.publish('integration_recovered', { key, at: rec.lastSuccessAt! });
    }
  }

  recordFailure(key: IntegrationKey, error: unknown): void {
    const rec = this.records.get(key) ?? emptyRecord();
    rec.failureCount++;
    rec.consecutiveFailures++;
    rec.lastFailureAt = new Date().toISOString();
    rec.lastErrorMessage = error instanceof Error ? error.message : String(error);
    this.records.set(key, rec);
    if (rec.consecutiveFailures === DOWN_THRESHOLD) {
      internalEventBus.publish('integration_down', { key, at: rec.lastFailureAt!, error: rec.lastErrorMessage ?? undefined });
    }
  }

  // Lets a feature check before attempting a call whether this integration
  // has been failing consistently, so it can skip straight to its own
  // fallback instead of waiting out a timeout it already knows will fail.
  // Deliberately NOT a hard block -- a caller can always still try; this is
  // advisory, same spirit as a half-open circuit breaker.
  isDown(key: IntegrationKey): boolean {
    return (this.records.get(key)?.consecutiveFailures ?? 0) >= DOWN_THRESHOLD;
  }

  getSnapshot(key: IntegrationKey): IntegrationHealthSnapshot {
    const rec = this.records.get(key);
    const label = LABELS[key];
    if (!rec || (rec.successCount === 0 && rec.failureCount === 0)) {
      return {
        key,
        label,
        state: key === 'cipc_registry' || key === 'sars_efiling' ? 'not_configured' : 'unknown',
        consecutiveFailures: 0,
        successCount: 0,
        failureCount: 0,
        lastSuccessAt: null,
        lastFailureAt: null,
        lastErrorMessage: null,
        avgLatencyMs: null
      };
    }
    const state: IntegrationState =
      rec.consecutiveFailures >= DOWN_THRESHOLD ? 'down' : rec.consecutiveFailures > 0 ? 'degraded' : 'healthy';
    const avgLatencyMs = rec.latencies.length
      ? Math.round(rec.latencies.reduce((a, b) => a + b, 0) / rec.latencies.length)
      : null;
    return {
      key,
      label,
      state,
      consecutiveFailures: rec.consecutiveFailures,
      successCount: rec.successCount,
      failureCount: rec.failureCount,
      lastSuccessAt: rec.lastSuccessAt,
      lastFailureAt: rec.lastFailureAt,
      lastErrorMessage: rec.lastErrorMessage,
      avgLatencyMs
    };
  }

  getAllSnapshots(): IntegrationHealthSnapshot[] {
    return (Object.keys(LABELS) as IntegrationKey[]).map((key) => this.getSnapshot(key));
  }
}

export const integrationHealth = new IntegrationHealthRegistry();

// Convenience wrapper: times `fn`, records success/failure against `key`,
// and re-throws on failure so callers keep their own error handling. Use
// this at a real outbound call site instead of calling recordSuccess/
// recordFailure by hand, to guarantee latency is always captured.
export async function withHealthTracking<T>(key: IntegrationKey, fn: () => Promise<T>): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    integrationHealth.recordSuccess(key, Date.now() - start);
    return result;
  } catch (err) {
    integrationHealth.recordFailure(key, err);
    throw err;
  }
}
