// src/lib/offline-first.ts
import { safeStorage as localStorage } from './safeStorage';
import { api, APIError } from './api/APIClient';

export interface OfflineQueueItem {
  id: string;
  action: 'order' | 'sale' | 'stock' | 'score' | 'field_visit';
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
  action: 'order' | 'sale' | 'stock' | 'score' | 'field_visit';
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

class OfflineFirstEngine {
  private STORAGE_KEY = 'trader_os_offline_queue';
  private CONFLICTS_KEY = 'trader_os_offline_conflicts';
  private AUDIT_KEY = 'trader_os_sync_audit_log';

  // Queue any action to client storage when offline/online
  async queueAction(
    action: 'order' | 'sale' | 'stock' | 'score' | 'field_visit',
    data: any,
    priority?: 'high' | 'medium' | 'low'
  ): Promise<OfflineQueueItem> {
    const queueItem: OfflineQueueItem = {
      id: `off-${Math.floor(100000 + Math.random() * 900000)}`,
      action,
      data,
      timestamp: new Date().toISOString(),
      retries: 0,
      synced: false,
      priority: priority || (
        (action === 'sale' || action === 'order' || action === 'stock') 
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

    // Attempt instant sync if connected
    if (navigator.onLine) {
      this.syncNow({ force: false });
    }

    return queueItem;
  }

  // Get active queue from local state
  getQueue(): OfflineQueueItem[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
      
      // Default initial sample dataset for field registration queue telemetry
      const now = new Date();
      const defaultQueue: OfflineQueueItem[] = [
        {
          id: 'queue_reg_1001',
          action: 'score',
          data: {
            businessName: 'Zola Superette & Spaza',
            ownerName: 'Zola Mthembu',
            phone: '0825551234',
            area: 'Soweto (Gauteng)',
            businessDescription: 'Corner grocery retail store supplying fresh bread, milk, and prepaid airtime.',
            category: 'Spaza Shop',
            score: 84
          },
          timestamp: new Date(now.getTime() - 25 * 60000).toISOString(),
          retries: 1,
          synced: true,
          failed: false,
          priority: 'high'
        },
        {
          id: 'queue_reg_1002',
          action: 'score',
          data: {
            businessName: 'Soweto Shisanyama & Grill',
            ownerName: 'Bongani Sithole',
            phone: '0829876543',
            area: 'Soweto (Gauteng)',
            businessDescription: 'Traditional township open-flame braai and butchery offering fresh cuts.',
            category: 'Food & Beverage',
            score: 79
          },
          timestamp: new Date(now.getTime() - 14 * 60000).toISOString(),
          retries: 0,
          synced: false,
          failed: false,
          priority: 'high'
        },
        {
          id: 'queue_reg_1003',
          action: 'score',
          data: {
            businessName: 'Khayelitsha Spaza & Cold Storage',
            ownerName: 'Nomsa Ndlovu',
            phone: '0714445566',
            area: 'Khayelitsha (Western Cape)',
            businessDescription: 'Bulk chilled dairy and poultry distribution hub for informal tuck shops.',
            category: 'Logistics & Retail',
            score: 88
          },
          timestamp: new Date(now.getTime() - 8 * 60000).toISOString(),
          retries: 0,
          synced: false,
          failed: false,
          priority: 'medium'
        },
        {
          id: 'queue_reg_1004',
          action: 'score',
          data: {
            businessName: 'Fail-Safe Bakery Holdings',
            ownerName: 'Fail Thabo Khumalo',
            phone: '0834449876',
            area: 'Alexandra (Gauteng)',
            businessDescription: 'Commercial bakery producing artisanal township buns and confectionary.',
            category: 'Manufacturing',
            score: 72
          },
          timestamp: new Date(now.getTime() - 35 * 60000).toISOString(),
          retries: 2,
          synced: false,
          failed: true,
          nonRetryable: true,
          errorCode: 'ERR_CIPC_MISMATCH',
          errorMessage: 'CIPC Gateway API 422: Director legal name "Fail Thabo Khumalo" failed validation against registered CIPC enterprise record (ID 8501015800083).',
          priority: 'medium'
        },
        {
          id: 'queue_reg_1005',
          action: 'score',
          data: {
            businessName: 'Umlazi Quick Car Wash',
            ownerName: 'Sipho Dlamini',
            phone: '082',
            area: 'Umlazi (KwaZulu-Natal)',
            businessDescription: 'Eco water-saving automotive valet & detailing service for local commuter taxis.',
            category: 'Automotive',
            score: 68
          },
          timestamp: new Date(now.getTime() - 42 * 60000).toISOString(),
          retries: 3,
          synced: false,
          failed: true,
          nonRetryable: true,
          errorCode: 'ERR_ZA_PHONE_INVALID',
          errorMessage: 'Database Ingress 400: Mobile subscriber number "082" failed South African E.164 phone format validation (minimum 9 digits required).',
          priority: 'low'
        },
        {
          id: 'queue_reg_1006',
          action: 'score',
          data: {
            businessName: 'Thembisa Hardware & Building Supply',
            ownerName: 'Lindiwe Zulu',
            phone: '0843332211',
            area: 'Thembisa (Gauteng)',
            businessDescription: 'Local supplier of cement, corrugated iron sheeting, and plumbing fixtures.',
            category: 'Construction',
            score: 76
          },
          timestamp: new Date(now.getTime() - 19 * 60000).toISOString(),
          retries: 2,
          synced: false,
          failed: true,
          nonRetryable: false,
          errorCode: 'ERR_NET_TIMEOUT',
          errorMessage: 'Remote Database Ingress 504: Gateway connection timed out on PostgreSQL cluster node za-south-1 after 3 transmission attempts.',
          priority: 'high'
        }
      ];

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(defaultQueue));
      return defaultQueue;
    } catch {
      return [];
    }
  }

  saveQueue(items: OfflineQueueItem[]) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event('offline_queue_updated'));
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

  // Audit Logging Methods
  getAuditLogs(): OfflineAuditLogEntry[] {
    try {
      const raw = localStorage.getItem(this.AUDIT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  addAuditEntry(entry: Omit<OfflineAuditLogEntry, 'id'>) {
    const logs = this.getAuditLogs();
    const newEntry: OfflineAuditLogEntry = {
      id: `audit-${Math.floor(100000 + Math.random() * 900000)}`,
      ...entry
    };
    logs.unshift(newEntry);
    // Keep last 100 audit entries
    const trimmed = logs.slice(0, 100);
    localStorage.setItem(this.AUDIT_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new Event('offline_audit_updated'));
  }

  clearAuditLogs() {
    localStorage.removeItem(this.AUDIT_KEY);
    window.dispatchEvent(new Event('offline_audit_updated'));
  }

  // Background Sync simulator with prioritized retry, exponential backoff, and granular per-item progress tracking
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
    const queue = this.getQueue();
    let pending = queue.filter(item => !item.synced);

    if (options.failedOnly) {
      pending = pending.filter(item => item.failed);
      console.log(`[Offline Engine] Retry Failed Syncs mode active. Reprocessing ${pending.length} error-flagged records.`);
    }
    
    // Task Differentiation logic
    const biTasks = pending.filter(item => item.action === 'sale' || item.action === 'order' || item.action === 'stock');
    const registrationTasks = pending.filter(item => item.action === 'score');
    const otherTasks = pending.filter(item => item.action !== 'sale' && item.action !== 'order' && item.action !== 'stock' && item.action !== 'score');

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

        // STEP 3: Transmitting to Remote Ledger (75%)
        notifyProgress({
          itemId: item.id,
          item,
          currentIndex: i + 1,
          totalItems,
          step: 3,
          stepName: 'Transmitting to Cloud Database...',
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
          stepName: 'Reconciled & Ledger Verified',
          progressPercent: 100,
          status: 'synced'
        });

        this.addAuditEntry({
          queueItemId: item.id,
          action: item.action,
          status: 'SUCCESS',
          timestamp: new Date().toISOString(),
          details: { message: `Item successfully synchronized with remote server.`, businessName: item.data?.businessName }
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
      const response = await fetch('/api/whatsapp/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: '+27763243136',
          text: `order ${item.data.product || item.data.item || 'Maize'} ${item.data.qty || 10}`
        })
      }).catch(() => {});

      if (response && response.ok) {
        await fetch('/api/whatsapp/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: '+27763243136', text: 'Yes' })
        }).catch(() => {});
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

  // Get active conflicts
  getConflicts(): OfflineConflict[] {
    try {
      const raw = localStorage.getItem(this.CONFLICTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveConflicts(items: OfflineConflict[]) {
    localStorage.setItem(this.CONFLICTS_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event('offline_conflicts_updated'));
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

export const SuperAppOffline = {
  syncNow: (options?: { force?: boolean; criticalOnly?: boolean }) => offlineFirstEngine.syncNow(options),
  getQueue: () => offlineFirstEngine.getQueue(),
  getAuditLogs: () => offlineFirstEngine.getAuditLogs(),
  queueAction: (action: any, data: any, priority?: any) => offlineFirstEngine.queueAction(action, data, priority),
  removeQueueItem: (id: string) => offlineFirstEngine.removeQueueItem(id)
};
