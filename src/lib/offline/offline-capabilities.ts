// src/lib/offline/offline-capabilities.ts

export class OfflineCapabilities {
  private isIndexedDBSupported: boolean;

  constructor() {
    this.isIndexedDBSupported = typeof window !== 'undefined' && 'indexedDB' in window;
    this.initLocalDB();
  }

  private initLocalDB(): void {
    if (!this.isIndexedDBSupported) return;

    try {
      const request = indexedDB.open('SMME411_Offline', 1);
      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('actions')) db.createObjectStore('actions');
        if (!db.objectStoreNames.contains('transactions')) db.createObjectStore('transactions');
        if (!db.objectStoreNames.contains('documents')) db.createObjectStore('documents');
        if (!db.objectStoreNames.contains('sync_queue')) db.createObjectStore('sync_queue');
      };
    } catch (e) {
      console.log('IndexedDB initialization failed. Falling back to LocalStorage-based offline tracking.', e);
    }
  }

  private async getLocalStorage(key: string): Promise<any> {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  private async setLocalStorage(key: string, value: any): Promise<void> {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage limit reached or disabled', e);
    }
  }

  async captureOffline(businessId: string, action: any): Promise<void> {
    const offlineAction = {
      id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      businessId,
      action,
      timestamp: Date.now(),
      synced: false
    };

    // Store in LocalStorage as main reliable queue
    const queueKey = `actions_${businessId}`;
    const currentQueue = await this.getLocalStorage(queueKey) || [];
    currentQueue.push(offlineAction);
    await this.setLocalStorage(queueKey, currentQueue);

    // Attempt IndexedDB backup write asynchronously
    if (this.isIndexedDBSupported) {
      try {
        const request = indexedDB.open('SMME411_Offline', 1);
        request.onsuccess = (event: any) => {
          const db = event.target.result;
          const transaction = db.transaction(['actions'], 'readwrite');
          const store = transaction.objectStore('actions');
          store.put(offlineAction, offlineAction.id);
        };
      } catch (e) {
        console.warn('Backup IndexedDB write bypassed:', e);
      }
    }

    // Trigger visual notification event in the frontend
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('offline_data_stored', { detail: offlineAction });
      window.dispatchEvent(event);
    }

    // If online, trigger sync immediately
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      await this.syncOfflineData(businessId);
    }
  }

  async syncOfflineData(businessId: string): Promise<void> {
    const queueKey = `actions_${businessId}`;
    const actions = await this.getLocalStorage(queueKey) || [];
    let syncedSome = false;
    
    for (const action of actions) {
      if (!action.synced) {
        try {
          await this.sendActionToServer(action);
          action.synced = true;
          syncedSome = true;
        } catch (error) {
          console.error('Sync failed for offline action:', action, error);
        }
      }
    }

    // Filter out successfully synced items or update their status
    const updatedActions = actions.map((a: any) => {
      if (a.synced) return { ...a, synced: true };
      return a;
    });

    await this.setLocalStorage(queueKey, updatedActions);

    if (syncedSome && typeof window !== 'undefined') {
      const event = new CustomEvent('db_updated');
      window.dispatchEvent(event);
    }
  }

  private async sendActionToServer(action: any): Promise<void> {
    const response = await fetch('/api/offline/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(action)
    });

    if (!response.ok) {
      throw new Error(`Sync api returned status: ${response.status}`);
    }
  }
}
