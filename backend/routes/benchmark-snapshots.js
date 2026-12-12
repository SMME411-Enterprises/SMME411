// backend/routes/benchmark-snapshots.js
//
// Cron-facing route for capturing a monthly benchmark_snapshots row per
// business (supabase/migrations/457_benchmark_snapshots_and_region_scoping.sql)
// so IndustryBenchmarks.ts can show a real percentile trend over time
// instead of only a point-in-time comparison. Called by
// backend/cron/activate-cron-jobs.sh, which has no Supabase session at
// all, only the shared CRON_SECRET (requireCronSecret, backend/
// middleware/cronAuth.js).
import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireCronSecret } from '../middleware/cronAuth.js';
import { logError, logInfo } from '../../src/lib/logger.js';

const router = Router();

// POST /api/benchmark-snapshots/run-monthly -- intended cadence: once
// monthly. Calls the real, set-based capture_benchmark_snapshots() RPC,
// which inserts (or updates, if already run today) one row per active
// business with real PERCENT_RANK() percentiles against its real
// industry peers.
router.post('/run-monthly', requireCronSecret, async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('capture_benchmark_snapshots');
    if (error) throw error;
    logInfo(`[BenchmarkSnapshots] Captured ${data} business snapshot(s).`);
    res.json({ success: true, snapshotsCaptured: data });
  } catch (err) {
    logError('[BenchmarkSnapshots] run-monthly failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as benchmarkSnapshotsRoutes };
