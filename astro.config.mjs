import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://azkar-site.web.app',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Astro 7 drops whitespace-only text nodes between inline elements and text
  // when compressing HTML, which removes real spaces (for example the space
  // before a mailto link). Keep the authored whitespace so pages render
  // exactly as the original site did.
  compressHTML: false,
  i18n: {
    defaultLocale: 'ar',
    locales: ['ar', 'en'],
    routing: { prefixDefaultLocale: false }
  }
});
