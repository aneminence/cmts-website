# CMTS product website

Astro static multi-page site with 25 topics in Chinese and English (50 content pages), a root redirect and a recovery page. Branding uses CMTS's warm-black / champagne-gold references.

Public site: [CMTS](https://aneminence.github.io/cmts-website/). [中文](https://aneminence.github.io/cmts-website/zh/) · [English](https://aneminence.github.io/cmts-website/en/).

Interactive system architecture under Technology: [中文](https://aneminence.github.io/cmts-website/zh/technology/architecture/) · [English site](https://aneminence.github.io/cmts-website/en/technology/architecture/).

## Run

```powershell
cd cmts-website
npm install
npm run dev
```

Open http://127.0.0.1:4321/zh/ or http://127.0.0.1:4321/en/.

```powershell
npm run build
npm run check:links
npm test
npm run preview
```

The wrapper disables Astro telemetry so running the project does not require writing Astro settings outside this workspace. Do not run dev and preview on the same port concurrently.

## Organization

- src/data/site.js: page registry, bilingual copy, navigation, release links and compatibility matrix.
- src/components: homepage, detail/category content, illustrations and linked cards.
- src/layouts/Layout.astro: shared navigation, footer, language links, search and screenshot viewer.
- src/styles/tokens.css: CMTS VI warm-black, champagne-gold and warm-silver color tokens.
- src/styles/global.css: responsive visual system.
- src/lib/releases.js: public GitHub release selection and validation.
- src/components/Downloads.astro: automatic release refresh, cache and fallback UI.
- public/images: CMTS brand assets, actual Android interface captures, and visibly labeled product concepts.
- scripts/check-links.mjs: validates generated internal links, assets, anchors and language routes.
- evidence: local verification records/screenshots, excluded from version control.

Deep URLs are independent HTML pages. Search is local to the page index. The inquiry brief form only downloads a text file; it neither sends an inquiry nor creates an order. Hardware contact information and final sale specifications remain to be provided.

## Automatic software downloads

The download page checks public GitHub Releases when opened and every five minutes while visible. Publishing an uploaded Windows x64 ZIP or Android APK updates the version, date, file size, download URL and release notes without editing or rebuilding the website. Previews are included because the Windows release currently uses that channel; drafts and source-only releases are skipped. Windows prefers a portable bundle, and Android prefers a non-debug universal APK when available. Debug packages remain visibly labeled.

Results are cached in the visitor's browser for five minutes. The refresh button checks immediately. If GitHub is unreachable or rate-limited, the page retains the last known release (or the verified seed in src/data/site.js on a first visit), explains its status, and links to all releases. A SHA-256 link appears only when the selected package has a matching checksum asset. No GitHub credentials are shipped to the browser. This works with a static host such as GitHub Pages.

Browser QA uses the installed Microsoft Edge and a running local preview: npm run check:browser. Its release-change and failure scenarios use controlled API responses; scripts/verify-live-releases.mjs separately records the actual public API result. Screenshots and reports are written to evidence.

## GitHub Pages deployment

The independent repository aneminence/cmts-website publishes through .github/workflows/deploy.yml. Pushing main runs release-selection tests, builds all pages, validates local links, and deploys dist to the github-pages environment. The workflow uses GitHub's temporary deployment credentials; there are no stored hosting secrets.

Production sets SITE_URL=https://aneminence.github.io and SITE_BASE_PATH=/cmts-website/. Local development defaults to /. All navigation, images, search results, redirects and recovery links share the same base-path helper. Canonical URLs, bilingual alternates, sitemap.xml and robots.txt are generated at build time.

To check the production path locally in PowerShell:

```powershell
$env:SITE_URL='https://aneminence.github.io'
$env:SITE_BASE_PATH='/cmts-website/'
npm run build
npm run check:links
npm run preview
```

The browser deployment check accepts a site root, for example: npm run check:deployment -- https://aneminence.github.io/cmts-website/. It verifies all 50 public content URLs, key assets, language switching, search, screenshots, downloads, mobile navigation and 404 recovery. Edge must be installed; set EDGE_PATH for another supported local executable location.

Only website source and selected public assets belong in this repository. Local QA evidence, private source-document references and image-generation provenance are ignored. Hardware contact channels and final sale specifications are still pending; the website states that status explicitly.
