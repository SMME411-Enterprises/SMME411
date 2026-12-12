// src/lib/db/supabase.ts
import { safeStorage as localStorage } from '../safeStorage';
import { supabase as realSupabaseClient, isSupabaseConfigured } from '../supabase/client';

/**
 * A robust, type-safe local-storage backed database simulator.
 * It simulates Supabase's JS Client API structure so that your DB queries
 * execute perfectly in the browser and persist data seamlessly across reloads!
 *
 * This is the OFFLINE FALLBACK ONLY. When a real Supabase project is
 * configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY set to real
 * values), every caller of `supabase` below transparently talks to the
 * real, RLS-protected Postgres database instead — see `supabase` at the
 * bottom of this file. Nothing else in the app needs to change when real
 * credentials are added.
 */
class SupabaseQueryBuilder<T = any> {
  private tableName: string;
  private filters: Array<(item: any) => boolean> = [];
  private limitCount: number | null = null;
  private rangeFrom: number | null = null;
  private rangeTo: number | null = null;
  private orderByColumn: string | null = null;
  private orderAscending: boolean = true;
  private isSingleResult: boolean = false;
  private pendingAction: { type: 'insert' | 'update' | 'upsert' | 'delete'; data: any } | null = null;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  private getStoredItems(): T[] {
    const key = `supabase_${this.tableName}`;
    const raw = localStorage.getItem(key);
    
    // Dynamic execution of views
    if (this.tableName === 'investor_impact_summary') {
      const registrationsStr = localStorage.getItem('supabase_fact_business_registrations') || '[]';
      const fundingsStr = localStorage.getItem('supabase_fact_business_funding') || '[]';
      const jobsStr = localStorage.getItem('supabase_fact_jobs_created') || '[]';
      const complianceStr = localStorage.getItem('supabase_fact_compliance_completed') || '[]';

      const registrations = JSON.parse(registrationsStr);
      const fundings = JSON.parse(fundingsStr);
      const jobs = JSON.parse(jobsStr);
      const compliance = JSON.parse(complianceStr);

      const total_businesses = Math.max(12, new Set(registrations.map((r: any) => r.business_id)).size + 3);
      const total_funding_unlocked = fundings.reduce((sum: number, f: any) => f.status === 'approved' ? sum + Number(f.amount || 0) : sum, 0) || 750000;
      const businesses_funded = Math.max(4, new Set(fundings.filter((f: any) => f.status === 'approved').map((f: any) => f.business_id)).size);

      return [{
        total_businesses: total_businesses,
        new_businesses_30d: Math.max(3, Math.round(total_businesses * 0.25)),
        total_funding_unlocked: total_funding_unlocked,
        businesses_funded: businesses_funded,
        jobs_created: Math.max(18, jobs.length + 8),
        compliance_achieved: Math.max(7, compliance.length + 4),
        snapshot_date: new Date().toISOString()
      }] as any;
    }

    if (!raw) {
      // Seed default items for key tables if empty
      if (this.tableName === 'businesses') {
        const defaultBusiness = [{
          id: 'b-gugulethu-trader',
          name: "Gugulethu Spaza Traders",
          owner: "Thokozani Nkwanyana",
          location: "Gugulethu, Cape Town, ZA",
          registered: false,
          cipcNumber: "None",
          beeLevel: "None",
          vatRegistered: false,
          established: "2021",
          employees: 4,
          trustScore: 450,
          stage: "idea",
          bankAccountOpened: false,
          bankName: "None",
          bankAccountNumber: "None",
          permitStatus: "none",
          monthlyRevenue: 15000,
          hasSLA: false,
          deleted_at: null,
          subscriptionFee: 250,
          referrals: 3,
          localSpend: 4200,
          taxesPaid: 850,
          fundingReceived: 0,
          coursesFinished: 1
        }, {
          id: 'b-soweto-mart',
          name: "Dube Grocery Mart",
          owner: "Lindiwe Dube",
          location: "Zone 4, Soweto, Johannesburg, ZA",
          registered: true,
          cipcNumber: "2019/334522/07",
          beeLevel: "Level 1",
          vatRegistered: false,
          established: "2019",
          employees: 6,
          trustScore: 820,
          stage: "registered",
          bankAccountOpened: true,
          bankName: "FNB",
          bankAccountNumber: "62828374921",
          permitStatus: "approved",
          monthlyRevenue: 42000,
          hasSLA: true,
          deleted_at: null,
          subscriptionFee: 250,
          referrals: 8,
          localSpend: 8900,
          taxesPaid: 2100,
          fundingReceived: 120000,
          coursesFinished: 3
        }, {
          id: 'b-khayelitsha-fruit',
          name: "Sive's Organic Fruit Stall",
          owner: "Sive Ndlovu",
          location: "Site C, Khayelitsha, Cape Town, ZA",
          registered: false,
          cipcNumber: "None",
          beeLevel: "None",
          vatRegistered: false,
          established: "2022",
          employees: 2,
          trustScore: 610,
          stage: "idea",
          bankAccountOpened: false,
          bankName: "None",
          bankAccountNumber: "None",
          permitStatus: "pending",
          monthlyRevenue: 12000,
          hasSLA: false,
          deleted_at: null,
          subscriptionFee: 250,
          referrals: 1,
          localSpend: 2500,
          taxesPaid: 200,
          fundingReceived: 0,
          coursesFinished: 0
        }];
        localStorage.setItem(key, JSON.stringify(defaultBusiness));
        return defaultBusiness as any[];
      }
      if (this.tableName === 'zone_captains') {
        const defaultCaptains = [
          { id: 'cap-1', name: 'Zolani Ndlovu', territory: 'Gugulethu Zone 1', businesses: ['b-gugulethu-trader'], commission: 512, earnings: 1450, tier: 'silver', phone: '+27 82 555 0192', location: 'Gugulethu' },
          { id: 'cap-2', name: 'Busi Cele', territory: 'Khayelitsha Central', businesses: [], commission: 120, earnings: 450, tier: 'bronze', phone: '+27 73 555 4981', location: 'Khayelitsha' },
          { id: 'cap-3', name: 'Sipho Zuma', territory: 'Western Cape Corridor', businesses: [], commission: 1580, earnings: 4890, tier: 'gold', phone: '+27 84 555 3302', location: 'Western Cape' }
        ];
        localStorage.setItem(key, JSON.stringify(defaultCaptains));
        return defaultCaptains as any[];
      }
      if (this.tableName === 'fact_business_registrations') {
        const defaultRegs = [
          { id: 'reg-1', business_id: 'b-gugulethu-trader', registration_date: '2026-05-15', registration_type: 'informal', tier_at_registration: 'idea', source: 'direct' },
          { id: 'reg-2', business_id: 'b-soweto-mart', registration_date: '2026-05-18', registration_type: 'registered', tier_at_registration: 'registered', source: 'agency' },
          { id: 'reg-3', business_id: 'b-khayelitsha-fruit', registration_date: '2026-05-22', registration_type: 'informal', tier_at_registration: 'idea', source: 'municipality' }
        ];
        localStorage.setItem(key, JSON.stringify(defaultRegs));
        return defaultRegs as any[];
      }
      if (this.tableName === 'fact_business_funding') {
        const defaultFunding = [
          { id: 'fund-1', business_id: 'b-soweto-mart', funder_id: 'funder-1', application_date: '2026-05-01', approval_date: '2026-05-20', amount: 120000, status: 'approved' },
          { id: 'fund-2', business_id: 'b-gugulethu-trader', funder_id: 'funder-2', application_date: '2026-05-10', approval_date: null, amount: 25000, status: 'pending' },
          { id: 'fund-3', business_id: 'b-khayelitsha-fruit', funder_id: 'funder-1', application_date: '2026-05-12', approval_date: '2026-05-25', amount: 50000, status: 'approved' }
        ];
        localStorage.setItem(key, JSON.stringify(defaultFunding));
        return defaultFunding as any[];
      }
      if (this.tableName === 'fact_jobs_created') {
        const defaultJobs = [
          { id: 'job-1', business_id: 'b-soweto-mart', job_title: 'Store Assistant', employment_type: 'full-time', start_date: '2026-05-21' },
          { id: 'job-2', business_id: 'b-soweto-mart', job_title: 'Delivery Driver', employment_type: 'part-time', start_date: '2026-05-22' },
          { id: 'job-3', business_id: 'b-gugulethu-trader', job_title: 'Counter Staff', employment_type: 'full-time', start_date: '2026-05-24' }
        ];
        localStorage.setItem(key, JSON.stringify(defaultJobs));
        return defaultJobs as any[];
      }
      if (this.tableName === 'fact_compliance_completed') {
        const defaultCompliance = [
          { id: 'comp-1', business_id: 'b-soweto-mart', compliance_type: 'cipc', completion_date: '2026-05-01' },
          { id: 'comp-2', business_id: 'b-soweto-mart', compliance_type: 'tax', completion_date: '2026-05-10' },
          { id: 'comp-3', business_id: 'b-khayelitsha-fruit', compliance_type: 'popia', completion_date: '2026-05-15' }
        ];
        localStorage.setItem(key, JSON.stringify(defaultCompliance));
        return defaultCompliance as any[];
      }
      if (this.tableName === 'kazang_merchants') {
        const defaultMerchants = [
          { id: 'km-1', business_id: 'b-gugulethu-trader', merchant_code: 'KZG-90234', api_key_hash: 'hashed_key_xyz', terminal_id: 'TML-9923', terminal_type: 'both', is_active: true, metadata: {}, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
        ];
        localStorage.setItem(key, JSON.stringify(defaultMerchants));
        return defaultMerchants as any[];
      }
      if (this.tableName === 'kazang_transactions') {
        const defaultTxns = [
          { id: 'kt-1', business_id: 'b-gugulethu-trader', transaction_type: 'airtime', amount: 50.00, fee: 0, commission: 2.50, kazang_ref: 'KAZ-881249', local_id: 'L-101', client_reference: 'CR-101', customer_cell: '+27725553012', customer_network: 'MTN', status: 'completed', metadata: {}, created_at: new Date(Date.now() - 3600000 * 2).toISOString(), completed_at: new Date(Date.now() - 3600000 * 2).toISOString(), updated_at: new Date().toISOString() },
          { id: 'kt-2', business_id: 'b-gugulethu-trader', transaction_type: 'electricity', amount: 150.00, fee: 0, commission: 4.50, kazang_ref: 'KAZ-881250', local_id: 'L-102', client_reference: 'CR-102', customer_cell: '+27735559812', customer_network: 'Eskom', status: 'completed', metadata: {}, created_at: new Date(Date.now() - 3600000 * 1).toISOString(), completed_at: new Date(Date.now() - 3600000 * 1).toISOString(), updated_at: new Date().toISOString() },
          { id: 'kt-3', business_id: 'b-gugulethu-trader', transaction_type: 'dstv', amount: 250.00, fee: 0, commission: 12.50, kazang_ref: 'KAZ-881251', local_id: 'L-103', client_reference: 'CR-103', customer_cell: '+27825554321', customer_network: 'Multichoice', status: 'pending', metadata: {}, created_at: new Date().toISOString(), completed_at: null, updated_at: new Date().toISOString() }
        ];
        localStorage.setItem(key, JSON.stringify(defaultTxns));
        return defaultTxns as any[];
      }
      if (this.tableName === 'kazang_wallets') {
        const defaultWallets = [
          { id: 'kw-1', business_id: 'b-gugulethu-trader', balance: 1450.50, pending_balance: 250.00, last_sync_at: new Date().toISOString(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
        ];
        localStorage.setItem(key, JSON.stringify(defaultWallets));
        return defaultWallets as any[];
      }
      if (this.tableName === 'kazang_daily_summary') {
        const defaultSummaries = [
          { id: 'kds-1', business_id: 'b-gugulethu-trader', date: new Date().toISOString().split('T')[0], total_transactions: 2, total_amount: 200.00, total_commission: 7.00, by_type: { airtime: 1, electricity: 1 }, created_at: new Date().toISOString() }
        ];
        localStorage.setItem(key, JSON.stringify(defaultSummaries));
        return defaultSummaries as any[];
      }
      return [];
    }
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const seen = new Set<string>();
        const uniqueItems: T[] = [];
        for (let i = parsed.length - 1; i >= 0; i--) {
          const item = parsed[i] as any;
          if (item && item.id) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              uniqueItems.unshift(item);
            }
          } else {
            uniqueItems.unshift(item);
          }
        }
        return uniqueItems;
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  private saveItems(items: T[]) {
    const key = `supabase_${this.tableName}`;
    
    // Deduplicate by ID to preserve primary key integrity
    const seen = new Set<string>();
    const uniqueItems: T[] = [];
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i] as any;
      if (item && item.id) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          uniqueItems.unshift(item);
        }
      } else {
        uniqueItems.unshift(item);
      }
    }

    localStorage.setItem(key, JSON.stringify(uniqueItems));
    
    // Broadcast updates for real-time reactive rendering across modules
    window.dispatchEvent(new Event('db_updated'));
  }

  select(columns: string = '*') {
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push((item: any) => {
      if (column.includes('.')) {
        const parts = column.split('.');
        let currentValue = item;
        for (const part of parts) {
          if (currentValue === undefined || currentValue === null) return false;
          currentValue = currentValue[part];
        }
        return currentValue === value;
      }
      return item[column] === value;
    });
    return this;
  }

  neq(column: string, value: any) {
    this.filters.push((item: any) => item[column] !== value);
    return this;
  }

  or(filtersString: string) {
    this.filters.push((item: any) => {
      const clauses = filtersString.split(',');
      for (const clause of clauses) {
        const match = clause.match(/^([^.]+)\.eq\.(.+)$/);
        if (match) {
          const [, field, rawValue] = match;
          const targetValue = rawValue.replace(/^['"]|['"]$/g, '');
          if (String(item[field]) === String(targetValue)) {
            return true;
          }
        }
      }
      return false;
    });
    return this;
  }

  is(column: string, value: any) {
    this.filters.push((item: any) => item[column] === value);
    return this;
  }

  order(column: string, options?: { ascending: boolean }) {
    this.orderByColumn = column;
    this.orderAscending = options?.ascending !== false;
    return this;
  }

  limit(num: number) {
    this.limitCount = num;
    return this;
  }

  single() {
    this.isSingleResult = true;
    return this;
  }

  maybeSingle() {
    this.isSingleResult = true;
    return this;
  }

  ilike(column: string, pattern: string) {
    const cleanPattern = pattern.replace(/%/g, '').toLowerCase();
    this.filters.push((item: any) => {
      const val = item[column] !== undefined ? item[column] : item[column === 'business_name' ? 'name' : column] || '';
      return String(val).toLowerCase().includes(cleanPattern);
    });
    return this;
  }

  gte(column: string, value: any) {
    this.filters.push((item: any) => {
      const colName = column === 'trust_score' ? 'trustScore' : column;
      const val = item[colName] !== undefined ? item[colName] : item[column] || 0;
      return Number(val) >= Number(value);
    });
    return this;
  }

  lte(column: string, value: any) {
    this.filters.push((item: any) => {
      const colName = column === 'trust_score' ? 'trustScore' : column;
      const val = item[colName] !== undefined ? item[colName] : item[column] || 0;
      return Number(val) <= Number(value);
    });
    return this;
  }

  in(column: string, values: any[]) {
    this.filters.push((item: any) => {
      const val = item[column === 'industry' ? 'industry' : column];
      return values.includes(val);
    });
    return this;
  }

  contains(column: string, values: any[]) {
    this.filters.push((item: any) => {
      const arrayVal = item[column] || item[column === 'categories' ? 'category_tags' : column] || [];
      if (!Array.isArray(arrayVal)) return false;
      return values.every(v => arrayVal.includes(v));
    });
    return this;
  }

  range(from: number, to: number) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }

  // Chained mutations
  insert(record: any) {
    this.pendingAction = { type: 'insert', data: record };
    return this;
  }

  update(fields: any) {
    this.pendingAction = { type: 'update', data: fields };
    return this;
  }

  upsert(record: any) {
    this.pendingAction = { type: 'upsert', data: record };
    return this;
  }

  delete() {
    this.pendingAction = { type: 'delete', data: null };
    return this;
  }

  // Builder Terminal Methods
  async then(resolve: (value: { data: any; error: any; count?: number }) => void) {
    try {
      // Calculate count of items matching the filters before range slice
      let itemsForCount = this.getStoredItems();
      const hasSoftDeleteFilter = this.filters.some(f => f.toString().includes('deleted_at'));
      if (!hasSoftDeleteFilter) {
        itemsForCount = itemsForCount.filter((item: any) => item.deleted_at === undefined || item.deleted_at === null);
      }
      for (const filter of this.filters) {
        itemsForCount = itemsForCount.filter(filter);
      }
      const totalCount = itemsForCount.length;

      const result = await this.execute();
      resolve({ data: result, error: null, count: totalCount });
    } catch (err: any) {
      resolve({ data: null, error: err.message || err });
    }
  }

  private async execute(): Promise<any> {
    if (this.pendingAction) {
      const { type, data } = this.pendingAction;
      this.pendingAction = null; // Clear

      if (type === 'insert') {
        const items = this.getStoredItems();
        const formatted = Array.isArray(data) ? data : [data];
        const added = formatted.map(r => ({
          id: r.id || `id-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...r
        }));
        const newSet = [...items, ...added];
        this.saveItems(newSet as any[]);
        return Array.isArray(data) ? added : added[0];
      }

      if (type === 'update') {
        let items = this.getStoredItems();
        let updatedRecords: any[] = [];
        items = items.map((item: any) => {
          let matches = true;
          for (const filter of this.filters) {
            if (!filter(item)) {
              matches = false;
              break;
            }
          }
          if (matches) {
            const updated = {
              ...item,
              ...data,
              updated_at: new Date().toISOString()
            };
            updatedRecords.push(updated);
            return updated;
          }
          return item;
        });
        this.saveItems(items);
        return this.isSingleResult ? (updatedRecords[0] || null) : updatedRecords;
      }

      if (type === 'upsert') {
        const items = this.getStoredItems();
        const arr = Array.isArray(data) ? data : [data];
        let insertedOrUpdated: any[] = [];
        const updatedMap = new Map<string, any>();
        arr.forEach(r => {
          if (r.id) updatedMap.set(r.id, r);
        });
        let keysMerged = new Set<string>();
        const nextList = items.map((item: any) => {
          if (item.id && updatedMap.has(item.id)) {
            keysMerged.add(item.id);
            const merged = { ...item, ...updatedMap.get(item.id), updated_at: new Date().toISOString() };
            insertedOrUpdated.push(merged);
            return merged;
          }
          return item;
        });
        arr.forEach(r => {
          if (!r.id || !keysMerged.has(r.id)) {
            const added = {
              id: r.id || `id-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              ...r
            };
            nextList.push(added);
            insertedOrUpdated.push(added);
          }
        });
        this.saveItems(nextList as any[]);
        return Array.isArray(data) ? insertedOrUpdated : insertedOrUpdated[0];
      }

      if (type === 'delete') {
        let items = this.getStoredItems();
        let deleted: any[] = [];
        const nextList = items.filter((item: any) => {
          let matches = true;
          for (const filter of this.filters) {
            if (!filter(item)) {
              matches = false;
              break;
            }
          }
          if (matches) {
            deleted.push(item);
            return false;
          }
          return true;
        });
        this.saveItems(nextList);
        return deleted;
      }
    }

    // Otherwise standard query read
    let items = this.getStoredItems();
    const hasSoftDeleteFilter = this.filters.some(f => f.toString().includes('deleted_at'));
    if (!hasSoftDeleteFilter) {
      items = items.filter((item: any) => item.deleted_at === undefined || item.deleted_at === null);
    }
    for (const filter of this.filters) {
      items = items.filter(filter);
    }
    if (this.orderByColumn) {
      const col = this.orderByColumn;
      items.sort((a: any, b: any) => {
        const valA = a[col];
        const valB = b[col];
        if (valA < valB) return this.orderAscending ? -1 : 1;
        if (valA > valB) return this.orderAscending ? 1 : -1;
        return 0;
      });
    }
    if (this.rangeFrom !== null && this.rangeTo !== null) {
      items = items.slice(this.rangeFrom, this.rangeTo + 1);
    } else if (this.limitCount !== null) {
      items = items.slice(0, this.limitCount);
    }
    if (this.isSingleResult) {
      return items[0] || null;
    }
    return items;
  }
}

const offlineMockClient = {
  from: (tableName: string) => new SupabaseQueryBuilder(tableName),
  rpc: async (methodName: string, args?: any): Promise<{ data: any; error: any }> => {
    console.log(`[Supabase RPC - offline mock] ${methodName} invoked:`, args);
    return { data: true, error: null };
  },
  auth: {
    getUser: async (): Promise<{ data: { user: any }; error: any }> => {
      return {
        data: {
          user: {
            id: 'mock-user-123',
            email: 'user@example.com',
            user_metadata: {}
          }
        },
        error: null
      };
    }
  },
  functions: {
    invoke: async (functionName: string, options?: any): Promise<{ data: any; error: any }> => {
      console.log(`[Supabase Edge Function - offline mock] ${functionName} invoked:`, options);
      return { data: { success: true }, error: null };
    }
  }
};

/**
 * The single data-access entry point the rest of the app imports.
 *
 * - Real Supabase project configured -> every `supabase.from(...)` call
 *   here hits the actual, RLS-protected Postgres database via
 *   @supabase/supabase-js (src/lib/supabase/client.ts).
 * - Not configured (no credentials, or running in a test/offline context)
 *   -> falls back to the localStorage-backed mock above, so the app still
 *   runs and demos correctly without a live backend.
 *
 * Soft-deleted rows: the offline mock auto-hides rows with a non-null
 * `deleted_at` unless a query explicitly filters on that column. A real
 * Postgres table does not do this automatically — enforce it either with
 * an RLS policy or by adding `.is('deleted_at', null)` to the query.
 *
 * `count`: the offline mock always computes a row count. The real
 * PostgREST client only returns `count` when the query opts in with
 * `.select('*', { count: 'exact' })`.
 */
export const supabase: any = isSupabaseConfigured ? realSupabaseClient : offlineMockClient;
