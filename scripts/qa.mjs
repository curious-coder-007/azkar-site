// Post-build checks for dist/.
//
// 1. Every design PNG that ships must decode to exactly the same pixels as its
//    source in public/. The build recompresses them, and a download that looks
//    the same but is not is worse than a bigger file.
// 2. Every internal link and asset reference in the built HTML must point at a
//    file that exists, so a rename cannot ship a 404.
//
// Run it after `npm run build`: npm run qa
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(root, 'dist');
const SRC_IMAGES = join(root, 'public/design/images');
const DIST_IMAGES = join(DIST, 'design/images');

async function* walk(dir, match) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path, match);
    else if (match(entry.name)) yield path;
  }
}

/** Decoded RGBA pixels of a PNG, so a different encoder cannot hide a change. */
async function pixels(file) {
  const image = sharp(file).ensureAlpha();
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

async function checkPngs() {
  const files = [];
  for await (const file of walk(DIST_IMAGES, (name) => name.endsWith('.png'))) files.push(file);
  if (!files.length) {
    console.error('qa: no PNGs in dist/design/images, run npm run build first');
    process.exit(1);
  }
  const problems = [];
  let sourceBytes = 0;
  let distBytes = 0;
  for (const file of files) {
    const rel = relative(DIST_IMAGES, file);
    const source = join(SRC_IMAGES, rel);
    sourceBytes += (await stat(source)).size;
    distBytes += (await stat(file)).size;
    const [a, b] = [await pixels(source), await pixels(file)];
    if (a.width !== b.width || a.height !== b.height) {
      problems.push(`${rel}: ${a.width}x${a.height} became ${b.width}x${b.height}`);
      continue;
    }
    if (!a.data.equals(b.data)) problems.push(`${rel}: decoded pixels differ from the source`);
  }
  const mb = (bytes) => (bytes / 1048576).toFixed(1);
  console.log(
    `qa: ${files.length} PNGs pixel-identical to source, ${mb(sourceBytes)} MB -> ${mb(distBytes)} MB`
  );
  return problems;
}

const HREF = /(?:href|src)="([^"]+)"/g;
const EXTERNAL = /^(?:[a-z]+:|\/\/|#)/i;

async function checkLinks() {
  const pages = [];
  for await (const file of walk(DIST, (name) => name.endsWith('.html'))) pages.push(file);
  const problems = [];
  let checked = 0;
  for (const page of pages) {
    const html = await readFile(page, 'utf8');
    for (const [, raw] of html.matchAll(HREF)) {
      const href = raw.trim();
      if (!href || EXTERNAL.test(href)) continue;
      // Absolute paths are written for the gh-pages sub-path; strip it here so
      // the same build can be checked locally.
      const clean = href
        .replace(/^\/azkar-site(?=\/)/, '')
        .split('?')[0]
        .split('#')[0];
      if (!clean) continue;
      const target = clean.startsWith('/') ? join(DIST, clean) : resolve(dirname(page), clean);
      checked++;
      try {
        const info = await stat(target);
        if (info.isDirectory()) await stat(join(target, 'index.html'));
      } catch {
        problems.push(`${relative(DIST, page)} -> ${href}`);
      }
    }
  }
  console.log(`qa: ${checked} internal links and assets in ${pages.length} pages resolve`);
  return problems;
}

const problems = [...(await checkPngs()), ...(await checkLinks())];
if (problems.length) {
  console.error(`\nqa: ${problems.length} problem(s)`);
  for (const problem of problems.slice(0, 20)) console.error(`  ${problem}`);
  process.exit(1);
}
