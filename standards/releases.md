# Releases

How a version is chosen, recorded, tagged, published and followed up. How the artifacts are packaged, signed and delivered to users is in [distribution.md](distribution.md); the CI side of release gating is in [ci.md](ci.md); store listing text is in [store-listings.md](store-listings.md).

## Reference flows

Copy the named part of each reference.

| Reference | Use it for |
| --- | --- |
| immich-drive | Notes before the tag, for a single-app repo, and the overall model: one version file, a per-version notes file committed before the tag, CI fails when the file is missing, the same text is sent to the Store, tests run before publication |
| printstream | Notes before the tag, for a multi-channel product: an approved changelog entry checked by `changelog:check`, shown in the app and reused for the Release and the stores; a version check across workspaces; an approval stop before version files change; exports named in the procedure |
| sonarbridge | Android mechanics: version name and version code derived from the tag by a tested script, upload to Play from CI; the GitHub Release links to Play with no APK (D-112) |
| printstream-home-assistant (exported from printstream) | Satellites: version in the host ecosystem's manifest, an export that refuses unbumped changes, and an idempotent Release created when the manifest version changes |
| little-launcher | A written versioning procedure (`docs/versioning.md`) |
| devkit | A kit flow: tagged versions that consumers pin |

## Rules

### REL-1: One version source per deliverable

- **Status:** In force (D-059, D-060)
- **Applies to:** all
- **Reference:** `immich-drive/Directory.Build.props` (Windows); `printstream/package.json` with its `version:check` script (Web); `sonarbridge/scripts/release-version.sh` (Android)
- **Why:** A version held in two places will disagree, and on Android a version code can never go down once it has shipped.

| Stack | Version source | Notes |
| --- | --- | --- |
| Windows | `<Version>` in `Directory.Build.props`, three-part semver | The packaging script stamps the manifest; the fourth MSIX part is 0 for the Store and is used only for dev builds |
| Web | Root `package.json` | The root version is the product version and every workspace is aligned to it, with a check script that fails on drift (D-060) |
| Android | The tag | For new apps (D-059): version name is the tag without `v`, and the version code is computed from it. An app already on devices with another scheme (tag-encoded, run number plus offset, commit count) keeps it |
| Apple | The host's own version file (`package.json` for Electron, the Xcode project for iOS) | The marketing version. The build number is the workflow's run number (DIST-13). A Mac app that shares its host with Linux shares its version too |
| HA | `manifest.json` in the parent repo | Independent of the parent product's version (REL-10) |
| Kit | `package.json` (devkit) or `<Version>` in `Directory.Build.props` (winui-app-kit) | See REL-11 |

### REL-2: The bump is one commit that carries the notes

- **Status:** In force (D-097)
- **Applies to:** Apple, Windows, Linux, Web, Kit; Android has no file to bump
- **Reference:** `printstream/.agents/skills/release/SKILL.md` (notes approved before version files change)
- **Why:** One commit that holds both the version and its notes makes the tag self-describing and lets CI check the pair.

The notes for the version are written and approved first (REL-6). Then the version file is changed and committed together with the notes file. The subject is `Bump version to vX.Y.Z`, and a secondary lane adds its name: `Bump <lane> version to vX.Y.Z` (D-097). This rule owns the bump subject; HYG-5 in [repo-hygiene.md](repo-hygiene.md) links here. Web monorepos bump every workspace in the same commit. The working tree is clean and `HEAD` matches the remote default branch before the tag is made. Commit rules in general are in the user-level agent rules (kept outside this repo) and are not restated here.

### REL-3: Tag format and lanes

- **Status:** In force (D-060)
- **Applies to:** all
- **Reference:** `little-launcher` tags (annotated `vX.Y.Z`); `persistent` tags (`desktop-vX.Y.Z`, `linux-vX.Y.Z`)
- **Why:** One rule lets a reader tell what a tag released without knowing the repo's history.

- `vX.Y.Z` is the product's primary deliverable.
- A native Linux version is part of the primary deliverable: same version, same `v*` tag, same Release (LAYOUT-15).
- Every other deliverable in the same repo is a lane, tagged `<lane>-vX.Y.Z` (`desktop-v1.2.3`, `android-v1.2.3`, `linux-v1.2.3`, `mac-v1.2.3`, `ios-v1.2.3`). The `v` is always present.
- Tags a person or release script pushes are annotated, always, and sit on the default branch. A tag a workflow creates through the Releases API (a CI-built lane such as printstream's desktop or server packages) may be lightweight.
- Tags produced by automation for content-addressed builds (printstream's server packages) are outside this rule, as D-060 notes.
- Existing tags are never renamed.

### REL-4: Deployed web products are tagged

- **Status:** In force (D-061)
- **Applies to:** Web
- **Reference:** none in scope; printstream's public mirror creates `vX.Y.Z` from CI and is the nearest example
- **Why:** "What is live" should be answerable from git, not from a server.

A web product whose version users can see (persistent, printstream) tags the deployed commit `vX.Y.Z` as part of the production deploy. Products with no user-visible version (game-is-up, store-sign-controller) rely on the deployed commit hash until they start versioning.

### REL-5: CI creates the GitHub Release

- **Status:** In force (D-097)
- **Applies to:** all
- **Reference:** `immich-drive/.github/workflows/build-msix.yml`
- **Why:** A Release made by hand is skipped under time pressure and its title and body drift from one release to the next.

The tag workflow creates the Release; nobody creates or edits one by hand. The Release:

- Is titled `<Product> X.Y.Z`, with the lane named for secondary lanes (`Persistent for Linux 0.2.0`) (D-097).
- Uses the committed notes as its body (REL-6), followed by an install or "Get it" section where the Release carries assets.
- Ends with the AI disclosure line that the user-level agent rules require on public GitHub posts, appended by CI to every Release in the one wording confirmed in D-097: `*AI disclosure: this release and the related code were written with the assistance of AI.*`
- Is marked "Latest" only for the primary lane.
- Carries the assets defined in [distribution.md](distribution.md), or none.

An Apple lane has no GitHub Release: nothing can be downloaded from one (DIST-13), and the tag only marks what was submitted.

A flow that must stay a local script meets the same content rules.

### REL-6: Release notes are a committed file, written for users

- **Status:** In force (D-058)
- **Applies to:** all
- **Reference:** `immich-drive/release-notes/` with `immich-drive/.github/scripts/set-store-release-notes.ps1`; `printstream/apps/web/src/product-changelog.json` with `changelog:check`
- **Why:** Notes derived from commit subjects describe the work, not the benefit, and notes typed into a store console exist nowhere else.

- One path grammar, committed before the tag: `release-notes/[<lane>-]<version>[.<identity>].md`. `release-notes/<version>.md` holds the `en-US` text and is the only file an English-only app has. A localized app adds one sibling per other wording catalog (`<version>.fr-FR.md`), and the two Canadian identities reuse `en-US` and `fr-FR` through the alias mapping (LOC-5 in [locales.md](locales.md)). A secondary lane prefixes its name (`desktop-1.2.3.md`). A product whose app displays its changelog keeps a JSON changelog as the source instead (printstream) and applies the same rules to it.
- The body is user-facing bullets only, with no heading and no disclosure line; CI adds both. It is plain enough to fit a store's "What's new" limits. What counts as user-facing is the changelog rule in the user-level agent rules and is not restated here.
- CI fails when the notes for the tagged version, or a sibling a localized app requires, are missing or longer than a store's limit (LIST-5 in [store-listings.md](store-listings.md)). It never falls back to commit subjects or generated notes, and never truncates.
- The same text goes to the GitHub Release (the `en-US` file) and to the store's "What's new" field in each locale the listing ships (LIST-10 in [store-listings.md](store-listings.md)).
- A bullet that does not concern every channel may name the ones it goes to (amended 2026-11-28): a fix that only matters to the server, a desktop component or one store's app need not reach the others. Channels are `github`, `in-app` and each store the app ships to (`microsoft`, `play`); a bullet with no list goes everywhere. In a JSON source the bullet is `{ "text": "…", "channels": [...] }` beside plain-string bullets; in a Markdown file it ends with `<!-- channels: github, microsoft -->`, which every publisher strips. Translated notes list the same bullets in the same order and inherit the English bullet's channels. Each publisher sends only its channel's bullets and fails, never truncates, when they exceed the limit. Channels narrow the audience; they never drop a bullet that concerns that channel's users just to fit a limit.
- Notes files stay in history. A single file overwritten each release is not a notes file.

There is no separate `CHANGELOG.md`; the per-version files are the changelog, and the README does not carry one (see [readme.md](readme.md)).

### REL-7: A tag creates a store draft; publishing is a second step

- **Status:** In force (D-062, D-146)
- **Applies to:** Windows, Android, Apple, and store lanes of Web products
- **Reference:** `persistent/.github/workflows/store-publish.yml` (manual dispatch with a draft or publish choice)
- **Why:** When the tag publishes, skipping a store needs a hard-coded tag exclusion and a failed submission needs a repair workflow.

The tag workflow builds, runs the gate, and creates the store submission as a draft with the notes attached. Committing the draft for review is a separate, deliberate step: a manual workflow dispatch that checks the draft against the tag. A release that should skip a store is expressed by not running the second step, never by excluding a tag in a trigger.

An app's first Microsoft Store submission is the exception: Microsoft's submission API cannot create or edit it, so it is completed in Partner Center by hand (package upload, listings, age rating, then Submit), with the package built from the tag by the same scripts CI uses. The tag's store job stops at its pending-submission guard while that draft is open, which is expected. Every later release follows the flow above.

Submitting is the last manual step. An approved release goes live by itself, in every app and every store, and no workflow offers a way to hold one. For Microsoft, the workflow sets the publishing mode to `Immediate` on each submission and checks it before committing: Partner Center copies the mode from the previous submission, so keeping the draft's own would let a single release held by hand hold every later one. For Google Play, managed publishing stays off in Play Console, where it is a setting of the app. For Apple, each version is set to release automatically after approval when it is submitted in App Store Connect. To delay a release, leave its draft unsubmitted.

Apple's flow already has the two steps. The store workflow uploads a build, which reaches TestFlight and nobody else; attaching it to a version and submitting it for review is the second, deliberate step. The workflow is dispatched by hand, with a build-only mode as the default. The lane tag (REL-3) goes on the commit whose build was submitted.

### REL-8: The release procedure lives in a `release` skill

- **Status:** In force
- **Applies to:** all
- **Reference:** `printstream/.agents/skills/release/SKILL.md`
- **Why:** A release is a fixed sequence that agents run, and a skill is the one place both an agent and a person will look.

Each releasing repo has `.agents/skills/release/SKILL.md` holding the full procedure, built from the checklist for its stack below, and a short human summary with a link in its development doc (see [docs.md](docs.md) and [ai-docs.md](ai-docs.md)). Invoking the skill authorises its own commit, tag and push end to end, with no second confirmation for those steps (D-013; AI-14 in [ai-docs.md](ai-docs.md)); a `deploy` skill carries the same authority for its own steps. As written before that decision, the skill stops for approval of the notes before anything is committed, and stops on a dirty tree; whether those two stops survive "end to end" is an open point noted in D-013, and they stay until the maintainer says otherwise. The procedure lives in the skill, not in Codex command files or `AGENTS.md` (D-027).

Notes approval and the go-ahead for the commit, tag and push may come from the maintainer or from someone the maintainer has delegated release approval to; the skill records who approved in its report.

### REL-9: Post-release steps are part of the release

- **Status:** In force (D-063, D-133)
- **Applies to:** all
- **Reference:** `printstream/.agents/skills/release/SKILL.md` for a procedure that names every downstream step; `scripts/refresh-catalog.ps1` in apps-promo, documented in its README, for the catalog refresh
- **Why:** Steps kept outside the release document, such as the website and the promo catalog, go stale without anyone deciding to leave them.

One shared post-release skill, delivered as AI-9 in [ai-docs.md](ai-docs.md) describes, is called by every `release` skill and covers:

| Step | When |
| --- | --- |
| Verify the Release, the store submission and the update path on an installed copy | Every release |
| Refresh the promo catalog and tag an apps-promo patch release (see PROMO-3 and PROMO-5 in [promo.md](promo.md)) | When the listing name, blurb or icon changed, or the app is newly listed |
| Update the product's website page and screenshots | When features, the minimum OS version, price or screenshots changed |
| Run exports to mirrors and satellites (REL-10) | Products that have them |
| Bump kit pins in consumers (REL-11) | After a kit release |
| Record the accepted store submission | Store apps |

Website and catalog mechanics are documented by their own repos; this rule only makes the steps part of every release.

**The website step is done, not handed off (D-133).** Until the shared post-release skill exists, each app's `release` skill carries the step itself, and the agent running the release does it without being asked: after the tag, it compares the app's product page and privacy policy in `dynamic-solutions-website` (`<slug>.php`, `privacy/<slug>.php`, `images/<slug>/`) with the release (its notes, the listing's tagline and short description, the store screenshots, and anything the app newly stores, sends or listens for), updates whatever no longer matches, and commits, pushes and deploys it as that repo's `AGENTS.md` ("Deploying") describes, then checks the live page. A privacy change goes live before the store submission is submitted. When nothing needs changing, the release report says so. The website repo's own rules (PHP 7.4 lint, local preview, no moved policy URLs) apply.

### REL-10: Satellite repos release from the parent's export

- **Status:** In force (D-058, D-064)
- **Applies to:** HA, and any add-on generated from a parent repo
- **Reference:** `printstream/scripts/export/export-home-assistant.mjs` and `printstream/integrations/home-assistant/.github/workflows/release.yml`
- **Why:** A generated repo has no place for hand edits, so the release has to be a consequence of the export.

A satellite is developed in its parent and published as a generated snapshot whose commit records the source revision. Nobody edits the snapshot repo directly. Its version lives in the host ecosystem's manifest and is independent of the parent's product version. The export refuses to run when shipped files changed without a version bump, and pushing the export creates `vX.Y.Z` and its Release idempotently. The Release body is the parent's approved user-facing bullets instead of generated notes, and each release states the minimum parent version it needs, in the notes and the README.

### REL-11: Kits are tagged and consumers pin tags

- **Status:** In force (D-005)
- **Applies to:** Kit, and every consumer of one
- **Reference:** `devkit` tags and the tag pin in `persistent/package.json`
- **Why:** A bare commit pin says nothing about what changed, and consumers on bare commits drift apart unnoticed.

Every kit release is an annotated `vX.Y.Z` tag with a Release created by CI and notes per REL-6. Consumers pin the tag, by npm git reference or by a submodule checked out at the tag. After a kit release, the pin bump is opened in each consumer as its own change; how far a consumer may fall behind, and the bump commit's subject, are KIT-6 in [shared-kits.md](shared-kits.md). The promo catalog is also fetched by shipped apps at runtime, but each catalog change is still released as an apps-promo patch tag so the copy bundled in each app stays current; see PROMO-3 in [promo.md](promo.md). When to use each kit is in [shared-kits.md](shared-kits.md).

### REL-12: Release checklist per stack

- **Status:** In force
- **Applies to:** all
- **Reference:** the reference flows table above
- **Why:** A short list per stack is what a `release` skill is built from and what a repo checks its own releases against.

Common to every stack:

1. The working tree is clean, `HEAD` equals the remote default branch, and every shared kit is pinned at its newest tag (KIT-6 in [shared-kits.md](shared-kits.md)).
2. Choose the version. Write the notes (REL-6) and get them approved before touching version files.
3. Bump the version source and commit it with the notes (REL-2).
4. Create the annotated tag (REL-3) and push the branch and the tag together. Invoking the `release` skill is the request for these steps (D-013).
5. CI on the tag runs the gate, builds, fails if the notes are missing, and creates the Release (REL-5).
6. Verify the Release and the store draft, publish the draft (REL-7), then run the post-release steps (REL-9).

Additions per stack:

| Stack | Additions |
| --- | --- |
| Windows | Version in `Directory.Build.props`. CI builds x64 and ARM64 and prepares the Store upload; the Store "What's new" text is the notes file. Assets follow [distribution.md](distribution.md). Before the bump commit: apps-promo pinned to its newest tag in the same major (PROMO-3). Post-release: promo catalog, website page, and winui-app-kit bumps when kit code changed |
| Web | Version in the root `package.json`, mirrored to workspaces and checked. Deploy staging, then production, with the deploy script; tag the deployed commit (REL-4). Companion apps follow the Windows or Android list on their own lane tag. Post-release: exports and mirrors |
| Linux | Ships with its Windows version, from the same tag. Before the bump commit: the package started on the oldest supported systems, and the desktop list of TEST-8 checked on KDE and GNOME. CI attaches the AppImage and `SHA256SUMS` |
| Android | No file to bump for new apps; the tag is the version (REL-1). CI runs unit tests, builds the bundle, uploads to Play with the notes for each listing locale (REL-6; text over the store's limit fails the run), then attaches the Play-signed APK. Post-release: track status check, website and promo |
| Apple | Bump the host's version and merge. The tag comes last instead of fourth: run the store workflow in upload mode from that commit, wait for Apple to process the build, test it from TestFlight on a real device, attach it to the version, submit (REL-7), then tag the submitted commit. The store's "What's New" is the notes file; a first version has none. Post-release: turn off reviewer access (SEC-14), website and promo |
| HA | Bump `manifest.json` in the parent. Run the parent's tests, then the export. Pushing the export creates the tag and Release (REL-10) |
| Kit | Bump, tag and let CI create the Release. Post-release: open the pin bump in each consumer (REL-11) |

### REL-13: Finished work is delivered in one order

- **Status:** In force (D-141)
- **Applies to:** all
- **Reference:** the maintainer's user-level `deliver` skill, installed as AI-9 in [ai-docs.md](ai-docs.md) describes
- **Why:** A review, a standards check or a deploy that depends on someone remembering it is skipped on the day it matters.

Delivering finished work means these steps, in this order:

1. **Plan.** Confirm the change is the whole scope and nothing else is in the tree, and name the release or deploy steps that will follow.
2. **Review.** Review the whole change, including commits not yet pushed, for bugs and against these standards, and fix what is found.
3. **Commit and push**, through the repo's `commit` skill or the shared one.
4. **Release or deploy** with the repo's own `release` and `deploy` skills. A repo that ships has the skill for how it ships (REL-8). Without one, delivery ends at the push and says so; a release or deploy is never improvised.
5. **Report** what is live, what was only built, and what was skipped and why.

**The standards check in step 2** covers the areas the change touches, not the whole repo:

- Start from the index for the repo's stack under [`stacks/`](../stacks/), and read the topic files for the areas that changed. A change to agent files, scripts or workflows has a topic file as much as a change to code does.
- A rule the change breaks is fixed before the commit. A rule that does not fit the repo is named in the report with the reason. Where the repo's own instructions differ from a rule, they win.
- Something that already broke a rule before the change is reported, not fixed in the same delivery.

Each rule is enforced in one place, so it holds however the work ships. What a script can decide belongs in `validate` (SCRIPT-4 in [dev-scripts.md](dev-scripts.md)). What matters only when shipping, such as the newest kits (KIT-6) and fresh screenshots (LIST-13), belongs in the `release` or `deploy` skill. The delivery step repeats neither; it covers the rules that need judgement.
