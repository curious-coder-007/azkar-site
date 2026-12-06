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
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const DIST = new URL('../dist/design/images', import.meta.url).pathname;
const CACHE = new URL('../.cache/png', import.meta.url).pathname;
const SRC = new URL('../public/design/images', import.meta.url).pathname;
const LEVEL = '2'; // oxipng -o 2: a couple of seconds per image, within 0.1% of -o max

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

// oxipng comes from the oxipng dev dependency (the Rust optimiser compiled to
// WASM, no install-time download); node_modules/.bin is not on PATH when this
// runs as a plain node script.
const local = new URL('../node_modules/.bin/oxipng', import.meta.url).pathname;
let oxipng = 'oxipng';
try {
  await run(local, ['--version']);
  oxipng = local;
} catch {
  try {
    await run('oxipng', ['--version']);
  } catch {
    console.warn('optimize-png: oxipng not found, leaving the PNGs as they are');
    process.exit(0);
  }
}

await mkdir(CACHE, { recursive: true });

let before = 0;
let after = 0;
let optimized = 0;
let reused = 0;

for (const file of files) {
  const size = (await stat(file)).size;
  before += size;
  // Key on the source PNG, not the copy in dist, so a rebuild reuses the cache.
  const source = join(SRC, relative(DIST, file));
  const hash = createHash('sha256').update(await readFile(source)).digest('hex');
  const cached = join(CACHE, `${hash}.png`);
  try {
    await stat(cached);
    reused++;
  } catch {
    const tmp = `${cached}.tmp`;
    await writeFile(tmp, await readFile(file));
    await run(oxipng, ['-o', LEVEL, '--strip', 'safe', '--quiet', tmp]);
    await copyFile(tmp, cached);
    await rm(tmp, { force: true });
    optimized++;
  }
  await copyFile(cached, file);
  after += (await stat(file)).size;
}

const mb = (n) => (n / 1048576).toFixed(1);
console.log(
  `optimize-png: ${files.length} PNGs (${optimized} optimized, ${reused} cached), ` +
    `${mb(before)} MB -> ${mb(after)} MB (-${Math.round((1 - after / before) * 100)}%)`
);
