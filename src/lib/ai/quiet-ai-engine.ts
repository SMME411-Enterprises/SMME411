// src/lib/ai/quiet-ai-engine.ts
//
// A pasted "Quiet AI" design had two real bugs this rebuilds around:
//
// 1. isQuietTime() compared the current "HH:MM" against a list of RANGE
//    strings ('08:00-09:00') with Array.includes() -- exact string
//    equality against a range can never match (a plain minute value like
//    '08:30' is never equal to the string '08:00-09:00'), so quiet hours
//    never actually triggered. Fixed by parsing each range into minutes
//    and doing a real numeric bounds check.
//
// 2. interruptionsToday/lastNotification lived as plain fields on a
//    singleton class instance, even though every method took a userId/
//    businessId parameter -- on a real server handling concurrent
//    requests for many different businesses, one business's notification
//    counted against every OTHER business's daily cap, and the "5 minutes
//    since last notification" cooldown was shared platform-wide instead
//    of per-business. Fixed by making every check a real query against
//    the real, already-existing `notifications` table (004_tenant_
//    isolation.sql), scoped to the one business_id being checked --
//    no in-memory state, so it's also correct across server restarts and
//    multiple server instances.
//
// Server-only: uses the service-role client, same as every other agent
// in src/lib/agents/. No browser caller should construct this directly.
import { createServerSupabaseClient } from '../supabase/serverClient';

// Matches the real severity vocabulary already established in
// src/lib/intelligence/insightsService.ts's ProactiveInsight.severity
// ('critical' | 'warning' | 'opportunity' | 'info') rather than inventing
// a second, differently-shaped urgency taxonomy for the same concept.
export type QuietAiUrgency = 'critical' | 'warning' | 'opportunity' | 'info';

export interface QuietAiNotification {
  type: string;
  message: string;
  urgency: QuietAiUrgency;
}

export type QuietAiDecisionReason =
  | 'delivered'
  | 'not_urgent'
  | 'quiet_hours'
  | 'daily_limit_reached'
  | 'cooldown_active'
  | 'persist_failed';

export interface QuietAiDecision {
  delivered: boolean;
  reason: QuietAiDecisionReason;
}

interface QuietHourRange {
  startMinutes: number;
  endMinutes: number;
}

const QUIET_HOURS_RAW = ['08:00-09:00', '12:00-13:00', '17:00-18:00'];
const COOLDOWN_MS = 5 * 60 * 1000;
const MAX_INTERRUPTIONS_PER_DAY = 3;
// Only 'critical' is allowed to interrupt at all -- 'warning'/'opportunity'/
// 'info' always defer (matches the original design's "only urgent types
// ever interrupt" rule, just keyed to the real shared severity vocabulary).
const URGENT_URGENCY: QuietAiUrgency = 'critical';

function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function parseQuietHours(ranges: string[]): QuietHourRange[] {
  return ranges.map((range) => {
    const [start, end] = range.split('-');
    return { startMinutes: parseHHMM(start), endMinutes: parseHHMM(end) };
  });
}

const QUIET_HOURS = parseQuietHours(QUIET_HOURS_RAW);

function isWithinQuietHours(now: Date, ranges: QuietHourRange[] = QUIET_HOURS): boolean {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  return ranges.some((r) => minutesNow >= r.startMinutes && minutesNow < r.endMinutes);
}

export class QuietAIEngine {
  private supabase = createServerSupabaseClient();

  // Real per-business decision: every check below queries the real
  // notifications table scoped to businessId, so two different businesses
  // never affect each other's daily cap or cooldown.
  async notifyIfAppropriate(
    businessId: string,
    notification: QuietAiNotification,
    now: Date = new Date()
  ): Promise<QuietAiDecision> {
    if (notification.urgency !== URGENT_URGENCY) {
      return { delivered: false, reason: 'not_urgent' };
    }

    if (isWithinQuietHours(now)) {
      return { delivered: false, reason: 'quiet_hours' };
    }

    const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await this.supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', businessId)
      .gte('created_at', since);

    if ((count || 0) >= MAX_INTERRUPTIONS_PER_DAY) {
      return { delivered: false, reason: 'daily_limit_reached' };
    }

    const { data: last } = await this.supabase
      .from('notifications')
      .select('created_at')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (last?.created_at && now.getTime() - new Date(last.created_at).getTime() < COOLDOWN_MS) {
      return { delivered: false, reason: 'cooldown_active' };
    }

    const { error } = await this.supabase
      .from('notifications')
      .insert({ business_id: businessId, type: notification.type, message: notification.message });

    if (error) {
      console.warn('QuietAIEngine: failed to persist notification', error);
      return { delivered: false, reason: 'persist_failed' };
    }

    return { delivered: true, reason: 'delivered' };
  }
}

export const quietAIEngine = new QuietAIEngine();
