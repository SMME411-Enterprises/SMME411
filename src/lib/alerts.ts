// src/lib/alerts.ts
import { logError } from './logger';

async function createSupportTicket(ticket: { title: string; priority: string; data: any }) {
  console.log('[AlertSystem] Support ticket logged:', ticket);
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
    
    // Send SMS to on-call
    if ((level === 'critical' || level === 'high') && typeof process !== 'undefined' && process.env.ON_CALL_PHONE && process.env.TWILIO_PHONE) {
      try {
        await fetch('https://api.twilio.com/2010-04-01/Accounts/.../Messages.json', {
          method: 'POST',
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
