import { safeStorage as localStorage } from '../safeStorage';

/**
 * Core Commerce Inventory Engine with robust LocalStorage synchronization
 */

export interface InventoryItem {
  id: string;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  minStockLevel: number;
  maxStockLevel: number;
  unitPrice: number;
  costPrice: number;
  supplierId: string;
  lastRestocked: string;
  expiryDate?: string;
  batchNumber?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'sale' | 'purchase' | 'return' | 'adjustment' | 'transfer';
  quantity: number;
  previousStock: number;
  newStock: number;
  reference: string;
  createdAt: string;
  createdBy: string;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseOrderItem[];
  status: 'draft' | 'submitted' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  totalAmount: number;
  expectedDelivery: string;
  actualDelivery?: string;
  createdAt: string;
}

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SupplierQuote {
  supplierId: string;
  supplierName: string;
  productId: string;
  unitPrice: number;
  totalPrice: number;
  deliveryTime: number; // in days
  rating: number; // star rating out of 5
  distance: number; // in km
}

export class InventoryEngine {
  private STORAGE_KEY = 'smme411_local_inventory_v1';
  private MOVEMENTS_KEY = 'smme411_local_stock_movements_v1';
  private ORDERS_KEY = 'smme411_local_purchase_orders_v1';

  // Seed default inventory for township Spazas if none exist
  private defaultItems: InventoryItem[] = [
    {
      id: 'prod-001',
      productName: 'Tastic Rice 10kg',
      sku: 'SKU-TAS-10KG',
      category: 'Grains & Pantry',
      currentStock: 14,
      minStockLevel: 5,
      maxStockLevel: 40,
      unitPrice: 185.00,
      costPrice: 155.00,
      supplierId: 'sup-jumbo',
      lastRestocked: '2026-06-01'
    },
    {
      id: 'prod-002',
      productName: 'Selati White Sugar 10kg',
      sku: 'SKU-SEL-SHUG',
      category: 'Grains & Pantry',
      currentStock: 3, // Low stock triggers!
      minStockLevel: 8,
      maxStockLevel: 30,
      unitPrice: 199.00,
      costPrice: 168.00,
      supplierId: 'sup-metro',
      lastRestocked: '2026-05-28'
    },
    {
      id: 'prod-003',
      productName: 'Lucky Star Pilchards 400g',
      sku: 'SKU-LUC-PIL',
      category: 'Canned Goods',
      currentStock: 45,
      minStockLevel: 15,
      maxStockLevel: 100,
      unitPrice: 28.50,
      costPrice: 21.00,
      supplierId: 'sup-jumbo',
      lastRestocked: '2026-05-24'
    },
    {
      id: 'prod-004',
      productName: 'Albany Superior White Bread',
      sku: 'SKU-ALB-WHITE',
      category: 'Bakery',
      currentStock: 22,
      minStockLevel: 10,
      maxStockLevel: 50,
      unitPrice: 19.50,
      costPrice: 15.00,
      supplierId: 'sup-tigerbrand',
      lastRestocked: '2026-06-03'
    },
    {
      id: 'prod-005',
      productName: 'Coca-Cola Can Original 330ml',
      sku: 'SKU-COKE-330',
      category: 'beverages',
      currentStock: 4, // low stock
      minStockLevel: 24,
      maxStockLevel: 120,
      unitPrice: 14.00,
      costPrice: 10.50,
      supplierId: 'sup-abi',
      lastRestocked: '2026-06-02'
    }
  ];

  constructor() {
    if (!localStorage.getItem(this.STORAGE_KEY)) {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.defaultItems));
    }
    if (!localStorage.getItem(this.MOVEMENTS_KEY)) {
      localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.ORDERS_KEY)) {
      localStorage.setItem(this.ORDERS_KEY, JSON.stringify([]));
    }
  }

  public async getInventory(): Promise<InventoryItem[]> {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  public async getInventoryItem(itemId: string): Promise<InventoryItem | undefined> {
    const list = await this.getInventory();
    return list.find(it => it.id === itemId);
  }

  public async getMovements(): Promise<StockMovement[]> {
    const data = localStorage.getItem(this.MOVEMENTS_KEY);
    return data ? JSON.parse(data) : [];
  }

  public async saveInventory(items: InventoryItem[]): Promise<void> {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
  }

  public async removeInventoryItem(productId: string): Promise<boolean> {
    const list = await this.getInventory();
    const newList = list.filter(p => p.id !== productId && p.productName !== productId);
    if (newList.length < list.length) {
      await this.saveInventory(newList);
      return true;
    }
    return false;
  }

  public async adjustStock(productId: string, deltaQuantity: number): Promise<InventoryItem> {
    const list = await this.getInventory();
    const idx = list.findIndex(p => p.id === productId || p.productName === productId);
    if (idx === -1) throw new Error(`Product not found with identifier ${productId}`);
    
    const product = list[idx];
    const previousStock = product.currentStock;
    const newStock = Math.max(0, previousStock + deltaQuantity);
    
    product.currentStock = newStock;
    if (deltaQuantity > 0) {
      product.lastRestocked = new Date().toISOString().split('T')[0];
    }
    await this.saveInventory(list);

    // Save stock movement log
    const movement: StockMovement = {
      id: `MOV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: product.id,
      productName: product.productName,
      type: deltaQuantity >= 0 ? 'adjustment' : 'sale',
      quantity: Math.abs(deltaQuantity),
      previousStock,
      newStock,
      reference: `ADJ-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      createdBy: 'INVENTORY_MANAGER'
    };

    const movements = await this.getMovements();
    movements.unshift(movement);
    localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(movements));

    return product;
  }

  public async addInventoryItem(item: Omit<InventoryItem, 'id'>): Promise<InventoryItem> {
    const list = await this.getInventory();
    const newItem: InventoryItem = {
      ...item,
      id: `prod-${Math.floor(1000 + Math.random() * 9000)}`
    };
    list.push(newItem);
    await this.saveInventory(list);
    return newItem;
  }

  /**
   * Records a retail sale, updating current stock volumes immediately
   */
  public async recordSale(productId: string, quantity: number): Promise<StockMovement> {
    const list = await this.getInventory();
    const idx = list.findIndex(p => p.id === productId);

    if (idx === -1) throw new Error(`Product not found with ID ${productId}`);
    const product = list[idx];

    if (product.currentStock < quantity) {
      throw new Error(`Insufficient stock for ${product.productName}. Available: ${product.currentStock}`);
    }

    const previousStock = product.currentStock;
    const newStock = previousStock - quantity;
    
    // Update inventory
    product.currentStock = newStock;
    await this.saveInventory(list);

    // Save stock movement log
    const movement: StockMovement = {
      id: `MOV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId,
      productName: product.productName,
      type: 'sale',
      quantity,
      previousStock,
      newStock,
      reference: `SALE-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      createdBy: 'TRADER_POS'
    };

    const movements = await this.getMovements();
    movements.unshift(movement);
    localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(movements));

    return movement;
  }

  /**
   * Performs replenishment restock
   */
  public async recordRestock(productId: string, quantity: number, source: string = 'restock'): Promise<StockMovement> {
    const list = await this.getInventory();
    const idx = list.findIndex(p => p.id === productId);

    if (idx === -1) throw new Error(`Product not found`);
    const product = list[idx];

    const previousStock = product.currentStock;
    const newStock = previousStock + quantity;

    product.currentStock = newStock;
    product.lastRestocked = new Date().toISOString().split('T')[0];
    await this.saveInventory(list);

    const movement: StockMovement = {
      id: `MOV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId,
      productName: product.productName,
      type: 'purchase',
      quantity,
      previousStock,
      newStock,
      reference: `RESTOCK-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      createdBy: 'PROCURE_WIDGET'
    };

    const movements = await this.getMovements();
    movements.unshift(movement);
    localStorage.setItem(this.MOVEMENTS_KEY, JSON.stringify(movements));

    return movement;
  }

  /**
   * Scans and auto reorders low items
   */
  public async scanLowStockAndEmitOrders(): Promise<PurchaseOrder[]> {
    const list = await this.getInventory();
    const lowStock = list.filter(item => item.currentStock <= item.minStockLevel);
    const purchaseOrders: PurchaseOrder[] = [];

    // Group items by their Supplier
    const grouped: Record<string, InventoryItem[]> = {};
    for (const item of lowStock) {
      if (!grouped[item.supplierId]) grouped[item.supplierId] = [];
      grouped[item.supplierId].push(item);
    }

    const suppliersMeta: Record<string, string> = {
      'sup-jumbo': 'Jumbo Cash & Carry Cape Town',
      'sup-metro': 'Metro Cash & Carry Hub',
      'sup-abi': 'ABI Beverages Depot',
      'sup-tigerbrand': 'Tiger Brands Distribution'
    };

    const currentOrders = await this.getPurchaseOrders();

    for (const [suppId, items] of Object.entries(grouped)) {
      const pItems: PurchaseOrderItem[] = items.map(item => {
        const reorderQty = item.maxStockLevel - item.currentStock;
        return {
          productId: item.id,
          productName: item.productName,
          quantity: reorderQty,
          unitPrice: item.costPrice,
          totalPrice: reorderQty * item.costPrice
        };
      });

      const totalAmount = pItems.reduce((sum, current) => sum + current.totalPrice, 0);
      const expectedDelivery = new Date();
      expectedDelivery.setDate(expectedDelivery.getDate() + 2); // 2 days in sandbox

      const newOrder: PurchaseOrder = {
        id: `PO-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
        supplierId: suppId,
        supplierName: suppliersMeta[suppId] || 'Associated Wholesalers Consortium',
        items: pItems,
        status: 'submitted',
        totalAmount,
        expectedDelivery: expectedDelivery.toISOString().split('T')[0],
        createdAt: new Date().toISOString()
      };

      purchaseOrders.push(newOrder);
      currentOrders.unshift(newOrder);
    }

    localStorage.setItem(this.ORDERS_KEY, JSON.stringify(currentOrders));
    return purchaseOrders;
  }

  public async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    const data = localStorage.getItem(this.ORDERS_KEY);
    return data ? JSON.parse(data) : [];
  }

  public async clearPurchaseOrders(): Promise<void> {
    localStorage.setItem(this.ORDERS_KEY, JSON.stringify([]));
  }
}

export const inventoryEngine = new InventoryEngine();
