// src/lib/offline/offline-sync.ts

export interface SyncAction {
  id: string;
  type: string;
  payload: any;
  status: 'pending' | 'syncing' | 'completed' | 'failed';
  createdAt: Date;
}

export class OfflineSync {
  private dbName = 'SMME411_OfflineStore';
  private storeName = 'offline_queue';
  private db: IDBDatabase | null = null;
  private memoryQueue: SyncAction[] = [];

  constructor() {
    if (typeof window !== 'undefined' && window.indexedDB) {
      this.initIndexedDB();
    }
    
    // Auto-listen to online event to resume queues
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        console.log('📶 Internet connection restored! Firing background sync...');
        this.syncPendingActions();
      });
    }
  }

  private initIndexedDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);

      request.onupgradeneeded = (e: any) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'id' });
        }
      };

      request.onsuccess = (e: any) => {
        this.db = e.target.result;
        resolve();
      };

      request.onerror = (e: any) => {
        console.warn('Failed to initialize IndexedDB, falling back to memory queue:', e.target.error);
        resolve();
      };
    });
  }

  // Register an action to be synchronized
  async registerSyncAction(type: string, payload: any): Promise<SyncAction> {
    const action: SyncAction = {
      id: `sync-act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      payload,
      status: 'pending',
      createdAt: new Date()
    };

    if (this.db) {
      await this.saveToIndexedDB(action);
    } else {
      this.memoryQueue.push(action);
    }

    console.log(`📦 [Offline Sync] Action queued locally: "${type}"`);

    // If online, immediately try to synchronize
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      this.syncPendingActions().catch(err => {
        console.warn('Background sync failed, remaining in offline queue:', err);
      });
    }

    return action;
  }

  // Retrieve all pending sync actions
  async getOfflineQueue(): Promise<SyncAction[]> {
    if (this.db) {
      return this.readAllFromIndexedDB();
    }
    return [...this.memoryQueue];
  }

  // Attempt to sync all pending actions with backend
  async syncPendingActions(): Promise<void> {
    const pending = await this.getOfflineQueue();
    const activePending = pending.filter(a => a.status === 'pending');

    if (activePending.length === 0) return;

    console.log(`🚀 [Offline Sync] Attempting to synchronize ${activePending.length} actions...`);

    for (const action of activePending) {
      try {
        action.status = 'syncing';
        if (this.db) await this.saveToIndexedDB(action);

        await this.dispatchSync(action);

        action.status = 'completed';
        if (this.db) {
          await this.removeFromIndexedDB(action.id);
        } else {
          this.memoryQueue = this.memoryQueue.filter(a => a.id !== action.id);
        }
        console.log(`✅ [Offline Sync] Action synced successfully: ${action.type}`);

      } catch (err: any) {
        action.status = 'failed';
        if (this.db) await this.saveToIndexedDB(action);
        console.error(`❌ [Offline Sync] Sync failed for ${action.type}:`, err.message);
      }
    }
  }

  private async dispatchSync(action: SyncAction): Promise<void> {
    // Standard fetch POST pattern to dispatch action to backend endpoints
    let endpoint = '/api/sync';
    if (action.type === 'LEDGER_ENTRY') endpoint = '/api/business/ledger';
    if (action.type === 'WHATSAPP_SESSION') endpoint = '/api/whatsapp/session';
    if (action.type === 'COMPLIANCE_SIGN') endpoint = '/api/onboarding/sign';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(action.payload)
    });

    if (!response.ok) {
      throw new Error(`Server returned status code: ${response.status}`);
    }
  }

  // --- IndexedDB low-level utilities ---

  private saveToIndexedDB(action: SyncAction): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve();
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(action);

      request.onsuccess = () => resolve();
      request.onerror = (e: any) => reject(e.target.error);
    });
  }

  private readAllFromIndexedDB(): Promise<SyncAction[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve([]);
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onsuccess = (e: any) => resolve(e.target.result || []);
      request.onerror = (e: any) => reject(e.target.error);
    });
  }

  private removeFromIndexedDB(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve();
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = (e: any) => reject(e.target.error);
    });
  }
}

export const offlineSync = new OfflineSync();
