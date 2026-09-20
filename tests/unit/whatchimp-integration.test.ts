// tests/unit/whatchimp-integration.test.ts - WhatChimp WhatsApp Integration Unit Tests
import { WHATCHIMP_TEMPLATES } from '../../src/lib/whatsapp/templates';
import {
  classifyIntent,
  processWhatsAppMessage,
  getTrustScore,
  checkFundingEligibility,
  getBusinessByPhone
} from '../../src/lib/whatsapp/message-processor';
import {
  sendWhatsAppMessage,
  registerOptOut,
  removeOptOut,
  isOptedOut
} from '../../src/lib/whatsapp/whatchimp-client';

describe('WhatChimp WhatsApp Enterprise Integration', () => {
  describe('Phase 1: Meta Message Template Registry', () => {
    it('should define all required authentication, utility, and marketing templates', () => {
      expect(WHATCHIMP_TEMPLATES.otp_verification).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.otp_verification.category).toBe('AUTHENTICATION');
      expect(WHATCHIMP_TEMPLATES.password_reset).toBeDefined();

      expect(WHATCHIMP_TEMPLATES.business_passport).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.business_passport.category).toBe('UTILITY');
      expect(WHATCHIMP_TEMPLATES.trust_score_update).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.certificate_issued).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.funding_application).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.compliance_reminder).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.verification_complete).toBeDefined();

      expect(WHATCHIMP_TEMPLATES.business_tip).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.business_tip.category).toBe('MARKETING');
      expect(WHATCHIMP_TEMPLATES.funding_opportunity).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.weekly_newsletter).toBeDefined();
    });

    it('should include opt-out notices on marketing templates', () => {
      expect(WHATCHIMP_TEMPLATES.business_tip.content).toContain('STOP');
      expect(WHATCHIMP_TEMPLATES.funding_opportunity.content).toContain('STOP');
      expect(WHATCHIMP_TEMPLATES.weekly_newsletter.content).toContain('STOP');
    });
  });

  describe('Phase 2 & 3: Intent Classification & Message Processor', () => {
    it('should classify keywords into corresponding business intents', () => {
      expect(classifyIntent('1')).toBe('trust_score');
      expect(classifyIntent('check my trust score')).toBe('trust_score');
      expect(classifyIntent('2')).toBe('funding');
      expect(classifyIntent('how to get a SEFA loan')).toBe('funding');
      expect(classifyIntent('3')).toBe('verify');
      expect(classifyIntent('4')).toBe('passport');
      expect(classifyIntent('agent')).toBe('handoff');
      expect(classifyIntent('I want to speak with a human')).toBe('handoff');
      expect(classifyIntent('billing inquiry')).toBe('handoff');
      expect(classifyIntent('stop')).toBe('opt_out');
      expect(classifyIntent('start')).toBe('opt_in');
      expect(classifyIntent('help')).toBe('help');
    });

    it('should process trust score inquiry for registered business', async () => {
      const result = await processWhatsAppMessage('+27768883000', 'trust score');
      expect(result.intent).toBe('trust_score');
      expect(result.response).toContain('Trust Score');
      expect(result.response).toContain('Zulu Kasi Spaza');
    });

    it('should process funding readiness inquiry', async () => {
      const result = await processWhatsAppMessage('+27768883000', 'funding');
      expect(result.intent).toBe('funding');
      expect(result.response).toContain('Funding');
    });

    it('should trigger human advisor handoff and ticket creation', async () => {
      const result = await processWhatsAppMessage('+27768883000', 'agent please');
      expect(result.intent).toBe('handoff');
      expect(result.handoffAlert).toBe(true);
      expect(result.response).toContain('Live Advisor Alerted');
    });

    it('should prompt onboarding link for unregistered phone numbers', async () => {
      const result = await processWhatsAppMessage('+27990001111', 'hi');
      expect(result.intent).toBe('unregistered');
      expect(result.response).toContain('Welcome to SMME411');
      expect(result.response).toContain('smme411.biz/onboarding');
    });
  });

  describe('Phase 4: Compliance & Opt-out (STOP) handling', () => {
    const testPhone = '+27839998877';

    it('should record opt-out when user sends STOP and block outbound messages', async () => {
      await registerOptOut(testPhone);
      expect(await isOptedOut(testPhone)).toBe(true);

      const sendResult = await sendWhatsAppMessage(testPhone, 'Hello test');
      expect(sendResult.success).toBe(false);
      expect(sendResult.status).toBe('opted_out');

      await removeOptOut(testPhone);
      expect(await isOptedOut(testPhone)).toBe(false);
    });
  });
});
