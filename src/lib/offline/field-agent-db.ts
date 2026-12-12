// src/lib/offline/field-agent-db.ts
/**
 * IndexedDB State Persistence Layer for FieldAgentApp
 * Manages reliable offline persistence across full-page reloads for:
 * 1. Pre-Shift Checklist & Badge Verification
 * 2. HQ Live Dispatch Comms & Voice Transmission Logs
 * 3. Active SMME Registration Draft Forms & Validation State
 */

const DB_NAME = 'FieldAgentAppDB';
const DB_VERSION = 1;

export interface ChecklistPersistedState {
  id: string;
  checklist: {
    brandedGear: boolean;
    tabletCharge: boolean;
    printedManuals: boolean;
  };
  scannedBadge: { id: string; role: string; officer: string; timestamp: string } | null;
  shiftStarted: boolean;
  lastUpdated: string;
}

export interface DispatchCommsPersistedState {
  id: string;
  isCommsOpen: boolean;
  dispatchAlerts: Array<{ id: number; msg: string; time: string; type: 'info' | 'bounty' | 'emergency'; acknowledged?: boolean }>;
  transmissionLogs: Array<{ id: number; audioLength: string; time: string; status: string }>;
  lastUpdated: string;
}

export interface RegistrationFormPersistedState {
  id: string;
  ownerName: string;
  businessName: string;
  phone: string;
  selectedSector: string;
  area: string;
  businessDescription: string;
  contactNotes: string;
  registrationNumber?: string;
  photoPreview?: string | null;
  lastUpdated: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not available in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains('checklists')) {
        db.createObjectStore('checklists', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('dispatch_comms')) {
        db.createObjectStore('dispatch_comms', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('draft_registration')) {
        db.createObjectStore('draft_registration', { keyPath: 'id' });
      }
    };
  });
}

// Fallback to localStorage if IndexedDB is blocked or throws an exception
const LOCALSTORAGE_KEYS = {
  CHECKLIST: 'smme411_idb_fallback_checklist',
  DISPATCH: 'smme411_idb_fallback_dispatch',
  REGISTRATION: 'smme411_idb_fallback_registration',
};

// ==================== CHECKLIST PERSISTENCE ====================
export async function saveChecklistState(data: Omit<ChecklistPersistedState, 'id' | 'lastUpdated'>): Promise<void> {
  const payload: ChecklistPersistedState = {
    id: 'preshift_checklist',
    ...data,
    lastUpdated: new Date().toISOString(),
  };

  try {
    const db = await openDB();
    const tx = db.transaction('checklists', 'readwrite');
    const store = tx.objectStore('checklists');
    await new Promise<void>((resolve, reject) => {
      const req = store.put(payload);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Fallback to localStorage
    try {
      localStorage.setItem(LOCALSTORAGE_KEYS.CHECKLIST, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }
}

export async function loadChecklistState(): Promise<ChecklistPersistedState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction('checklists', 'readonly');
    const store = tx.objectStore('checklists');
    const result = await new Promise<ChecklistPersistedState | null>((resolve, reject) => {
      const req = store.get('preshift_checklist');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch {
    // Try localStorage fallback
  }

  try {
    const fallback = localStorage.getItem(LOCALSTORAGE_KEYS.CHECKLIST);
    return fallback ? JSON.parse(fallback) : null;
  } catch {
    return null;
  }
}

// ==================== DISPATCH COMMS PERSISTENCE ====================
export async function saveDispatchCommsState(data: Omit<DispatchCommsPersistedState, 'id' | 'lastUpdated'>): Promise<void> {
  const payload: DispatchCommsPersistedState = {
    id: 'ptt_dispatch_comms',
    ...data,
    lastUpdated: new Date().toISOString(),
  };

  try {
    const db = await openDB();
    const tx = db.transaction('dispatch_comms', 'readwrite');
    const store = tx.objectStore('dispatch_comms');
    await new Promise<void>((resolve, reject) => {
      const req = store.put(payload);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(LOCALSTORAGE_KEYS.DISPATCH, JSON.stringify(payload));
    } catch {
      // Ignore
    }
  }
}

export async function loadDispatchCommsState(): Promise<DispatchCommsPersistedState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction('dispatch_comms', 'readonly');
    const store = tx.objectStore('dispatch_comms');
    const result = await new Promise<DispatchCommsPersistedState | null>((resolve, reject) => {
      const req = store.get('ptt_dispatch_comms');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch {
    // Try localStorage fallback
  }

  try {
    const fallback = localStorage.getItem(LOCALSTORAGE_KEYS.DISPATCH);
    return fallback ? JSON.parse(fallback) : null;
  } catch {
    return null;
  }
}

// ==================== ACTIVE REGISTRATION FORM PERSISTENCE ====================
export async function saveDraftRegistrationForm(data: Omit<RegistrationFormPersistedState, 'id' | 'lastUpdated'>): Promise<void> {
  const payload: RegistrationFormPersistedState = {
    id: 'active_draft_form',
    ...data,
    lastUpdated: new Date().toISOString(),
  };

  try {
    const db = await openDB();
    const tx = db.transaction('draft_registration', 'readwrite');
    const store = tx.objectStore('draft_registration');
    await new Promise<void>((resolve, reject) => {
      const req = store.put(payload);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(LOCALSTORAGE_KEYS.REGISTRATION, JSON.stringify(payload));
    } catch {
      // Ignore
    }
  }
}

export async function loadDraftRegistrationForm(): Promise<RegistrationFormPersistedState | null> {
  try {
    const db = await openDB();
    const tx = db.transaction('draft_registration', 'readonly');
    const store = tx.objectStore('draft_registration');
    const result = await new Promise<RegistrationFormPersistedState | null>((resolve, reject) => {
      const req = store.get('active_draft_form');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch {
    // Try localStorage fallback
  }

  try {
    const fallback = localStorage.getItem(LOCALSTORAGE_KEYS.REGISTRATION);
    return fallback ? JSON.parse(fallback) : null;
  } catch {
    return null;
  }
}

export async function clearDraftRegistrationForm(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction('draft_registration', 'readwrite');
    const store = tx.objectStore('draft_registration');
    await new Promise<void>((resolve, reject) => {
      const req = store.delete('active_draft_form');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignore
  }

  try {
    localStorage.removeItem(LOCALSTORAGE_KEYS.REGISTRATION);
  } catch {
    // Ignore
  }
}
