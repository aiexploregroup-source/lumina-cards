import Papa from 'papaparse'
import { downloadText } from './media'

const mdEscape = (s) => String(s ?? '').replace(/\r/g, '')

export function exportMarkdown(deck, cards) {
  const lines = [`# ${deck.name}`, '', deck.description ? `> ${deck.description}` : '', '']
  cards.forEach((c, i) => {
    lines.push(`## ${i + 1}. ${mdEscape(c.front)}`, '', mdEscape(c.back), '')
    if (c.tags?.length) lines.push(`**Tags:** ${c.tags.join(', ')}`, '')
    lines.push('---', '')
  })
  downloadText(`${slug(deck.name)}.md`, lines.join('\n'), 'text/markdown')
}

export function exportCsv(deck, cards) {
  const rows = cards.map((c) => ({ Front: c.front, Back: c.back, Tags: (c.tags || []).join(';') }))
  const csv = Papa.unparse(rows)
  downloadText(`${slug(deck.name)}.csv`, csv, 'text/csv')
}

export function exportAnki(deck, cards) {
  // Anki "Basic" importer: tab separated, <br> for line breaks.
  const tsv = cards
    .map((c) => `${c.front.replace(/\n/g, '<br>')}\t${c.back.replace(/\n/g, '<br>')}\t${(c.tags || []).join(' ')}`)
    .join('\n')
  downloadText(`${slug(deck.name)}-anki.txt`, tsv, 'text/plain')
}

export function exportJson(data, filename = 'lumina-backup.json') {
  downloadText(filename, JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2), 'application/json')
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deck'
