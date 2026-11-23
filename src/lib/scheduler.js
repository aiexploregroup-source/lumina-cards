// src/lib/scheduler.js
// Standalone FSRS-4.5-inspired scheduling engine.
// Pure functions only: no imports, no side effects, input is never mutated.

export const RATINGS = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 }

export const RATING_LABELS = {
  [RATINGS.AGAIN]: 'Again',
  [RATINGS.HARD]: 'Hard',
  [RATINGS.GOOD]: 'Good',
  [RATINGS.EASY]: 'Easy',
}

// Card states: 0=New, 1=Learning, 2=Review, 3=Relearning
export const STATE = { NEW: 0, LEARNING: 1, REVIEW: 2, RELEARNING: 3 }

const DAY = 86400000
const MINUTE = 1 / 1440 // sub-day intervals are stored as fractional days

// FSRS-4.5 initial stability S0(G) and difficulty D0(G), indexed by G-1.
const INITIAL_STABILITY = [0.4, 0.6, 2.4, 5.8]
const INITIAL_DIFFICULTY = [7, 6, 4, 2]

// Tuned constants for stability growth and lapse (forgetting) curves.
const GROWTH_A = 0.4872
const GROWTH_B = 0.144
const GROWTH_C = 0.969
const HARD_MULTIPLIER = 0.5
const EASY_MULTIPLIER = 1.5
const LAPSE_A = 0.8
const LAPSE_B = 0.25
const MIN_STABILITY = 0.1
const MAX_STABILITY = 36500 // ~100 years, effectively "never"

export const DEFAULT_SCHED = {
  stability: 0,
  difficulty: 0,
  reps: 0,
  lapses: 0,
  due: Date.now(),
  last: null,
  interval: 0,
  ease: 2.5,
  streak: 0,
  state: STATE.NEW,
  retention: 0.9,
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const round = (n, places = 3) => {
  const f = 10 ** places
  return Math.round(n * f) / f
}

/** Fresh schedule for a brand new card, due right now. */
export function makeSched(now = Date.now()) {
  return { ...DEFAULT_SCHED, due: now }
}

/**
 * Coerce any stored schedule (including legacy SM-2 ones from useStore) into
 * the full FSRS shape. Returns a new object.
 */
function normalize(sched, now) {
  const s = sched && typeof sched === 'object' ? sched : {}
  const base = { ...DEFAULT_SCHED, ...s }

  base.due = Number.isFinite(Number(s.due)) ? Number(s.due) : now
  base.last = s.last == null ? null : Number(s.last)

  // Legacy cards only had interval/ease — approximate memory state from them.
  if (!(Number(base.stability) > 0) && Number(base.interval) > 0) {
    base.stability = Number(base.interval)
  }
  if (!(Number(base.difficulty) > 0) && Number(base.reps) > 0) {
    base.difficulty = 5
  }
  if (s.state == null || ![0, 1, 2, 3].includes(Number(s.state))) {
    base.state = Number(base.reps) > 0 || Number(base.interval) > 0
      ? (Number(base.interval) >= 1 ? STATE.REVIEW : STATE.LEARNING)
      : STATE.NEW
  } else {
    base.state = Number(s.state)
  }

  base.stability = clamp(Number(base.stability) || 0, 0, MAX_STABILITY)
  base.difficulty = clamp(Number(base.difficulty) || 0, 0, 10)
  base.interval = Math.max(0, Number(base.interval) || 0)
  base.reps = Math.max(0, Math.floor(Number(base.reps) || 0))
  base.lapses = Math.max(0, Math.floor(Number(base.lapses) || 0))
  base.streak = Math.max(0, Math.floor(Number(base.streak) || 0))
  return base
}

/** FSRS retrievability: R(t,S) = (1 + t / (9S))^-1 */
function retrievability(stability, last, now) {
  if (!(stability > 0)) return 0
  const t = last == null ? 0 : Math.max(0, (now - last) / DAY)
  return 1 / (1 + t / (9 * stability))
}

/**
 * Difficulty update: linear rating delta followed by mean reversion.
 * D' = D - 0.5*(G-3); D'' = D0(G) + (D' - D0(G)) * (10-D)/9
 * The reversion pulls extreme difficulties back toward the table mean (~4.9).
 */
function nextDifficulty(D, G) {
  const d0 = INITIAL_DIFFICULTY[G - 1]
  if (!(D > 0)) return d0 // first review: seed from the rating table
  const damped = D - 0.5 * (G - 3)
  const reversion = (10 - clamp(D, 1, 10)) / 9
  return clamp(d0 + (damped - d0) * reversion, 1, 10)
}

/** Stability update for a single review. */
function nextStability({ S, D, R, G, state }) {
  // New/learning/relearning cards still use the initial stability table.
  if (state === STATE.NEW || state === STATE.LEARNING || state === STATE.RELEARNING) {
    const s = INITIAL_STABILITY[G - 1] * (G === RATINGS.EASY ? 1.15 : 1)
    return clamp(s, MIN_STABILITY, MAX_STABILITY)
  }

  const d = clamp(D, 1, 10)

  // Forgetting branch: S' = S / (1 + a*D^-b * (1 + 2*(1-R)))
  if (G === RATINGS.AGAIN) {
    const forgetting = 1 + LAPSE_A * d ** -LAPSE_B * (1 + 2 * (1 - R))
    return clamp(S / forgetting, MIN_STABILITY, MAX_STABILITY)
  }

  // Successful review recall:
  // S' = S * (1 + a*D^-b*((11-S)^c - 1)*(exp(0.8*(1-R)) - 1))
  const bound = Math.max(11 - S, 0.01) // guard fractional powers past 11
  const gain = GROWTH_A * d ** -GROWTH_B
    * (bound ** GROWTH_C - 1)
    * (Math.exp(0.8 * (1 - R)) - 1)

  let factor = 1 + Math.max(gain, 0)
  if (G === RATINGS.HARD) factor = 1 + Math.max(gain, 0) * HARD_MULTIPLIER
  if (G === RATINGS.EASY) factor = 1 + Math.max(gain, 0) * EASY_MULTIPLIER + 0.15
  return clamp(S * factor, MIN_STABILITY, MAX_STABILITY)
}

/** Fixed learning steps; sub-day intervals are fractional days. */
function learningStep(state, G) {
  if (state === STATE.RELEARNING) {
    if (G === RATINGS.AGAIN) return 10 * MINUTE
    if (G === RATINGS.HARD) return 20 * MINUTE
    if (G === RATINGS.GOOD) return 1
    return 4
  }
  // New and Learning share the classic 1m / 10m steps, graduating at 1d / 4d.
  if (G === RATINGS.AGAIN) return MINUTE
  if (G === RATINGS.HARD) return 10 * MINUTE
  if (G === RATINGS.GOOD) return 1
  return 4
}

/**
 * Grade a card. Returns a NEW schedule; `sched` is left untouched.
 * @param {object} sched current schedule
 * @param {number} rating 1=Again, 2=Hard, 3=Good, 4=Easy
 * @param {number} now timestamp of the review
 * @param {{desiredRetention?: number}} opts
 */
export function schedule(sched, rating, now = Date.now(), opts = {}) {
  const s = normalize(sched, now)
  const G = clamp(Math.round(Number(rating) || RATINGS.GOOD), 1, 4)
  const desiredRetention = clamp(
    Number(opts?.desiredRetention ?? s.retention ?? 0.9) || 0.9,
    0.5,
    0.99
  )

  const state = s.state
  const S = s.stability
  const D = s.difficulty
  const R = retrievability(S, s.last, now)

  const difficulty = nextDifficulty(D, G)
  const stability = nextStability({ S, D, R, G, state })

  // State transition.
  let nextState
  if (G === RATINGS.AGAIN) {
    nextState = state === STATE.NEW ? STATE.LEARNING : STATE.RELEARNING
  } else if (state === STATE.NEW || state === STATE.LEARNING || state === STATE.RELEARNING) {
    nextState = (G === RATINGS.GOOD || G === RATINGS.EASY) ? STATE.REVIEW : state
  } else {
    nextState = STATE.REVIEW
  }

  // Interval: fixed steps in learning, retention-derived interval in review.
  let interval
  if (G === RATINGS.AGAIN || nextState === STATE.LEARNING || nextState === STATE.RELEARNING) {
    interval = learningStep(state, G)
  } else {
    // I = 9*S*(1/R - 1); at R=0.9 this simplifies to I ≈ S.
    interval = Math.max(1, Math.round(9 * stability * (1 / desiredRetention - 1)))
    if (G === RATINGS.EASY) interval = Math.max(4, interval)
  }

  const lapsed = G === RATINGS.AGAIN

  return {
    stability: round(stability, 4),
    difficulty: round(difficulty, 4),
    reps: lapsed ? 0 : s.reps + 1,
    lapses: s.lapses + (lapsed ? 1 : 0),
    due: now + interval * DAY,
    last: now,
    interval,
    // Backwards-compatible SM-2-ish ease, derived from difficulty.
    ease: round(clamp(2.5 + (4.9 - difficulty) / 5, 1.3, 3.2), 3),
    streak: lapsed ? 0 : s.streak + 1,
    state: nextState,
    retention: desiredRetention,
  }
}

/** "12d", "10m", "2mo", "1y" —compact interval label. */
export function formatInterval(intervalDays) {
  const d = Number(intervalDays) || 0
  if (d <= 0) return 'now'
  if (d < 1) {
    const minutes = Math.max(1, Math.round(d * 1440))
    if (minutes < 60) return `${minutes}m`
    return `${Math.round(minutes / 60)}h`
  }
  if (d < 30) return `${Math.round(d)}d`
  if (d < 365) {
    const months = d / 30
    return `${months < 10 ? round(months, 1) : Math.round(months)}mo`
  }
  const years = d / 365
  return `${years < 10 ? round(years, 1) : Math.round(years)}y`
}

/** Short summary, e.g. "Stability 12d · Due in 3d". */
export function describeSched(sched = {}) {
  const s = { ...DEFAULT_SCHED, ...(sched || {}) }
  const stability = s.stability > 0 ? formatInterval(s.stability) : '—'
  const days = Math.ceil(((Number(s.due) || Date.now()) - Date.now()) / DAY)
  const due = days <= 0 ? 'Due now' : `Due in ${formatInterval(days)}`
  return `Stability ${stability} · ${due}`
}

/**
 * Rebuild due/interval for a new desired retention while preserving all
 * memory state (stability, difficulty, reps, lapses, state, last, ...).
 */
export function reschedule(sched, desiredRetention) {
  const s = normalize(sched, Date.now())
  const retention = clamp(
    Number(desiredRetention ?? s.retention ?? 0.9) || 0.9,
    0.5,
    0.99
  )
  const stability = Math.max(MIN_STABILITY, s.stability || MIN_STABILITY)
  const interval = Math.max(1, Math.round(9 * stability * (1 / retention - 1)))
  return { ...s, interval, retention, due: Date.now() + interval * DAY }
}
