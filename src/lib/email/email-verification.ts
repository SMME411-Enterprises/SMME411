// src/lib/email/email-verification.ts
import { api } from '../api/APIClient';

export interface EmailConfigStatus {
  domainAuthenticated: boolean;
  spfConfigured: boolean;
  dkimConfigured: boolean;
  dmarcConfigured: boolean;
  testSendSuccess: boolean;
}

export class EmailVerification {
  
  async verifyConfiguration(): Promise<EmailConfigStatus> {
    // 1. Verify domain authentication
    const domainAuth = await this.verifyDomainAuthentication()
    
    // 2. Verify SPF record
    const spf = await this.verifySPF()
    
    // 3. Verify DKIM
    const dkim = await this.verifyDKIM()
    
    // 4. Verify DMARC
    const dmarc = await this.verifyDMARC()
    
    // 5. Test email send
    const testSend = await this.testSendEmail()
    
    return {
      domainAuthenticated: domainAuth,
      spfConfigured: spf,
      dkimConfigured: dkim,
      dmarcConfigured: dmarc,
      testSendSuccess: testSend
    }
  }

  // backend/routes/email.js has no DNS-record verification endpoint --
  // checking SPF/DKIM/DMARC/domain authentication would mean the server
  // doing real `dns.resolveTxt()` lookups, which doesn't exist yet. These
  // report false (unconfigured) rather than probing a URL that 404s, which
  // is honest about the same "can't confirm this is set up" conclusion.
  private async verifyDomainAuthentication(): Promise<boolean> {
    return false;
  }

  private async verifySPF(): Promise<boolean> {
    return false;
  }

  private async verifyDKIM(): Promise<boolean> {
    return false;
  }

  private async verifyDMARC(): Promise<boolean> {
    return false;
  }

  private async testSendEmail(): Promise<boolean> {
    try {
      // /email/send-test requires an admin session -- goes through the
      // api client so the Supabase bearer token is actually attached;
      // this used to call fetch() directly, which always got a 401 (even
      // for a real admin) once the route was admin-gated.
      const data = await api.post<{ success: boolean; simulated?: boolean }>('/email/send-test', {
        to: 'compliance@smme411.biz',
        subject: 'SMME411 Email Configuration Verification',
        templateName: 'otpVerification'
      });
      return !!data.success && !data.simulated;
    } catch {
      return false;
    }
  }
}
