import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Layers, 
  Truck, 
  ShoppingCart, 
  Plus, 
  Minus, 
  CheckCircle, 
  AlertTriangle, 
  Search, 
  RefreshCw, 
  DollarSign, 
  ChevronRight, 
  Sliders, 
  Tag, 
  TrendingUp, 
  Calendar,
  Sparkles,
  Info,
  Trash2,
  QrCode,
  Printer,
  Receipt,
  Zap,
  CheckCircle2,
  MessageSquare,
  Smartphone,
  X
} from 'lucide-react';

import { inventoryEngine, InventoryItem, StockMovement, PurchaseOrder } from '../../lib/commerce/InventoryEngine';
import { posEngine, Transaction, TransactionItem, DailySalesReport } from '../../lib/commerce/POSEngine';
import { procurementEngine } from '../../lib/commerce/ProcurementEngine';
import { walletEngine } from '../../lib/wallet/WalletEngine';
import { parseApiErrorMessage } from '../../lib/api/APIClient';
import { safeStorage as localStorage } from '../../lib/safeStorage';
import { useQRCode } from '../../lib/qr/useQRCode';
import { Card } from '../ui/Card';
import { ModalShell } from '../ui/ModalShell';

// Renders the real Payfast redirect URL as a scannable QR code, reusing the
// same QR generator as the rest of the app (src/lib/qr/qrUtility.ts).
function GatewayPaymentQR({ redirectUrl }: { redirectUrl: string }) {
  const { qrDataUrl, loading } = useQRCode(redirectUrl, { width: 220 });
  if (loading || !qrDataUrl) {
    return <div className="w-[220px] h-[220px] mx-auto bg-slate-950 rounded-xl animate-pulse" />;
  }
  return <img src={qrDataUrl} alt="Scan to pay" className="w-[220px] h-[220px] mx-auto rounded-xl bg-white p-2" />;
}

interface CoreCommerceDashboardProps {
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToWallet?: () => void;
}

export function CoreCommerceDashboard({ triggerNotification, onNavigateToWallet }: CoreCommerceDashboardProps) {
  // Navigation tabs of the commerce block
  const [subTab, setSubTab] = useState<'pos' | 'inventory' | 'procure'>('pos');

  // Common data states
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [dailyReport, setDailyReport] = useState<DailySalesReport | null>(null);

  // POS State
  const [posCart, setPosCart] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile' | 'wallet' | 'credit' | 'gateway_link'>('cash');
  const [posSearchSearch, setPosSearchSearch] = useState('');
  const [cashTendered, setCashTendered] = useState<number | ''>('');
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [lastReceiptData, setLastReceiptData] = useState<{
    txId: string;
    items: any[];
    subtotal: number;
    tax: number;
    total: number;
    customer: string;
    method: string;
    cashTendered?: number;
    changeDue?: number;
    timestamp: string;
  } | null>(null);

  // Real Payfast pay-by-link/QR checkout for traders with no card machine
  // of their own -- unlike every other payment method here, THIS app is the
  // payment channel, so the sale stays 'pending' until a real webhook
  // confirms the money actually arrived (see POSEngine.initiateGatewayPayment).
  const [gatewayCheckout, setGatewayCheckout] = useState<{
    transactionId: string;
    redirectUrl: string;
    amount: number;
  } | null>(null);
  const [gatewayStatus, setGatewayStatus] = useState<'pending' | 'completed' | 'failed'>('pending');
  const [gatewayChecking, setGatewayChecking] = useState(false);

  const handleSimulateScan = () => {
    if (inventory.length === 0) return;
    const inStockItems = inventory.filter(i => i.currentStock > 0);
    if (inStockItems.length === 0) return;
    const randomProduct = inStockItems[Math.floor(Math.random() * inStockItems.length)];
    if (randomProduct) {
      handleAddToCart(randomProduct.id);
      if (triggerNotification) {
        triggerNotification("Simulated Scan (no scanner connected) 🔍", `Added random in-stock item: ${randomProduct.productName} (R${randomProduct.unitPrice.toFixed(2)})`, "success");
      }
    }
  };

  // Inventory filter
  const [inventoryFilter, setInventoryFilter] = useState('all'); // all, low, category
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Adding new product state
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    productName: '',
    sku: '',
    category: 'Grains & Pantry',
    currentStock: 10,
    minStockLevel: 5,
    maxStockLevel: 50,
    unitPrice: 20.00,
    costPrice: 15.00,
    supplierId: 'sup-jumbo'
  });

  // Procurement quoting
  const [selectedQuoteProduct, setSelectedQuoteProduct] = useState<string>('prod-001');
  const [quoteQuantity, setQuoteQuantity] = useState<number>(50);
  const [availableQuotes, setAvailableQuotes] = useState<any[]>([]);
  const [quotingLoading, setQuotingLoading] = useState(false);

  // Fetch all states initially
  useEffect(() => {
    loadCommerceData();
  }, []);

  const loadCommerceData = async () => {
    try {
      const inv = await inventoryEngine.getInventory();
      const mov = await inventoryEngine.getMovements();
      const po = await inventoryEngine.getPurchaseOrders();
      const rep = await posEngine.getDailySales();

      setInventory(inv);
      setMovements(mov.slice(0, 5));
      setPurchaseOrders(po);
      setDailyReport(rep);
    } catch (err: any) {
      console.error(err);
    }
  };

  // Pos Handlers
  const handleAddToCart = (productId: string) => {
    const item = inventory.find(it => it.id === productId);
    if (!item) return;

    const currentQty = posCart[productId] || 0;
    if (currentQty >= item.currentStock) {
      if (triggerNotification) {
        triggerNotification(
          "Insufficient Stock ⚠️", 
          `Only ${item.currentStock} units of "${item.productName}" exist currently in inventory.`, 
          "alert"
        );
      }
      return;
    }

    setPosCart(prev => ({
      ...prev,
      [productId]: currentQty + 1
    }));
  };

  const handleRemoveFromCart = (productId: string) => {
    const currentQty = posCart[productId] || 0;
    if (currentQty <= 1) {
      const copy = { ...posCart };
      delete copy[productId];
      setPosCart(copy);
    } else {
      setPosCart(prev => ({
        ...prev,
        [productId]: currentQty - 1
      }));
    }
  };

  const handleClearCart = () => {
    setPosCart({});
    if (triggerNotification) {
      triggerNotification("Basket Emptied", "All items cleared from checkout queue.", "info");
    }
  };

  // Checkout submission
  const handlePOSCheckout = async () => {
    const itemsToSubmit: TransactionItem[] = [];
    
    for (const [id, qty] of Object.entries(posCart)) {
      const item = inventory.find(it => it.id === id);
      if (item && qty > 0) {
        itemsToSubmit.push({
          productId: id,
          productName: item.productName,
          quantity: qty,
          unitPrice: item.unitPrice,
          totalPrice: qty * item.unitPrice
        });
      }
    }

    if (itemsToSubmit.length === 0) {
      if (triggerNotification) triggerNotification("Basket is empty", "Add products to checkout first.", "alert");
      return;
    }

    try {
      const sub = itemsToSubmit.reduce((sum, current) => sum + current.totalPrice, 0);
      const tax = Math.round(sub * 0.15 * 100) / 100;
      const finalPrice = sub + tax;

      // Card / Wallet security verification
      if (paymentMethod === 'wallet') {
        const walletObj = await walletEngine.getWallet();
        if (walletObj.balance < finalPrice) {
          if (triggerNotification) {
            triggerNotification(
              "Insufficient Wallet Balance 💳", 
              `Need R${finalPrice.toFixed(2)} to clear transaction but wallet balance is R${walletObj.balance.toFixed(2)}.`, 
              "alert"
            );
          }
          return;
        }
        // Debit
        await walletEngine.debit(finalPrice, `B2C Point of Sale transaction checkout: R${finalPrice.toFixed(2)}`);
      }

      // Record standard POS
      const txRecord = await posEngine.createTransaction(itemsToSubmit, paymentMethod, customerName);

      if (paymentMethod === 'gateway_link') {
        // Stays 'pending' -- show the real payment link/QR instead of a
        // receipt, and don't reset the cart or bump inventory-driven UI
        // state until the customer has actually paid.
        const { redirectUrl } = await posEngine.initiateGatewayPayment(txRecord.id, finalPrice);
        setGatewayCheckout({ transactionId: txRecord.id, redirectUrl, amount: finalPrice });
        setGatewayStatus('pending');
        setPosCart({});
        setCustomerName('');
        setCashTendered('');
        await loadCommerceData();
        return;
      }

      const tenderVal = typeof cashTendered === 'number' ? cashTendered : finalPrice;
      const changeVal = tenderVal > finalPrice ? tenderVal - finalPrice : 0;

      setLastReceiptData({
        txId: txRecord.id || `TX-${Date.now().toString().slice(-6)}`,
        items: itemsToSubmit,
        subtotal: sub,
        tax: tax,
        total: finalPrice,
        customer: customerName || 'Walk-in Customer',
        method: paymentMethod,
        cashTendered: paymentMethod === 'cash' ? tenderVal : undefined,
        changeDue: paymentMethod === 'cash' ? changeVal : undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      setShowReceiptModal(true);

      // Reset Checkout form
      setPosCart({});
      setCustomerName('');
      setCashTendered('');
      
      if (triggerNotification) {
        triggerNotification(
          "Transaction Cleared! 🎉", 
          `R${finalPrice.toFixed(2)} checkout recorded successfully. Inventory metrics shifted.`,
          "success"
        );
      }

      // Reload
      await loadCommerceData();
    } catch (err: any) {
      if (triggerNotification) triggerNotification("POS Checkout Error", parseApiErrorMessage(err, "Could not complete this checkout."), "alert");
    }
  };

  const handleCheckGatewayPayment = async () => {
    if (!gatewayCheckout) return;
    setGatewayChecking(true);
    try {
      const status = await posEngine.refreshGatewayPaymentStatus(gatewayCheckout.transactionId);
      setGatewayStatus(status === 'completed' || status === 'failed' ? status : 'pending');
      if (status === 'completed') {
        if (triggerNotification) {
          triggerNotification("Payment Confirmed! 🎉", `R${gatewayCheckout.amount.toFixed(2)} received via real-time Payfast link.`, "success");
        }
        await loadCommerceData();
      } else if (status === 'failed') {
        if (triggerNotification) triggerNotification("Payment Not Received", "This payment link was not completed.", "alert");
      }
    } catch (err: any) {
      if (triggerNotification) triggerNotification("Status Check Failed", parseApiErrorMessage(err, "Could not check payment status."), "alert");
    } finally {
      setGatewayChecking(false);
    }
  };

  // Add Product Handler
  const handleAddNewProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.productName || !newProduct.sku) {
      if (triggerNotification) triggerNotification("Validation Error", "Missing product name or SKU identifiers.", "alert");
      return;
    }

    try {
      await inventoryEngine.addInventoryItem({
        ...newProduct,
        lastRestocked: new Date().toISOString().split('T')[0]
      });
      setShowAddProductModal(false);
      // Reset
      setNewProduct({
        productName: '',
        sku: '',
        category: 'Grains & Pantry',
        currentStock: 15,
        minStockLevel: 5,
        maxStockLevel: 60,
        unitPrice: 20.00,
        costPrice: 15.00,
        supplierId: 'sup-jumbo'
      });

      if (triggerNotification) {
        triggerNotification("Product Created 📦", "New Spaza SKU logged into inventory matrix.", "success");
      }
      await loadCommerceData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleRemoveInventoryItem = async (productId: string, productName: string) => {
    try {
      await inventoryEngine.removeInventoryItem(productId);
      if (triggerNotification) {
        triggerNotification("SKU Removed 🗑️", `Removed ${productName} from active inventory.`, "info");
      }
      await loadCommerceData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleAdjustInventoryStock = async (productId: string, delta: number, productName: string) => {
    try {
      await inventoryEngine.adjustStock(productId, delta);
      if (triggerNotification) {
        triggerNotification(
          delta > 0 ? "Stock Added 📦" : "Stock Reduced 📉",
          `Adjusted ${productName} stock count by ${delta > 0 ? '+' : ''}${delta} units.`,
          "success"
        );
      }
      await loadCommerceData();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Query wholesale quotes from supplier network
  const loadWholesaleQuotes = async () => {
    setQuotingLoading(true);
    const prod = inventory.find(it => it.id === selectedQuoteProduct);
    if (!prod) return;

    try {
      const quotes = await procurementEngine.findBestSupplier(selectedQuoteProduct, quoteQuantity);
      setAvailableQuotes(quotes);
      if (triggerNotification) {
        triggerNotification("Compare quotes completed 🔍", `Found ${quotes.length} wholesalers with stock for "${prod.productName}"`, "success");
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setQuotingLoading(false);
    }
  };

  useEffect(() => {
    if (selectedQuoteProduct) {
      loadWholesaleQuotes();
    }
  }, [selectedQuoteProduct, quoteQuantity, inventory]);

  // Consolidate Low stock reorders in one-go
  const runAutoReorders = async () => {
    const lowCount = inventory.filter(p => p.currentStock <= p.minStockLevel).length;
    if (lowCount === 0) {
      if (triggerNotification) {
        triggerNotification("Ecosystem Stocked Up", "All items currently exceed minimum safety thresholds.", "info");
      }
      return;
    }

    try {
      const pos = await procurementEngine.consolidateOrders();
      if (triggerNotification) {
        triggerNotification(
          "Consolidated POs Created 📦",
          `Generated ${pos.length} split wholesale orders to replenish depleted shelves.`,
          "success"
        );
      }
      await loadCommerceData();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Settle PO using wallet -- this only records that YOU paid; it does not
  // and cannot confirm the wholesaler actually shipped anything (no real
  // supplier API is integrated here). Stock is only added once a separate,
  // explicit "Confirm Delivery" action attests the goods physically
  // arrived -- previously this restocked inventory in the same tick as
  // payment, fabricating a delivery that hadn't happened yet.
  const handlePayPurchaseOrder = async (poId: string, total: number, supplierName: string) => {
    try {
      const walletObj = await walletEngine.getWallet();
      if (walletObj.balance < total) {
        if (triggerNotification) {
          triggerNotification(
            "Insufficient Balance",
            `Cannot authorize R${total.toFixed(2)} payout. Standard wallet balance: R${walletObj.balance.toFixed(2)}. Top up first.`,
            "alert"
          );
        }
        if (onNavigateToWallet) onNavigateToWallet();
        return;
      }

      // Debit wallet
      await walletEngine.debit(total, `Wholesale purchase settlement for PO: ${poId} to ${supplierName}`);

      // Mark paid & awaiting delivery -- NOT delivered, and no restock yet.
      const currentOrders = await inventoryEngine.getPurchaseOrders();
      const posCopy = currentOrders.map(it => {
        if (it.id === poId) {
          return { ...it, status: 'shipped' as const };
        }
        return it;
      });
      localStorage.setItem('smme411_local_purchase_orders_v1', JSON.stringify(posCopy));

      if (triggerNotification) {
        triggerNotification("Wholesale Payment Sent 🚛", `R${total.toFixed(2)} paid via digital wallet. Confirm delivery once the stock physically arrives to update inventory.`, "success");
      }
      await loadCommerceData();
    } catch (err: any) {
      console.error(err);
      if (triggerNotification) {
        triggerNotification("Wholesale Payment Failed", parseApiErrorMessage(err, "Could not settle this purchase order."), "alert");
      }
    }
  };

  // Trader attests the goods physically arrived -- only this restocks
  // inventory, since there's no real supplier delivery-tracking API to
  // confirm it any other way.
  const handleConfirmDelivery = async (poId: string) => {
    try {
      const currentOrders = await inventoryEngine.getPurchaseOrders();
      const order = currentOrders.find(it => it.id === poId);
      if (!order || order.status !== 'shipped') return;

      for (const item of order.items) {
        await inventoryEngine.recordRestock(item.productId, item.quantity);
      }

      const posCopy = currentOrders.map(it =>
        it.id === poId ? { ...it, status: 'delivered' as const, actualDelivery: new Date().toISOString().split('T')[0] } : it
      );
      localStorage.setItem('smme411_local_purchase_orders_v1', JSON.stringify(posCopy));

      if (triggerNotification) {
        triggerNotification("Delivery Confirmed 📦", "Stock levels updated with the received items.", "success");
      }
      await loadCommerceData();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Calculate cart metrics
  const getCartTotals = () => {
    let subtotal = 0;
    for (const [id, qty] of Object.entries(posCart)) {
      const item = inventory.find(it => it.id === id);
      if (item) subtotal += item.unitPrice * qty;
    }
    const tax = Math.round(subtotal * 0.15 * 100) / 100; // 15% South African VAT
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const { subtotal: cartSub, tax: cartTax, total: cartTotal } = getCartTotals();

  // Filter products for category and stock rules
  const categories = Array.from(new Set(inventory.map(item => item.category)));

  const filteredInventoryList = inventory.filter(item => {
    if (inventoryFilter === 'low' && item.currentStock > item.minStockLevel) return false;
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    return true;
  });

  const searchedPOSProducts = inventory.filter(item => 
    item.productName.toLowerCase().includes(posSearchSearch.toLowerCase()) || 
    item.sku.toLowerCase().includes(posSearchSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 w-full font-sans text-slate-200" id="core-commerce-dashboard-container">
      
      {/* SECTION BANNER AND STATS OVERVIEW */}
      <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute inset-y-0 left-0 w-1 bg-emerald-500"></div>
        <div>
          <span className="text-[10px] bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full uppercase font-mono font-bold tracking-widest">
            SMME411 RETAIL ENGINE
          </span>
          <h1 className="text-xl font-black text-slate-100 uppercase tracking-tight font-mono mt-2">
            Automated Point of Sale & Supply Pipeline
          </h1>
          <p className="text-xxs text-slate-400 mt-1 max-w-xl">
            Integrate checkout counters, live stock levels, and automated purchase requests with digital trust parameters in real-time.
          </p>
        </div>

        {/* Dynamic sub navigation */}
        <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl font-mono text-[10px] shadow-inner">
          <button 
            onClick={() => setSubTab('pos')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 font-bold uppercase transition-all whitespace-nowrap ${subTab === 'pos' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-100'}`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            POS Register & Sales
          </button>
          <button 
            onClick={() => setSubTab('inventory')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 font-bold uppercase transition-all whitespace-nowrap ${subTab === 'inventory' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-100'}`}
          >
            <Layers className="w-3.5 h-3.5" />
            Stock Manager
          </button>
          <button 
            onClick={() => setSubTab('procure')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 font-bold uppercase transition-all whitespace-nowrap ${subTab === 'procure' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-100'}`}
          >
            <Truck className="w-3.5 h-3.5" />
            Supplier Procurement ({purchaseOrders.length})
          </button>
        </div>
      </div>

      {/* POS REGISTER INTERFACE TAB */}
      {subTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="pos-view">
          
          {/* Basket Product Catalog (Left side - 2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-72">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input 
                    type="text" 
                    placeholder="Scan SKU or type item name..."
                    value={posSearchSearch}
                    onChange={(e) => setPosSearchSearch(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-xs font-mono w-full focus:outline-none focus:border-emerald-600 text-slate-100"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSimulateScan}
                  className="bg-slate-950 hover:bg-slate-800 border border-emerald-500/30 text-emerald-400 px-3 py-2 rounded-xl text-[10px] font-mono font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer shrink-0"
                  title="No scanner connected — adds a random in-stock item for testing"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Simulate Scan</span>
                </button>
              </div>

              <div className="text-[10px] text-slate-400 space-x-2 font-mono flex items-center">
                <span>Select Categories:</span>
                <select 
                  onChange={(e) => setPosSearchSearch(e.target.value === 'all' ? '' : e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-300 text-xxs focus:outline-none cursor-pointer"
                >
                  <option value="all">All Pantry</option>
                  <option value="Grains">Grains</option>
                  <option value="Canned">Canned Goods</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Beverages">Beverages</option>
                </select>
              </div>
            </div>

            {/* Product grid shelf */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {searchedPOSProducts.length === 0 ? (
                <div className="col-span-full bg-slate-900/40 p-12 text-center rounded-3xl border border-dashed border-slate-800">
                  <span className="block text-slate-500 text-xxs uppercase font-mono">No matched inventory SKUs.</span>
                </div>
              ) : (
                searchedPOSProducts.map(p => {
                  const itemsInCart = posCart[p.id] || 0;
                  const isLow = p.currentStock <= p.minStockLevel;

                  return (
                    <div 
                      key={p.id}
                      onClick={() => p.currentStock > 0 && handleAddToCart(p.id)}
                      className={`p-4 bg-slate-900 border text-xxs font-mono flex flex-col justify-between h-44 rounded-2xl relative transition-all group overflow-hidden select-none cursor-pointer ${
                        p.currentStock === 0 
                          ? 'opacity-40 bg-slate-950/60 border-slate-800 pointer-events-none' 
                          : isLow 
                            ? 'border-amber-600/30 hover:border-amber-500 bg-slate-900/80' 
                            : 'border-slate-800 hover:border-emerald-600 bg-slate-900'
                      }`}
                    >
                      <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                        {itemsInCart > 0 && (
                          <span className="bg-emerald-600 text-white font-bold px-2 py-0.5 rounded-full text-[9px] shadow-md animate-scale-up">
                            {itemsInCart} in basket
                          </span>
                        )}
                        {isLow && p.currentStock > 0 && (
                          <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-1.5 py-0.5 rounded text-[8px] uppercase">
                            Low stock
                          </span>
                        )}
                        {p.currentStock === 0 && (
                          <span className="bg-rose-500/10 text-rose-500 border border-rose-500/20 px-1.5 py-0.5 rounded text-[8px] uppercase">
                            Out
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="block text-slate-500 text-[8px] uppercase">{p.category}</span>
                        <h4 className="font-bold text-slate-100 text-xs group-hover:text-emerald-400 transition-colors leading-tight">{p.productName}</h4>
                        <span className="text-slate-400 text-[10px] font-bold block mt-1">R {p.unitPrice.toFixed(2)}</span>
                      </div>

                      <div className="border-t border-slate-800 pt-2.5 flex items-center justify-between text-[9px]">
                        <span className="text-slate-500">Stock count: <strong className="text-slate-100">{p.currentStock} units</strong></span>
                        <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-100 transition-colors" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Daily stats footer of standard store registry */}
            {dailyReport && (
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl grid grid-cols-3 gap-4 text-center font-mono text-xxs">
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[9px] uppercase">Today's Transactions</span>
                  <strong className="text-slate-100 text-base block font-mono">{dailyReport.transactionCount} clear purchases</strong>
                </div>
                <div className="space-y-1 border-x border-slate-800">
                  <span className="text-emerald-400 block text-[9px] uppercase">Today's POS Sales (Incl VAT)</span>
                  <strong className="text-emerald-400 text-base block font-bold">R {dailyReport.totalSales.toLocaleString()}</strong>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[9px] uppercase">Average Ticket Value</span>
                  <strong className="text-slate-100 text-base block font-mono">R {dailyReport.averageTicket.toLocaleString()}</strong>
                </div>
              </div>
            )}
          </div>

          {/* POS Cart Checkout sidebar (Right side - 1 Col) */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between h-[520px] font-mono text-xxs">
            
            <div className="space-y-4 max-h-[340px] overflow-y-auto scrollbar-none">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="font-black text-xs text-slate-100 uppercase tracking-tight flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  Active POS Invoice
                </h3>
                <button
                  onClick={handleClearCart}
                  className="text-slate-500 hover:text-slate-100 text-[9px] uppercase font-bold"
                >
                  Clear Cart
                </button>
              </div>

              {/* Cart Items list */}
              {Object.keys(posCart).length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-[10px] leading-relaxed">
                  Basket empty.<br />Click on inventory items to construct invoice.
                </div>
              ) : (
                <div className="divide-y divide-slate-800 space-y-2 max-h-[220px] overflow-y-auto">
                  {Object.entries(posCart).map(([id, qty]) => {
                    const item = inventory.find(it => it.id === id);
                    if (!item) return null;

                    return (
                      <div key={id} className="pt-2 flex items-center justify-between gap-3 text-[10px]">
                        <div>
                          <strong className="text-white block">{item.productName}</strong>
                          <span className="text-slate-500 block text-[9px]">R {item.unitPrice.toFixed(2)} each</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleRemoveFromCart(id)}
                            className="p-1 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 rounded-md"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="font-black text-white text-xs">{qty}</span>
                          <button 
                            onClick={() => handleAddToCart(id)}
                            className="p-1 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 rounded-md"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Form factors */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 uppercase">Customer Information (Optional):</span>
                  <input 
                    type="text" 
                    placeholder="E.g. Thabo Sithole (Loyalty)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 w-full text-[10px] focus:outline-none focus:border-emerald-600 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 uppercase">Settlement Method:</span>
                  <select 
                    value={paymentMethod}
                    onChange={(e: any) => setPaymentMethod(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 w-full text-[10px] focus:outline-none text-emerald-400 font-bold font-mono cursor-pointer"
                  >
                    <option value="cash">💵 Hard Currency Cash Drawer</option>
                    <option value="wallet">📈 SMME411 Digital Wallet Gateway</option>
                    <option value="card">💳 Mobile Card Terminal (Yoco/Speedpoint)</option>
                    <option value="mobile">📲 Instant QR Scan-to-Pay EFT</option>
                    <option value="gateway_link">🔗 No Card Machine? Real Payment Link (Payfast)</option>
                    <option value="credit">🤝 Informal Supplier Book Credit</option>
                  </select>
                </div>

                {paymentMethod === 'gateway_link' && (
                  <div className="pt-1 border-t border-slate-800 animate-fade-in">
                    <p className="text-[9px] text-slate-400 leading-relaxed">
                      Generates a real Payfast payment link/QR for the customer to pay directly -- the sale stays pending until Payfast confirms the payment actually arrived.
                    </p>
                  </div>
                )}

                {paymentMethod === 'cash' && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-800 animate-fade-in">
                    <div className="flex justify-between items-center text-[9px] text-slate-400">
                      <span>Cash Tendered (ZAR):</span>
                      {typeof cashTendered === 'number' && cashTendered >= cartTotal && (
                        <span className="text-emerald-400 font-bold">
                          Change Due: R {(cashTendered - cartTotal).toFixed(2)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        data-testid="pos-amount-input"
                        placeholder={`Exact (R ${cartTotal.toFixed(2)})`}
                        value={cashTendered}
                        onChange={(e) => setCashTendered(e.target.value ? Number(e.target.value) : '')}
                        className="bg-slate-950 border border-slate-800 rounded-lg py-1 px-2 text-[10px] font-mono w-full text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex items-center gap-1 font-mono text-[8.5px]">
                      {[20, 50, 100, 200].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setCashTendered(amt)}
                          className="px-2 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold transition cursor-pointer"
                        >
                          R{amt}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setCashTendered(Math.ceil(cartTotal))}
                        className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-bold transition cursor-pointer"
                      >
                        Exact
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Basket Totals */}
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-2 mt-4 shrink-0 justify-end">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500 uppercase">Subtotal (Excl VAT)</span>
                <span className="text-slate-300 font-mono">R {cartSub.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500 uppercase">15% South African VAT</span>
                <span className="text-slate-300 font-mono">R {cartTax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center border-t border-slate-900 pt-2 text-xs">
                <span className="text-slate-300 font-extrabold uppercase">Total Retail Invoice</span>
                <span className="text-emerald-400 font-black text-sm">R {cartTotal.toFixed(2)}</span>
              </div>

              <button
                disabled={Object.keys(posCart).length === 0}
                onClick={handlePOSCheckout}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl py-2.5 font-bold uppercase tracking-wider text-xs font-mono mt-3 enabled:shadow-lg disabled:opacity-45 cursor-pointer text-center"
              >
                RECORD PAYMENT & CLEAR INVENTORY
              </button>
            </div>

          </div>

        </div>
      )}

      {/* STOCK INVENTORY MANAGER */}
      {subTab === 'inventory' && (
        <div className="space-y-4 animate-fade-in" id="inventory-view">
          
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xxs">
              <span className="text-slate-400">Filter shelves:</span>
              <button 
                onClick={() => { setInventoryFilter('all'); setCategoryFilter('all'); }}
                className={`py-1 px-3 rounded-lg border ${inventoryFilter === 'all' && categoryFilter === 'all' ? 'bg-emerald-600 border-emerald-500 text-white font-bold' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
              >
                All Products ({inventory.length})
              </button>
              <button 
                onClick={() => { setInventoryFilter('low'); setCategoryFilter('all'); }}
                className={`py-1 px-3 rounded-lg border flex items-center gap-1 ${inventoryFilter === 'low' ? 'bg-amber-600 border-amber-500 text-white font-bold animate-pulse' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
              >
                <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                Critical Low Stock ({inventory.filter(i => i.currentStock <= i.minStockLevel).length})
              </button>

              {categories.map(cat => (
                <button 
                  key={cat}
                  onClick={() => { setInventoryFilter('category'); setCategoryFilter(cat); }}
                  className={`py-1 px-3 rounded-lg border font-mono ${categoryFilter === cat ? 'bg-indigo-600 border-indigo-500 text-white font-bold' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => setShowAddProductModal(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2 px-4 text-xxs font-mono uppercase font-black tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add New Product SKU
              </button>

              <button 
                onClick={runAutoReorders}
                className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl py-2 px-4 text-xxs font-mono uppercase font-black tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Trigger Auto-reorders
              </button>
            </div>
          </div>

          {/* Inventory Table mapping */}
          <Card radius="3xl" padding="none" className="font-mono text-xxs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-[10px]">
                    <th className="p-4 uppercase tracking-wider font-bold">Product Details</th>
                    <th className="p-4 uppercase tracking-wider font-bold">SKU Identifier</th>
                    <th className="p-4 uppercase tracking-wider font-bold">Category</th>
                    <th className="p-4 uppercase tracking-wider font-bold text-center">Retail / Cost</th>
                    <th className="p-4 uppercase tracking-wider font-bold text-center">Stock Count</th>
                    <th className="p-4 uppercase tracking-wider font-bold text-center">Auto-Reorder limits</th>
                    <th className="p-4 uppercase tracking-wider font-bold text-center">Last Restocked</th>
                    <th className="p-4 uppercase tracking-wider font-bold text-center">Manage Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredInventoryList.map(item => {
                    const pct = Math.min(100, Math.max(5, (item.currentStock / item.maxStockLevel) * 100));
                    const isLow = item.currentStock <= item.minStockLevel;

                    return (
                      <tr key={item.id} className={`hover:bg-slate-950/40 transition-colors ${isLow ? 'bg-amber-600/[0.02]' : ''}`}>
                        <td className="p-4">
                          <strong className="text-white text-xs block leading-tight">{item.productName}</strong>
                          <span className="text-slate-500 text-[9px] mt-0.5 block">{item.id.toUpperCase()}</span>
                        </td>
                        <td className="p-4 font-mono text-slate-300 font-bold">{item.sku}</td>
                        <td className="p-4 text-slate-400">{item.category}</td>
                        <td className="p-4 text-center">
                          <span className="text-emerald-400 font-black block">R {item.unitPrice.toFixed(2)}</span>
                          <span className="text-slate-500 text-[9px] block">Cost: R{item.costPrice.toFixed(2)}</span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            <span className={`font-black text-xs ${isLow ? 'text-amber-500 font-extrabold animate-pulse' : 'text-white'}`}>
                              {item.currentStock} / {item.maxStockLevel} units
                            </span>
                            <div className="w-24 bg-slate-950 h-1 rounded-full overflow-hidden border border-slate-800">
                              <div className={`h-full ${isLow ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <span className="font-bold text-slate-300">Min of {item.minStockLevel}</span>
                        </td>
                        <td className="p-4 text-center text-slate-400 font-sans">{item.lastRestocked}</td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdjustInventoryStock(item.id, -1, item.productName)}
                              disabled={item.currentStock <= 0}
                              className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded text-[10px] font-bold disabled:opacity-40 cursor-pointer transition-all"
                              title="Reduce stock by 1 unit"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjustInventoryStock(item.id, 5, item.productName)}
                              className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[10px] font-bold cursor-pointer transition-all"
                              title="Add 5 units to stock"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveInventoryItem(item.id, item.productName)}
                              className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                              title="Remove item entirely from inventory"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* ADD PRODUCT MODAL */}
          {showAddProductModal && (
            <ModalShell
              isOpen={showAddProductModal}
              onClose={() => setShowAddProductModal(false)}
              closeOnBackdropClick={false}
              maxWidth="md"
              panelClassName="p-6 text-xxs font-mono space-y-4 animate-scale-up"
            >
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <h3 className="font-black text-sm text-white uppercase tracking-tight">Add New Spaza Inventory SKU</h3>
                  <button 
                    onClick={() => setShowAddProductModal(false)}
                    className="text-slate-400 hover:text-white font-bold"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleAddNewProductSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-slate-400 block uppercase">Product Name:</label>
                    <input 
                      type="text" 
                      required
                      placeholder="E.g. Iwisa Maize Meal 10kg"
                      value={newProduct.productName}
                      onChange={(e) => setNewProduct({ ...newProduct, productName: e.target.value })}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 w-full text-slate-200 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-slate-400 block uppercase">Product SKU:</label>
                      <input 
                        type="text" 
                        required
                        placeholder="SKU-WI-10"
                        value={newProduct.sku}
                        onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 w-full text-slate-200 focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 block uppercase">Category:</label>
                      <select 
                        value={newProduct.category}
                        onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 w-full text-slate-200 focus:outline-none cursor-pointer"
                      >
                        <option value="Grains & Pantry">Grains & Pantry</option>
                        <option value="Canned Goods">Canned Goods</option>
                        <option value="Bakery">Bakery</option>
                        <option value="beverages">Beverages</option>
                        <option value="Household">Household Care</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-slate-400 block uppercase">Retail Price (R):</label>
                      <input 
                        type="number" 
                        step="0.01"
                        required
                        value={newProduct.unitPrice}
                        onChange={(e) => setNewProduct({ ...newProduct, unitPrice: parseFloat(e.target.value) })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 w-full text-slate-300 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 block uppercase">Cost Price Wholesale (R):</label>
                      <input 
                        type="number" 
                        step="0.01"
                        required
                        value={newProduct.costPrice}
                        onChange={(e) => setNewProduct({ ...newProduct, costPrice: parseFloat(e.target.value) })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 w-full text-slate-300 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-slate-500 block uppercase">Start Stock:</label>
                      <input 
                        type="number" 
                        value={newProduct.currentStock}
                        onChange={(e) => setNewProduct({ ...newProduct, currentStock: parseInt(e.target.value) })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2 w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-500 block uppercase">Min Stock:</label>
                      <input 
                        type="number" 
                        value={newProduct.minStockLevel}
                        onChange={(e) => setNewProduct({ ...newProduct, minStockLevel: parseInt(e.target.value) })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2 w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-500 block uppercase">Max Stock:</label>
                      <input 
                        type="number" 
                        value={newProduct.maxStockLevel}
                        onChange={(e) => setNewProduct({ ...newProduct, maxStockLevel: parseInt(e.target.value) })}
                        className="bg-slate-950 border border-slate-800 rounded-xl p-2 w-full"
                      />
                    </div>
                  </div>

                  <div className="pt-3 flex gap-3 h-12 justify-end">
                    <button 
                      type="button"
                      onClick={() => setShowAddProductModal(false)}
                      className="bg-slate-950 border border-slate-800 py-2 px-4 rounded-xl text-slate-400 uppercase font-black"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-500 py-2 px-4 rounded-xl text-white uppercase font-black"
                    >
                      Commit Product ID
                    </button>
                  </div>
                </form>
            </ModalShell>
          )}

        </div>
      )}

      {/* SUPPLIER PROCUREMENT PLATING AND CONSOLIDATION */}
      {subTab === 'procure' && (
        <div className="space-y-6 animate-fade-in" id="procure-view">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Real-time B2B quoting widget (Part 1.3 Specs) */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
              
              <div>
                <span className="text-[10px] uppercase text-emerald-400 font-bold block">Wholesaler Price comparison engine</span>
                <h3 className="font-extrabold text-sm text-white uppercase font-mono mt-1 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-400 animate-spin" />
                  Request Multi-Supplier Quotes
                </h3>
                <p className="text-xxs text-slate-400 mt-1 font-sans">
                  Estimated pricing based on this item's cost price and typical bulk-discount tiers -- not a live quote from any wholesaler.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xxs">
                <div className="space-y-1">
                  <label className="text-slate-400 block uppercase">Select Product SKU:</label>
                  <select 
                    value={selectedQuoteProduct}
                    onChange={(e) => setSelectedQuoteProduct(e.target.value)}
                    className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-200 focus:outline-none w-full cursor-pointer"
                  >
                    {inventory.map(item => (
                      <option key={item.id} value={item.id}>{item.productName} (Cost: R{item.costPrice})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 block uppercase col-span-1">Refuel Quantity (Units):</label>
                  <input 
                    type="number" 
                    min={10} 
                    max={200}
                    value={quoteQuantity}
                    onChange={(e) => setQuoteQuantity(Math.max(10, parseInt(e.target.value) || 0))}
                    className="bg-slate-950 border border-slate-800 p-2 text-slate-200 focus:outline-none w-full text-xs"
                  />
                </div>
              </div>

              {/* Best matched quotes shelf */}
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3 font-mono">
                <span className="text-[10px] text-teal-400 font-bold uppercase block">B2B Wholesaler pricing comparisons sorted:</span>
                
                {quotingLoading ? (
                  <div className="text-center py-6 text-slate-500 text-xxs flex items-center justify-center gap-1">
                    <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
                    Calculating estimated pricing tiers...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xxs">
                    {availableQuotes.map((q, index) => (
                      <div key={q.supplierId} className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl relative overflow-hidden flex flex-col justify-between h-36">
                        {index === 0 && (
                          <span className="absolute top-0 right-0 bg-teal-500 text-white font-bold px-2 py-0.5 rounded-bl text-[8px] uppercase tracking-wider font-sans">
                            BEST PRICE
                          </span>
                        )}
                        <div>
                          <strong className="text-white text-[11px] block truncate">{q.supplierName}</strong>
                          <span className="text-[9px] text-slate-500 block font-sans mt-0.5">{q.distance} km away  ●  ★ {q.rating}</span>
                        </div>

                        <div className="my-2">
                          <span className="text-xs font-black block text-emerald-400">R {q.unitPrice.toFixed(2)} / unit</span>
                          <span className="text-[9px] text-slate-400 block">Total cost: R{q.totalPrice.toLocaleString()}</span>
                        </div>

                        <div className="border-t border-slate-800/65 pt-2 flex items-center justify-between text-[9px] text-slate-400">
                          <span>Transit: <strong>{q.deliveryTime} days</strong></span>
                          <span>Est</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Split Purchase Orders Pipeline (Right side - 1 Col) */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 font-mono text-[10px] flex flex-col justify-between">
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-extrabold text-white text-xs uppercase tracking-tight flex items-center gap-1.5 h-6">
                    <Truck className="w-4 h-4 text-emerald-400" />
                    Pending Warehousing Orders
                  </h3>
                  <span className="text-[9px] text-slate-500 block leading-normal mt-0.5">Split orders generated based on supplier minimum quantities:</span>
                </div>

                <div className="divide-y divide-slate-800/70 space-y-3 max-h-[300px] overflow-y-auto pr-1 scrollbar-none">
                  {purchaseOrders.length === 0 ? (
                    <div className="text-center py-12 text-slate-500 leading-normal text-xxs font-mono">
                      No active purchase orders. <br />
                      Depleted shelves trigger PO arrays.
                    </div>
                  ) : (
                    purchaseOrders.map(po => {
                      const canPay = po.status !== 'shipped' && po.status !== 'delivered' && po.status !== 'cancelled';
                      const awaitingDelivery = po.status === 'shipped';

                      return (
                        <div key={po.id} className="pt-3 block space-y-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <strong className="text-white text-[11px] block">{po.id}</strong>
                              <span className="text-slate-500 text-[9px] mt-0.5 block">{po.supplierName}</span>
                            </div>

                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                              po.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400' : po.status === 'shipped' ? 'bg-amber-500/10 text-amber-400 font-bold' : 'bg-indigo-500/10 text-indigo-400 font-bold'
                            }`}>
                              {po.status}
                            </span>
                          </div>

                          <div className="p-2 bg-slate-950 border border-slate-800 rounded-lg space-y-1">
                            {po.items.map(it => (
                              <div key={it.productId} className="flex justify-between text-[9px] text-slate-400">
                                <span>{it.productName} (x{it.quantity})</span>
                                <span className="font-bold">R {it.totalPrice.toFixed(0)}</span>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-400">Total Purchase: <strong className="text-white font-bold font-mono text-xs">R {po.totalAmount.toLocaleString()}</strong></span>
                            {canPay && (
                              <button
                                onClick={() => handlePayPurchaseOrder(po.id, po.totalAmount, po.supplierName)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-2.5 py-1 rounded-md text-[9px] uppercase font-mono cursor-pointer"
                              >
                                Clear Pay
                              </button>
                            )}
                            {awaitingDelivery && (
                              <button
                                onClick={() => handleConfirmDelivery(po.id)}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold px-2.5 py-1 rounded-md text-[9px] uppercase font-mono cursor-pointer"
                              >
                                Confirm Delivery
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {purchaseOrders.length > 0 && (
                <button 
                  onClick={async () => {
                    await inventoryEngine.clearPurchaseOrders();
                    if (triggerNotification) triggerNotification("Clear Successful", "B2B queue cleared.", "info");
                    await loadCommerceData();
                  }}
                  className="w-full bg-slate-950 hover:bg-rose-950/15 border border-slate-800 text-rose-400 rounded-xl py-2 font-bold uppercase text-[9px] font-mono tracking-widest mt-4 cursor-pointer text-center"
                >
                  CLEAR PURCHASE ORDER LOGS
                </button>
              )}

            </div>

          </div>

        </div>
      )}

      {/* REAL PAYFAST PAY-BY-LINK/QR CHECKOUT MODAL */}
      {gatewayCheckout && (
        <ModalShell
          isOpen={!!gatewayCheckout}
          onClose={() => setGatewayCheckout(null)}
          closeOnBackdropClick={false}
          maxWidth="sm"
          panelClassName="p-6 space-y-4 text-xs text-center font-mono"
        >
            <button
              onClick={() => setGatewayCheckout(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-black text-white uppercase tracking-wider pt-1">
              {gatewayStatus === 'completed' ? 'Payment Confirmed' : 'Waiting for Real Payment'}
            </h3>
            <p className="text-[10px] text-slate-400">R {gatewayCheckout.amount.toFixed(2)} via Payfast</p>

            {gatewayStatus === 'completed' ? (
              <div className="py-6 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-emerald-400 font-bold">Payment received and confirmed.</p>
              </div>
            ) : (
              <>
                <GatewayPaymentQR redirectUrl={gatewayCheckout.redirectUrl} />
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Show this QR to the customer, or open the link directly on their device. This stays pending until Payfast's own webhook confirms the money arrived -- no one can mark it paid from here.
                </p>
                <a
                  href={gatewayCheckout.redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-indigo-400 underline text-[10px] break-all"
                >
                  {gatewayCheckout.redirectUrl}
                </a>
                <button
                  onClick={handleCheckGatewayPayment}
                  disabled={gatewayChecking}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white py-2.5 px-4 rounded-xl font-extrabold uppercase font-mono tracking-wider text-xxs cursor-pointer"
                >
                  {gatewayChecking ? 'Checking...' : 'Check Payment Status'}
                </button>
                {gatewayStatus === 'failed' && (
                  <p className="text-red-400 text-[10px]">Not paid yet -- ask the customer to complete the link, then check again.</p>
                )}
              </>
            )}
        </ModalShell>
      )}

      {/* DIGITAL RECEIPT & INVOICE MODAL */}
      {showReceiptModal && lastReceiptData && (
        <ModalShell
          isOpen={showReceiptModal && !!lastReceiptData}
          onClose={() => setShowReceiptModal(false)}
          closeOnBackdropClick={false}
          maxWidth="md"
          panelClassName="p-6 space-y-4 text-xs font-mono"
        >
            <button
              onClick={() => setShowReceiptModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Receipt Header */}
            <div className="text-center space-y-1 border-b border-slate-800 pb-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase">
                <CheckCircle2 className="w-3.5 h-3.5" /> Transaction Complete
              </div>
              <h3 className="text-base font-black text-white uppercase tracking-wider pt-1">
                Sale Receipt
              </h3>
              <p className="text-[10px] text-slate-400">Ref: {lastReceiptData.txId} • {lastReceiptData.timestamp}</p>
            </div>

            {/* Customer & Method */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-1.5 text-[10.5px]">
              <div className="flex justify-between text-slate-400">
                <span>Customer:</span>
                <strong className="text-white">{lastReceiptData.customer}</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Payment Method:</span>
                <strong className="text-emerald-400 uppercase">{lastReceiptData.method}</strong>
              </div>
              {lastReceiptData.cashTendered !== undefined && (
                <>
                  <div className="flex justify-between text-slate-400">
                    <span>Cash Tendered:</span>
                    <strong className="text-white">R {lastReceiptData.cashTendered.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Change Returned:</span>
                    <strong className="text-emerald-400">R {(lastReceiptData.changeDue || 0).toFixed(2)}</strong>
                  </div>
                </>
              )}
            </div>

            {/* Itemized Table */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              <span className="text-[9px] text-slate-500 uppercase font-bold block">Purchased Items:</span>
              {lastReceiptData.items.map((item: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-[10.5px] border-b border-slate-800/60 pb-1.5">
                  <div>
                    <span className="text-white font-bold block">{item.productName}</span>
                    <span className="text-[9px] text-slate-400">{item.quantity} x R{item.unitPrice.toFixed(2)}</span>
                  </div>
                  <span className="text-slate-200 font-bold">R {item.totalPrice.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t border-slate-800 pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-400 text-[10px]">
                <span>Subtotal:</span>
                <span>R {lastReceiptData.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400 text-[10px]">
                <span>15% SA VAT:</span>
                <span>R {lastReceiptData.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-white font-black text-sm pt-1 border-t border-slate-800">
                <span>Total Amount Paid:</span>
                <span className="text-emerald-400">R {lastReceiptData.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => {
                  // No Bluetooth/thermal-printer integration exists anywhere
                  // in this app -- this used to claim one was connected and
                  // receiving a print command regardless. window.print()
                  // is a real action: it opens the browser's own print
                  // dialog, which can target any printer the device
                  // actually has configured (including a Bluetooth one via
                  // the OS's own driver).
                  window.print();
                }}
                className="bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 py-2 rounded-xl text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-blue-400" />
                Print Receipt
              </button>

              <button
                onClick={() => {
                  // No WhatsApp number is captured at checkout (customerName
                  // is a free-text name only), and no automatic send
                  // integration is wired here -- this used to claim
                  // "Digital receipt sent" regardless, with nothing actually
                  // sent. Instead, open WhatsApp's own real "click to chat"
                  // link pre-filled with the receipt text so the merchant
                  // can pick a real recipient and send it themselves.
                  const itemLines = lastReceiptData.items
                    .map((item: any) => `${item.quantity} x ${item.productName} - R${item.totalPrice.toFixed(2)}`)
                    .join('\n');
                  const message = `SMME411 Receipt\nRef: ${lastReceiptData.txId} | ${lastReceiptData.timestamp}\nCustomer: ${lastReceiptData.customer}\n\n${itemLines}\n\nTotal: R${lastReceiptData.total.toFixed(2)}`;
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
                  if (triggerNotification) triggerNotification("Opening WhatsApp", "Pick a contact in WhatsApp to send this receipt to.", "info");
                  setShowReceiptModal(false);
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 shadow-lg transition cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Share via WhatsApp
              </button>
            </div>
        </ModalShell>
      )}

    </div>
  );
}
