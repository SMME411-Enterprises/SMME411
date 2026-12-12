/**
 * POS Engine - Integrates product basket pricing calculations (15% ZAR VAT),
 * handles smart payment routing, and constructs real-time daily reports.
 *
 * This used to keep every transaction in browser localStorage only, with
 * no backend table backing POS sales history at all -- a trader using the
 * POS from a phone and a tablet got two entirely separate sales
 * histories, and clearing site data (or switching devices) permanently
 * wiped the trader's whole sales history with no server-side recovery
 * path. Every transaction now lives in the real pos_transactions table
 * (backend/routes/pos-transactions.js, 468_wallet_and_pos_sync.sql).
 */

import { inventoryEngine } from './InventoryEngine';
import { api } from '../api/APIClient';

export interface TransactionItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Transaction {
  id: string;
  items: TransactionItem[];
  subtotal: number;
  tax: number; // 15% VAT
  total: number;
  paymentMethod: 'cash' | 'card' | 'mobile' | 'wallet' | 'credit' | 'gateway_link';
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
  gatewayPaymentId?: string;
  customerId?: string;
  customerName?: string;
  createdAt: string;
  completedAt?: string;
}

export interface DailySalesReport {
  date: string;
  totalSales: number;
  transactionCount: number;
  averageTicket: number;
  topProducts: { name: string; quantity: number; revenue: number }[];
  paymentBreakdown: Record<string, number>;
  hourlyBreakdown: { hour: string; total: number; count: number }[];
}

export class POSEngine {
  public async getTransactions(): Promise<Transaction[]> {
    const res = await api.get<{ success: boolean; transactions: Transaction[] }>('/pos-transactions');
    return res.transactions;
  }

  /**
   * Submits a POS transaction, reserves stock & decrements inventory counts.
   */
  public async createTransaction(
    items: TransactionItem[],
    paymentMethod: 'cash' | 'card' | 'mobile' | 'wallet' | 'credit' | 'gateway_link',
    customerName?: string
  ): Promise<Transaction> {
    if (items.length === 0) throw new Error('Transaction basket cannot be empty.');

    // 1. Double check and decrement inventory first to prevent double-selling
    for (const item of items) {
      await inventoryEngine.recordSale(item.productId, item.quantity);
    }

    // 2. Record the real transaction server-side. Settlement status
    // depends on the method -- cash, wallet (balance already checked by
    // the caller), card and mobile/EFT all settle on a channel outside
    // this app (the trader's hand, their own physical Speedpoint
    // terminal, or an external EFT/QR app) at the moment the trader
    // records the sale here, so 'completed' reflects something that
    // genuinely already happened. Informal supplier credit is the one
    // exception: no payment has actually been received yet -- it's an
    // IOU -- so marking it 'completed' would fabricate revenue that
    // hasn't come in. 'gateway_link' is the other exception, for the
    // opposite reason: THIS app is the payment channel (a real Payfast
    // pay-by-link/QR checkout, see initiateGatewayPayment below), so
    // there is no external channel to defer to -- it stays 'pending'
    // until Payfast's own signed webhook confirms the money actually
    // arrived. The backend applies this same rule server-side.
    const res = await api.post<{ success: boolean; transaction: Transaction }>('/pos-transactions', {
      items,
      paymentMethod,
      customerName
    });

    // This used to bump a 'smme411_trust_score' localStorage shadow value
    // on every completed sale -- a second, local-only trust score that
    // silently diverged from the real, backend-persisted
    // businesses.trust_score shown everywhere else in the app (AI Advisor,
    // Trust Centre, Compliance). No backend route exists yet to award real
    // trust points for a POS sale recorded here (the real path for that is
    // the ledger tab's POST /business/ledger, which does compute a real
    // server-side trustScoreBonus) -- so this intentionally does not
    // fabricate a local substitute.

    return res.transaction;
  }

  /**
   * Starts a real Payfast pay-by-link/QR checkout for a 'gateway_link'
   * transaction that was just created (still 'pending'). Returns a
   * redirect URL the trader can show as a QR code or open directly on the
   * customer's device.
   */
  public async initiateGatewayPayment(localTransactionId: string, amount: number): Promise<{ redirectUrl: string; paymentId: string }> {
    const res = await api.post<{ success: boolean; redirectUrl: string; paymentId: string; error?: string }>(
      '/pos-gateway/initiate',
      { amount, localTransactionId }
    );
    if (!res.success) {
      throw new Error(res.error || 'Could not initiate gateway payment');
    }

    await api.post(`/pos-transactions/${localTransactionId}/gateway-payment-id`, { gatewayPaymentId: res.paymentId });

    return { redirectUrl: res.redirectUrl, paymentId: res.paymentId };
  }

  /**
   * Polls the real, webhook-confirmed status of a 'gateway_link'
   * transaction. backend/routes/pos-gateway.js's ITN handler already
   * marks the real pos_transactions row completed server-side the moment
   * Payfast confirms -- this just reports that status back; the caller
   * re-fetches getTransactions()/getDailySales() afterward to see the
   * now-completed transaction, rather than this patching a local copy.
   */
  public async refreshGatewayPaymentStatus(localTransactionId: string): Promise<Transaction['paymentStatus']> {
    const res = await api.get<{ success: boolean; status: 'pending' | 'completed' | 'failed' | 'cancelled'; error?: string }>(
      `/pos-gateway/status/${localTransactionId}`
    );
    if (!res.success) {
      return 'pending';
    }
    if (res.status === 'cancelled') {
      return 'failed';
    }
    return res.status;
  }

  /**
   * Generates POS Reports with graphs data and averages
   */
  public async getDailySales(): Promise<DailySalesReport> {
    const all = await this.getTransactions();
    const todayStr = new Date().toISOString().split('T')[0];

    // Filter to transactions completed on current calendar date
    const todayTxs = all.filter(t =>
      t.createdAt.startsWith(todayStr) && t.paymentStatus === 'completed'
    );

    const totalSales = todayTxs.reduce((sum, t) => sum + t.total, 0);
    const transactionCount = todayTxs.length;
    const averageTicket = transactionCount > 0 ? totalSales / transactionCount : 0;

    // Count top-selling items
    const productCounters: Record<string, { qty: number; rev: number }> = {};
    const methodCounters: Record<string, number> = { cash: 0, card: 0, mobile: 0, wallet: 0, credit: 0, gateway_link: 0 };

    for (const tx of todayTxs) {
      methodCounters[tx.paymentMethod] = (methodCounters[tx.paymentMethod] || 0) + tx.total;
      for (const item of tx.items) {
        if (!productCounters[item.productName]) {
          productCounters[item.productName] = { qty: 0, rev: 0 };
        }
        productCounters[item.productName].qty += item.quantity;
        productCounters[item.productName].rev += item.totalPrice;
      }
    }

    const topProducts = Object.entries(productCounters)
      .map(([name, stat]) => ({ name, quantity: stat.qty, revenue: stat.rev }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // Create hourly buckets (00:00 to 23:00)
    const hourlyMap: Record<string, { total: number; count: number }> = {};
    for (let h = 6; h <= 21; h++) {
      const hStr = h < 10 ? `0${h}:00` : `${h}:00`;
      hourlyMap[hStr] = { total: 0, count: 0 };
    }

    for (const tx of todayTxs) {
      const dateObj = new Date(tx.createdAt);
      const hourVal = dateObj.getHours();
      const bucketStr = hourVal < 10 ? `0${hourVal}:00` : `${hourVal}:00`;

      if (!hourlyMap[bucketStr]) {
        hourlyMap[bucketStr] = { total: 0, count: 0 };
      }
      hourlyMap[bucketStr].total += tx.total;
      hourlyMap[bucketStr].count += 1;
    }

    const hourlyBreakdown = Object.entries(hourlyMap).map(([hour, stat]) => ({
      hour,
      total: Math.round(stat.total * 100) / 100,
      count: stat.count
    })).sort((a, b) => a.hour.localeCompare(b.hour));

    return {
      date: todayStr,
      totalSales: Math.round(totalSales * 100) / 100,
      transactionCount,
      averageTicket: Math.round(averageTicket * 100) / 100,
      topProducts,
      paymentBreakdown: methodCounters,
      hourlyBreakdown
    };
  }
}

export const posEngine = new POSEngine();
