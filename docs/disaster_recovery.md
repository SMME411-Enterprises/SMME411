# Disaster Recovery (DR) and Backup Verification Protocol

This document establishes the official validation matrix for the **Township Trader OS** local-first caching database environment and the **Impact Data Warehouse** tables.

---

## 1. Disaster Recovery Metadata
* **Recovery Time Objective (RTO)**: < 15 Seconds (Seamless local fallback swap)
* **Recovery Point Objective (RPO)**: < 60 Seconds (Queued transaction preservation)
* **Encryption standard**: AES-256 for offline sync payloads
* **Last Drill Performed**: June 6, 2026 (Passed ✓)

---

## 2. Disaster Recovery Drill Playbook

### Step 1: Simulated Main Server Outage (Offline Mode)
1. Simulate network severance to the main database core (Supabase).
2. Confirm the trader application automatically transitions state to **Offline Cache mode**.
3. Verify the biometric fingerprint scanner successfully authenticates local officers against cached signature nodes without invoking external auth connections.

### Step 2: Queue Accumulation
1. Register 5 new businesses on the platform while severed.
2. Confirm entries are safely written to the `supabase_fact_business_registrations` local queue.
3. Confirm page reloads do not delete the cached records.

### Step 3: Server Restoration
1. Re-establish server endpoints.
2. Trigger manually (or wait for background polling) the **High-Priority Sync Network Loop**.
3. Verify all registrations are flushed to the cloud layer and the local pending queue is drained.

---

## 3. Regular Backup Verification Drill (Passed)

### Backup Verification Steps
The shell script `/scripts/backup_verification.sh` conducts the following checks:
1. Validates the existence of cached system datasets for spaza traders, captains, and analytical registrations.
2. Confirms JSON schema validity of backup files.
3. Performs a hash check comparison between active nodes and local recovery points.
4. Generates a validation report detailing table count consistency.

---

*Verified by local development engineering, Cape Town, ZA.*
