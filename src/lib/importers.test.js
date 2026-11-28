import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseMarkdownCards, parseMarkdownDecks, parseCsv } from './importers'

const bundlePath = fileURLToPath(new URL('../../public/amines-decks.md', import.meta.url))

describe('importers', () => {
  it('parses the 96-card Amines bundle with its deck metadata', () => {
    const decks = parseMarkdownDecks(readFileSync(bundlePath, 'utf8'))
    expect(decks).toHaveLength(1)
    expect(decks[0].name).toBe('Amines')
    expect(decks[0].folder).toBe('Chemistry / Organic Chemistry')
    expect(decks[0].cards).toHaveLength(96)
    expect(decks[0].cards[0].front).toContain('Adrenaline')
    expect(decks[0].cards[95].front).toContain('benzonitrile')
    expect(decks[0].cards.every((card) => card.front && card.back && card.tags.length)).toBe(true)
  })

  it('parses explicit Front/Back/Tags blocks', () => {
    const cards = parseMarkdownCards('Front: Q?\nBack: A.\nTags: one, two')
    expect(cards).toEqual([{ front: 'Q?', back: 'A.', tags: ['one', 'two'] }])
  })

  it('parses CSV with or without headers', () => {
    expect(parseCsv('Front,Back,Tags\nQ,A,"x,y"')).toEqual([{ front: 'Q', back: 'A', tags: ['x', 'y'] }])
    expect(parseCsv('Q,A')).toEqual([{ front: 'Q', back: 'A', tags: [] }])
  })
})
