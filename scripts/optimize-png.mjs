// Recompresses the design PNGs in dist/ (lossless, oxipng).
//
// The PNGs in public/design/images are the source originals and are left
// untouched: recompressing them in the repo would only add a second copy of
// every file to git history. The build writes optimized copies into dist/
// instead, which is what visitors download. Pixel data is identical; only the
// compression changes.
//
// Results are cached by content hash in .cache/png/ (git-ignored, cached in
// CI), so a rebuild only pays for images that changed.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, open, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';

const require = createRequire(import.meta.url);
// oxipng ships the Rust optimiser compiled to WASM, so there is no install-time
// download and no binary to locate: the library runs in this process.
const { oxipngSync } = require('oxipng');
const DIST = new URL('../dist/design/images', import.meta.url).pathname;
const CACHE = new URL('../.cache/png', import.meta.url).pathname;
const SRC = new URL('../public/design/images', import.meta.url).pathname;
const LEVEL = '2'; // oxipng -o 2: a couple of seconds per image, within 0.1% of -o max

// Two runs writing the same cache entry at once corrupt it (a truncated file
// was once written this way and shipped). The lock serialises runs; one that
// is older than the stale window is treated as a leftover from a killed run.
const LOCK = join(CACHE, '.lock');
const LOCK_STALE_MS = 10 * 60 * 1000;
const LOCK_WAIT_MS = 2 * 60 * 1000;

async function acquireLock() {
  for (let waited = 0; ; waited += 500) {
    try {
      await writeFile(LOCK, String(process.pid), { flag: 'wx' });
      return;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const held = await stat(LOCK).catch(() => null);
      if (!held || Date.now() - held.mtimeMs > LOCK_STALE_MS) {
        await rm(LOCK, { force: true });
        continue;
      }
      if (waited >= LOCK_WAIT_MS) {
        throw new Error(`another optimize-png run holds ${LOCK}`, { cause: error });
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}

// A cache entry is only reused if it really is a PNG: a zero-byte or truncated
// file from an interrupted run used to be copied into dist and shipped.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function validPng(path) {
  try {
    const { size } = await stat(path);
    if (size < 100) return false;
    const handle = await open(path, 'r');
    const head = Buffer.alloc(PNG_SIGNATURE.length);
    await handle.read(head, 0, head.length, 0);
    await handle.close();
    return head.equals(PNG_SIGNATURE);
  } catch {
    return false;
  }
}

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

await mkdir(CACHE, { recursive: true });

let before = 0;
let after = 0;
let optimized = 0;
let reused = 0;

await acquireLock();
try {
  for (const file of files) {
    const size = (await stat(file)).size;
    before += size;
    // Key on the source PNG, not the copy in dist, so a rebuild reuses the cache.
    const source = join(SRC, relative(DIST, file));
    const hash = createHash('sha256')
      .update(await readFile(source))
      .digest('hex');
    const cached = join(CACHE, `${hash}.png`);
    if (await validPng(cached)) {
      reused++;
    } else {
      await rm(cached, { force: true });
      const tmp = `${cached}.tmp`;
      await writeFile(tmp, await readFile(file));
      try {
        oxipngSync(['-o', LEVEL, '--strip', 'safe', '--quiet', tmp]);
        await copyFile(tmp, cached);
        optimized++;
      } catch (error) {
        // Leave this image alone rather than ship a file we could not verify.
        console.warn(`optimize-png: ${relative(DIST, file)} left as it is (${error.message})`);
      }
      await rm(tmp, { force: true });
    }
    if (await validPng(cached)) {
      await copyFile(cached, file);
    } else {
      console.warn(
        `optimize-png: kept the original ${relative(DIST, file)} (no usable cache entry)`
      );
    }
    after += (await stat(file)).size;
  }
} finally {
  await rm(LOCK, { force: true });
}

const mb = (n) => (n / 1048576).toFixed(1);
console.log(
  `optimize-png: ${files.length} PNGs (${optimized} optimized, ${reused} cached), ` +
    `${mb(before)} MB -> ${mb(after)} MB (-${Math.round((1 - after / before) * 100)}%)`
);
