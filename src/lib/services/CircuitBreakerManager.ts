// src/lib/services/CircuitBreakerManager.ts
//
// Real client for the admin Circuit Breaker / DLQ panel. This used to
// hold pure in-memory demo data: every service showed a fixed fake
// uptime/latency number, and "Simulate Trip"/"Reset Breaker" just flipped
// a local flag with no real traffic affected (see this file's own former
// header comment, which said so outright). It's now a thin client over
// backend/routes/admin/integration-health.js, which reads real per-
// process call outcomes (src/lib/resilience/integrationHealth.ts,
// recorded at every genuine outbound call this app makes) and the real
// whatsapp_delivery_queue dead-letter table (supabase/migrations/
// 508_whatsapp_delivery_retry_queue.sql).
//
// There's no "Simulate Trip"/"Reset Breaker" equivalent here on purpose:
// a real circuit's state is an observation of what already happened, not
// something an admin can flip from a button. The one real action an
// admin can take is forcing an early retry of a specific failed send
// (replayDeadLetterItem below).
import { api } from '../api/APIClient';

export type IntegrationState = 'healthy' | 'degraded' | 'down' | 'not_configured' | 'unknown';

export interface IntegrationHealthStatus {
  key: string;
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

export interface DeadLetterQueueItem {
  id: string;
  provider: 'meta' | 'whatchimp';
  phone: string;
  message_text: string;
  status: 'pending' | 'completed' | 'failed';
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  next_attempt_at: string;
  created_at: string;
  updated_at: string;
}

export async function fetchIntegrationHealth(): Promise<{ integrations: IntegrationHealthStatus[]; scope: string }> {
  return api.get<{ success: boolean; integrations: IntegrationHealthStatus[]; scope: string }>('/admin/integration-health');
}

export async function fetchDeadLetterQueue(): Promise<DeadLetterQueueItem[]> {
  const res = await api.get<{ success: boolean; items: DeadLetterQueueItem[] }>('/admin/integration-health/dlq');
  return res.items;
}

export async function replayDeadLetterItem(id: string): Promise<{ success: boolean; result?: { status: string; attempts: number; error?: string }; error?: string }> {
  return api.post(`/admin/integration-health/dlq/${id}/replay`, {});
}
