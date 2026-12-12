/**
 * PosCalculator.ts
 * Reusable utility class for Point-of-Sale (POS) order totals, discounts, Kazang VAS commission, and receipt formatting.
 */

export interface PosLineItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  isTaxExempt?: boolean;
}

export interface PosOrderSummary {
  subtotal: number;
  taxExemptTotal: number;
  taxableTotal: number;
  vatAmount: number;
  discountAmount: number;
  grandTotal: number;
  itemCount: number;
}

export interface KazangVasTransaction {
  serviceType: 'airtime' | 'electricity' | 'bill_payment' | 'lotto';
  amount: number;
  commissionRatePct: number;
  customerCell?: string;
  meterNumber?: string;
}

export interface KazangVasResult {
  amount: number;
  commissionEarned: number;
  netSettlement: number;
  transactionRef: string;
}

export class PosCalculator {
  /**
   * Calculates detailed line item subtotal, tax breakdown, discount, and grand total for a POS sale.
   */
  static calculateOrderTotal(
    items: PosLineItem[],
    discountPercentage: number = 0,
    vatRatePct: number = 15
  ): PosOrderSummary {
    let subtotal = 0;
    let taxExemptTotal = 0;
    let taxableTotal = 0;
    let itemCount = 0;

    for (const item of items) {
      const lineTotal = item.quantity * item.unitPrice;
      subtotal += lineTotal;
      itemCount += item.quantity;

      if (item.isTaxExempt) {
        taxExemptTotal += lineTotal;
      } else {
        taxableTotal += lineTotal;
      }
    }

    const discountAmount = Math.round(subtotal * (Math.max(0, discountPercentage) / 100));
    const discountedTaxable = Math.max(0, taxableTotal - discountAmount);
    
    // VAT portion calculation from VAT-inclusive taxable amount
    const vatAmount = Math.round(discountedTaxable * (vatRatePct / (100 + vatRatePct)));
    const grandTotal = Math.max(0, subtotal - discountAmount);

    return {
      subtotal: Math.round(subtotal),
      taxExemptTotal: Math.round(taxExemptTotal),
      taxableTotal: Math.round(taxableTotal),
      vatAmount,
      discountAmount,
      grandTotal: Math.round(grandTotal),
      itemCount
    };
  }

  /**
   * Calculates merchant commission earned on Kazang VAS sales (Airtime, Electricity, Bills, Lotto).
   */
  static processKazangVas(vas: KazangVasTransaction): KazangVasResult {
    const amount = Math.max(0, vas.amount);
    const defaultRates: Record<string, number> = {
      airtime: 4.5,
      electricity: 2.0,
      bill_payment: 1.5,
      lotto: 5.0
    };

    const rate = vas.commissionRatePct || defaultRates[vas.serviceType] || 2.5;
    const commissionEarned = Math.round((amount * rate) / 100 * 100) / 100;
    const netSettlement = Math.round((amount - commissionEarned) * 100) / 100;
    const transactionRef = `KZ-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

    return {
      amount,
      commissionEarned,
      netSettlement,
      transactionRef
    };
  }

  /**
   * Generates formatted digital text receipt representation
   */
  static generateDigitalReceipt(
    merchantName: string,
    orderSummary: PosOrderSummary,
    items: PosLineItem[],
    paymentMethod: 'CASH' | 'CARD' | 'KAZANG_WALLET' | 'TAP_ON_PHONE' = 'CASH'
  ): string {
    const timestamp = new Date().toLocaleString('en-ZA');
    let receipt = `======================================\n`;
    receipt += `        ${merchantName.toUpperCase()}\n`;
    receipt += `         KASI DIGITAL POS RECEIPT\n`;
    receipt += `Date: ${timestamp}\n`;
    receipt += `Payment Method: ${paymentMethod}\n`;
    receipt += `======================================\n`;

    for (const item of items) {
      receipt += `${item.name.padEnd(22)} x${item.quantity}  R${(item.quantity * item.unitPrice).toFixed(2)}\n`;
    }

    receipt += `--------------------------------------\n`;
    receipt += `Subtotal:              R${orderSummary.subtotal.toFixed(2)}\n`;
    if (orderSummary.discountAmount > 0) {
      receipt += `Discount:             -R${orderSummary.discountAmount.toFixed(2)}\n`;
    }
    receipt += `VAT Included (15%):    R${orderSummary.vatAmount.toFixed(2)}\n`;
    receipt += `--------------------------------------\n`;
    receipt += `TOTAL PAID:            R${orderSummary.grandTotal.toFixed(2)}\n`;
    receipt += `======================================\n`;
    receipt += `Thank you for supporting Local Kasi SMMEs!\n`;

    return receipt;
  }
}
