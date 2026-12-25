// scripts/check-lint-baseline.js
//
// `npm run lint` is `tsc --noEmit`, which only catches type errors --
// it has nothing to say about loose `any` typing or stray `console.log`
// debugging statements, and this codebase currently carries over a
// thousand of the former and dozens of the latter. Rewriting all of
// them is a large, ongoing effort, not a one-shot fix, so this follows
// the same ratchet already used by scripts/check-design-system.js:
// snapshot today's known per-file counts into
// scripts/lint-baseline.json and fail CI only when a file's count goes
// UP from that snapshot (a brand-new `any` or `console.log`, or more
// added to a file that already had some) -- not when the pre-existing
// debt is merely still present. Bringing a file's count down is always
// welcome but isn't required by this check; run this script with
// --write-baseline afterwards to lock the lower count in.
//
// console.warn and console.error are intentionally left alone -- only
// console.log is counted.
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const scanDirs = ['src', 'backend'];
const BASELINE_PATH = path.join(projectRoot, 'scripts', 'lint-baseline.json');

const ANY_PATTERN = /:\s*any\b|<any>|\bas\s+any\b|\bany\[\]/g;
const CONSOLE_LOG_PATTERN = /console\.log\s*\(/g;

function getAllFiles(dirPath, arrayOfFiles = []) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);
  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file === 'node_modules' || file === '.next' || file === 'dist') return;
      getAllFiles(fullPath, arrayOfFiles);
    } else if (/\.(ts|tsx|js|jsx)$/.test(file)) {
      arrayOfFiles.push(fullPath);
    }
  });
  return arrayOfFiles;
}

function countMatches(content, pattern) {
  const matches = content.match(pattern);
  return matches ? matches.length : 0;
}

function computeCounts() {
  let allFiles = [];
  scanDirs.forEach((d) => {
    allFiles = getAllFiles(path.join(projectRoot, d), allFiles);
  });

  const results = {};
  allFiles.forEach((filePath) => {
    const rel = path.relative(projectRoot, filePath).replace(/\\/g, '/');
    const content = fs.readFileSync(filePath, 'utf8');
    const any = countMatches(content, ANY_PATTERN);
    const consoleLog = countMatches(content, CONSOLE_LOG_PATTERN);
    if (any || consoleLog) {
      results[rel] = { any, consoleLog };
    }
  });
  return results;
}

function loadBaseline() {
  if (!fs.existsSync(BASELINE_PATH)) return {};
  return JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
}

function runCheck() {
  console.log('🔍 Running any/console.log Lint Baseline Check for SMME411...\n');

  const current = computeCounts();

  if (process.argv.includes('--write-baseline')) {
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(current, null, 2) + '\n');
    console.log(`✅ Wrote baseline for ${Object.keys(current).length} file(s) to ${path.relative(projectRoot, BASELINE_PATH)}`);
    process.exit(0);
  }

  const baseline = loadBaseline();
  const regressions = [];

  for (const [file, counts] of Object.entries(current)) {
    const base = baseline[file] || { any: 0, consoleLog: 0 };
    const deltas = [];
    if (counts.any > base.any) deltas.push(`any ${base.any} -> ${counts.any}`);
    if (counts.consoleLog > base.consoleLog) deltas.push(`console.log ${base.consoleLog} -> ${counts.consoleLog}`);
    if (deltas.length > 0) {
      regressions.push({ file, deltas });
    }
  }

  const totalBaselineFiles = Object.keys(baseline).length;
  console.log(`ℹ️  ${totalBaselineFiles} file(s) carry known, pre-existing \`any\`/\`console.log\` usage (scripts/lint-baseline.json) -- not failing the build for debt that was already there.`);
  console.log('   Removing any of it is welcome; run `node scripts/check-lint-baseline.js --write-baseline` afterwards to lock the lower count in.\n');

  if (regressions.length === 0) {
    console.log('✅ Success: no new `any` or `console.log` usage beyond the known baseline.');
    process.exit(0);
  }

  console.error(`❌ CI Strict Check Error: ${regressions.length} file(s) added NEW \`any\`/\`console.log\` usage beyond the known baseline:`);
  regressions.forEach(({ file, deltas }) => {
    console.error(`   - ${file}: ${deltas.join(', ')}`);
  });
  console.error('\nUse a specific type instead of `any`, and remove debugging `console.log` calls (console.warn/console.error are fine).');
  process.exit(1);
}

runCheck();
