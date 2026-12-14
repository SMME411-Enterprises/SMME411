import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

async function generateFollowUp(contactName: string, businessName: string) {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (apiKey) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: `Generate a short (1-2 sentences) WhatsApp follow-up message from "${businessName}" to ${contactName}, a contact who previously showed interest in our services/products but has been inactive. Keep it extremely warm, professional, and locally relevant to South Africa.` }]
          }],
          systemInstruction: {
            parts: [{ text: "You are the Automated Outreach Agent for SMME411. Write a direct WhatsApp message. Do not use generic placeholders. Do not use quotes around the output." }]
          }
        }),
        signal: AbortSignal.timeout(15000)
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return text.trim();
        }
      }
    } catch (err) {
      console.warn("Failed to generate follow-up using Gemini, using fallback:", err);
    }
  }

  return `Molo! This is ${businessName} following up about your inquiry on SMME411. Let us know how we can support you today!`;
}

// Sends via the real Meta WhatsApp Cloud API, same pattern as
// daily-win-summary/payment-webhook. Previously this was a no-op stub
// (console.log + return true) that reported every send as successful --
// the caller then recorded a real "contacted" outcome for a message that
// was never sent. Fails closed: returns false (and the caller must not
// record success) whenever credentials are missing or the API call fails,
// instead of fabricating a delivered message.
async function sendWhatsApp(phoneNumber: string | null, message: string): Promise<boolean> {
  const whatsappPhoneId = Deno.env.get('WHATSAPP_PHONE_ID');
  const whatsappToken = Deno.env.get('WHATSAPP_TOKEN');

  if (!phoneNumber || !whatsappPhoneId || !whatsappToken) {
    console.log(`[WhatsApp Follow-Up] Skipped (missing phone or WhatsApp credentials) for ${phoneNumber}`);
    return false;
  }

  // Same POPIA/Meta STOP opt-out gate as src/lib/whatsapp/whatchimp-client.ts's
  // isOptedOut() -- this is a proactive, automated CRM outreach send via
  // the Meta Graph API directly, bypassing that module entirely, so it
  // must check the same whatsapp_opt_outs table itself.
  const normalized = phoneNumber.replace(/[^0-9+]/g, '');
  const { data: optOut, error: optOutError } = await supabase
    .from('whatsapp_opt_outs')
    .select('phone_number')
    .eq('phone_number', normalized)
    .maybeSingle();
  if (!optOutError && optOut) {
    console.log(`[WhatsApp Follow-Up] Skipped (recipient opted out via STOP) for ${phoneNumber}`);
    return false;
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${whatsappToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'text',
        text: { body: message }
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      console.error(`[WhatsApp Follow-Up] Send failed (${response.status}) for ${phoneNumber}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[WhatsApp Follow-Up] Send error for ${phoneNumber}:`, err);
    return false;
  }
}

const PAGE_SIZE = 1000;

// PostgREST silently caps an unbounded .select() at 1000 rows with no
// error -- paginate explicitly rather than quietly dropping every business
// or contact past the first page. Same fix as daily-win-summary/index.ts
// and backend/lib/monthly-performance-reports.js.
async function fetchAllPaginated(table: string, selectCols: string, applyFilters: (q: any) => any) {
  const rows: any[] = [];
  for (let page = 0; ; page++) {
    const from = page * PAGE_SIZE;
    const { data, error } = await applyFilters(supabase.from(table).select(selectCols))
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

// Flattens every (business, stale contact) pair that needs a follow-up and
// processes them in bounded-concurrency batches -- this used to await a
// Gemini call, a WhatsApp send, and two DB writes sequentially for every
// single contact across every business. At real scale (hundreds of
// businesses with multiple stale contacts each), that's many minutes of
// strictly serial network round-trips, risking this Edge Function's
// wall-clock execution limit killing the run mid-loop and silently
// skipping every contact after the cutoff with no resumption logic.
const CONCURRENCY = 20;

async function processContact(business: any, contact: any) {
  const followUp = await generateFollowUp(contact.name, business.name);
  const sent = await sendWhatsApp(contact.phone, followUp);

  // crm_interactions is the existing, already-wired audit log for
  // this CRM (see backend/routes/crm.js) -- used here instead of a
  // phantom follow_up_count column (the original code passed an
  // unawaited supabase.rpc('increment', ...) query builder object
  // straight into an update payload, which never actually invoked
  // the RPC -- no such RPC function exists in this project either).
  await supabase.from('crm_interactions').insert({
    business_id: business.id,
    contact_id: contact.id,
    contact_name: contact.name,
    type: 'automated_followup',
    summary: sent ? followUp : 'Automated follow-up skipped (no WhatsApp credentials configured or send failed).',
    outcome: sent ? 'sent' : 'skipped'
  });

  // Only record the contact as actually re-engaged if the message
  // really went out -- otherwise it stays stale and is retried on
  // the next cron run instead of silently being marked as handled.
  if (sent) {
    await supabase
      .from('crm_contacts')
      .update({ last_interaction_date: new Date().toISOString() })
      .eq('id', contact.id);
  }
}

Deno.serve(async (_req) => {
  try {
    // This is a batch cron job (see backend/cron/activate-cron-jobs.sh,
    // every 4 hours) covering every business, not a single caller-supplied
    // businessId -- it used to require `{ businessId } = await req.json()`
    // and crash on every real cron invocation (the script never sent one).
    const businesses = await fetchAllPaginated('businesses', 'id, name, updated_at', (q) =>
      q.eq('status', 'active')
    );

    const pairs: Array<{ business: any; contact: any }> = [];
    for (const business of businesses) {
      // The original code queried a table called `interactions` with
      // columns (status, phone_number, last_interaction, follow_up_count)
      // that do not exist anywhere in this repo's schema -- the only
      // reference to that table in the whole codebase was this file, so
      // this function could never have worked even with a valid
      // businessId. Repointed to crm_contacts (supabase/migrations/403_
      // crm_schema.sql), the real, already-populated CRM contact store:
      // warm-but-inactive leads are contacts in an early, non-terminal
      // stage whose last_interaction_date is stale.
      let staleContacts: any[];
      try {
        staleContacts = await fetchAllPaginated('crm_contacts', 'id, name, phone', (q) =>
          q.eq('business_id', business.id)
            .in('stage', ['lead', 'contacted', 'nurturing'])
            .is('deleted_at', null)
            .lt('last_interaction_date', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        );
      } catch (contactsError) {
        console.error(`[Follow-Up Engine] Failed to load stale contacts for business ${business.id}:`, contactsError);
        continue;
      }

      for (const contact of staleContacts) {
        pairs.push({ business, contact });
      }
    }

    let totalProcessed = 0;
    for (let i = 0; i < pairs.length; i += CONCURRENCY) {
      const batch = pairs.slice(i, i + CONCURRENCY);
      await Promise.all(batch.map(({ business, contact }) =>
        processContact(business, contact).catch((err) =>
          console.error(`[Follow-Up Engine] Failed to process contact ${contact.id} for business ${business.id}:`, err)
        )
      ));
      totalProcessed += batch.length;
    }

    return new Response(JSON.stringify({
      success: true,
      processed: totalProcessed
    }), {
      headers: { "Content-Type": "application/json" }
    })
  } catch (err: any) {
    console.error("Error running followup engine:", err);
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
})
