// scripts/generate-consolidated-migrations.js
//
// Regenerates deploy/supabase-consolidated-migrations.sql from the current
// contents of supabase/migrations/*.sql -- a flat concatenation, in
// filename order, wrapped in a single BEGIN/COMMIT transaction, for
// one-time manual application via the Supabase Dashboard's SQL Editor when
// `supabase db push` can't reach the project (see that file's own header
// for the full rationale).
//
// This file existed before (hand-written, generated once) but drifted out
// of sync: it stopped at migration 429 while supabase/migrations/ kept
// growing past it, silently missing several later RLS-hardening
// migrations (438, 440, 443, 446, 455, 469, ...) from the "fresh project"
// path. Re-run this script (`node scripts/generate-consolidated-migrations.js`)
// every time new migrations are added, and ideally wire a CI check that
// fails when the two drift apart again -- no such check exists yet.
//
// Usage: node scripts/generate-consolidated-migrations.js
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const migrationsDir = path.join(projectRoot, 'supabase', 'migrations');
const outPath = path.join(projectRoot, 'deploy', 'supabase-consolidated-migrations.sql');

const BANNER_RULE = '-- ' + '='.repeat(67);

function getMigrationFiles() {
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    // All real migration numbers in this project are zero-padded to the
    // same width (001-471 so far), so a plain lexicographic sort of the
    // filename is equivalent to sorting by migration number -- the same
    // order Supabase's own tooling and dashboard apply migrations in.
    .sort((a, b) => a.localeCompare(b));
}

function buildHeader(files, generatedAt) {
  const fileList = files.map((f) => `--   ${f}`).join('\n');
  return `-- deploy/supabase-consolidated-migrations.sql
--
-- GENERATED FILE -- all ${files.length} files under supabase/migrations/,
-- concatenated in filename order, for one-time manual application via the
-- Supabase Dashboard's SQL Editor (Project -> SQL Editor -> New query).
-- This is a fallback for when \`supabase db push\` (the normal path -- see
-- docs/deployment.md "Database Migrations") can't reach the project from
-- wherever you're running it.
--
-- Usage: paste this entire file into the SQL Editor and run it once,
-- against a FRESH project that has never had these migrations applied.
-- It's wrapped in a single transaction (BEGIN/COMMIT at the very top and
-- bottom) -- if anything fails partway through, Postgres rolls back the
-- whole thing cleanly rather than leaving a half-applied schema; fix the
-- reported error and rerun the whole file from the top.
--
-- History: an earlier version of this file was hand-verified (applied
-- successfully, start to finish, against a throwaway local Postgres 16
-- instance seeded with minimal Supabase-compatible primitives) through
-- migration 429_kazang_merchant_writes.sql, which surfaced and fixed real
-- bugs in several early migrations (004, 005, 006, 013, 016, 017, 024,
-- 028, 032, 301 -- see each file's own comments). That file then silently
-- drifted out of sync with supabase/migrations/ for an extended period
-- (stopped at 429 while the real directory grew past it), missing several
-- later RLS-hardening migrations from the "fresh project" path entirely.
--
-- Regenerated ${generatedAt} by scripts/generate-consolidated-migrations.js
-- to cover all ${files.length} files currently in supabase/migrations/ (up
-- through ${files[files.length - 1]}). This regeneration is a straight,
-- mechanical concatenation -- it has NOT been re-run end-to-end against a
-- fresh Postgres instance the way the original 001-429 run was, so the
-- "hand-verified against a throwaway database" claim above covers only
-- migrations through 429; everything after that is untested as a fresh-db
-- replay (each migration file is presumably already tested in the normal
-- \`supabase db push\` path against a real project, just not through this
-- flat-concatenation path). There is also still no CI check that fails
-- when this file and supabase/migrations/ drift apart again -- regenerate
-- by hand (or script) whenever a migration is added, until one exists.
--
-- A small number of individual migration files (422, 427 as of this
-- regeneration) wrap their own body in BEGIN;/COMMIT;, which is harmless
-- applied on its own via \`supabase db push\` but would commit this whole
-- consolidated script early if left in place here, breaking the
-- single-transaction/all-or-nothing guarantee above. This generator
-- strips just that redundant, standalone BEGIN;/COMMIT; pair from each
-- such file's copy below (never touching the real source file) so the
-- outer BEGIN/COMMIT stays the only transaction boundary.
--
-- Caveat: this bypasses the Supabase CLI's own migration-tracking table
-- (supabase_migrations.schema_migrations). If you later also want to use
-- \`supabase db push\` from a machine with real network access -- e.g. to
-- apply NEW migrations added after this file was generated -- the CLI
-- will think none of these ${files.length} have been applied yet and try
-- to rerun them, which will fail (tables/columns already exist).
-- Regenerate this file (same script, just re-run it) to pick up anything
-- added since, or ask for help reconciling the CLI's tracking table first.
--
-- Source files (in the order applied below):
${fileList}

BEGIN;
`;
}

// A couple of individual migration files (422, 427 as of this writing)
// wrap their own body in BEGIN;/COMMIT; -- harmless when applied
// individually via `supabase db push`, but fatal to this file's own
// single-transaction guarantee when concatenated as-is: a nested COMMIT;
// would commit the whole consolidated script early, so a later failure no
// longer rolls back everything before it the way this file's header
// promises. This strips only an exact, standalone `BEGIN;` or `COMMIT;`
// line (nothing else) from each file's copy here -- the source files
// under supabase/migrations/ are never touched, and every real DDL/DML
// statement is kept, just un-nested from this file's own outer transaction.
function stripOwnTransactionWrapper(content) {
  return content
    .split('\n')
    .filter((line) => line.trim() !== 'BEGIN;' && line.trim() !== 'COMMIT;')
    .join('\n');
}

function buildBody(files) {
  const sections = files.map((file) => {
    const raw = fs.readFileSync(path.join(migrationsDir, file), 'utf8').trimEnd();
    const content = stripOwnTransactionWrapper(raw).trim();
    return `${BANNER_RULE}\n-- FILE: ${file}\n${BANNER_RULE}\n\n${content}`;
  });
  return sections.join('\n\n');
}

function run() {
  if (!fs.existsSync(migrationsDir)) {
    console.error(`Migrations directory not found: ${migrationsDir}`);
    process.exit(1);
  }

  const files = getMigrationFiles();
  if (files.length === 0) {
    console.error('No .sql files found under supabase/migrations/ -- refusing to write an empty consolidated file.');
    process.exit(1);
  }

  // Duplicate migration numbers (same leading digits, different filenames)
  // indicate a numbering collision upstream in supabase/migrations/ -- this
  // script concatenates both (in whatever order they sort alphabetically)
  // rather than silently dropping one, but surfaces it so it gets fixed at
  // the source.
  const seenNumbers = new Map();
  for (const f of files) {
    const num = f.split('_')[0];
    if (!seenNumbers.has(num)) seenNumbers.set(num, []);
    seenNumbers.get(num).push(f);
  }
  for (const [num, group] of seenNumbers) {
    if (group.length > 1) {
      console.warn(`WARNING: migration number ${num} is used by ${group.length} files: ${group.join(', ')} -- this is a numbering collision in supabase/migrations/ that should be fixed at the source, not here.`);
    }
  }

  const generatedAt = new Date().toISOString().slice(0, 10);
  const header = buildHeader(files, generatedAt);
  const body = buildBody(files);
  const output = `${header}\n${body}\n\n\nCOMMIT;\n`;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, output, 'utf8');
  console.log(`Wrote ${outPath} (${files.length} migration files, through ${files[files.length - 1]}).`);
}

run();
