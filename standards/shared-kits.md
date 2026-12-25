# Shared kits

Which shared projects exist, what each owns, when an app must use them, and what copied code is due to move into one.

The three kits own their own usage docs. These standards say when to use a kit and link to its README; they do not repeat its API or setup steps.

| Kit | What it is | Canonical docs | Local copy |
| --- | --- | --- | --- |
| winui-app-kit | Shared plumbing for WinUI tray and desktop apps | [README](https://github.com/Dynamic-Solutions-Canada/winui-app-kit) | `tray-control-for-wsl/external/winui-app-kit/README.md` |
| apps-promo | The "Our other apps" catalog and page | [README](https://github.com/Dynamic-Solutions-Canada/apps-promo) | `tray-control-for-wsl/external/promo/README.md` |
| devkit | Per-checkout dev hostnames, ports and databases for web apps | README in the devkit repo | `devkit/README.md` |

The kits are themselves held to these standards (READMEs, docs, AI docs, licence).

## Rules

### KIT-1: What each kit owns

- **Status:** In force
- **Applies to:** Kit, Windows, Web
- **Reference:** each kit's README, linked above
- **Why:** A kit with a clear boundary is one an app can adopt without reading its source, and a clear boundary is what keeps app behaviour out of it.

| Kit | Owns | Does not own |
| --- | --- | --- |
| winui-app-kit | Tray icon and menu, tray flyout, window chrome and placement, the JSON settings store, start with Windows, theme switching, localization mechanism, app environment (packaged or not, version, data folders), single instance | Any app's pages, settings fields, strings, or feature behaviour |
| apps-promo | The catalog data (`ids.json`, the generated manifest and icons), `scripts/refresh-catalog.ps1`, the WinUI page and its localization, `catalog.ts` for web consumers | Where the page sits in an app (see [promo.md](promo.md)); other apps' listings |
| devkit | A hostname, port and database per checkout and worktree, the routing proxy, `devkit.config.mjs`, the `devkit` commands, development data snapshots | Production deployment (D-045 lets it supply the deploy script as a template, nothing more), CI, the app's own dev processes |

What the kits should additionally own is KIT-9 and KIT-10. The rules that depend on each kit are in [tray.md](tray.md), [ui.md](ui.md), [settings-config.md](settings-config.md), [promo.md](promo.md) and [dev-scripts.md](dev-scripts.md).

### KIT-2: WinUI apps are built on winui-app-kit

- **Status:** In force
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/` for a new app; displayswitchr commit `af41968` for migrating an existing one
- **Why:** Plumbing copied into an app duplicates what the kit already owns, and the copies are where defects such as non-atomic settings writes, a missing tray GUID, or startup that overrides the user tend to live.

- A new WinUI app starts on the kit and uses every kit type that applies to it. It does not copy the equivalent class from a sibling app.
- An existing app migrates as a planned piece of work, one app at a time. The kit's own floor is Windows 10 22H2, so an app that keeps that floor (D-018, PLAT-6 in [platform.md](platform.md)) can adopt it fully; a kit feature that needs Windows 11 checks the OS at runtime, and the kit's README names it.
- A migration keeps the app's permanent identifiers unchanged: tray GUID, mutex name, startup task id, data folder name (see TRAY-3, TRAY-9, TRAY-10 and CONF-1).
- An app may adopt the kit in parts when one part does not fit yet: an app whose tray needs several icons per host window, for example, takes the other parts first and its tray once the kit supports that.
- Web-view hosts of web products follow when they are next reworked; the host contract is D-057.

### KIT-3: WinUI apps include apps-promo

- **Status:** In force
- **Applies to:** Windows
- **Reference:** [promo.md](promo.md)
- **Why:** See PROMO-1.

Every WinUI app with a settings window includes the promo page. Path, URL, pin, placement and catalog rules are PROMO-1 to PROMO-9 and are not repeated here.

### KIT-4: Web monorepos use devkit for development

- **Status:** In force (D-007)
- **Applies to:** Web
- **Reference:** `persistent/devkit.config.mjs` for a typical app; `printstream/devkit.config.mjs` for checks, cleanup and baselines
- **Why:** Without it each checkout needs fixed ports and its own database setup, so two worktrees of one app cannot run at once.

A web monorepo gets its development hostname, ports and database from devkit, configured in `devkit.config.mjs` in the house shape. Setup and remote-development instructions are devkit's README; apps link to it and do not keep their own copy (README-4 in [readme.md](readme.md)).

### KIT-5: How shared code reaches an app

- **Status:** In force (D-005)
- **Applies to:** Windows, Web, Kit
- **Reference:** `tray-control-for-wsl/.gitmodules`; `external/promo/PromotedApps.projitems` for shared XAML; `persistent/package.json` for the devkit pin
- **Why:** One mechanism per stack means an agent or a CI job knows where shared code is and how to update it. Copying is what lets build scripts diverge.

| Stack | Mechanism |
| --- | --- |
| Windows code | A git submodule under `external/<kit>` with a project reference |
| Windows XAML, build props and packaging scripts | The same submodule: XAML through a shared-items import, `.props` and `.targets` by import, and one packaging script driven by `windows-build.json` |
| Web tooling | devkit as a git-tag-pinned npm dependency |
| Web UI components | A git-tag-pinned npm package for primitives that have reached a third copy (D-005: a new `web-app-kit` repo); the rest stay copied from printstream under the same names (KIT-10) |

- Shared build configuration arrives through three imports: the app's `Directory.Build.props`, `Directory.Build.targets` and `Directory.Packages.props` each import the matching file from the kit's `build/` folder. The kit's README documents the files and their switches; apps do not restate them.
- Shared code is never vendored by hand into an app's own source folders.
- The build tooling the Windows apps call (windows-build-tools) has a GitHub repo of its own (D-005).
- Shared agent skills and shared CI workflows are delivered separately; see [ai-docs.md](ai-docs.md) (D-029) and [ci.md](ci.md) (D-047). This repo itself reaches apps by link (D-002).

### KIT-6: Versioning and pinning

- **Status:** In force (D-005, D-140)
- **Applies to:** Kit, Windows, Web, Android
- **Reference:** devkit's `vX.Y.Z` tags and the `#vX.Y.Z` pins in its consumers' `package.json`; `scripts/check-newest-kits.mjs` for the check
- **Why:** A bare commit says nothing about what changed or whether it is safe to take, and without tags consumers drift onto different commits.

- Every kit is tagged `vX.Y.Z` with SemVer meaning: a breaking change is a major version. Tag and release-note rules are in [releases.md](releases.md).
- Consumers pin a tag. All consumers of a kit are on the same tag; a consumer that falls behind catches up in its next release at the latest.
- **A release requires the newest kits (D-140).** The first step of every app's `release` skill, or of its `deploy` skill when deploying is how it ships, runs `scripts/check-newest-kits.mjs` from this repo against the app. It compares every kit submodule, npm git pin and reusable-workflow reference with the kit's newest tag, and the release stops while any is behind. The bump is its own commit, following the kit's release notes, before the version bump.
- For a fix that cannot wait, or a new major whose edits are work of their own, the maintainer may allow the release to go out behind: `--allow-behind "<reason>"`, with the reason repeated in the release report. A check that could not run (exit code 2) is not a pass.
- The check is not part of `validate` or CI. It needs the network, and one kit release would turn every app red at once.
- A breaking kit change is made together with the consumer updates, in the same pass, as the winui-app-kit README requires.
- The commit that bumps a pin has the subject `Update <Kit name>: <what it changes for this app>` ("Update WinUI App Kit: ..."). This rule owns that wording; HYG-5 in [repo-hygiene.md](repo-hygiene.md) links here.
- Kit dependency versions (Windows App SDK, NLog, .NET SDK, Node) follow the family pins in [platform.md](platform.md), so a kit never forces an app onto a different version.

### KIT-7: The third copy moves into a kit

- **Status:** In force
- **Applies to:** all
- **Reference:** winui-app-kit's localization classes, extracted from displayswitchr's copy
- **Why:** Each copy is small and each drifts, and one fix then has to be written by hand in every copy.

The rule "when the same shape appears a third time, extract it" from the user-level agent rules (kept outside this repo) applies across repos, not only inside one:

- Before writing plumbing in an app, check the kit and then the sibling apps. If the kit has it, use it. If the kit nearly fits, improve the kit (KIT-8).
- When the same code exists in two apps, the second copy keeps the same names and shape as the first, so it can be extracted cleanly.
- When a third app needs it, it goes into the kit that owns that stack, and all three apps take it from there. The third copy is not written.
- An extraction is named for what it does, not for the app it came from.

KIT-9 and KIT-10 name the kit each piece of shared code belongs in.

### KIT-8: Kits stay domain-neutral, and fixes land in the kit

- **Status:** In force
- **Applies to:** Kit
- **Reference:** "Rules for changes" in the winui-app-kit README
- **Why:** A kit that knows about one app's settings or wording cannot be adopted by the next app without a fork.

- A kit holds no app names, settings fields, strings or feature behaviour. When an app needs different behaviour, the kit gains a general option, event or hook and the policy stays in the app.
- A bug found in kit code is fixed in the kit and taken by a pin bump. It is not patched in the app, and the submodule's working tree is not edited from inside a consuming repo without the change being committed to the kit.
- A kit's README is the canonical usage doc (README-8 in [readme.md](readme.md)). App docs and these standards link to it. Kit `AGENTS.md` files hold no host paths and no list of consumers that can go stale.

### KIT-9: Windows code due to move into a kit

- **Status:** In force (D-005)
- **Applies to:** Windows, Kit
- **Reference:** the "best copy" column
- **Why:** Code copied across apps drifts, and a defect fixed in one copy stays in the others.

| Code | Destination | Best copy | Depends on |
| --- | --- | --- | --- |
| Tray, startup, theme, settings store, window chrome, single instance, localization classes | winui-app-kit (KIT-2) | the kit | none |
| Update service (Store when packaged, GitHub releases when not) | winui-app-kit | `repilot/Repilot/Services/UpdateService.cs` | D-014 |
| Settings window shell, About page, card and page styles | winui-app-kit shared XAML | `tray-control-for-wsl/WslMonitor/` | D-019 |
| Confirm dialog helper (kit type `ConfirmDialog`) | winui-app-kit | `tray-control-for-wsl/WslMonitor/DetailsWindow.xaml.cs` | none |
| App bootstrap (two unhandled-exception handlers, restore settings, create host) and the hidden host window setup (kit types `AppBootstrap`, `HostWindow`) | winui-app-kit | `tray-control-for-wsl/WslMonitor/App.xaml.cs` | D-074 |
| Tray icon rasteriser (supersample and shrink) (kit type `TrayIconRasterizer`) | winui-app-kit | `tray-control-for-wsl/WslMonitor/Classes/TrayIconRenderer.cs` | D-071 |
| DPAPI protected store | winui-app-kit, accepting an app-supplied folder, file name and entropy (each app's values are permanent once shipped), with no logging dependency so a second process such as a shell extension can link it | `immich-drive/ImmichDrive/Services/ProtectedStore.cs` (adds `Exists`, an injectable protector, folder and error hooks, atomic save, and no delete on a failed load because two processes read the file) | D-081 |
| Settings schema versioning, backup and reset | winui-app-kit | none | D-077, D-104 |
| `NLog.config` | winui-app-kit | `winui-app-kit/build/NLog.config` | D-080 |
| Runtime CVE guard (`Directory.Build.targets`) and `global.json` | winui-app-kit | repilot's | D-053 |
| `Directory.Build.props` shared block, `.gitignore` tail, `scripts/windows-build` wrapper | winui-app-kit or the build tooling | tray-control-for-wsl's | none |
| `build-msix.ps1` | one script driven by `windows-build.json` | `winui-app-kit/build/build-msix.ps1` | D-065 |
| MSIX image generator | devkit's icon generator | none | D-069 |
| Language list (the nine locales and their aliases) and the catalog completeness check | one shared data file and one check | tray-control-for-wsl's | D-067 |
| Promo page localization adapter | apps-promo; apps keep no copy (PROMO-7) | apps-promo | none |

Kit features that block a migration are added to the kit before the migration, such as several tray icons per host window, re-pointing the Run key for portable builds, or an orderly-exit hook.

### KIT-10: Web code due to move into a kit

- **Status:** In force (D-005, D-045, D-050)
- **Applies to:** Web, Kit
- **Reference:** the "best copy" column
- **Why:** Glue that devkit could generate drifts when each consumer hand-copies it, and web UI primitives that reach a third copy need a kit to receive them.

| Code | Destination | Best copy | Depends on |
| --- | --- | --- | --- |
| `scripts/dev/run-dev.mjs`, the `compose.dev.yml` `node` service, the `dev:*` scripts | devkit, as generated templates, not a runtime dependency; printstream's runner may stay custom | `game-is-up/` | D-045 (`paseo.json` dropped by D-127) |
| `wait-for-db.mjs`, the Vite `server` block | devkit helpers | `persistent/` | D-045 |
| Test discovery script for `node --test` | devkit | devkit's `devkit-test` | D-050 |
| "Remote development with Devkit" README section and `docs/devkit-remote.md` | deleted; link to devkit's README | devkit's README | none |
| `deploy-over-ssh.mjs` | devkit, as a generated template written into `scripts/deploy/` | `persistent/scripts/deploy/deploy-over-ssh.mjs` | D-045 |
| Back-aware modal | a shared web UI package (D-005: the `web-app-kit` repo, pinned by tag) | `printstream/apps/web/src/components/BackAwareModal.tsx` | D-005, D-007 |
| Theme engine, `EmptyState`, PWA update helper | stay copied under the same names until a third copy (UI-7 to UI-10 in [ui.md](ui.md)) | printstream's | none |
| SVG-to-icon generator | devkit | game-is-up's | D-069 |

Shared web UI has a package of its own, `web-app-kit` (D-005). It does not go into devkit, which is development tooling and must not become a runtime dependency. Copied web UI primitives keep printstream's names and behaviour, and a primitive stays copied until it reaches a third copy.

### KIT-11: What is deliberately not a kit

- **Status:** In force (D-056, D-057)
- **Applies to:** Android, Web
- **Reference:** none
- **Why:** A kit has a running cost: every consumer must be updated together. It is only worth it once the third consumer exists and the consumers share a toolkit.

- **Android:** no shared UI kit until a third native app exists (D-056); the two native apps use different toolkits by design. Play release tooling in sonarbridge is the first candidate when a second app needs it.
- **Native host shells** (WebView2, Electron, Capacitor) are not merged into one codebase; the contract between host and web app is written down instead (PLAT-13 in [platform.md](platform.md), D-057).
- **Backend service skeleton:** written as a standard first and extracted when a third copy is confirmed (PLAT-15 in [platform.md](platform.md), D-082).
- **One-app code stays in the app.** Nothing moves to a kit because it might be reused.

### KIT-12: Shared code for native Linux versions

- **Status:** In force (D-150)
- **Applies to:** Linux, Kit
- **Reference:** `tray-control-for-servers/linux/kit/` and its README
- **Why:** The tray, popup placement, updates and sign-in took real desktops to get right, and that work should be done once.

What any Linux app needs from the desktop is in the Python package `linux_app_kit`. It never names or imports the app around it. It stays in `tray-control-for-servers/linux/kit/` until a second app takes it up, and then moves to a repo of its own, pinned by tag as the other kits are (KIT-6). A new native Linux version starts from it and does not write its own.
