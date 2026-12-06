// Helpers for the per-design pages (/design/post/<id>/).

const SUFFIX = 'تصميم إسلامي';

// Short Arabic title for a design page. Hand-written titles in designs.json win;
// otherwise the design text is cut at a word boundary near 60 characters.
export function designTitle(text: string, handTuned?: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const given = (handTuned ?? '').trim();
  if (given) return given;
  if (clean.length <= 60) return clean;
  const cut = clean.slice(0, 60);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

export const designPageTitle = (text: string, handTuned?: string) =>
  `${designTitle(text, handTuned)} | ${SUFFIX} | Azkar`;

export function designDescription(text: string, tag: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const body = clean.length > 110 ? clean.slice(0, 110).replace(/\s\S*$/, '') + '…' : clean;
  return `${body} - ${tag}، تصميم جاهز للتحميل والمشاركة بجودة عالية.`;
}

// The popup builds the download link by swapping the extension; keep the same rule.
// Anchored so a directory that happens to contain "jpg" is left alone.
export const pngOf = (jpgPath: string) => jpgPath.replace(/\.jpg$/, '.png');

// URL of a design page. The sitemap and the prev/next links share it.
export const designPath = (id: string) => `/design/post/${id}/`;
