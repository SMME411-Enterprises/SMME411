/** @jest-environment node */
// tests/unit/backend/sqlite-fallback.test.ts
//
// backend/db/sqlite.js's in-memory UPDATE handler used to ignore the
// real SET clause entirely -- it just stamped updated_at and returned
// success regardless of what the caller asked to change, so a status
// column this fallback store was told to flip (e.g. bank_accounts.
// verification_status) silently never changed. This locks in the fix
// for the three SET-clause shapes this codebase's runSql() callers
// actually use: a plain placeholder, COALESCE(?, existingCol), and a
// literal value written directly in the SQL.
import { runSql, getSql } from '../../../backend/db/sqlite.js';

describe('sqlite.js in-memory UPDATE fallback', () => {
  beforeEach(async () => {
    await runSql(
      `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['acc-test-1', 'biz-test-1', 'FNB', '12345', 'business', '250655', 'processing', new Date().toISOString()]
    );
  });

  test('applies a plain placeholder assignment', async () => {
    await runSql("UPDATE bank_accounts SET verification_status = 'verified' WHERE id = ?", ['acc-test-1']);
    const row = await getSql('SELECT * FROM bank_accounts WHERE id = ?', ['acc-test-1']);
    expect(row.verification_status).toBe('verified');
  });

  test('COALESCE(?, col) keeps the existing value when the param is null', async () => {
    await runSql(
      'UPDATE bank_accounts SET bank_name = COALESCE(?, bank_name), account_type = COALESCE(?, account_type) WHERE id = ?',
      [null, 'personal', 'acc-test-1']
    );
    const row = await getSql('SELECT * FROM bank_accounts WHERE id = ?', ['acc-test-1']);
    expect(row.bank_name).toBe('FNB');
    expect(row.account_type).toBe('personal');
  });

  test('applies a mix of literal and placeholder assignments in one statement', async () => {
    await runSql(
      "UPDATE bank_accounts SET verification_status = 'processing', bank_name = ?, account_type = ? WHERE id = ?",
      ['Capitec', 'business', 'acc-test-1']
    );
    const row = await getSql('SELECT * FROM bank_accounts WHERE id = ?', ['acc-test-1']);
    expect(row.verification_status).toBe('processing');
    expect(row.bank_name).toBe('Capitec');
    expect(row.account_type).toBe('business');
  });

  test('always stamps updated_at alongside the real assignment', async () => {
    const before = await getSql('SELECT * FROM bank_accounts WHERE id = ?', ['acc-test-1']);
    expect(before.updated_at).toBeUndefined();
    await runSql("UPDATE bank_accounts SET verification_status = 'verified' WHERE id = ?", ['acc-test-1']);
    const after = await getSql('SELECT * FROM bank_accounts WHERE id = ?', ['acc-test-1']);
    expect(after.updated_at).toBeDefined();
  });

  test('is a no-op when the row does not exist', async () => {
    const result = await runSql("UPDATE bank_accounts SET verification_status = 'verified' WHERE id = ?", ['does-not-exist']);
    expect(result.changes).toBe(0);
  });
});
