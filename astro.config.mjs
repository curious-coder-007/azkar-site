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
  // A Content-Security-Policy on every page, with hashes for the scripts and
  // styles Astro emits. The pages carry no inline event handlers, so no
  // 'unsafe-inline' is needed anywhere.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        // The icons are written with the production origin in the URL, so the
        // preview, which is served from another origin, needs that one too.
        "img-src 'self' data: https://azkar-site.web.app https://www.googletagmanager.com https://www.google-analytics.com",
        "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
        "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://api.github.com https://docs.google.com",
        "form-action 'self' https://docs.google.com",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'"
      ],
      scriptDirective: {
        resources: ["'self'", 'https://www.googletagmanager.com']
      },
      styleDirective: {
        resources: [
          "'self'",
          'https://fonts.googleapis.com',
          'https://cdnjs.cloudflare.com',
          // The pages still carry style attributes (sizes, colours, the modal's
          // display). They cannot run script, and turning them all into classes
          // is a separate change, so inline style attributes stay allowed while
          // <style> elements still need a hash.
          { resource: "'unsafe-inline'", kind: 'attribute' }
        ]
      }
    }
  },
  i18n: {
    defaultLocale: 'ar',
    locales: ['ar', 'en'],
    routing: { prefixDefaultLocale: false }
  }
});
