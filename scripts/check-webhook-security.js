// scripts/check-webhook-security.js
//
// Payment and webhook endpoints are this codebase's highest-blast-radius
// surface -- a missed signature check or a missing idempotency guard here
// doesn't just show a wrong number on a dashboard, it can let a stranger
// credit an account or double-pay a real disbursement. This project's own
// history includes exactly that: a loan-disbursement double-pay bug, three
// separate webhook signature implementations independently re-derived (one
// comparing with a naive `===` instead of a constant-time compare), and
// signatures verified against a re-serialized JSON body instead of the
// exact bytes the sender signed. All of those were caught by a human
// doing a dedicated audit pass, after the fact.
//
// This script is a standing, automated version of that audit: it finds
// every inbound webhook/ITN/callback-shaped POST route in backend/routes
// and fails CI if a NEW one doesn't call this codebase's own shared
// signature-verification helpers (backend/lib/webhookAuth.js's
// safeCompareHmac/verifyPayfastSignature, or an inline verify*Signature
// middleware) and show some form of replay/idempotency guard. It is not a
// substitute for a real security review of new payment code -- it is a
// floor, not a ceiling: it only proves the two specific defenses this
// project has already been burned by missing are present somewhere nearby,
// not that they're implemented correctly.
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const routesDir = path.join(projectRoot, 'backend', 'routes');

const ROUTE_DEF_RE = /router\.(post|get)\(\s*['"]([^'"]*(?:webhook|itn|callback|notify)[^'"]*)['"]/i;
const SIGNATURE_RE = /safeCompareHmac\(|verifyPayfastSignature\(|verify\w*Signature/;
const IDEMPOTENCY_RE = /23505|already processed|already completed|duplicate|idempotent|IDEMPOTENT-OK:/i;
// Lines to look ahead from a matched route definition for the signature
// evidence -- generous enough to cover a typical handler body without
// bleeding into the next unrelated route.
const LOOKAHEAD_LINES = 200;

// file:routePath -> one-line reason this route is deliberately exempt.
// Only a human who has actually read the route should add an entry here.
const KNOWN_EXEMPT = new Set([
  // Admin-only outbound test call (requireAdminRole) that POSTs this
  // backend's own test payload TO a configured partner webhook URL -- it
  // is not an inbound webhook receiving a third-party payload, so there is
  // no third-party signature to verify and nothing to replay-protect.
  'backend/routes/partners.js:/:partnerId/webhook-test',
  // backend/routes/make.js:/webhook used to be exempt here on the
  // reasoning that it only logged and discarded a verified payload, so a
  // retry had nothing to guard. It was later extended to persist the
  // payload to make_inbound_events -- exactly the condition that
  // exemption said would need a real guard -- so this entry was removed,
  // not updated: the route now has a real payload_hash-based dedup check
  // (see supabase/migrations/463_make_inbound_idempotency.sql) and passes
  // this checker's real detection on its own merits.
]);

function getAllRouteFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) getAllRouteFiles(full, acc);
    else if (entry.name.endsWith('.js')) acc.push(full);
  }
  return acc;
}

function scanFile(filePath) {
  const rel = path.relative(projectRoot, filePath);
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const lines = fileContent.split('\n');
  const findings = [];

  // Idempotency guards are sometimes implemented in a helper function
  // defined elsewhere in the same file (e.g. kazang.js's webhook handler
  // calls a completeKazangTransaction() helper defined earlier in the
  // file, which contains the actual "already processed" check) rather
  // than inline in the route handler itself. Checking the whole file is
  // coarser than per-route (it can't tell two routes in the same file
  // apart), but that matches this script's stated floor-not-ceiling
  // character and avoids false positives from that real code-organization
  // pattern.
  const fileHasIdempotencyGuard = IDEMPOTENCY_RE.test(fileContent);

  lines.forEach((line, idx) => {
    const match = line.match(ROUTE_DEF_RE);
    if (!match) return;
    const method = match[1].toLowerCase();
    const routePath = match[2];

    // GET routes in this codebase are webhook verification-challenge
    // endpoints (e.g. WhatsApp's hub.verify_token handshake) -- they don't
    // receive or act on a signed payload, so neither check applies.
    if (method === 'get') return;

    const windowEnd = Math.min(lines.length, idx + LOOKAHEAD_LINES);
    const window = [line, ...lines.slice(idx + 1, windowEnd)].join('\n');

    const hasSignatureCheck = SIGNATURE_RE.test(window);

    if (!hasSignatureCheck || !fileHasIdempotencyGuard) {
      findings.push({ file: rel, routePath, line: idx + 1, hasSignatureCheck, hasIdempotencyGuard: fileHasIdempotencyGuard });
    }
  });

  return findings;
}

function runCheck() {
  console.log('🔍 Running Webhook/Payment Route Security Check for SMME411...\n');

  const routeFiles = getAllRouteFiles(routesDir);
  const allFindings = [];
  routeFiles.forEach((f) => allFindings.push(...scanFile(f)));

  const known = allFindings.filter((f) => KNOWN_EXEMPT.has(`${f.file}:${f.routePath}`));
  const newFindings = allFindings.filter((f) => !KNOWN_EXEMPT.has(`${f.file}:${f.routePath}`));

  if (known.length > 0) {
    console.log(`ℹ️  ${known.length} route(s) are known, reviewed exemptions (see KNOWN_EXEMPT in this script):`);
    known.forEach((f) => console.log(`   - ${f.file} ${f.routePath}`));
    console.log('');
  }

  const isAdvisoryOnly = process.env.ALLOW_WEBHOOK_RISK === 'true';

  if (newFindings.length === 0) {
    console.log('✅ Success: Every inbound webhook/ITN/callback POST route shows a signature check and an idempotency guard nearby.');
    process.exit(0);
  } else {
    console.error(`❌ Found ${newFindings.length} webhook-shaped POST route(s) missing a required defense:`);
    newFindings.forEach((f) => {
      const missing = [];
      if (!f.hasSignatureCheck) missing.push('signature verification (safeCompareHmac/verifyPayfastSignature/verify*Signature)');
      if (!f.hasIdempotencyGuard) missing.push('idempotency/replay guard (duplicate-detection on retry)');
      console.error(`   - ${f.file}:${f.line}  ${f.routePath}  [missing: ${missing.join(', ')}]`);
    });
    console.error('\nAdd the real defense (reuse backend/lib/webhookAuth.js -- do not hand-roll a new HMAC');
    console.error('compare or signature scheme), or, if this route genuinely does not need one (e.g. it is');
    console.error('an outbound admin-triggered test call, not an inbound third-party webhook), add it to');
    console.error('KNOWN_EXEMPT in scripts/check-webhook-security.js with a one-line reason.');

    if (isAdvisoryOnly) {
      console.log('\n⚠️  ALLOW_WEBHOOK_RISK=true override active. Continuing build...');
      process.exit(0);
    } else {
      console.error('\n❌ Strict CI Check Failed: Failing build process.');
      process.exit(1);
    }
  }
}

runCheck();
