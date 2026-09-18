// src/lib/email/sendgrid-client.ts
import { getSafeEnv } from '../env/safeEnv';

// Dynamic module reference to prevent client bundling failures
let sgMailInstance: any = null;

export class SendGridClient {
  private apiKey: string;
  private isSimulated: boolean = true;
  
  constructor() {
    // Try to retrieve standard workspace environment key
    this.apiKey = getSafeEnv('SENDGRID_API_KEY') || getSafeEnv('VITE_SENDGRID_API_KEY') || '';
    if (this.apiKey && this.apiKey !== 'SG.xxxxxxxxxxxxxxxx' && !this.apiKey.startsWith('SG.mock')) {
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

        // Persistent client-side simulation log fallback
        try {
          if (typeof window !== 'undefined') {
            const stored = window.localStorage.getItem('trader_os_simulated_emails');
            const logs = stored ? JSON.parse(stored) : [];
            const subject = params.templateId.includes('welcome') 
              ? `Welcome to SMME411, ${params.data.name || 'Trader'}!` 
              : params.templateId.includes('funding') 
                ? `Congratulations! You qualify for funding` 
                : params.templateId.includes('compliance')
                  ? `⚠️ Compliance Action Required`
                  : params.templateId.includes('invoice')
                    ? `SMME411 Invoice #${params.data.invoiceNumber || '101'}`
                    : `Notification regarding your SMME411 profile`;

            logs.unshift({
              id: mockMsgId,
              recipient: params.to,
              sender: fromEmail,
              subject,
              status: 'opened',
              sentAt: new Date().toISOString(),
              templateId: params.templateId.replace('d-', '').replace('-001', ''),
              metadata: params.data
            });
            window.localStorage.setItem('trader_os_simulated_emails', JSON.stringify(logs.slice(0, 50)));
          }
        } catch (err) {}

        return { success: true, messageId: mockMsgId };
      }

      // Dynamic import or secure proxy fallback
      try {
        if (!sgMailInstance) {
          const modulePath = '@sendgrid/mail';
          const m = await import(/* @vite-ignore */ modulePath);
          sgMailInstance = m.default || m;
          sgMailInstance.setApiKey(this.apiKey);
        }
        
        const response = await sgMailInstance.send({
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
      } catch (e) {
        console.log('⚠️ SendGrid local direct send unavailable in browser environment. Routing secure proxy API send request...');
        const apiResponse = await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: params.to,
            templateId: params.templateId,
            data: params.data,
            sender: fromEmail
          })
        });
        
        if (apiResponse.ok) {
          const resJson = await apiResponse.json();
          return { success: resJson.success, messageId: resJson.messageId };
        }
        throw new Error('API secure proxy request failed.');
      }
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

    try {
      if (!sgMailInstance) {
        const modulePath = '@sendgrid/mail';
        const m = await import(/* @vite-ignore */ modulePath);
        sgMailInstance = m.default || m;
        sgMailInstance.setApiKey(this.apiKey);
      }
      
      const messages = params.recipients.map(email => ({
        to: email,
        from: 'notifications@smme411.biz',
        templateId: params.templateId,
        dynamicTemplateData: params.data
      }));
      
      const response = await sgMailInstance.sendMultiple(messages as any);
      return { success: true, messages: response as any[] };
    } catch (error) {
      console.log('⚠️ SendGrid bulk send unavailable. Routing secure proxy API send request...');
      try {
        const apiResponse = await fetch('/api/email/send-bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipients: params.recipients,
            templateId: params.templateId,
            data: params.data
          })
        });
        if (apiResponse.ok) {
          const resJson = await apiResponse.json();
          return { success: resJson.success, messages: resJson.messages || [] };
        }
      } catch (err) {
        console.error('Proxy API bulk send failed:', err);
      }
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
