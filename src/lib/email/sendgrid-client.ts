// src/lib/email/sendgrid-client.ts
import sgMail from '@sendgrid/mail';
import { getSafeEnv } from '../env/safeEnv';

export class SendGridClient {
  private apiKey: string;
  private isSimulated: boolean = true;
  
  constructor() {
    // Try to retrieve standard workspace environment key
    this.apiKey = getSafeEnv('SENDGRID_API_KEY') || getSafeEnv('VITE_SENDGRID_API_KEY') || '';
    if (this.apiKey && this.apiKey !== 'SG.xxxxxxxxxxxxxxxx' && !this.apiKey.startsWith('SG.mock')) {
      sgMail.setApiKey(this.apiKey);
      this.isSimulated = false;
      console.log('✅ SendGrid Client initialized in PRODUCTION mode.');
    } else {
      console.log('⚠️ SendGrid Client initialized in SIMULATION mode (no valid SENDGRID_API_KEY found). Dispatches are logged in the Admin Center.');
    }
  }
  
  async sendTransactionalEmail(params: {
    to: string;
    templateId: string;
    data: Record<string, any>;
    sender?: string;
  }): Promise<{ success: boolean; messageId?: string }> {
    try {
      const fromEmail = params.sender || 'notifications@smme411.biz';
      
      if (this.isSimulated) {
        const mockMsgId = 'sg-mock-' + Math.floor(Math.random() * 10000000);
        console.log(`[SendGrid SIMULARITY] Dispatched transaction to ${params.to}. Template: ${params.templateId}, Data:`, params.data);
        
        // Push to local server logs so we can display it live in the dashboard!
        try {
          await fetch('/api/email/log-simulate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipient: params.to,
              templateId: params.templateId,
              sender: fromEmail,
              data: params.data,
              status: 'opened',
              sentAt: new Date().toISOString(),
              messageId: mockMsgId
            })
          }).catch(() => {});
        } catch (e) {}

        return { success: true, messageId: mockMsgId };
      }

      const response = await sgMail.send({
        to: params.to,
        from: fromEmail,
        templateId: params.templateId,
        dynamicTemplateData: params.data,
        trackingSettings: {
          clickTracking: { enable: true },
          openTracking: { enable: true }
        }
      });
      
      return { success: true, messageId: response[0].headers['x-message-id'] };
    } catch (error) {
      console.error('Email send failed:', error);
      return { success: false };
    }
  }
  
  async sendBulkEmail(params: {
    recipients: string[];
    templateId: string;
    data: Record<string, any>;
  }): Promise<{ success: boolean; messages: any[] }> {
    if (this.isSimulated) {
      console.log(`[SendGrid SIMULARITY] Dispatched bulk to ${params.recipients.length} recipients. Template: ${params.templateId}`);
      const mockResult = params.recipients.map(email => ({
        to: email,
        messageId: 'sg-mock-' + Math.floor(Math.random() * 10000000)
      }));
      return { success: true, messages: mockResult };
    }

    const messages = params.recipients.map(email => ({
      to: email,
      from: 'notifications@smme411.biz',
      templateId: params.templateId,
      dynamicTemplateData: params.data
    }));
    
    try {
      const response = await sgMail.sendMultiple(messages as any);
      return { success: true, messages: response as any[] };
    } catch (error) {
      console.error('Bulk email failed:', error);
      return { success: false, messages: [] };
    }
  }
}

let cachedClient: SendGridClient | null = null;
export function getSendGridClient(): SendGridClient {
  if (!cachedClient) {
    cachedClient = new SendGridClient();
  }
  return cachedClient;
}
