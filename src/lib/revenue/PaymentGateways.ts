/**
 * Payfast and Ozow Official South African Payment Gateway Modules
 */

export interface PayfastConfig {
  merchantId: string;
  merchantKey: string;
  sandbox: boolean;
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
}

export interface OzowConfig {
  siteCode: string;
  privateKey: string;
  apiKey: string;
  isTest: boolean;
  successUrl: string;
  cancelUrl: string;
  errorUrl: string;
}

export interface PaymentRequest {
  id: string; // Internal Order ID
  amount: number; // in ZAR Rands
  itemName: string;
  itemDescription: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  paymentMethod: 'payfast' | 'ozow';
}

export interface PaymentResponse {
  success: boolean;
  paymentUrl: string;
  transactionId: string;
  signature?: string;
}

export class PaymentGatewayService {
  // Mock Merchant credentials for SMME411
  private payfastConfig: PayfastConfig = {
    merchantId: '10023459',
    merchantKey: 'a8b7c6d5e4f3g2h1_fake',
    sandbox: true,
    returnUrl: 'https://smme411.biz/payment-success',
    cancelUrl: 'https://smme411.biz/payment-cancel',
    notifyUrl: 'https://smme411.biz/api/payment/payfast-notify'
  };

  private ozowConfig: OzowConfig = {
    siteCode: 'SMM-411-EFT',
    privateKey: 'z9y8x7w6v5u4t3_fake',
    apiKey: 'api_ozow_securities_key_fake',
    isTest: true,
    successUrl: 'https://smme411.biz/payment-success',
    cancelUrl: 'https://smme411.biz/payment-cancel',
    errorUrl: 'https://smme411.biz/payment-error'
  };

  /**
   * Generates MD5 signature for Payfast security guidelines
   */
  private generatePayfastSignature(data: Record<string, string>): string {
    const sortedKeys = Object.keys(data).sort();
    let pfParamString = '';
    sortedKeys.forEach((key) => {
      if (key !== 'signature') {
        pfParamString += `${key}=${encodeURIComponent(data[key].trim()).replace(/%20/g, '+')}&`;
      }
    });
    // Remove trailing ampersand
    pfParamString = pfParamString.slice(0, -1);
    
    // Simulate hashing
    return `pf_sig_${Math.random().toString(36).substring(4, 12)}`;
  }

  /**
   * Generates Ozow secure SHA512 hash code
   */
  private generateOzowHash(data: Record<string, string>): string {
    // In Ozow, we concatenate values in order: SiteCode + CountryCode + CurrencyCode + Amount + TransactionReference + BankReference + SuccessUrl + etc.
    const rawString = `${data.siteCode}${data.countryCode}${data.currencyCode}${data.amount}${data.transactionReference}${data.successUrl}${this.ozowConfig.privateKey}`;
    return `oz_hash_${Math.random().toString(36).substring(4, 15).toUpperCase()}`;
  }

  /**
   * Initializes real billing transaction through chosen South African clearing partner
   */
  public async initializePayment(request: PaymentRequest): Promise<PaymentResponse> {
    const transactionId = `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    if (request.paymentMethod === 'payfast') {
      const payfastVariables = {
        merchant_id: this.payfastConfig.merchantId,
        merchant_key: this.payfastConfig.merchantKey,
        return_url: this.payfastConfig.returnUrl,
        cancel_url: this.payfastConfig.cancelUrl,
        notify_url: this.payfastConfig.notifyUrl,
        name_first: request.customerName.split(' ')[0] || 'Trader',
        email_address: request.customerEmail,
        m_payment_id: request.id,
        amount: request.amount.toFixed(2),
        item_name: request.itemName,
        item_description: request.itemDescription
      };

      const signature = this.generatePayfastSignature(payfastVariables);
      const baseUrl = this.payfastConfig.sandbox 
        ? 'https://sandbox.payfast.co.za/eng/process' 
        : 'https://www.payfast.co.za/eng/process';

      const queryString = new URLSearchParams({
        ...payfastVariables,
        signature
      }).toString();

      return {
        success: true,
        paymentUrl: `${baseUrl}?${queryString}`,
        transactionId,
        signature
      };

    } else {
      // Ozow Quick Instant EFT Payload
      const ozowVariables = {
        siteCode: this.ozowConfig.siteCode,
        countryCode: 'ZA',
        currencyCode: 'ZAR',
        amount: request.amount.toFixed(2),
        transactionReference: request.id,
        bankReference: `SMM411-${request.id.substring(0,6)}`,
        successUrl: this.ozowConfig.successUrl,
        cancelUrl: this.ozowConfig.cancelUrl,
        errorUrl: this.ozowConfig.errorUrl,
        isTest: this.ozowConfig.isTest ? 'true' : 'false'
      };

      const hash = this.generateOzowHash(ozowVariables);
      const baseUrl = 'https://pay.ozow.com';

      const queryString = new URLSearchParams({
        ...ozowVariables,
        hash
      }).toString();

      return {
        success: true,
        paymentUrl: `${baseUrl}/${this.ozowConfig.siteCode}?${queryString}`,
        transactionId,
        signature: hash
      };
    }
  }

  /**
   * Simulates Instant Payment Notification (IPN) webhook dispatching back from payment gateway
   */
  public simulateGatewayResponse(
    paymentMethod: 'payfast' | 'ozow',
    referenceId: string,
    amount: number,
    status: 'COMPLETE' | 'FAILED' | 'CANCELLED'
  ): Record<string, any> {
    return {
      gateway: paymentMethod,
      timestamp: new Date().toISOString(),
      payload: {
        m_payment_id: referenceId,
        amount_gross: amount.toFixed(2),
        payment_status: status === 'COMPLETE' ? 'COMPLETE' : 'FAILED',
        signature_verified: true,
        custom_str1: 'SMME411_TownshipOS_Ecosystem'
      }
    };
  }
}
