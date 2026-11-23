#!/usr/bin/env node
// Validate a Lumina Cards multi-deck Markdown bundle without importing it.
// Usage: node validate-deck-bundle.mjs <file.md> [--json]

import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const input = args.find((a) => !a.startsWith('--'))

if (!input) {
  console.error('Usage: node validate-deck-bundle.mjs <file.md> [--json]')
  process.exit(2)
}

const filePath = path.resolve(input)
if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`)
  process.exit(2)
}

const text = fs.readFileSync(filePath, 'utf8')
const errors = []
const warnings = []
const clean = (value = '') => String(value).replace(/\r/g, '').trim()

const META_RE = /<!--\s*(description|color|folder)\s*:\s*(.*?)\s*-->/gi
const SUPPORTED_DIAGRAM_LANGUAGES = new Set([
  'mermaid', 'diagram', 'flowchart', 'graph',
  'sequencediagram', 'classdiagram', 'erdiagram', 'statediagram',
  'gantt', 'pie', 'journey', 'timeline', 'mindmap',
])
const UNSUPPORTED_DIAGRAM_LANGUAGES = new Set([
  'graphviz', 'dot', 'plantuml', 'kroki', 'drawio', 'nomnoml',
  'vega', 'mermaidjs', 'flow', 'sankey',
])

let emojiShortcodes = new Set([
  'rocket', 'books', 'book', 'brain', 'fire', 'sparkles', 'check',
  'cross', 'question', 'warning', 'heart', 'star', 'trophy', 'bulb',
])
try {
  const url = new URL('../../../../src/lib/emoji.js', import.meta.url).href
  const mod = await import(url)
  if (mod?.EMOJI_SHORTCUTS) emojiShortcodes = new Set(Object.keys(mod.EMOJI_SHORTCUTS))
} catch {
  warnings.push('Could not load src/lib/emoji.js; emoji checking uses a small fallback list.')
}

const sections = []
let current = null
for (const line of clean(text).split('\n')) {
  const header = line.match(/^#\s+Deck\s*:\s*(.+?)\s*$/i)
  if (header) {
    current = { name: clean(header[1]), meta: {}, body: [] }
    sections.push(current)
  } else if (current) {
    current.body.push(line)
  }
}

if (!sections.length) errors.push('No `# Deck: Name` sections found. This file will not import as a bundle.')

const deckNames = new Set()
let totalCards = 0
const folderNodes = new Set()
const cardTexts = []

const folderParts = (value = '') => String(value)
  .split(/[/>\\|›]+/)
  .map((part) => part.trim())
  .filter(Boolean)

function parseCards(deckName, body) {
  const stripped = body.replace(META_RE, '')
  const blocks = clean(stripped)
    .split(/^\s*(?:---|\*\*\*)\s*$/m)
    .map(clean)
    .filter(Boolean)

  return blocks.map((block, index) => {
    const label = `Deck "${deckName}", card ${index + 1}`
    cardTexts.push(block)
    const field = block.match(
      /^\s*(?:Front|Question|Q)\s*[:：]\s*([\s\S]*?)^\s*(?:Back|Answer|A)\s*[:：]\s*([\s\S]*)$/im,
    )
    if (!field) {
      errors.push(`${label}: missing Front:/Back: fields (or a bare --- / *** line split the card).`)
      return null
    }

    const front = clean(field[1])
    const tail = field[2]
    const tagsMatch = tail.match(/^\s*Tags?\s*[:：]\s*(.+)$/im)
    const back = clean(tail.replace(/^\s*Tags?\s*[:：]\s*.+$\n?/im, ''))
    const tags = tagsMatch ? tagsMatch[1].split(/[, ]+/).filter(Boolean) : []

    if (!front) errors.push(`${label}: empty Front field.`)
    if (!back) errors.push(`${label}: empty Back field.`)
    if (front.length > 200) warnings.push(`${label}: front is long (${front.length} chars); consider splitting.`)
    if (!tags.length) warnings.push(`${label}: no Tags field.`)

    if (tagsMatch) {
      const tagsLineEnd = tail.indexOf(tagsMatch[0]) + tagsMatch[0].length
      if (clean(tail.slice(tagsLineEnd))) {
        warnings.push(`${label}: text after the Tags line will be treated as part of the answer.`)
      }
    }

    const fenceCount = (block.match(/```/g) || []).length
    if (fenceCount % 2 !== 0) errors.push(`${label}: unclosed fenced code block.`)

    for (const fence of block.matchAll(/(?:^|:\s*)```([\w-]+)\s*$/gm)) {
      const language = fence[1].toLowerCase()
      if (UNSUPPORTED_DIAGRAM_LANGUAGES.has(language)) {
        warnings.push(`${label}: diagram language "${language}" is not rendered by Lumina.`)
      }
    }

    if (/<script\b/i.test(block)) errors.push(`${label}: <script> tags are stripped; remove them.`)
    if (/\son[a-z]+\s*=/i.test(block)) errors.push(`${label}: event-handler attributes are stripped; remove them.`)
    if (/javascript:/i.test(block)) errors.push(`${label}: javascript: URLs are stripped; remove them.`)

    const svgBlocks = block.match(/<svg[\s\S]*?<\/svg>/gi) || []
    for (const [svgIndex, svg] of svgBlocks.entries()) {
      const svgLabel = `${label}, SVG ${svgIndex + 1}`
      if (!/viewBox\s*=/i.test(svg)) errors.push(`${svgLabel}: missing viewBox.`)
      if (!/xmlns\s*=/i.test(svg)) errors.push(`${svgLabel}: missing xmlns="http://www.w3.org/2000/svg".`)
      if (!/<title\b/i.test(svg) && !/role\s*=\s*['"]img['"]/i.test(svg)) {
        warnings.push(`${svgLabel}: add role="img" and a <title> or aria-label.`)
      }
    }

    return { front, back, tags }
  }).filter(Boolean)
}

for (const section of sections) {
  if (!section.name) errors.push('A deck header has an empty name.')
  if (deckNames.has(section.name.toLowerCase())) {
    warnings.push(`Duplicate deck name "${section.name}" will create two separate decks.`)
  }
  deckNames.add(section.name.toLowerCase())

  const body = section.body.join('\n')
  for (const match of body.matchAll(META_RE)) {
    section.meta[match[1].toLowerCase()] = clean(match[2])
  }

  if (!section.meta.description) warnings.push(`Deck "${section.name}": no description metadata.`)
  if (section.meta.color && !/^#[0-9a-f]{6}$/i.test(section.meta.color)) {
    warnings.push(`Deck "${section.name}": invalid color "${section.meta.color}" (use #rrggbb).`)
  }
  if (section.meta.folder) {
    const parts = folderParts(section.meta.folder)
    parts.forEach((_, index) => folderNodes.add(parts.slice(0, index + 1).join('/').toLowerCase()))
  }

  const cards = parseCards(section.name, body.replace(META_RE, ''))
  if (!cards.length) errors.push(`Deck "${section.name}": no valid cards.`)
  totalCards += cards.length
}

const cardText = cardTexts.join('\n')
const ids = [...cardText.matchAll(/\bid\s*=\s*['"]([^'"]+)['"]/gi)].map((m) => m[1])
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))]
if (duplicateIds.length) warnings.push(`Duplicate SVG id values across cards: ${duplicateIds.join(', ')}`)

const usedShortcodes = [...cardText.matchAll(/:([a-z0-9_+-]+):/g)].map((m) => m[1])
const unknownShortcodes = [...new Set(usedShortcodes.filter((name) => !emojiShortcodes.has(name)))]
if (unknownShortcodes.length) {
  warnings.push(`Unknown emoji shortcodes (rendered as text): ${unknownShortcodes.join(', ')}`)
}

const result = {
  file: filePath,
  decks: sections.length,
  cards: totalCards,
  folders: folderNodes.size,
  errors,
  warnings,
}

if (asJson) {
  console.log(JSON.stringify(result, null, 2))
} else {
  console.log(`Lumina bundle: ${filePath}`)
  console.log(`Decks: ${result.decks} · Cards: ${result.cards} · Folders: ${result.folders}`)
  if (warnings.length) {
    console.log(`\nWarnings (${warnings.length}):`)
    warnings.forEach((w) => console.log(`  - ${w}`))
  }
  if (errors.length) {
    console.error(`\nErrors (${errors.length}):`)
    errors.forEach((e) => console.error(`  - ${e}`))
  } else {
    console.log('\n✓ No errors.')
  }
}

process.exit(errors.length ? 1 : 0)
