// Builds a q92 JPG next to every design PNG for the lighter download choice.
//
// The JPG the repo stores for display is visibly softer on calligraphy, so the
// download is re-encoded from the PNG at quality 92 with 4:4:4 chroma. About
// 4x smaller than the PNG and, at 1:1, indistinguishable from it.
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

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
    const out = join(
      process.cwd(),
      'dist/design/images',
      design.id,
      image.replace(/\.jpg$/, '-q92.jpg')
    );
    // Cached: the PNG is the source, so only redo the JPG when it is newer.
    if (existsSync(out) && statSync(out).mtimeMs >= statSync(png).mtimeMs) continue;
    mkdirSync(dirname(out), { recursive: true });
    const info = await sharp(png)
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toFile(out);
    built += 1;
    bytes += info.size;
  }
}

console.log(`jpg-downloads: wrote ${built} files, ${(bytes / 1048576).toFixed(1)} MB`);
