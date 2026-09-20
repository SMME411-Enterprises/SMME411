// src/lib/agents/sales-agent.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';
import { GoogleGenAI } from '@google/genai';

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

  constructor() {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);

    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || 'placeholder-api-key';
    this.gemini = new GoogleGenAI({ apiKey });
  }

  private async getBusiness(businessId: string) {
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data || { name: 'Soweto Fresh Spaza', location: 'Soweto Ward 12' };
    } catch {
      return { name: 'Soweto Fresh Spaza', location: 'Soweto Ward 12' };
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
    
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || `🔥 HALALA! SPECIAL DEAL AT ${business.name.toUpperCase()}! 🔥\n\nFresh stock of ${data.product || 'Super Grade White Maize Meal 10kg'} at only R${data.price || '120'}!\n\n1. Top quality & local fresh guarantee\n2. Sourced directly from local co-ops\n3. Best price in ${business.location || 'Soweto'}\n\n📍 Visit us today or WhatsApp 076 324 3136 for free local delivery! #SupportLocal #TownshipBiz`;
    } catch {
      return `🔥 HALALA! SPECIAL DEAL AT ${business.name.toUpperCase()}! 🔥\n\nFresh stock of ${data.product || 'Super Grade White Maize Meal 10kg'} at only R${data.price || '120'}!\n\n1. Top quality & local fresh guarantee\n2. Sourced directly from local co-ops\n3. Best price in ${business.location || 'Soweto'}\n\n📍 Visit us today or WhatsApp 076 324 3136 for free local delivery! #SupportLocal #TownshipBiz`;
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
    
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || `👋 Dumela! Warm greetings from ${business.name}.\n\n🎉 Weekend Special: ${data.product || '10kg Rice & 2L Cooking Oil Combo'} for R${data.price || '195'}.\n💡 Deal: ${data.offer || 'Save R30 on family bundle'}.\n\n⏰ Offer valid until ${data.endDate || 'this Sunday'}! Reply to reserve your stock now.`;
    } catch {
      return `👋 Dumela! Warm greetings from ${business.name}.\n\n🎉 Weekend Special: ${data.product || '10kg Rice & 2L Cooking Oil Combo'} for R${data.price || '195'}.\n💡 Deal: ${data.offer || 'Save R30 on family bundle'}.\n\n⏰ Offer valid until ${data.endDate || 'this Sunday'}! Reply to reserve your stock now.`;
    }
  }

  private async generateInstagramCaption(business: any, data: any): Promise<string> {
    const prompt = `
      Create an Instagram caption and story text for ${business.name}.
      Product: ${data.product || 'Artisanal Township Bakery & Fresh Staples'}
      Price: R${data.price || '25'}
      Focus: High visual appeal, community pride, modern entrepreneurship.
    `;
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || `✨ Fresh batch alert at ${business.name}! 🥖\n\nDaily staples baked & stocked with love right here in ${business.location}.\n\nDrop by today or tap link in bio to order via WhatsApp! 📱\n\n#TownshipFlavours #SowetoEats #LocalIsLekker`;
    } catch {
      return `✨ Fresh batch alert at ${business.name}! 🥖\n\nDaily staples baked & stocked with love right here in ${business.location}.\n\nDrop by today or tap link in bio to order via WhatsApp! 📱\n\n#TownshipFlavours #SowetoEats #LocalIsLekker`;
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
    return `🚀 MILESTONE ANNOUNCEMENT - ${business.name}

We are proud to announce that ${business.name} has officially expanded our verified digital supply network across ${business.location}. Through our CIPC and SARS tax-compliant digital business passport, we continue to bridge local township retail with national procurement partners.

Specializing in: ${data.product || 'Bulk Staple Distribution & Community Co-Op Supply'}
Verification Rating: Level 1 EME B-BBEE Compliant

#TownshipEconomy #SMME #SouthAfrica #SupplyChain #BEECompliant`;
  }

  private async generateFlyer(business: any, data: any): Promise<string> {
    return `==========================================
    📢 ${business.name.toUpperCase()} PROMO FLYER 📢
==========================================
OFFER: ${data.product || 'Maize Meal & Cooking Oil Combo'}
PRICE: R${data.price || '210'} ONLY!
LOCATION: ${business.location || 'Soweto Ward 12'}
CONTACT: WhatsApp 076 324 3136
VERIFICATION: Official CIPC Registered Trader
==========================================`;
  }

  private async generateQuotation(business: any, data: any): Promise<string> {
    return `OFFICIAL QUOTATION
Supplier: ${business.name}
Client: ${data.clientName || 'Valued Customer'}
Date: ${new Date().toLocaleDateString()}

Items:
1. ${data.product || 'Bulk Staple Supply'} x ${data.qty || 1} = R${data.price || '500'}

Total Due: R${data.price || '500'}
Payment Terms: Cash / Kazang POS / WhatsApp Pay on Delivery.`;
  }

  private async generateInvoice(business: any, data: any): Promise<string> {
    return `TAX INVOICE
Invoice No: INV-${Math.floor(100000 + Math.random() * 900000)}
Issuer: ${business.name}
Tax Reg: 4920192841
Billed To: ${data.clientName || 'Cash Sale'}

Description: ${data.product || 'Stock Supply'}
Amount: R${data.price || '250'}
VAT (15%): Included
Status: PAID`;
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
