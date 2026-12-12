// src/lib/alerts.ts
import { logError } from './logger';
import { supabase } from './db/supabase';

// This used to be only a console.log -- not a real ticketing system, and
// no ticketing integration exists anywhere in this codebase to call
// instead. If SLACK_WEBHOOK_URL/Twilio env vars weren't configured, a
// 'critical' or 'high' alert's only trace was a console log line nobody
// was watching -- it never reached a human or even a durable record.
// Persisting to system_alerts (467_system_alerts.sql) makes every alert a
// real, durable row an admin can see regardless of whether Slack/SMS are
// configured. Uses the same isomorphic src/lib/db/supabase client
// CertificateEngine.ts already relies on for "works from server or
// browser code alike" -- AlertSystem.sendAlert is called from both.
async function createSupportTicket(ticket: { title: string; priority: string; data: any }) {
  console.log('[AlertSystem] Support ticket logged:', ticket);
  try {
    const { error } = await supabase.from('system_alerts').insert({
      level: ticket.priority,
      title: ticket.title,
      data: ticket.data || {}
    });
    if (error) {
      console.error('[AlertSystem] Could not persist support ticket to system_alerts:', error.message);
    }
  } catch (err: any) {
    console.error('[AlertSystem] Could not persist support ticket to system_alerts:', err.message);
  }
}

export class AlertSystem {
  
  async sendAlert(level: 'critical' | 'high' | 'medium' | 'low', message: string, data?: any) {
    // Log to monitoring
    logError(new Error(message), { level, data });
    
    // Send to Slack (critical channel)
    if (level === 'critical' && typeof process !== 'undefined' && process.env.SLACK_WEBHOOK_URL) {
      try {
        await fetch(process.env.SLACK_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `🚨 CRITICAL ALERT: ${message}`,
            attachments: [{ text: JSON.stringify(data, null, 2) }]
          })
        });
      } catch (e) {
        console.error('[AlertSystem] Failed to dispatch Slack webhook', e);
      }
    }
    
    // Send SMS to on-call. The literal "..." Account SID placeholder here
    // used to make this request 404 on every single call it ever made --
    // TWILIO_ACCOUNT_SID was never read at all, and there was no auth
    // header either (Twilio requires HTTP Basic Auth with the account SID
    // and auth token), so this silently failed even when someone did set
    // ON_CALL_PHONE/TWILIO_PHONE.
    if (
      (level === 'critical' || level === 'high') &&
      typeof process !== 'undefined' &&
      process.env.ON_CALL_PHONE &&
      process.env.TWILIO_PHONE &&
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN
    ) {
      try {
        const accountSid = process.env.TWILIO_ACCOUNT_SID;
        await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: 'Basic ' + Buffer.from(`${accountSid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64'),
          },
          body: new URLSearchParams({
            To: process.env.ON_CALL_PHONE,
            From: process.env.TWILIO_PHONE,
            Body: `SMME411 Alert: ${message}`,
          })
        });
      } catch (e) {
        console.error('[AlertSystem] Failed to dispatch Twilio SMS', e);
      }
    }
    
    // Create ticket in support system
    if (level === 'critical' || level === 'high' || level === 'medium') {
      await createSupportTicket({ title: message, priority: level, data });
    }
  }
}
