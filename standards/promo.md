# Promo

The "Our other apps" page: which apps show it, how they include it, and how the catalog behind it is kept complete.

The page and its catalog live in the apps-promo repo, which owns its own usage docs: see [its README](https://github.com/Dynamic-Solutions-Canada/apps-promo) (local copy: `tray-control-for-wsl/external/promo/README.md`) for how to add the submodule, how `scripts/refresh-catalog.ps1` regenerates the catalog, and how web consumers read it. This file says when and where an app uses it.

## Overview

| Stack | Shows sibling apps | How |
| --- | --- | --- |
| Windows | Yes, every WinUI app (PROMO-1) | Submodule plus shared-items import; footer navigation item |
| Linux | Yes, every Linux version (PROMO-11) | Its own Qt page, fed by the catalog from the same submodule |
| Web | Optional (PROMO-8, D-075) | `catalog.ts` and the bundled manifest from the same submodule |
| Android | No (PROMO-9, D-075) | Apps are listed in the catalog only |

## Rules

### PROMO-1: Every WinUI app includes the promo page

- **Status:** In force
- **Applies to:** Windows
- **Reference:** `displayswitchr/HubDisplaySwitch/` (uses the page's own localization hook)
- **Why:** Cross-promotion only works if every app does it, and the page hides the app it is running in, so there is no reason for an app to opt out.

Any WinUI app with a settings window includes the apps-promo page, from its first release. It is not copied into the app and not reimplemented. A web-view host for a client-branded product (store-sign-controller's desktop host) is not part of the family and does not include it.

### PROMO-2: Submodule path and canonical URL

- **Status:** In force
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/.gitmodules`, `tray-control-for-wsl/WslMonitor/WslMonitor.csproj`
- **Why:** One path and one URL mean the same commands, CI steps and ignore rules work in every repo.

| Item | Value |
| --- | --- |
| Submodule path | `external/promo`, beside the app project. In a monorepo it sits inside the host app's folder (`apps/desktop/external/promo` in persistent) |
| Submodule URL | `https://github.com/Dynamic-Solutions-Canada/apps-promo.git` |
| Project wiring | One `<Import Project="..\external\promo\PromotedApps.projitems" Label="Shared" />` line in the app's `.csproj`, and nothing else |
| CI | Every checkout that builds the app fetches submodules |

The pre-rename URL (`technicallyreal-promo` under the personal account) is not used. The delivery mechanism for shared code in general is KIT-5 in [shared-kits.md](shared-kits.md).

### PROMO-3: Pin policy

- **Status:** In force (D-005, D-130)
- **Applies to:** Windows, Linux, Kit
- **Reference:** devkit's tag pins are the model (see KIT-6)
- **Why:** Installed apps fetch the live catalog when the page opens, but the catalog bundled with the app is what a first visit shows offline, or while GitHub is unreachable, so it should list every app that existed when the app shipped. Left alone, pins scatter, and a fix then exists in one app and is re-implemented in the others.

Pin policy for every kit is KIT-6 in [shared-kits.md](shared-kits.md) (tagged releases, every consumer on the same tag, the wording of the bump commit) and is not restated here. Two points are specific to apps-promo (D-130):

- Every release of an app that includes apps-promo, Windows or web, first bumps its pin to the newest apps-promo tag in the same major version, whether or not the page's code changed. A new major is taken together with the edits it requires (KIT-6).
- Every catalog change (`ids.json`, `Assets/PromotedApps/`) is released as an apps-promo patch tag once it lands, so the newest tag always carries the current catalog.

### PROMO-4: Placement in navigation

- **Status:** In force
- **Applies to:** Windows
- **Reference:** `repilot/Repilot/SettingsWindow.xaml`
- **Why:** The page should be in the same place in every app, out of the way of the app's own pages.

The page is a footer item of the settings window's `NavigationView`, directly above "About" (UI-2 in [ui.md](ui.md)): label "Our other apps", glyph E719, tag `PromotedAppsPage`, navigating to the page type the submodule provides. It is not a top-level menu item, not a tray menu item, and never opens by itself.

### PROMO-5: Every shipped app has a catalog entry

- **Status:** In force (D-014, D-075, D-152)
- **Applies to:** Windows, Linux, Web, Android (as catalog entries), Kit
- **Reference:** `ids.json` and `Assets/PromotedApps/apps.json` in apps-promo
- **Why:** An app missing from the catalog is not promoted by any of its siblings, and nobody notices because the page still looks full.

- Every app with a public listing (Microsoft Store, Google Play, or a public product site) has an entry, added when the listing goes live. Internal or client-specific apps are not listed.
- An entry has a stable `appId` that never changes when a product is renamed, and appears exactly once in `appOrder`, which is alphabetical by display name, ignoring case. A renamed product keeps its `appId` (DisplaySwitchr is still `hub-display-switch`).
- An entry opens the product's page on `https://www.dynamic-solutions.ca/`, never a store: `destination` and its one link are both that page, so the page exists before the entry does. The page offers every store and download the product has. The link is listed under the platform the product is mainly for (D-152).
- **`links` never gets a new platform name.** Installed web apps refuse the whole catalog when they meet a platform they do not know.
- The display name is the product's canonical name (D-012, see [branding.md](branding.md)).
- Icons are 256 px, supplied through `iconUrl`, not the Store's 50 px logo (D-070, see [assets.md](assets.md)).
- Adding or updating the entry and running `scripts/refresh-catalog.ps1` is a step of every release (D-063, see [releases.md](releases.md)), followed by an apps-promo patch tag (PROMO-3, D-130).

### PROMO-6: The manifest URL is a permanent identifier

- **Status:** In force
- **Applies to:** Kit, Windows, Linux
- **Reference:** `Views/PromotedAppsPage.xaml.cs` in apps-promo
- **Why:** Installed copies fetch the catalog from a fixed public URL. If that URL stops resolving, every shipped app's page silently freezes at its last cached catalog.

- The public manifest URL is recorded in the identifier registry (BRAND-10 in [branding.md](branding.md)) and is checked before any rename or transfer of the apps-promo repo. When the URL changes, the old one must keep serving the catalog for installed copies.
- At runtime the page reads only the committed public manifest and its icons, with the last successful copy cached and the bundled copy as the offline fallback. Nothing but `scripts/refresh-catalog.ps1` talks to a store backend.
- The fetch is a network call made by every app that shows the page, so each product's privacy policy names it (DOCS-8 in [docs.md](docs.md)).

### PROMO-7: Localization goes through the page's own hook

- **Status:** In force (D-101)
- **Applies to:** Windows
- **Reference:** `displayswitchr/HubDisplaySwitch/MainWindow.xaml.cs` (sets `PromoLocalization.LocaleProvider`)
- **Why:** An app that patches the page's text from outside by walking its visual tree carries a near copy of every other app's adapter, and each one breaks whenever the page changes.

A localized app sets the promo page's `LocaleProvider` once at startup, to the same language source the rest of its interface uses, and calls its refresh when the language changes. No app carries a `PromotedAppsPage.Localization.cs` adapter. An English-only app pins the provider to `en-US`, because the page otherwise follows Windows' languages and would be the only translated page in the app. The locale set is in [locales.md](locales.md), and the app descriptions in the catalog are covered by LOC-13 there.

### PROMO-8: The page matches its host

- **Status:** In force (D-019, D-075)
- **Applies to:** Kit, Windows, Linux, Web
- **Reference:** UI-3 in [ui.md](ui.md)
- **Why:** A shared page that looks different from the pages around it reads as an advert pasted into the app.

The WinUI page uses the family page standard (UI-3): the same padding, max width, card style and section headers as the host's own pages. Under D-075, a web product may show the catalog and none is required to. A web app that does builds its page from its own components and follows the "Web and Android consumers" section of the apps-promo README: bundled manifest for the first offline visit, refresh when the page opens, hide the current product by `appId`, show a platform label on every app. The web page takes the catalog from the one submodule already in the repo; it does not add a second copy.

### PROMO-9: No promo surface on Android

- **Status:** In force (D-075)
- **Applies to:** Android
- **Reference:** none
- **Why:** phonelock is a parental-control tool and sonarbridge is a single-purpose utility; a sibling-apps page fits neither and would need new UI in two toolkits.

The native Android apps do not show sibling apps. They still appear in the catalog once listed (PROMO-5), so the Windows apps and the website can show them. A Capacitor shell shows whatever its web app shows.

### PROMO-10: Apple apps do not push other platforms

- **Status:** In force (D-143)
- **Applies to:** Apple
- **Reference:** `persistent/apps/web/src/components/appPromotion.ts`
- **Why:** App Review guideline 2.3.10 objects to apps and listings that name or show other mobile platforms or app marketplaces. The rule covers Windows and Linux as well, so nobody has to judge where the line falls.

- An Apple app shows no banner, card or prompt for a product's Android, Windows or Linux version on its main screens, and leaves out controls that only work on another platform. Hiding a control never clears its saved value.
- Other platforms may still be listed on the app's own Apps page in Settings (D-143). If App Review objects, that list is removed from the Apple app.
- The family's other apps may be listed there too, under the same condition. An Apple app does not need the promo page (PROMO-1 is for Windows).
- The App Store listing, its keywords and its screenshots name no other platform.
- A privacy policy or terms page that describes the whole service may name every app.

### PROMO-11: Every Linux version has the page

- **Status:** In force (D-151)
- **Applies to:** Linux, Web (its Linux host)
- **Reference:** `tray-control-for-servers/linux/tray_control/pages/apps.py` and `linux/kit/linux_app_kit/promo.py`
- **Why:** The Linux versions belong to the same family, and a page that only Windows has is one more difference to explain (UI-16).

- A native Linux version shows "Our other apps" where Windows has it, directly above About (PROMO-4), with the same apps in the same order.
- The catalog comes from the one submodule already in the repo and is packaged with the app. The page fetches the public manifest when it opens, not before (PROMO-6), and shows the last copy when that fails.
- A button opens the app's product page, which offers its Linux download where it has one (PROMO-5).
- The Linux host of a web product shows the page its web app has (PROMO-8).
