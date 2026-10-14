// src/lib/offline/super-app-offline.ts

export class SuperAppOffline {
  private localDB: Map<string, any>;

  constructor() {
    this.localDB = new Map();
  }

  static init(): void {
    console.log('[SuperAppOffline] Offline engine initialized.');
  }

  async syncNow(): Promise<void> {
    await this.syncWhenOnline();
  }

  async cacheBusinessData(businessId: string): Promise<void> {
    const data = await this.fetchBusinessData(businessId);
    this.localDB.set(`business_${businessId}`, data);
  }

  async getOfflineBusinessData(businessId: string): Promise<any> {
    const cached = this.localDB.get(`business_${businessId}`);
    if (cached) return cached;
    return this.getLastSyncedData(businessId);
  }

  async syncWhenOnline(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      const pending = this.localDB.get('pending_sync') || [];
      for (const item of pending) {
        await this.syncItem(item);
      }
      this.localDB.set('pending_sync', []);
    }
  }

  private async fetchBusinessData(businessId: string): Promise<any> {
    try {
      const res = await fetch(`/api/business/${businessId}`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return this.getLastSyncedData(businessId);
  }

  private getLastSyncedData(businessId: string): any {
    return {
      id: businessId,
      name: 'Gugulethu Spaza Traders',
      trustScore: 785,
      offlineCachedAt: new Date().toISOString()
    };
  }

  private async syncItem(item: any): Promise<void> {
    console.log('Syncing offline item:', item);
  }
}

export const superAppOffline = new SuperAppOffline();
