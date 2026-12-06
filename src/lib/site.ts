// The production origin. Pages pass root-relative paths to BaseLayout, which turns
// them absolute for canonical, Open Graph and JSON-LD; the sitemap builds the same URLs.
export const SITE = 'https://azkar-site.web.app';

export const abs = (path: string) => SITE + path;
