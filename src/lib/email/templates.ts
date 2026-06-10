// src/lib/email/templates.ts

export const emailTemplates = {
  // Onboarding
  welcome: {
    subject: 'Welcome to SMME411, {{name}}!',
    templateId: 'd-welcome-001',
    sender: 'welcome@smme411.biz'
  },
  
  // Business Score
  scoreUpdate: {
    subject: 'Your Business Score has been updated',
    templateId: 'd-score-001',
    sender: 'notifications@smme411.biz'
  },
  
  // Funding
  fundingEligible: {
    subject: 'Congratulations! You qualify for funding',
    templateId: 'd-funding-001',
    sender: 'notifications@smme411.biz'
  },
  
  // Compliance
  complianceAlert: {
    subject: '⚠️ Compliance Action Required',
    templateId: 'd-compliance-001',
    sender: 'alerts@smme411.biz'
  },
  
  // Weekly Digest
  weeklyDigest: {
    subject: 'Your SMME411 Weekly Recap',
    templateId: 'd-weekly-001',
    sender: 'weekly@smme411.biz'
  },
  
  // Monthly Report
  monthlyReport: {
    subject: 'Monthly Business Report - {{month}}',
    templateId: 'd-monthly-001',
    sender: 'monthly@smme411.biz'
  },
  
  // Invoice
  invoice: {
    subject: 'SMME411 Invoice #{{invoiceNumber}}',
    templateId: 'd-invoice-001',
    sender: 'invoices@smme411.biz'
  }
};
