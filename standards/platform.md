# Platform baselines

Which SDKs, runtimes, operating system versions and framework generations the apps build on, and where each is pinned. Shared code (winui-app-kit, devkit, any shared web package) can only target one baseline, and a security bump that has to be repeated by hand in each repo gets missed in some.

**This file states pin policy, not versions.** The table says where each baseline is pinned and which rule sets it; it lists no versions to install. The dependency-version rule in the user-level agent rules (kept outside this repo) applies: check the registry before adding or moving a version, and never take one from memory or from this table.

## Where each baseline is pinned

| Stack | Item | Pinned in | Rule |
| --- | --- | --- | --- |
| Windows | .NET SDK | `global.json` | PLAT-2 |
| Windows | Target framework | app csproj | PLAT-4 |
| Windows | Windows App SDK | app csproj | PLAT-5 |
| Windows | Minimum Windows build | `Package.appxmanifest` | PLAT-6 |
| Windows | Solution format | repo root | PLAT-7 |
| Web | Node | `.nvmrc`, `engines` | PLAT-8 |
| Web | npm | `packageManager` | PLAT-8 |
| Web | TypeScript | `package.json` | PLAT-9 |
| Web | React | `apps/web/package.json` | PLAT-9 |
| Web | Prisma | `apps/api/package.json` | PLAT-9 |
| Web | zod | `packages/shared/package.json` | PLAT-9 |
| Web | Express | `apps/api/package.json` | PLAT-9 |
| Web | Vite | `apps/web/package.json` | PLAT-9 |
| Web | Dev database | `devkit.config.mjs` | [shared-kits.md](shared-kits.md) |
| Android | JDK | Gradle `compileOptions`, build container | PLAT-11 |
| Android | Gradle | wrapper | PLAT-12 |
| Android | Android Gradle Plugin | root build script | PLAT-12 |
| Android | `minSdk` | app build script | PLAT-11 |
| Android | `targetSdk` | app build script | PLAT-11 |
| Android | `compileSdk` | app build script | PLAT-11 |
| Apple | Minimum macOS | `build.mac.minimumSystemVersion` in the Electron host's `package.json` | PLAT-16 |
| Apple | Minimum iOS and iPadOS | Xcode project `IPHONEOS_DEPLOYMENT_TARGET` | PLAT-16 |
| HA | Minimum Home Assistant | `hacs.json` | PLAT-14 |

## Rules

### PLAT-1: Every toolchain version is pinned in one file that tools read

- **Status:** In force (D-095)
- **Applies to:** all
- **Reference:** `repilot/global.json`, `game-is-up/package.json` with `.nvmrc`, `sonarbridge/android/gradle/wrapper/`
- **Why:** A version that lives in a README, a workflow file or someone's machine is a version each of them can get wrong separately.

| Tool | The pin | Read by |
| --- | --- | --- |
| .NET SDK | `global.json` | `dotnet`, CI (`global-json-file`) |
| Node and npm | `.nvmrc`, exact `engines`, `packageManager`, `.npmrc` `engine-strict=true` | nvm, npm, devkit, CI (`node-version-file`) |
| Gradle | the committed wrapper | `gradlew`, CI |
| NuGet and npm packages | the csproj or shared props; `package.json` and the lockfile | the build |

CI, Dockerfiles, docs and scripts read the pin; they do not repeat the number. Where a tool cannot read the file (a Dockerfile base image), a comment names the file it must match. How workflows read pins is in [ci.md](ci.md).

Moving a pin is its own change, made in every repo of the stack in one pass, and not mixed into feature work. A pin held back on purpose has a comment or doc line naming the reason, as `sonarbridge/AGENTS.md` does for its Android levels.

Each stack's pins are reviewed once a quarter and moved together (D-095). A security release does not wait for that pass; its deadline is SEC-12 in [security.md](security.md) (D-107).

### PLAT-2: One .NET SDK pin

- **Status:** In force (D-053)
- **Applies to:** Windows, Linux, Kit (winui-app-kit)
- **Reference:** `repilot/global.json`
- **Why:** A second SDK band in the family can predate the runtime fix that PLAT-3 requires.

Every Windows-building repo and winui-app-kit has a `global.json` with the same SDK version, `rollForward: latestFeature` and `allowPrerelease: false`. The version is the one repilot pins. In a monorepo the file sits with the desktop solution (`persistent/apps/desktop/global.json`).

### PLAT-3: Runtime security guard

- **Status:** In force (D-053)
- **Applies to:** Windows
- **Reference:** `repilot/Directory.Build.targets`
- **Why:** The apps ship self-contained, so the .NET runtime inside the package is the app's responsibility. A build on an old runtime ships a known vulnerability without any warning.

A `Directory.Build.targets` check fails the build when the runtime pack that was actually resolved is older than the current security floor. The implementation is repilot's, which checks the resolved runtime pack and not just the intent, shipped once from winui-app-kit so the floor is raised in one place (D-005). Until the kit ships it, a repo copies repilot's file unchanged.

### PLAT-4: Target framework and project baseline

- **Status:** In force
- **Applies to:** Windows, Kit (winui-app-kit)
- **Reference:** `tray-control-for-wsl/WslMonitor/WslMonitor.csproj`
- **Why:** The kit compiles into each app, so the app and the kit must agree on framework, platforms and packaging model.

The app project targets `net10.0-windows10.0.22000.0`, builds for `x64` and `ARM64` with matching runtime identifiers, and sets `WindowsPackageType` to `None`; packaging is done by the script in the `<App>MSIX` folder (see [repo-layout.md](repo-layout.md)), which publishes the app self-contained. The platform auto-detect block in `Directory.Build.props` is kept as in the kit's copy. Language and nullable settings are in [code-style.md](code-style.md). The version number's home is in [releases.md](releases.md).

Exception: an Xbox Game Bar widget is a UWP companion project in the same package, with a UWP target framework and no Windows App SDK (D-120).

### PLAT-5: One Windows App SDK version, and shared package versions in one place

- **Status:** In force (D-096)
- **Applies to:** Windows, Kit (winui-app-kit)
- **Reference:** `tray-control-for-wsl/external/winui-app-kit/WinUIAppKit/WinUIAppKit.csproj`
- **Why:** A version pasted into each csproj agrees only until one copy is moved alone, and then the copies drift.

Every WinUI project in the family uses the Windows App SDK version that winui-app-kit uses; an app does not move ahead of the kit. The packages the family shares (Windows App SDK, NLog, CommunityToolkit.Mvvm) get their version from one shared file, not from each csproj. That file is central package management (`Directory.Packages.props`), with the shared versions imported from the kit, which is where D-005 puts shared build props (D-096).

A project that has the `Microsoft.WindowsDesktop.App` framework reference (every app and the kit) must not also reference the `System.Security.Cryptography.ProtectedData` package: under warnings-as-errors .NET 10 fails the restore with NU1510. The package's shared version is only for test harnesses and helper processes without that framework.

Exception: a Game Bar widget's UWP project takes no Windows App SDK (D-120); its own packages are still pinned in the central file.

Taking the kit's central versions moves an app to the kit's package versions.

A project that needs a newer major than the kit says why in a comment, and the kit is moved as its own change.

### PLAT-6: Minimum Windows version

- **Status:** In force (D-018)
- **Applies to:** Windows, Kit (winui-app-kit)
- **Reference:** `repilot/RepilotMSIX/Package.appxmanifest`
- **Why:** A floor nobody tests on is a support liability on a paid app, and a floor that the README, website and manifest state differently misleads users.

The floor is Windows 11 build 22000 for every app, with one decided exception: immich-drive, displayswitchr and chatmixr (D-018 amendment, 2026-11-22). The exception floor is Windows 10 22H2 with the October 2024 update or later, declared as `MinVersion="10.0.19045.5011"`. Since .NET 9 apps opt into CET shadow stacks, and unpatched Windows 10 kills every .NET 9 or later app at startup; the four-part MinVersion makes Windows refuse the install with an update prompt instead (D-018, decided 2026-11-17). Do not set `CETCompat` to false to reach older builds. winui-app-kit's floor is Windows 10 22H2 so that every app, immich-drive included, can use it. `Package.appxmanifest` is the source of truth; the README, the store listing and the website repeat what it says (see [readme.md](readme.md) and [store-listings.md](store-listings.md)).

The exception has two conditions. Every release of those apps is tested on Windows 10 before it ships, which is accepted (TEST-9 in [testing.md](testing.md)). And any winui-app-kit feature that needs Windows 11 checks the OS version at runtime and degrades on Windows 10; the kit's README names such features, and the kit is tested on Windows 10 22H2. A project with a Windows 10 floor cannot rely on the platform-compatibility analyzer (CA1416) to find Windows 11 calls: the Windows SDK reference assemblies carry version attributes only up to build 19041, and Win32 calls carry none, so an unguarded Windows 11 call compiles without a warning (verified in winui-app-kit, 2026-11-16). Instead, every helper that needs Windows 11 is marked `[SupportedOSPlatform("windows10.0.22000")]` and called only behind `OperatingSystem.IsWindowsVersionAtLeast(10, 0, 22000)`; an unguarded call to a marked helper is then error CA1416 in Release. A change that adds a Windows API call is checked by hand for its minimum version. Reference: winui-app-kit's `AGENTS.md` and its README table of features that degrade on Windows 10.

No other app takes a lower floor without a new decision.

### PLAT-7: Solutions are `.slnx`

- **Status:** In force (D-054)
- **Applies to:** Windows
- **Reference:** `repilot/Repilot.slnx`
- **Why:** It merges cleanly because it has no generated identifiers.

One `<App>.slnx` at the repo root (or beside the desktop projects in a monorepo) lists the app, helper and test projects. No `.sln` or `.wapproj` is kept alongside it.

### PLAT-8: Node is pinned exactly, in four places that agree

- **Status:** In force (D-007)
- **Applies to:** Web, Kit (devkit)
- **Reference:** `game-is-up/package.json`, `game-is-up/.nvmrc`, `game-is-up/.npmrc`
- **Why:** An exact pin enforced by npm stops "works on my Node" before install, and devkit keys its install cache on these files.

A Node repo has `.nvmrc` with an exact version, `engines.node` and `engines.npm` with the same exact values, a `packageManager` field, and `.npmrc` with `engine-strict=true`. A range in `engines` is not a pin.

The fleet version is store-sign-controller's generation (D-007), and it is the target for every web repo and devkit. printstream may stay on its own pin while its documented runtime-parity reason holds.

The fleet is on the Node 24 LTS line (D-007). A repo switches with `nvm install` from its `.nvmrc`; the pin moves under the upgrade cadence (D-095), in every Node repo together.

### PLAT-9: One web library generation

- **Status:** In force (D-007)
- **Applies to:** Web
- **Reference:** `store-sign-controller/package.json` (the target)
- **Why:** The web products share one skeleton (Express, Prisma, zod contracts, Vite, React). Code and fixes move between them only while the majors match.

All web monorepos are on the same major version of TypeScript, React, Prisma, zod, Express and Vite. D-007 takes store-sign-controller's majors as the target, so its `package.json` is the record of the target versions. A repo moves one library major at a time, as its own change.

Running the native TypeScript compiler beside the standard one (printstream, game-is-up) is allowed as a speed measure; the version that `typecheck` gates on is the target one.

### PLAT-10: Dependency versions are exact

- **Status:** In force (D-037)
- **Applies to:** Web, Kit (devkit); already the practice on Windows
- **Reference:** `store-sign-controller/package.json`
- **Why:** With exact pins a diff shows precisely what changed, and two repos on "the same" range cannot quietly resolve to different versions.

`package.json` lists exact versions with no `^` or `~`, the lockfile is committed, and updates arrive as grouped Dependabot pull requests (HYG-8 in [repo-hygiene.md](repo-hygiene.md)). A version held below the latest has a comment naming the constraint, as the dependency rule in the user-level agent rules requires. Android dependencies follow PLAT-12.

npm 11 runs a dependency's install scripts only when the root `package.json` approves them in `allowScripts`. Unapproved scripts are skipped with a warning, so a fresh `npm ci` can silently miss Prisma's engines or esbuild's binary. Each repo approves the exact versions that need their scripts with `npm install-scripts approve <name>@<version>`, and denies the ones that set things up some other way (lefthook, whose hooks `dev:postprepare` installs). The keys are version-specific, so a bump of an approved package re-approves it in the same commit. Reference: `game-is-up/package.json`.

A git dependency (devkit, web-app-kit) is different: npm runs its `prepare` while fetching it, before `allowScripts` is consulted, so the key only silences a warning, and only a git-form key matches. Approve it unpinned with `npm install-scripts approve --no-allow-scripts-pin <name>`, which writes `"github:<owner>/<repo>": true` and stays valid across tag bumps; the tag and the lockfile commit pin the code. Never install with `--ignore-scripts`, which skips the build (npm 11.19.1, verified 2026-11-19 by web-app-kit).

In a workspace monorepo, a package that a workspace moves to a new major while a tool still pulls in the old major (Prisma Studio with React, the Discord SDK with zod) is also declared at the new exact version in the root `package.json`, so npm hoists the new major and nests the old one under its consumer. Otherwise the root keeps the old major, a runtime image that copies only the root `node_modules` runs it, and a web bundle can carry two Reacts. After an upgrade, check that exactly one copy of the new major is installed, both locally and in the image.

### PLAT-11: Android SDK levels and JDK

- **Status:** In force
- **Applies to:** Android, and Capacitor shells
- **Reference:** `sonarbridge/android/app/build.gradle.kts`
- **Why:** Play enforces a target level on a schedule, so the level is a deadline and must be visible. The minimum level decides who can install the app, so it is a product choice and must be written down.

- **JDK:** one version for `sourceCompatibility`, `targetCompatibility`, the Kotlin JVM target and the build container image. All four agree.
- **`targetSdk`:** the level Play currently requires for updates, the same in every app. Raising it is its own change, with the behaviour changes of the new level reviewed.
- **`compileSdk`:** equal to or above `targetSdk`.
- **`minSdk`:** chosen per app from what the app needs, and stated with its reason in the README's requirements and in `AGENTS.md`. It is not raised without the maintainer's decision, because raising it strands installed users.
- A level held back on purpose is documented where the build file sets it, as sonarbridge does for its build-tools and API 37 holds.

Android application ids are BRAND-7 in [branding.md](branding.md) (D-011).

### PLAT-12: Gradle conventions

- **Status:** In force (D-055)
- **Applies to:** Android
- **Reference:** `sonarbridge/android/` (wrapper, Kotlin DSL, build container); `phonelock/android/companion/build.gradle.kts` (each third-party dependency carries an "approved:" comment with the reason)
- **Why:** A build that needs a particular Gradle in a home directory cannot run in CI or a container.

For new work and for phonelock:

- The Gradle wrapper is committed, and every build goes through `gradlew`. No script names a host Gradle install.
- Build scripts are Kotlin DSL (`*.gradle.kts`).
- Plugin and library versions live in a version catalog (`gradle/libs.versions.toml`), not inline.
- Each third-party dependency has a comment saying why it was approved.
- Builds run in the repo's build container, in line with the Docker and memory-limit sections of the user-level agent rules.

sonarbridge keeps its documented Android Gradle Plugin and Kotlin holds; "latest everywhere" is not the rule.

### PLAT-13: One host technology per platform for web products

- **Status:** In force (D-057)
- **Applies to:** Web products with native shells, Android, Apple; Windows for the WebView2 hosts
- **Reference:** `persistent/apps/desktop/` (WinUI with WebView2), `persistent/apps/electron-desktop/` (Electron, Linux and macOS), `persistent/apps/mobile/` (Capacitor)
- **Why:** Version skew between a host and the page it loads is where users break, so each platform has one host technology and the contract between host and page is written down.

| Platform | Host |
| --- | --- |
| Windows | WinUI with WebView2 |
| Linux | Electron |
| macOS | Electron, the same host as Linux behind a platform seam, sandboxed for the Mac App Store (D-142) |
| Android and iOS | Capacitor |

A new host shell uses the technology in the table. D-057 leaves the existing host code as it is and writes down the host bridge contract (settings, notifications, updates, version negotiation); that contract is written as a contract document (DOCS-10 in [docs.md](docs.md)). Reference: `persistent/docs/host-bridge-contract.md`, which covers host detection, every message in each direction, version skew, security boundaries and how the contract changes; it changes in the same commit as the bridge code. Another product with host shells writes its own in the same shape. The toolkit for native Android UI (D-056) is in [ui.md](ui.md).

### PLAT-14: Home Assistant baseline

- **Status:** In force (D-084)
- **Applies to:** HA
- **Reference:** `printstream/integrations/home-assistant/hacs.json`
- **Why:** The integration runs inside the user's Home Assistant, which fixes the Python version and the APIs available, so the minimum release is the whole platform statement.

`hacs.json` states the minimum Home Assistant release the integration supports, and the README's requirements repeat it. The integration uses no Python or Home Assistant API newer than that release provides. Raising the minimum is called out in the release notes. Tooling for the Python source is in [code-style.md](code-style.md) and [testing.md](testing.md).

### PLAT-15: Backend service skeleton

- **Status:** In force (D-082)
- **Applies to:** Web
- **Reference:** `printstream/apps/api/`
- **Why:** Monitoring a product and reading its errors should work the same way in every product, since no product needs them to differ.

Every API has the same skeleton, with printstream as the reference (D-082).

| Part | Rule |
| --- | --- |
| Liveness | `GET /api/health`; the container health check calls it (SEC-7 in [security.md](security.md)) |
| Readiness | A route that reports whether the database and the other services the API needs are reachable |
| Error shape | One error shape for every failed request; SEC-8 relies on it for rejected requests |
| Logging | The `logger` module with a request correlation id (LOG-3 in [logging.md](logging.md)) |
| Mail | One mailer module per API |

The skeleton is written down here first and extracted into a shared package only when a third copy is confirmed (KIT-11 in [shared-kits.md](shared-kits.md)).

### PLAT-16: Apple minimum versions and build tools

- **Status:** In force (D-142)
- **Applies to:** Apple
- **Reference:** `persistent/apps/electron-desktop/package.json`, `persistent/.github/workflows/mac-app-store.yml`
- **Why:** The minimum version decides who can install the app and which system features it may assume, and raising it strands installed users.

- A new Apple app starts at the floor D-142 set: macOS 26, iOS 26 and iPadOS 26. The floor is set in the build file, and the store shows it from there. It is raised only by the maintainer's decision.
- **An Electron Mac app** is built with whatever Apple SDK its Electron version was, so the SDK moves with the Electron pin. The runner supplies only the signing, packaging and upload tools.
- **An iOS app** is built by Xcode, so its workflow selects an Xcode version by number; a runner image holds several and its default changes. App Store Connect sets a minimum SDK for iOS uploads and announces each deadline, so it is treated like Play's `targetSdk` (PLAT-11).
- The workflow names its runner image by version (`macos-15`), never `macos-latest`.

### PLAT-17: Native Linux versions: toolkit, shared logic and supported systems

- **Status:** In force (D-150)
- **Applies to:** Linux
- **Reference:** `tray-control-for-servers/linux/` (interface and C# core); `little-launcher/linux/` (interface alone)
- **Why:** Logic written a second time in another language has to be changed twice forever, and the copy nobody is looking at is the one that goes wrong.

| Part | Choice |
| --- | --- |
| Interface | Python and Qt Widgets (`PySide6-Essentials`). Electron is only for the hosts of web products (PLAT-13) |
| Logic that already exists in C# | The same source files, compiled for Linux as a separate process that the interface starts |
| Between the two | One JSON message per line over standard input and output, written down as a contract (DOCS-10) |
| Oldest systems | Debian 12 and Ubuntu 24.04, x64. The package is built on the oldest of them |
| Desktops | KDE Plasma first, then GNOME, on Wayland |

- Rules, figures and finished texts come from the C# core. The interface draws what it is sent. Code that both versions need moves out of the Windows app into a part free of Windows APIs, and both use it there.
- The core ends when its input closes. The interface starts it again when it ends by itself, waiting longer each time.
- An app with little logic to share, as Little Launcher, may be Python alone. It still shares catalogs and data formats.
- Python packages are pinned exactly in a requirements file in the packaging folder, where Dependabot sees them; the container image is pinned by digest (PLAT-1, PLAT-10).
