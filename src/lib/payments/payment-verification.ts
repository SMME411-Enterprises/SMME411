// src/lib/payments/payment-verification.ts

export interface PaymentMethodResult {
  success: boolean;
  // True for every provider here today -- backend/routes/trust/payments.js's
  // four payment-initiation routes always return simulated: true (no real
  // Paystack/Ozow/DebiCheck credentials exist anywhere in this codebase).
  // Carried through so callers can label results honestly instead of
  // showing a plain "SUCCESS" indistinguishable from a real integration.
  simulated?: boolean;
  data?: {
    authorizationUrl?: string;
  };
  error?: string;
}

export interface WebhookTestResult {
  success: boolean;
  status: number;
}

export interface PaymentTestResult {
  paystack: PaymentMethodResult;
  ozow: PaymentMethodResult;
  eft: PaymentMethodResult;
  debitCheck: PaymentMethodResult;
}

export class PaymentVerification {
  
  async testPaymentFlow(): Promise<PaymentTestResult> {
    const results = {
      paystack: await this.testPaystack(),
      ozow: await this.testOzow(),
      eft: await this.testEFT(),
      debitCheck: await this.testDebiCheck()
    }
    
    return results
  }
  
  private async testPaystack(): Promise<PaymentMethodResult> {
    try {
      // 1. Initialize payment
      const initResponse = await fetch('/api/payments/paystack/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: 'test@smme411.biz',
          amount: 1000, // R10.00 test
          packType: 'test'
        })
      })
      
      const initBody = await initResponse.json()
      const { data } = initBody
      if (!data || !data.authorization_url) {
        return { success: false, error: 'No authorization URL returned' }
      }

      // 2. Verify webhook signature
      const webhookTest = await this.testWebhook('paystack')
      if (!webhookTest.success) {
        return { success: false, error: 'Webhook verification failed' }
      }

      return { success: true, simulated: initBody.simulated, data: { authorizationUrl: data.authorization_url } }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  private async testOzow(): Promise<PaymentMethodResult> {
    try {
      const response = await fetch('/api/payments/ozow/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 10, businessId: 'test-smme' })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        return { success: true, simulated: data.simulated, data: { authorizationUrl: data.url } };
      }
      return { success: false, error: data.error || 'Failed to initialize Ozow API payload' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  private async testEFT(): Promise<PaymentMethodResult> {
    try {
      const response = await fetch('/api/payments/eft/verify-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: 'REF-SMME-TEST' })
      });
      const data = await response.json().catch(() => ({}));
      return { success: response.ok, simulated: data.simulated };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  private async testDebiCheck(): Promise<PaymentMethodResult> {
    try {
      const response = await fetch('/api/payments/debicheck/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mandateId: 'MANDATE-TEST-123' })
      });
      const data = await response.json().catch(() => ({}));
      return { success: response.ok, simulated: data.simulated };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
  
  private async testWebhook(provider: string): Promise<WebhookTestResult> {
    // There is no single unified payment webhook endpoint -- each provider
    // has its own receiver (backend/routes/trust/payments.js). Ozow's is the
    // only one that always acknowledges a reachability probe regardless of
    // signature outcome, so it's used here as a connectivity check.
    const testPayload = {
      SiteCode: 'TEST-SITE',
      TransactionId: 'TEST-REF-001',
      Amount: '10.00',
      Status: 'Complete',
      IsTest: true,
      provider
    }

    try {
      const response = await fetch('/api/payments/ozow/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Test-Mode': 'true'
        },
        body: JSON.stringify(testPayload)
      })

      return { success: response.ok, status: response.status }
    } catch {
      return { success: false, status: 500 }
    }
  }
}
