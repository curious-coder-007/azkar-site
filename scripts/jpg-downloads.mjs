// Builds a q92 JPG next to every design PNG for the lighter download choice.
//
// The JPG the repo stores for display is visibly softer on calligraphy, so the
// download is re-encoded from the PNG at quality 92 with 4:4:4 chroma. About
// 4x smaller than the PNG and, at 1:1, indistinguishable from it.
import sharp from 'sharp';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

// First pass writes next to the sources so the pages can read the real byte
// sizes while they render; the --dist pass puts the same files into dist,
// because a file written into public/ during the same build is not guaranteed
// to be copied out to dist.
const TO_DIST = process.argv.includes('--dist');
const OUT_ROOT = TO_DIST ? 'dist' : 'public';
const designs = JSON.parse(readFileSync(join(process.cwd(), 'src/data/designs.json'), 'utf8'));
let built = 0;
let bytes = 0;

for (const design of designs) {
  for (const image of design.images) {
    const png = join(
      process.cwd(),
      'public/design/images',
      design.id,
      image.replace(/\.jpg$/, '.png')
    );
    if (!existsSync(png)) continue;
    const rel = join('design/images', design.id, image.replace(/\.jpg$/, '-q92.jpg'));
    const cached = join(process.cwd(), 'public', rel);
    const out = join(process.cwd(), OUT_ROOT, rel);
    // Cached: the PNG is the source, so only redo the JPG when it is newer.
    if (existsSync(cached) && statSync(cached).mtimeMs >= statSync(png).mtimeMs) {
      if (TO_DIST) {
        mkdirSync(dirname(out), { recursive: true });
        copyFileSync(cached, out);
        built += 1;
        bytes += statSync(cached).size;
      }
      continue;
    }
    mkdirSync(dirname(out), { recursive: true });
    const info = await sharp(png)
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toFile(out);
    built += 1;
    bytes += info.size;
  }
}

console.log(`jpg-downloads: wrote ${built} files, ${(bytes / 1048576).toFixed(1)} MB`);
