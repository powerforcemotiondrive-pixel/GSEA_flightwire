import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ALLOWED_ROOT_FILES = new Set([
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'server.ts',
  'metadata.json',
  '.env.example',
  '.gitignore',
]);

const ALLOWED_ROOT_DIRS = ['src', 'public'];

const BLOCKED_NAMES = new Set(['node_modules', 'dist', '.git', '.env', '.env.local']);

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function collectSafeFiles(rootDir: string): Array<{relPath: string; absPath: string}> {
  const normalizedRoot = path.resolve(rootDir);
  const results: Array<{relPath: string; absPath: string}> = [];

  const isInsideRoot = (absPath: string) =>
    absPath.startsWith(normalizedRoot + path.sep);

  for (const fileName of ALLOWED_ROOT_FILES) {
    const absPath = path.resolve(normalizedRoot, fileName);
    if (!isInsideRoot(absPath) || !fs.existsSync(absPath)) continue;
    const stat = fs.lstatSync(absPath);
    if (stat.isFile() && !stat.isSymbolicLink()) {
      results.push({relPath: fileName, absPath});
    }
  }

  const walkDir = (dirAbs: string, relPrefix: string) => {
    const entries = fs.readdirSync(dirAbs, {withFileTypes: true});
    for (const entry of entries) {
      if (BLOCKED_NAMES.has(entry.name)) continue;
      if (entry.name.startsWith('.env') && entry.name !== '.env.example') continue;
      if (entry.name.endsWith('.zip') || entry.name.endsWith('.log')) continue;

      const fullAbs = path.resolve(dirAbs, entry.name);
      if (!isInsideRoot(fullAbs)) continue;

      const stat = fs.lstatSync(fullAbs);
      if (stat.isSymbolicLink()) continue;

      const relPath = `${relPrefix}/${entry.name}`;
      if (stat.isDirectory()) {
        walkDir(fullAbs, relPath);
      } else if (stat.isFile()) {
        results.push({relPath, absPath: fullAbs});
      }
    }
  };

  for (const dirName of ALLOWED_ROOT_DIRS) {
    const dirAbs = path.resolve(normalizedRoot, dirName);
    if (isInsideRoot(dirAbs) && fs.existsSync(dirAbs) && fs.lstatSync(dirAbs).isDirectory()) {
      walkDir(dirAbs, dirName);
    }
  }

  return results;
}

export function buildPlatformZipBuffer(rootDir: string): Buffer {
  const files = collectSafeFiles(rootDir);
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(now.getFullYear(), 1980) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const file of files) {
    const rawData = fs.readFileSync(file.absPath);
    const compressed = zlib.deflateRawSync(rawData, {level: 6});
    const crc = crc32(rawData);
    const nameBuf = Buffer.from(`flightwire-platform/${file.relPath}`, 'utf8');

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // deflate compression
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}
