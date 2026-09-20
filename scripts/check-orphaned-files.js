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
// platform-orchestrator.ts no longer fake-imports these, so this check would otherwise flag
// them as newly orphaned. They're listed here as a known, tracked exemption rather than
// papering over the finding: each one genuinely isn't wired into the running app yet, and
// deciding whether to finish integrating it (server-side, where it belongs), or delete it,
// is a product call for a separate pass -- not something to force through a fake import.
const KNOWN_ORPHANS = new Set([
  'src/lib/accessibility/accessibility.ts',
  'src/lib/acquisition/referral-system.ts',
  'src/lib/ai/coach-personality.ts',
  'src/lib/ai/natural-language-reports.ts',
  'src/lib/ai/quiet-ai-engine.ts',
  'src/lib/analytics/industry-benchmarks.ts',
  'src/lib/analytics/metricTracker.ts',
  'src/lib/analytics/predictive-analytics.ts',
  'src/lib/analytics/predictive-health.ts',
  'src/lib/analytics/regional-intelligence.ts',
  'src/lib/api/BusinessAPI.ts',
  'src/lib/api/ComplianceAPI.ts',
  'src/lib/api/FundingAPI.ts',
  'src/lib/api/public-api.ts',
  'src/lib/backup/backup-system.ts',
  'src/lib/banking/bank-operating-layer.ts',
  'src/lib/certificates/CertificatePDFGenerator.ts',
  'src/lib/certificates/CertificationPricing.ts',
  'src/lib/certificates/renewal-pricing.ts',
  'src/lib/certifications/outcome-based.ts',
  'src/lib/coach/automatic-business-coach.ts',
  'src/lib/compliance/right-to-be-forgotten.ts',
  'src/lib/consolidation/duplicate-map.ts',
  'src/lib/db/softDelete.ts',
  'src/lib/design-system/component-audit.ts',
  'src/lib/design-system/naming-hierarchy.ts',
  'src/lib/design-system/terminology-guide.ts',
  'src/lib/design-system/unified-naming.ts',
  'src/lib/design-system/unified-tokens.ts',
  'src/lib/design-system/visual-tokens.ts',
  'src/lib/directory/ranking-engine.ts',
  'src/lib/distribution-engine.ts',
  'src/lib/enterprise/supplier-development.ts',
  'src/lib/errors/api-wrapper.ts',
  'src/lib/errors/user-friendly-errors.ts',
  'src/lib/events/BusinessEvents.ts',
  'src/lib/funding/ApplicationSnapshot.ts',
  'src/lib/health/BusinessHealthEngine.ts',
  'src/lib/integrations/banking/banking-integration.ts',
  'src/lib/integrations/municipal/municipal-integration.ts',
  'src/lib/integrations/payments/payment-integration.ts',
  'src/lib/intelligence/marketplace-intelligence.ts',
  'src/lib/investor/InvestorEvidenceEngine.ts',
  'src/lib/logger/structured-logger.ts',
  'src/lib/milestones/milestone-tracker.ts',
  'src/lib/mobile/test-matrix.ts',
  'src/lib/monitoring/unified-monitor.ts',
  'src/lib/offline/offline-capabilities.ts',
  'src/lib/onboarding/onboarding-service.ts',
  'src/lib/onboarding/personalized-paths.ts',
  'src/lib/performance/image-optimization.tsx',
  'src/lib/pricing/trust-pricing.ts',
  'src/lib/rate-limit/PublicRateLimiter.ts',
  'src/lib/recommendations/intelligent-engine.ts',
  'src/lib/reports/ImpactReportGenerator.ts',
  'src/lib/reports/automatic-reports.ts',
  'src/lib/reports/weekly-health-report.ts',
  'src/lib/revenue/optimization-engine.ts',
  'src/lib/security/security-hardening.ts',
  'src/lib/sentry.ts',
  'src/lib/session-manager.ts',
  'src/lib/tenant/TenantContext.ts',
  'src/lib/tenant/TenantManager.ts',
  'src/lib/transaction-manager.ts',
  'src/lib/ux/page-audit.ts',
  'src/lib/ux/visual-hierarchy.ts',
  'src/lib/warehouse/ImpactWarehouse.ts',
  'src/lib/whatsapp/AuthFlow.ts',
  'src/lib/whatsapp/CommandHandler.ts'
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
