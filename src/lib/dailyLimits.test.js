import { describe, expect, it } from 'vitest'
import {
  applyDailyLimits,
  remainingForDeck,
  reviewsTodayByDeck,
  srsPriority,
  startOfLocalDay,
} from './dailyLimits'
import { selectRemainingToday, selectStudyQueue } from '../store/useStore'

const NOW = new Date(2026, 0, 15, 12, 0, 0).getTime()
const YESTERDAY = NOW - 86400000

const card = (id, deckId, due, sched = {}) => ({
  id,
  deckId,
  front: `Question ${id}`,
  back: 'Answer',
  createdAt: NOW - 60_000,
  sched: { due, lapses: 0, stability: 1, reps: 1, ...sched },
})

const review = (id, cardId, at) => ({ id, cardId, rating: 3, at })

describe('daily limits', () => {
  it('orders due cards by SRS priority', () => {
    const cards = [
      card('late', 'd1', NOW - 1000),
      card('overdue', 'd1', NOW - 5000),
      card('today', 'd1', NOW),
    ]
    expect(srsPriority(cards).map((c) => c.id)).toEqual(['overdue', 'late', 'today'])
  })

  it('breaks due-date ties using lapses and stability', () => {
    const cards = [
      card('easy', 'd1', NOW, { lapses: 0, stability: 20 }),
      card('hard', 'd1', NOW, { lapses: 3, stability: 1 }),
      card('medium', 'd1', NOW, { lapses: 1, stability: 5 }),
    ]
    expect(srsPriority(cards).map((c) => c.id)).toEqual(['hard', 'medium', 'easy'])
  })

  it('counts distinct cards reviewed today by deck', () => {
    const cards = [
      card('a', 'd1', NOW),
      card('b', 'd1', NOW),
      card('c', 'd2', NOW),
    ]
    const reviews = [
      review('r1', 'a', NOW - 1000),
      review('r2', 'a', NOW - 500), // same card twice still counts once
      review('r3', 'b', NOW - 200),
      review('r4', 'c', YESTERDAY), // yesterday does not count
      review('r5', 'deleted', NOW), // missing card is ignored
    ]
    const counts = reviewsTodayByDeck(reviews, cards, NOW)
    expect(counts.get('d1')).toBe(2)
    expect(counts.has('d2')).toBe(false)
  })

  it('uses local midnight for today', () => {
    const start = startOfLocalDay(NOW)
    expect(start).toBeLessThanOrEqual(NOW)
    expect(new Date(start).getHours()).toBe(0)
  })

  it('treats a missing limit as unlimited', () => {
    expect(remainingForDeck(undefined, 4)).toBe(Infinity)
    expect(remainingForDeck(0, 4)).toBe(Infinity)
    expect(remainingForDeck(3, 1)).toBe(2)
    expect(remainingForDeck(3, 9)).toBe(0)
  })

  it('caps only decks that have a limit', () => {
    const cards = [
      card('a1', 'd1', NOW - 4000), card('a2', 'd1', NOW - 3000),
      card('a3', 'd1', NOW - 2000), card('a4', 'd1', NOW - 1000),
      card('b1', 'd2', NOW - 800), card('b2', 'd2', NOW - 700),
    ]
    const queue = applyDailyLimits(cards, { d1: 2 }, new Map())
    expect(queue.map((c) => c.id)).toEqual(['a1', 'a2', 'b1', 'b2'])
  })

  it('caps the study queue per deck and respects reviews already done today', () => {
    const cards = Array.from({ length: 5 }, (_, i) => card(`a${i}`, 'd1', NOW - (5 - i) * 1000))
    const state = {
      cards,
      decks: [{ id: 'd1' }],
      reviews: [review('r1', 'a4', NOW - 100)],
      settings: { deckLimits: { d1: 3 } },
    }
    expect(selectStudyQueue(state, 'd1', { now: NOW }).map((c) => c.id))
      .toEqual(['a0', 'a1'])
  })

  it('sums per-deck allowances when studying all decks', () => {
    const cards = [
      ...Array.from({ length: 4 }, (_, i) => card(`a${i}`, 'd1', NOW - (8 - i) * 1000)),
      ...Array.from({ length: 4 }, (_, i) => card(`b${i}`, 'd2', NOW - (4 - i) * 1000)),
    ]
    const state = {
      cards,
      decks: [{ id: 'd1' }, { id: 'd2' }],
      reviews: [],
      settings: { deckLimits: { d1: 2, d2: 3 } },
    }
    expect(selectStudyQueue(state, undefined, { now: NOW })).toHaveLength(5)
    expect(selectRemainingToday(state, undefined, { now: NOW })).toBe(5)
  })

  it('supports an explicit study-all bypass', () => {
    const cards = Array.from({ length: 5 }, (_, i) => card(`a${i}`, 'd1', NOW - (5 - i) * 1000))
    const state = {
      cards,
      decks: [{ id: 'd1' }],
      reviews: [],
      settings: { deckLimits: { d1: 2 } },
    }
    expect(selectStudyQueue(state, 'd1', { now: NOW, bypassLimit: true })).toHaveLength(5)
  })

  it('never includes cards that are not due', () => {
    const cards = [card('due', 'd1', NOW - 1000), card('future', 'd1', NOW + 60_000)]
    const state = { cards, decks: [{ id: 'd1' }], reviews: [], settings: {} }
    expect(selectStudyQueue(state, 'd1', { now: NOW }).map((c) => c.id)).toEqual(['due'])
  })
})
