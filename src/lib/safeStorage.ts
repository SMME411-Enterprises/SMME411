// src/lib/safeStorage.ts

const inMemoryStore: Record<string, string> = {};

let isStorageAvailable = false;
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const testKey = '__storage_test_key__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    isStorageAvailable = true;
  }
} catch (e) {
  isStorageAvailable = false;
}

export const safeStorage = {
  getItem: (key: string): string | null => {
    if (isStorageAvailable) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        console.warn(`[safeStorage] getItem failed for key "${key}"`, e);
      }
    }
    return key in inMemoryStore ? inMemoryStore[key] : null;
  },
  
  setItem: (key: string, value: string): void => {
    if (isStorageAvailable) {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch (e) {
        console.warn(`[safeStorage] setItem failed for key "${key}"`, e);
      }
    }
    inMemoryStore[key] = String(value);
  },
  
  removeItem: (key: string): void => {
    if (isStorageAvailable) {
      try {
        window.localStorage.removeItem(key);
        return;
      } catch (e) {
        console.warn(`[safeStorage] removeItem failed for key "${key}"`, e);
      }
    }
    delete inMemoryStore[key];
  },
  
  clear: (): void => {
    if (isStorageAvailable) {
      try {
        window.localStorage.clear();
        return;
      } catch (e) {
        console.warn('[safeStorage] clear failed', e);
      }
    }
    for (const key in inMemoryStore) {
      delete inMemoryStore[key];
    }
  }
};
