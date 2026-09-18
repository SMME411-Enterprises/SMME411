// scripts/check-orphaned-files.js
import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const searchDirs = ['src/components', 'src/lib', 'backend/routes'];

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

  const isAdvisoryOnly = process.env.ALLOW_ORPHANS === 'true';

  if (orphanedFiles.length === 0) {
    console.log('✅ Success: Zero orphaned component, lib, or backend route files detected!');
    process.exit(0);
  } else {
    console.error(`❌ CI Strict Check Error: Found ${orphanedFiles.length} orphaned file(s):`);
    orphanedFiles.forEach((file) => console.error(`   - ${file}`));
    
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
