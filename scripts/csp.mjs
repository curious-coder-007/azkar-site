// Builds the Content-Security-Policy hashes and puts the policy at the top of
// <head>.
//
// Two things Astro's own CSP support does not do for this site:
//
// 1. The hashes it emits do not match the scripts it emits (they are computed
//    before the final HTML is written), so a policy that actually applies to the
//    head would block the consent gate. The hashes are recomputed here from the
//    emitted bytes.
// 2. It places the meta near the end of the head, after the font preloads and
//    the stylesheet links. A policy that arrives that late makes Chrome hold
//    back the speculative preloads it would otherwise start for the images
//    below, which cost about 900ms of LCP on the article pages (2.87s against
//    1.89s without the policy). Moving it to just after the charset, before
//    anything can be preloaded, keeps the policy identical and the LCP where it
//    was before the policy existed.
//
// Usage: node scripts/csp.mjs   (runs after `astro build`)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const dist = new URL('../dist', import.meta.url).pathname;
const META = /<meta http-equiv="content-security-policy"[^>]*>/;
const CHARSET = /<meta charset="[^"]*"\s*\/?>/;
const SCRIPT = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
const STYLE = /<style([^>]*)>([\s\S]*?)<\/style>/g;
// Script types the browser executes. JSON-LD and other data blocks are inert.
const EXECUTABLE = /^(?:|module|text\/javascript|application\/javascript)$/i;

const hash = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

function directive(content, name) {
  const match = content.match(new RegExp(`(?:^|;)\\s*${name}\\s+([^;]*)`));
  return match ? match[1].trim().split(/\s+/).filter(Boolean) : [];
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.html')) yield path;
  }
}

let files = 0;
for (const file of walk(dist)) {
  const html = readFileSync(file, 'utf8');
  const meta = html.match(META);
  const charset = html.match(CHARSET);
  if (!meta || !charset) continue;

  const policy = meta[0].match(/content="([^"]*)"/)[1];

  // Keep the sources, replace the hashes with hashes of what is really emitted.
  const keep = (list) => list.filter((entry) => !entry.startsWith("'sha256-"));
  const scriptHashes = new Set();
  for (const [, attrs, body] of html.matchAll(SCRIPT)) {
    const typeMatch = attrs.match(/type="([^"]*)"/);
    const type = typeMatch ? typeMatch[1] : '';
    if (EXECUTABLE.test(type)) scriptHashes.add(hash(body));
  }
  const styleHashes = new Set();
  for (const [, , body] of html.matchAll(STYLE)) styleHashes.add(hash(body));

  const scriptSrc = [...keep(directive(policy, 'script-src')), ...scriptHashes].join(' ');
  const styleSrc = [...keep(directive(policy, 'style-src')), ...styleHashes].join(' ');

  const rebuilt = policy
    .replace(/(?:^|;)\s*script-src\s+[^;]*/, (m) =>
      m.replace(/script-src\s+[^;]*/, `script-src ${scriptSrc}`)
    )
    .replace(/(?:^|;)\s*style-src\s+[^;]*/, (m) =>
      m.replace(/style-src\s+[^;]*/, `style-src ${styleSrc}`)
    );

  const tag = `<meta http-equiv="content-security-policy" content="${rebuilt}">`;
  const next = html.replace(meta[0], '').replace(charset[0], charset[0] + tag);
  writeFileSync(file, next);
  files++;
}
console.log(`csp: rebuilt the policy and moved it to the top of head in ${files} files`);
