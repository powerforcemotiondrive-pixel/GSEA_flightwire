#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const baseName = path.basename(rootDir).toLowerCase();

const PROJECTS = [
  {
    key: 'semester1',
    aliases: ['1', 's1', 'semester1', 'semester_1', 'gsea_semester_1', 'backup1'],
    folder: 'GSEA_semester_1',
    destFolder: 'GSEA_semester_1',
    label: 'Semester 1',
    zipPrefix: 'GSEA_Semester_1'
  },
  {
    key: 'semester2',
    aliases: ['2', 's2', 'semester2', 'semester_2', 'gsea_semester_2', 'backup2'],
    folder: 'GSEA_semester_2',
    destFolder: 'GSEA_semester_2',
    label: 'Semester 2',
    zipPrefix: 'GSEA_Semester_2'
  },
  {
    key: 'semester3',
    aliases: ['3', 's3', 'semester3', 'semester_3', 'gsea_semester_3', 'backup3'],
    folder: 'GSEA_semester_3',
    destFolder: 'GSEA_semester_3',
    label: 'Semester 3',
    zipPrefix: 'GSEA_Semester_3'
  },
  {
    key: 'teachers',
    aliases: ['t', 'teacher', 'teachers', 'teachershub', 'gsea_teachers', 'backupt'],
    folder: 'GSEA_teachers',
    destFolder: 'GSEA_teachers',
    label: 'Teachers Hub',
    zipPrefix: 'GSEA_Teachers'
  },
  {
    key: 'global',
    aliases: ['g', 'global', 'globalhub', 'gsea_global', 'backupg'],
    folder: 'GSEA_Global',
    altFolder: 'GSEA_global',
    destFolder: 'GSEA_global',
    label: 'Global Student Hub',
    zipPrefix: 'GSEA_Global'
  },
  {
    key: 'lexis',
    aliases: ['l', 'lexis', 'aerolexis', 'aero_lexis', 'gsea_aero_lexis', 'backupl'],
    folder: 'GSEA_aero_lexis',
    destFolder: 'GSEA_aero_lexis',
    label: 'Aero Lexis Hub',
    zipPrefix: 'GSEA_Aero_Lexis'
  },
  {
    key: 'studio',
    aliases: ['s', 'studio', 'audiolab', 'gsea_studio', 'backups'],
    folder: 'GSEA_studio',
    destFolder: 'GSEA_studio',
    label: 'Audio Lab Studio',
    zipPrefix: 'GSEA_Studio'
  },
  {
    key: 'flightwire',
    aliases: ['f', 'flightwire', 'gsea_flightwire', 'backupf'],
    folder: 'GSEA_flightwire',
    destFolder: 'GSEA_flightwire',
    label: 'FlightWire Hub',
    zipPrefix: 'GSEA_FlightWire'
  }
];

function detectDefaultKey() {
  if (baseName.includes('semester_3')) return 'semester3';
  if (baseName.includes('semester_2')) return 'semester2';
  if (baseName.includes('teachers')) return 'teachers';
  if (baseName.includes('global')) return 'global';
  if (baseName.includes('aero_lexis') || baseName.includes('lexis')) return 'lexis';
  if (baseName.includes('studio')) return 'studio';
  if (baseName.includes('flightwire')) return 'flightwire';
  return 'semester1';
}

function resolveProject(target) {
  const norm = String(target || '').toLowerCase().trim();
  const match = PROJECTS.find((p) => p.key === norm || p.aliases.includes(norm));
  if (!match) {
    console.error(`✗ Unknown backup target "${target}". Valid targets: ${PROJECTS.map((p) => p.key).join(', ')}, all`);
    process.exit(1);
  }
  return match;
}

function resolveSourceDir(proj) {
  const docsDir = path.join(os.homedir(), 'Documents');
  const candidates = [path.join(docsDir, proj.folder)];
  if (proj.altFolder) candidates.push(path.join(docsDir, proj.altFolder));
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  if (proj.key === detectDefaultKey()) {
    return rootDir;
  }
  console.error(`✗ Source directory not found for ${proj.label}: checked ${candidates.join(', ')}`);
  process.exit(1);
}

function runBackup(target) {
  const proj = resolveProject(target);
  const sourceDir = resolveSourceDir(proj);
  const destDir = path.join(os.homedir(), 'Documents', 'moodle_backups', proj.destFolder);

  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  let timestamp = `${year}-${month}-${day}_${hours}h${minutes}`;
  let zipFilename = `${proj.zipPrefix}_backup_${timestamp}.zip`;
  let zipFilePath = path.join(destDir, zipFilename);

  if (fs.existsSync(zipFilePath)) {
    timestamp = `${year}-${month}-${day}_${hours}h${minutes}m${seconds}s`;
    zipFilename = `${proj.zipPrefix}_backup_${timestamp}.zip`;
    zipFilePath = path.join(destDir, zipFilename);
  }

  console.log(`\n📦 Creating full backup for GSEA ${proj.label}...`);
  console.log(`📂 Source:      ${sourceDir}`);
  console.log(`📍 Destination: ${destDir}`);
  console.log(`🏷️  Archive:     ${zipFilename}\n`);

  try {
    const zipCmd = `zip -r -q "${zipFilePath}" . -x "*.DS_Store" "*node_modules*" "*.git*" "*dist*" "*.zip" "*.iso" "*.dmg"`;
    execSync(zipCmd, { cwd: sourceDir, stdio: 'inherit' });

    const stats = fs.statSync(zipFilePath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    console.log(`✅ Backup successfully created!`);
    console.log(`📁 File: ${zipFilePath}`);
    console.log(`⚖️  Size: ${sizeMB} MB`);
    console.log(`⏰ Timestamp: ${now.toLocaleString()}\n`);

    return { label: proj.label, zipFilePath, sizeMB: Number(sizeMB) };
  } catch (err) {
    console.error(`✗ Backup failed for ${proj.label}:`, err.message);
    process.exit(1);
  }
}

const arg = (process.argv[2] || detectDefaultKey()).toLowerCase().trim();

if (arg === 'all' || arg === 'backup:all' || arg === 'backupall' || arg === 'global:all') {
  const results = PROJECTS.map((p) => runBackup(p.key));
  const totalMB = results.reduce((sum, r) => sum + r.sizeMB, 0).toFixed(2);
  console.log('============================================================');
  console.log(`✅ GLOBAL BACKUP COMPLETE (${results.length} / ${PROJECTS.length} PROJECTS • ${totalMB} MB TOTAL)`);
  console.log('============================================================');
  results.forEach((r) => {
    console.log(`- ${r.label}: ${r.zipFilePath} (${r.sizeMB.toFixed(2)} MB)`);
  });
  console.log('');
} else {
  runBackup(arg);
}
