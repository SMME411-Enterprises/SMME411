// src/lib/offline-first.ts
import { safeStorage as localStorage } from './safeStorage';

export interface OfflineQueueItem {
  id: string;
  action: 'order' | 'sale' | 'stock' | 'score';
  data: any;
  timestamp: string;
  retries: number;
  synced: boolean;
  failed?: boolean;
}

class OfflineFirstEngine {
  private STORAGE_KEY = 'trader_os_offline_queue';

  // Queue any action to client storage when offline/online
  async queueAction(action: 'order' | 'sale' | 'stock' | 'score', data: any): Promise<OfflineQueueItem> {
    const queueItem: OfflineQueueItem = {
      id: `off-${Math.floor(100000 + Math.random() * 900000)}`,
      action,
      data,
      timestamp: new Date().toISOString(),
      retries: 0,
      synced: false
    };

    const pending = this.getQueue();
    pending.push(queueItem);
    this.saveQueue(pending);

    // Prompt user via standard mock notification
    console.log(`[Offline Engine] Action ${action} queued successfully.`, queueItem);

    // Attempt instant sync if connected
    if (navigator.onLine) {
      this.syncNow();
    }

    return queueItem;
  }

  // Get active queue from local state
  getQueue(): OfflineQueueItem[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveQueue(items: OfflineQueueItem[]) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    // Dispatch event so rendering elements refresh count dynamically
    window.dispatchEvent(new Event('offline_queue_updated'));
  }

  // Background Sync simulator
  async syncNow(): Promise<{ syncedCount: number; failedCount: number }> {
    const queue = this.getQueue();
    const pending = queue.filter(item => !item.synced && !item.failed);
    
    let syncedCount = 0;
    let failedCount = 0;

    for (const item of pending) {
      try {
        await this.processAction(item);
        item.synced = true;
        syncedCount++;
      } catch (error) {
        item.retries++;
        console.warn(`[Offline Engine] Sync failed for item ${item.id}. Retries: ${item.retries}`, error);
        if (item.retries >= 5) {
          item.failed = true;
          failedCount++;
        }
      }
    }

    this.saveQueue(queue);
    
    if (syncedCount > 0) {
      window.dispatchEvent(new Event('db_updated'));
    }

    return { syncedCount, failedCount };
  }

  // Process item against matching endpoint backend
  private async processAction(item: OfflineQueueItem): Promise<any> {
    // Simulated remote sync delay
    await new Promise(resolve => setTimeout(resolve, 600));

    // If syncing a sale, append to our global supabase mock db inside localStorage
    if (item.action === 'sale') {
      const rawSales = localStorage.getItem('supabase_sales') || '[]';
      const sales = JSON.parse(rawSales);
      sales.push({
        id: item.id,
        item: item.data.product || item.data.item || 'SME Trade',
        price: parseFloat(item.data.amount || item.data.price || 0),
        date: new Date(item.timestamp).toISOString().split('T')[0],
        type: 'WhatsApp'
      });
      localStorage.setItem('supabase_sales', JSON.stringify(sales));
      
      // Post to actual express backend so memory store gets logged
      await fetch('/api/sales/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: item.data.product || 'Sale', price: item.data.amount })
      }).catch(() => {});
    }

    if (item.action === 'order') {
      // Append order status
      const response = await fetch('/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: '+27768883000',
          text: `order ${item.data.product || item.data.item || 'Maize'} ${item.data.qty || 10}`
        })
      }).catch(() => {});
      
      if (response && response.ok) {
        const payload = await response.json();
        // confirm the order automatically is fine
        await fetch('/api/whatsapp/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: '+27768883000', text: 'Yes' })
        }).catch(() => {});
      }
    }

    return { status: 'success' };
  }

  // USSD code session handler (*120*411# USSD menu fallback system)
  async handleUSSD(sessionId: string, input: string, currentStep: number = 0): Promise<{ response: string; nextStep: number; endSession?: boolean }> {
    const rawInput = input.trim();
    
    if (currentStep === 0) {
      return {
        response: "CON Welcome to *SMME411* USSD Platform\n1️⃣ Order stock\n2️⃣ Check score\n3️⃣ Get loan\n0️⃣ Exit",
        nextStep: 1
      };
    }
    
    if (currentStep === 1) {
      if (rawInput === '1') {
        return {
          response: "CON Specify bulk order product & quantity:\n_Example: maize meal 20_",
          nextStep: 2
        };
      } else if (rawInput === '2') {
        const score = localStorage.getItem('smme411_trust_score') || '425';
        return {
          response: `END Your current Trust Score is: *${score}/100*\n💡 Record daily sales on WhatsApp to build scoring instantly.`,
          nextStep: 0,
          endSession: true
        };
      } else if (rawInput === '3') {
        const score = parseInt(localStorage.getItem('smme411_trust_score') || '425');
        if (score >= 500) {
          return {
            response: "END CONGRATULATIONS!\nYou pre-qualify for R 15,000 commercial expansion loan.\nApplying via SMS immediately.",
            nextStep: 0,
            endSession: true
          };
        } else {
          return {
            response: `END Loan pending. Build credit ledger on WhatsApp first (current score ${score}/100 less than required 500).`,
            nextStep: 0,
            endSession: true
          };
        }
      } else {
        return {
          response: "END Session closed. Thank you for using SMME411.",
          nextStep: 0,
          endSession: true
        };
      }
    }

    if (currentStep === 2) {
      // User entered product & qty
      await this.queueAction('order', { product: rawInput, qty: 15 });
      return {
        response: `END Thank you! Saved offline order for "${rawInput}". Will sync and buy in co-op pool as soon as you find connection. Check SMS for track ID.`,
        nextStep: 0,
        endSession: true
      };
    }

    return {
      response: "END Session closed.",
      nextStep: 0,
      endSession: true
    };
  }

  clearSynced() {
    const fresh = this.getQueue().filter(i => !i.synced);
    this.saveQueue(fresh);
  }
}

export const offlineFirstEngine = new OfflineFirstEngine();
