// backend/db/sqlite.js
// In-memory fallback store for Township Trader OS -- NOT persistent.
// Despite callers historically referring to this as "SQLite", there is no
// sqlite3 driver and no disk file here: `tables` is a plain in-process
// Map(), parsed via a hand-rolled regex SQL subset. Every row written here
// lives only in this process's RAM and is lost on restart/redeploy/crash.
// It exists purely as a same-request fallback for routes that write to
// Supabase first and fall back to this store only when that write fails --
// it is not a durable secondary datastore.
const tables = new Map();

function getTable(tableName) {
  if (!tables.has(tableName)) {
    tables.set(tableName, new Map());
  }
  return tables.get(tableName);
}

export async function allSql(sql, params = []) {
  try {
    const lowerSql = sql.toLowerCase().trim();
    if (lowerSql.startsWith('select')) {
      const fromMatch = lowerSql.match(/from\s+([a-zA-Z0-9_]+)/);
      if (!fromMatch) return [];
      const tableName = fromMatch[1];
      const table = getTable(tableName);
      let rows = Array.from(table.values());

      if (lowerSql.includes('where') && params.length > 0) {
        if (lowerSql.includes('business_id = ?') && lowerSql.includes('account_number = ?') && params.length >= 2) {
          rows = rows.filter(r => (r.business_id === params[0] || r.businessId === params[0]) && r.account_number === params[1]);
        } else if (lowerSql.includes('business_id = ?')) {
          rows = rows.filter(r => r.business_id === params[0] || r.businessId === params[0]);
        } else if (lowerSql.includes('id = ?')) {
          rows = rows.filter(r => r.id === params[0]);
        }
      }

      if (lowerSql.includes('order by created_at desc')) {
        rows.sort((a, b) => new Date(b.created_at || b.registeredAt || 0).getTime() - new Date(a.created_at || a.registeredAt || 0).getTime());
      }

      return rows;
    }
  } catch (e) {
    console.error('[In-Memory DB Error]:', e);
  }
  return [];
}

export async function getSql(sql, params = []) {
  const rows = await allSql(sql, params);
  return rows[0] || null;
}

export async function runSql(sql, params = []) {
  try {
    const lowerSql = sql.toLowerCase().trim();
    if (lowerSql.startsWith('insert into')) {
      const match = lowerSql.match(/insert into\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)/);
      if (match) {
        const tableName = match[1];
        const cols = match[2].split(',').map(c => c.trim());
        const row = {};
        cols.forEach((col, idx) => {
          row[col] = params[idx] !== undefined ? params[idx] : null;
        });
        const id = row.id || `rec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        row.id = id;
        getTable(tableName).set(id, row);
        return { lastID: id, changes: 1 };
      }
    } else if (lowerSql.startsWith('update')) {
      const match = lowerSql.match(/update\s+([a-zA-Z0-9_]+)/);
      if (match && params.length > 0) {
        const tableName = match[1];
        const table = getTable(tableName);
        const id = params[params.length - 1];
        const row = table.get(id);
        if (row) {
          table.set(id, { ...row, updated_at: new Date().toISOString() });
        }
        return { changes: 1 };
      }
    } else if (lowerSql.startsWith('delete from')) {
      const match = lowerSql.match(/delete from\s+([a-zA-Z0-9_]+)/);
      if (match && params.length > 0) {
        const tableName = match[1];
        const table = getTable(tableName);
        const id = params[0];
        table.delete(id);
        return { changes: 1 };
      }
    }
  } catch (e) {
    console.error('[In-Memory DB Write Error]:', e);
  }
  return { lastID: null, changes: 0 };
}

export default { allSql, getSql, runSql };
