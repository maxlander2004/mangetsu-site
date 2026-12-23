# Mangetsu landing page

A static single-page site for **Mangetsu** (満月), a free, open-source manga reader for Android
by [maxlander2004](https://github.com/maxlander2004).

## What is in this folder

- `index.html` — the whole page, with meta tags and social share tags.
- `styles.css` — design tokens, layout, animations and responsive rules.
- `main.js` — scroll reveal, count-up numbers, phone pager, card tilt, share buttons.
- `assets/` — the real Mangetsu app icon and banner from the app repository.
- `.github/workflows/pages.yml` — optional GitHub Pages deploy workflow.

No framework and no build step are needed. Vite is only used as a local dev server.

## Run it locally

```sh
bun install          # or: npm install
bun run dev          # http://localhost:3001
```

You can also serve the folder with any static server, for example:

```sh
python3 -m http.server 3001
```

## Build for production

```sh
bun run build        # writes the site to ./dist
bun run preview      # serve ./dist on http://localhost:3001
```

## Publish to GitHub Pages

Option A — deploy from a branch (simplest):

1. Push this folder to a GitHub repository.
2. In the repository, open Settings → Pages.
3. Under "Build and deployment", set Source to "Deploy from a branch".
4. Choose the `main` branch and the `/ (root)` folder, then save.
5. Wait for GitHub Pages to publish the site.

Option B — deploy with the included workflow:

1. Push this folder to a GitHub repository.
2. In the repository, open Settings → Pages.
3. Under "Build and deployment", set Source to "GitHub Actions".
4. Push to `main`. The workflow in `.github/workflows/pages.yml` builds and deploys the site.

Because `vite.config.ts` uses a relative base path, the site works both at a root domain and under a `/repo-name/` subpath.

## Self-updating release info

The download box, hero note, variant list and download buttons are filled in at
page load from the GitHub Releases API (`api.github.com/repos/.../releases/latest`).
When you publish a new Mangetsu release, the page picks up the new version, APK
sizes and download links on its own; no code edit is needed.

- The repository is set in one place: the `REPO` constant at the top of
  `main.js`. Change it there if the repository is renamed or moved.
- The last good response is cached in the visitor's browser (`localStorage`), so
  a slow or blocked API call still shows real values.
- If the API cannot be reached and there is no cache, the page keeps the static
  fallback values that were shipped with it, so it never looks broken.

## Things to replace before launch

- The contact email `hello@example.com` in `index.html` (closing section).
- The social share and Open Graph image URLs if you host the site at a final domain. The Open Graph image currently points at the banner in the Mangetsu repository.
- Add real screenshots to the "Screenshots" section. The phones there are CSS illustrations, not app screenshots.
- The stats numbers are real app facts (6 reading modes, 9 tracker and server links, 5 APK builds per release). Update them if they change.

## Facts used on the page

- App: Mangetsu (満月), free and open-source manga reader for Android.
- Repository: https://github.com/maxlander2004/Mangetsu
- License: Apache-2.0. Android 8.0 (API 26) or newer.
- Latest release used: v1.12.43 (published 2026-12-22). Arm64-v8a APK: 34.9 MB.
- Primary download link: https://github.com/maxlander2004/Mangetsu/releases/download/v1.12.43/Mangetsu-arm64-v8a-v1.12.43.apk
- All release builds and notes: https://github.com/maxlander2004/Mangetsu/releases

## Notes

- Do not push or deploy from this workspace. The site is intended to be published by the owner.
- The Mangetsu app repository is not modified by this project.
