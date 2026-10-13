/**
 * Payfast and Ozow Official South African Payment Gateway Modules
 */

// Pure-JS MD5 implementation for universal client/server runtime compatibility
function md5(str: string): string {
  function safeAdd(x: number, y: number) {
    const lsw = (x & 0xffff) + (y & 0xffff);
    const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 0xffff);
  }
  function bitRol(num: number, cnt: number) {
    return (num << cnt) | (num >>> (32 - cnt));
  }
  function md5cmn(q: number, a: number, b: number, x: number, s: number, t: number) {
    return safeAdd(bitRol(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
  }
  function md5ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function md5gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function md5hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function md5ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn(c ^ (b | ~d), a, b, x, s, t);
  }

  const bin: number[] = [];
  const mask = (1 << 8) - 1;
  for (let i = 0; i < str.length * 8; i += 8) {
    bin[i >> 5] |= (str.charCodeAt(i / 8) & mask) << (i % 32);
  }
  bin[str.length >> 5] |= 0x80 << ((str.length * 8) % 32);
  bin[(((str.length + 8) >> 6) << 4) + 14] = str.length * 8;

  let a = 1732584193;
  let b = -271733879;
  let c = -1732584194;
  let d = 271733878;

  for (let i = 0; i < bin.length; i += 16) {
    const olda = a;
    const oldb = b;
    const oldc = c;
    const oldd = d;

    a = md5ff(a, b, c, d, bin[i] || 0, 7, -680876936);
    d = md5ff(d, a, b, c, bin[i + 1] || 0, 12, -389564586);
    c = md5ff(c, d, a, b, bin[i + 2] || 0, 17, 606105819);
    b = md5ff(b, c, d, a, bin[i + 3] || 0, 22, -1044525330);
    a = md5ff(a, b, c, d, bin[i + 4] || 0, 7, -176418897);
    d = md5ff(d, a, b, c, bin[i + 5] || 0, 12, 1200080426);
    c = md5ff(c, d, a, b, bin[i + 6] || 0, 17, -1473231341);
    b = md5ff(b, c, d, a, bin[i + 7] || 0, 22, -45705983);
    a = md5ff(a, b, c, d, bin[i + 8] || 0, 7, 1770035416);
    d = md5ff(d, a, b, c, bin[i + 9] || 0, 12, -1958414417);
    c = md5ff(c, d, a, b, bin[i + 10] || 0, 17, -42063);
    b = md5ff(b, c, d, a, bin[i + 11] || 0, 22, -1990404162);
    a = md5ff(a, b, c, d, bin[i + 12] || 0, 7, 1804603682);
    d = md5ff(d, a, b, c, bin[i + 13] || 0, 12, -40341101);
    c = md5ff(c, d, a, b, bin[i + 14] || 0, 17, -1502002290);
    b = md5ff(b, c, d, a, bin[i + 15] || 0, 22, 1236535329);

    a = md5gg(a, b, c, d, bin[i + 1] || 0, 5, -165796510);
    d = md5gg(d, a, b, c, bin[i + 6] || 0, 9, -1069501632);
    c = md5gg(c, d, a, b, bin[i + 11] || 0, 14, 643717713);
    b = md5gg(b, c, d, a, bin[i] || 0, 20, -373897302);
    a = md5gg(a, b, c, d, bin[i + 5] || 0, 5, -701558691);
    d = md5gg(d, a, b, c, bin[i + 10] || 0, 9, 38016083);
    c = md5gg(c, d, a, b, bin[i + 15] || 0, 14, -660478335);
    b = md5gg(b, c, d, a, bin[i + 4] || 0, 20, -405537848);
    a = md5gg(a, b, c, d, bin[i + 9] || 0, 5, 568446438);
    d = md5gg(d, a, b, c, bin[i + 14] || 0, 9, -1019803690);
    c = md5gg(c, d, a, b, bin[i + 3] || 0, 14, -187363961);
    b = md5gg(b, c, d, a, bin[i + 8] || 0, 20, 1163531501);
    a = md5gg(a, b, c, d, bin[i + 13] || 0, 5, -1444681467);
    d = md5gg(d, a, b, c, bin[i + 2] || 0, 9, -51403784);
    c = md5gg(c, d, a, b, bin[i + 7] || 0, 14, 1735328473);
    b = md5gg(b, c, d, a, bin[i + 12] || 0, 20, -1926607734);

    a = md5hh(a, b, c, d, bin[i + 5] || 0, 4, -378558);
    d = md5hh(d, a, b, c, bin[i + 8] || 0, 11, -2022574463);
    c = md5hh(c, d, a, b, bin[i + 11] || 0, 16, 1839030562);
    b = md5hh(b, c, d, a, bin[i + 14] || 0, 23, -35309556);
    a = md5hh(a, b, c, d, bin[i + 1] || 0, 4, -1530992060);
    d = md5hh(d, a, b, c, bin[i + 4] || 0, 11, 1272893353);
    c = md5hh(c, d, a, b, bin[i + 7] || 0, 16, -155497632);
    b = md5hh(b, c, d, a, bin[i + 10] || 0, 23, -1094730640);
    a = md5hh(a, b, c, d, bin[i + 13] || 0, 4, 681279174);
    d = md5hh(d, a, b, c, bin[i] || 0, 11, -358537222);
    c = md5hh(c, d, a, b, bin[i + 3] || 0, 16, -722521979);
    b = md5hh(b, c, d, a, bin[i + 6] || 0, 23, 76029189);
    a = md5hh(a, b, c, d, bin[i + 9] || 0, 4, -640364487);
    d = md5hh(d, a, b, c, bin[i + 12] || 0, 11, -421815835);
    c = md5hh(c, d, a, b, bin[i + 15] || 0, 16, 530742520);
    b = md5hh(b, c, d, a, bin[i + 2] || 0, 23, -995338651);

    a = md5ii(a, b, c, d, bin[i] || 0, 6, -198630844);
    d = md5ii(d, a, b, c, bin[i + 7] || 0, 10, 1126891415);
    c = md5ii(c, d, a, b, bin[i + 14] || 0, 15, -1416354905);
    b = md5ii(b, c, d, a, bin[i + 5] || 0, 21, -57434055);
    a = md5ii(a, b, c, d, bin[i + 12] || 0, 6, 1700485571);
    d = md5ii(d, a, b, c, bin[i + 3] || 0, 10, -1894986606);
    c = md5ii(c, d, a, b, bin[i + 10] || 0, 15, -1051523);
    b = md5ii(b, c, d, a, bin[i + 1] || 0, 21, -2054922799);
    a = md5ii(a, b, c, d, bin[i + 8] || 0, 6, 1873313359);
    d = md5ii(d, a, b, c, bin[i + 15] || 0, 10, -30611744);
    c = md5ii(c, d, a, b, bin[i + 6] || 0, 15, -1560198380);
    b = md5ii(b, c, d, a, bin[i + 13] || 0, 21, 1309151649);
    a = md5ii(a, b, c, d, bin[i + 4] || 0, 6, -145523070);
    d = md5ii(d, a, b, c, bin[i + 11] || 0, 10, -1120210379);
    c = md5ii(c, d, a, b, bin[i + 2] || 0, 15, 718787259);
    b = md5ii(b, c, d, a, bin[i + 9] || 0, 21, -343485551);

    a = safeAdd(a, olda);
    b = safeAdd(b, oldb);
    c = safeAdd(c, oldc);
    d = safeAdd(d, oldd);
  }

  const hexDigits = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 16; i++) {
    const byte = (([a, b, c, d][i >> 2] >> ((i % 4) * 8)) & 0xff);
    out += hexDigits.charAt((byte >> 4) & 0x0f) + hexDigits.charAt(byte & 0x0f);
  }
  return out;
}

const getEnv = (key: string, fallback: string): string => {
  const viteKey = `VITE_${key}`;
  try {
    const metaEnv = (new Function('return import.meta.env'))();
    if (metaEnv) {
      if (metaEnv[viteKey]) return metaEnv[viteKey] as string;
      if (metaEnv[key]) return metaEnv[key] as string;
    }
  } catch (e) {
    // ignore
  }
  if (typeof process !== 'undefined' && process.env) {
    if (process.env[viteKey]) return process.env[viteKey] as string;
    if (process.env[key]) return process.env[key] as string;
  }
  return fallback;
};

// For genuinely secret fields (merchant key, private key, API key,
// passphrase) only -- deliberately never reads a VITE_-prefixed variable
// the way getEnv() above does. This class is constructed both server-side
// (backend/routes/pos-gateway.js, where process.env is the real thing)
// and, for sandbox/demo checkouts, client-side (RevenueDashboard.tsx,
// SlidingSponsorStrip.tsx) -- Vite inlines any VITE_-prefixed variable
// verbatim into the shipped browser bundle, so a real secret must never
// be reachable via that pathway regardless of which caller constructs
// this service.
const getSecret = (key: string, fallback: string): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }
  return fallback;
};

const isProductionEnv = (): boolean => {
  return (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') ||
    (() => { try { return (new Function('return import.meta.env.PROD'))(); } catch (e) { return false; } })();
};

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
  // '10000100'/'46f0ee2a074f0' are Payfast's own public sandbox test
  // credentials -- a safe default outside production, but in production a
  // missing real env var must fail closed (empty string) rather than
  // silently building a live-looking payfast.co.za checkout with sandbox
  // credentials, same as backend/routes/pos-gateway.js's own ITN
  // verification already does for PAYFAST_MERCHANT_ID.
  private payfastConfig: PayfastConfig = {
    merchantId: getEnv('PAYFAST_MERCHANT_ID', isProductionEnv() ? '' : '10000100'),
    merchantKey: getSecret('PAYFAST_MERCHANT_KEY', isProductionEnv() ? '' : '46f0ee2a074f0'),
    sandbox: getEnv('PAYFAST_SANDBOX', isProductionEnv() ? 'false' : 'true') !== 'false',
    returnUrl: getEnv('PAYFAST_RETURN_URL', 'https://smme411.biz/payment-success'),
    cancelUrl: getEnv('PAYFAST_CANCEL_URL', 'https://smme411.biz/payment-cancel'),
    notifyUrl: getEnv('PAYFAST_NOTIFY_URL', 'https://smme411.biz/api/payments/payfast-itn')
  };

  // Same fail-closed-in-production treatment for Ozow. Note: this Ozow
  // branch is only ever reached from already-disclosed sandbox/demo UI
  // (RevenueDashboard.tsx/SlidingSponsorStrip.tsx's "Simulate Callback"
  // flows) -- generateOzowHash() below is a deterministic placeholder for
  // that sandbox flow, not Ozow's real documented signing algorithm, and
  // no real production caller depends on it (backend/routes/pos-
  // gateway.js only ever constructs this service with paymentMethod:
  // 'payfast').
  private ozowConfig: OzowConfig = {
    siteCode: getEnv('OZOW_SITE_CODE', isProductionEnv() ? '' : 'SMM-411-EFT'),
    privateKey: getSecret('OZOW_SECRET', isProductionEnv() ? '' : 'z9y8x7w6v5u4t3_fake'),
    apiKey: getSecret('OZOW_API_KEY', isProductionEnv() ? '' : 'api_ozow_securities_key_fake'),
    isTest: getEnv('OZOW_SANDBOX', isProductionEnv() ? 'false' : 'true') !== 'false',
    successUrl: getEnv('OZOW_SUCCESS_URL', 'https://smme411.biz/payment-success'),
    cancelUrl: getEnv('OZOW_CANCEL_URL', 'https://smme411.biz/payment-cancel'),
    errorUrl: getEnv('OZOW_ERROR_URL', 'https://smme411.biz/payment-error')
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
    
    // Append passphrase if configured
    const passphrase = getSecret('PAYFAST_PASSPHRASE', '');
    if (passphrase) {
      pfParamString += `&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`;
    }
    
    // Generate real MD5 hash of the parameters string
    return md5(pfParamString);
  }

  /**
   * Sandbox/demo placeholder only -- NOT Ozow's real documented hash
   * algorithm (that's HMAC-SHA512 over a specific field order, already
   * correctly implemented server-side for verifying INCOMING Ozow
   * webhooks in backend/routes/trust/payments.js). A URL built with this
   * hash will never be accepted by the real Ozow gateway; this exists
   * only so the sandbox "Simulate Callback" demo flow in
   * RevenueDashboard.tsx/SlidingSponsorStrip.tsx has a deterministic
   * value to round-trip locally.
   */
  private generateOzowHash(data: Record<string, string>): string {
    // In Ozow, we concatenate values in order: SiteCode + CountryCode + CurrencyCode + Amount + TransactionReference + SuccessUrl + PrivateKey
    const rawString = `${data.siteCode || ''}${data.countryCode || ''}${data.currencyCode || ''}${data.amount || ''}${data.transactionReference || ''}${data.successUrl || ''}${this.ozowConfig.privateKey || ''}`.toLowerCase();
    try {
      // Deterministic hex hash for browser/client-side execution
      return md5(`ozow_${rawString}`);
    } catch (e) {
      // fallback
    }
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
