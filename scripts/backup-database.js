// scripts/backup-database.js
//
// Replaces the old scripts/backup_verification.sh, which was pure theater:
// it never touched the real database, it wrote a JSON file containing
// table NAMES (not data), and it unconditionally printed "BACKUP COMPLETED
// AND DISASTER OUTAGE TEST PASSED DEPLOYMENT SLA" regardless of whether
// anything real happened.
//
// This script does a real backup: pg_dump the real database (DATABASE_URL)
// to a local temp file, verify the dump is non-trivial, upload it to
// Supabase Storage, verify the upload actually landed, then clean up the
// local temp file. Any real failure at any step exits non-zero with a
// plain stderr message -- there is no fabricated success path.
import { execFile } from 'child_process';
import { promisify } from 'util';
import { statSync, unlinkSync, appendFileSync } from 'fs';
import { readFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const execFileAsync = promisify(execFile);

// Mirrors the env-var precedence in src/lib/supabase/serverClient.ts
// (service-role key preferred -- Storage writes need it, since RLS on
// storage.objects would otherwise block an anon-key upload) -- duplicated
// here rather than imported because this script runs under plain `node`,
// like every other scripts/*.js file, and serverClient.ts is TypeScript.
function getServerSupabaseClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('placeholder') || key.includes('placeholder')) {
    fail('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured -- cannot upload the backup without a real Supabase project.');
  }
  return createClient(url, key);
}

const BACKUP_BUCKET = process.env.BACKUP_STORAGE_BUCKET || 'db-backups';
// Below this size, a "successful" pg_dump is almost certainly an empty or
// near-empty schema-only dump of a broken connection, not a real backup --
// worth failing loudly on rather than uploading and calling it done.
const MIN_DUMP_BYTES = 256;

function fail(message) {
  console.error(`✘ ${message}`);
  process.exit(1);
}

async function createDump(databaseUrl, dumpPath) {
  try {
    await execFileAsync('pg_dump', [
      databaseUrl,
      '--format=custom',
      '--no-owner',
      '--no-privileges',
      '--file', dumpPath,
    ]);
  } catch (err) {
    fail(`pg_dump failed: ${err.message}`);
  }
}

async function uploadDump(dumpPath, objectPath) {
  const supabase = getServerSupabaseClient();
  const fileBuffer = await readFile(dumpPath);
  const { error } = await supabase.storage
    .from(BACKUP_BUCKET)
    .upload(objectPath, fileBuffer, {
      contentType: 'application/octet-stream',
      upsert: false,
    });
  if (error) {
    fail(`Upload to Supabase Storage bucket "${BACKUP_BUCKET}" failed: ${error.message}`);
  }
  return supabase;
}

async function verifyUpload(supabase, objectPath, expectedSize) {
  const dir = path.posix.dirname(objectPath);
  const name = path.posix.basename(objectPath);
  const { data, error } = await supabase.storage
    .from(BACKUP_BUCKET)
    .list(dir === '.' ? '' : dir, { search: name });
  if (error) {
    fail(`Could not verify upload (list failed): ${error.message}`);
  }
  const uploaded = data?.find((f) => f.name === name);
  if (!uploaded) {
    fail(`Upload verification failed: ${objectPath} not found in bucket "${BACKUP_BUCKET}" after upload`);
  }
  const uploadedSize = uploaded.metadata?.size;
  if (typeof uploadedSize === 'number' && uploadedSize !== expectedSize) {
    fail(`Upload verification failed: uploaded size ${uploadedSize} bytes does not match local dump size ${expectedSize} bytes`);
  }
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    fail('DATABASE_URL is not set -- cannot back up a database without a connection string. Set it in your environment (see .env.example).');
    return;
  }

  try {
    await execFileAsync('pg_dump', ['--version']);
  } catch {
    fail('pg_dump is not available on this machine/environment -- a real backup cannot run without it.');
    return;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dumpFileName = `smme411-backup-${timestamp}.dump`;
  const dumpPath = path.join(os.tmpdir(), dumpFileName);

  console.log('Running pg_dump against DATABASE_URL...');
  await createDump(databaseUrl, dumpPath);

  let dumpSize;
  try {
    dumpSize = statSync(dumpPath).size;
  } catch {
    fail(`pg_dump reported success but no dump file was found at ${dumpPath}`);
    return;
  }

  if (dumpSize < MIN_DUMP_BYTES) {
    unlinkSync(dumpPath);
    fail(`Dump file is only ${dumpSize} bytes -- too small to be a real backup. Aborting without uploading.`);
    return;
  }
  console.log(`✔ Dump created: ${dumpPath} (${dumpSize} bytes)`);

  const objectPath = `nightly/${dumpFileName}`;
  console.log(`Uploading to Supabase Storage bucket "${BACKUP_BUCKET}" as ${objectPath}...`);
  const supabase = await uploadDump(dumpPath, objectPath);

  console.log('Verifying upload landed in storage...');
  await verifyUpload(supabase, objectPath, dumpSize);
  console.log(`✔ Upload verified: ${objectPath} (${dumpSize} bytes)`);

  unlinkSync(dumpPath);
  console.log(`✔ Local temp dump removed: ${dumpPath}`);

  console.log(`✔ Backup completed: ${BACKUP_BUCKET}/${objectPath}`);

  // Lets the GitHub Actions workflow chain a real restore-test step onto
  // this exact backup (scripts/restore-database.js needs the object path)
  // without fragile stdout-scraping. A no-op outside CI (GITHUB_OUTPUT is
  // only ever set by the Actions runner).
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `object_path=${objectPath}\n`);
  }
}

main().catch((err) => fail(err?.message || String(err)));
