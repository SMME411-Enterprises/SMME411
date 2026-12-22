// backend/shared.js
import { createServerSupabaseClient } from '../src/lib/supabase/serverClient';
import pg from 'pg';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import { logInfo, logWarn } from '../src/lib/logger.js';
import { captureException } from './lib/sentry.js';
import { integrationHealth } from '../src/lib/resilience/integrationHealth.ts';

const { Pool } = pg;

// Whether a real (non-placeholder) Supabase project is actually configured
// in this environment -- used to decide whether a mock-DB fallback is an
// expected, intentional offline/demo state (nothing to alert on) or a real
// production incident (a configured project that's failing) worth sending
// to Sentry.
const hasRealSupabaseProject = !!(
  process.env.SUPABASE_URL &&
  !process.env.SUPABASE_URL.includes('placeholder') &&
  process.env.SUPABASE_SERVICE_ROLE_KEY &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('placeholder')
);

// Tracked so GET /api/health and /api/health/monitor can surface this --
// every fallback means a route just silently read/wrote the in-memory mock
// instead of the real database while still reporting success to its caller.
const mockFallbackStats = {
  count: 0,
  lastTable: null,
  lastReason: null,
  lastAt: null
};

export function getMockFallbackStats() {
  return { ...mockFallbackStats };
}

function recordMockFallback(tableName, reason, errorForReporting) {
  mockFallbackStats.count += 1;
  mockFallbackStats.lastTable = tableName;
  mockFallbackStats.lastReason = reason;
  mockFallbackStats.lastAt = new Date().toISOString();

  logWarn(`[Supabase Proxy] Falling back to in-memory mock for table "${tableName}": ${reason}`, {
    table: tableName,
    fallbackCount: mockFallbackStats.count
  });

  if (hasRealSupabaseProject) {
    // A real project is configured but this query still failed -- that's
    // a genuine anomaly (network issue, RLS misconfiguration, schema
    // drift), not an expected offline-demo condition.
    captureException(errorForReporting || new Error(`Supabase query on "${tableName}" failed: ${reason}`), {
      context: 'supabase-mock-fallback',
      table: tableName
    }).catch(() => {});
  }
}

// Securely read API Key
export let geminiApiKey = process.env.GEMINI_API_KEY || '';
try {
  const credentialsPath = '/app/.dev.env.json';
  if (fs.existsSync(credentialsPath)) {
    const creds = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
    geminiApiKey = creds.GEMINI_API_KEY || creds.NEXT_PUBLIC_FIREBASE_API_KEY || geminiApiKey || '';
  }
} catch (e) {
  logInfo('Error reading credentials json:', e.message);
}

// Supabase client config
const rawSupabase = createServerSupabaseClient();

// In-memory mock DB fallback state
if (!global.mockDb) {
  global.mockDb = {
    businesses: [
      {
        id: 'b-gugulethu-trader',
        name: 'Gugulethu Trader',
        business_name: 'Gugulethu Trader',
        owner_name: 'Sipho Zuma',
        owner: 'Sipho Zuma',
        phone: '0821234567',
        email: 'sipho@gugulethu.co.za',
        location: 'Gugulethu, Cape Town',
        business_type: 'retail',
        sector: 'Retail',
        province: 'Western Cape',
        employees: 3,
        status: 'verified',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ],
    business_scores: [
      {
        business_id: 'b-gugulethu-trader',
        overall_score: 420,
        calculated_at: new Date().toISOString()
      }
    ],
    bank_accounts: [],
    sponsors: []
  };
}

function executeMockQuery(chain) {
  const { tableName, operation, payload, filters, isSingle, isMaybeSingle } = chain;
  if (!global.mockDb[tableName]) {
    global.mockDb[tableName] = [];
  }

  let tableData = global.mockDb[tableName];

  if (operation === 'select') {
    let result = [...tableData];
    // Apply filters
    for (const filter of filters) {
      if (filter.type === 'eq') {
        result = result.filter(row => row[filter.field] === filter.value);
      } else if (filter.type === 'neq') {
        result = result.filter(row => row[filter.field] !== filter.value);
      } else if (filter.type === 'gt') {
        result = result.filter(row => row[filter.field] > filter.value);
      } else if (filter.type === 'gte') {
        result = result.filter(row => row[filter.field] >= filter.value);
      } else if (filter.type === 'lt') {
        result = result.filter(row => row[filter.field] < filter.value);
      } else if (filter.type === 'lte') {
        result = result.filter(row => row[filter.field] <= filter.value);
      } else if (filter.type === 'in') {
        const set = new Set(Array.isArray(filter.value) ? filter.value : [filter.value]);
        result = result.filter(row => set.has(row[filter.field]));
      } else if (filter.type === 'like' || filter.type === 'ilike') {
        const pattern = String(filter.value).replace(/%/g, '.*');
        const regex = new RegExp(`^${pattern}$`, filter.type === 'ilike' ? 'i' : '');
        result = result.filter(row => regex.test(String(row[filter.field] || '')));
      } else if (filter.type === 'is') {
        result = result.filter(row => row[filter.field] === filter.value);
      } else if (filter.type === 'not' && filter.operator === 'is') {
        result = result.filter(row => row[filter.field] !== filter.value);
      } else if (filter.type === 'or') {
        // Only the simple "col.eq.value,col2.eq.value2" shape used by
        // this codebase's two real callers -- not the full PostgREST OR
        // grammar (no nested and()/or(), no other operators).
        const clauses = String(filter.filters).split(',').map(c => c.split('.'));
        result = result.filter(row => clauses.some(([col, op, val]) => op === 'eq' && String(row[col]) === val));
      } else if (filter.type === 'contains') {
        result = result.filter(row => {
          const rowValue = row[filter.field];
          if (rowValue && typeof rowValue === 'object' && typeof filter.value === 'object') {
            return Object.entries(filter.value).every(([k, v]) => rowValue[k] === v);
          }
          return false;
        });
      }
    }
    // Apply ordering
    const orderFilter = filters.find(f => f.type === 'order');
    if (orderFilter) {
      const { field, options } = orderFilter;
      const asc = options?.ascending ?? true;
      result.sort((a, b) => {
        if (a[field] < b[field]) return asc ? -1 : 1;
        if (a[field] > b[field]) return asc ? 1 : -1;
        return 0;
      });
    }
    // Apply limit
    const limitFilter = filters.find(f => f.type === 'limit');
    if (limitFilter) {
      result = result.slice(0, limitFilter.count);
    }

    if (isSingle) {
      return result[0] || null;
    }
    if (isMaybeSingle) {
      return result[0] || null;
    }
    return result;
  }

  if (operation === 'insert') {
    const rowsToInsert = Array.isArray(payload) ? payload : [payload];
    const insertedRows = rowsToInsert.map(row => {
      const newRow = {
        id: row.id || `row-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...row
      };
      tableData.push(newRow);
      return newRow;
    });

    return isSingle || !Array.isArray(payload) ? insertedRows[0] : insertedRows;
  }

  if (operation === 'update') {
    // Find rows matching filters
    let matchingRows = tableData;
    for (const filter of filters) {
      if (filter.type === 'eq') {
        matchingRows = matchingRows.filter(row => row[filter.field] === filter.value);
      }
    }

    matchingRows.forEach(row => {
      Object.assign(row, payload, { updated_at: new Date().toISOString() });
    });

    return isSingle ? matchingRows[0] || null : matchingRows;
  }

  if (operation === 'delete') {
    let matchingRows = tableData;
    for (const filter of filters) {
      if (filter.type === 'eq') {
        matchingRows = matchingRows.filter(row => row[filter.field] === filter.value);
      }
    }

    const matchingIds = new Set(matchingRows.map(r => r.id));
    global.mockDb[tableName] = tableData.filter(row => !matchingIds.has(row.id));

    return matchingRows;
  }

  return [];
}

function createSafeSupabaseClient(realSupabase) {
  return new Proxy(realSupabase, {
    get(target, prop) {
      if (prop === 'from') {
        return (tableName) => {
          let chain = {
            tableName,
            operation: 'select',
            payload: null,
            filters: [],
            isSingle: false,
            isMaybeSingle: false,
          };

          const builder = {
            // Previously set chain.operation = 'select' unconditionally and
            // discarded `fields` entirely. That broke two real, common
            // patterns: (1) a column-projection or embedded-relation select
            // string ('business_name, award_categories(name)') was silently
            // replaced with a bare SELECT * against the real project, so
            // embedded relations never came back; (2) the real
            // @supabase-js `.insert(data).select('*')` idiom -- used by
            // kazang.js's /vas/sell, business.js, crm.js, and others -- had
            // its operation overwritten from 'insert' back to 'select' by
            // this later .select() call, so the real INSERT never actually
            // fired at all; a bare, unfiltered SELECT ran instead (and
            // often then threw "multiple rows returned" against .single()).
            select(fields, options) {
              chain.selectCalled = true;
              chain.selectFields = fields;
              // `{ count: 'exact', head: true }` (used for a plain row
              // count without fetching rows -- e.g. investor-weekly-
              // report.js's platform totals) used to be silently dropped
              // here, so the real query never actually requested a count
              // at all -- every caller's `res.count` came back `null`
              // against a real project, read as 0 by its `?? 0` fallback.
              // Looked like a real, honest zero; was actually "we never
              // asked".
              chain.selectOptions = options;
              return this;
            },
            insert(data) {
              chain.operation = 'insert';
              chain.payload = data;
              return this;
            },
            update(data) {
              chain.operation = 'update';
              chain.payload = data;
              return this;
            },
            delete() {
              chain.operation = 'delete';
              return this;
            },
            eq(field, value) {
              chain.filters.push({ type: 'eq', field, value });
              return this;
            },
            neq(field, value) {
              chain.filters.push({ type: 'neq', field, value });
              return this;
            },
            gt(field, value) {
              chain.filters.push({ type: 'gt', field, value });
              return this;
            },
            gte(field, value) {
              chain.filters.push({ type: 'gte', field, value });
              return this;
            },
            lt(field, value) {
              chain.filters.push({ type: 'lt', field, value });
              return this;
            },
            lte(field, value) {
              chain.filters.push({ type: 'lte', field, value });
              return this;
            },
            in(field, value) {
              chain.filters.push({ type: 'in', field, value });
              return this;
            },
            like(field, value) {
              chain.filters.push({ type: 'like', field, value });
              return this;
            },
            ilike(field, value) {
              chain.filters.push({ type: 'ilike', field, value });
              return this;
            },
            // Real @supabase-js `.is(col, null|true|false)` -- the only
            // correct way to filter a nullable column, since `.eq(col,
            // null)` never matches anything (SQL `= NULL` is always
            // unknown, same as Postgrest's own `eq.null`). Previously
            // absent entirely, so any caller using it (e.g. the real
            // "only non-deleted businesses" filter) threw a real
            // TypeError against a real project.
            is(field, value) {
              chain.filters.push({ type: 'is', field, value });
              return this;
            },
            // Real @supabase-js `.not(col, operator, value)` -- negates
            // another filter, most commonly `.not(col, 'is', null)` for
            // IS NOT NULL. Previously absent entirely, same failure mode
            // as `.is()` above.
            not(field, operator, value) {
              chain.filters.push({ type: 'not', field, operator, value });
              return this;
            },
            // Real @supabase-js `.or(filters)` -- a raw PostgREST OR
            // filter string (e.g. "col1.eq.x,col2.eq.y"), used by two
            // real routes (trust/verification.js's public certificate
            // lookup, kazang.js's webhook transaction-reference
            // fallback) for an "either column matches" lookup. Was
            // entirely absent, so both routes threw a real TypeError in
            // production on every call.
            or(filters) {
              chain.filters.push({ type: 'or', filters });
              return this;
            },
            // Real @supabase-js `.contains(col, value)` -- used by the
            // real bank-statement-status route to match a JSONB column.
            // Same previously-absent, same failure mode.
            contains(field, value) {
              chain.filters.push({ type: 'contains', field, value });
              return this;
            },
            order(field, options) {
              chain.filters.push({ type: 'order', field, options });
              return this;
            },
            limit(count) {
              chain.filters.push({ type: 'limit', count });
              return this;
            },
            range(from, to) {
              chain.filters.push({ type: 'limit', count: to - from + 1 });
              return this;
            },
            single() {
              chain.isSingle = true;
              return this;
            },
            maybeSingle() {
              chain.isMaybeSingle = true;
              return this;
            },
            then(onfulfilled, onrejected) {
              // No real project is configured at all (see
              // hasRealSupabaseProject above) -- every query used to still
              // attempt the real network call first and only fall back
              // once that eventually timed out, paying a multi-second
              // real DNS/connection-timeout tax (against the literal
              // 'placeholder.supabase.co' host) on every single query in
              // any offline/demo/CI environment, compounding into minutes
              // of wasted waiting across a page that issues several
              // queries. Going straight to the mock when there was never
              // a real backend to try is the same outcome, immediately.
              if (!hasRealSupabaseProject) {
                recordMockFallback(tableName, 'no real Supabase project configured', null);
                try {
                  const mockRes = executeMockQuery(chain);
                  return onfulfilled({ data: mockRes, error: null });
                } catch (mockErr) {
                  return onrejected ? onrejected(mockErr) : Promise.reject(mockErr);
                }
              }

              // Only pass a second argument when options were actually
              // supplied -- @supabase-js treats a present-but-undefined
              // second arg the same as an omitted one at runtime, but a
              // test asserting the exact call shape (e.g.
              // toHaveBeenCalledWith('*')) correctly does not.
              const selectArgs = chain.selectOptions !== undefined
                ? [chain.selectFields, chain.selectOptions]
                : [chain.selectFields];

              let realQuery = realSupabase.from(tableName);
              if (chain.operation === 'select') realQuery = realQuery.select(...selectArgs);
              else if (chain.operation === 'insert') realQuery = realQuery.insert(chain.payload);
              else if (chain.operation === 'update') realQuery = realQuery.update(chain.payload);
              else if (chain.operation === 'delete') realQuery = realQuery.delete();

              // A mutation with .select(...) chained after it (e.g.
              // insert(...).select('*')) requests the affected row(s) back
              // -- it must not change what operation actually runs.
              if (chain.operation !== 'select' && chain.selectCalled) {
                realQuery = realQuery.select(...selectArgs);
              }

              for (const filter of chain.filters) {
                if (filter.type === 'eq') realQuery = realQuery.eq(filter.field, filter.value);
                else if (filter.type === 'neq') realQuery = realQuery.neq(filter.field, filter.value);
                else if (filter.type === 'gt') realQuery = realQuery.gt(filter.field, filter.value);
                else if (filter.type === 'gte') realQuery = realQuery.gte(filter.field, filter.value);
                else if (filter.type === 'lt') realQuery = realQuery.lt(filter.field, filter.value);
                else if (filter.type === 'lte') realQuery = realQuery.lte(filter.field, filter.value);
                else if (filter.type === 'in') realQuery = realQuery.in(filter.field, filter.value);
                else if (filter.type === 'like') realQuery = realQuery.like(filter.field, filter.value);
                else if (filter.type === 'ilike') realQuery = realQuery.ilike(filter.field, filter.value);
                else if (filter.type === 'is') realQuery = realQuery.is(filter.field, filter.value);
                else if (filter.type === 'not') realQuery = realQuery.not(filter.field, filter.operator, filter.value);
                else if (filter.type === 'or') realQuery = realQuery.or(filter.filters);
                else if (filter.type === 'contains') realQuery = realQuery.contains(filter.field, filter.value);
                else if (filter.type === 'order') realQuery = realQuery.order(filter.field, filter.options);
                else if (filter.type === 'limit') realQuery = realQuery.limit(filter.count);
              }

              if (chain.isSingle) realQuery = realQuery.single();
              else if (chain.isMaybeSingle) realQuery = realQuery.maybeSingle();

              return realQuery.then(
                (res) => {
                  // A real project IS configured, so a genuine query error
                  // here (RLS denial, constraint violation, schema drift) is
                  // a real production anomaly, not an offline/demo state --
                  // substituting fabricated mock data and reporting
                  // `error: null` used to make every route's own `if (error)
                  // return 500` fail-closed check unreachable, and made
                  // GET /api/health/db report "healthy" through a real
                  // outage. Still alert via recordMockFallback (Sentry +
                  // the mockFallbackStats counter) for visibility, but
                  // propagate the real error so callers actually see it.
                  if (res.error) {
                    recordMockFallback(tableName, res.error.message || 'query error', new Error(res.error.message || 'Supabase query error'));
                    // A fulfilled promise carrying res.error (RLS denial,
                    // constraint violation, schema drift) means Supabase
                    // itself answered -- that's a bad query, not an outage,
                    // so it's deliberately NOT recorded as an integration
                    // failure below (only the CONNECTION_ERROR rejection
                    // branch is).
                  } else {
                    integrationHealth.recordSuccess('supabase');
                  }
                  return onfulfilled(res);
                },
                async (err) => {
                  recordMockFallback(tableName, `connection offline: ${err.message}`, err);
                  integrationHealth.recordFailure('supabase', err);
                  return onfulfilled({ data: null, error: { message: err.message, code: err.code || 'CONNECTION_ERROR' } });
                }
              );
            }
          };

          return builder;
        };
      }
      return Reflect.get(target, prop);
    }
  });
}

export const supabase = createSafeSupabaseClient(rawSupabase);

// Shared across any route that needs to tell a real, live-provider API key
// apart from an unset/placeholder one (e.g. ".env.example" boilerplate left
// in place, or a short dummy value) before claiming an integration is
// actually configured.
export function isValidProviderKey(key) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (trimmed.length <= 8) return false;
  const lower = trimmed.toLowerCase();
  const invalidTokens = [
    'placeholder',
    'test',
    'mock',
    'dummy',
    'your_',
    'sample',
    'xxxx',
    '123456',
    'api_key',
    'secret',
    'undefined',
    'null'
  ];
  for (const token of invalidTokens) {
    if (lower.includes(token)) return false;
  }
  return true;
}

// DB connection pool. `rejectUnauthorized: false` here used to be
// unconditional -- that disables TLS certificate verification entirely,
// meaning a man-in-the-middle with network access between this server and
// the database could intercept the connection undetected, even in
// production. Supabase's Postgres endpoints present a publicly-trusted
// certificate chain, so Node's default CA store already verifies them
// correctly; this now defaults to verified TLS and only turns verification
// off if DATABASE_SSL_ALLOW_SELF_SIGNED is explicitly set (e.g. a
// self-managed Postgres behind a self-signed/internal cert that isn't in
// the default trust store), rather than disabling it for everyone.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: process.env.DATABASE_SSL_ALLOW_SELF_SIGNED !== 'true' }
    : undefined
});

// Gemini AI client
let aiClient = null;
export function getAI() {
  if (!aiClient) {
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    aiClient = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// Data mapping helper
export function mapRowToSMME(row) {
  if (!row) return null;
  return {
    id: row.id,
    businessName: row.business_name || row.name || row.businessName || 'Unnamed Business',
    registrationNumber: row.registration_number || row.registrationNumber || 'PENDING-001',
    ownerName: row.owner_name || row.ownerName || row.owner || 'Unnamed Owner',
    sector: row.sector || 'Other',
    province: row.province || 'Gauteng',
    employees: Number(row.employees) || 1,
    email: row.email || '',
    phone: row.phone || '',
    registeredAt: row.created_at || row.registeredAt || new Date().toISOString(),
    sarsActive: row.sars_active ?? row.sarsActive ?? true,
    beeAffidavit: row.bee_affidavit ?? row.beeAffidavit ?? false,
    coidaActive: row.coida_active ?? row.coidaActive ?? false,
    cipcActive: row.cipc_active ?? row.cipcActive ?? true,
    sedaRegistered: row.seda_registered ?? row.sedaRegistered ?? false
  };
}

// In-memory progress structures for mock/fallback
if (!global.waSessions) global.waSessions = {};
if (!global.waAuth) global.waAuth = {};
if (!global.waStore) {
  global.waStore = {
    salesTotal: 4200,
    salesCount: 16,
    trustScore: 45,
    tickets: [],
    businessName: ''
  };
}
