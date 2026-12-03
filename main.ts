// News-image entry for make.fun's "Sum up 3 December's world news in one image"
// bounty (news-image-20261203), Node 22, standard library only.
//
// The front page is entry.png beside this file: a broadsheet drawn from
// scratch in this session (PIL) from verified reporting on Thursday
// 3 December 2026 — lead: Kim ends his Beijing visit; UN war-crimes
// findings on Lebanon; Kyiv hit again; the Mauritania boat toll;
// the Epstein files bill; Estonia's border closure; India's
// delimitation bills; plus an "also today" strip. The program copies
// that one image to /output/entry.png and, before it does, checks it
// against the gate's limits so a bad picture fails loudly here instead
// of silently at the gate.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const IMAGE = 'entry.png';
const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const here = new URL(`./${IMAGE}`, import.meta.url);

const problems = checkPicture(here, MAX_BYTES, MAX_SIDE);
if (problems.length > 0) {
  for (const p of problems) console.error(p);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(here, join(outDir, IMAGE));
console.log(`wrote ${join(outDir, IMAGE)}`);

/** Every gate limit the picture at `file` breaks, one line each. */
function checkPicture(file: URL, maxBytes: number, maxSide: number): string[] {
  if (!existsSync(file)) return [`missing: ${IMAGE} is not beside main.ts`];
  const bytes = readFileSync(file);
  const found: string[] = [];
  if (bytes.length > maxBytes) {
    found.push(`too big: ${IMAGE} is ${bytes.length.toLocaleString('en-US')} bytes (max ${maxBytes.toLocaleString('en-US')})`);
  }
  const size = readDimensions(bytes);
  if (size === null) {
    found.push(`not a picture: ${IMAGE} is neither a PNG nor a JPEG`);
  } else if (size.width > maxSide || size.height > maxSide) {
    found.push(`too wide: ${IMAGE} is ${size.width}x${size.height} (max ${maxSide}x${maxSide})`);
  }
  return found;
}

/** Width and height from a PNG's IHDR or a JPEG's first frame header. */
function readDimensions(b: Buffer): { width: number; height: number } | null {
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 24 && pngMagic.every((v, i) => b[i] === v)) {
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let at = 2;
  while (at + 9 < b.length) {
    if (b[at] !== 0xff) return null;
    const marker = b[at + 1];
    if (marker === 0xd9 || marker === 0xda) return null;
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: b.readUInt16BE(at + 5), width: b.readUInt16BE(at + 7) };
    }
    at += 2 + b.readUInt16BE(at + 2);
  }
  return null;
}

// The check above reads the file's bytes directly; no other stat is needed.
