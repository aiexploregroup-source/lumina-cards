import { describe, expect, it } from 'vitest'
import { RATINGS, STATE, formatInterval, makeSched, schedule } from './scheduler'

const NOW = 1_700_000_000_000

describe('scheduler', () => {
  it('creates a new card due immediately without mutating the input', () => {
    const sched = makeSched(NOW)
    expect(sched.due).toBe(NOW)
    expect(sched.state).toBe(STATE.NEW)
    expect(schedule(sched, RATINGS.GOOD, NOW).reps).toBe(1)
    expect(sched.reps).toBe(0)
  })

  it('graduates a new card on Good and lengthens its interval', () => {
    const next = schedule(makeSched(NOW), RATINGS.GOOD, NOW)
    expect(next.state).toBe(STATE.REVIEW)
    expect(next.reps).toBe(1)
    expect(next.interval).toBeGreaterThanOrEqual(1)
    expect(next.due).toBe(NOW + next.interval * 86_400_000)
  })

  it('sends a failed review into relearning and records a lapse', () => {
    const reviewed = schedule(makeSched(NOW), RATINGS.GOOD, NOW)
    const failed = schedule(reviewed, RATINGS.AGAIN, NOW + 86_400_000)
    expect(failed.state).toBe(STATE.RELEARNING)
    expect(failed.lapses).toBe(reviewed.lapses + 1)
    expect(failed.interval).toBeLessThan(1)
  })

  it('recovers legacy SM-2 schedules safely', () => {
    const next = schedule({ due: 0, interval: 3, ease: 2.5, reps: 2 }, RATINGS.GOOD, NOW)
    expect(Number.isFinite(next.due)).toBe(true)
    expect(next.stability).toBeGreaterThan(0)
  })

  it('formats intervals compactly', () => {
    expect(formatInterval(0)).toBe('now')
    expect(formatInterval(1 / 1440)).toBe('1m')
    expect(formatInterval(7)).toBe('7d')
  })
})
