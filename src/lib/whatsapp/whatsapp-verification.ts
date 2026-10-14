// src/lib/whatsapp/whatsapp-verification.ts

export interface TemplateStatus {
  name: string;
  approved: boolean;
}

export interface WhatsAppStatus {
  status: 'ready' | 'partial' | 'disconnected' | 'error';
  message: string;
  details?: any;
}

export class WhatsAppVerification {
  
  async verifyConnection(): Promise<WhatsAppStatus> {
    // 1. Check WhatsApp Business API status
    const status = await this.checkAPIAccess()
    if (!status.connected) {
      return { 
        status: 'disconnected', 
        message: 'WhatsApp Business API not connected'
      }
    }
    
    // 2. Verify templates
    const templates = await this.verifyTemplates()
    const missingTemplates = templates.filter(t => !t.approved)
    
    if (missingTemplates.length > 0) {
      return {
        status: 'partial',
        message: `${missingTemplates.length} templates pending approval`,
        details: missingTemplates
      }
    }
    
    // 3. Test onboarding flow
    const onboardingTest = await this.testOnboardingFlow()
    if (!onboardingTest.success) {
      return {
        status: 'error',
        message: 'Onboarding flow failed',
        details: onboardingTest.error
      }
    }
    if (onboardingTest.skipped) {
      return {
        status: 'partial',
        message: 'API and templates verified; onboarding flow check skipped (not implemented)',
        details: onboardingTest.error
      }
    }

    return {
      status: 'ready',
      message: 'All WhatsApp integrations verified'
    }
  }

  private async checkAPIAccess(): Promise<{ connected: boolean }> {
    try {
      // Real route is /api/whatsapp/whatchimp/status (backend/routes/whatsapp.js);
      // it reports whether WHATCHIMP_API_KEY is configured, not a live socket.
      const response = await fetch('/api/whatsapp/whatchimp/status');
      const data = await response.json();
      return { connected: !!data.configured };
    } catch {
      return { connected: false };
    }
  }

  private async verifyTemplates(): Promise<TemplateStatus[]> {
    const templateNames = [
      'otp_verification', 'password_reset', 'business_passport',
      'trust_score_update', 'compliance_reminder', 'funding_opportunity'
    ]

    // The template registry (src/lib/whatsapp/templates.ts) has no live Meta
    // approval-status field -- it's a content registry, not an approvals
    // tracker. "approved" here means "registered in our template set",
    // which is the only thing this codebase can actually verify today.
    try {
      const response = await fetch('/api/whatsapp/whatchimp/templates');
      const data = await response.json();
      const registered: string[] = Object.keys(data?.templates || {});
      return templateNames.map(name => ({ name, approved: registered.includes(name) }));
    } catch {
      return templateNames.map(name => ({ name, approved: false }));
    }
  }

  private async testOnboardingFlow(): Promise<{ success: boolean; skipped?: boolean; error?: string }> {
    // There is no dedicated onboarding-flow test endpoint on the backend.
    // Report this check as skipped rather than fabricating a pass/fail --
    // `success: true` here must NOT be read as "the check passed" by the
    // caller, since it never ran.
    return { success: true, skipped: true, error: 'Onboarding flow test not implemented -- skipped' };
  }
}
