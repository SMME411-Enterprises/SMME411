// src/lib/whatsapp/whatchimp-client.ts - WhatChimp WhatsApp Cloud Client
import { WHATCHIMP_TEMPLATES } from './templates';
import { createServerSupabaseClient } from '../supabase/serverClient';

// This module is called both from the browser (the admin-only
// WhatChimpIntegrationDashboard, over an authenticated session) and from
// Node (the real incoming-webhook handler in backend/routes/whatsapp.js,
// via message-processor.ts). The real opt-out checks/writes MUST run with
// the service-role client server-side: supabase/migrations/475 tightened
// whatsapp_opt_outs' RLS policies to `TO authenticated` on the assumption
// that "the real server-side webhook path bypasses RLS entirely" via a
// service-role client -- but this file used to import the anon-only
// browser client from ../db/supabase, so that assumption didn't actually
// hold. On Node, createServerSupabaseClient() resolves SUPABASE_SERVICE_ROLE_KEY
// (bypassing RLS, as the migration intended); in the browser it falls back
// to the public anon key exactly like ../db/supabase did, so the admin
// dashboard's authenticated-session caller is unaffected.
const supabase = createServerSupabaseClient();

export interface WhatChimpMessageResponse {
  success: boolean;
  messageId?: string;
  simulated?: boolean;
  error?: string;
  details?: any;
  status: 'sent' | 'queued' | 'simulated' | 'failed' | 'opted_out';
}

export interface WhatChimpBroadcastResult {
  campaignName: string;
  totalRecipients: number;
  successful: number;
  failed: number;
  optedOutCount: number;
  results: Array<{ phone: string; status: string; messageId?: string }>;
}

// Opt-out registry backed by the whatsapp_opt_outs table (see
// supabase/migrations/401_whatsapp_opt_outs.sql) -- NOT localStorage. This
// module is called both from the browser (WhatChimpIntegrationDashboard)
// and from Node (the real incoming-webhook handler in
// backend/routes/whatsapp.js), and a localStorage-backed list is invisible
// to the server half of that, which is where opted-out numbers actually
// need to be enforced.
export async function getOptOutList(): Promise<string[]> {
  try {
    const { data, error } = await supabase.from('whatsapp_opt_outs').select('phone_number');
    if (error || !data) return [];
    return data.map((row: { phone_number: string }) => row.phone_number);
  } catch (err) {
    console.warn('[WhatChimp] Could not load opt-out list:', err);
    return [];
  }
}

export async function isOptedOut(phoneNumber: string): Promise<boolean> {
  const normalized = phoneNumber.replace(/[^0-9+]/g, '');
  try {
    const { data, error } = await supabase
      .from('whatsapp_opt_outs')
      .select('phone_number')
      .eq('phone_number', normalized)
      .maybeSingle();
    if (error) return false;
    return !!data;
  } catch (err) {
    console.warn('[WhatChimp] Could not check opt-out status:', err);
    return false;
  }
}

export async function registerOptOut(phoneNumber: string): Promise<void> {
  const normalized = phoneNumber.replace(/[^0-9+]/g, '');
  try {
    await supabase.from('whatsapp_opt_outs').upsert({ phone_number: normalized, opted_out_at: new Date().toISOString() });
    console.log(`[WhatChimp Opt-Out] ${normalized} added to blacklist.`);
  } catch (err) {
    console.warn('[WhatChimp] Could not save opt-out:', err);
  }
}

export async function removeOptOut(phoneNumber: string): Promise<void> {
  const normalized = phoneNumber.replace(/[^0-9+]/g, '');
  try {
    await supabase.from('whatsapp_opt_outs').delete().eq('phone_number', normalized);
  } catch (err) {
    console.warn('[WhatChimp] Could not remove opt-out:', err);
  }
}

/**
 * Sends an outgoing WhatsApp message via the WhatChimp API
 * Handles both session text messages (within 24h window) and Meta-approved template messages.
 */
export async function sendWhatsAppMessage(
  phoneNumber: string,
  message: string,
  templateName: string | null = null,
  variables: string[] = []
): Promise<WhatChimpMessageResponse> {
  const normalizedPhone = phoneNumber.replace(/[^0-9+]/g, '');

  // Respect POPIA / Meta STOP opt-out policy
  if (await isOptedOut(normalizedPhone)) {
    console.warn(`[WhatChimp] Message to ${normalizedPhone} blocked: recipient opted out.`);
    return {
      success: false,
      status: 'opted_out',
      error: 'Recipient has opted out of WhatsApp communications (STOP).'
    };
  }

  const apiUrl = (typeof process !== 'undefined' && process.env?.WHATCHIMP_API_URL) || 'https://api.whatchimp.com/v1';
  const apiKey = (typeof process !== 'undefined' && process.env?.WHATCHIMP_API_KEY) || '';
  const phoneNumberId = (typeof process !== 'undefined' && process.env?.WHATCHIMP_PHONE_NUMBER_ID) || '';

  // Build the payload
  const payload: Record<string, any> = {
    phone_number_id: phoneNumberId || 'RSA-SMME411-WHATCHIMP-01',
    to: normalizedPhone,
  };

  if (templateName) {
    // Send template message (for first contact or after 24h)
    const templateDef = WHATCHIMP_TEMPLATES[templateName];
    payload.type = 'template';
    payload.template = {
      name: templateName,
      language: { code: templateDef?.language || 'en' },
      components: variables.map((v, idx) => ({
        type: 'text',
        text: v,
        parameter_name: `{{${idx + 1}}}`
      })),
    };
  } else {
    // Send session message (within 24h window)
    payload.type = 'text';
    payload.text = { body: message };
  }

  // If live credentials exist, execute actual network request
  if (apiKey && apiKey !== 'your_whatchimp_api_key') {
    try {
      const response = await fetch(`${apiUrl}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000)
      });

      const responseData = await response.json().catch(() => ({}));
      
      if (response.ok) {
        console.log(`✅ [WhatChimp] WhatsApp message sent to ${normalizedPhone}:`, responseData);
        return {
          success: true,
          status: 'sent',
          messageId: responseData?.id || responseData?.message_id || `WCH-${Date.now()}`,
          details: responseData
        };
      } else {
        console.error('❌ [WhatChimp] API returned error:', responseData);
        return {
          success: false,
          status: 'failed',
          error: responseData?.message || responseData?.error || 'WhatChimp API error',
          details: responseData
        };
      }
    } catch (networkError: any) {
      console.error('❌ [WhatChimp] Network error connecting to WhatChimp:', networkError.message);
      // Live credentials were configured and a real send was attempted --
      // this is a genuine delivery failure, not a simulation, and must not
      // be reported as success (a caller checking `.success` would
      // otherwise believe an OTP/compliance message actually went out).
      return {
        success: false,
        status: 'failed',
        error: `Network error reaching WhatChimp: ${networkError.message}`
      };
    }
  }

  // Simulation Mode when API credentials are unset
  console.log(`[WhatChimp Simulated Outgoing] To: ${normalizedPhone} | Template: ${templateName || 'None'}`);
  console.log(`[WhatChimp Simulated Outgoing Payload]:`, JSON.stringify(payload, null, 2));

  return {
    success: true,
    status: 'simulated',
    simulated: true,
    messageId: `SIM-WCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    details: payload
  };
}

// A broadcast of a few hundred recipients used to await one WhatsApp send
// at a time -- a few hundred sequential provider round-trips inside one
// call, with no batching against WhatChimp/Meta's own rate limits either
// way. Runs up to `limit` sends concurrently instead, same fix as
// backend/routes/crm.js's campaign dispatch (which calls into
// sendWhatsAppMessage directly rather than through this broadcast
// helper, so each needed its own copy of this small utility).
async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * Dispatches a broadcast campaign using WhatChimp marketing/utility templates
 */
export async function sendBroadcastCampaign(
  campaignName: string,
  templateName: string,
  recipients: Array<{ phone: string; variables: string[] }>
): Promise<WhatChimpBroadcastResult> {
  let successful = 0;
  let failed = 0;
  let optedOutCount = 0;

  const results = await mapWithConcurrency(recipients, 5, async (r) => {
    if (await isOptedOut(r.phone)) {
      optedOutCount++;
      return { phone: r.phone, status: 'opted_out' };
    }

    try {
      const res = await sendWhatsAppMessage(r.phone, '', templateName, r.variables);
      if (res.success) {
        successful++;
        return { phone: r.phone, status: res.status, messageId: res.messageId };
      }
      failed++;
      return { phone: r.phone, status: 'failed' };
    } catch {
      failed++;
      return { phone: r.phone, status: 'error' };
    }
  });

  return {
    campaignName,
    totalRecipients: recipients.length,
    successful,
    failed,
    optedOutCount,
    results
  };
}
