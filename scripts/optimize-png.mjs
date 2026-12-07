// Recompresses the design PNGs in dist/ (lossless, oxipng).
//
// The PNGs in public/design/images are the source originals and are left
// untouched: recompressing them in the repo would only add a second copy of
// every file to git history. The build writes optimized copies into dist/
// instead, which is what visitors download. Pixel data is identical; only the
// compression changes.
//
// Results are cached by content hash in .cache/png/ (git-ignored, cached in
// CI) by scripts/lib/png-cache.mjs, which scripts/png-sizes.mjs also uses to
// print the same sizes on the download buttons. A rebuild only pays for images
// that changed.
import { copyFile, readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { ensureOptimized, withLock } from './lib/png-cache.mjs';

const DIST = new URL('../dist/design/images', import.meta.url).pathname;
const SRC = new URL('../public/design/images', import.meta.url).pathname;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.png')) yield path;
  }
}

const files = [];
try {
  for await (const file of walk(DIST)) files.push(file);
} catch (error) {
  console.error(`optimize-png: no dist/design/images to optimize (${error.code || error.message})`);
  process.exit(0);
}

let before = 0;
let after = 0;
let kept = 0;

await withLock(async () => {
  for (const file of files) {
    before += (await stat(file)).size;
    // Key on the source PNG, not the copy in dist, so a rebuild reuses the cache.
    const source = join(SRC, relative(DIST, file));
    const cached = await ensureOptimized(source);
    if (cached) {
      await copyFile(cached, file);
    } else {
      // Leave this image alone rather than ship a file we could not verify.
      kept += 1;
      console.warn(`optimize-png: kept the original ${relative(DIST, file)}`);
    }
    after += (await stat(file)).size;
  }
});

const mb = (n) => (n / 1048576).toFixed(1);
console.log(
  `optimize-png: ${files.length} PNGs${kept ? ` (${kept} left as they are)` : ''}, ` +
    `${mb(before)} MB -> ${mb(after)} MB (-${Math.round((1 - after / before) * 100)}%)`
);
