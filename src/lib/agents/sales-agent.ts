// src/lib/agents/sales-agent.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { GoogleGenAI } from '@google/genai';

// Deterministic 6-digit invoice number derived from the real inputs that
// identify this invoice -- generateInvoice() previously picked a fresh
// random 6-digit number on every call, so regenerating the exact same
// invoice (same business, client, product, price) twice produced two
// different, non-reconcilable invoice numbers with no DB-backed sequence
// behind either. Hashing the real inputs instead means the same invoice
// always gets the same number, while a genuinely different invoice
// (different client/product/price) gets a different one -- no new
// persistence or DB write needed for what's an on-demand text preview,
// never a real invoicing record.
function stableInvoiceNumber(...parts: Array<string | number | undefined>): string {
  const input = parts.map((p) => String(p ?? '')).join('|');
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return String(100000 + (hash % 900000));
}

export interface MarketingCampaign {
  headline: string;
  body: string;
  callToAction: string;
  hashtags: string[];
  suggestedSchedule: string;
  targetAudience: string;
}

export class SalesAgent {
  private supabase: any;
  private gemini: any;
  private hasApiKey: boolean;
  // Prepended to template fallback copy below so it's never mistaken for
  // real AI output -- generateFacebookPost/WhatsAppPromotion/
  // InstagramCaption used to return this same canned text, unlabeled,
  // whenever Gemini failed or returned empty, indistinguishable from a
  // real generated post.
  private readonly fallbackLabel = '⚠️ [Template — live AI generation unavailable]\n\n';

  constructor() {
    this.supabase = createServerSupabaseClient();

    // VITE_GEMINI_API_KEY used to be accepted here as a fallback -- this
    // class only ever runs server-side today, but Vite statically inlines
    // any VITE_-prefixed env var into the public client bundle the moment
    // any client code path imports a module that references it, so that
    // fallback was a live secret-leak footgun waiting for someone to set
    // the var thinking it fed a frontend widget.
    const apiKey = process.env.GEMINI_API_KEY;
    this.hasApiKey = !!apiKey;
    this.gemini = new GoogleGenAI({ apiKey: apiKey || 'placeholder-api-key' });
  }

  private async getBusiness(businessId: string) {
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data || { name: 'Your Business', location: 'your area' };
    } catch {
      return { name: 'Your Business', location: 'your area' };
    }
  }

  // Generate sales & marketing content across platforms
  async generateSalesContent(businessId: string, type: string, data: any): Promise<string> {
    const business = await this.getBusiness(businessId);
    
    switch (type) {
      case 'facebook_post':
        return this.generateFacebookPost(business, data);
      case 'whatsapp_promotion':
        return this.generateWhatsAppPromotion(business, data);
      case 'instagram_caption':
        return this.generateInstagramCaption(business, data);
      case 'tiktok_script':
        return this.generateTikTokScript(business, data);
      case 'linkedin_announcement':
        return this.generateLinkedInAnnouncement(business, data);
      case 'flyer':
        return this.generateFlyer(business, data);
      case 'quotation':
        return this.generateQuotation(business, data);
      case 'invoice':
        return this.generateInvoice(business, data);
      case 'product_description':
        return this.generateProductDescription(business, data);
      case 'price_recommendation':
        return this.generatePriceRecommendation(business, data);
      default:
        return this.generateFacebookPost(business, data);
    }
  }

  private async generateFacebookPost(business: any, data: any): Promise<string> {
    const prompt = `
      Create a high-converting Facebook post for ${business.name}.
      Product: ${data.product || 'Super Grade White Maize Meal 10kg'}
      Price: R${data.price || '120'}
      Audience: ${business.location || 'Soweto'} community residents and families
      Tone: Vibrant, friendly, authentic South African township vibe with emojis
      
      Requirements:
      - Catchy headline featuring South African township slang (e.g., Dumela, Sharp, Halala!)
      - 3 compelling benefits (quality, freshness, savings)
      - Call to action with location & WhatsApp ordering details
      - Popular SA hashtags (#SowetoSpaza #TownshipEconomy #SupportLocal)
    `;
    
    const fallback = () => `${this.fallbackLabel}🔥 HALALA! SPECIAL DEAL AT ${business.name.toUpperCase()}! 🔥\n\nFresh stock of ${data.product || 'Super Grade White Maize Meal 10kg'} at only R${data.price || '120'}!\n\n1. Top quality & local fresh guarantee\n2. Sourced directly from local co-ops\n3. Best price in ${business.location || 'Soweto'}\n\n📍 Visit us today or WhatsApp 076 324 3136 for free local delivery! #SupportLocal #TownshipBiz`;
    if (!this.hasApiKey) return fallback();
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || fallback();
    } catch {
      return fallback();
    }
  }

  private async generateWhatsAppPromotion(business: any, data: any): Promise<string> {
    const prompt = `
      Create a personal WhatsApp broadcast message for ${business.name}.
      Product: ${data.product || '10kg Rice & 2L Cooking Oil Combo'}
      Price: R${data.price || '195'}
      Offer: ${data.offer || 'Save R30 on family staple bundle'}
      End date: ${data.endDate || 'Sunday evening'}
      
      Keep it personal, punchy, and urgent with South African warmth and clear action steps.
    `;
    
    const fallback = () => `${this.fallbackLabel}👋 Dumela! Warm greetings from ${business.name}.\n\n🎉 Weekend Special: ${data.product || '10kg Rice & 2L Cooking Oil Combo'} for R${data.price || '195'}.\n💡 Deal: ${data.offer || 'Save R30 on family bundle'}.\n\n⏰ Offer valid until ${data.endDate || 'this Sunday'}! Reply to reserve your stock now.`;
    if (!this.hasApiKey) return fallback();
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || fallback();
    } catch {
      return fallback();
    }
  }

  private async generateInstagramCaption(business: any, data: any): Promise<string> {
    const prompt = `
      Create an Instagram caption and story text for ${business.name}.
      Product: ${data.product || 'Artisanal Township Bakery & Fresh Staples'}
      Price: R${data.price || '25'}
      Focus: High visual appeal, community pride, modern entrepreneurship.
    `;
    const fallback = () => `${this.fallbackLabel}✨ Fresh batch alert at ${business.name}! 🥖\n\nDaily staples baked & stocked with love right here in ${business.location}.\n\nDrop by today or tap link in bio to order via WhatsApp! 📱\n\n#TownshipFlavours #SowetoEats #LocalIsLekker`;
    if (!this.hasApiKey) return fallback();
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || fallback();
    } catch {
      return fallback();
    }
  }

  private async generateTikTokScript(business: any, data: any): Promise<string> {
    return `🎬 TIKTOK SHORT VIDEO SCRIPT FOR ${business.name.toUpperCase()}
---------------------------------------------------
[00:00 - 00:03] HOOK: (POV holding fresh bread or maize stock) "Stop scrolling if you live in ${business.location}!"
[00:03 - 00:08] VALUE: "We just received direct co-op stock of ${data.product || 'Super White Maize Meal'} at wholesale prices."
[00:08 - 00:12] OFFER: "Only R${data.price || '120'} instead of R145 retail!"
[00:12 - 00:15] CTA: "Tap the WhatsApp link in our bio to grab yours before stock runs out!"`;
  }

  private async generateLinkedInAnnouncement(business: any, data: any): Promise<string> {
    // Only claim CIPC/SARS compliance when the business is actually
    // verified -- this used to print "Through our CIPC and SARS
    // tax-compliant digital business passport" and "Level 1 EME B-BBEE
    // Compliant" unconditionally, which is a false public compliance
    // claim for any business that isn't actually verified.
    const compliant = business.cipc_active && business.sars_active;
    const verificationLine = compliant
      ? 'We operate through our verified CIPC-registered, SARS tax-compliant digital business passport.'
      : 'We are building out our verified digital business passport.';
    return `🚀 MILESTONE ANNOUNCEMENT - ${business.name}

We are proud to announce that ${business.name} has officially expanded our supply network across ${business.location}. ${verificationLine} We continue to bridge local township retail with national procurement partners.

Specializing in: ${data.product || 'Bulk Staple Distribution & Community Co-Op Supply'}

#TownshipEconomy #SMME #SouthAfrica #SupplyChain`;
  }

  private async generateFlyer(business: any, data: any): Promise<string> {
    // Only print "Official CIPC Registered Trader" when the business is
    // actually cipc_active -- this used to claim it unconditionally on
    // every flyer regardless of real verification status.
    const verificationLine = business.cipc_active ? 'VERIFICATION: Official CIPC Registered Trader\n' : '';
    return `==========================================
    📢 ${business.name.toUpperCase()} PROMO FLYER 📢
==========================================
OFFER: ${data.product || 'Maize Meal & Cooking Oil Combo'}
PRICE: R${data.price || '210'} ONLY!
LOCATION: ${business.location || 'Soweto Ward 12'}
CONTACT: WhatsApp 076 324 3136
${verificationLine}==========================================`;
  }

  private async generateQuotation(business: any, data: any): Promise<string> {
    return `OFFICIAL QUOTATION
Supplier: ${business.name}
Client: ${data.clientName || 'Valued Customer'}
Date: ${new Date().toLocaleDateString()}

Items:
1. ${data.product || 'Bulk Staple Supply'} x ${data.qty || 1} = R${data.price || '500'}

Total Due: R${data.price || '500'}
Payment Terms: Cash / Card Machine / WhatsApp Pay on Delivery.`;
  }

  private async generateInvoice(business: any, data: any): Promise<string> {
    // No fabricated tax registration number -- this used to print the
    // identical fake "4920192841" on every invoice for every business
    // regardless of their real SARS status, which is a legally meaningful
    // false statement on a document titled "TAX INVOICE". Also no longer
    // unconditionally claims "Status: PAID" for an invoice being
    // generated (typically before payment is received) unless the caller
    // says so.
    const taxRegLine = business.sars_active && business.sars_number ? `Tax Reg: ${business.sars_number}\n` : '';
    return `TAX INVOICE
Invoice No: INV-${stableInvoiceNumber(business.id, data.clientName, data.product, data.price)}
Issuer: ${business.name}
${taxRegLine}Billed To: ${data.clientName || 'Cash Sale'}

Description: ${data.product || 'Stock Supply'}
Amount: R${data.price || '250'}
VAT (15%): Included
Status: ${data.paid ? 'PAID' : 'UNPAID'}`;
  }

  private async generateProductDescription(business: any, data: any): Promise<string> {
    return `${data.product || 'Premium Maize Meal'} distributed by ${business.name}. High quality, finely milled, nutrient enriched, ideal for family meals across South Africa.`;
  }

  private async generatePriceRecommendation(business: any, data: any): Promise<string> {
    const cost = parseFloat(data.cost || '100');
    const recommendedPrice = (cost * 1.25).toFixed(2);
    return `Recommended retail price for ${data.product || 'Item'} (Cost R${cost}): R${recommendedPrice} (25% gross margin recommendation).`;
  }
}
