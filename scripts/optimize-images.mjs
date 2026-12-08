// Generates AVIF and WebP copies of every design JPG into public/design.
// For photo.jpg it writes photo.avif, photo.webp and 480, 540 and 720 wide
// variants of both, so the pages can offer a srcset instead of one 1080 square.
// A variant is only written when it is narrower than the source: a 540px file
// has no 540 or 720 copy to make, and withoutEnlargement used to write both of
// them at 540px, three files of the same width.
// The original JPG and PNG files are left untouched (the PNGs are the downloads).
// Outputs are git-ignored and rebuilt on demand; existing up-to-date files are skipped.
import { readdir, rename, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('../public/design', import.meta.url).pathname;
const WIDTHS = [480, 540, 720];
const QUALITY = { webp: 88, avif: 60 };

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    // The q92 download copies live in the same tree and are cached between
    // builds; they are outputs, not sources, so they are never walked here.
    else if (entry.name.endsWith('.jpg') && !entry.name.endsWith('-q92.jpg')) yield path;
  }
}

async function upToDate(out, srcTime) {
  try {
    return (await stat(out)).mtimeMs >= srcTime;
  } catch {
    return false;
  }
}

const jobs = [];
for await (const src of walk(ROOT)) {
  const srcTime = (await stat(src)).mtimeMs;
  const base = src.slice(0, -4);
  const { width: sourceWidth = 0 } = await sharp(src).metadata();
  const variants = WIDTHS.filter((width) => width < sourceWidth);
  for (const format of ['webp', 'avif']) {
    for (const width of [null, ...variants]) {
      const out = `${base}${width ? `-${width}` : ''}.${format}`;
      if (await upToDate(out, srcTime)) continue;
      jobs.push(async () => {
        let img = sharp(src);
        if (width) img = img.resize({ width, withoutEnlargement: true });
        await img
          .toFormat(format, { quality: QUALITY[format], effort: format === 'avif' ? 2 : 4 })
          .toFile(`${out}.tmp`);
        await rename(`${out}.tmp`, out);
      });
    }
  }
}

const CONCURRENCY = 2;
let done = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (jobs.length) await jobs.shift()();
    done++;
  })
);
console.log(`optimize-images: finished (${done} workers)`);
