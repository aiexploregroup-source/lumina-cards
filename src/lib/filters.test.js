import { describe, expect, it } from 'vitest'
import { filterCards, stageOf } from './filters'

const NOW = new Date(2026, 0, 15, 12, 0, 0).getTime()

const card = (id, overrides = {}) => ({
  id,
  deckId: 'd1',
  front: `Q ${id}`,
  back: 'A',
  tags: [],
  createdAt: NOW - 1000,
  sched: { due: NOW - 1000, reps: 1, interval: 1, lapses: 0, stability: 1, state: 2, ...(overrides.sched || {}) },
  ...overrides,
})

describe('filtered study', () => {
  it('classifies learning stages', () => {
    expect(stageOf(card('a', { sched: { reps: 0, interval: 0, state: 0 } }))).toBe('new')
    expect(stageOf(card('b', { sched: { reps: 3, interval: 30, state: 2 } }))).toBe('mastered')
    expect(stageOf(card('c', { sched: { reps: 1, interval: 0, state: 1 } }))).toBe('learning')
    expect(stageOf(card('d', { sched: { reps: 1, interval: 2, state: 2 } }))).toBe('review')
  })

  it('filters by deck, tag and stage together', () => {
    const cards = [
      card('a', { tags: ['amines', 'organic'] }),
      card('b', { deckId: 'd2', tags: ['amines'] }),
      card('c', { tags: ['other'], sched: { reps: 0, interval: 0, state: 0 } }),
      card('d', { tags: ['AMINES'] }),
    ]
    const result = filterCards(cards, { deckId: 'd1', tags: ['amine'], stage: 'review' }, NOW)
    expect(result.map((c) => c.id)).toEqual(['a', 'd'])
  })

  it('excludes future cards only when dueOnly is set', () => {
    const cards = [card('due', { sched: { due: NOW - 1 } }), card('future', { sched: { due: NOW + 60_000 } })]
    expect(filterCards(cards, {}, NOW).map((c) => c.id)).toEqual(['due'])
    expect(filterCards(cards, { dueOnly: false }, NOW)).toHaveLength(2)
  })

  it('sorts by SRS priority or due date and applies the limit', () => {
    const cards = [
      card('late', { sched: { due: NOW - 1000 } }),
      card('overdue', { sched: { due: NOW - 5000 } }),
      card('later', { sched: { due: NOW - 200 } }),
    ]
    expect(filterCards(cards, { sort: 'srs' }, NOW).map((c) => c.id)).toEqual(['overdue', 'late', 'later'])
    expect(filterCards(cards, { sort: 'due', limit: 2 }, NOW).map((c) => c.id)).toEqual(['overdue', 'late'])
  })

  it('preserves all cards when no filters are set', () => {
    const cards = [card('a'), card('b')]
    expect(filterCards(cards, {}, NOW)).toHaveLength(2)
    expect(filterCards(null, {}, NOW)).toEqual([])
  })
})
