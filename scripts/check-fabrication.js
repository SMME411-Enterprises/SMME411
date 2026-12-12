// scripts/check-fabrication.js
//
// This repo's single biggest recurring defect class (fixed well over a hundred
// times across this project's history) was NOT a bug in the traditional sense:
// it was a UI or API response presenting fabricated data as if it were real --
// hardcoded "live" metrics, Math.random()-jittered stats dressed up as
// telemetry, fake verification badges, invented success claims on error
// fallbacks. Every one of those was caught by a human reading the code, after
// the fact, one file at a time. This script is the automated first line of
// defense the project never had: it flags the single highest-signal pattern
// behind that whole class of bug -- Math.random() feeding something that
// *reads* like a real metric, score, or financial figure -- so a new instance
// has to be either fixed or explicitly, visibly justified before it merges,
// instead of waiting for the next full audit to notice it.
//
// This is a heuristic, not a proof: it cannot tell a genuinely fabricated
// trust score from a legitimate randomized UI affordance (a skeleton-loader
// shimmer delay, a non-cryptographic client-side id suffix) that happens to
// share a scan window with a metric-shaped word. That's why, like
// check-orphaned-files.js, every existing hit was triaged by hand once and is
// tracked below in KNOWN_FABRICATION_RISK with a one-line justification --
// this script fails CI only on a hit that is NEW and not yet triaged, not on
// everything it flags.
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const scanDirs = ['src/components', 'src/lib', 'backend/routes'];
const scanExtensions = new Set(['.ts', '.tsx', '.js']);

// Words that suggest the surrounding value is presented as a real, meaningful
// figure (a score, a financial amount, a rate, a count of real-world things)
// rather than cosmetic jitter. Deliberately narrow -- broadening this list
// trades fewer missed fabrications for more human-triage overhead per PR.
const METRIC_KEYWORDS = [
  'trustscore', 'trust_score', 'revenue', 'growth', 'balance', 'amount',
  'impressions', 'conversions', 'rating', 'ctr', 'kpi', 'metric', 'score',
  'percent', 'turnover', 'commission', 'payout', 'disbursed', 'funded',
  'verified', 'compliance', 'reach', 'engagement', 'followers', 'views',
  'clicks', 'sentiment', 'confidence', 'uptime', 'network',
];
const METRIC_RE = new RegExp(METRIC_KEYWORDS.join('|'), 'i');

// path -> one-line reason this file's Math.random() + metric-keyword hit(s)
// were reviewed and judged NOT to be a fabricated-data presentation (e.g. it's
// cosmetic jitter, a non-cryptographic id/key suffix, sandbox/demo-only test
// fixture data, or a local-only simulation that is already honestly labeled).
// Add a new entry here -- with the reason, not just the path -- only after
// actually reading the flagged line; do not bulk-allowlist to make CI pass.
const KNOWN_FABRICATION_RISK = new Set([
  // Explicitly, visibly disclosed demo/sandbox panels -- not presented as
  // real to the user at the point the random value is shown.
  // AboutPage.tsx's "TymeBank OS" ecosystem tab: the page carries a
  // prominent disclaimer ("Not affiliated with... No real funds move, and
  // no real score is affected") and the swipe action's own toast says
  // "POS Transaction Simulated".
  'src/components/about/AboutPage.tsx',
  // StakeholderOutreach.tsx's lead list is typed MockStakeholderLead and
  // the page banner discloses this whole workspace is "an illustrative
  // preview... and do not send real messages yet".
  'src/components/dashboard/StakeholderOutreach.tsx',
  // GeoFenceVerificationEngine.ts's own top-of-file docblock: "SIMULATION
  // ONLY... mockSessions below are fabricated example sessions for
  // exercising the admin UI" -- not wired to any real GPS/EXIF/DHA check.
  'src/lib/verification/GeoFenceVerificationEngine.ts',
  // AgentHardwareNfcModal.tsx's keySignature already carries an inline
  // comment disclosing it's "A locally-generated reference string, not a
  // real cryptographic signature".
  'src/components/agent/field/AgentHardwareNfcModal.tsx',
  // kazang.js's random `network` guess only fires inside the comment-
  // labeled "Simulation path (no KAZANG_API_KEY configured)" branch, the
  // same already-disclosed no-real-gateway-configured posture as the rest
  // of that block (kazangRef, commission math).
  'backend/routes/kazang.js',
  // banking.js:177-178 generates the two real micro-deposit verification
  // amounts (the standard real-world bank-verification mechanism: send two
  // small random amounts, have the account holder confirm them) -- this is
  // randomness used correctly for its real security purpose, not a
  // fabricated metric. banking.js:216 and disbursements.js/partners.js's
  // hits are plain reference-id suffixes (payoutBatchRef/disbursementId/
  // payoutId), not metrics.
  'backend/routes/banking.js',
  'backend/routes/disbursements.js',
  'backend/routes/partners.js',
  // OpsConsole.tsx:649's hit is inside a comment describing a PREVIOUSLY
  // FIXED bug (the old Math.random()-jitter pattern), not live code.
  'src/components/admin/OpsConsole.tsx',
  // PosCalculator.ts / WalletEngine.ts / InvestmentCalculator.tsx:
  // Math.random().toString(36)-style hits here are local record/
  // reference-id generation (transactionRef, WTX-.../TS-... ids), not a
  // fabricated score, amount, or verification verdict.
  // (src/lib/verification/verification-pipeline.ts used to be listed here
  // too -- it fabricated AI-based auto-verification and a hardcoded
  // fallback identity, had zero real callers anywhere in src/ or backend/,
  // and directly contradicted the real verification pipeline's own design
  // decision that nothing can be auto-verified without a real registry/AI
  // integration. Deleted along with its two now-orphaned test files
  // rather than left as a fabrication risk waiting to be re-wired in.)
  'src/lib/modules/PosCalculator.ts',
  'src/lib/wallet/WalletEngine.ts',
  'src/components/investment/InvestmentCalculator.tsx',
  // EcosystemPortsHub.tsx's sandbox ping simulation: the random `duration`
  // is cosmetic UI timing for a simulated API-call log entry, and the same
  // object it's attached to already carries `simulated: true, real: false`
  // -- not presented as a real network measurement.
  'src/components/ecosystem/EcosystemPortsHub.tsx',
]);

function getAllFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
      getAllFiles(full, acc);
    } else if (scanExtensions.has(path.extname(entry.name))) {
      if (entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')) continue;
      acc.push(full);
    }
  }
  return acc;
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const hits = [];

  lines.forEach((line, idx) => {
    if (!line.includes('Math.random()')) return;
    // Look at a small window around the hit -- a metric keyword two lines
    // above (e.g. a destructured/typed field name) is as suggestive as one
    // on the same line as the Math.random() call itself.
    const windowStart = Math.max(0, idx - 2);
    const window = lines.slice(windowStart, idx + 1).join('\n');
    if (METRIC_RE.test(window)) {
      hits.push({ line: idx + 1, text: line.trim() });
    }
  });

  return hits;
}

function runCheck() {
  console.log('🔍 Running Fabricated-Data Risk Check for SMME411...\n');

  const targetFiles = [];
  scanDirs.forEach((d) => targetFiles.push(...getAllFiles(path.join(projectRoot, d))));

  const findings = [];
  targetFiles.forEach((filePath) => {
    const rel = path.relative(projectRoot, filePath);
    const hits = scanFile(filePath);
    hits.forEach((hit) => findings.push({ file: rel, ...hit }));
  });

  const knownFiles = new Set(
    [...KNOWN_FABRICATION_RISK].map((entry) => entry.split('#')[0].trim())
  );
  const known = findings.filter((f) => knownFiles.has(f.file));
  const newFindings = findings.filter((f) => !knownFiles.has(f.file));

  if (known.length > 0) {
    console.log(`ℹ️  ${known.length} finding(s) are known, triaged risks (see KNOWN_FABRICATION_RISK in this script):`);
    known.forEach((f) => console.log(`   - ${f.file}:${f.line}`));
    console.log('');
  }

  const isAdvisoryOnly = process.env.ALLOW_FABRICATION_RISK === 'true';

  if (newFindings.length === 0) {
    console.log('✅ Success: No new Math.random()-fed metric-shaped values detected.');
    process.exit(0);
  } else {
    console.error(`❌ Found ${newFindings.length} new Math.random() call(s) near a metric-shaped identifier:`);
    newFindings.forEach((f) => console.error(`   - ${f.file}:${f.line}  ${f.text}`));
    console.error('\nIf this is a real metric/score/financial figure: replace it with a real computed');
    console.error('value, or an honest zero/empty state with a disclosure, not randomized filler.');
    console.error('If you have reviewed it and it is genuinely cosmetic (UI jitter, a non-crypto id');
    console.error('suffix, an already-disclosed local simulation), add it to KNOWN_FABRICATION_RISK');
    console.error('in scripts/check-fabrication.js with a one-line reason.');

    if (isAdvisoryOnly) {
      console.log('\n⚠️  ALLOW_FABRICATION_RISK=true override active. Continuing build...');
      process.exit(0);
    } else {
      console.error('\n❌ Strict CI Check Failed: Failing build process.');
      process.exit(1);
    }
  }
}

runCheck();
