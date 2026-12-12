# Database Restore Runbook

This is the real, tested procedure for restoring a Postgres backup produced
by `scripts/backup-database.js`. It uses `scripts/restore-database.js`, which
downloads a dump from Supabase Storage and runs `pg_restore` against a target
database.

## Before you start

- `pg_restore` must be installed on the machine running this (it's pre-installed
  in this project's CI/dev containers; `pg_restore --version` to check).
- You need a target `DATABASE_URL` (or `--target=` connection string) for
  where the restore will be applied. **This overwrites data** in that
  database (`pg_restore --clean --if-exists` drops existing objects before
  recreating them) -- never point this at a live production database to
  "test" a restore. Restore into a scratch database or a fresh Supabase
  project first.
- You need `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set so the script
  can read the backups bucket (`BACKUP_STORAGE_BUCKET`, default `db-backups`).

## Step 1: Find the backup to restore

```bash
node scripts/restore-database.js --list
```

This lists every object under `nightly/` in the backup bucket, newest first,
with size and creation time. Pick the one you want (the path it prints, e.g.
`nightly/smme411-backup-2026-10-14T02-00-00-000Z.dump`).

## Step 2: Restore into a scratch/target database

```bash
node scripts/restore-database.js nightly/smme411-backup-2026-10-14T02-00-00-000Z.dump \
  --target="postgresql://user:password@host:5432/scratch_db"
```

Or, to restore into whatever `DATABASE_URL` is currently set to:

```bash
DATABASE_URL=postgresql://... node scripts/restore-database.js nightly/<file>.dump
```

The script:
1. Confirms `pg_restore` is available (fails loudly if not).
2. Downloads the dump from Supabase Storage (fails loudly if the download
   fails or comes back empty).
3. Runs `pg_restore --clean --if-exists --no-owner --no-privileges` against
   the target.
4. Cleans up the local temp file.

Any real failure at any step exits non-zero with a plain error message --
there is no "restore completed" message unless `pg_restore` actually
succeeded.

## Step 3: Verify

After a restore, manually check that the data you expect is actually there
(row counts on a couple of key tables, a spot-check of recent records). This
script restores the schema and data `pg_dump` captured -- it does not itself
verify application-level correctness.

## Point-in-time recovery (PITR)

PITR is a Supabase project setting (Dashboard -> Database -> Backups), not
something this script or runbook controls. If you need to recover to a
specific point in time rather than the last nightly dump, use Supabase's own
PITR feature and confirm it's enabled on the project dashboard first.

## Full disaster-recovery drill

As of this writing, `.github/workflows/backup-database.yml` already runs this
exact drill automatically every night: it restores that run's fresh backup
into a disposable Postgres container and verifies real tables land, so the
"is the backup restorable" question is now checked continuously rather than
only when a human remembers to. The manual quarterly drill below is still
worth doing periodically anyway -- it exercises the real restore target
(e.g. a staging Supabase project, not a disposable CI container) and the
human steps in an actual incident, which the automated CI check doesn't cover.

Periodically (recommended: quarterly), actually run Steps 1-3 above against a
throwaway database to confirm backups are restorable, not just that the
backup job reports success. Record the date and outcome here once a real
drill has actually been run:

| Date | Operator | Backup restored | Outcome |
|------|----------|------------------|---------|
| _(none yet -- run the first drill and record it here)_ | | | |
