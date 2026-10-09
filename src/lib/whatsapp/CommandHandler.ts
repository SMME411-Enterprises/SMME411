// src/lib/whatsapp/CommandHandler.ts

import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, TRUST_SCORE_MAX, clampTrustScore, getTrustTier, getNextTrustTier, pointsToNextTier, trustScorePercent } from '../score/trustScale';

export interface WhatsAppCommand {
  keyword: string;
  aliases: string[];
  handler: (userId: string, args: string) => Promise<string>;
  requiresAuth: boolean;
  rateLimit: number; // per minute
}

// Memory database persistent simulator to sync with local simulation
const memoryStorage = {
  salesTotal: 4200,
  recordedCount: 16,
  trustScore: TRUST_SCORE_BASELINE,
  streak: 7,
  optedIn: true,
  lastOTP: '',
  businesses: [
    { id: 'b-gugulethu-trader', name: "Gugulethu Spaza Traders", owner: "Thokozani Nkwanyana", trustScore: TRUST_SCORE_BASELINE, monthlyRevenue: 15000 }
  ]
};

// Points awarded for each sale logged over WhatsApp
const SALE_POINTS = 20;

// Simulated business log database helpers for real operations
export async function recordSale(userId: string, amount: number): Promise<void> {
  memoryStorage.salesTotal += amount;
  memoryStorage.recordedCount += 1;
  memoryStorage.trustScore = clampTrustScore(memoryStorage.trustScore + SALE_POINTS);
  
  try {
    // 1. Resolve business
    let businessId = 'b-gugulethu-trader';
    let currentTrustScore = TRUST_SCORE_BASELINE;
    let currentMonthlyRevenue = 15000;

    const { data: bizes } = await supabase.from('businesses').select('*');
    if (bizes && Array.isArray(bizes) && bizes.length > 0) {
      // Look for a business matching mapping, or default to the first one
      const matched = bizes.find((b: any) => b.id === userId || b.owner === userId) || bizes[0];
      businessId = matched.id;
      currentTrustScore = matched.trustScore || TRUST_SCORE_BASELINE;
      currentMonthlyRevenue = matched.monthlyRevenue || 15000;
    }

    const newTrustScore = clampTrustScore(currentTrustScore + SALE_POINTS);
    const newMonthlyRevenue = currentMonthlyRevenue + amount;

    // 2. Insert into sales table mock
    const newSale = {
      id: `sale-${Date.now()}`,
      item: 'Wholesale Grocery Pack',
      quantity: 1,
      price: amount,
      cost: amount * 0.8,
      time: new Date().toLocaleTimeString(),
      type: 'WhatsApp Dispatch',
      date: new Date().toISOString().split('T')[0]
    };
    await supabase.from('sales').insert(newSale);

    // 3. Update the business trustScore & monthlyRevenue
    await supabase.from('businesses').update({
      trustScore: newTrustScore,
      monthlyRevenue: newMonthlyRevenue
    }).eq('id', businessId);

    // Sync memoryStorage
    memoryStorage.salesTotal = newMonthlyRevenue;
    memoryStorage.recordedCount += 1;
    memoryStorage.trustScore = newTrustScore;

  } catch (e: any) {
    console.warn('Database operations failed in CommandHandler:', e?.message || e);
  }
}

export async function getScore(userId: string): Promise<number> {
  try {
    const { data: bizes } = await supabase.from('businesses').select('*');
    if (bizes && Array.isArray(bizes) && bizes.length > 0) {
      const matched = bizes.find((b: any) => b.id === userId || b.owner === userId) || bizes[0];
      return matched.trustScore || memoryStorage.trustScore;
    }
  } catch (e) {}
  return memoryStorage.trustScore;
}

const TIER_BADGES: Record<string, string> = {
  bronze: '🥉',
  silver: '🥈',
  gold: '🥇',
  platinum: '💎',
  diamond: '👑'
};

const TIER_RECOMMENDATIONS: Record<string, string> = {
  bronze: 'Log 4 unique sales transactions via WhatsApp or connect location GPS to establish trust credentials.',
  silver: 'Open an SME bank account or verify your business registration with CIPC to unlock micro-insurance.',
  gold: 'Link an active commercial SLA partnership or upload more inventory invoices to secure maximum ranking score.',
  platinum: 'Keep compliance current and add customer references to reach Diamond status.',
  diamond: 'Top score! You are fully pre-vetted for up to R500,000 in local institutional funding.'
};

export function getGrade(score: number): string {
  const tier = getTrustTier(score);
  return `${TIER_BADGES[tier.id]} ${tier.name} Tier`;
}

export function getNextMilestone(score: number): { points: number; tier: string; recommendation: string } {
  const current = getTrustTier(score);
  const next = getNextTrustTier(score);
  return {
    points: pointsToNextTier(score),
    tier: next ? `${next.name} Tier` : `${current.name} Tier`,
    recommendation: TIER_RECOMMENDATIONS[current.id]
  };
}

export async function findBestPool(product: string): Promise<any | null> {
  const normalized = product.toLowerCase();
  
  const samplePools: Record<string, any> = {
    'maize meal': { id: 'pool-101', product: 'Super White Maize Meal (10kg)', price: 95, discount: 15, remaining: 14 },
    'maize': { id: 'pool-101', product: 'Super White Maize Meal (10kg)', price: 95, discount: 15, remaining: 14 },
    'cooking oil': { id: 'pool-102', product: 'Sunfoil Cooking Oil (2L)', price: 42, discount: 12, remaining: 28 },
    'oil': { id: 'pool-102', product: 'Sunfoil Cooking Oil (2L)', price: 42, discount: 12, remaining: 28 },
    'sugar': { id: 'pool-103', product: 'Selati White Sugar (5kg)', price: 78, discount: 18, remaining: 9 },
    'rice': { id: 'pool-104', product: 'Tastic Parboiled Rice (10kg)', price: 110, discount: 10, remaining: 22 }
  };

  for (const [key, pool] of Object.entries(samplePools)) {
    if (normalized.includes(key)) {
      return pool;
    }
  }
  return null;
}

export async function checkFundingEligibility(userId: string): Promise<{
  eligible: boolean;
  missing: string[];
  maxAmount: number;
  score: number;
}> {
  const currentScore = await getScore(userId);
  const tier = getTrustTier(currentScore).id;
  const isEligible = tier !== 'bronze';
  
  return {
    eligible: isEligible,
    missing: isEligible ? [] : ['Active transaction ledger (needs Silver, score >= 600)', 'CIPC registration document'],
    maxAmount: tier === 'platinum' || tier === 'diamond' ? 150000 : tier === 'gold' ? 50000 : tier === 'silver' ? 15000 : 0,
    score: currentScore
  };
}

export async function getLowStock(userId: string): Promise<Array<{ name: string; stock: number; minLevel: number }>> {
  // Try to fetch live list from client storage to keep numbers aligned
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = localStorage.getItem('supabase_inventory');
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          return list
            .filter((item: any) => item.stock <= item.minStock)
            .map((item: any) => ({
              name: item.item,
              stock: item.stock,
              minLevel: item.minStock
            }));
        }
      }
    }
  } catch (e) {}

  return [
    { name: 'Maize Meal (10kg)', stock: 4, minLevel: 10 },
    { name: 'Sunfoil Cooking Oil (2L)', stock: 3, minLevel: 8 }
  ];
}

export async function findSuppliers(product: string): Promise<Array<{ id: string; name: string; price: number; rating: number; deliveryDays: number }>> {
  return [
    { id: 'sup-01', name: 'Metro Cash & Carry Gugulethu', price: 89, rating: 4.8, deliveryDays: 1 },
    { id: 'sup-02', name: 'Epping Wholesaler Co-op', price: 85, rating: 4.5, deliveryDays: 2 }
  ];
}

export async function createSupportTicket(userId: string, issue: string): Promise<string> {
  const ticketId = Math.floor(1000 + Math.random() * 9000).toString();
  return ticketId;
}

export const commands: WhatsAppCommand[] = [
  {
    keyword: 'sale',
    aliases: ['record', 'sales', 'add', '+'],
    handler: async (userId, amount) => {
      const saleAmount = parseFloat(amount.replace(/r\s?/gi, ''));
      if (isNaN(saleAmount)) return "❌ *INVALID AMOUNT FORM* \n\nPlease enter a valid number or currency context. \n💡 *Example:* `sale 1500` or `sale R1500`";
      
      await recordSale(userId, saleAmount);
      const score = await getScore(userId);
      const grade = getGrade(score);
      
      const stars = '⭐'.repeat(Math.max(1, ['bronze', 'silver', 'gold', 'platinum', 'diamond'].indexOf(getTrustTier(score).id) + 1));
      return `💸 *SMME411 TRANSACT BOOKKEEPING* 💸\n` +
             `-------------------------------------\n` +
             `✅ *Status:* Transaction Cleared Successfully\n` +
             `💰 *Sale Amount:* R ${saleAmount.toLocaleString()}\n` +
             `📊 *New Trust Score:* ${score}/${TRUST_SCORE_MAX} Pts [${grade}]\n` +
             `✨ *Reputation:* ${stars}\n` +
             `-------------------------------------\n` +
             `🎁 *Reward:* Earned +${SALE_POINTS} points on database ledger for active cashflow logging!`;
    },
    requiresAuth: true,
    rateLimit: 30
  },
  {
    keyword: 'order',
    aliases: ['buy', 'purchase', 'stock'],
    handler: async (userId, product) => {
      if (!product || product.trim().length === 0) {
        return "❌ *MISSING SPECIFICATION* \n\nPlease specify a bulk product item context. \n💡 *Example:* `order maize meal` or `order cooking oil`";
      }
      const pool = await findBestPool(product);
      if (!pool) {
        return `⚠️ *NO COOPERATIVE PURCHASE POOLS ACTIVE*\n` +
               `-------------------------------------\n` +
               `No active bulk cargo pools exist for *"${product}"* in this region yet.\n\n` +
               `💡 *Tip:* Reply with \`request ${product}\` to recruit 5 neighboring traders and initiate a shared logistical group-buying pack inside Gugulethu!`;
      }
      return `📦 *SMME411 CO-OP BULK POOL INQUIRY* 📦\n` +
             `-------------------------------------\n` +
             `🏷️ *Product SKU:* ${pool.product}\n` +
             `💵 *Wholesale Share Price:* R ${pool.price}\n` +
             `📉 *Cooperative Discount:* ${pool.discount}% OFF retail\n` +
             `👥 *Remaining Capacities:* ${pool.remaining} slots pending\n` +
             `-------------------------------------\n` +
             `💡 *Reply \`join ${pool.id}\`* to secure allocation space with 0% intermediate distributor markup or delivery overhead fees!`;
    },
    requiresAuth: true,
    rateLimit: 20
  },
  {
    keyword: 'score',
    aliases: ['trust', 'rating', 'status'],
    handler: async (userId) => {
      const score = await getScore(userId);
      const grade = getGrade(score);
      const nextMilestone = getNextMilestone(score);
      
      const barFilled = Math.min(10, Math.max(1, Math.round(trustScorePercent(score) / 10)));
      const progressBar = '▓'.repeat(barFilled) + '░'.repeat(10 - barFilled);
      
      return `🌟 *SMME411 TRUST SCORE REPORT* 🌟\n` +
             `-------------------------------------\n` +
             `🏆 *Reputation Level:* ${grade}\n` +
             `📈 *Ledger Integrity:* *${score}/${TRUST_SCORE_MAX} Points*\n` +
             `📊 *Verified Index:*  [${progressBar}]\n` +
             `-------------------------------------\n` +
             `🎯 *Next Milestone:* Acquire *${nextMilestone.points} pts* to bypass constraints and unlock higher-tier capital limits.\n\n` +
             `💡 *AI Recommendation:* ${nextMilestone.recommendation}`;
    },
    requiresAuth: true,
    rateLimit: 10
  },
  {
    keyword: 'funding',
    aliases: ['loan', 'finance', 'capital'],
    handler: async (userId) => {
      const eligibility = await checkFundingEligibility(userId);
      if (!eligibility.eligible) {
        return `🏦 *SMME411 INSTITUTIONAL CAPITAL CHECK* 🏦\n` +
               `-------------------------------------\n` +
               `❌ *Qualified Status:* PENDING COMPLIANCE LIMITS\n\n` +
               `⚠️ *Missing Requirements:* \n` +
               `• ${eligibility.missing.join('\n• ')}\n\n` +
               `💡 *Advisor Action:* Log at least 4 unique transaction statements on WhatsApp (or reach Silver, score >= 600) to unlock R15,000 in immediate micro-loans!`;
      }
      return `🏦 *SMME411 INSTITUTIONAL CAPITAL CHECK* 🏦\n` +
             `-------------------------------------\n` +
             `✅ *Qualified Status:* PRE-APPROVED CAPACITIES\n` +
             `💰 *Limit Allocation:* Up to *R ${eligibility.maxAmount.toLocaleString()} ZAR*\n` +
             `⚙️ *Risk Parameter score:* ${eligibility.score}/${TRUST_SCORE_MAX} (Safe Level)\n` +
             `-------------------------------------\n` +
             `💡 *Reply \`apply\`* to trigger an interactive 5-minute digital registration with our SEFA partners! Secured with Ozow verification checking.`;
    },
    requiresAuth: true,
    rateLimit: 10
  },
  {
    keyword: 'inventory',
    aliases: ['stock', 'products', 'items'],
    handler: async (userId) => {
      const lowStock = await getLowStock(userId);
      if (lowStock.length === 0) {
        return `📦 *SMME411 INVENTORY DASHBOARD* 📦\n` +
               `-------------------------------------\n` +
               `✅ *Overall Status:* HEALTHY LEVELS\n` +
               `All registered items of stock exceed minimum risk thresholds.\n\n` +
               `💡 *Tip:* Reply with \`order [item_name]\` to browse current neighborhood wholesale bulk orders.`;
      }
      return `⚠️ *SMME411 DEEP STOCK CRITICAL ALERT* ⚠️\n` +
             `-------------------------------------\n` +
             `The physical shop tracking system identifies standard items below the warning baseline:\n\n` +
             lowStock.map(item => `🚨 *${item.name}*: Only *${item.stock} left* (Safety min: ${item.minLevel})`).join('\n') + `\n` +
             `-------------------------------------\n` +
             `💡 _Tip: Reply \`order ${lowStock[0].name}\` instantly to match with adjacent wholesale pooling margins!_`;
    },
    requiresAuth: true,
    rateLimit: 20
  },
  {
    keyword: 'supplier',
    aliases: ['vendor', 'source', 'find'],
    handler: async (userId, product) => {
      if (!product || product.trim().length === 0) {
        return "❌ *MISSING SPECIFICATION* \n\nPlease specify a supplier product category. \n💡 *Example:* `supplier sugar` or `supplier maize`";
      }
      const suppliers = await findSuppliers(product);
      if (suppliers.length === 0) {
        return `🔍 *SMME411 REGIONAL SUPPLY CHAIN INQUIRY*\n` +
               `-------------------------------------\n` +
               `No primary bulk suppliers matching *"${product}"* are registered near your territory. \n\n` +
               `💡 *Tip:* Search for core necessities like \`sugar\` or \`maize meal\` to trigger geolocated lists.`;
      }
      return `🏪 *SMME411 GEOLOCATED CLEARING STORES* 🏪\n` +
             `-------------------------------------\n` +
             suppliers.map(s => `🏢 *${s.name}*\n📦 *Wholesale Quote:* R ${s.price}\n⭐ *Reputation:* ${s.rating}★\n🚚 *Fulfillment:* ${s.deliveryDays} day delivery`).join('\n\n') + `\n` +
             `-------------------------------------\n` +
             `💡 _Reply \`supplier ${suppliers[0].id}\` to submit your purchasing SLA options directly!_`;
    },
    requiresAuth: true,
    rateLimit: 15
  },
  {
    keyword: 'help',
    aliases: ['menu', 'commands', '?'],
    handler: async () => {
      return `📱 *SMME411 WHATSAPP OPERATIONAL OS* 📱\n` +
             `-------------------------------------\n` +
             `Use these exact text triggers to run your physical township business on 0% data bundles:\n\n` +
             `💰 *Record Sale:* \`sale [amount]\`\n` +
             `📦 *Check Bulk Pools:* \`order [product]\`\n` +
             `📊 *Check Trust Score:* \`score\`\n` +
             `🏦 *Check Funding Limits:* \`funding\`\n` +
             `📦 *Stock Audit Checks:* \`inventory\`\n` +
             `🏪 *Find Nearest Suppliers:* \`supplier [product]\`\n` +
             `❓ *Support Ticket Creation:* \`support [explain issue]\`\n` +
             `-------------------------------------\n` +
             `📞 *Coach Hotline:* Settle monthly subscription statements or speak to coach by replying with \`support help\`!`;
    },
    requiresAuth: false,
    rateLimit: 60
  },
  {
    keyword: 'support',
    aliases: ['help', 'agent', 'human'],
    handler: async (userId, issue) => {
      if (!issue || issue.trim().length === 0) {
        return "❌ *MISSING ISSUE DESCRIPTION* \n\nPlease describe the challenge you are facing. \n💡 *Example:* `support printing receipt slips fails`";
      }
      const ticketId = await createSupportTicket(userId, issue);
      return `🎫 *SMME411 FIELD TEAM COORDINATION* 🎫\n` +
             `-------------------------------------\n` +
             `✅ *Ticket ID Status:* ISSUED [Ref: #${ticketId}]\n` +
             `📍 *Issue Logged:* "${issue}"\n` +
             `🚨 *Action Dispatch:* Territory Zone Captain is assigned to your container region of Gugulethu.\n` +
             `-------------------------------------\n` +
             `💡 We will address this query in person within 2 hours. Reply \`support status\` at any time to track dispatch updates.`;
    },
    requiresAuth: true,
    rateLimit: 5
  }
];

export async function processWhatsAppCommand(from: string, incomingText: string): Promise<string> {
  const cleanBody = incomingText.trim();
  const [command, ...args] = cleanBody.toLowerCase().split(' ');
  const argsString = args.join(' ');
  
  // Find matching command based on keyword or aliases
  const cmd = commands.find(c => 
    c.keyword === command || c.aliases.includes(command)
  );
  
  if (!cmd) {
    return `❌ Unknown command: "${command}".\n\nType "*help*" to view the list of available WhatsApp operations.`;
  }
  
  try {
    return await cmd.handler(from, argsString);
  } catch (error: any) {
    console.error('WhatsApp Command failure:', error);
    return `❌ An error occurred processing command "${command}". Please try again.\nReply "*help*" for support.`;
  }
}
