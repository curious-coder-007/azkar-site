import type { APIRoute } from 'astro';
import { execSync } from 'node:child_process';
import { getCollection } from 'astro:content';
import { SITE } from '../lib/site';
import { designDir, designPath } from '../lib/design';

// Last commit date of the file behind a page (omitted when git history is unavailable).
function lastmod(file: string): string | undefined {
  try {
    const date = execSync(`git log -1 --format=%cs -- "${file}"`, { encoding: 'utf8' }).trim();
    return date || undefined;
  } catch {
    return undefined;
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async () => {
  const articles = await getCollection('articles');
  const designs = await getCollection('designs');

  const designImages = [
    ...articles.map(({ data }) => ({ url: data.thumbnail, caption: data.thumbnailALT })),
    ...designs.flatMap(({ id, data }) =>
      data.images.map((img) => ({ url: designDir(id) + img, caption: data.thumbnailALT }))
    )
  ];

  const pages: { path: string; file: string; images?: { url: string; caption: string }[] }[] = [
    { path: '/', file: 'src/pages/index.astro' },
    { path: '/design/', file: 'src/pages/design/index.astro', images: designImages },
    ...articles.map(({ data }) => ({
      path: data.url,
      file: 'src/data/articles.json',
      images: data.blocks
        .filter((b) => b.imgURL)
        .map((b) => ({ url: data.url + b.imgURL, caption: b.imgALT }))
    })),
    ...designs.map(({ id, data }) => ({
      path: designPath(id),
      file: 'src/data/designs.json',
      images: data.images.map((img) => ({ url: designDir(id) + img, caption: data.thumbnailALT }))
    })),
    { path: '/desktop/usage-data/', file: 'src/pages/desktop/usage-data.astro' },
    { path: '/policies/privacy-policy/', file: 'src/pages/policies/privacy-policy.astro' },
    { path: '/policies/terms-of-use/', file: 'src/pages/policies/terms-of-use.astro' }
  ];

  const body = pages
    .map((p) => {
      const mod = lastmod(p.file);
      const images = (p.images ?? [])
        .map(
          (i) =>
            `    <image:image>\n      <image:loc>${esc(encodeURI(SITE + i.url))}</image:loc>\n      <image:caption>${esc(i.caption)}</image:caption>\n    </image:image>`
        )
        .join('\n');
      return `  <url>\n    <loc>${esc(encodeURI(SITE + p.path))}</loc>${mod ? `\n    <lastmod>${mod}</lastmod>` : ''}${images ? '\n' + images : ''}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
