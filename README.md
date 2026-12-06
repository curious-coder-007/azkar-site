# Azkar - أذكار

🌎 Landing Page for Azkar App => https://azkar-site.web.app

![image](https://github.com/AbdelrahmanBayoumi/azkar-site/assets/48678280/5f7b7a1b-86bf-496a-8e6b-f3c2566ac51a)

## Development

The site is built with [Astro](https://astro.build) (static output).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # output in dist/
```

- `src/pages`: one file per page, same URLs as before
- `src/layouts`, `src/components`: shared head, navbar and footer
- `public`: static files copied as-is (CSS, JS, fonts, images)

Design images get AVIF and WebP copies at build time (`scripts/optimize-images.mjs`, git-ignored). The first build takes a few minutes, later ones reuse the files.

`npm run build:pages` builds for the `/azkar-site/` sub-path (GitHub Pages) by rewriting root-absolute URLs in `dist/` (`scripts/rebase-dist.mjs`). The `GitHub Pages` workflow runs it manually.

Deploys to Firebase Hosting from `dist/` through GitHub Actions.

## Download

You can download Azkar from the following links:

- **64-bit Windows:** https://github.com/AbdelrahmanBayoumi/Azkar-App/releases/latest/download/Azkar_windows-x64.exe
- **32-bit Windows:** https://github.com/AbdelrahmanBayoumi/Azkar-App/releases/latest/download/Azkar_windows-x32.exe
- **Portable Jar (No JRE):** https://github.com/AbdelrahmanBayoumi/Azkar-App/releases/latest/download/PortableJar_No-JRE.zip

## Contact

If you have any questions or feedback, please contact us at:

- **Email:** azkar.application@gmail.com
- **Facebook:** https://www.facebook.com/azkar.application

## License

The site's source code is released under the [MIT License](LICENSE).

The design artwork and the images on the site (`public/design/`, `public/assets/images/`) are dedicated
to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Use them
however you like, commercially or not, with no attribution and no conditions.

The logos, app icons and audio content are not covered by either license and remain the property of
Abdelrahman Bayoumi.

## Credits

- **Author:** Abdelrahman Bayoumi
- **Website:** https://abdelrahmanbayoumi.github.io
