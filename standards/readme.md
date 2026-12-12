# README

How each repo's `README.md` is shaped. A README is the front door for users first and developers second; deep developer material lives in the docs set (see [docs.md](docs.md)).

Counts are out of the 11 end-user apps in scope (displayswitchr, tray-control-for-wsl, little-launcher, repilot, immich-drive, persistent, printstream, game-is-up, store-sign-controller, phonelock, sonarbridge) unless a rule says otherwise.

## Templates

There are three README shapes. Pick the one that matches the repo.

| Template | Use for | Reference |
| --- | --- | --- |
| Product | Any app with end users | `repilot/README.md` (short, every section present); `persistent/README.md` (several platforms and badges) |
| Add-on | A plugin or integration for another product, such as the Home Assistant integration | `printstream-home-assistant/README.md` |
| Tool | Shared kits and developer tooling: winui-app-kit, apps-promo, devkit | `tray-control-for-wsl/external/winui-app-kit/README.md`; the out-of-scope `android-vm/README.md` is also a good model |

## Rules

### README-1: Product README section order

- **Status:** Decided (D-034). Existing (about 5 of 11 follow the order; section names vary in all of them)
- **Applies to:** Windows, Web, Android
- **Reference:** `repilot/README.md`, `persistent/README.md`
- **Why:** Users scan for what it is, where to get it, and what it does, in that order. Developers know to scroll to the end.

The sections, in order:

1. **Header** (see README-2).
2. **Lead paragraph:** one short paragraph saying who it is for and what problem it solves.
3. `## Features`: bullets in the form `**Label:** sentence`.
4. `## Get it`: store badges or download links, plus requirements (minimum OS version and so on).
5. Optional product sections, such as `## How it works` or `## Languages`.
6. `## Developers`: links only (see README-4).
7. `## License` (see README-5).

Use these exact headings, so the same section can be found in every repo. Today the same content appears as "Using it", "Overview", "What the key can do", "What makes it different", and "What it does".

### README-2: Centred header

- **Status:** Decided (D-034, D-132). Existing (5 of 11: little-launcher, repilot, immich-drive, persistent, store-sign-controller); the main image (D-132) is new on 2026-12-06
- **Applies to:** Windows, Web, Android
- **Reference:** `repilot/README.md` lines 1 to 31; `displayswitchr/README.md` for the main image

A centred HTML block with: the app icon (one size, from the repo's asset folder; see [assets.md](assets.md)), `<h1>` with the product name, a one-sentence tagline, the store badges or primary call to action, the main image, and up to three supporting images. The product name (D-012) and tagline must match the store listing (see [store-listings.md](store-listings.md)).

- **Main image (D-132):** the store listing's main promotional image, the same file the listing uses, so the README and the store make the same first impression. For a Microsoft Store app it is the generated hero, the listing's first screenshot (D-123), in en-US: `store-assets/microsoft/screenshots/en-US/00-hero-dark.png` (or `store-assets/microsoft/screenshots/00-hero-dark.png` where the hero is not localized). For an Android-only app it is the Google Play feature graphic, `store-assets/play/feature-graphic.png`. An app with both uses its Microsoft Store hero. It comes straight after the badges, wider than the supporting images (about 760 px), with the same alt text the store-assets manifest gives it.
- **Supporting images:** a single row of up to three, each about 250 px wide, under the main image: screenshots, or a feature image that markets one feature (a panel with a headline beside real UI, kept beside the docs it illustrates). They don't repeat what the main image already shows, so a hero built from the tray flyout is not followed by the same flyout screenshot. Every image in the header sits in this block; a feature image is not placed further down the README on its own.
- **No store image yet:** an app without a hero or feature graphic keeps up to three screenshots in the row and gains the main image when its listing does.

### README-3: Store badges and download badges

- **Status:** Decided (D-134). Existing (4 of the 6 apps with a store listing use an official badge image: little-launcher, repilot, immich-drive, persistent; printstream uses badges but a plain header); the shared download badges and the two-row layout are new on 2026-12-06
- **Applies to:** Windows, Web, Android, Apple apps with a store listing or a direct download
- **Reference:** `persistent/README.md` (Play, Microsoft Store, Linux and web app)
- **Why:** Badges from four sources in four styles make the header look unfinished; one set, at one height, reads as one product.

- **Stores:** use the official Microsoft Store, Google Play and App Store badge images, linked to the listing. An App Store badge is added once the app is live, not before. Do not use plain text links in place of badges, and do not hardcode a release tag (as `sonarbridge/README.md` does), because it goes stale on every release.
- **Everything else:** a way to get the app that has no official badge (a Linux build, the web app, a GitHub Release) uses the shared badges in this repo's [`assets/readme-badges/`](../assets/readme-badges/): `linux.svg`, `web.svg` and `github.svg`. They copy the Microsoft Store badge's shape, so the whole set matches. Copy the file into the app's `assets/badges/` and link it by relative path (LIST-12); do not hot-link it or draw a shields.io badge. A new kind of badge is added to `scripts/readme-badges/draw.mjs` here, not drawn in one app.
- **Layout:** up to three badges sit on one row, store badges first and Android first where both exist. With four or more, the store badges take the first row and the shared badges the second. Every badge is 56 px tall except Google Play, whose image carries its own clear space and is 83 px tall so the badge itself shows at the same height. Each `<img>` has `align="middle"` so a row with Google Play stays centred. The example below has four badges, so it uses two rows.
- **Markup:** write each badge as `<a href="..."><img ...></a>` on one line. A line break inside the link renders on GitHub as an underlined space beside the badge.

```html
<p align="center">
  <a href="https://play.google.com/store/apps/details?id=..."><img src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" alt="Get <App> for Android on Google Play" height="83" align="middle"></a>
  <a href="https://apps.microsoft.com/detail/..."><img src="https://get.microsoft.com/images/en-us%20dark.svg" alt="Download <App> for Windows from the Microsoft Store" height="56" align="middle"></a>
</p>

<p align="center">
  <a href="https://github.com/<owner>/<repo>/releases/latest"><img src="assets/badges/github.svg" alt="Download <App> from GitHub" height="56" align="middle"></a>
  &nbsp;
  <a href="https://<app>.dynamic-solutions.ca"><img src="assets/badges/web.svg" alt="Open <App> in your browser" height="56" align="middle"></a>
</p>
```

### README-4: Developers section links out

- **Status:** Decided (D-035). Existing (about 4 of 11: persistent, store-sign-controller, printstream, sonarbridge)
- **Applies to:** all
- **Reference:** `store-sign-controller/README.md` `## Developers`

The Developers section is a short list of links to the developer docs (see [docs.md](docs.md)): build and run, architecture, release process. Build commands, setup, deployment, environment variables, and architecture do not live in the README. game-is-up (377 lines) is the main repo that keeps a developer manual in its README.

Tool and devkit setup is linked, not copied. Do not include a "Remote development with Devkit" section; link to devkit's README instead. The section is currently copied into every devkit adopter in three drifted versions.

### README-5: License section last

- **Status:** Decided (D-008, D-006). Existing (5 of 11 have one: little-launcher, repilot, immich-drive, persistent, printstream)
- **Applies to:** all, including add-ons and tools
- **Reference:** `repilot/README.md` `## License`

`## License` is the last section. It names the licence, links the licence file, and states the copyright holder. Nothing comes after it; little-launcher has a section after its licence today. The spelling is `License` (American), matching the file name and GitHub's licence detection; winui-app-kit's `## Licence` is the outlier.

### README-6: No changelog or feature inventory

- **Status:** Proposed
- **Applies to:** all
- **Reference:** `repilot/README.md` (538 words)

Features are a short, benefit-led list, not every option the app has. Change history belongs in release notes (see [releases.md](releases.md)). little-launcher's roughly 40-bullet Overview (2,812 words) is the counter-example. As a guide, keep a product README under about 1,000 words.

### README-7: Add-on README

- **Status:** Existing (1 of 1)
- **Applies to:** HA
- **Reference:** `printstream-home-assistant/README.md` (source: `printstream/integrations/home-assistant/README.md`)

The header is `# <Product> for <Host>`. Then: one sentence linking the parent product and website, an image showing what the user gets inside the host (not the parent product's hero), `**Label:** sentence` features, `## Requirements`, `## Installation` (store or registry first, manual second), `## Setup`, a host-specific reference section, `## Issues`, and `## License`. If the repo is generated from another repo, say where development happens and link to it.

### README-8: Tool README

- **Status:** Existing (2 of 3: winui-app-kit, devkit)
- **Applies to:** Kit
- **Reference:** `tray-control-for-wsl/external/winui-app-kit/README.md`

What it is and who uses it, how to add it to an app, the commands or API at a glance, and limits or gotchas, then `## License`. A tool README is the canonical usage doc for that tool; app READMEs link to it rather than repeating it.

### README-9: Images live in the repo's asset folder

- **Status:** Decided (D-102)
- **Applies to:** all

Where README images live is owned by ASSET-1 and ASSET-10 in [assets.md](assets.md) and is not restated here: the icon comes from `assets/generated/` and screenshots from `store-assets/web/screenshots/`, by relative path, so they render on GitHub and in clones. The README side of the rule is that every image it shows is one of those files, with an extension that matches its content; the `repilot/docs/*.png` files that are really JPEG data are the counter-example (FIX-019).

### README-10: Prose style

- **Status:** Existing (no hard-wrapping in most READMEs, displayswitchr's included since 2026-11-25; em dashes in some; recount pending)
- **Applies to:** all

README prose follows the writing section of the user-level agent rules (kept outside this repo) (no hard wrapping, no em dashes), which is not restated here. The rule exists so that README parity checks include it: little-launcher, repilot, immich-drive, persistent, game-is-up, and sonarbridge currently contain em dashes, and displayswitchr and sonarbridge are hard-wrapped.
