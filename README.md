# Standards

Shared conventions for the Dynamic Solutions family of apps: how they are built, documented, released, and presented, so that every app looks and works like part of one family.

Every rule here is in force. This repo defines the rules; it does not track which project follows them. Each project links here, reads the rules for the area it is changing, and checks itself against them before it delivers or releases (REL-13).

## Who it applies to

The apps and shared projects listed in [SCOPE.md](SCOPE.md). Each rule names the stacks it applies to: **Windows** (WinUI tray and desktop apps), **Linux** (native Linux versions of those apps), **Web** (Node monorepos), **Android**, **Apple** (Mac App Store and iOS apps), **HA** (Home Assistant integration), and **Kit** (shared projects such as winui-app-kit, apps-promo, and devkit).

## How an app uses these standards

- **Link:** every app's `AGENTS.md` links to this repo on GitHub and to the stack index that applies to it. A link works for people, local agents, containers, and cloud sessions alike.
- **Submodule (optional):** an app may also add this repo as a submodule at `external/standards` so agents can read the rules offline at the pinned version. The link stays the source of truth; the submodule is a convenience.
- **Track gaps in the project.** When a project finds it does not meet a rule yet, it opens an issue in its own repo titled with the rule ID (for example `Docs use em dashes (app-standards DOCS-12)`), labelled `app-standards`, linking to the rule. The issue closes when the project complies; this repo keeps no list of them (D-144).
- **Cite rules by ID.** Commits, reviews, and a project's own checks refer to rules by their ID (for example `README-3`) so a rule can be found.

This repo is public, so the link resolves for everyone (D-004). `audit/` and the security fixes are private working material and are not published with it.

## What lives where

| Path | Purpose |
| --- | --- |
| `standards/` | One file per topic. These are the rules. |
| `stacks/` | One index per stack, listing the rule IDs that apply to it, so an app's agent loads only what it needs. |
| [DECISIONS.md](DECISIONS.md) | Every decision behind the rules: what was decided and what it changes, plus the adopted defaults with the options that were considered. New open questions are added there under "Open decisions". |
| [SCOPE.md](SCOPE.md) | Which repos are held to these standards. |
| `assets/readme-badges/`, `scripts/readme-badges/` | The shared README badges for Linux, the web app and GitHub Releases (README-3), and the script that draws them. Apps copy the SVGs; `npm ci && npm run check` in the script folder fails if they no longer match the script. |
| `scripts/check-newest-kits.mjs` | Checks that a repo pins the newest tag of every shared kit (KIT-6). Each app's release or deploy skill runs it first. |
| `scripts/build-stacks.mjs` | Regenerates `stacks/` from the rules. Run it after changing any rule's ID, title, status, or "Applies to" line; `--check` fails if the indexes are stale. |
| `audit/` | Private working notes, including the original audit and the security fixes. Git-ignored and not published (D-004). Not a standard; it may go stale. |

## How a rule is written

Each rule in `standards/` has:

- **An ID:** a topic prefix and a number, such as `README-3`. IDs are never reused or renumbered; a retired rule stays in place, marked retired.
- **A status:**
  - `In force (D-xxx)`: the rule applies to every in-scope repo in the stacks it names. The IDs are the decisions it rests on, recorded in [DECISIONS.md](DECISIONS.md); a rule with no ID was adopted when it was written.
  - `Retired`: no longer applies; kept so the ID is not reused.

  A status never records which repos follow the rule (D-144). A repo that does not follow a rule yet brings itself into line as part of its own work.
- **Applies to:** the stacks it covers.
- **Reference:** the best existing example to copy, as a repo path.
- **Why:** one or two sentences of reason, so a future reader can judge edge cases.

## What does not belong here

- **Which project follows which rule.** Adoption is each project's own work, checked by the project itself (D-144).
- **The user-level agent rules** (kept outside this repo) cover writing style, commits, dates and times, memory limits, and so on. They live in the maintainer's own agent instructions and apply everywhere already. These standards do not restate them, and apps must not copy them into their own `AGENTS.md`.
- **What a shared kit already documents.** winui-app-kit, apps-promo, and devkit own their own usage docs. The standards say *when* to use them and link there; they do not re-explain how.

## License

MIT. See [LICENSE](LICENSE).
