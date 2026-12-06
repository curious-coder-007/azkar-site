// Intrinsic size of an image under public/, read once per build.
//
// The design images are almost all 1080x1080, but not all of them are, so the
// dimensions come from the file itself instead of an assumption. The result
// feeds the img width/height attributes, which let the browser reserve the
// right box before the bytes arrive.
import { join } from 'node:path';
import sharp from 'sharp';

const cache = new Map<string, { width: number; height: number }>();

export async function imageSize(src: string): Promise<{ width: number; height: number }> {
  const cached = cache.get(src);
  if (cached) return cached;
  const { width, height } = await sharp(join(process.cwd(), 'public', src)).metadata();
  const size = { width: width ?? 1080, height: height ?? 1080 };
  cache.set(src, size);
  return size;
}
