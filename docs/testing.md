# Testing and checks

Everything that verifies this site, what it covers, and what it does not. The
short version: the pull-request job runs the type check, the linter, the
formatter, the build, two post-build checks, three browser smoke tests and the
Lighthouse budgets. Everything else in this file is run by hand.

## Runs on every pull request

The workflow is `.github/workflows/ci.yml`; the job is called `checks`.

| Check                            | Command                | What it verifies                                                                                                                                                                                                               | Last known result                                                |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Type check                       | `npm run check`        | Astro and TypeScript diagnostics across every `.astro` and `.ts` file                                                                                                                                                          | 0 errors, 0 warnings, 0 hints in 30 files                        |
| Lint                             | `npm run lint`         | ESLint rules over the repo                                                                                                                                                                                                     | clean                                                            |
| Formatting                       | `npm run format:check` | Prettier, including `prettier-plugin-astro`                                                                                                                                                                                    | clean                                                            |
| Build                            | `npm run build`        | The real build: AVIF/WebP variants, `astro build`, PNG optimisation                                                                                                                                                            | 36 pages                                                         |
| PNG lossless comparison          | part of `npm run qa`   | Every PNG in `dist/design/images` decodes to exactly the same pixels as its source in `public/design/images`. The build recompresses them, and a download that looks the same but is not would be worse than a bigger file.    | 237 PNGs pixel-identical, 316.7 MB of source reduced to 273.2 MB |
| Internal link and asset resolver | part of `npm run qa`   | Every `href`/`src` in the built HTML points at a file that exists in `dist`, so a rename cannot ship a 404                                                                                                                     | 1169 references across 38 HTML files resolve                     |
| Browser smoke tests              | `npm run test:e2e`     | Playwright against the built site: the design popup opens, pages, zooms on click and closes on Escape; the background switcher swaps the hero and the `#bg-` fragment and updates the URL; a `#bg-` link opens that background | 3 tests pass, about 8 s                                          |
| Lighthouse budgets               | `npm run lighthouse`   | `lhci autorun` over `dist`: three runs per page, median, devtools throttling. Fails on CLS above 0.1 and on mobile LCP above 2500 ms for `/`, `/design/` and `/design/rainAndWindSunnah/`                                      | LCP 2.25 s / 1.62 s / 1.89 s, CLS 0 on all three                 |

The two `qa` checks live in `scripts/qa.mjs` and need a build first: `npm run build && npm run qa`.

The PNG cache that the workflow restores (`.cache/png`) only saves time. The
cache is keyed on the source images and on `scripts/optimize-png.mjs`, every
entry is validated before reuse, and the lossless comparison above still runs on
the result, so a bad cache fails the build instead of shipping.

## Runs by hand

| Check                         | How                                                                                                      | What it verifies                                                                                                                                                       | Last known result                                                                    |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| PNG download check            | `npm run check:downloads`                                                                                | Every image listed in `src/data/designs.json` has a matching PNG in `dist`, because the popup builds each download link by swapping `.jpg` for `.png`                  | 234 PNG downloads present                                                            |
| Pixel parity, old against new | Screenshot the live site and the local build at 375 and 1280, force lazy images to load, diff the images | That a change alters only what it is meant to alter                                                                                                                    | The footer change differs only by the footer; `/design/` and the home page identical |
| Live post-publish QA          | Browser, after publishing `gh-pages`                                                                     | Status codes (200 on `/`, `/design/`, a post page, an article page), the popup and its download links, the zoom, the background switcher, the footer, no broken images | Passing on the current publish                                                       |
| Keyboard and accessibility    | Browser, by hand                                                                                         | Tab order and focus rings, Escape closing the popup, accessible names on icon-only links, contrast ratios (the button shades were picked to clear 4.5:1)               | No known failures                                                                    |

## Where the coverage is thin

- **No visual regression test against a stored baseline.** A design change is
  only caught if someone runs the pixel parity comparison by hand. The
  Playwright tests assert behaviour, not pixels, and the Lighthouse budgets only
  watch CLS and LCP.
- **`check:downloads` is not in CI.** Nothing automated covers the popup's
  download links, which are the site's main action.
- **No automated accessibility test.** There is no axe or similar in CI; keyboard
  and contrast checks are manual, and Lighthouse's accessibility score is not
  asserted, only observed.
- **Chromium only.** Playwright runs one project, `Desktop Chrome`. Nothing tests
  Firefox, WebKit or a real phone.
- **The Lighthouse budget covers 3 of 36 pages.** A slow article page or post page
  other than the one listed would not fail the build.
- **Nothing tests the published site.** Post-publish QA is manual, so a broken
  `rebase-dist` step or a Pages build failure is caught by a person looking.
- **No unit tests.** The helpers in `src/lib` (design titles, tag filters, image
  sizes) have no tests of their own; they are only covered indirectly by the build.
- **`firebase.json` headers are unverified.** The security and cache headers only
  apply to the Firebase deploy, and nothing checks a real response from it.
- **SEO output has no test.** Canonicals, structured data and the sitemap are
  checked by reading them. The `gh-pages` preview is `noindex, nofollow` on
  purpose, so its Lighthouse SEO score (66) says nothing about the real site.
- **Two pages are outside every check.** The 404 page and the `/dashboard`
  redirect are not built by Astro's page pipeline and no test loads them.

## Running everything locally

```bash
npm ci
npm run check
npm run lint
npm run format:check
npm run build        # writes dist/ and fills .cache/png
npm run qa
npm run check:downloads
npx playwright install chromium   # first time only
npm run test:e2e
npm run lighthouse
```

For the GitHub Pages build, `npm run build:pages` rewrites `dist/` for the
`/azkar-site/` sub-path before publishing.
