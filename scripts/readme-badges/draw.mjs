#!/usr/bin/env node
/**
 * Draws the shared README badges in `assets/readme-badges/` (README-3).
 *
 * The official Microsoft Store and Google Play badges cover the stores. These
 * badges cover the ways to get an app that have no official badge (a Linux
 * build, the web app, a GitHub Release), drawn in the Microsoft Store badge's
 * geometry so a README's badges read as one set: a 161 x 44 box, #202020,
 * radius 4, an icon on the left, a small line above a large one.
 *
 * Text is outlined from Noto Sans (OFL), pinned to the same commit and hashes
 * as devkit's store hero, so every viewer sees the same glyphs whatever fonts
 * they have. Mark paths come from Simple Icons (CC0) in `icons/`; CC0 covers the
 * files, while each mark (Tux, GitHub) keeps its owner's usage terms.
 *
 * Usage (from this folder, after `npm ci`):
 *   npm run draw    write assets/readme-badges/*.svg
 *   npm run check   exit 1 if a committed badge no longer matches this script
 */

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import opentype from 'opentype.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(here, '..', '..', 'assets', 'readme-badges')
const fontCache = path.join(os.homedir(), '.cache', 'app-standards', 'fonts')

const FONT_BASE =
  'https://raw.githubusercontent.com/notofonts/notofonts.github.io/682229039c5a594f247890d94e3fb497be8d58dd/fonts/NotoSans/unhinted/ttf'

/** The two weights the badges use, with the hash each download must have. */
const FONTS = {
  regular: { file: 'NotoSans-Regular.ttf', sha256: 'f3961a9cde016d41a4879aecda1474d3a36d6bf54fa0e4643de029cc2248b0e8' },
  bold: { file: 'NotoSans-Bold.ttf', sha256: '87cb2d84472a7d66da659ee47b6cdb9552326e8c128245231f191b6ac72529d9' },
}

/** Geometry copied from the Microsoft Store badge (en-us dark.svg). */
const HEIGHT = 44
const MIN_WIDTH = 161
const TEXT_X = 39
const PAD_RIGHT = 11
const SMALL = { size: 10, baseline: 17 }
const LARGE = { size: 16, baseline: 34 }

/** Reads the single path from a Simple Icons file (24 x 24 viewBox). */
function iconPath(name) {
  const svg = readFileSync(path.join(here, 'icons', `${name}.svg`), 'utf8')
  return svg.match(/ d="([^"]+)"/)[1]
}

/** Places a 24 x 24 Simple Icons mark in the badge's 22 px icon slot. */
function simpleIcon(name, fill) {
  return `<g transform="translate(10 11) scale(0.9167)"><path d="${iconPath(name)}" fill="${fill}"/></g>`
}

/** A plain globe for the web app, since there is no brand mark for "a browser". */
const GLOBE = `<g fill="none" stroke="#58A6FF" stroke-width="1.6" stroke-linecap="round">
<circle cx="21" cy="22" r="10"/><ellipse cx="21" cy="22" rx="4.2" ry="10"/>
<path d="M11 22h20M12.6 16.5h16.8M12.6 27.5h16.8"/></g>`

/** Every badge in the set. `file` is its name in assets/readme-badges/. */
const BADGES = [
  { file: 'linux.svg', small: 'Download for', large: 'Linux', icon: () => simpleIcon('linux', '#FCC624') },
  { file: 'web.svg', small: 'Open in your', large: 'Web browser', icon: () => GLOBE },
  { file: 'github.svg', small: 'Download from', large: 'GitHub', icon: () => simpleIcon('github', '#FFFFFF') },
]

/**
 * Returns a font, downloading it into the cache on first use.
 *
 * @param {{ file: string, sha256: string }} font Pinned font file.
 * @returns {Promise<opentype.Font>}
 * @throws When the download fails or its hash does not match the pin.
 */
async function loadFont(font) {
  const cached = path.join(fontCache, font.file)

  if (!existsSync(cached)) {
    const response = await fetch(`${FONT_BASE}/${font.file}`)
    if (!response.ok) {
      throw new Error(`Could not download ${font.file}: HTTP ${response.status}`)
    }
    mkdirSync(fontCache, { recursive: true })
    writeFileSync(cached, Buffer.from(await response.arrayBuffer()))
  }

  const bytes = readFileSync(cached)
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (hash !== font.sha256) {
    throw new Error(`${cached} does not match its pinned hash; delete it and run again.`)
  }

  return opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
}

/**
 * Builds one badge's SVG.
 *
 * @param {typeof BADGES[number]} badge The badge to draw.
 * @param {number} width Shared width, so every badge in the set is the same size.
 * @param {{ regular: opentype.Font, bold: opentype.Font }} fonts Loaded fonts.
 * @returns {string} The SVG document.
 */
function drawBadge(badge, width, fonts) {
  const label = `${badge.small} ${badge.large}`
  const small = fonts.regular.getPath(badge.small, TEXT_X, SMALL.baseline, SMALL.size).toPathData(2)
  const large = fonts.bold.getPath(badge.large, TEXT_X, LARGE.baseline, LARGE.size).toPathData(2)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${label}">
<title>${label}</title>
<!-- Drawn by app-standards scripts/readme-badges/draw.mjs; do not edit by hand. Text: Noto Sans (OFL), outlined. Mark paths: Simple Icons (CC0); the marks themselves keep their owners' usage terms. -->
<rect x="1" y="1" width="${width - 2}" height="${HEIGHT - 2}" rx="4" fill="#202020"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${HEIGHT - 1}" rx="4.5" fill="none" stroke="#000" stroke-opacity="0.1"/>
${badge.icon()}
<path d="${small}" fill="#fff"/>
<path d="${large}" fill="#fff"/>
</svg>
`
}

/** Width that fits the longest line of any badge, never narrower than the Store badge. */
function sharedWidth(fonts) {
  const widest = Math.max(
    ...BADGES.flatMap((badge) => [
      fonts.regular.getAdvanceWidth(badge.small, SMALL.size),
      fonts.bold.getAdvanceWidth(badge.large, LARGE.size),
    ]),
  )
  return Math.max(MIN_WIDTH, Math.ceil(TEXT_X + widest + PAD_RIGHT))
}

async function main() {
  const check = process.argv.includes('--check')
  const fonts = { regular: await loadFont(FONTS.regular), bold: await loadFont(FONTS.bold) }
  const width = sharedWidth(fonts)
  const stale = []

  mkdirSync(outDir, { recursive: true })

  for (const badge of BADGES) {
    const target = path.join(outDir, badge.file)
    const svg = drawBadge(badge, width, fonts)

    if (check) {
      const current = existsSync(target) ? readFileSync(target, 'utf8') : ''
      if (current !== svg) stale.push(badge.file)
    } else {
      writeFileSync(target, svg)
    }
  }

  if (stale.length > 0) {
    console.error(`Out of date: ${stale.join(', ')}. Run npm run draw.`)
    process.exit(1)
  }
  console.log(check ? 'README badges are up to date.' : `Wrote ${BADGES.length} badges, ${width} x ${HEIGHT}.`)
}

await main()
