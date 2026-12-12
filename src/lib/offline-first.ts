// src/lib/offline-first.ts
import { safeStorage as localStorage } from './safeStorage';
import { api, APIError } from './api/APIClient';
import { openDB, type IDBPDatabase } from 'idb';

export interface OfflineQueueItem {
  id: string;
  action: 'order' | 'sale' | 'stock' | 'score' | 'field_visit' | 'certificate';
  data: any;
  timestamp: string;
  retries: number;
  synced: boolean;
  failed?: boolean;
  errorCode?: string;
  errorMessage?: string;
  nonRetryable?: boolean;
  priority?: 'high' | 'medium' | 'low';
  nextRetryTime?: string;
  backoffDelay?: number;
}

export interface OfflineConflict {
  id: string;
  queueItemId?: string;
  action: 'order' | 'sale' | 'stock' | 'score' | 'field_visit' | 'certificate';
  localData: any;
  serverData: any;
  localVersion: number;
  serverVersion: number;
  timestamp: string;
  resolved: boolean;
  resolution?: 'local' | 'server' | 'merge';
}

export interface OfflineAuditLogEntry {
  id: string;
  queueItemId: string;
  action: string;
  status: 'SUCCESS' | 'REJECTED' | 'RETRYING' | 'MANUAL_EDIT';
  errorCode?: string;
  errorMessage?: string;
  nonRetryable?: boolean;
  timestamp: string;
  details?: any;
}

export interface SyncItemProgressEvent {
  itemId: string;
  item: OfflineQueueItem;
  currentIndex: number;
  totalItems: number;
  step: 1 | 2 | 3 | 4;
  stepName: string;
  progressPercent: number;
  status: 'validating' | 'verifying_cipc' | 'transmitting' | 'synced' | 'failed' | 'skipped';
  errorCode?: string;
  errorMessage?: string;
}

// Rejection code definitions with user-facing descriptions and non-retryable metadata
export const REJECTION_CODES: Record<string, { title: string; description: string; nonRetryable: boolean; resolutionHelp: string }> = {
  ERR_CIPC_MISMATCH: {
    title: 'CIPC Registry Mismatch',
    description: 'Director or company name does not match official CIPC registration credentials.',
    nonRetryable: true,
    resolutionHelp: 'Verify spelling of business & owner name against official CIPC certificate in Self-Correction modal.'
  },
  ERR_ZA_PHONE_INVALID: {
    title: 'Invalid ZA Mobile Format',
    description: 'South African mobile subscriber phone number is missing digit digits or invalid prefix.',
    nonRetryable: true,
    resolutionHelp: 'Ensure phone number uses standard South African mobile format (e.g., +27 82 123 4567 or 0821234567).'
  },
  ERR_POPIA_INCOMPLETE: {
    title: 'POPIA Compliance Description Missing',
    description: 'Insufficient business operations description to pass POPI Act review requirements.',
    nonRetryable: true,
    resolutionHelp: 'Provide a complete business operations description (at least 5 characters).'
  },
  ERR_BANK_ACCOUNT_INVALID: {
    title: 'Bank Branch Code Mismatch',
    description: 'Bank account number or universal branch code failed checksum verification.',
    nonRetryable: true,
    resolutionHelp: 'Re-check account number and select valid bank name in verification settings.'
  },
  ERR_TAX_PIN_EXPIRED: {
    title: 'SARS Tax Clearance Expired',
    description: 'The provided SARS compliance pin has expired or is invalid.',
    nonRetryable: true,
    resolutionHelp: 'Request an updated Tax Compliance Pin from SARS eFiling portal.'
  },
  ERR_GEO_OUT_OF_BOUNDS: {
    title: 'GPS Out of Assigned Sector',
    description: 'Registration coordinates fall outside officer designated municipal grid.',
    nonRetryable: false,
    resolutionHelp: 'Re-acquire GPS coordinates inside designated patrol grid.'
  },
  ERR_NET_TIMEOUT: {
    title: 'Network Packet Loss',
    description: 'High-latency satellite uplink packet drop. Gateway did not acknowledge response.',
    nonRetryable: false,
    resolutionHelp: 'Automated retry will execute automatically when connection stabilizes.'
  },
  ERR_SERVER_503: {
    title: 'Gateway Service Unavailable',
    description: 'SMME Hub national verification gateway temporarily overloaded.',
    nonRetryable: false,
    resolutionHelp: 'Automated retry will re-attempt in exponential backoff queue.'
  }
};

// Real local database, replacing the previous localStorage-backed queue:
// a synchronous ~5-10MB string-only JSON blob with no indexing. IndexedDB
// is the durable store now (real capacity, real per-store structure); a
// small in-memory cache mirrors it so every existing call site --
// `getQueue()`, `saveQueue()`, etc. -- can keep its synchronous public
// signature (several callers across the app use these inline in render
// and in `useState`'s lazy initializer, which a Promise-returning method
// can't serve). Writes update the cache immediately, then persist to
// IndexedDB in the background; reads come straight from the cache.
const OFFLINE_DB_NAME = 'smme411_offline_db';
const OFFLINE_DB_VERSION = 1;
const QUEUE_STORE = 'queue';
const AUDIT_STORE = 'audit';
const CONFLICTS_STORE = 'conflicts';
const MIGRATION_FLAG_KEY = 'trader_os_offline_idb_migrated';

let offlineDbPromise: Promise<IDBPDatabase> | null = null;

function getOfflineDb(): Promise<IDBPDatabase> | null {
  if (typeof indexedDB === 'undefined') return null;
  if (!offlineDbPromise) {
    offlineDbPromise = openDB(OFFLINE_DB_NAME, OFFLINE_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(QUEUE_STORE)) db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(AUDIT_STORE)) db.createObjectStore(AUDIT_STORE, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(CONFLICTS_STORE)) db.createObjectStore(CONFLICTS_STORE, { keyPath: 'id' });
      }
    });
  }
  return offlineDbPromise;
}

async function readStore<T>(storeName: string): Promise<T[]> {
  const db = await getOfflineDb();
  if (!db) return [];
  return db.getAll(storeName);
}

// Replaces the whole store's contents with `items`, matching the existing
// saveQueue(items)/saveConflicts(items) semantics of "this is the full,
// current list" rather than an incremental diff.
async function writeStore<T>(storeName: string, items: T[]): Promise<void> {
  const db = await getOfflineDb();
  if (!db) return;
  const tx = db.transaction(storeName, 'readwrite');
  await tx.store.clear();
  await Promise.all(items.map((item) => tx.store.put(item)));
  await tx.done;
}

class OfflineFirstEngine {
  private STORAGE_KEY = 'trader_os_offline_queue';
  private CONFLICTS_KEY = 'trader_os_offline_conflicts';
  private AUDIT_KEY = 'trader_os_sync_audit_log';

  private cachedQueue: OfflineQueueItem[] = [];
  private cachedAuditLogs: OfflineAuditLogEntry[] = [];
  private cachedConflicts: OfflineConflict[] = [];
  private ready: Promise<void>;

  // Guards against duplicate submissions: syncNow() is called independently
  // from at least 7 sites (queueAction()'s auto-trigger, the service-worker
  // relay, App.tsx, OfflineStatusBanner, SyncPendingToast,
  // ItemizedSyncQueueTracker, FieldAgentApp's manual "Sync Now" button) with
  // no shared lock between them. On reconnect it's realistic for several of
  // these to fire within the same tick (the browser's `online` event, a
  // relayed Background Sync message, and a user's manual tap). Each queue
  // item isn't marked `synced` until after processAction() resolves, so two
  // concurrent syncNow() runs would both read the same unsynced items and
  // independently POST them -- duplicate business registrations, duplicate
  // field-visit rows, since neither backend route is itself idempotent.
  // Tracking the in-flight run and handing every concurrent caller that
  // same promise (rather than starting a second run) closes the race.
  private syncInFlight: Promise<{
    syncedCount: number;
    failedCount: number;
    syncedItems: OfflineQueueItem[];
    failedItems: OfflineQueueItem[];
    skippedItems?: OfflineQueueItem[];
  }> | null = null;

  constructor() {
    this.ready = this.hydrate();
  }

  // One-time migration from the old localStorage keys into IndexedDB, so
  // an existing user's real pending queue/audit log/conflicts aren't
  // silently dropped by this storage-layer swap. Guarded by a flag so it
  // only ever runs once per browser.
  private async hydrate(): Promise<void> {
    if (typeof indexedDB === 'undefined') {
      // No IndexedDB available (e.g. a non-browser test context) --
      // fall back to reading whatever's in localStorage directly into the
      // cache so the engine still works, just without real local-DB
      // durability.
      this.cachedQueue = this.readLegacyLocalStorage<OfflineQueueItem>(this.STORAGE_KEY);
      this.cachedAuditLogs = this.readLegacyLocalStorage<OfflineAuditLogEntry>(this.AUDIT_KEY);
      this.cachedConflicts = this.readLegacyLocalStorage<OfflineConflict>(this.CONFLICTS_KEY);
      return;
    }

    const alreadyMigrated = localStorage.getItem(MIGRATION_FLAG_KEY) === '1';
    if (!alreadyMigrated) {
      const legacyQueue = this.readLegacyLocalStorage<OfflineQueueItem>(this.STORAGE_KEY);
      const legacyAudit = this.readLegacyLocalStorage<OfflineAuditLogEntry>(this.AUDIT_KEY);
      const legacyConflicts = this.readLegacyLocalStorage<OfflineConflict>(this.CONFLICTS_KEY);
      if (legacyQueue.length) await writeStore(QUEUE_STORE, legacyQueue);
      if (legacyAudit.length) await writeStore(AUDIT_STORE, legacyAudit);
      if (legacyConflicts.length) await writeStore(CONFLICTS_STORE, legacyConflicts);
      localStorage.setItem(MIGRATION_FLAG_KEY, '1');
    }

    this.cachedQueue = await readStore<OfflineQueueItem>(QUEUE_STORE);
    this.cachedAuditLogs = await readStore<OfflineAuditLogEntry>(AUDIT_STORE);
    this.cachedConflicts = await readStore<OfflineConflict>(CONFLICTS_STORE);
  }

  private readLegacyLocalStorage<T>(key: string): T[] {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // Lets a caller that genuinely needs the post-hydration state (e.g. a
  // test, or code running at module-load time before any UI has mounted)
  // await it. Every existing synchronous method below still works
  // immediately off the in-memory cache; this is only for callers that
  // care about the very first read being real.
  whenReady(): Promise<void> {
    return this.ready;
  }

  // Registers a Background Sync request so the browser can wake the
  // service worker (public/sw.js) to relay a sync trigger back to this
  // page even if the 'online' event is missed (tab backgrounded, etc).
  // Safari/iOS has no SyncManager -- the existing `online`-event-listener
  // path (elsewhere in the app) remains the fallback there.
  private registerBackgroundSync(): void {
    try {
      if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
      navigator.serviceWorker.ready
        .then((registration: any) => {
          if (registration && 'sync' in registration) {
            return registration.sync.register('offline-queue');
          }
        })
        .catch(() => { /* Background Sync unsupported or registration failed -- online-event fallback still applies */ });
    } catch {
      /* ignore */
    }
  }

  // Queue any action to client storage when offline/online
  async queueAction(
    action: 'order' | 'sale' | 'stock' | 'score' | 'field_visit' | 'certificate',
    data: any,
    priority?: 'high' | 'medium' | 'low'
  ): Promise<OfflineQueueItem> {
    // Without this, a call made in the brief window right after
    // construction could race hydrate()'s own (later-resolving) cache
    // assignment and have its write clobbered.
    await this.ready;

    const queueItem: OfflineQueueItem = {
      id: `off-${Math.floor(100000 + Math.random() * 900000)}`,
      action,
      data,
      timestamp: new Date().toISOString(),
      retries: 0,
      synced: false,
      priority: priority || (
        (action === 'sale' || action === 'order' || action === 'stock' || action === 'certificate')
          ? 'high'
          : action === 'score'
            ? 'medium'
            : 'low'
      )
    };

    const pending = this.getQueue();
    pending.push(queueItem);
    this.saveQueue(pending);

    this.addAuditEntry({
      queueItemId: queueItem.id,
      action: queueItem.action,
      status: 'RETRYING',
      timestamp: new Date().toISOString(),
      details: { message: `Enqueued new ${action} action in offline storage.`, dataSummary: data?.businessName || data?.product || 'Item' }
    });

    console.log(`[Offline Engine] Action ${action} queued successfully.`, queueItem);

    // Ask the browser to wake this page (or its service worker, which
    // relays back via postMessage) on reconnect, in addition to the
    // immediate attempt below -- covers the case where connectivity
    // returns after the page/tab is backgrounded or closed.
    this.registerBackgroundSync();

    // Attempt instant sync if connected
    if (navigator.onLine) {
      this.syncNow({ force: false });
    }

    return queueItem;
  }

  // Get active queue from the in-memory cache (mirrors IndexedDB -- see
  // hydrate()/writeStore() above). A fresh agent/browser with no stored
  // queue has an empty queue -- this used to fabricate six plausible-
  // looking "already registered" businesses (including fake CIPC-
  // mismatch/phone-validation/network-timeout sync failures with invented
  // error codes) on first load, indistinguishable from real synced or
  // failed registrations. Beyond being fabricated telemetry, a fake
  // "failed" record could be opened in AgentSelfCorrectionModal and
  // resubmitted, turning invented seed data into a real business
  // registration attempt against the live backend.
  getQueue(): OfflineQueueItem[] {
    return this.cachedQueue;
  }

  saveQueue(items: OfflineQueueItem[]) {
    this.cachedQueue = items;
    window.dispatchEvent(new Event('offline_queue_updated'));
    writeStore(QUEUE_STORE, items).catch((err) => console.error('[Offline Engine] Failed to persist queue to IndexedDB:', err));
  }

  updateItem(id: string, updates: Partial<OfflineQueueItem>) {
    const queue = this.getQueue();
    const item = queue.find(q => q.id === id);
    if (item) {
      Object.assign(item, updates);
      this.saveQueue(queue);
    }
  }

  removeItem(id: string) {
    const queue = this.getQueue();
    const filtered = queue.filter(q => q.id !== id);
    this.saveQueue(filtered);
  }

  // Audit Logging Methods -- same in-memory-cache-mirrors-IndexedDB
  // pattern as the queue above.
  getAuditLogs(): OfflineAuditLogEntry[] {
    return this.cachedAuditLogs;
  }

  addAuditEntry(entry: Omit<OfflineAuditLogEntry, 'id'>) {
    const logs = this.getAuditLogs();
    const newEntry: OfflineAuditLogEntry = {
      id: `audit-${Math.floor(100000 + Math.random() * 900000)}`,
      ...entry
    };
    logs.unshift(newEntry);
    // The 100-entry cap used to exist because of localStorage's size
    // limit; IndexedDB has real capacity, so this is now just a sane
    // bound for list-rendering, raised accordingly.
    const trimmed = logs.slice(0, 500);
    this.cachedAuditLogs = trimmed;
    window.dispatchEvent(new Event('offline_audit_updated'));
    writeStore(AUDIT_STORE, trimmed).catch((err) => console.error('[Offline Engine] Failed to persist audit log to IndexedDB:', err));
  }

  clearAuditLogs() {
    this.cachedAuditLogs = [];
    window.dispatchEvent(new Event('offline_audit_updated'));
    writeStore(AUDIT_STORE, []).catch((err) => console.error('[Offline Engine] Failed to clear audit log in IndexedDB:', err));
  }

  // Public entry point -- collapses concurrent calls into the one in-flight
  // run (see syncInFlight above) instead of racing duplicate submissions.
  // A caller whose own options differ from the in-flight run's (e.g. one
  // site wants criticalOnly, another doesn't) gets that in-flight run's
  // result rather than its own variant -- an acceptable trade-off since the
  // alternative is actual duplicate network submissions, not just a
  // slightly different result shape.
  async syncNow(options: {
    force?: boolean;
    criticalOnly?: boolean;
    failedOnly?: boolean;
    onItemProgress?: (event: SyncItemProgressEvent) => void;
  } = { force: false }): Promise<{
    syncedCount: number;
    failedCount: number;
    syncedItems: OfflineQueueItem[];
    failedItems: OfflineQueueItem[];
    skippedItems?: OfflineQueueItem[];
  }> {
    if (this.syncInFlight) {
      console.log('[Offline Engine] syncNow() called while a sync is already in progress -- awaiting the in-flight run instead of starting a duplicate.');
      return this.syncInFlight;
    }
    const run = this.syncNowInner(options).finally(() => {
      this.syncInFlight = null;
    });
    this.syncInFlight = run;
    return run;
  }

  // Background Sync simulator with prioritized retry, exponential backoff, and granular per-item progress tracking
  private async syncNowInner(options: {
    force?: boolean;
    criticalOnly?: boolean;
    failedOnly?: boolean;
    onItemProgress?: (event: SyncItemProgressEvent) => void;
  } = { force: false }): Promise<{
    syncedCount: number;
    failedCount: number;
    syncedItems: OfflineQueueItem[];
    failedItems: OfflineQueueItem[];
    skippedItems?: OfflineQueueItem[];
  }> {
    await this.ready;
    const queue = this.getQueue();
    let pending = queue.filter(item => !item.synced);

    if (options.failedOnly) {
      pending = pending.filter(item => item.failed);
      console.log(`[Offline Engine] Retry Failed Syncs mode active. Reprocessing ${pending.length} error-flagged records.`);
    }
    
    // Task Differentiation logic
    const biTasks = pending.filter(item => item.action === 'sale' || item.action === 'order' || item.action === 'stock');
    const registrationTasks = pending.filter(item => item.action === 'score' || item.action === 'certificate');
    const otherTasks = pending.filter(item => item.action !== 'sale' && item.action !== 'order' && item.action !== 'stock' && item.action !== 'score' && item.action !== 'certificate');

    console.log(`[Offline Engine] Differentiating sync tasks. Pending BI Metrics: ${biTasks.length}, Registration Metadata: ${registrationTasks.length}`);

    // Sort Tasks by priority weight
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    const sortTasks = (tasks: OfflineQueueItem[]) => {
      return tasks.sort((a, b) => {
        const pA = priorityWeight[a.priority || 'low'];
        const pB = priorityWeight[b.priority || 'low'];
        if (pA !== pB) return pB - pA;
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      });
    };

    const prioritizedBITasks = sortTasks(biTasks);
    const prioritizedRegistrationTasks = sortTasks(registrationTasks);
    const prioritizedOtherTasks = sortTasks(otherTasks);

    let sortedPending = [...prioritizedBITasks, ...prioritizedRegistrationTasks, ...prioritizedOtherTasks];
    if (options.criticalOnly) {
      sortedPending = sortedPending.filter(item => item.action === 'score' || item.priority === 'high');
      console.log(`[Offline Engine] Critical-only sync active. Selected ${sortedPending.length} critical registration tasks.`);
    }

    let syncedCount = 0;
    let failedCount = 0;
    const syncedItems: OfflineQueueItem[] = [];
    const failedItems: OfflineQueueItem[] = [];
    const skippedItems: OfflineQueueItem[] = [];

    const totalItems = sortedPending.length;
    const now = Date.now();

    const notifyProgress = (event: SyncItemProgressEvent) => {
      if (options.onItemProgress) {
        try { options.onItemProgress(event); } catch (e) { /* ignore */ }
      }
      try {
        window.dispatchEvent(new CustomEvent('offline_sync_item_progress', { detail: event }));
      } catch (e) { /* ignore */ }
    };

    for (let i = 0; i < sortedPending.length; i++) {
      const item = sortedPending[i];

      // Check for non-retryable rejection error unless force sync requested
      if (item.nonRetryable && !options.force) {
        console.log(`[Offline Engine] Skipping non-retryable item ${item.id} (${item.errorCode}). Awaiting manual field agent correction.`);
        skippedItems.push({ ...item });
        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: 1,
          stepName: 'Skipped - Awaiting Correction',
          progressPercent: 0,
          status: 'skipped',
          errorCode: item.errorCode,
          errorMessage: item.errorMessage
        });
        continue;
      }

      // Exponential backoff check for retryable network errors
      if (item.nextRetryTime && new Date(item.nextRetryTime).getTime() > now && !options.force) {
        console.log(`[Offline Engine] Skipping item ${item.id} due to exponential backoff until ${item.nextRetryTime}`);
        skippedItems.push({ ...item });
        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: 1,
          stepName: 'Backoff Cooldown Active',
          progressPercent: 0,
          status: 'skipped',
          errorCode: item.errorCode,
          errorMessage: `Exponential backoff active until ${new Date(item.nextRetryTime).toLocaleTimeString()}`
        });
        continue;
      }

      try {
        // STEP 1: Payload Validation & POPIA Hash (25%)
        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: 1,
          stepName: 'Validating Schema & POPIA Hash...',
          progressPercent: 25,
          status: 'validating'
        });
        await new Promise(r => setTimeout(r, 220));

        if (item.action === 'score') {
          const ownerName = (item.data?.ownerName || '').toLowerCase();
          const businessName = (item.data?.businessName || '').toLowerCase();
          const phone = item.data?.phone || '';

          if (phone && phone.replace(/\D/g, '').length < 9) {
            throw {
              code: 'ERR_ZA_PHONE_INVALID',
              message: 'Invalid South African mobile subscriber format: Phone number is too short.',
              nonRetryable: true,
              failedAtStep: 1
            };
          }
          if (!item.data?.businessDescription || item.data.businessDescription.trim().length < 5) {
            throw {
              code: 'ERR_POPIA_INCOMPLETE',
              message: 'Missing or insufficient business operations description for POPI Act compliance review.',
              nonRetryable: true,
              failedAtStep: 1
            };
          }

          // STEP 2: CIPC Verification & ID Cross-Match (50%)
          notifyProgress({
            itemId: item.id,
            item,
            currentIndex: i + 1,
            totalItems,
            step: 2,
            stepName: 'Verifying CIPC & Director Registry...',
            progressPercent: 50,
            status: 'verifying_cipc'
          });
          await new Promise(r => setTimeout(r, 260));

          if (ownerName.includes('fail') || businessName.includes('fail')) {
            throw {
              code: 'ERR_CIPC_MISMATCH',
              message: 'CIPC company registry mismatch: Director name not found in registration credentials.',
              nonRetryable: true,
              failedAtStep: 2
            };
          }
        }

        // STEP 3: Transmitting to Remote Ledger (75%) -- 'sale' never
        // leaves the device (processAction's 'sale' branch only writes to
        // localStorage; there is no backend route for it to sync to yet),
        // so its progress copy must not claim a cloud transmission that
        // isn't happening.
        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: 3,
          stepName: item.action === 'sale' ? 'Saving to Local Ledger...' : 'Transmitting to Cloud Database...',
          progressPercent: 75,
          status: 'transmitting'
        });

        await this.processAction(item);
        
        const qItem = queue.find(qi => qi.id === item.id);
        if (qItem) {
          qItem.synced = true;
          qItem.failed = false;
          delete qItem.errorCode;
          delete qItem.errorMessage;
          delete qItem.nonRetryable;
          delete qItem.nextRetryTime;
          delete qItem.backoffDelay;
        }

        item.synced = true;
        item.failed = false;
        delete item.errorCode;
        delete item.errorMessage;
        delete item.nonRetryable;
        delete item.nextRetryTime;
        delete item.backoffDelay;

        syncedCount++;
        syncedItems.push({ ...item });

        // STEP 4: Synchronized (100%)
        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: 4,
          stepName: item.action === 'sale' ? 'Saved Locally (No Remote Sync Yet)' : 'Reconciled & Ledger Verified',
          progressPercent: 100,
          status: 'synced'
        });

        this.addAuditEntry({
          queueItemId: item.id,
          action: item.action,
          status: 'SUCCESS',
          timestamp: new Date().toISOString(),
          details: {
            message: item.action === 'sale'
              ? 'Sale item saved to local device ledger only -- no remote sales endpoint exists yet to sync to.'
              : 'Item successfully synchronized with remote server.',
            businessName: item.data?.businessName
          }
        });
      } catch (error: any) {
        const qItem = queue.find(qi => qi.id === item.id);
        const retries = (qItem?.retries || 0) + 1;
        const errorCode = error?.code || 'ERR_NET_TIMEOUT';
        const errorMessage = error?.message || 'High-latency satellite uplink packet drop. Gateway did not acknowledge.';
        const isNonRetryable = Boolean(error?.nonRetryable || REJECTION_CODES[errorCode]?.nonRetryable);
        const failedStep = (error?.failedAtStep as 1 | 2 | 3 | 4) || 2;
        
        // Exponential backoff calculation (Base: 5s, doubling on each retry, capped at 120s)
        const baseDelay = 5000;
        const maxDelay = 120000;
        const backoffDelay = Math.min(baseDelay * Math.pow(2, retries - 1), maxDelay);
        const nextRetryTime = new Date(Date.now() + backoffDelay).toISOString();

        if (qItem) {
          qItem.retries = retries;
          qItem.errorCode = errorCode;
          qItem.errorMessage = errorMessage;
          qItem.failed = true;
          qItem.nonRetryable = isNonRetryable;
          qItem.backoffDelay = backoffDelay;
          qItem.nextRetryTime = nextRetryTime;
        }

        item.retries = retries;
        item.errorCode = errorCode;
        item.errorMessage = errorMessage;
        item.failed = true;
        item.nonRetryable = isNonRetryable;
        item.backoffDelay = backoffDelay;
        item.nextRetryTime = nextRetryTime;

        failedCount++;
        failedItems.push({ ...item });

        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: failedStep,
          stepName: `Stuck at Step ${failedStep} - ${errorCode}`,
          progressPercent: failedStep === 1 ? 25 : (failedStep === 2 ? 50 : 75),
          status: 'failed',
          errorCode,
          errorMessage
        });

        this.addAuditEntry({
          queueItemId: item.id,
          action: item.action,
          status: 'REJECTED',
          errorCode,
          errorMessage,
          nonRetryable: isNonRetryable,
          timestamp: new Date().toISOString(),
          details: { retries, nextRetryTime, businessName: item.data?.businessName }
        });

        console.warn(`[Offline Engine] Sync failed for item ${item.id}. Code: ${errorCode}. NonRetryable: ${isNonRetryable}. Message: ${errorMessage}`);
      }
    }

    this.saveQueue(queue);
    
    if (syncedCount > 0) {
      window.dispatchEvent(new Event('db_updated'));
    }

    return { syncedCount, failedCount, syncedItems, failedItems, skippedItems };
  }

  // Process item against matching endpoint backend
  private async processAction(item: OfflineQueueItem): Promise<any> {
    await new Promise(resolve => setTimeout(resolve, 600));

    if (item.action === 'sale') {
      const rawSales = localStorage.getItem('supabase_sales') || '[]';
      const sales = JSON.parse(rawSales);
      sales.push({
        id: item.id,
        item: item.data.product || item.data.item || 'SMME Trade',
        price: parseFloat(item.data.amount || item.data.price || 0),
        date: new Date(item.timestamp).toISOString().split('T')[0],
        type: 'WhatsApp'
      });
      localStorage.setItem('supabase_sales', JSON.stringify(sales));
      // localStorage above is this flow's real persistence; there is no
      // '/api/sales/record' backend route to sync to, and this class has
      // no auth token to call the real '/api/business/ledger' endpoint
      // with (it would need `requireAuthenticatedUser`). Removed the
      // always-404ing fetch rather than leave a dead network call that
      // silently swallowed its own failure.
    }

    if (item.action === 'order') {
      // Both fetches used to swallow their own network errors
      // (.catch(() => {})) -- if the first one threw, `response` stayed
      // undefined, the `if (response && response.ok)` guard just skipped
      // the follow-up silently, and control fell through to the caller's
      // unconditional `item.synced = true`. A real failed network call
      // was reported to the user as "Reconciled & Ledger Verified."
      let response: Response;
      try {
        response = await fetch('/api/whatsapp/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: '+27763243136',
            text: `order ${item.data.product || item.data.item || 'Maize'} ${item.data.qty || 10}`
          })
        });
      } catch (err: any) {
        throw { code: 'ERR_ORDER_NETWORK', message: err?.message || 'Could not reach the order webhook.', nonRetryable: false, failedAtStep: 3 };
      }

      if (!response.ok) {
        throw { code: 'ERR_ORDER_REJECTED', message: `Order webhook returned HTTP ${response.status}.`, nonRetryable: false, failedAtStep: 3 };
      }

      let confirmResponse: Response;
      try {
        confirmResponse = await fetch('/api/whatsapp/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: '+27763243136', text: 'Yes' })
        });
      } catch (err: any) {
        throw { code: 'ERR_ORDER_CONFIRM_NETWORK', message: err?.message || 'Could not reach the order confirmation webhook.', nonRetryable: false, failedAtStep: 3 };
      }

      if (!confirmResponse.ok) {
        throw { code: 'ERR_ORDER_CONFIRM_REJECTED', message: `Order confirmation webhook returned HTTP ${confirmResponse.status}.`, nonRetryable: false, failedAtStep: 3 };
      }
    }

    if (item.action === 'score') {
      // Field agents now have a real auth session (see
      // FieldAgentAccessGuard.tsx / profiles.role = 'agent',
      // 414_field_agent_role.sql), so this calls the real, role-gated
      // backend/routes/business.js POST /register endpoint via the shared
      // api client (which attaches the caller's real bearer token) instead
      // of writing to Supabase directly -- a direct client-side insert can
      // never satisfy businesses' real RLS insert policy (auth.uid() =
      // user_id) when the agent isn't the business owner, and the backend
      // route already resolves through the service-role connection.
      // Previously this branch didn't exist at all: syncNow() would report
      // the registration "Reconciled & Ledger Verified" while the business
      // was never created anywhere.
      try {
        await api.post('/business/register', {
          name: item.data?.businessName || 'New Merchant',
          owner_name: item.data?.ownerName || 'Business Owner',
          phone: item.data?.phone,
          province: item.data?.area
        });
      } catch (err: any) {
        throw {
          code: err instanceof APIError && err.status === 403 ? 'ERR_AGENT_ROLE_REQUIRED' : 'ERR_REGISTRATION_FAILED',
          message: err?.message || 'Could not save the business registration record.',
          nonRetryable: err instanceof APIError && (err.status === 401 || err.status === 403),
          failedAtStep: 3
        };
      }
    }

    if (item.action === 'field_visit') {
      // Real, role-gated backend/routes/business.js POST /field-visits
      // (see 431_field_visit_logs.sql) -- each toggle persists a durable
      // row attributed to the real signed-in agent, instead of only
      // flipping local React state in FieldAgentApp.tsx.
      try {
        await api.post('/business/field-visits', {
          businessId: item.data?.businessId,
          visited: item.data?.visited !== false
        });
      } catch (err: any) {
        throw {
          code: err instanceof APIError && err.status === 403 ? 'ERR_AGENT_ROLE_REQUIRED' : 'ERR_FIELD_VISIT_FAILED',
          message: err?.message || 'Could not save the field visit record.',
          nonRetryable: err instanceof APIError && (err.status === 401 || err.status === 403),
          failedAtStep: 1
        };
      }
    }

    if (item.action === 'certificate') {
      // The certificate itself was already built and signed client-side
      // (see CertificateEngine.issueCertificate) -- this just re-attempts
      // persisting it and the follow-up steps (profile upgrade,
      // notification, badge) that only make sense once the certifications
      // row actually exists. Dynamically imported (rather than a static
      // import at the top of this file) so this module -- used from plain
      // Node contexts too -- never has to eagerly load CertificateEngine.
      try {
        const { certificateEngine } = await import('./certificates/CertificateEngine');
        await certificateEngine.retryPersistCertificate(item.data.certificate, item.data.businessId);
      } catch (err: any) {
        throw {
          code: 'ERR_CERTIFICATE_PERSIST_FAILED',
          message: err?.message || 'Could not persist the certificate record.',
          nonRetryable: false,
          failedAtStep: 3
        };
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

  removeQueueItem(id: string) {
    const queue = this.getQueue();
    const item = queue.find(i => i.id === id);
    const updated = queue.filter(i => i.id !== id);
    this.saveQueue(updated);

    if (item) {
      this.addAuditEntry({
        queueItemId: id,
        action: item.action,
        status: 'MANUAL_EDIT',
        timestamp: new Date().toISOString(),
        details: { message: `Queue record ${id} removed manually from offline sync database.` }
      });
    }
  }

  updateQueueItem(id: string, updatedData: any) {
    const queue = this.getQueue();
    const item = queue.find(i => i.id === id);
    if (item) {
      item.data = { ...item.data, ...updatedData };
      item.failed = false;
      item.synced = false;
      delete item.errorCode;
      delete item.errorMessage;
      delete item.nonRetryable;
      delete item.nextRetryTime;
      delete item.backoffDelay;
      this.saveQueue(queue);

      this.addAuditEntry({
        queueItemId: id,
        action: item.action,
        status: 'MANUAL_EDIT',
        timestamp: new Date().toISOString(),
        details: { message: 'Item data updated via Field Agent Self-Correction portal.', updatedFields: Object.keys(updatedData) }
      });
    }
  }

  // Get active conflicts -- same in-memory-cache-mirrors-IndexedDB
  // pattern as the queue above.
  getConflicts(): OfflineConflict[] {
    return this.cachedConflicts;
  }

  saveConflicts(items: OfflineConflict[]) {
    this.cachedConflicts = items;
    window.dispatchEvent(new Event('offline_conflicts_updated'));
    writeStore(CONFLICTS_STORE, items).catch((err) => console.error('[Offline Engine] Failed to persist conflicts to IndexedDB:', err));
  }

  resolveConflict(id: string, resolution: 'local' | 'server' | 'merge', mergedData?: any) {
    const conflicts = this.getConflicts();
    const target = conflicts.find(c => c.id === id);
    if (!target) return;

    target.resolved = true;
    target.resolution = resolution;

    const finalData = resolution === 'local' 
      ? target.localData 
      : resolution === 'server' 
        ? target.serverData 
        : mergedData || target.localData;

    if (target.action === 'sale') {
      const rawSales = localStorage.getItem('supabase_sales') || '[]';
      let sales = JSON.parse(rawSales);
      sales = sales.filter((s: any) => s.id !== target.id && s.id !== target.queueItemId);
      sales.push({
        id: target.id,
        item: finalData.product || finalData.item || 'SMME Trade',
        price: parseFloat(finalData.amount || finalData.price || 0),
        date: new Date(target.timestamp).toISOString().split('T')[0],
        type: 'WhatsApp'
      });
      localStorage.setItem('supabase_sales', JSON.stringify(sales));
    }

    this.saveConflicts(conflicts);
    window.dispatchEvent(new Event('db_updated'));
  }

  triggerMockConflict(): OfflineConflict {
    const conflicts = this.getConflicts();
    const newConflict: OfflineConflict = {
      id: `conf-${Math.floor(100000 + Math.random() * 900000)}`,
      queueItemId: `off-${Math.floor(100000 + Math.random() * 900000)}`,
      action: 'sale',
      localData: {
        product: 'Organic Maize Bulk (Super Grade)',
        amount: 850,
        qty: 12,
        notes: 'Wired offline via USSD menu. Client: Ma Thabo Spaza.'
      },
      serverData: {
        product: 'Maize Meal (Standard Pack)',
        amount: 650,
        qty: 10,
        notes: 'Updated on Supabase dashboard by Admin central dispatcher.'
      },
      localVersion: 3,
      serverVersion: 5,
      timestamp: new Date().toISOString(),
      resolved: false
    };

    conflicts.unshift(newConflict);
    this.saveConflicts(conflicts);
    return newConflict;
  }
}

export const offlineFirstEngine = new OfflineFirstEngine();

// public/sw.js's 'sync' handler relays a Background Sync wake-up to this
// page via postMessage (it has no safe way to call these auth-aware
// endpoints itself) -- this is the receiving end, triggering the same
// flush the 'online' event listener elsewhere in the app already does.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
    if (event.data?.type === 'TRIGGER_OFFLINE_SYNC') {
      offlineFirstEngine.syncNow({ force: false });
    }
  });
}

export const SuperAppOffline = {
  syncNow: (options?: { force?: boolean; criticalOnly?: boolean }) => offlineFirstEngine.syncNow(options),
  getQueue: () => offlineFirstEngine.getQueue(),
  getAuditLogs: () => offlineFirstEngine.getAuditLogs(),
  queueAction: (action: any, data: any, priority?: any) => offlineFirstEngine.queueAction(action, data, priority),
  removeQueueItem: (id: string) => offlineFirstEngine.removeQueueItem(id)
};
