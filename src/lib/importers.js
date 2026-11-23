import Papa from 'papaparse'
import JSZip from 'jszip'
import { uid } from '../store/useStore'

// Parse many common flashcard text formats into { front, back, tags } objects.

const clean = (s = '') => String(s).replace(/\r/g, '').trim()

export function parseMarkdownCards(text) {
  const src = clean(text)
  if (!src) return []
  const out = []

  // Format A: explicit field blocks separated by ---
  const blocks = src.split(/^\s*(?:---|\*\*\*)\s*$/m).map((b) => clean(b)).filter(Boolean)
  for (const b of blocks) {
    const fieldMatch = b.match(/^\s*(?:Front|Question|Q)\s*[:：]\s*([\s\S]*?)^\s*(?:Back|Answer|A)\s*[:：]\s*([\s\S]*)$/im)
    if (fieldMatch) {
      const tail = fieldMatch[2]
      const tagsMatch = tail.match(/^\s*Tags?\s*[:：]\s*(.+)$/im)
      out.push({
        front: clean(fieldMatch[1]),
        back: clean(tail.replace(/^\s*Tags?\s*[:：]\s*.+$\n?/im, '')),
        tags: tagsMatch ? tagsMatch[1].split(/[, ]+/).filter(Boolean) : [],
      })
      continue
    }
    // Format B: ## Heading as front, rest as back
    const heading = b.match(/^#{2,4}\s+(.+)$\n([\s\S]*)$/m)
    if (heading && clean(heading[2])) {
      out.push({ front: clean(heading[1]), back: clean(heading[2]), tags: [] })
      continue
    }
    // Format C: Q: ... / A: ...
    const qa = b.match(/^\s*Q\s*[:：]\s*([\s\S]*?)^\s*A\s*[:：]\s*([\s\S]*)$/im)
    if (qa) out.push({ front: clean(qa[1]), back: clean(qa[2]), tags: [] })
  }
  if (out.length) return out

  // Format D: numbered list "1. Question :: Answer"
  const inline = src.split(/\n+/).map((l) => l.match(/^\s*(?:\d+[.)]|[-*])\s*(.+?)\s*(?:::|--|=>|→)\s*(.+)$/)).filter(Boolean)
  if (inline.length) return inline.map((m) => ({ front: clean(m[1]), back: clean(m[2]), tags: [] }))

  // Format E: whole file is one card with a `---` divider we already consumed -> make two halves
  const parts = src.split(/\n\n+/)
  if (parts.length >= 2) return [{ front: clean(parts[0]), back: clean(parts.slice(1).join('\n\n')), tags: [] }]
  return []
}

// Multi-deck Markdown bundles:
//   # Deck: Deck Name
//   <!-- description: Optional description -->
//   <!-- color: #8b5cf6 -->
//   <!-- folder: Optional Folder -->
//
//   Front: Question
//   Back: Answer
//   Tags: tag1, tag2
//
//   ---
const DECK_META_RE = /<!--\s*(description|color|folder)\s*:\s*(.*?)\s*-->/gi

export function parseMarkdownDecks(text) {
  const src = clean(text)
  if (!src) return []
  const sections = []
  let current = null
  for (const line of src.split('\n')) {
    const header = line.match(/^#\s+Deck\s*:\s*(.+?)\s*$/i)
    if (header) {
      current = { name: clean(header[1]), meta: {}, body: [] }
      sections.push(current)
    } else if (current) {
      current.body.push(line)
    }
  }
  const decks = []
  for (const section of sections) {
    const body = section.body.join('\n')
    for (const match of body.matchAll(DECK_META_RE)) {
      section.meta[match[1].toLowerCase()] = clean(match[2])
    }
    const cards = parseMarkdownCards(body.replace(DECK_META_RE, ''))
    if (!cards.length) continue
    decks.push({
      name: section.name,
      description: section.meta.description || '',
      color: /^#[0-9a-f]{6}$/i.test(section.meta.color || '') ? section.meta.color : undefined,
      folder: section.meta.folder || '',
      cards,
    })
  }
  return decks
}

export function parseCsv(text) {
  const result = Papa.parse(clean(text), { skipEmptyLines: true })
  const rows = result.data
  if (!rows.length) return []
  const header = rows[0].map((h) => clean(h).toLowerCase())
  const fi = header.findIndex((h) => ['front', 'question', 'q', 'term', 'word', 'prompt'].includes(h))
  const bi = header.findIndex((h) => ['back', 'answer', 'a', 'definition', 'meaning', 'response'].includes(h))
  const ti = header.findIndex((h) => ['tags', 'tag', 'category', 'group'].includes(h))
  const hasHeader = fi >= 0 && bi >= 0
  const data = hasHeader ? rows.slice(1) : rows
  const frontIdx = hasHeader ? fi : 0
  const backIdx = hasHeader ? bi : 1
  return data
    .filter((r) => r[frontIdx] && r[backIdx])
    .map((r) => ({
      front: clean(r[frontIdx]),
      back: clean(r[backIdx]),
      tags: ti >= 0 && r[ti] ? clean(r[ti]).split(/[;,|]/).map(clean).filter(Boolean) : [],
    }))
}

export function parseJson(text) {
  const data = JSON.parse(text)
  const arr = Array.isArray(data) ? data : data.cards || data.items || []
  return arr
    .filter((x) => x && (x.front || x.question || x.q || x.term))
    .map((x) => ({
      front: clean(x.front || x.question || x.q || x.term),
      back: clean(x.back || x.answer || x.a || x.definition || ''),
      tags: Array.isArray(x.tags) ? x.tags : x.tags ? String(x.tags).split(/[;,|]/) : [],
      attachments: Array.isArray(x.attachments) ? x.attachments : [],
    }))
}

export async function parseFile(file) {
  const name = file.name.toLowerCase()
  const text = await file.text()
  if (name.endsWith('.json')) return { cards: parseJson(text), decks: [] }
  if (name.endsWith('.csv') || name.endsWith('.tsv')) return { cards: parseCsv(text), decks: [] }
  if (name.endsWith('.txt') && text.includes('\t')) return { cards: parseCsv(text), decks: [] } // Anki TSV
  if (name.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file)
    let cards = []
    for (const path of Object.keys(zip.files)) {
      const f = zip.files[path]
      if (f.dir) continue
      if (/\.(md|csv|tsv|json|txt)$/i.test(path)) {
        const content = await f.async('string')
        const ext = path.split('.').pop().toLowerCase()
        let parsed = []
        try {
          parsed = ext === 'json' ? parseJson(content) : ext === 'csv' || ext === 'tsv' ? parseCsv(content) : parseMarkdownCards(content)
        } catch { /* skip unreadable member */ }
        cards = cards.concat(parsed.map((c) => ({ ...c, tags: [...(c.tags || []), path.split('/').pop()] })))
      }
    }
    return { cards, decks: [] }
  }
  // Markdown: a file with # Deck: headers becomes a multi-deck bundle.
  const decks = parseMarkdownDecks(text)
  if (decks.length) return { cards: [], decks }
  return { cards: parseMarkdownCards(text), decks: [] }
}

export function cardsToStore(cards, deckId) {
  return cards
    .filter((c) => c.front && c.back)
    .map((c) => ({
      id: uid(),
      deckId,
      front: c.front,
      back: c.back,
      tags: c.tags || [],
      attachments: c.attachments || [],
      sched: { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: Date.now(), last: null, streak: 0 },
      createdAt: Date.now(),
    }))
}
