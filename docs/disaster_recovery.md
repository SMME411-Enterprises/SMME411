# Disaster Recovery and Backup

This document used to describe a fictional drill (a specific "last drill" date,
a biometric-scanner offline-auth step, AES-256 claims) for a shell script that
never touched the real database. None of that was real, so it's gone. This is
the honest version: what actually runs today, and what still needs a human's
real third-party setup.

---

## 1. Backups

`scripts/backup-database.js` does the real backup:

1. Runs `pg_dump --format=custom` against `DATABASE_URL`.
2. Fails loudly (non-zero exit, no fabricated success) if `pg_dump` is
   missing, `DATABASE_URL` is unset, the dump fails, or the dump is
   suspiciously small.
3. Uploads the dump to Supabase Storage, bucket `BACKUP_STORAGE_BUCKET`
   (default `db-backups`), under `nightly/`.
4. Verifies the upload actually landed (lists the object back and checks its
   size) before reporting success.
5. Deletes the local temp file.
6. Restore-tests the backup it just made: downloads that exact dump and
   restores it into a disposable Postgres service container (spun up for
   this one CI job, destroyed after), then runs a real query against the
   restored database to confirm actual tables/data landed -- this proves
   the backup is usable, not just that it was written and uploaded
   successfully. A corrupted-but-plausibly-sized dump would have passed
   every check above and still failed here.

Run it manually with:

```bash
DATABASE_URL=... BACKUP_STORAGE_BUCKET=db-backups node scripts/backup-database.js
```

It is scheduled nightly via `.github/workflows/backup-database.yml` (see that
workflow for the required repo secrets).

## 2. Restore

See `docs/database-restore-runbook.md` and `scripts/restore-database.js`.

## 3. Point-in-time recovery (PITR)

Not something this repo's code can turn on or verify — it's a setting on the
Supabase project itself (Dashboard → Database → Backups). Confirm it there,
not here.

## 4. What this document does NOT claim

There is no offline-first biometric authentication fallback, no AES-256
offline sync payload encryption, and no verified RTO/RPO numbers from a real
drill. If any of those get built for real, document them here with the code
that implements them — not before.
