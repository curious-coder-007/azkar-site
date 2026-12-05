import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://azkar-site.web.app',
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    defaultLocale: 'ar',
    locales: ['ar', 'en'],
    routing: { prefixDefaultLocale: false }
  }
});
