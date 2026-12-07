// Builds a 1200x630 share card for every design page.
//
// The design thumbnails are square (1080x1080), and X, Facebook and WhatsApp
// crop a large share card to 1.91:1, which used to cut through the middle of
// the Arabic text. Each card here puts the whole design on a blurred copy of
// itself, so any crop still shows the design and the words stay readable.
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1200;
const H = 630;
const PAD = 36;
const OUT = join(process.cwd(), 'dist/assets/og');

const designs = JSON.parse(readFileSync(join(process.cwd(), 'src/data/designs.json'), 'utf8'));
mkdirSync(OUT, { recursive: true });

let built = 0;
for (const design of designs) {
  const src = join(process.cwd(), 'public/design/images', design.id, design.thumbnail);
  const backdrop = await sharp(src)
    .resize(W, H, { fit: 'cover' })
    .blur(42)
    .modulate({ brightness: 0.62, saturation: 1.1 })
    .toBuffer();
  const card = await sharp(src)
    .resize(W - PAD * 2, H - PAD * 2, { fit: 'inside', withoutEnlargement: true })
    .toBuffer();
  const { width = 0, height = 0 } = await sharp(card).metadata();
  await sharp(backdrop)
    .composite([
      {
        input: card,
        left: Math.round((W - width) / 2),
        top: Math.round((H - height) / 2)
      }
    ])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(join(OUT, `${design.id}.jpg`));
  built += 1;
}

console.log(`og-cards: wrote ${built} share cards to dist/assets/og`);
