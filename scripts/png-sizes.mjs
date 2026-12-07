// Writes the size of every design PNG as it ships, so the download buttons
// print what the visitor actually downloads.
//
// The PNG in dist/ is recompressed by oxipng (scripts/optimize-png.mjs) and is
// a few hundred KB smaller than the source in public/, so measuring the source
// made every PNG label read high. This runs before the build, shares the
// oxipng cache with the post-build pass, and writes src/data/png-sizes.json,
// which the design page reads. npm run qa checks every printed label against
// the file the button points at.
import { readdir, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { ensureOptimized, withLock } from './lib/png-cache.mjs';

const PUBLIC = new URL('../public', import.meta.url).pathname;
const SRC = new URL('../public/design/images', import.meta.url).pathname;
const OUT = new URL('../src/data/png-sizes.json', import.meta.url).pathname;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.png')) yield path;
  }
}

const files = [];
try {
  for await (const file of walk(SRC)) files.push(file);
} catch (error) {
  console.error(`png-sizes: no public/design/images (${error.code || error.message})`);
  process.exit(0);
}
files.sort();

const sizes = {};
await withLock(async () => {
  for (const file of files) {
    const cached = await ensureOptimized(file);
    sizes[`/${relative(PUBLIC, file)}`] = (await stat(cached ?? file)).size;
  }
});

await writeFile(OUT, `${JSON.stringify(sizes, null, 2)}\n`);
console.log(`png-sizes: ${files.length} published PNG sizes`);
