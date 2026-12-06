// Fails when a design popup download link would not resolve to the original PNG in dist/.
// design.js builds each link as the JPG path with the extension replaced by "png".
import { existsSync, readFileSync } from 'node:fs';

const designs = JSON.parse(
  readFileSync(new URL('../src/data/designs.json', import.meta.url), 'utf8')
);
const dist = new URL('../dist', import.meta.url).pathname;
const missing = [];
let total = 0;
for (const design of designs) {
  for (const image of design.images) {
    total++;
    const png = `/design/images/${design.id}/${image}`.replace(/\.jpg$/, '.png');
    if (!existsSync(dist + png)) missing.push(png);
  }
}
if (missing.length) {
  console.error(`Missing PNG downloads (${missing.length}/${total}):\n${missing.join('\n')}`);
  process.exit(1);
}
console.log(`check-downloads: ${total} PNG downloads present`);
