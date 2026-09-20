// src/lib/whatsapp/message-processor.ts - SMME411 WhatsApp Business Logic & Intent Processor
import { registerOptOut, removeOptOut, isOptedOut } from './whatchimp-client';

export interface BusinessRecord {
  id: string;
  name: string;
  owner: string;
  phone: string;
  industry: string;
  trustScore: number;
  stage: 'informal' | 'formalizing' | 'established' | 'expansion';
  monthlyRevenue: number;
  cipcRegistered: boolean;
  sarsVerified: boolean;
  bbbeeLevel: string;
  spatialPermit: boolean;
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

// In-memory runtime cache for demonstration / offline fallback
const IN_MEMORY_BUSINESSES: Record<string, BusinessRecord> = {
  '+27768883000': {
    id: 'BIZ-SOWETO-001',
    name: 'Zulu Kasi Spaza',
    owner: 'Sipho Zulu',
    phone: '+27768883000',
    industry: 'Retail & FMCG',
    trustScore: 785,
    stage: 'formalizing',
    monthlyRevenue: 28500,
    cipcRegistered: true,
    sarsVerified: true,
    bbbeeLevel: 'Level 1 B-BBEE',
    spatialPermit: true
  },
  '+27821234567': {
    id: 'BIZ-GUGU-002',
    name: 'Gugulethu Fresh Produce',
    owner: 'Nandi Mokoena',
    phone: '+27821234567',
    industry: 'Agri & Food Services',
    trustScore: 620,
    stage: 'informal',
    monthlyRevenue: 14200,
    cipcRegistered: false,
    sarsVerified: false,
    bbbeeLevel: 'Level 1 B-BBEE',
    spatialPermit: true
  }
};

const HANDOFF_TICKETS: HandoffTicket[] = [];
const UNKNOWN_COUNT_MAP: Record<string, number> = {};

export async function getBusinessByPhone(from: string): Promise<BusinessRecord | null> {
  const normalized = from.replace(/[^0-9+]/g, '');
  
  if (IN_MEMORY_BUSINESSES[normalized]) {
    return IN_MEMORY_BUSINESSES[normalized];
  }

  // Also check without leading plus
  const withoutPlus = normalized.replace(/^\+/, '');
  for (const [key, biz] of Object.entries(IN_MEMORY_BUSINESSES)) {
    if (key.replace(/^\+/, '') === withoutPlus) {
      return biz;
    }
  }

  return null;
}

export async function getTrustScore(businessId: string): Promise<number> {
  const biz = Object.values(IN_MEMORY_BUSINESSES).find(b => b.id === businessId);
  return biz ? biz.trustScore : 650;
}

export async function checkFundingEligibility(businessId: string): Promise<{ eligible: boolean; maxAmount: number; requirements: string[] }> {
  const biz = Object.values(IN_MEMORY_BUSINESSES).find(b => b.id === businessId);
  if (!biz) {
    return { eligible: false, maxAmount: 0, requirements: ['Business registration', 'Bank statement verification'] };
  }

  const eligible = biz.trustScore >= 700 && biz.monthlyRevenue >= 15000;
  const maxAmount = eligible ? Math.min(100000, Math.round(biz.monthlyRevenue * 2.5)) : 0;
  const requirements: string[] = [];
  
  if (!biz.cipcRegistered) requirements.push('Complete CIPC Registration (+100 Trust Score)');
  if (!biz.sarsVerified) requirements.push('Obtain SARS Tax Compliance PIN (+80 Trust Score)');
  if (biz.trustScore < 700) requirements.push(`Increase Trust Score by ${700 - biz.trustScore} points`);

  return { eligible, maxAmount, requirements };
}

export async function getLatestCertificate(businessId: string): Promise<{ id: string; level: string; date: string } | null> {
  return {
    id: `CERT-${businessId.slice(-6)}-2026`,
    level: 'Verified Gold Tier (B-BBEE Level 1 Compliant)',
    date: '2026-08-01'
  };
}

export function triggerAgentHandoff(from: string, reason: string, businessData?: any): HandoffTicket {
  const ticket: HandoffTicket = {
    id: `HD-${Date.now().toString().slice(-6)}`,
    from,
    businessName: businessData?.name || 'Unregistered Entrepreneur',
    reason,
    timestamp: new Date().toISOString(),
    status: 'PENDING_AGENT',
    priority: reason.toLowerCase().includes('billing') ? 'URGENT' : 'HIGH'
  };

  HANDOFF_TICKETS.unshift(ticket);
  console.log(`🚨 [WhatChimp Handoff] Human agent alerted for ${from} (Ticket: ${ticket.id}). Reason: ${reason}`);
  return ticket;
}

export function getHandoffQueue(): HandoffTicket[] {
  return [...HANDOFF_TICKETS];
}

export function classifyIntent(message: string): 'trust_score' | 'funding' | 'passport' | 'certificate' | 'verify' | 'help' | 'handoff' | 'opt_out' | 'opt_in' | 'greeting' | 'unknown' {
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
}> {
  const normalizedPhone = from.replace(/[^0-9+]/g, '');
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
    UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
    return {
      response: `👋 *Welcome to SMME411!*
South Africa's Small Business Operating System.

We couldn't find an active business account linked to ${normalizedPhone}.

Register your enterprise in 2 minutes to unlock your Trust Score, SEFA micro-loans, and CIPC verification:
🔗 https://smme411.biz/onboarding

Already registered? Reply with your *Registered Business Name* to link your account.`,
      intent: 'unregistered'
    };
  }

  // Handle Intent Switching
  switch (intent) {
    case 'trust_score': {
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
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
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
      const funding = await checkFundingEligibility(business.id);
      if (funding.eligible) {
        return {
          response: `🎉 *You Qualify for SMME411 Fast-Track Funding!*\n\n` +
            `Pre-Approved Limit: *R${funding.maxAmount.toLocaleString()}*\n` +
            `Facility: *SEFA Micro-Credit & Working Capital*\n\n` +
            `Apply now with one-click verification:\n` +
            `🔗 https://smme411.biz/funding?ref=whatsapp`,
          intent
        };
      } else {
        const reqList = funding.requirements.map(r => `• ${r}`).join('\n');
        return {
          response: `📋 *Funding Readiness Audit*\n\n` +
            `Your business *${business.name}* is currently at *${business.trustScore}/1000 Trust Score*.\n\n` +
            `To unlock pre-approved micro-loans (up to R50,000):\n${reqList}\n\n` +
            `Complete steps at: https://smme411.biz/verify`,
          intent
        };
      }
    }

    case 'passport': {
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
      return {
        response: `🛡️ *Digital Business Passport Verified*\n\n` +
          `Enterprise: *${business.name}*\n` +
          `Passport ID: \`${business.id}\`\n` +
          `Verification Status: *ACTIVE*\n\n` +
          `View public shareable verification passport:\n` +
          `🔗 https://smme411.biz/passport/${business.id}`,
        intent
      };
    }

    case 'certificate': {
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
      const cert = await getLatestCertificate(business.id);
      return {
        response: `📜 *Latest SMME411 Certificate*\n\n` +
          `Certificate: *${cert?.level}*\n` +
          `Issued: *${cert?.date}*\n` +
          `Certificate Number: \`${cert?.id}\`\n\n` +
          `Download official PDF with cryptographic QR signature:\n` +
          `🔗 https://smme411.biz/verify/certificate/${cert?.id}`,
        intent
      };
    }

    case 'verify': {
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
      return {
        response: `✅ *Verification Progress: ${business.name}*\n\n` +
          `• CIPC Registration: ${business.cipcRegistered ? '✅ Verified' : '❌ Pending'}\n` +
          `• SARS Compliance PIN: ${business.sarsVerified ? '✅ Active' : '❌ Pending'}\n` +
          `• Municipal Spatial Permit: ${business.spatialPermit ? '✅ Logged' : '❌ Pending'}\n` +
          `• B-BBEE Affidavit: ✅ ${business.bbbeeLevel}\n\n` +
          `Complete pending items to boost Trust Score:\n` +
          `🔗 https://smme411.biz/verification`,
        intent
      };
    }

    case 'handoff': {
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
      const ticket = triggerAgentHandoff(normalizedPhone, `User requested human advisor: "${message}"`, business);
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
      UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
      return {
        response: `📱 *SMME411 WhatsApp Assistant*
Hello ${business.owner} (${business.name})!

Reply with a number or keyword:
1️⃣ "trust" — View your Trust Score & audit
2️⃣ "funding" — Check funding & loan readiness
3️⃣ "verify" — Check compliance & CIPC/SARS status
4️⃣ "passport" — View your digital Business Passport
5️⃣ "certificate" — Download signed certificates
6️⃣ "agent" — Speak with a live human advisor
7️⃣ "help" — Show this menu

Type *STOP* at any time to opt out.`,
        intent
      };
    }

    default: {
      // Track consecutive unknown inputs for smart 2-strike human handoff rule
      const currentCount = (UNKNOWN_COUNT_MAP[normalizedPhone] || 0) + 1;
      UNKNOWN_COUNT_MAP[normalizedPhone] = currentCount;

      if (currentCount >= 2) {
        UNKNOWN_COUNT_MAP[normalizedPhone] = 0;
        const ticket = triggerAgentHandoff(normalizedPhone, `Automated 2-strike fallback trigger: "${message}"`, business);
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
