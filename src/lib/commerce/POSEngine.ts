import { safeStorage as localStorage } from '../safeStorage';

/**
 * POS Engine - Integrates product basket pricing calculations (15% ZAR VAT), 
 * handles smart payment routing, and constructs real-time daily reports.
 */

import { inventoryEngine } from './InventoryEngine';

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
  paymentMethod: 'cash' | 'card' | 'mobile' | 'wallet' | 'credit';
  paymentStatus: 'pending' | 'completed' | 'failed' | 'refunded';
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
  private TRANSACTIONS_KEY = 'smme411_local_txs_v1';

  // Seed default historical records for robust dashboard calculations
  private defaultTransactions: Transaction[] = [
    {
      id: 'TX-49219',
      items: [
        { productId: 'prod-001', productName: 'Tastic Rice 10kg', quantity: 2, unitPrice: 185.00, totalPrice: 370.00 }
      ],
      subtotal: 370.00,
      tax: 55.50,
      total: 425.50,
      paymentMethod: 'cash',
      paymentStatus: 'completed',
      createdAt: '2026-06-04T08:15:00Z',
      completedAt: '2026-06-04T08:15:30Z'
    },
    {
      id: 'TX-49220',
      items: [
        { productId: 'prod-004', productName: 'Albany Superior White Bread', quantity: 4, unitPrice: 19.50, totalPrice: 78.00 },
        { productId: 'prod-003', productName: 'Lucky Star Pilchards 400g', quantity: 3, unitPrice: 28.50, totalPrice: 85.50 }
      ],
      subtotal: 163.50,
      tax: 24.53,
      total: 188.03,
      paymentMethod: 'wallet',
      paymentStatus: 'completed',
      createdAt: '2026-06-04T11:42:00Z',
      completedAt: '2026-06-04T11:42:45Z'
    },
    {
      id: 'TX-49221',
      items: [
        { productId: 'prod-001', productName: 'Tastic Rice 10kg', quantity: 1, unitPrice: 185.00, totalPrice: 185.00 },
        { productId: 'prod-003', productName: 'Lucky Star Pilchards 400g', quantity: 10, unitPrice: 28.50, totalPrice: 285.00 },
        { productId: 'prod-005', productName: 'Coca-Cola Can Original 330ml', quantity: 12, unitPrice: 14.00, totalPrice: 168.00 }
      ],
      subtotal: 638.00,
      tax: 95.70,
      total: 733.70,
      paymentMethod: 'card',
      paymentStatus: 'completed',
      createdAt: '2026-06-04T15:10:00Z',
      completedAt: '2016-06-04T15:11:00Z'
    }
  ];

  constructor() {
    if (!localStorage.getItem(this.TRANSACTIONS_KEY)) {
      localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(this.defaultTransactions));
    }
  }

  public async getTransactions(): Promise<Transaction[]> {
    const data = localStorage.getItem(this.TRANSACTIONS_KEY);
    return data ? JSON.parse(data) : [];
  }

  public async saveTransactions(txs: Transaction[]): Promise<void> {
    localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(txs));
  }

  /**
   * Submits a POS transaction, reserves stock & decrements inventory counts.
   */
  public async createTransaction(
    items: TransactionItem[], 
    paymentMethod: 'cash' | 'card' | 'mobile' | 'wallet' | 'credit',
    customerName?: string
  ): Promise<Transaction> {
    if (items.length === 0) throw new Error('Transaction basket cannot be empty.');

    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = Math.round(subtotal * 0.15 * 100) / 100; // 15% South African VAT
    const total = subtotal + tax;

    // Build the transaction structure
    const transaction: Transaction = {
      id: `TX-${Math.floor(10000 + Math.random() * 90000)}`,
      items,
      subtotal,
      tax,
      total,
      paymentMethod,
      paymentStatus: 'pending',
      customerName: customerName || 'Walk-In Customer',
      createdAt: new Date().toISOString()
    };

    // 1. Double check and decrement inventory first to prevent double-selling
    for (const item of items) {
      await inventoryEngine.recordSale(item.productId, item.quantity);
    }

    // 2. Settlement status depends on the method. Cash, wallet (balance
    // already checked by the caller), card and mobile/EFT all settle on a
    // channel outside this app (the trader's hand, their own physical
    // Speedpoint terminal, or an external EFT/QR app) at the moment the
    // trader records the sale here, so 'completed' reflects something that
    // genuinely already happened. Informal supplier credit is the one
    // exception: no payment has actually been received yet -- it's an IOU --
    // so marking it 'completed' would fabricate revenue that hasn't come in.
    if (paymentMethod === 'credit') {
      transaction.paymentStatus = 'pending';
    } else {
      transaction.paymentStatus = 'completed';
      transaction.completedAt = new Date().toISOString();
    }

    // 3. Save inside local transactions array
    const txs = await this.getTransactions();
    txs.unshift(transaction);
    await this.saveTransactions(txs);

    // 4. Only a genuinely completed (paid) sale should nudge the trust index
    // -- an outstanding credit sale hasn't been paid yet and must not.
    if (transaction.paymentStatus === 'completed') {
      const currentScore = parseInt(localStorage.getItem('smme411_trust_score') || '420');
      localStorage.setItem('smme411_trust_score', (currentScore + 3).toString());
    }

    return transaction;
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
    const methodCounters: Record<string, number> = { cash: 0, card: 0, mobile: 0, wallet: 0, credit: 0 };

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

  public async clearTransactions(): Promise<void> {
    await this.saveTransactions([]);
  }
}

export const posEngine = new POSEngine();
