// Poster entry for the 5 December 2026 news-image bounty (Node 22, only
// the standard library).
//
// The artwork was drawn once, at build time, from Saturday 5 December
// 2026's verified news — lead story the Fort Hood firing-squad execution
// due that day, the first US military execution since 1961, with the
// 4 December stories demoted to the ticker — and saved beside this file
// as entry.png. This program's only job at run time is to put that exact
// file where the grader looks for it. It never touches the network and
// never regenerates anything, so the bytes it delivers are always the
// bytes that were built.
//
// Usage:  MAKEFUN_OUTPUT_DIR=out node main.ts   (writes out/entry.png)

import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1_048_576; // the gate's 1 MiB ceiling
const MAX_SIDE = 1024; // the gate's 1024 by 1024 ceiling

const folder = dirname(fileURLToPath(import.meta.url));
const source = join(folder, 'entry.png');
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(targetDir, 'entry.png');

// Fail fast on a bad source instead of copying it and complaining later:
// the picture must exist, be a real PNG, and fit inside the gate's limits.
const problems = inspect(source);
if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}

mkdirSync(targetDir, { recursive: true });
copyFileSync(source, target);

// A copy that silently differs from the source would be worse than no
// copy at all, so prove the two files are byte-identical before reporting
// success.
if (hashFile(source) !== hashFile(target)) {
  console.error('copied entry.png differs from the built entry.png');
  process.exit(1);
}

const { width, height } = pngDimensions(readFileSync(source))!;
console.log(`wrote ${target} (${statSync(target).size} bytes, ${width}x${height})`);

function inspect(path: string): string[] {
  const faults: string[] = [];
  let size: number;
  try {
    size = statSync(path).size;
  } catch {
    return [`${path} is missing`];
  }
  if (size > MAX_BYTES) {
    faults.push(`entry.png is ${size} bytes, over the ${MAX_BYTES} limit`);
  }
  if (size < 33) {
    faults.push('entry.png is too short to be a PNG');
    return faults;
  }
  const bytes = readFileSync(path);
  const dims = pngDimensions(bytes);
  if (dims === null) {
    faults.push('entry.png is not a PNG I can measure');
  } else if (dims.width > MAX_SIDE || dims.height > MAX_SIDE) {
    faults.push(`entry.png is ${dims.width}x${dims.height}, over ${MAX_SIDE}x${MAX_SIDE}`);
  }
  return faults;
}

// A PNG starts with an 8-byte signature, then a 4-byte chunk length, the
// letters "IHDR", and width and height as two big-endian 32-bit numbers.
function pngDimensions(data: Buffer): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i++) {
    if (data[i] !== signature[i]) return null;
  }
  if (data.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

function hashFile(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}
