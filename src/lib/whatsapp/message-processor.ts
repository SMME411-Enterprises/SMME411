// src/lib/whatsapp/message-processor.ts - SMME411 WhatsApp Business Logic & Intent Processor
import { registerOptOut, removeOptOut, isOptedOut } from './whatchimp-client';
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TrustScoreEngine } from '../trust/TrustScoreEngine';
import { getWhatsAppSessionService, type WhatsAppSession } from './session-service';
import { fundingApplicationService } from '../funding/ApplicationSnapshot';
import { buildAlternativeCreditFile, summarizeCreditFile } from '../funding/AlternativeCreditFile';

// This module only ever runs server-side (backend/routes/whatsapp.js's
// WhatChimp webhook), so a privileged service-role client is safe here --
// same pattern as ApplicationSnapshot.ts / onboarding-service.ts.
const supabase = createServerSupabaseClient();
const trustScoreEngine = new TrustScoreEngine();
const sessionService = getWhatsAppSessionService();

// Basic chat-input sanity bounds for a WhatsApp-typed amount -- not a
// business/credit policy (FundingApplicationService.evaluateApplication
// has no amount cap; the decision is purely trust-score-driven). These
// just stop a fat-fingered or nonsensical number from reaching the real
// application table.
const MIN_FUNDING_AMOUNT = 500;
const MAX_FUNDING_AMOUNT = 250000;
const FUNDING_SESSION_TTL_MS = 30 * 60 * 1000;

export interface BusinessRecord {
  id: string;
  name: string;
  owner: string;
  phone: string;
  industry: string;
  trustScore: number;
  stage: string;
  monthlyRevenue: number;
  cipcRegistered: boolean;
  sarsVerified: boolean;
  bbbeeLevel: string;
  consecutiveUnknownCount?: number;
}

export interface HandoffTicket {
  id: string;
  from: string;
  businessName: string;
  reason: string;
  timestamp: string;
  status: 'PENDING_AGENT' | 'IN_PROGRESS' | 'RESOLVED';
  priority: 'HIGH' | 'MEDIUM' | 'URGENT';
}

// Persisted in whatsapp_unknown_message_counts (437_whatsapp_unknown_
// counts.sql) rather than kept in memory -- a plain module-level map
// resets on every restart/redeploy and isn't shared across horizontally-
// scaled instances, silently breaking the "2 consecutive unrecognized
// messages -> auto human handoff" rule below under real deployment
// conditions.
async function getUnknownCount(phone: string): Promise<number> {
  try {
    const { data } = await supabase.from('whatsapp_unknown_message_counts').select('count').eq('phone', phone).maybeSingle();
    return data?.count ?? 0;
  } catch {
    return 0;
  }
}

async function setUnknownCount(phone: string, count: number): Promise<void> {
  try {
    await supabase.from('whatsapp_unknown_message_counts').upsert({ phone, count, updated_at: new Date().toISOString() });
  } catch {
    // Best effort -- a persistence hiccup here should never block replying to the user.
  }
}

function fromHandoffRow(row: any): HandoffTicket {
  return {
    id: row.id,
    from: row.phone_number,
    businessName: row.business_name || 'Unregistered Entrepreneur',
    reason: row.reason,
    timestamp: row.created_at,
    status: row.status,
    priority: row.priority
  };
}

// Used to be two hardcoded fake businesses ("Zulu Kasi Spaza"/"Sipho Zulu",
// "Gugulethu Fresh Produce"/"Nandi Mokoena") keyed by two literal phone
// numbers, with fabricated trust scores/CIPC/SARS/B-BBEE status -- meaning
// every real WhatsApp user got told "we couldn't find an active business"
// (regardless of whether they actually had one) unless their phone happened
// to match one of the two fakes, and those two fakes always showed
// made-up compliance data. There is no phone column on `businesses` itself
// (confirmed: no migration ever adds one) -- the only real link available
// is profiles.phone (007_auth_profiles.sql) -> profiles.id ->
// businesses.user_id. No UI currently writes profiles.phone (AuthModal.tsx
// never collects a phone number at signup -- a known, separate gap this
// function doesn't solve), so this honestly returns null for most real
// users today rather than fabricate a match, until that profile field is
// actually wired up somewhere.
export async function getBusinessByPhone(from: string): Promise<BusinessRecord | null> {
  const digits = from.replace(/[^0-9]/g, '');
  if (!digits) return null;

  try {
    const { data: profiles, error: profileErr } = await supabase
      .from('profiles')
      .select('id, full_name, phone')
      .not('phone', 'is', null);

    if (profileErr || !profiles || profiles.length === 0) return null;

    const matchedProfile = profiles.find((p: any) => {
      const profileDigits = String(p.phone || '').replace(/[^0-9]/g, '');
      return profileDigits.length >= 9 && (profileDigits.endsWith(digits) || digits.endsWith(profileDigits));
    });
    if (!matchedProfile) return null;

    const { data: business, error: bizErr } = await supabase
      .from('businesses')
      .select('id, business_name, industry, trust_score, onboarding_stage, monthly_turnover, cipc_active, sars_active, bbbee_level')
      .eq('user_id', matchedProfile.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (bizErr || !business) return null;

    return {
      id: business.id,
      name: business.business_name || 'Registered Business',
      owner: matchedProfile.full_name || 'Business Owner',
      phone: from,
      industry: business.industry || 'General Services',
      trustScore: Number(business.trust_score) || 0,
      stage: business.onboarding_stage || 'not_started',
      monthlyRevenue: Number(business.monthly_turnover) || 0,
      cipcRegistered: !!business.cipc_active,
      sarsVerified: !!business.sars_active,
      bbbeeLevel: business.bbbee_level ? `Level ${business.bbbee_level} B-BBEE` : 'Not Certified'
    };
  } catch (e) {
    console.warn('[WhatsApp] getBusinessByPhone lookup failed:', (e as Error).message);
    return null;
  }
}

export async function getTrustScore(businessId: string): Promise<number> {
  try {
    const { data, error } = await supabase
      .from('businesses')
      .select('trust_score')
      .eq('id', businessId)
      .maybeSingle();
    if (error || !data) return 0;
    return Number(data.trust_score) || 0;
  } catch (e) {
    console.warn('[WhatsApp] getTrustScore lookup failed:', (e as Error).message);
    return 0;
  }
}

// Parses a WhatsApp-typed funding amount: "5000", "R5000", "R 5,000", "5000.00".
// Returns null (not 0) for anything that isn't a positive number, so callers
// can tell "didn't understand" apart from a genuinely entered zero.
export function parseFundingAmount(message: string): number | null {
  const cleaned = message.trim().replace(/^r\s*/i, '').replace(/,/g, '');
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount);
}

const FUNDING_CANCEL_WORDS = ['cancel', 'stop', 'menu', 'exit', 'quit'];
const FUNDING_CONFIRM_WORDS = ['yes', 'y', 'ja', 'confirm', 'confirmed', '1'];
const FUNDING_DECLINE_WORDS = ['no', 'n', '2', ...FUNDING_CANCEL_WORDS];

function formatRand(amount: number): string {
  return `R${amount.toLocaleString('en-ZA')}`;
}

// Best-effort, matching every other session/count write in this file
// (e.g. setUnknownCount above) -- WhatsAppSessionService throws when
// Supabase isn't configured (local/test environments included) or on a
// real persistence hiccup, and a user asking about funding should still
// get the "how much do you need?" prompt either way. The worst case of a
// failed save here is that the next message can't resume the wizard
// (no session was ever stored), not a 500 for the whole webhook.
async function startFundingSession(phone: string): Promise<void> {
  const now = new Date();
  try {
    await sessionService.saveSession({
      phone_number: phone,
      session_data: { flow: 'funding_application' },
      step: 'funding_amount',
      auth_verified: false,
      last_active: now,
      created_at: now,
      updated_at: now
    });
  } catch (e) {
    console.warn('[WhatsApp] failed to start funding session:', (e as Error).message);
  }
}

// Reads back the funding-application session for this phone, if one is both
// present and still fresh -- ignores (and does not clear) any session a
// different, future flow might leave behind, by checking session_data.flow
// rather than just "a row exists". A session older than
// FUNDING_SESSION_TTL_MS is treated as abandoned: cleared so the user isn't
// stuck resuming a days-old half-finished application, and the incoming
// message falls through to normal intent classification instead.
async function getActiveFundingSession(phone: string): Promise<WhatsAppSession | null> {
  let session: WhatsAppSession | null;
  try {
    session = await sessionService.getSession(phone);
  } catch (e) {
    console.warn('[WhatsApp] funding session lookup failed (failing open):', (e as Error).message);
    return null;
  }
  if (!session || session.session_data?.flow !== 'funding_application') return null;

  if (Date.now() - session.last_active.getTime() > FUNDING_SESSION_TTL_MS) {
    await sessionService.deleteSession(phone).catch((e) => {
      console.warn('[WhatsApp] failed to clear stale funding session:', (e as Error).message);
    });
    return null;
  }
  return session;
}

function buildFundingDecisionReply(business: BusinessRecord, amount: number, result: { decision: 'approved' | 'referred' | 'declined'; reason: string; underwrittenRate: string }): string {
  const amountStr = formatRand(amount);
  if (result.decision === 'approved') {
    return `🎉 *Application Approved!*\n\n` +
      `Enterprise: *${business.name}*\n` +
      `Amount: *${amountStr}*\n` +
      `Rate: *${result.underwrittenRate}*\n\n` +
      `${result.reason}\n\n` +
      `Your funds will be processed for disbursement. Track status anytime: https://smme411.biz/funding`;
  }
  if (result.decision === 'referred') {
    return `📋 *Application Received — Under Review*\n\n` +
      `Enterprise: *${business.name}*\n` +
      `Amount: *${amountStr}*\n` +
      `Indicative rate if approved: *${result.underwrittenRate}*\n\n` +
      `${result.reason}\n\n` +
      `We'll follow up with a decision. Track status anytime: https://smme411.biz/funding`;
  }
  return `📋 *Application Not Approved at This Time*\n\n` +
    `Enterprise: *${business.name}*\n` +
    `Amount requested: *${amountStr}*\n\n` +
    `${result.reason}\n\n` +
    `Build your Trust Score to qualify — reply *TRUST* to see how, or *VERIFY* to check your compliance status.`;
}

// Drives one turn of the in-chat funding-application wizard
// (funding_amount -> funding_confirm -> submitted). Called instead of
// classifyIntent's normal dispatch whenever a fresh, unexpired session from
// startFundingSession() above is found for this phone -- see the short
// circuit near the top of processWhatsAppMessage.
async function handleFundingApplicationStep(phone: string, message: string, session: WhatsAppSession): Promise<{ response: string; intent: string; fundingDecision?: { applicationId: string; businessId: string; decision: string; reason: string; underwrittenRate: string } }> {
  const business = await getBusinessByPhone(phone);
  if (!business) {
    await sessionService.deleteSession(phone).catch(() => {});
    return {
      response: `We couldn't find your business account to continue this application. Register at https://smme411.biz/onboarding and reply *FUNDING* to start again.`,
      intent: 'funding_application_error'
    };
  }

  const text = message.trim().toLowerCase();

  if (session.step === 'funding_amount') {
    if (FUNDING_CANCEL_WORDS.includes(text)) {
      await sessionService.deleteSession(phone).catch(() => {});
      return { response: `👍 No problem — your funding application has been cancelled. Reply *FUNDING* anytime to start again.`, intent: 'funding_application_cancelled' };
    }

    const amount = parseFundingAmount(message);
    if (amount === null) {
      return {
        response: `I didn't catch a valid amount. Please reply with just a number, e.g. *5000* for R5,000.\n\nReply *CANCEL* to stop.`,
        intent: 'funding_application_amount_invalid'
      };
    }
    if (amount < MIN_FUNDING_AMOUNT || amount > MAX_FUNDING_AMOUNT) {
      return {
        response: `Please request an amount between ${formatRand(MIN_FUNDING_AMOUNT)} and ${formatRand(MAX_FUNDING_AMOUNT)}.\n\nReply *CANCEL* to stop.`,
        intent: 'funding_application_amount_out_of_range'
      };
    }

    const now = new Date();
    await sessionService.saveSession({
      ...session,
      session_data: { ...session.session_data, amount },
      step: 'funding_confirm',
      last_active: now,
      updated_at: now
    }).catch((e) => console.warn('[WhatsApp] failed to save funding session:', (e as Error).message));

    return {
      response: `📝 *Confirm Your Funding Application*\n\n` +
        `Enterprise: *${business.name}*\n` +
        `Amount requested: *${formatRand(amount)}*\n\n` +
        `Reply *YES* to submit this application for review, or *NO* to cancel.`,
      intent: 'funding_application_confirm_prompt'
    };
  }

  if (session.step === 'funding_confirm') {
    const amount = Number(session.session_data?.amount) || 0;

    if (FUNDING_DECLINE_WORDS.includes(text)) {
      await sessionService.deleteSession(phone).catch(() => {});
      return { response: `👍 No problem — your funding application has been cancelled. Reply *FUNDING* anytime to start again.`, intent: 'funding_application_cancelled' };
    }

    if (FUNDING_CONFIRM_WORDS.includes(text)) {
      await sessionService.deleteSession(phone).catch(() => {});
      if (!amount) {
        return { response: `Something went wrong with your application. Please reply *FUNDING* to start again.`, intent: 'funding_application_error' };
      }
      try {
        const application = await fundingApplicationService.submitApplication(business.id, amount);
        const result = await fundingApplicationService.reviewApplication(application.id, business.id);
        return {
          response: buildFundingDecisionReply(business, amount, result),
          intent: 'funding_application_submitted',
          fundingDecision: {
            applicationId: application.id,
            businessId: business.id,
            decision: result.decision,
            reason: result.reason,
            underwrittenRate: result.underwrittenRate
          }
        };
      } catch (e) {
        console.warn('[WhatsApp] funding application submission failed:', (e as Error).message);
        return {
          response: `⚠️ We couldn't submit your application right now. Please try again shortly, or apply on the website: https://smme411.biz/funding`,
          intent: 'funding_application_error'
        };
      }
    }

    // Unrecognized reply mid-confirmation -- re-prompt rather than guess.
    return {
      response: `Please reply *YES* to confirm your application for *${formatRand(amount)}*, or *NO* to cancel.`,
      intent: 'funding_application_confirm_reprompt'
    };
  }

  // Unknown/corrupt step somehow -- clear and let the user restart cleanly.
  await sessionService.deleteSession(phone).catch(() => {});
  return { response: `Let's start over — reply *FUNDING* to apply for funding.`, intent: 'funding_application_error' };
}

export async function getLatestCertificate(businessId: string): Promise<{ id: string; level: string; date: string } | null> {
  try {
    const { data, error } = await supabase
      .from('certificates')
      .select('certificate_number, level, issue_date')
      .eq('business_id', businessId)
      .eq('status', 'active')
      .order('issue_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.certificate_number,
      level: data.level,
      date: data.issue_date
    };
  } catch (e) {
    console.warn('[WhatsApp] getLatestCertificate lookup failed:', (e as Error).message);
    return null;
  }
}

// Persisted to whatsapp_handoff_tickets (migration 430) -- this used to
// live in a single in-process array, wiped by every backend restart or
// redeploy, including tickets raised by an active billing dispute or a
// user stuck for two consecutive unrecognized messages.
export async function triggerAgentHandoff(from: string, reason: string, businessData?: any): Promise<HandoffTicket> {
  const ticket: HandoffTicket = {
    id: `HD-${Date.now().toString().slice(-6)}`,
    from,
    businessName: businessData?.name || 'Unregistered Entrepreneur',
    reason,
    timestamp: new Date().toISOString(),
    status: 'PENDING_AGENT',
    priority: reason.toLowerCase().includes('billing') ? 'URGENT' : 'HIGH'
  };

  try {
    await supabase.from('whatsapp_handoff_tickets').insert({
      id: ticket.id,
      phone_number: ticket.from,
      business_name: ticket.businessName,
      reason: ticket.reason,
      status: ticket.status,
      priority: ticket.priority,
      created_at: ticket.timestamp
    });
  } catch (err) {
    console.warn('[WhatsApp] Failed to persist handoff ticket:', (err as Error).message);
  }

  console.log(`🚨 [WhatChimp Handoff] Human agent alerted for ${from} (Ticket: ${ticket.id}). Reason: ${reason}`);
  return ticket;
}

export async function getHandoffQueue(): Promise<HandoffTicket[]> {
  try {
    const { data, error } = await supabase
      .from('whatsapp_handoff_tickets')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(fromHandoffRow);
  } catch (err) {
    console.warn('[WhatsApp] Failed to load handoff queue:', (err as Error).message);
    return [];
  }
}

// Matches e.g. "sale 1500", "sold R850 maize meal", "expense 300 stock",
// "spent R120 on paraffin" -- a leading verb, an optional "R"/":" and an
// amount, with everything after it kept as a free-text description.
const LEDGER_COMMAND_RE = /^(sale|sold|expense|spent|bought|purchased|purchase)\b\s*:?\s*r?\.?\s*([\d][\d,.]*)\s*(?:on\s+)?(.*)$/i;

export function parseLedgerCommand(message: string): { type: 'SALE' | 'EXPENSE'; amount: number; description: string } | null {
  const match = message.trim().match(LEDGER_COMMAND_RE);
  if (!match) return null;

  const verb = match[1].toLowerCase();
  const amount = Number(match[2].replace(/,/g, ''));
  if (!amount || amount <= 0) return null;

  return {
    type: verb === 'sale' || verb === 'sold' ? 'SALE' : 'EXPENSE',
    amount,
    description: match[3].trim()
  };
}

// Writes a real row to ledger_entries (same table backend/routes/business.js's
// POST /ledger writes to -- GET /ledger's syncFromSupabase() picks this up,
// so a sale/expense logged over WhatsApp shows up in the web Bookkeeping
// Module too) and awards the same trust-score bump that route grants,
// instead of just replying as if a real entry had been recorded.
async function recordLedgerEntry(
  businessId: string,
  type: 'SALE' | 'EXPENSE',
  amount: number,
  description: string
): Promise<{
  success: boolean;
  newTrustScore: number | null;
  trustPointsGained: number;
  // Raw TrustScoreEngine.addPoints() fields, passed through to
  // processWhatsAppMessage's own return value -- this file lives under
  // src/lib/ (bundled into the Vite browser build), so it can't import
  // backend/lib/trust-score-notifications.js (which pulls in Node-only
  // email/SMTP deps) to send trustScoreUpdate itself. The real send has
  // to happen at backend/routes/whatsapp.js's route layer instead, same
  // reasoning as backend/routes/trust/verification.js's verifyElement()
  // call sites.
  levelChanged?: boolean;
  previousScore?: number;
  overall?: number;
  level?: string;
}> {
  const trustPointsGained = Math.min(10, Math.ceil(Math.abs(amount) / 500));
  const entry = {
    id: `ledg-wa-${Date.now()}`,
    business_id: businessId,
    amount,
    type,
    description: description || (type === 'SALE' ? 'WhatsApp-logged sale' : 'WhatsApp-logged expense'),
    category: type === 'SALE' ? 'Sales' : 'General',
    payment_method: 'WHATSAPP',
    date: new Date().toISOString(),
    trust_points_gained: trustPointsGained
  };

  let persisted = false;
  try {
    const { error } = await supabase.from('ledger_entries').insert(entry);
    persisted = !error;
    if (error) console.warn('[WhatsApp] Failed to persist ledger entry:', error.message);
  } catch (err) {
    console.warn('[WhatsApp] Failed to persist ledger entry:', (err as Error).message);
  }

  // Fail closed: never claim trust points were awarded for an entry that
  // was never actually saved.
  if (!persisted) {
    return { success: false, newTrustScore: null, trustPointsGained };
  }

  let newTrustScore: number | null = null;
  let levelChanged: boolean | undefined;
  let previousScore: number | undefined;
  let level: string | undefined;
  try {
    const result = await trustScoreEngine.addPoints(
      businessId,
      'platformActivity',
      trustPointsGained,
      `${type === 'EXPENSE' ? 'Expense' : 'Sales'} ledger entry logged via WhatsApp: R${amount}`,
      { entryId: entry.id, amount }
    );
    newTrustScore = result.overall;
    levelChanged = result.levelChanged;
    previousScore = result.previousScore;
    level = result.level;
  } catch (err) {
    console.warn('[WhatsApp] Could not award trust points for WhatsApp ledger entry:', (err as Error).message);
  }

  return { success: true, newTrustScore, trustPointsGained, levelChanged, previousScore, overall: newTrustScore ?? undefined, level };
}

export function classifyIntent(message: string): 'trust_score' | 'funding' | 'passport' | 'certificate' | 'verify' | 'help' | 'handoff' | 'opt_out' | 'opt_in' | 'log_sale' | 'log_expense' | 'greeting' | 'unknown' {
  const parsedLedgerCommand = parseLedgerCommand(message);
  if (parsedLedgerCommand) {
    return parsedLedgerCommand.type === 'SALE' ? 'log_sale' : 'log_expense';
  }

  const text = message.trim().toLowerCase();

  if (text === 'stop' || text === 'unsubscribe' || text === 'optout' || text === 'cancel') {
    return 'opt_out';
  }

  if (text === 'unstop' || text === 'start' || text === 'subscribe' || text === 'join') {
    return 'opt_in';
  }

  if (['agent', 'human', 'representative', 'consultant', 'support', 'help desk', 'call me', 'talk to person', 'advisor'].some(w => text.includes(w))) {
    return 'handoff';
  }

  if (['billing', 'invoice', 'refund', 'unauthorized charge', 'debit order'].some(w => text.includes(w))) {
    return 'handoff';
  }

  if (text === '1' || text.includes('trust') || text.includes('score') || text.includes('points') || text.includes('rating')) {
    return 'trust_score';
  }

  if (text === '2' || text.includes('funding') || text.includes('loan') || text.includes('grant') || text.includes('sefa') || text.includes('finance')) {
    return 'funding';
  }

  if (text === '3' || text.includes('verify') || text.includes('verification') || text.includes('kyc') || text.includes('cipc') || text.includes('sars')) {
    return 'verify';
  }

  if (text === '4' || text.includes('passport') || text.includes('dna') || text.includes('qr') || text.includes('id badge')) {
    return 'passport';
  }

  if (text.includes('cert') || text.includes('certificate') || text.includes('bbbee') || text.includes('affidavit')) {
    return 'certificate';
  }

  if (['5', 'help', 'menu', 'commands', 'options', '?', 'hi', 'hello', 'molo', 'dumela'].includes(text)) {
    return 'help';
  }

  return 'unknown';
}

/**
 * Core business logic message processor for WhatChimp & N8N incoming webhooks
 */
export async function processWhatsAppMessage(from: string, message: string): Promise<{
  response: string;
  templateName?: string | null;
  variables?: string[];
  handoffAlert?: boolean;
  intent: string;
  // Set only by the log_sale/log_expense branch below, when a real
  // ledger-entry trust-score award actually crossed a tier boundary --
  // lets backend/routes/whatsapp.js (which has real email access) call
  // maybeSendTrustScoreUpdateEmail the same way backend/routes/trust/
  // verification.js's verifyElement() call sites do, since this module
  // itself can't import that Node-only backend/lib code.
  trustScoreUpdate?: { businessId: string; levelChanged?: boolean; previousScore?: number; overall?: number; level?: string };
  // Set only when this turn just submitted and auto-decided a real funding
  // application (the funding_confirm step's YES branch below) -- lets
  // backend/routes/whatsapp.js dispatch the same Make.com automation event
  // backend/routes/funding.js's web-based /apply + /review flow already
  // fires, regardless of which channel the application came in on.
  fundingDecision?: { applicationId: string; businessId: string; decision: string; reason: string; underwrittenRate: string };
}> {
  const normalizedPhone = from.replace(/[^0-9+]/g, '');

  // A funding application in progress for this phone takes every message
  // until it's answered or cancelled -- checked before classifyIntent so a
  // bare amount like "5000", or "cancel" meaning "cancel this application"
  // (not the global opt-out classifyIntent maps the literal word "cancel"
  // to below), is handled as the flow's own next step rather than being
  // misread as an unrelated command or, worse, unsubscribing the user
  // entirely from WhatsApp communications over a mid-application "cancel".
  const activeFundingSession = await getActiveFundingSession(normalizedPhone);
  if (activeFundingSession) {
    return await handleFundingApplicationStep(normalizedPhone, message, activeFundingSession);
  }

  const intent = classifyIntent(message);

  // 1. Opt-out check / action
  if (intent === 'opt_out') {
    await registerOptOut(normalizedPhone);
    return {
      response: 'You have been unsubscribed from SMME411 WhatsApp communications. You will no longer receive automated messages. Reply START at any time to re-subscribe.',
      intent
    };
  }

  if (intent === 'opt_in') {
    await removeOptOut(normalizedPhone);
    return {
      response: 'Welcome back to SMME411! 🎉 You have successfully re-subscribed. Type "help" to view your business tools menu.',
      intent
    };
  }

  if (await isOptedOut(normalizedPhone)) {
    return {
      response: 'You have previously opted out of SMME411 messages. Reply START to opt back in.',
      intent: 'opted_out'
    };
  }

  const business = await getBusinessByPhone(normalizedPhone);

  // If business does not exist yet, prompt onboarding
  if (!business) {
    await setUnknownCount(normalizedPhone, 0);
    return {
      response: `👋 *Welcome to SMME411!*
South Africa's Small Business Operating System.

We couldn't find an active business account linked to ${normalizedPhone}.

Register your enterprise in 2 minutes to unlock your Trust Score, SEFA micro-loans, and CIPC verification:
🔗 https://smme411.biz/onboarding

Already registered on the web or app? Add this WhatsApp number to your profile there to link your account.`,
      intent: 'unregistered'
    };
  }

  // Handle Intent Switching
  switch (intent) {
    case 'trust_score': {
      await setUnknownCount(normalizedPhone, 0);
      const score = await getTrustScore(business.id);
      return {
        response: `📊 *SMME411 Trust Score: ${score}/1000*\n\n` +
          `Enterprise: *${business.name}*\n` +
          `Stage: *${business.stage.toUpperCase()}*\n\n` +
          `💡 *How to improve your score:*\n` +
          `• Complete bi-weekly stock logging (+35 pts)\n` +
          `• Upload municipal trading permit (+50 pts)\n` +
          `• Validate eFiling Tax PIN (+80 pts)\n\n` +
          `View full algorithmic score breakdown: https://smme411.biz/passport/${business.id}`,
        intent
      };
    }

    case 'funding': {
      await setUnknownCount(normalizedPhone, 0);
      await startFundingSession(normalizedPhone);

      // A one-line real cash-flow teaser before asking for an amount --
      // never claims a trend/volatility figure the file itself reports as
      // null (summarizeCreditFile), and never blocks the flow if this read
      // fails (same best-effort posture as startFundingSession above).
      let creditFileLine = '';
      try {
        const creditFile = await buildAlternativeCreditFile(business.id);
        creditFileLine = `\n📊 ${summarizeCreditFile(creditFile)}\n`;
      } catch (e) {
        console.warn('[WhatsApp] funding credit-file teaser failed:', (e as Error).message);
      }

      return {
        response: `💰 *Apply for Funding — SMME411*\n\n` +
          `Enterprise: *${business.name}*\n` +
          `Current Trust Score: *${business.trustScore}/1000*\n` +
          creditFileLine +
          `\nHow much funding do you need? Reply with just a number, e.g. *5000* for R5,000 (between ${formatRand(MIN_FUNDING_AMOUNT)} and ${formatRand(MAX_FUNDING_AMOUNT)}).\n\n` +
          `Reply *CANCEL* at any time to stop.`,
        intent
      };
    }

    case 'passport': {
      await setUnknownCount(normalizedPhone, 0);
      return {
        response: `🛡️ *Digital Business Passport*\n\n` +
          `Enterprise: *${business.name}*\n` +
          `Passport ID: \`${business.id}\`\n\n` +
          `View public shareable verification passport:\n` +
          `🔗 https://smme411.biz/passport/${business.id}`,
        intent
      };
    }

    case 'log_sale':
    case 'log_expense': {
      await setUnknownCount(normalizedPhone, 0);
      const parsed = parseLedgerCommand(message)!;
      const result = await recordLedgerEntry(business.id, parsed.type, parsed.amount, parsed.description);
      const verb = parsed.type === 'SALE' ? 'Sale' : 'Expense';

      if (!result.success) {
        return {
          response: `⚠️ We couldn't save that ${verb.toLowerCase()} right now. Please try again shortly, or log it on the website: https://smme411.biz/dashboard`,
          intent
        };
      }

      return {
        response: `✅ *${verb} logged: R${parsed.amount.toLocaleString('en-ZA')}*${parsed.description ? `\n${parsed.description}` : ''}\n\n` +
          `Enterprise: *${business.name}*\n` +
          `Trust Score: *${result.newTrustScore ?? business.trustScore}/1000* (+${result.trustPointsGained} pts)\n\n` +
          `View your full ledger: https://smme411.biz/dashboard`,
        intent,
        trustScoreUpdate: {
          businessId: business.id,
          levelChanged: result.levelChanged,
          previousScore: result.previousScore,
          overall: result.overall,
          level: result.level
        }
      };
    }

    case 'certificate': {
      await setUnknownCount(normalizedPhone, 0);
      const cert = await getLatestCertificate(business.id);
      if (!cert) {
        return {
          response: `📜 *No Active Certificate Yet*\n\n` +
            `*${business.name}* hasn't been issued a digital certificate yet. Complete your compliance verification to qualify:\n` +
            `🔗 https://smme411.biz/verify`,
          intent
        };
      }
      return {
        response: `📜 *Latest SMME411 Certificate*\n\n` +
          `Certificate: *${cert.level}*\n` +
          `Issued: *${cert.date}*\n` +
          `Certificate Number: \`${cert.id}\`\n\n` +
          `Download official PDF with cryptographic QR signature:\n` +
          `🔗 https://smme411.biz/verify/certificate/${cert.id}`,
        intent
      };
    }

    case 'verify': {
      await setUnknownCount(normalizedPhone, 0);
      return {
        response: `✅ *Verification Progress: ${business.name}*\n\n` +
          `• CIPC Registration: ${business.cipcRegistered ? '✅ Verified' : '❌ Pending'}\n` +
          `• SARS Compliance PIN: ${business.sarsVerified ? '✅ Active' : '❌ Pending'}\n` +
          `• B-BBEE Status: ${business.bbbeeLevel}\n\n` +
          `Complete pending items to boost Trust Score:\n` +
          `🔗 https://smme411.biz/verification`,
        intent
      };
    }

    case 'handoff': {
      await setUnknownCount(normalizedPhone, 0);
      const ticket = await triggerAgentHandoff(normalizedPhone, `User requested human advisor: "${message}"`, business);
      return {
        response: `👨‍💼 *Live Advisor Alerted (Ticket #${ticket.id})*\n\n` +
          `A senior SMME411 business advisor has been assigned to your case.\n` +
          `Expected response time: *< 5 minutes*.\n\n` +
          `An advisor will reply directly in this WhatsApp thread. Thank you for your patience!`,
        handoffAlert: true,
        intent
      };
    }

    case 'help': {
      await setUnknownCount(normalizedPhone, 0);
      return {
        response: `📱 *SMME411 WhatsApp Assistant*
Hello ${business.owner} (${business.name})!

Reply with a number or keyword:
1️⃣ "trust" — View your Trust Score & audit
2️⃣ "funding" — Apply for funding, right here in WhatsApp
3️⃣ "verify" — Check compliance & CIPC/SARS status
4️⃣ "passport" — View your digital Business Passport
5️⃣ "certificate" — Download signed certificates
6️⃣ "agent" — Speak with a live human advisor
7️⃣ "help" — Show this menu

💰 *Bookkeeping:* just type "sale 500" or "expense 200 stock" any time to log a transaction to your ledger.

Type *STOP* at any time to opt out.`,
        intent
      };
    }

    default: {
      // Track consecutive unknown inputs for smart 2-strike human handoff rule
      const currentCount = (await getUnknownCount(normalizedPhone)) + 1;
      await setUnknownCount(normalizedPhone, currentCount);

      if (currentCount >= 2) {
        await setUnknownCount(normalizedPhone, 0);
        const ticket = await triggerAgentHandoff(normalizedPhone, `Automated 2-strike fallback trigger: "${message}"`, business);
        return {
          response: `🤖 I'm having trouble understanding your request. I've automatically routed you to a human business advisor (Ticket #${ticket.id}).\n\nAn agent will assist you shortly.`,
          handoffAlert: true,
          intent: 'auto_handoff'
        };
      }

      return {
        response: `I didn't quite catch that. 🤔\n\nType *"help"* to see available options or *"agent"* to speak with a human advisor.`,
        intent: 'unknown'
      };
    }
  }
}
