#!/usr/bin/env node
/**
 * Checks that a repo pins the newest release tag of every shared kit it uses (KIT-6, D-140).
 *
 * Run by an app's `release` or `deploy` skill before it changes any version file. It is not part of
 * `validate`: it needs the network, and a kit release would turn every app's CI red at once.
 *
 * Usage:
 *   node scripts/check-newest-kits.mjs [repo-root]
 *   node scripts/check-newest-kits.mjs [repo-root] --allow-behind "<reason>"
 *
 * Exit codes: 0 when every pin is the newest tag (or the override is given), 1 when a pin is behind,
 * 2 when the check could not be made. A failed check is never reported as a pass.
 */

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const OWNER = 'Dynamic-Solutions-Canada'
const KITS = ['winui-app-kit', 'apps-promo', 'devkit', 'web-app-kit']

/**
 * @typedef {object} Pin
 * @property {string} kit The kit's repo name.
 * @property {string} ref The tag, branch or full commit the repo pins.
 * @property {string} source Where the pin is, for the report.
 */

/** Runs git and returns its output without the trailing newline. Throws when git fails. */
function git(args, cwd) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    timeout: 30_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd()
}

/** The kit a GitHub URL or `owner/repo` names, or null when it is not one of the shared kits. */
function kitOf(reference) {
  const match = /([\w.-]+)\/([\w.-]+?)(?:\.git)?$/.exec(reference)
  if (match?.[1].toLowerCase() !== OWNER.toLowerCase()) {
    return null
  }
  return KITS.find((kit) => kit === match[2].toLowerCase()) ?? null
}

/** Parses the arguments. Throws on an unknown option or an override without a reason. */
function parseArguments(argv) {
  const options = { root: '.', allowBehind: null }

  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index]
    if (argument === '--allow-behind') {
      options.allowBehind = argv[++index]?.trim() ?? ''
      if (!options.allowBehind || options.allowBehind.startsWith('--')) {
        throw new Error('--allow-behind needs a reason, for the release report')
      }
    } else if (argument.startsWith('--')) {
      throw new Error(`Unknown option ${argument}`)
    } else {
      options.root = argument
    }
  }

  return { ...options, root: git(['rev-parse', '--show-toplevel'], resolve(options.root)) }
}

/**
 * Kit submodules, each at the commit the index records, which is what a release commit contains.
 *
 * @returns {Pin[]}
 */
function submodulePins(root, trackedFiles) {
  if (!trackedFiles.includes('.gitmodules')) {
    return []
  }

  const config = git(['config', '-f', '.gitmodules', '--get-regexp', String.raw`\.(path|url)$`], root)
  const submodules = new Map()
  for (const line of config.split('\n')) {
    const [, name, key, value] = /^submodule\.(.*)\.(path|url) (.*)$/.exec(line) ?? []
    if (name) {
      submodules.set(name, { ...submodules.get(name), [key]: value })
    }
  }

  const pins = []
  for (const { path, url } of submodules.values()) {
    const kit = kitOf(url)
    if (kit) {
      const commit = git(['ls-files', '--stage', '--', path], root).split(/\s+/)[1]
      pins.push({ kit, ref: commit, source: path })
    }
  }
  return pins
}

/**
 * Kits installed as npm git dependencies (`github:Owner/kit#vX.Y.Z`), in any tracked package.json.
 *
 * @returns {Pin[]}
 */
function packagePins(root, trackedFiles) {
  const pins = []

  for (const file of trackedFiles.filter((path) => /(^|\/)package\.json$/.test(path))) {
    const manifest = JSON.parse(readFileSync(join(root, file), 'utf8'))
    const specs = Object.values({ ...manifest.dependencies, ...manifest.devDependencies })

    for (const spec of specs) {
      const [repository, ref] = String(spec).split('#')
      const kit = kitOf(repository.replace(/^github:/, ''))
      if (kit) {
        pins.push({ kit, ref: ref ?? 'the default branch', source: file })
      }
    }
  }
  return pins
}

/**
 * Calls to a kit's reusable workflows (`uses: Owner/kit/.github/workflows/name.yml@ref`).
 *
 * @returns {Pin[]}
 */
function workflowPins(root, trackedFiles) {
  const pins = []

  for (const file of trackedFiles.filter((path) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path))) {
    const text = readFileSync(join(root, file), 'utf8')
    const uses = text.matchAll(/^\s*(?:-\s+)?uses:\s*["']?([\w.-]+\/[\w.-]+)\/[^@\s]+@([^"'\s#]+)/gm)

    for (const [, repository, ref] of uses) {
      const kit = kitOf(repository)
      if (kit) {
        pins.push({ kit, ref, source: file })
      }
    }
  }
  return pins
}

/** Orders two `vX.Y.Z` tags, oldest first. */
function compareTags(a, b) {
  const left = a.slice(1).split('.').map(Number)
  const right = b.slice(1).split('.').map(Number)
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2]
}

/**
 * Reads a kit's release tags from GitHub.
 *
 * @returns {{ newest: string, byCommit: Map<string, string> }} The newest tag, and the tag on each commit.
 */
function readKitTags(kit) {
  const byTag = new Map()
  for (const line of git(['ls-remote', '--tags', `https://github.com/${OWNER}/${kit}.git`]).split('\n')) {
    // An annotated tag is listed twice; the later `^{}` line holds the commit, so it wins.
    const [, commit, tag] = /^([0-9a-f]{40})\trefs\/tags\/(v\d+\.\d+\.\d+)(?:\^\{\})?$/.exec(line) ?? []
    if (tag) {
      byTag.set(tag, commit)
    }
  }

  const newest = [...byTag.keys()].sort(compareTags).at(-1)
  if (!newest) {
    throw new Error(`${kit} has no release tag`)
  }
  return { newest, byCommit: new Map([...byTag].map(([tag, commit]) => [commit, tag])) }
}

/** Checks every pin, prints one line for each, and returns the exit code. */
function main() {
  const options = parseArguments(process.argv.slice(2))
  const trackedFiles = git(['ls-files'], options.root).split('\n')
  const pins = [
    ...submodulePins(options.root, trackedFiles),
    ...packagePins(options.root, trackedFiles),
    ...workflowPins(options.root, trackedFiles),
  ]
  if (pins.length === 0) {
    console.log('check-newest-kits: this repo pins no shared kit.')
    return 0
  }

  const tags = new Map([...new Set(pins.map((pin) => pin.kit))].map((kit) => [kit, readKitTags(kit)]))
  let behind = 0
  for (const { kit, ref, source } of pins) {
    const { newest, byCommit } = tags.get(kit)
    const pinned = byCommit.get(ref) ?? ref
    const current = pinned === newest
    behind += current ? 0 : 1
    console.log(`${current ? 'ok    ' : 'BEHIND'} ${kit} ${pinned}${current ? '' : `, newest is ${newest}`} (${source})`)
  }

  if (behind === 0) {
    return 0
  }
  if (options.allowBehind) {
    console.log(`check-newest-kits: continuing behind. Reason for the release report: ${options.allowBehind}`)
    return 0
  }
  console.error('check-newest-kits: take the newest tag, following the kit\'s release notes, before releasing (KIT-6).')
  return 1
}

try {
  process.exitCode = main()
} catch (error) {
  console.error(`check-newest-kits: could not check: ${error.stderr?.trim() || error.message}`)
  process.exitCode = 2
}
