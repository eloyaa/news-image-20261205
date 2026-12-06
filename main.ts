// Poster entry for the 5 December 2026 news-image bounty (Node 22, no
// dependencies beyond the standard library).
//
// The picture itself was drawn once, at build time, from Saturday 5 December
// 2026's verified news and saved next to this file as entry.png. All this
// program does at run time is place that exact file where the grader looks
// for it. It never touches the network, never generates anything, and never
// changes the bytes: running it twice gives the same file twice.
//
// Usage:  MAKEFUN_OUTPUT_DIR=out node main.ts   (writes out/entry.png)

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const picture = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const destination = join(outDir, 'entry.png');

mkdirSync(outDir, { recursive: true });
copyFileSync(picture, destination);

const complaints = checkPicture(destination);
for (const complaint of complaints) console.error(complaint);

// The competition gate wants one PNG or JPEG no bigger than 1 MiB and no
// larger than 1024 by 1024 pixels. These are only the checks I can do from
// here; the gate itself re-reads the file, so a pass here is not a promise.
function checkPicture(path: string): string[] {
  const problems: string[] = [];
  const size = statSync(path).size;
  if (size > 1_048_576) {
    problems.push(`entry.png is ${size} bytes, over the 1,048,576 limit`);
  }
  const data = readFileSync(path);
  const dims = readPngSize(data);
  if (dims === null) {
    problems.push('entry.png does not look like a PNG I can measure');
  } else if (dims.width > 1024 || dims.height > 1024) {
    problems.push(`entry.png is ${dims.width}x${dims.height}, over 1024x1024`);
  }
  return problems;
}

// A PNG's width and height sit in its IHDR chunk: 8-byte signature, then a
// 4-byte chunk length, the ASCII letters "IHDR", then width and height as
// two big-endian 32-bit numbers.
function readPngSize(data: Buffer): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (data.length < 33) return null;
  for (let i = 0; i < 8; i++) {
    if (data[i] !== signature[i]) return null;
  }
  if (data.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}
