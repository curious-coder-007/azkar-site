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

The designs and images (`public/design/`, `public/assets/images/`) are licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You are free to use and adapt
them, including commercially, as long as you credit Abdelrahman Bayoumi and link back to
this repository.

## Credits

- **Author:** Abdelrahman Bayoumi
- **Website:** https://abdelrahmanbayoumi.github.io
