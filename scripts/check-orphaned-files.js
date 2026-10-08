// scripts/check-orphaned-files.js
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const searchDirs = ['src/components', 'src/lib', 'backend/routes'];

// These src/lib modules used to be "referenced" only by src/lib/platform-orchestrator.ts,
// which did `import * as X from '...'` for ~75 server-side modules purely to hand them to a
// console.log() call in App.tsx's mount effect -- nothing ever called into any of them. That
// dead-code pattern existed only to satisfy this checker's substring search, and it had a real
// cost: several of these modules construct a privileged (service-role) Supabase client, and
// App.tsx's unconditional import meant all of it shipped in the browser bundle.
//
// The ~60 modules that pattern was hiding have since been resolved: most were wired into a
// real backend/routes/*.js endpoint (following the thin-Express-wrapper pattern used
// throughout backend/routes), a handful were confirmed superseded by already-wired code (or
// non-functional fake/hardcoded scaffolding) and deleted. What's left below are the ones that
// need an actual product or design decision -- not a technical one -- before either course
// makes sense:
const KNOWN_ORPHANS = new Set([
  // Its own contradictory price table has been removed -- CertificationLevels.ts is now
  // the single source of truth for pricing, and this file's trustScore thresholds were
  // corrected to match the live 0-1000 scale. What's left unresolved is a product
  // decision: this file's auto-qualification criteria (ledgerCount, bankLinked, etc.)
  // still don't match CertificationLevels.ts's displayed per-tier requirements, and
  // nothing currently calls checkAndOfferUpgrade at all.
  'src/lib/certificates/CertificationPricing.ts',
  // A second, independent certification pricing+naming table using an entirely
  // different tier taxonomy (bronze/silver/gold/platinum, vs. the live member/
  // verified/trusted/elite) with its own different prices. Worse than just
  // inconsistent: its processRenewal() writes to certificate_transactions, calls an
  // unrelated edge function by name ('supplier-payout', apparent copy-paste), and
  // silently WhatsApps a hardcoded fallback phone number when a business has none on
  // file -- the same fabricated-data-presented-as-real pattern this codebase has
  // otherwise had removed. Recommended for deletion outright rather than
  // reconciliation; flagged pending a human go-ahead.
  'src/lib/certificates/renewal-pricing.ts',
  // Independent naming/terminology tables (different from the certification pricing
  // above) -- mutually inconsistent with each other. Needs a human to pick the
  // canonical one before any of them get wired.
  'src/lib/design-system/naming-hierarchy.ts',
  'src/lib/design-system/terminology-guide.ts',
  'src/lib/design-system/unified-naming.ts',
  // A clean, unused error-response-envelope helper (withErrorHandler) paired with its own
  // unused GlobalErrorHandler.ts -- needs a decision on whether to adopt it across existing
  // route/service try/catch blocks, or drop the pair.
  'src/lib/errors/api-wrapper.ts',
  // Real, product-specific copy (CIPC/SARS/bank verification failure messages) that nothing
  // currently renders -- wiring it means swapping inline error strings in the verification/
  // payment UI components, a frontend content change rather than a backend one.
  'src/lib/errors/user-friendly-errors.ts',
  // A working <OptimizedImage> component, but it assumes the backend serves .webp/.avif
  // variants at a `${src}.${format}` convention that doesn't exist yet -- needs an image
  // pipeline/CDN decision before it can be wired without breaking on 404s.
  'src/lib/performance/image-optimization.tsx',
  // Real priority-scoring logic (calculatePriority) with no dashboard/notification widget
  // currently consuming it -- wiring it means picking which existing widget it replaces.
  'src/lib/ux/visual-hierarchy.ts',
  // A clean, working, generic breadcrumb-nav component with zero bugs, that (per this
  // checker) was never actually rendered by any page -- wiring it means picking which
  // pages/layouts should show breadcrumbs, a layout decision rather than a technical one.
  'src/components/navigation/Breadcrumbs.tsx',
  // A self-contained event-bus module (SystemEvent/AgentAutonomousAction types, an
  // in-memory pub/sub manager) for autonomous agent remediation. Its only prior
  // reference was an unused import in src/components/admin/CommandCentre.tsx -- removed
  // as dead code while fixing that file's auth bypass. Whether to build a real producer/
  // consumer around it or delete it is a product decision, not a technical one.
  'src/lib/agents/AutonomousEventBus.ts',
  // A real, working, already-correct small usage card (quota/simulated-vs-live status +
  // a send-test button) sized to sit inside a bigger dashboard, not to be a page on its
  // own. Its only prior reference was src/components/admin/EmailDashboard.tsx, deleted
  // as ~1250 lines of fabricated integrations (fake HubSpot/Freshbooks/Make API keys
  // shown as real, invented SPF/DKIM "VERIFIED" badges, calls to backend endpoints that
  // don't exist) that had been pulled live only because this session wired the ops
  // console (src/components/admin/CommandCentre.tsx) into App.tsx; the real, already-
  // fixed src/components/email/EmailDashboard.tsx (used by HomePortal.tsx) replaced it
  // there. This widget needs a home in a real admin overview page -- a layout decision,
  // not a technical one.
  'src/components/admin/EmailUsageWidget.tsx',
  // A real, working compliance-deadline toast/card, correctly built (snooze, dismiss,
  // dispatches a global toast too) but its only caller (HomePortal.tsx) fed it
  // hardcoded cipcExpiryDays={26}/sarsExpiryDays={28} literals -- there is no backend
  // field tracking real CIPC/SARS expiry anywhere in this app, so every visitor saw an
  // urgent "26 Days Remaining" warning that could never change. Disabled at the call
  // site rather than left showing fabricated urgency; needs a real compliance-deadline
  // data source before re-enabling, which is a product/backend decision, not a
  // technical one.
  'src/components/notifications/ComplianceNotificationToast.tsx',
  // A genuinely well-designed resource/action permission matrix (RBAC class, 8 roles x
  // granular resource actions) -- more sophisticated than anything currently wired in
  // the app -- but it queries the dead custom `users` table from
  // 001_initial_schema.sql (not `profiles`, which is what real auth now uses -- see
  // AuthContext.tsx) and defines its own separate UserRole enum with different values
  // than src/types.ts's UserRole/profiles.role. Adopting it means reconciling those
  // two role vocabularies and pointing getUser() at profiles instead, then actually
  // wiring hasPermission() checks into routes -- a real design decision, not a
  // find-and-replace.
  'src/lib/auth/RBAC.ts',
  // These two lost their only caller when src/components/mobile/MobileDashboard.tsx
  // -- an unrelated, zero-importer duplicate of the live dashboard/MobileDashboard.tsx
  // -- was deleted as dead code. Their functionality is fully redundant with
  // components already mounted live elsewhere: OfflineIndicator's connectivity/sync-
  // queue display duplicates SyncPendingToast.tsx + OfflineStatusBanner.tsx (both
  // mounted globally in App.tsx), and OfflineConflictResolver's conflict UI duplicates
  // SyncConflictResolver.tsx (mounted in both the field-agent app and the admin ops
  // console). Likely safe to delete outright, pending a human confirming nothing here
  // diverges from those live equivalents -- flagging rather than deleting since that's
  // a judgment call on redundancy, not a clear technical one.
  'src/components/offline/OfflineIndicator.tsx',
  'src/components/offline/OfflineConflictResolver.tsx',
  // Confirmed to have zero production writers anywhere in the codebase -- its
  // IndexedDB queue (SMME411_EdgeStorage) was only ever read, never enqueued into,
  // so its one consumer (OfflineStatusBanner.tsx) could structurally never show a
  // real pending-sync count. OfflineStatusBanner has been retargeted onto the real,
  // actually-written-to offlineFirstEngine (src/lib/offline-first.ts) via the shared
  // src/hooks/useOfflineSync.ts hooks instead. This file is now fully dead; flagging
  // rather than deleting pending a human go-ahead (file deletion needs explicit
  // confirmation in this environment).
  'src/lib/offline/OfflineSyncEngine.ts'
]);

function getAllFiles(dirPath, arrayOfFiles = []) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else if (/\.(ts|tsx|js|jsx)$/.test(file)) {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

function getScanFiles() {
  const scanDirs = ['src', 'backend', 'tests'];
  let allFiles = [];
  scanDirs.forEach((d) => {
    const p = path.join(projectRoot, d);
    if (fs.existsSync(p)) {
      allFiles = getAllFiles(p, allFiles);
    }
  });
  return allFiles;
}

function runCheck() {
  console.log('🔍 Running Orphaned File Reference Check for SMME411...\n');
  const targetFiles = [];
  searchDirs.forEach((d) => {
    const p = path.join(projectRoot, d);
    targetFiles.push(...getAllFiles(p));
  });

  const scanFiles = getScanFiles();

  // Read contents of all scan files
  const fileContents = scanFiles.map((filePath) => ({
    filePath,
    content: fs.readFileSync(filePath, 'utf8')
  }));

  const orphanedFiles = [];

  targetFiles.forEach((targetPath) => {
    const relTarget = path.relative(projectRoot, targetPath);
    const fileName = path.basename(targetPath, path.extname(targetPath));

    // Skip index files or main entry points
    if (fileName === 'main' || fileName === 'index' || fileName === 'App') return;

    let referenceCount = 0;

    fileContents.forEach(({ filePath, content }) => {
      // Don't count self-references
      if (filePath === targetPath) return;

      if (content.includes(fileName)) {
        referenceCount++;
      }
    });

    if (referenceCount === 0) {
      orphanedFiles.push(relTarget);
    }
  });

  const knownOrphans = orphanedFiles.filter((file) => KNOWN_ORPHANS.has(file));
  const newOrphans = orphanedFiles.filter((file) => !KNOWN_ORPHANS.has(file));

  if (knownOrphans.length > 0) {
    console.log(`ℹ️  ${knownOrphans.length} file(s) are known, tracked orphans (see KNOWN_ORPHANS in this script) -- not failing the build for these:`);
    knownOrphans.forEach((file) => console.log(`   - ${file}`));
    console.log('');
  }

  const isAdvisoryOnly = process.env.ALLOW_ORPHANS === 'true';

  if (newOrphans.length === 0) {
    console.log('✅ Success: No newly orphaned component, lib, or backend route files detected!');
    process.exit(0);
  } else {
    console.error(`❌ CI Strict Check Error: Found ${newOrphans.length} newly orphaned file(s):`);
    newOrphans.forEach((file) => console.error(`   - ${file}`));

    if (isAdvisoryOnly) {
      console.log('\n⚠️  ALLOW_ORPHANS=true override active. Continuing build...');
      process.exit(0);
    } else {
      console.error('\n❌ Strict CI Check Failed: Orphaned files exist. Failing build process.');
      process.exit(1);
    }
  }
}

runCheck();
