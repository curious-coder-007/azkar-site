// The oxipng cache shared by the build's PNG optimisation and by the size map
// the download labels print. One entry per source PNG, keyed by its content
// hash, so a rebuild only pays for images that changed.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, open, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
// oxipng ships the Rust optimiser compiled to WASM, so there is no install-time
// download and no binary to locate: the library runs in this process.
const { oxipngSync } = require('oxipng');

export const CACHE = new URL('../../.cache/png', import.meta.url).pathname;
const LEVEL = '2'; // oxipng -o 2: a couple of seconds per image, within 0.1% of -o max

// Two runs writing the same cache entry at once corrupt it (a truncated file
// was once written this way and shipped). The lock serialises runs; one that
// is older than the stale window is treated as a leftover from a killed run.
const LOCK = join(CACHE, '.lock');
const LOCK_STALE_MS = 10 * 60 * 1000;
const LOCK_WAIT_MS = 2 * 60 * 1000;

// A cache entry is only reused if it really is a PNG: a zero-byte or truncated
// file from an interrupted run used to be copied into dist and shipped.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export async function validPng(path) {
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

/** Runs fn while holding the cache lock, so two runs cannot write one entry. */
export async function withLock(fn) {
  await mkdir(CACHE, { recursive: true });
  for (let waited = 0; ; waited += 500) {
    try {
      await writeFile(LOCK, String(process.pid), { flag: 'wx' });
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const held = await stat(LOCK).catch(() => null);
      if (!held || Date.now() - held.mtimeMs > LOCK_STALE_MS) {
        await rm(LOCK, { force: true });
        continue;
      }
      if (waited >= LOCK_WAIT_MS) {
        throw new Error(`another PNG optimisation run holds ${LOCK}`, { cause: error });
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  try {
    return await fn();
  } finally {
    await rm(LOCK, { force: true });
  }
}

/**
 * Path of the optimised copy of this source PNG, creating the cache entry when
 * it is missing. Null means the optimiser could not produce a usable file, and
 * the caller should ship the original.
 */
export async function ensureOptimized(sourcePath) {
  await mkdir(CACHE, { recursive: true });
  const hash = createHash('sha256')
    .update(await readFile(sourcePath))
    .digest('hex');
  const cached = join(CACHE, `${hash}.png`);
  if (await validPng(cached)) return cached;
  await rm(cached, { force: true });
  const tmp = `${cached}.tmp`;
  await writeFile(tmp, await readFile(sourcePath));
  try {
    oxipngSync(['-o', LEVEL, '--strip', 'safe', '--quiet', tmp]);
    await copyFile(tmp, cached);
  } catch (error) {
    console.warn(`png-cache: ${sourcePath} left as it is (${error.message})`);
  } finally {
    await rm(tmp, { force: true });
  }
  return (await validPng(cached)) ? cached : null;
}
