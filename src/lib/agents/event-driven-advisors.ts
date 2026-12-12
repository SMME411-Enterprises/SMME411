// src/lib/agents/event-driven-advisors.ts
//
// Real, server-side event -> agent triggering. src/lib/events/EventBus.ts's
// own history is the reason this is an explicit allowlist rather than a
// generic hook: emit() used to unconditionally fire a real, billed Gemini
// call for every single domain event with a generic fallback prompt that
// never matched a real agent, and nothing ever read the result. This
// dispatches to a REAL, already-existing agent (ComplianceAgent, the same
// trust-score logic GrowthAgent/ApplicationSnapshot.ts use) only for the
// small set of event types below, and only after the real event write
// (POST /api/intelligence/events) has already succeeded -- a failure here
// must never affect that response.
import { ComplianceAgent } from './compliance-agent';
import { createServerSupabaseClient } from '../supabase/serverClient';
import { isFundingReady, FUNDING_READY_SCORE } from '../score/trustScale';

const complianceAgent = new ComplianceAgent();
const supabase = createServerSupabaseClient();

async function logAdvisorRun(businessId: string, action: string, metadata: Record<string, any>): Promise<void> {
  await supabase.from('audit_logs').insert({
    business_id: businessId,
    action,
    actor: 'system',
    metadata,
  });
}

// Compliance Advisor: runs once a business registers, using the real
// ComplianceAgent (live CIPC/SARS/bank-verification columns, honest
// 'pending' for the checks this app has no real data model for yet --
// see compliance-agent.ts). Tone follows the proposed compliance-advisor
// prompt's own guidance: show status plainly, name the single next step.
async function handleBusinessRegistered(businessId: string): Promise<void> {
  const report = await complianceAgent.dailyComplianceCheck(businessId);
  const topIssue = report.issues[0];
  const message = report.allCompliant
    ? '✅ Everything compliant so far -- nothing outstanding.'
    : `⚠️ ${topIssue.item}: ${topIssue.details}. ${topIssue.action || ''}`.trim();

  await logAdvisorRun(businessId, 'compliance_advisor_initialized', {
    allCompliant: report.allCompliant,
    issuesCount: report.issues.length,
    message,
  });
}

// Funding Advisor: runs when a business clicks a funding referral,
// using the real, continuously-updated trust_score_history (not
// businesses.trust_score, a stale snapshot never kept in sync by
// TrustScoreEngine.ts -- see ApplicationSnapshot.ts's getBusinessState
// for the same fix) against the same FUNDING_READY_SCORE threshold
// ApplicationSnapshot.ts underwrites with -- not a separate, divergent
// eligibility number.
async function handleFundingReferralClicked(businessId: string): Promise<void> {
  const { data: trustRow } = await supabase
    .from('trust_score_history')
    .select('overall_score')
    .eq('business_id', businessId)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const trustScore = Number(trustRow?.overall_score) || 0;
  const ready = isFundingReady(trustScore);
  const message = ready
    ? `📊 Your Trust Score is ${trustScore} -- you meet the funding-ready threshold (${FUNDING_READY_SCORE}+). You can apply now.`
    : `📊 Your Trust Score is ${trustScore} -- you need ${FUNDING_READY_SCORE - trustScore} more point(s) to reach the funding-ready threshold.`;

  await logAdvisorRun(businessId, 'funding_advisor_assessment', {
    trustScore,
    ready,
    message,
  });
}

const ADVISOR_TRIGGERS: Record<string, (businessId: string) => Promise<void>> = {
  business_registered: handleBusinessRegistered,
  funding_referral_clicked: handleFundingReferralClicked,
};

// Called from backend/routes/intelligence.js's POST /events, after the
// real event write already succeeded. No-ops for every eventType not in
// the allowlist above -- deliberately, so this can never regress into
// firing on every single event the way the removed paperclip hook did.
export async function dispatchAdvisorForEvent(eventType: string, businessId: string): Promise<void> {
  const handler = ADVISOR_TRIGGERS[eventType];
  if (!handler) return;
  try {
    await handler(businessId);
  } catch (err) {
    console.warn(`[EventDrivenAdvisors] ${eventType} handler failed for business ${businessId}:`, (err as Error).message);
  }
}
