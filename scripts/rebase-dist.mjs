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

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (/\.(html|js)$/.test(entry.name)) yield path;
  }
}

let files = 0;
for (const file of walk(dist)) {
  const before = readFileSync(file, 'utf8');
  const after = before.replace(ROOT_PATH, `$1${base}/`);
  if (after !== before) {
    writeFileSync(file, after);
    files++;
  }
}
console.log(`rebase-dist: rewrote ${files} files for ${base}`);
