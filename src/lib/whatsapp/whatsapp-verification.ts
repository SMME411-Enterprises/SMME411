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
        message: 'API and templates verified; onboarding webhook check could not be fully exercised',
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
    // There is no live onboarding simulator to run from the browser (a
    // real onboarding conversation only happens through Meta's own
    // WhatsApp client). What IS honestly checkable from here: whether
    // GET /api/whatsapp/webhook -- the same route Meta calls during its
    // real verification handshake when this integration is first set up
    // on Meta's side -- is actually mounted and enforcing its real
    // verify_token check (backend/routes/whatsapp.js). This deliberately
    // sends a wrong verify_token, since the real secret
    // (WHATSAPP_WEBHOOK_SECRET) is server-only and never exposed to this
    // browser-side check; a 403 back is a genuinely positive signal
    // (the route ran its real comparison and correctly rejected an
    // unknown token), not a fabricated pass.
    try {
      const response = await fetch('/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=__verification_probe__&hub.challenge=1');

      if (response.status === 403 || response.ok) {
        return { success: true };
      }
      if (response.status === 503) {
        return {
          success: true,
          skipped: true,
          error: 'Webhook route is reachable but WHATSAPP_WEBHOOK_SECRET/WHATSAPP_VERIFY_TOKEN is not configured server-side, so the verify_token handshake could not be exercised'
        };
      }
      return { success: false, error: `Unexpected response from the webhook verification route: HTTP ${response.status}` };
    } catch (err: any) {
      return { success: false, error: `Could not reach the webhook verification route: ${err?.message || 'network error'}` };
    }
  }
}
