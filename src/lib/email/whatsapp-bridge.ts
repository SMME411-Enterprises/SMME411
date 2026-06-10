// src/lib/email/whatsapp-bridge.ts

export interface WhatsAppMessage {
  from: string;
  content: string;
}

export interface EmailMessage {
  to: string;
  body: string;
}

export class WhatsAppEmailBridge {
  
  private determinePriority(content: string): 'high' | 'normal' {
    const term = content.toLowerCase();
    if (term.includes('urgent') || term.includes('help') || term.includes('complaint') || term.includes('critical')) {
      return 'high';
    }
    return 'normal';
  }

  private async getBusinessByPhone(phone: string) {
    // Returns simulated business data derived from the phone number
    return {
      id: phone.replace(/[^0-9]/g, '') || '411',
      businessName: 'Spaza Hub Enterprise',
      phone: phone
    };
  }

  private async sendEmail(params: {
    to: string;
    subject: string;
    body: string;
    replyTo?: string;
  }): Promise<void> {
    console.log(`[WhatsApp-to-Email] Forwarding to Support Queue:`, params);
    
    // Simulate logging delivery statuses directly in-memory log
    try {
      await fetch('/api/email/log-simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: params.to,
          templateId: 'whatsapp-bridge',
          sender: 'whatsapp-bridge@smme411.biz',
          subject: params.subject,
          status: 'delivered',
          sentAt: new Date().toISOString(),
          metadata: { body: params.body }
        })
      }).catch(() => {});
    } catch (e) {}
  }

  async forwardToEmail(whatsappMessage: WhatsAppMessage): Promise<void> {
    const business = await this.getBusinessByPhone(whatsappMessage.from);
    const priority = this.determinePriority(whatsappMessage.content);
    
    // Forward to appropriate strategic mailbox queue
    let toEmail = 'support@smme411.biz';
    if (priority === 'high') {
      toEmail = 'alerts@smme411.biz';
    }
    if (whatsappMessage.content.toLowerCase().includes('funding')) {
      toEmail = 'smme-funding@smme411.biz';
    }
    if (whatsappMessage.content.toLowerCase().includes('complaint')) {
      toEmail = 'compliance@smme411.biz';
    }
    
    await this.sendEmail({
      to: toEmail,
      subject: `[WhatsApp] ${business.businessName}: ${priority.toUpperCase()}`,
      body: `
From: ${business.businessName} (${business.phone})
Business ID: ${business.id}
Time: ${new Date().toLocaleString()}
Priority: ${priority}

Message:
${whatsappMessage.content}

---
Reply to this email to respond via WhatsApp.
      `,
      replyTo: `whatsapp+${business.id}@smme411.biz`
    });
  }
  
  async emailToWhatsApp(email: EmailMessage): Promise<void> {
    // Parse reply-to address
    const businessId = email.to.match(/whatsapp\+(\d+)@/)?.[1];
    if (!businessId) return;
    
    console.log(`[Email-to-WhatsApp] Bridging outbound notification to phone match: +${businessId} -> ${email.body}`);
  }
}

export const whatsappEmailBridge = new WhatsAppEmailBridge();
