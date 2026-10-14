export interface RecentScanItem {
  id: string;
  name: string;
  timestamp: number;
  type?: string;
  category?: 'Certificates' | 'Inventory' | 'Payments' | 'General';
  durationMs?: number;
  verifiedAt?: string;
}

class ScanHistoryDB {
  private dbName = 'SMME411_ScanStorage';
  private storeName = 'recent_scans';
  private dbVersion = 1;

  private async openDB(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return null;
    }

    return new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(this.dbName, this.dbVersion);

        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(this.storeName)) {
            db.createObjectStore(this.storeName, { keyPath: 'id' });
          }
        };

        request.onsuccess = (event) => {
          resolve((event.target as IDBOpenDBRequest).result);
        };

        request.onerror = (err) => {
          console.warn('IndexedDB open error, using localStorage fallback:', err);
          resolve(null);
        };
      } catch (err) {
        console.warn('IndexedDB exception, using localStorage fallback:', err);
        resolve(null);
      }
    });
  }

  async getRecentScans(limit: number = 5): Promise<RecentScanItem[]> {
    try {
      const db = await this.openDB();
      if (db) {
        return new Promise((resolve) => {
          try {
            const tx = db.transaction(this.storeName, 'readonly');
            const store = tx.objectStore(this.storeName);
            const getAllReq = store.getAll();

            getAllReq.onsuccess = () => {
              const results: RecentScanItem[] = getAllReq.result || [];
              results.sort((a, b) => b.timestamp - a.timestamp);
              resolve(results.slice(0, limit));
            };

            getAllReq.onerror = () => {
              resolve(this.getFallbackLocalStorage(limit));
            };
          } catch (e) {
            resolve(this.getFallbackLocalStorage(limit));
          }
        });
      }
    } catch (e) {
      console.warn('Error fetching recent scans from IndexedDB:', e);
    }

    return this.getFallbackLocalStorage(limit);
  }

  async addScan(scan: RecentScanItem): Promise<RecentScanItem[]> {
    this.saveFallbackLocalStorage(scan);

    try {
      const db = await this.openDB();
      if (db) {
        await new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(this.storeName, 'readwrite');
            const store = tx.objectStore(this.storeName);
            store.put(scan);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      }
    } catch (e) {
      console.warn('Error adding scan to IndexedDB:', e);
    }

    return this.getRecentScans();
  }

  async clearScans(): Promise<void> {
    try {
      localStorage.removeItem('smme411_recent_scans');
    } catch (e) {}

    try {
      const db = await this.openDB();
      if (db) {
        const tx = db.transaction(this.storeName, 'readwrite');
        const store = tx.objectStore(this.storeName);
        store.clear();
      }
    } catch (e) {
      console.warn('Error clearing IndexedDB scans:', e);
    }
  }

  private getFallbackLocalStorage(limit: number): RecentScanItem[] {
    try {
      const raw = localStorage.getItem('smme411_recent_scans');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.sort((a, b) => b.timestamp - a.timestamp);
          return parsed.slice(0, limit);
        }
      }
    } catch (e) {}
    return [];
  }

  private saveFallbackLocalStorage(scan: RecentScanItem) {
    try {
      const raw = localStorage.getItem('smme411_recent_scans');
      let currentScans: RecentScanItem[] = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(currentScans)) currentScans = [];

      currentScans = currentScans.filter((item) => item.id !== scan.id);
      currentScans.unshift(scan);
      currentScans = currentScans.slice(0, 10);

      localStorage.setItem('smme411_recent_scans', JSON.stringify(currentScans));
    } catch (e) {}
  }
}

export const scanHistoryDB = new ScanHistoryDB();
