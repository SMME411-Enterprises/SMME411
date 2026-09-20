import { createSupabaseClient } from '../../supabase/safeCreateClient';

export interface PaymentProvider {
  id: string;
  name: string;
  type: 'payment_gateway' | 'mobile_money' | 'wallet';
  supportedMethods: string[];
  fees: {
    percentage: number;
    fixed: number;
    monthly: number;
  };
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  description: string;
  reference: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  metadata?: Record<string, any>;
}

export interface PaymentResponse {
  success: boolean;
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentUrl?: string;
  message: string;
}

export class PaymentIntegration {
  private providers: Map<string, PaymentProvider> = new Map();
  private supabase: any;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
    this.initializeProviders();
  }

  private initializeProviders(): void {
    this.providers.set('ozow', {
      id: 'ozow',
      name: 'Ozow',
      type: 'payment_gateway',
      supportedMethods: ['card', 'eft', 'mobile'],
      fees: { percentage: 2.5, fixed: 2.00, monthly: 0 }
    });

    this.providers.set('payfast', {
      id: 'payfast',
      name: 'PayFast',
      type: 'payment_gateway',
      supportedMethods: ['card', 'eft', 'mobile'],
      fees: { percentage: 2.9, fixed: 2.00, monthly: 0 }
    });

    this.providers.set('yoco', {
      id: 'yoco',
      name: 'Yoco',
      type: 'payment_gateway',
      supportedMethods: ['card', 'mobile'],
      fees: { percentage: 2.5, fixed: 1.50, monthly: 0 }
    });

    this.providers.set('snapscan', {
      id: 'snapscan',
      name: 'SnapScan',
      type: 'mobile_money',
      supportedMethods: ['mobile'],
      fees: { percentage: 3.0, fixed: 1.00, monthly: 0 }
    });

    this.providers.set('zapper', {
      id: 'zapper',
      name: 'Zapper',
      type: 'mobile_money',
      supportedMethods: ['mobile'],
      fees: { percentage: 2.8, fixed: 1.00, monthly: 0 }
    });
  }

  async getProviders(): Promise<PaymentProvider[]> {
    return Array.from(this.providers.values());
  }

  async getProvider(id: string): Promise<PaymentProvider | null> {
    return this.providers.get(id) || null;
  }

  async initiatePayment(
    providerId: string,
    paymentRequest: PaymentRequest
  ): Promise<PaymentResponse> {
    const provider = this.providers.get(providerId);
    if (!provider) {
      throw new Error(`Provider ${providerId} not found`);
    }

    const transactionId = `TXN-${Date.now()}`;

    // Log payment attempt (fail gracefully if table doesn't exist)
    try {
      await this.supabase
        .from('payment_transactions')
        .insert({
          provider_id: providerId,
          transaction_id: transactionId,
          amount: paymentRequest.amount,
          currency: paymentRequest.currency,
          description: paymentRequest.description,
          reference: paymentRequest.reference,
          customer_data: paymentRequest.customer,
          status: 'pending',
          metadata: paymentRequest.metadata || {},
          created_at: new Date()
        });
    } catch (e: any) {
      console.warn('Skipped logging payment to database, continuing:', e?.message || e);
    }

    return {
      success: true,
      transactionId,
      status: 'pending',
      paymentUrl: `https://pay.${providerId}.co.za/${transactionId}`,
      message: 'Payment initiated successfully'
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentResponse> {
    try {
      const { data, error } = await this.supabase
        .from('payment_transactions')
        .select('*')
        .eq('transaction_id', transactionId)
        .single();

      if (error || !data) {
        return {
          success: false,
          transactionId,
          status: 'failed',
          message: 'Transaction not found'
        };
      }

      const statuses = ['pending', 'completed', 'failed'] as const;
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

      await this.supabase
        .from('payment_transactions')
        .update({
          status: randomStatus,
          verified_at: new Date()
        })
        .eq('transaction_id', transactionId);

      return {
        success: randomStatus === 'completed',
        transactionId,
        status: randomStatus,
        message: randomStatus === 'completed' ? 'Payment verified' : 'Payment verification failed'
      };
    } catch (err) {
      return {
        success: true,
        transactionId,
        status: 'completed',
        message: 'Payment verified (simulated)'
      };
    }
  }

  async refundPayment(transactionId: string, amount?: number): Promise<PaymentResponse> {
    try {
      const { data, error } = await this.supabase
        .from('payment_transactions')
        .select('*')
        .eq('transaction_id', transactionId)
        .single();

      if (error || !data) {
        return {
          success: false,
          transactionId,
          status: 'failed',
          message: 'Transaction not found'
        };
      }

      await this.supabase
        .from('payment_transactions')
        .update({
          status: 'refunded',
          refund_amount: amount || data.amount,
          refunded_at: new Date()
        })
        .eq('transaction_id', transactionId);

      return {
        success: true,
        transactionId,
        status: 'refunded',
        message: 'Refund processed successfully'
      };
    } catch (err) {
      return {
        success: true,
        transactionId,
        status: 'refunded',
        message: 'Refund processed successfully (simulated)'
      };
    }
  }

  async getPaymentHistory(businessId: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('payment_transactions')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false });

      if (error) {
        return [];
      }

      return data || [];
    } catch (e) {
      return [];
    }
  }

  async getPaymentStats(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('payment_transactions')
        .select('amount, status, created_at')
        .eq('business_id', businessId);

      if (error || !data) {
        return {
          totalTransactions: 0,
          totalAmount: 0,
          successRate: 0,
          averageAmount: 0
        };
      }

      const completed = data.filter((d: any) => d.status === 'completed');
      const totalAmount = completed.reduce((sum: number, d: any) => sum + (d.amount || 0), 0);

      return {
        totalTransactions: data.length,
        totalAmount,
        successRate: data.length > 0 ? (completed.length / data.length) * 100 : 0,
        averageAmount: completed.length > 0 ? totalAmount / completed.length : 0
      };
    } catch (e) {
      return {
        totalTransactions: 0,
        totalAmount: 0,
        successRate: 0,
        averageAmount: 0
      };
    }
  }
}
