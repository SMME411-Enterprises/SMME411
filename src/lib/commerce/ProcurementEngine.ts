/**
 * Procurement Engine - Coordinates wholesale quotes, maps available supplier ratings,
 * and handles order consolidation.
 */

import { inventoryEngine, PurchaseOrder, PurchaseOrderItem, SupplierQuote } from './InventoryEngine';

export class ProcurementEngine {
  
  /**
   * Illustrative wholesale price comparison -- no real-time quote request
   * is actually sent anywhere. unitPrice/totalPrice are derived from the
   * product's own real costPrice, but supplierName, rating, distance and
   * deliveryTime are synthetic example figures, not real quotes from an
   * actual wholesaler relationship. This used to name three real
   * companies (Jumbo Cash & Carry, Metro Cash & Carry, Tiger Brands) with
   * no actual account or ordering relationship behind any of them --
   * presenting illustrative discount percentages as if SMME411 had a
   * real commercial relationship with those specific wholesalers.
   */
  public async findBestSupplier(productId: string, quantity: number): Promise<SupplierQuote[]> {
    const list = await inventoryEngine.getInventory();
    const product = list.find(it => it.id === productId);
    if (!product) return [];

    return [
      {
        supplierId: 'sup-wholesaler-1',
        supplierName: 'Wholesaler A (example)',
        productId,
        unitPrice: Math.round(product.costPrice * 0.94 * 100) / 100, // 6% cheaper in bulk
        totalPrice: Math.round(product.costPrice * 0.94 * quantity * 100) / 100,
        deliveryTime: 2,
        rating: 4.6,
        distance: 4.8
      },
      {
        supplierId: 'sup-wholesaler-2',
        supplierName: 'Wholesaler B (example)',
        productId,
        unitPrice: Math.round(product.costPrice * 0.96 * 100) / 100, // 4% cheaper in bulk
        totalPrice: Math.round(product.costPrice * 0.96 * quantity * 100) / 100,
        deliveryTime: 1, // Next-day delivery
        rating: 4.2,
        distance: 8.5
      },
      {
        supplierId: 'sup-wholesaler-3',
        supplierName: 'Wholesaler C (example)',
        productId,
        unitPrice: Math.round(product.costPrice * 0.92 * 100) / 100, // 8% discount but further
        totalPrice: Math.round(product.costPrice * 0.92 * quantity * 100) / 100,
        deliveryTime: 4,
        rating: 4.8,
        distance: 14.2
      }
    ];
  }

  /**
   * Groups split, low-stock reorder lists by supplier ID and submits active purchase orders.
   */
  public async consolidateOrders(): Promise<PurchaseOrder[]> {
    // This triggers a scan of all items below minimum stock level, groups them, and commits POs
    const ordersSubmitted = await inventoryEngine.scanLowStockAndEmitOrders();
    return ordersSubmitted;
  }
}

export const procurementEngine = new ProcurementEngine();
