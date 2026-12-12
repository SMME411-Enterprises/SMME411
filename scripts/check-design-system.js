// scripts/check-design-system.js
//
// Card.tsx, ModalShell.tsx, and StatusBadge.tsx are the real shared
// primitives (see their own file comments for the "N components
// hand-roll this same shape" counts that motivated building them) --
// but migrating every existing call site to them is a large, ongoing
// effort, not a one-shot fix. This is a ratchet, not a one-time lint
// rule: it snapshots today's known ad-hoc usage into
// scripts/design-system-baseline.json and fails CI only when a file's
// ad-hoc count goes UP from that snapshot (a brand-new ad-hoc
// Card/Modal/Badge, or more copies added to a file that already had
// some) -- not when the pre-existing debt is merely still present.
// Bringing a file's count down (migrating it to the real primitive)
// is always welcome but isn't required by this check; run this script
// with --write-baseline after a migration to lock the lower count in.
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const scanDirs = ['src', 'backend'];
const BASELINE_PATH = path.join(projectRoot, 'scripts', 'design-system-baseline.json');

const EXCLUDE_FILES = new Set([
  'src/components/ui/Card.tsx',
  'src/components/ui/ModalShell.tsx',
  'src/components/ui/StatusBadge.tsx',
]);

function getAllFiles(dirPath, arrayOfFiles = []) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);
  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file === 'node_modules' || file === '.next' || file === 'dist') return;
      getAllFiles(fullPath, arrayOfFiles);
    } else if (/\.(tsx|jsx)$/.test(file)) {
      arrayOfFiles.push(fullPath);
    }
  });
  return arrayOfFiles;
}

function findClassNameWindows(content, windowSize = 400) {
  const windows = [];
  const re = /className\s*=/g;
  let m;
  while ((m = re.exec(content))) {
    windows.push(content.slice(m.index, m.index + windowSize));
  }
  return windows;
}

// Mirrors Card.tsx's base classes (bg-slate-900, border-slate-800,
// rounded-xl/2xl/3xl) -- a hand-rolled div reproducing all three is the
// same shape Card.tsx exists to replace.
function isAdHocCard(text) {
  return text.includes('bg-slate-900') && text.includes('border-slate-800') && /rounded-(xl|2xl|3xl)\b/.test(text);
}

// Mirrors ModalShell.tsx's overlay (fixed inset-0 ... backdrop-blur).
function isAdHocModal(text) {
  return text.includes('fixed inset-0') && text.includes('backdrop-blur');
}

// Mirrors StatusBadge.tsx's pill shape (rounded-full, uppercase, a
// semantic-color background at a low opacity).
function isAdHocBadge(text) {
  return text.includes('rounded-full') && text.includes('uppercase') && /bg-(emerald|amber|rose|indigo)-(400|500)\/(10|15|20)/.test(text);
}

function computeCounts() {
  let allFiles = [];
  scanDirs.forEach((d) => {
    allFiles = getAllFiles(path.join(projectRoot, d), allFiles);
  });

  const results = {};
  allFiles.forEach((filePath) => {
    const rel = path.relative(projectRoot, filePath).replace(/\\/g, '/');
    if (EXCLUDE_FILES.has(rel)) return;
    const content = fs.readFileSync(filePath, 'utf8');
    const windows = findClassNameWindows(content);
    let card = 0, modal = 0, badge = 0;
    windows.forEach((w) => {
      if (isAdHocCard(w)) card++;
      if (isAdHocModal(w)) modal++;
      if (isAdHocBadge(w)) badge++;
    });
    if (card || modal || badge) {
      results[rel] = { card, modal, badge };
    }
  });
  return results;
}

function loadBaseline() {
  if (!fs.existsSync(BASELINE_PATH)) return {};
  return JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
}

function runCheck() {
  console.log('🔍 Running Design-System Consistency Check for SMME411...\n');

  const current = computeCounts();

  if (process.argv.includes('--write-baseline')) {
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(current, null, 2) + '\n');
    console.log(`✅ Wrote baseline for ${Object.keys(current).length} file(s) to ${path.relative(projectRoot, BASELINE_PATH)}`);
    process.exit(0);
  }

  const baseline = loadBaseline();
  const regressions = [];

  for (const [file, counts] of Object.entries(current)) {
    const base = baseline[file] || { card: 0, modal: 0, badge: 0 };
    const deltas = [];
    if (counts.card > base.card) deltas.push(`card ${base.card} -> ${counts.card}`);
    if (counts.modal > base.modal) deltas.push(`modal ${base.modal} -> ${counts.modal}`);
    if (counts.badge > base.badge) deltas.push(`badge ${base.badge} -> ${counts.badge}`);
    if (deltas.length > 0) {
      regressions.push({ file, deltas });
    }
  }

  const totalBaselineFiles = Object.keys(baseline).length;
  console.log(`ℹ️  ${totalBaselineFiles} file(s) carry known, pre-existing ad-hoc Card/Modal/Badge usage (scripts/design-system-baseline.json) -- not failing the build for debt that was already there.`);
  console.log('   Migrating any of them to the real src/components/ui/{Card,ModalShell,StatusBadge} primitives is welcome; run `node scripts/check-design-system.js --write-baseline` afterwards to lock the lower count in.\n');

  if (regressions.length === 0) {
    console.log('✅ Success: no new ad-hoc Card/Modal/Badge usage beyond the known baseline.');
    process.exit(0);
  }

  console.error(`❌ CI Strict Check Error: ${regressions.length} file(s) added NEW ad-hoc Card/Modal/Badge usage beyond the known baseline:`);
  regressions.forEach(({ file, deltas }) => {
    console.error(`   - ${file}: ${deltas.join(', ')}`);
  });
  console.error('\nUse the real primitive (Card, ModalShell, or StatusBadge from src/components/ui/) instead of hand-rolling the same shape.');
  process.exit(1);
}

runCheck();
