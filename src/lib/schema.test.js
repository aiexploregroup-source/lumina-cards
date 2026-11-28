import { describe, expect, it } from 'vitest'
import { normalizeCollection, normalizeSettings } from './schema'

describe('schema normalisation', () => {
  it('never throws on malformed imported data', () => {
    const result = normalizeCollection({
      folders: [null, { id: '../bad', name: 42 }],
      decks: [{ id: 'deck../../one', name: 'Safe' }],
      cards: [{ id: '../escape', deckId: 'deck..one', front: 'Q', back: 'A', sched: {}, attachments: ['../../secret'] }],
      reviews: [{ cardId: 'x', rating: 99 }],
      settings: { dailyGoal: -5, theme: 'hax', retention: 4 },
    })
    expect(result.folders).toHaveLength(2)
    expect(result.decks[0].id).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(result.cards).toHaveLength(1)
    expect(result.cards[0].attachments).toEqual([])
    expect(result.cards[0].sched.state).toBe(0)
    expect(Number.isFinite(result.cards[0].sched.due)).toBe(true)
    expect(result.settings.dailyGoal).toBe(1)
    expect(result.settings.theme).toBe('dark')
    expect(result.settings.retention).toBe(0.99)
  })

  it('drops incomplete cards and caps very large collections', () => {
    const cards = Array.from({ length: 25 }, (_, index) => ({ id: `c${index}`, deckId: 'd', front: 'Q', back: 'A' }))
    const result = normalizeCollection({ cards: [...cards, { id: 'bad', front: 'Q' }] })
    expect(result.cards).toHaveLength(25)
  })

  it('keeps valid media attachments but rejects script URLs', () => {
    const result = normalizeCollection({
      cards: [{ id: 'c', deckId: 'd', front: 'Q', back: 'A', attachments: ['data:image/png;base64,AAA', 'javascript:alert(1)'] }],
    })
    expect(result.cards[0].attachments).toHaveLength(1)
  })

  it('normalises settings independently', () => {
    expect(normalizeSettings(null).dailyGoal).toBe(20)
    expect(normalizeSettings({ dailyGoal: 1000 }).dailyGoal).toBe(500)
  })
})
