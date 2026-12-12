// src/lib/whatsapp/templates.ts - WhatChimp & Meta Business Template Registry
export interface WhatsAppTemplate {
  name: string;
  category: 'AUTHENTICATION' | 'UTILITY' | 'MARKETING';
  language: string;
  content: string;
  purpose: string;
  components: Array<{
    type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS';
    text?: string;
    parameters?: Array<{ type: string; text: string }>;
  }>;
}

export const WHATCHIMP_TEMPLATES: Record<string, WhatsAppTemplate> = {
  // --- AUTHENTICATION TEMPLATES ---
  otp_verification: {
    name: 'otp_verification',
    category: 'AUTHENTICATION',
    language: 'en',
    content: 'Your SMME411 verification code is: {{1}}. This code will expire in 10 minutes.',
    purpose: 'Login and registration OTP security verification',
    components: [
      {
        type: 'BODY',
        text: 'Your SMME411 verification code is: {{1}}. This code will expire in 10 minutes.',
        parameters: [{ type: 'text', text: '{{1}}' }]
      }
    ]
  },
  password_reset: {
    name: 'password_reset',
    category: 'AUTHENTICATION',
    language: 'en',
    content: "We've received a request to reset your password. Your code is: {{1}}",
    purpose: 'Password reset OTP verification',
    components: [
      {
        type: 'BODY',
        text: "We've received a request to reset your password. Your code is: {{1}}",
        parameters: [{ type: 'text', text: '{{1}}' }]
      }
    ]
  },

  // --- UTILITY TEMPLATES ---
  business_passport: {
    name: 'business_passport',
    category: 'UTILITY',
    language: 'en',
    content: 'Your Business Passport is ready! View it here: {{1}}',
    purpose: 'Digital Business Passport issuance and verification link',
    components: [
      {
        type: 'BODY',
        text: 'Your Business Passport is ready! View it here: {{1}}',
        parameters: [{ type: 'text', text: '{{1}}' }]
      }
    ]
  },
  trust_score_update: {
    name: 'trust_score_update',
    category: 'UTILITY',
    language: 'en',
    content: 'Your Trust Score has been updated to {{1}}. View details: {{2}}',
    purpose: 'Algorithmic Trust Score milestone and change updates',
    components: [
      {
        type: 'BODY',
        text: 'Your Trust Score has been updated to {{1}}. View details: {{2}}',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },
  certificate_issued: {
    name: 'certificate_issued',
    category: 'UTILITY',
    language: 'en',
    content: "Congratulations! You've earned a {{1}} certificate. View it here: {{2}}",
    purpose: 'Official municipal / CIPC / SEFA certificate issuance',
    components: [
      {
        type: 'BODY',
        text: "Congratulations! You've earned a {{1}} certificate. View it here: {{2}}",
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },
  funding_application: {
    name: 'funding_application',
    category: 'UTILITY',
    language: 'en',
    content: 'Your funding application has been {{1}}. Details: {{2}}',
    purpose: 'Micro-loan and grant status updates',
    components: [
      {
        type: 'BODY',
        text: 'Your funding application has been {{1}}. Details: {{2}}',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },
  compliance_reminder: {
    name: 'compliance_reminder',
    category: 'UTILITY',
    language: 'en',
    content: 'Reminder: Your {{1}} compliance expires in {{2}} days. Renew here: {{3}}',
    purpose: 'CIPC Annual Return, SARS PIN, and Municipal Permit renewal reminders',
    components: [
      {
        type: 'BODY',
        text: 'Reminder: Your {{1}} compliance expires in {{2}} days. Renew here: {{3}}',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }, { type: 'text', text: '{{3}}' }]
      }
    ]
  },
  verification_complete: {
    name: 'verification_complete',
    category: 'UTILITY',
    language: 'en',
    content: 'Verification complete! Your business is now {{1}}. View status: {{2}}',
    purpose: 'KYC / Biometric & Spatial Onboarding verification confirmation',
    components: [
      {
        type: 'BODY',
        text: 'Verification complete! Your business is now {{1}}. View status: {{2}}',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },

  // --- MARKETING TEMPLATES ---
  business_tip: {
    name: 'business_tip',
    category: 'MARKETING',
    language: 'en',
    content: 'Daily business tip: {{1}}. For more tips, visit: {{2}}\n\nReply STOP to unsubscribe.',
    purpose: 'Daily operational & financial management advice',
    components: [
      {
        type: 'BODY',
        text: 'Daily business tip: {{1}}. For more tips, visit: {{2}}\n\nReply STOP to unsubscribe.',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },
  funding_opportunity: {
    name: 'funding_opportunity',
    category: 'MARKETING',
    language: 'en',
    content: 'New funding opportunity: {{1}}. Apply here: {{2}}\n\nReply STOP to opt out.',
    purpose: 'Targeted funding, grants and supply-chain tender alerts',
    components: [
      {
        type: 'BODY',
        text: 'New funding opportunity: {{1}}. Apply here: {{2}}\n\nReply STOP to opt out.',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },
  weekly_newsletter: {
    name: 'weekly_newsletter',
    category: 'MARKETING',
    language: 'en',
    content: 'Your weekly SMME411 update: {{1}}. Read more: {{2}}\n\nReply STOP to unsubscribe.',
    purpose: 'Township economic trends, wholesale deals, and platform digests',
    components: [
      {
        type: 'BODY',
        text: 'Your weekly SMME411 update: {{1}}. Read more: {{2}}\n\nReply STOP to unsubscribe.',
        parameters: [{ type: 'text', text: '{{1}}' }, { type: 'text', text: '{{2}}' }]
      }
    ]
  },

  // --- AUTO-REPLY TEMPLATES ---
  welcome: {
    name: 'welcome',
    category: 'UTILITY',
    language: 'en',
    content: 'Hi {{1}}, thanks for messaging SMME411! We will respond within 2 hours.',
    purpose: 'First contact acknowledgment automated responder',
    components: [
      {
        type: 'BODY',
        text: 'Hi {{1}}, thanks for messaging SMME411! We will respond within 2 hours.',
        parameters: [{ type: 'text', text: '{{1}}' }]
      }
    ]
  },
  out_of_hours: {
    name: 'out_of_hours',
    category: 'UTILITY',
    language: 'en',
    content: "Hi {{1}}, we're currently closed. We'll reply during business hours (9am-5pm).",
    purpose: 'After-hours triage auto-responder',
    components: [
      {
        type: 'BODY',
        text: "Hi {{1}}, we're currently closed. We'll reply during business hours (9am-5pm).",
        parameters: [{ type: 'text', text: '{{1}}' }]
      }
    ]
  },
  re_engagement: {
    name: 're_engagement',
    category: 'UTILITY',
    language: 'en',
    content: "Hi {{1}}, we haven't chatted in a while. How can we help you today?",
    purpose: '24-hour session expiry re-engagement',
    components: [
      {
        type: 'BODY',
        text: "Hi {{1}}, we haven't chatted in a while. How can we help you today?",
        parameters: [{ type: 'text', text: '{{1}}' }]
      }
    ]
  }
};

// Legacy backward-compatibility export
export const templates = WHATCHIMP_TEMPLATES;
export default WHATCHIMP_TEMPLATES;
