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
    
    return {
      status: 'ready',
      message: 'All WhatsApp integrations verified'
    }
  }

  private async checkAPIAccess(): Promise<{ connected: boolean }> {
    try {
      const response = await fetch('/api/whatsapp/status');
      const data = await response.json();
      return { connected: !!data.connected };
    } catch {
      return { connected: false };
    }
  }
  
  private async verifyTemplates(): Promise<TemplateStatus[]> {
    const templateNames = [
      'welcome', 'daily_summary', 'funding_eligible',
      'compliance_reminder', 'onboarding_step1', 'onboarding_step2'
    ]
    
    const results: TemplateStatus[] = []
    for (const name of templateNames) {
      const status = await this.getTemplateStatus(name)
      results.push({ name, approved: status === 'approved' })
    }
    
    return results
  }

  private async getTemplateStatus(name: string): Promise<string> {
    try {
      const response = await fetch(`/api/whatsapp/templates/${name}`);
      const data = await response.json();
      return data.status || 'pending';
    } catch {
      return 'pending';
    }
  }

  private async testOnboardingFlow(): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch('/api/whatsapp/test-flow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+27761234567' })
      });
      const data = await response.json();
      return { success: response.ok && data.success, error: data.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}
