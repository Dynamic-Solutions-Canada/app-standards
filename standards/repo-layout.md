# Repo layout

Where things live at the top of each repo, where build output goes, and what a deliverable file is called. What git ignores is HYG-6 in [repo-hygiene.md](repo-hygiene.md). These rules name one shape per stack, so a new repo starts from it and an existing one knows what is out of place.

The trees show the canonical set. An entry marked "if any" is omitted when the repo has nothing to put there. Several entries rest on a decision owned by another topic; those are noted beside the entry.

## Rules

### LAYOUT-1: WinUI app layout

- **Status:** In force
- **Applies to:** Windows
- **Reference:** `immich-drive/` for the file set; `displayswitchr/store-assets/` for listings
- **Why:** The shared build tooling, the kit and every agent guide assume these paths. A repo that matches needs no per-repo explanation.

```text
<repo>/                         kebab-case
├── <App>/                      app project (PascalCase); see LAYOUT-2
├── <App>MSIX/                  Package.appxmanifest, Images/, packaging script
├── <Helper>/                   extra shipped projects, if any (for example RepilotKey/, ChatMixr.GameBar/, D-120)
├── tests/
│   └── <Name>/                 one folder per test harness (see testing.md)
├── linux/                      native Linux version, if any (LAYOUT-15)
├── external/
│   ├── winui-app-kit/          submodule
│   └── promo/                  submodule
├── scripts/
│   └── windows-build           wrapper for the shared build tooling, plus repo helpers
├── docs/                       developer docs (D-035); documents only, no images
├── assets/                     icon masters and cross-surface exports (D-102; see assets.md)
├── store-assets/
│   ├── microsoft/              listing text and screenshots (D-066)
│   └── web/                    README and website screenshots
├── release-notes/
│   └── <version>.md            (D-058); a localized app adds <version>.<identity>.md
├── .agents/                    agent docs (see ai-docs.md)
├── .github/
│   ├── workflows/
│   └── scripts/                helpers called only by workflows
├── AGENTS.md
├── README.md
├── LICENSE                     (D-008)
├── NOTICE                      where the licence requires one (HYG-2)
├── <App>.slnx                  (D-054)
├── Directory.Build.props       version and shared build settings
├── Directory.Build.targets     runtime guard (D-053)
├── global.json
├── windows-build.json
├── package.json                script entry points only; no dependencies
├── .editorconfig
├── .gitattributes
├── .gitignore
└── .gitmodules
```

Local only, never tracked: `.artifacts/`, `.windows-build/`, `bin/` and `obj/` under each project.

A WinUI app inside a web monorepo (persistent) keeps this same set under `apps/desktop/`, with `windows-build.json` and `scripts/windows-build` at the monorepo root.

### LAYOUT-2: Folders inside the WinUI app project

- **Status:** In force
- **Applies to:** Windows
- **Reference:** `little-launcher/LittleLauncher/`
- **Why:** The same class is in the same folder in every app, so a fix found in one app can be found in the next.

| Folder | Holds |
| --- | --- |
| `Classes/` | Plain helper and policy classes with no UI |
| `Models/` | Data shapes |
| `ViewModels/` | View models, including `UserSettings` |
| `Pages/` | Settings and content pages |
| `Windows/` | Secondary windows; `MainWindow` and `SettingsWindow` stay at the project root |
| `Controls/` | Reusable controls, if any |
| `Services/` | Long-lived services (update, tray, startup) |
| `Resources/` | Styles, icons and other embedded resources |
| `Localization/` | String catalogs; the folder and file form are set by D-067 (see [locales.md](locales.md)) |

`NLog.config` and `app.manifest` sit at the project root. Do not add a `Helpers/` folder; that code belongs in `Classes/`. Code that winui-app-kit already provides is not copied into these folders (see [shared-kits.md](shared-kits.md)).

### LAYOUT-3: Node monorepo layout

- **Status:** In force
- **Applies to:** Web
- **Reference:** `persistent/` for the layout; `printstream/scripts/ci/` for CI helpers
- **Why:** The web products share one skeleton. Keeping it identical is what makes devkit, the compose files and any future shared web package fit all of them.

```text
<repo>/
├── apps/
│   ├── api/                    Express API; src/server.ts (entry), src/app.ts, src/lib/, src/routes/
│   ├── web/                    Vite and React; src/pages/, src/components/, src/lib/
│   ├── mobile/                 Capacitor shell, if any (Android and iOS)
│   ├── desktop/                Windows host, if any (LAYOUT-1 shape inside)
│   └── electron-desktop/       Electron host for Linux and macOS, if any
├── packages/
│   └── shared/                 contracts shared by api and web
├── integrations/               add-ons published elsewhere, if any (see LAYOUT-5)
├── scripts/
│   ├── dev/                    local development and test runners
│   ├── deploy/                 deployment
│   └── ci/                     helpers called by workflows and the gate
├── docker/                     Dockerfiles other than the production one
├── docs/
├── assets/                     icon masters and cross-surface exports (D-102; see assets.md)
├── store-assets/
│   └── <store>/                one listing home per product (D-066)
├── release-notes/              or the changelog JSON the app displays (D-058)
├── .agents/
├── .github/workflows/
├── AGENTS.md
├── README.md
├── LICENSE                     (D-008)
├── ARCHITECTURE.md, GLOSSARY.md   where they exist (D-035)
├── package.json, package-lock.json
├── .nvmrc, .npmrc
├── tsconfig.base.json
├── eslint.config.mjs, .prettierrc.json
├── devkit.config.mjs
├── Dockerfile
├── compose.dev.yml             and the production compose file (D-079)
├── .env.example                (D-078), plus `.env.<role>.example` per role (server, dev, bridge)
├── *.example.yml, *.conf.example   self-hosted products' documented example configs (compose, nginx, prometheus)
├── tsconfig.test.json          where tests need their own compiler settings
├── .vscode/extensions.json, settings.json   shared editor recommendations, if any
├── .dockerignore
├── .editorconfig, .gitattributes, .gitignore
```

Local only, never tracked: `node_modules/`, `dist/`, `.artifacts/`, `.secrets/`, `.backups/`, `tmp/`, `.env`.

A product that ships demo content its app serves (printstream's `data/demo-library/`) may keep it tracked under `data/`; a demo file over the 5 MB pre-commit limit is listed with `--allow-large` in the hook, with a comment saying why it is tracked.

Tests sit beside the code they test as `*.test.ts`. The npm workspace list names `apps/api`, `apps/web` and `packages/*` explicitly, so native shells are not installed as workspaces by accident. Compose and env file names are in [settings-config.md](settings-config.md).

### LAYOUT-4: Android repo layout

- **Status:** In force (D-094)
- **Applies to:** Android (native apps; Capacitor shells follow LAYOUT-3)
- **Reference:** `sonarbridge/`
- **Why:** Nesting the Gradle project leaves the repo root for the things every repo has (docs, scripts, listings), and keeps room for a companion such as firmware or a server.

```text
<repo>/
├── android/                    Gradle project root
│   ├── app/                    or one folder per app module
│   ├── gradle/                 wrapper and version catalog (D-055)
│   ├── gradlew
│   ├── settings.gradle.kts
│   ├── build.gradle.kts
│   └── gradle.properties
├── <companion>/                non-Android parts, if any (firmware, server)
├── scripts/                    build, release and device helpers
├── docs/
├── assets/                     icon masters and cross-surface exports (D-102; see assets.md)
├── store-assets/
│   └── play/                   listing source (D-066); a fastlane tree is generated from it
├── release-notes/              (D-058)
├── .agents/
├── .github/workflows/
├── AGENTS.md
├── README.md
├── LICENSE                     (D-008)
├── package.json                script entry points only (D-044)
├── .editorconfig, .gitattributes, .gitignore
```

Local only, never tracked: Gradle `build/` and `.gradle/` folders, `.kotlin/`, `local.properties`, `.artifacts/`, `.secrets/`, release keystores.

### LAYOUT-5: Home Assistant integration layout

- **Status:** In force (D-015)
- **Applies to:** HA
- **Reference:** `printstream-home-assistant/`; source at `printstream/integrations/home-assistant/`
- **Why:** HACS and hassfest require this shape, and the public repo is generated, so the layout is fixed in the source folder.

```text
<repo>/                         generated; do not edit here
├── custom_components/
│   └── <domain>/               manifest.json, the integration code, translations/, brand/
├── .github/workflows/          validate.yml, release.yml
├── hacs.json
├── README.md
├── LICENSE
└── NOTICE
```

The source of truth is a folder in the parent product (`integrations/home-assistant/` in printstream), which also holds what is not exported: `card-source/` and `tests/`. Changes are made there and reach the public repo through the export script.

### LAYOUT-6: Shared kit layout

- **Status:** In force
- **Applies to:** Kit
- **Reference:** `tray-control-for-wsl/external/winui-app-kit/`
- **Why:** A kit is read from inside other repos as a submodule or package, so it must be small, flat and free of anything a consumer has to skip over.

```text
<repo>/
├── <Project>/  or  src/        one source folder
├── Xaml/                       shared-items XAML, if the kit ships any (beside, not inside, the library)
├── build/                      imported .props, .targets and shared files, if any
├── tests/                      harnesses, if any
├── scripts/                    if any (winui-app-kit: dotnet, run-tests, windows-build, check-gitignore, check-localization.py)
├── release-notes/              one file per version (REL-6)
├── .agents/, .claude/skills    agent guides and skills (AI-6 to AI-8)
├── .github/                    workflows, SECURITY.md, issue template
├── README.md                   the kit's usage doc (see readme.md)
├── AGENTS.md
├── LICENSE                     (D-008)
├── .editorconfig, .gitattributes, .gitignore
```

A kit has no committed build output (LAYOUT-13) and no consumer-specific paths. XAML that apps compile through a shared-items import sits in its own folder outside the library project, because the library would otherwise compile it too and produce conflicting resources (winui-app-kit's `Xaml/`, the same mechanism apps-promo uses).

### LAYOUT-7: Submodules live under `external/`

- **Status:** In force
- **Applies to:** Windows, Linux, Web
- **Reference:** `tray-control-for-wsl/.gitmodules`
- **Why:** One folder name tells people and tools which code is not owned by this repo.

Submodules are checked out at `external/<name>` beside the project that uses them: `external/promo`, `external/winui-app-kit`, and optionally `external/standards`. The folder name is the short name, not the repo name. `.gitmodules` uses the current organisation URL. How kits are versioned and pinned is in [shared-kits.md](shared-kits.md).

Nothing initialises submodules in a new clone or worktree automatically (devkit's deploy does it on the server only). A repo with submodules says in its developer guide to clone with `--recurse-submodules` or run `git submodule update --init` afterwards, and that a new worktree needs the same before a build (reference: `immich-drive/docs/development.md`). Before removing such a worktree, run `git submodule deinit --all --force` in it; `git worktree remove` refuses a worktree that still has initialised submodules.

### LAYOUT-8: `scripts/` holds the repo's scripts, and only that

- **Status:** In force
- **Applies to:** all
- **Reference:** `printstream/scripts/` (split by purpose); `winui-app-kit/scripts/` (small repo)
- **Why:** Without a fixed meaning, the same word can mean one wrapper, a tree of scripts or a set of release helpers; a fixed meaning tells an agent where to look and where to add.

- Scripts that people or `package.json` run live under `scripts/`. A repo with more than a handful splits them into `scripts/dev/`, `scripts/deploy/` and `scripts/ci/`.
- Helpers called only by a workflow live in `.github/scripts/`.
- The MSIX packaging script comes from winui-app-kit and the image generator from devkit (D-005, D-069); `<App>MSIX/` keeps no copy of either.
- No script sits at the repo root, and the folder is not called `tools/`.
- A script's tests sit beside it (`x.test.mjs`).

Script names and what each must do are in [dev-scripts.md](dev-scripts.md).

### LAYOUT-9: The repo root is a closed set

- **Status:** In force
- **Applies to:** all
- **Reference:** `tray-control-for-wsl/` (a minimal Windows app root)
- **Why:** The root is the first thing read. Leftovers there are copied into the next repo.

The root holds only what its stack's tree lists. Retired code is deleted, not kept in a `legacy/` folder; git history keeps it. Scratch output, logs and one-off captures go under `.artifacts/` or `tmp/`, never in a named root file. Documents other than `README.md`, `AGENTS.md`, the licence and the files D-035 allows live under `docs/` (see [docs.md](docs.md)).

### LAYOUT-10: Build output goes under a git-ignored root `.artifacts/`

- **Status:** In force (D-040)
- **Applies to:** all repos that build something a person picks up
- **Reference:** `displayswitchr/.gitignore` and its `.artifacts/windows-build/`; `little-launcher/linux/packaging/build.py` (Linux output under `.artifacts/`)
- **Why:** One folder means one ignore rule, one place to look for the last build, and one place to clean.

Build output goes to `.artifacts/` at the repo root everywhere, including monorepos, with fixed subfolders:

| Path | Holds |
| --- | --- |
| `.artifacts/windows-build/<utc>-<id>/` | One folder per run of the Windows build tooling: `artifacts/`, `build.log`, `result.json` |
| `.artifacts/packages/<version>/` | Final, named deliverables for any platform (LAYOUT-12) |
| `.artifacts/packages/<product>/` | Deliverables that are content-addressed (a source fingerprint) or that a tool keeps as a multi-version tree (electron-builder), instead of per version |
| `.artifacts/work/<product>/` | Scratch a packaging step needs outside the tool's own build folder, deleted freely |
| `.artifacts/evidence/<topic>/` | Screenshots, verification output and other proof kept for review |

Intermediate output stays where the tool puts it and stays ignored: `bin/` and `obj/`, `dist/`, Gradle `build/`. A packaging step copies the finished, named file into `.artifacts/packages/`; nothing is written beside the sources.

### LAYOUT-11: Old build output is pruned automatically

- **Status:** In force (D-040)
- **Applies to:** Windows; any other repo that writes per-run folders
- **Reference:** none
- **Why:** Runs are kept on purpose for review and reinstalling, but without a limit the folder only grows.

The build tooling keeps the last N runs per repo (10 is suggested) plus any run that was installed or released, deletes the rest at the start of the next run, and has a flag to keep a run. `.artifacts/packages/` keeps released versions; `.artifacts/evidence/` is cleared by hand. Pruning lives in the shared tooling, not in each repo.

### LAYOUT-12: Deliverable file names and formats

- **Status:** In force (D-041)
- **Applies to:** all repos that publish a file
- **Reference:** `little-launcher/linux/packaging/build.py`
- **Why:** A file named without a fixed pattern, or without its version, cannot be identified once downloaded.

The pattern is `<Product>-<version>-<platform>-<arch>[-<channel>].<ext>`:

| Part | Values |
| --- | --- |
| Product | PascalCase, no dots or spaces (`LittleLauncher`, `Persistent`) |
| Version | Three-part for releases; four-part only for dev MSIX builds |
| Platform | `windows`, `linux`, `android` |
| Arch | `x64`, `arm64`; omitted where the file is not architecture-specific |
| Channel | Only where one platform has two builds: `store`, `portable`, `play` |

Examples: `LittleLauncher-1.43.0-windows-x64-portable.zip`, `Persistent-0.30.1-android-play.apk`.

| Platform | Format |
| --- | --- |
| Windows | `.msix` per architecture; `.msixbundle` inside `.msixupload` for the Store; `.zip` for a portable build |
| Linux | `.AppImage` with an update manifest |
| Android | `.aab` to Play; `.apk` for direct download |
| Any release with downloadable files | One `SHA256SUMS` file |

An existing asset that an installed updater fetches by name keeps that name; a rename attaches both names for one release. Which files a release attaches is in [releases.md](releases.md) and [distribution.md](distribution.md).

A package that is only uploaded to a store and never offered for download, such as the Mac App Store `.pkg`, is outside this pattern.

### LAYOUT-13: No build output is committed

- **Status:** In force (D-042)
- **Applies to:** all
- **Reference:** `winui-app-kit` (none tracked)
- **Why:** A committed binary goes stale silently and cannot be matched to the source that built it.

A firmware image (sonarbridge's) is published as a GitHub Release asset, not committed, which gives it a versioned release path. devkit's `.vsix` is the one exception (D-042, amended 2026-11-18): consumers install devkit from a git tag with no build step and load the file from the installed package, so it stays tracked, and CI fails when a rebuild from source differs from it. Generated files that a platform needs in the tree (MSIX image sets, the HA card bundle) are a separate case covered by ASSET-4 in [assets.md](assets.md) (D-069). This rule owns the no-committed-output point; HYG-12 in [repo-hygiene.md](repo-hygiene.md) and DIST-5 in [distribution.md](distribution.md) link here.

### LAYOUT-14: What every repo git-ignores

- **Status:** Retired. Merged into HYG-6 in [repo-hygiene.md](repo-hygiene.md), which owns the `.gitignore` file, the shared block every repo carries, and the order of its parts.

### LAYOUT-15: A native Linux version lives in `linux/`

- **Status:** In force (D-150)
- **Applies to:** Linux
- **Reference:** `tray-control-for-servers/linux/`
- **Why:** The two versions are one product. In one repo a change to shared logic, wording or a data format reaches both, and neither can fall behind unnoticed.

A native Linux version (PLAT-17) sits in `linux/` at the root of the product's repo, not in a repo of its own:

```text
linux/
├── AGENTS.md            what differs from the root instructions
├── pyproject.toml       format and lint settings (STYLE-9)
├── <app>/               the interface (snake_case Python package)
├── kit/                 what any Linux app needs, free of the app (KIT-12)
├── core/                the shared C# built for Linux, where the app has one (PLAT-17)
├── packaging/           container image, version locks, AppImage steps, licence texts
└── tests/
```

- It shares the product's version source and its `v*` tag, so it is not a lane of its own (REL-3). The Linux host of a web product keeps its `linux-v` lane.
- Catalogs, icon masters and settings formats are shared with the Windows version, not copied.
- `docs/linux.md` holds what users get on each desktop, the limits, the data locations and every deliberate difference from Windows.
