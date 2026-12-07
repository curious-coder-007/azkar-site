// Rewrites root-absolute URLs in dist/ so the site works under a sub-path
// (GitHub Pages project sites live at /<repo>/). Usage: node scripts/rebase-dist.mjs /azkar-site
// The normal build (Firebase, site root) does not run this.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const base = (process.argv[2] ?? '').replace(/\/$/, '');
if (!base.startsWith('/')) {
  console.error('Usage: node scripts/rebase-dist.mjs /base-path');
  process.exit(1);
}
const dist = new URL('../dist', import.meta.url).pathname;

// A quote or backtick followed by a root path of this site: "/design/", '/assets/..', '/', '/#contact'
const ROOT_PATH =
  /(["'`])\/(?=(design\/|assets\/|desktop\/|policies\/|site\.webmanifest|favicon\.ico|#|llms\.txt|["'`]))/g;
// srcset and imagesrcset lists only carry one quote, before the first
// candidate; the rest are separated by commas. Without this pass every
// candidate but the first keeps the site root, so at desktop width the browser
// picks the widest one, gets a 404 from the domain root, and paints nothing.
const SRCSET_NEXT = /(,)(\s*)(?=\/(?:design|assets|desktop|policies)\/)/g;
// Anything the pass left pointing at the site root: a /design/, /assets/,
// /desktop/ or /policies/ path that starts a value (quote, parenthesis, equals,
// comma or whitespace) instead of following the base. Absolute URLs to another
// origin, such as the canonical link, are left alone.
const ROOT_LEFT = /(["'`(=,]|\s)\/(?:design|assets|desktop|policies)\//g;

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.(html|js)$/.test(entry.name)) yield path;
  }
}

// The gh-pages copy is a preview, not the production site, so it must not be
// indexed. The Firebase build never runs this script and stays indexable.
const ROBOTS = /<meta name="robots" content="index, follow"\s*\/?>/g;
const ROBOTS_NOINDEX = '<meta name="robots" content="noindex, nofollow">';

let files = 0;
let noindexed = 0;
let failed = false;
for (const file of walk(dist)) {
  const before = readFileSync(file, 'utf8');
  let after = before.replace(ROOT_PATH, `$1${base}/`).replace(SRCSET_NEXT, `$1$2${base}`);
  const left = [...after.matchAll(ROOT_LEFT)];
  if (left.length) {
    const paths = [...new Set(left.map((m) => m[0].trim()))].slice(0, 3).join(' ');
    console.error(`rebase-dist: ${left.length} root-absolute URL(s) left in ${file}: ${paths}`);
    failed = true;
  }
  if (file.endsWith('.html')) {
    after = after.replace(ROBOTS, () => {
      noindexed++;
      return ROBOTS_NOINDEX;
    });
  }
  if (after !== before) {
    writeFileSync(file, after);
    files++;
  }
}
if (failed) process.exit(1);
console.log(`rebase-dist: rewrote ${files} files for ${base}, ${noindexed} marked noindex`);
