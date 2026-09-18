// src/lib/email/email-verification.ts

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

  private async verifyDomainAuthentication(): Promise<boolean> {
    try {
      const res = await fetch('/api/email/verify-dns?type=domain');
      const data = await res.json();
      return !!data.valid;
    } catch {
      return false;
    }
  }

  private async verifySPF(): Promise<boolean> {
    try {
      const res = await fetch('/api/email/verify-dns?type=spf');
      const data = await res.json();
      return !!data.valid;
    } catch {
      return false;
    }
  }

  private async verifyDKIM(): Promise<boolean> {
    try {
      const res = await fetch('/api/email/verify-dns?type=dkim');
      const data = await res.json();
      return !!data.valid;
    } catch {
      return false;
    }
  }

  private async verifyDMARC(): Promise<boolean> {
    try {
      const res = await fetch('/api/email/verify-dns?type=dmarc');
      const data = await res.json();
      return !!data.valid;
    } catch {
      return false;
    }
  }

  private async testSendEmail(): Promise<boolean> {
    try {
      const res = await fetch('/api/email/test-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: 'compliance@smme411.biz' })
      });
      const data = await res.json();
      return !!data.success;
    } catch {
      return false;
    }
  }
}
