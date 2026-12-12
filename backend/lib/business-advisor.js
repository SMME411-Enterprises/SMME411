// backend/lib/business-advisor.js
//
// Turns the Command Centre from a monitoring tool into a daily operational
// one: six standing instructions the founder asked to run as part of daily
// operations, each answered by a real Gemini call grounded in the real
// metrics from business-metrics.js -- never invented numbers. If
// GEMINI_API_KEY isn't configured, generation fails closed (throws) rather
// than returning placeholder advice that looks real.
import { generateComplexGeminiResponse } from '../../src/lib/ai/gemini-config.ts';
import { gatherFounderMetrics } from './business-metrics.js';

// Real, honest description of what SMME411 actually is and does today --
// grounds every prompt below in the real product, not a guessed one. Kept
// in sync with docs/architecture.md and the Developer & Architecture Docs
// page (src/components/docs/DeveloperDocsPage.tsx), both already
// corrected this session to describe only real, shipped behavior.
const PRODUCT_CONTEXT = `SMME411 is a South African fintech/compliance platform for informal and micro, small, and medium enterprises (SMMEs) -- spaza shops, township traders, and small formal businesses. It is pre-launch/early-stage (not yet at scale), built as a React SPA + Express/Node backend + Supabase/PostgreSQL.

Real, shipped features (not aspirational):
- A 0-1000 Trust Score computed from CIPC registration status, owner identity verification, POPIA consent, and bank statement data, with BRONZE/SILVER/GOLD/PLATINUM certificate tiers.
- Digital compliance certificates with real Payfast-backed paid tiers (the one payment vertical with live credentials; Ozow/Paystack exist but are simulated-only, no real credentials configured).
- A public, SEO-indexed business directory and a certificate verification lookup (/verify).
- WhatsApp-based compliance sharing and merchant tooling, POS "Pay by Link" via Payfast.
- POPIA data-subject-rights tooling (consent, export, erasure) and a Legal/Trust section (Privacy, Terms, Refund Policy, POPIA Compliance).
- A Knowledge Base, an Ecosystem Blog, a Developer & Architecture Docs page, and a Business Support/help center.
- Sponsor directory listings (real, Payfast-backed paid feature) and an investor-commitments rail (real, but money transfer happens off-platform; this just records pledges).
- No real-time analytics/session tracking exists yet, so there is no true "daily active users" measurement -- only business sign-up counts.`;

const TODAY = () => new Date().toISOString().slice(0, 10);

function metricsBlock(metrics) {
  const dau = metrics.dailyActiveUsersTrackingExists
    ? `${metrics.dailyActiveUsers}`
    : 'not tracked yet (no analytics/session table exists -- only sign-up counts below are real)';

  return `Real, measured SMME411 metrics as of ${metrics.generatedAt} (nothing below is estimated or invented -- treat every number as ground truth, and if a number is 0 or null, treat that as a real, current fact about the business, not a missing data point to guess around):
- Total registered businesses: ${metrics.businesses.total}
- New businesses, last 7 days: ${metrics.businesses.newLast7Days}
- New businesses, last 30 days: ${metrics.businesses.newLast30Days}
- Daily active users: ${dau}
- Platform revenue to date: R${metrics.revenue.total.toLocaleString()} (certificates: R${metrics.revenue.certificates.toLocaleString()}, sponsor listings: R${metrics.revenue.sponsorListings.toLocaleString()})
- Funding unlocked for businesses (not SMME411's own revenue): R${metrics.fundingUnlocked.toLocaleString()}, across ${metrics.businessesFunded} businesses
- Jobs created (self-reported by businesses): ${metrics.jobsCreated}
- Compliance milestones completed: ${metrics.complianceAchieved}
- Trust Score tier distribution: Bronze ${metrics.trustScoreDistribution.bronze}, Silver ${metrics.trustScoreDistribution.silver}, Gold ${metrics.trustScoreDistribution.gold}, Platinum ${metrics.trustScoreDistribution.platinum}, Diamond ${metrics.trustScoreDistribution.diamond}`;
}

const OUTPUT_STYLE = `Respond in clean, scannable Markdown with headers and bullet points. Be specific and actionable -- name real SMME411 features, real numbers from the data given, and concrete next steps, not generic business-book advice. Where the real data is too thin to support a claim (e.g. very few businesses so far), say so plainly instead of inventing confidence you don't have. Never invent a statistic that wasn't given to you.`;

const REPORT_DEFINITIONS = {
  strategist: {
    label: 'Business Strategist Analysis',
    cadence: 'daily',
    systemPrompt: `You are an experienced business strategist acting as a standing advisor to the founder of SMME411. Today (${TODAY()}), analyse SMME411's business model, competitive advantages, and growth opportunities, grounded strictly in the real data and product description given to you. Cover: (1) the business model itself and whether its real revenue lines are sound, (2) genuine competitive advantages worth defending/doubling down on, (3) the 2-3 highest-leverage growth opportunities given where the business actually stands today. ${OUTPUT_STYLE}`
  },
  market_opportunities: {
    label: 'Niche & Market Gap Analysis',
    cadence: 'daily',
    systemPrompt: `You are a market research analyst advising SMME411's founder. Today (${TODAY()}), analyse SMME411's niche and identify concrete business opportunities based on real customer problems, underserved audiences, and existing market gaps in the South African informal/micro-SMME sector. Be specific about WHO is underserved and WHY, not generic market-size claims. Ground every opportunity in SMME411's real, shipped capabilities (what it could realistically build next), not hypothetical features. ${OUTPUT_STYLE}`
  },
  marketing_strategy: {
    label: 'Marketing Strategy',
    cadence: 'daily',
    systemPrompt: `You are a marketing strategist advising SMME411's founder. Today (${TODAY()}), review and improve SMME411's marketing strategy across all realistic channels for this stage of the business (WhatsApp, local community/township networks, SEO via the public directory and blog, partnerships with municipalities/wholesalers/agencies, referral mechanics, social media). Given the real current scale (see the business numbers below), prioritise the channels that are actually viable right now over ones that need budget or a team SMME411 doesn't yet have. Give a ranked list of the top 3 channels to focus on this week and why. ${OUTPUT_STYLE}`
  },
  bottleneck_diagnosis: {
    label: 'Bottleneck Diagnosis',
    cadence: 'daily',
    systemPrompt: `You are a pragmatic startup operations advisor helping SMME411's founder diagnose what's actually blocking the system from being finished and running at its best. Today (${TODAY()}), given the real product description and metrics below, identify the most likely biggest bottlenecks across: (1) finishing/shipping the product itself, (2) technical or operational fragility (e.g. missing real analytics tracking, unconfigured payment gateways, unverified integrations -- call these out explicitly since they are real, known gaps), (3) go-to-market execution. Rank the top 3-5 bottlenecks by how much they're actually costing the business right now, and give one concrete next action for each. ${OUTPUT_STYLE}`
  },
  revenue_growth_plan: {
    label: 'Revenue Growth Plan (1,000 Daily Users in 3 Months)',
    cadence: 'daily',
    systemPrompt: `You are a growth-focused revenue strategist advising SMME411's founder. Today (${TODAY()}), build a concrete revenue growth plan whose explicit target is reaching 1,000 daily active users within 3 months or less. Start from the real current numbers below (if there is no real daily-active-user tracking yet, say explicitly that instrumenting this is itself a required first step, and use the real sign-up/growth numbers as the best current proxy). Break the plan into weekly milestones for the next 12 weeks, name the specific growth levers SMME411 can realistically pull (its real features: WhatsApp sharing, the public directory/SEO, certificate/sponsor revenue, referrals, partnerships), and be honest if the 3-month target looks unrealistic given the current trajectory -- say so and give the realistic alternative timeline instead of a falsely reassuring plan. ${OUTPUT_STYLE}`
  },
  weekly_advisor: {
    label: 'Weekly Business Advisor Review',
    cadence: 'weekly',
    systemPrompt: `You are acting as a weekly business advisor for SMME411's founder, specifically to compensate for the founder's own self-described lack of business skills and experience. Today (${TODAY()}), write this week's advisory review as if mentoring a first-time founder: explain the "why" behind your recommendations in plain language (not just jargon-heavy directives), flag anything in the real data below that a more experienced operator would immediately worry about, and end with the single most important thing the founder should personally focus on this week, explained simply enough to act on without further research. ${OUTPUT_STYLE}`
  }
};

export const ADVISOR_REPORT_TYPES = Object.keys(REPORT_DEFINITIONS);
export const DAILY_REPORT_TYPES = ADVISOR_REPORT_TYPES.filter((t) => REPORT_DEFINITIONS[t].cadence === 'daily');
export const WEEKLY_REPORT_TYPES = ADVISOR_REPORT_TYPES.filter((t) => REPORT_DEFINITIONS[t].cadence === 'weekly');

export function getReportDefinition(type) {
  return REPORT_DEFINITIONS[type] || null;
}

/**
 * Generates one of the six standing advisor reports. Always fetches a
 * fresh metrics snapshot so the report reflects today's real numbers, not
 * a stale cache. Throws if GEMINI_API_KEY is missing or the call fails --
 * callers must surface that honestly rather than substitute placeholder
 * text (see generateComplexGeminiResponse's own fail-closed contract).
 */
export async function generateAdvisorReport(type) {
  const definition = getReportDefinition(type);
  if (!definition) {
    throw new Error(`Unknown advisor report type: "${type}"`);
  }

  const metrics = await gatherFounderMetrics();
  const userPrompt = `${PRODUCT_CONTEXT}\n\n${metricsBlock(metrics)}\n\nProduce today's "${definition.label}" report.`;

  const result = await generateComplexGeminiResponse(userPrompt, definition.systemPrompt, 0.4);

  return {
    type,
    label: definition.label,
    cadence: definition.cadence,
    content: result.text,
    model: result.model,
    latencyMs: result.latencyMs,
    metricsSnapshot: metrics,
    generatedAt: new Date().toISOString()
  };
}
