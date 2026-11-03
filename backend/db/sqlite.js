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

// Splits a SET clause on top-level commas only -- a bare `.split(',')`
// would also split inside `COALESCE(?, col)`, corrupting the parse.
function splitTopLevel(str) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of str) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current);
  return parts;
}

// Parses `UPDATE table SET col1 = ?, col2 = COALESCE(?, col2), col3 = 'lit' WHERE id = ?`
// into the real column assignments the caller intended, instead of the
// previous behaviour of ignoring the SET clause outright. Handles the
// three shapes actually used by this codebase's runSql() callers:
// a plain placeholder, COALESCE(?, existingCol) (keep the existing value
// when the param is null), and a literal value written directly in the
// SQL (no placeholder consumed).
function parseUpdateStatement(sql, params) {
  const setMatch = sql.match(/set\s+(.+?)\s+where\s+(.+)$/i);
  if (!setMatch) return null;

  const [, setClause, whereClause] = setMatch;
  const assignments = [];
  let paramIndex = 0;

  for (const part of splitTopLevel(setClause)) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const col = part.slice(0, eq).trim();
    const expr = part.slice(eq + 1).trim();

    const coalesceMatch = expr.match(/^coalesce\s*\(\s*\?\s*,\s*[a-zA-Z0-9_]+\s*\)$/i);
    if (coalesceMatch) {
      const value = params[paramIndex++];
      assignments.push({ col, value, keepIfNullish: true });
    } else if (expr === '?') {
      const value = params[paramIndex++];
      assignments.push({ col, value, keepIfNullish: false });
    } else {
      // A literal written directly into the SQL, e.g. SET status = 'verified'
      const literal = expr.replace(/^'(.*)'$/, '$1');
      assignments.push({ col, value: literal, keepIfNullish: false });
    }
  }

  const whereIdMatch = whereClause.match(/^([a-zA-Z0-9_]+)\s*=\s*\?/i);
  const whereCol = whereIdMatch ? whereIdMatch[1] : 'id';
  const whereValue = params[paramIndex];

  return { assignments, whereCol, whereValue };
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
      const tableMatch = lowerSql.match(/update\s+([a-zA-Z0-9_]+)/);
      if (tableMatch && params.length > 0) {
        const tableName = tableMatch[1];
        const table = getTable(tableName);

        // Used to always ignore the real SET clause and just stamp
        // updated_at regardless of what the caller asked to change -- a
        // status/flag column the caller explicitly SET would silently
        // never change in this fallback store. Now applies each real
        // column assignment (including COALESCE(?, col) keep-existing
        // semantics and literal values written directly in the SQL).
        const parsed = parseUpdateStatement(sql, params);
        const whereValue = parsed ? parsed.whereValue : params[params.length - 1];
        const row = table.get(whereValue);
        if (row) {
          const updates = { updated_at: new Date().toISOString() };
          if (parsed) {
            for (const { col, value, keepIfNullish } of parsed.assignments) {
              if (keepIfNullish && (value === null || value === undefined)) continue;
              updates[col] = value;
            }
          }
          table.set(whereValue, { ...row, ...updates });
        }
        return { changes: row ? 1 : 0 };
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
