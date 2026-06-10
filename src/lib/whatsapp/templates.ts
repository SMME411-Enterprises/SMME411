// src/lib/whatsapp/templates.ts

export interface WhatsAppTemplate {
  type: string;
  template: string;
  language: string;
  components: Array<{
    type: string;
    parameters: Array<{ type: string; text: string }>;
  }>;
}

export const templates = {
  // Daily reports and digests
  daily_summary: {
    type: 'template',
    template: 'daily_summary',
    language: 'en',
    components: [
      { 
        type: 'body', 
        parameters: [
          { type: 'text', text: '{{1}}' }, // sales amount (e.g. R4,200)
          { type: 'text', text: '{{2}}' }, // points earned (e.g. +24)
          { type: 'text', text: '{{3}}' }  // streak days (e.g. 7 days)
        ]
      }
    ]
  },
  
  // High Priority Alerts
  low_stock: {
    type: 'template',
    template: 'low_stock_alert',
    language: 'en',
    components: [
      { 
        type: 'body', 
        parameters: [
          { type: 'text', text: '{{1}}' }, // product name
          { type: 'text', text: '{{2}}' }, // current stock level
          { type: 'text', text: '{{3}}' }  // minimum threshold
        ]
      }
    ]
  },
  
  // Opportunities announcements
  funding_eligible: {
    type: 'template',
    template: 'funding_eligible',
    language: 'en',
    components: [
      { 
        type: 'body', 
        parameters: [
          { type: 'text', text: '{{1}}' }  // Qualified Pre-approved Amount (e.g. R25,000)
        ]
      }
    ]
  },
  
  // AI Training and educational tips
  tip_of_day: {
    type: 'template',
    template: 'tip_of_day',
    language: 'en',
    components: [
      { 
        type: 'body', 
        parameters: [
          { type: 'text', text: '{{1}}' }  // Actionable tip content (e.g. B-BBEE Level advantages)
        ]
      }
    ]
  }
};
