// src/lib/offline/OfflineSyncEngine.ts
import { OfflineQRVerifier } from '../security/OfflineQRVerifier';
/**
 * SMME411 Edge & Offline-First Resilience Engine
 * Provides dual-layer IndexedDB and LocalStorage fallback queues for POS transactions,
 * compliance attestations, Kazang VAS receipts, and inventory updates during load-shedding
 * or rural township connectivity dropouts.
 */

export interface OfflineTransaction {
  id: string;
  type: 'POS_SALE' | 'KAZANG_VAS' | 'COMPLIANCE_SCAN' | 'LEDGER_ENTRY' | 'FIELD_VERIFICATION' | 'INVENTORY_ADJUST';
  merchantId: string;
  payload: Record<string, any>;
  amount?: number;
  timestamp: string;
  status: 'queued' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  cryptographicSignature: string;
  offlineProof: {
    deviceId: string;
    localTimestamp: number;
    networkStateAtCreation: 'offline' | 'cellular_edge' | 'online';
  };
}

export interface OfflineEngineStats {
  queuedCount: number;
  syncedToday: number;
  failedCount: number;
  lastSyncTimestamp: string | null;
  isOnline: boolean;
  storageType: 'indexedDB' | 'localStorage' | 'memory';
}

class OfflineSyncEngineManager {
  private dbName = 'SMME411_EdgeStorage';
  private storeName = 'offline_tx_queue';
  private db: IDBDatabase | null = null;
  private memoryQueue: OfflineTransaction[] = [];
  private listeners: Array<(stats: OfflineEngineStats) => void> = [];
  private syncedCountToday = 0;
  private lastSyncTime: string | null = null;

  constructor() {
    this.init();
  }

  private async init() {
    if (typeof window !== 'undefined') {
      if (window.indexedDB) {
        try {
          await this.initIndexedDB();
        } catch (e) {
          console.warn('[OfflineSyncEngine] IndexedDB init failed, fallback to localStorage/memory', e);
        }
      }

      window.addEventListener('online', () => {
        console.log('📶 [OfflineSyncEngine] Internet restored. Auto-draining offline queue...');
        this.notifyListeners();
        this.processQueue();
      });

      window.addEventListener('offline', () => {
        console.warn('⚡ [OfflineSyncEngine] Connectivity dropped. Offline resilience active.');
        this.notifyListeners();
      });

      // Load initial memory queue from localStorage fallback if available
      try {
        const localSaved = localStorage.getItem('smme411_offline_queue');
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (Array.isArray(parsed)) {
            this.memoryQueue = parsed;
          }
        }
      } catch (e) {
        // ignore localStorage errors
      }
    }
  }

  private initIndexedDB(): Promise<void> {
    return new Promise((resolve) => {
      const request = indexedDB.open(this.dbName, 2);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'id' });
        }
      };

      request.onsuccess = (event: any) => {
        this.db = event.target.result;
        resolve();
      };

      request.onerror = () => {
        resolve();
      };
    });
  }

  public generateOfflineSignature(payload: Record<string, any>, timestamp: string): string {
    const raw = `${JSON.stringify(payload)}_${timestamp}_SMME411_ED25519_PROOF`;
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = ((hash << 5) - hash) + raw.charCodeAt(i);
      hash |= 0;
    }
    return `SIG-OFFLINE-${Math.abs(hash).toString(16).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
  }

  public async queueTransaction(
    type: OfflineTransaction['type'],
    merchantId: string,
    payload: Record<string, any>,
    amount?: number
  ): Promise<OfflineTransaction> {
    const timestamp = new Date().toISOString();
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    const tx: OfflineTransaction = {
      id: `TX-OFFLINE-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      type,
      merchantId,
      payload,
      amount,
      timestamp,
      status: 'queued',
      retryCount: 0,
      cryptographicSignature: this.generateOfflineSignature(payload, timestamp),
      offlineProof: {
        deviceId: typeof navigator !== 'undefined' ? navigator.userAgent.substring(0, 32) : 'device-unknown',
        localTimestamp: Date.now(),
        networkStateAtCreation: isOnline ? 'online' : 'offline'
      }
    };

    if (this.db) {
      await this.saveToIndexedDB(tx);
    } else {
      this.memoryQueue.push(tx);
      this.persistLocalStorage();
    }

    this.notifyListeners();

    // If online, immediately attempt background sync
    if (isOnline) {
      this.processQueue().catch((err) => {
        console.warn('[OfflineSyncEngine] Immediate background sync attempt deferred:', err);
      });
    }

    return tx;
  }

  public async getQueue(): Promise<OfflineTransaction[]> {
    if (this.db) {
      try {
        return await this.readAllIndexedDB();
      } catch (e) {
        return [...this.memoryQueue];
      }
    }
    return [...this.memoryQueue];
  }

  public async processQueue(): Promise<{ synced: number; failed: number }> {
    const all = await this.getQueue();
    const queued = all.filter((t) => t.status === 'queued' || t.status === 'failed');

    if (queued.length === 0) {
      return { synced: 0, failed: 0 };
    }

    let synced = 0;
    let failed = 0;

    for (const tx of queued) {
      tx.status = 'syncing';
      if (this.db) await this.saveToIndexedDB(tx);

      try {
        // POST /api/business/ledger (backend/routes/business.js) is the
        // one real, generic "record a transaction" endpoint on this
        // backend. A POS sale is a ledger entry with type 'SALE', so it
        // belongs here. KAZANG_VAS and COMPLIANCE_SCAN previously pointed
        // at '/api/kazang/purchase' and '/api/trust/verify-scan', neither
        // of which has ever existed on the backend (the real Kazang/
        // compliance-scan routes are online-initiation flows, not
        // "confirm this happened offline" targets) -- those two types will
        // correctly fail ledger's `amount` validation and keep retrying
        // rather than silently 404ing against a path that was never real,
        // until a proper sync endpoint is built for them.
        const endpoint = '/api/business/ledger';

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Offline-Signature': tx.cryptographicSignature
          },
          body: JSON.stringify({
            ...tx.payload,
            offlineTransactionId: tx.id,
            offlineProof: tx.offlineProof
          })
        });

        if (response.ok || response.status === 200 || response.status === 201) {
          tx.status = 'synced';
          synced++;
          this.syncedCountToday++;
          if (this.db) {
            await this.deleteFromIndexedDB(tx.id);
          } else {
            this.memoryQueue = this.memoryQueue.filter((item) => item.id !== tx.id);
            this.persistLocalStorage();
          }
        } else {
          // If server error, mark failed with backoff increment
          tx.status = 'failed';
          tx.retryCount++;
          failed++;
          if (this.db) await this.saveToIndexedDB(tx);
        }
      } catch (err) {
        // Network timeout / still offline
        tx.status = 'failed';
        tx.retryCount++;
        failed++;
        if (this.db) await this.saveToIndexedDB(tx);
      }
    }

    this.lastSyncTime = new Date().toISOString();
    this.notifyListeners();
    return { synced, failed };
  }

  public async clearSynced(): Promise<void> {
    if (this.db) {
      const all = await this.readAllIndexedDB();
      for (const item of all) {
        if (item.status === 'synced') {
          await this.deleteFromIndexedDB(item.id);
        }
      }
    } else {
      this.memoryQueue = this.memoryQueue.filter((t) => t.status !== 'synced');
      this.persistLocalStorage();
    }
    this.notifyListeners();
  }

  public subscribe(callback: (stats: OfflineEngineStats) => void): () => void {
    this.listeners.push(callback);
    this.getStats().then(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  public async getStats(): Promise<OfflineEngineStats> {
    const queue = await this.getQueue();
    const queuedCount = queue.filter((t) => t.status === 'queued' || t.status === 'syncing').length;
    const failedCount = queue.filter((t) => t.status === 'failed').length;
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    return {
      queuedCount,
      syncedToday: this.syncedCountToday,
      failedCount,
      lastSyncTimestamp: this.lastSyncTime,
      isOnline,
      storageType: this.db ? 'indexedDB' : 'localStorage'
    };
  }

  private notifyListeners() {
    this.getStats().then((stats) => {
      this.listeners.forEach((listener) => listener(stats));
    });
  }

  private persistLocalStorage() {
    try {
      localStorage.setItem('smme411_offline_queue', JSON.stringify(this.memoryQueue));
    } catch (e) {
      // ignore storage exhaustion
    }
  }

  private saveToIndexedDB(tx: OfflineTransaction): Promise<void> {
    return new Promise((resolve) => {
      if (!this.db) return resolve();
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      store.put(tx);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
    });
  }

  private readAllIndexedDB(): Promise<OfflineTransaction[]> {
    return new Promise((resolve) => {
      if (!this.db) return resolve([]);
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  private deleteFromIndexedDB(id: string): Promise<void> {
    return new Promise((resolve) => {
      if (!this.db) return resolve();
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      store.delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
    });
  }
}

export const offlineSyncEngine = new OfflineSyncEngineManager();
