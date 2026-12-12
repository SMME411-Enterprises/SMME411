// scripts/restore-database.js
//
// Counterpart to scripts/backup-database.js. Downloads a pg_dump --format=custom
// file from Supabase Storage and restores it into a database via pg_restore.
// Fails loudly (non-zero exit) on any real failure -- never reports success
// it didn't actually verify. See docs/database-restore-runbook.md for the
// human-readable walkthrough of when and how to run this.
//
// Usage:
//   node scripts/restore-database.js <object-path-in-bucket> [--target=DATABASE_URL_value]
//   node scripts/restore-database.js --list                 (show available backups)
import { execFile } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink } from 'fs/promises';
import os from 'os';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const execFileAsync = promisify(execFile);
const BACKUP_BUCKET = process.env.BACKUP_STORAGE_BUCKET || 'db-backups';

function fail(message) {
  console.error(`✘ ${message}`);
  process.exit(1);
}

function getServerSupabaseClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('placeholder') || key.includes('placeholder')) {
    fail('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured -- cannot reach Supabase Storage to fetch a backup.');
  }
  return createClient(url, key);
}

async function listBackups(supabase) {
  const { data, error } = await supabase.storage.from(BACKUP_BUCKET).list('nightly', {
    sortBy: { column: 'created_at', order: 'desc' },
  });
  if (error) {
    fail(`Could not list backups in bucket "${BACKUP_BUCKET}": ${error.message}`);
  }
  if (!data || data.length === 0) {
    console.log(`No backups found in ${BACKUP_BUCKET}/nightly/.`);
    return;
  }
  console.log(`Backups in ${BACKUP_BUCKET}/nightly/ (newest first):`);
  for (const file of data) {
    console.log(`  nightly/${file.name}  (${file.metadata?.size ?? '?'} bytes, ${file.created_at ?? 'unknown date'})`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const supabase = getServerSupabaseClient();

  if (args.includes('--list')) {
    await listBackups(supabase);
    return;
  }

  const objectPath = args[0];
  if (!objectPath) {
    fail('Usage: node scripts/restore-database.js <object-path-in-bucket> (run with --list to see available backups)');
    return;
  }

  const targetArg = args.find((a) => a.startsWith('--target='));
  const databaseUrl = targetArg ? targetArg.slice('--target='.length) : process.env.DATABASE_URL;
  if (!databaseUrl) {
    fail('No restore target set. Pass --target=<connection string> or set DATABASE_URL. This will OVERWRITE data in that database -- double check it before running.');
    return;
  }

  try {
    await execFileAsync('pg_restore', ['--version']);
  } catch {
    fail('pg_restore is not available on this machine/environment -- a real restore cannot run without it.');
    return;
  }

  console.log(`Downloading ${BACKUP_BUCKET}/${objectPath} from Supabase Storage...`);
  const { data, error } = await supabase.storage.from(BACKUP_BUCKET).download(objectPath);
  if (error || !data) {
    fail(`Download failed: ${error?.message || 'no data returned'}`);
    return;
  }

  const localPath = path.join(os.tmpdir(), `restore-${Date.now()}-${path.basename(objectPath)}`);
  const buffer = Buffer.from(await data.arrayBuffer());
  if (buffer.length === 0) {
    fail(`Downloaded file is empty -- refusing to restore from it.`);
    return;
  }
  await writeFile(localPath, buffer);
  console.log(`✔ Downloaded ${buffer.length} bytes to ${localPath}`);

  console.log(`Running pg_restore against the target database (this will modify its contents)...`);
  try {
    await execFileAsync('pg_restore', [
      '--clean',
      '--if-exists',
      '--no-owner',
      '--no-privileges',
      '--dbname', databaseUrl,
      localPath,
    ]);
  } catch (err) {
    await unlink(localPath).catch(() => {});
    fail(`pg_restore failed: ${err.message}`);
    return;
  }

  await unlink(localPath);
  console.log(`✔ Restore completed from ${BACKUP_BUCKET}/${objectPath}`);
}

main().catch((err) => fail(err?.message || String(err)));
