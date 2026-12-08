// Post-build checks for dist/.
//
// 1. Every design PNG that ships must decode to exactly the same pixels as its
//    source in public/. The build recompresses them, and a download that looks
//    the same but is not is worse than a bigger file.
// 2. Every internal link and asset reference in the built HTML must point at a
//    file that exists, so a rename cannot ship a 404.
// 3. Every download button must print the size of the file it points at. The
//    PNGs are recompressed in dist/, so a label measured from the source in
//    public/ reads high.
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
      // Percent-encoded paths (a space in a file name, say) have to be decoded
      // before they are resolved against dist/.
      const rawPath = href
        .replace(/^\/azkar-site(?=\/)/, '')
        .split('?')[0]
        .split('#')[0];
      let clean = rawPath;
      try {
        clean = decodeURIComponent(rawPath);
      } catch {
        // A malformed escape stays as it is; the stat below will report it.
      }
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

// The download buttons print a size, and the only honest number is the one the
// file they point at actually has.
const sizeLabel = (bytes) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} م.ب` : `${Math.round(bytes / 1024)} ك.ب`;

const BUTTONS = [
  { id: 'dpDownloadJpg', label: /id="dpDownloadJpg"[\s\S]{0,400}?id="dpJpgSize">([^<]*)</ },
  { id: 'dpDownload', label: /id="dpDownload"[\s\S]{0,400}?class="dp-size"[^>]*>([^<]*)</ }
];

async function checkSizeLabels() {
  const problems = [];
  const pages = [];
  for await (const file of walk(DIST, (name) => name.endsWith('.html'))) {
    if (/[\\/]design[\\/]post[\\/][^\\/]+[\\/]index\.html$/.test(file)) pages.push(file);
  }
  let checked = 0;
  for (const page of pages) {
    const html = await readFile(page, 'utf8');
    for (const button of BUTTONS) {
      const href = html.match(new RegExp(`id="${button.id}"[^>]*href="([^"]+)"`));
      const printed = html.match(button.label);
      if (!href || !printed) {
        problems.push(`${relative(DIST, page)}: no ${button.id} download button`);
        continue;
      }
      const path = href[1]
        .replace(/^\/azkar-site(?=\/)/, '')
        .split('?')[0]
        .split('#')[0];
      let size;
      try {
        size = (await stat(join(DIST, path))).size;
      } catch {
        continue; // the link check reports a missing file
      }
      checked++;
      const want = sizeLabel(size);
      const got = printed[1].trim();
      if (got !== want) {
        problems.push(`${relative(DIST, page)}: ${path} is ${want}, the label says ${got}`);
      }
    }
  }
  console.log(`qa: ${checked} download labels match the file they point at`);
  return problems;
}

const problems = [...(await checkPngs()), ...(await checkLinks()), ...(await checkSizeLabels())];
if (problems.length) {
  console.error(`\nqa: ${problems.length} problem(s)`);
  for (const problem of problems.slice(0, 20)) console.error(`  ${problem}`);
  process.exit(1);
}
