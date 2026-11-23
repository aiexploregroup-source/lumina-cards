// src/lib/stats.js
// Aggregate helpers for reviews, cards and study history.
// Plain JS, no dependencies. Dates are bucketed in the user's local timezone.

const DAY = 86400000

const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const round = (n, places = 2) => {
  const f = 10 ** places
  return Math.round(n * f) / f
}

/** Accept numbers, Date objects or timestamp strings. */
function toTimestamp(value) {
  if (value == null) return NaN
  const t = value instanceof Date ? value.getTime() : Number(value)
  if (Number.isFinite(t)) return t
  if (typeof value === 'string') return Date.parse(value)
  return NaN
}

/** Local calendar day key: YYYY-MM-DD */
function dateKey(ts) {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Local midnight of the day containing `ts`. */
function startOfDay(ts) {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** Add calendar days (DST-safe thanks to setDate). */
function addDays(ts, n) {
  const d = new Date(ts)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Number of calendar days between two timestamps. */
function dayDiff(a, b) {
  return Math.round((startOfDay(a) - startOfDay(b)) / DAY)
}

/** Map of YYYY-MM-DD -> review count. */
function countByDay(reviews) {
  const counts = new Map()
  const list = Array.isArray(reviews) ? reviews : []
  for (const review of list) {
    const ts = toTimestamp(review?.at ?? review?.date ?? review?.time)
    if (!Number.isFinite(ts)) continue
    const key = dateKey(ts)
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return counts
}

/** Midnight of the most recent Sunday (start of the heatmap week). */
function startOfWeek(ts) {
  const d = new Date(startOfDay(ts))
  d.setDate(d.getDate() - d.getDay())
  return d.getTime()
}

/**
 * Consecutive-day study streak. Today counts; if nothing has been done yet
 * today, yesterday is used as the anchor so an unbroken streak isn't lost.
 */
export function streakDays(reviews = []) {
  const counts = countByDay(reviews)
  if (!counts.size) return 0

  const today = startOfDay(Date.now())
  let cursor = counts.has(dateKey(today)) ? today : addDays(today, -1)

  let streak = 0
  while (counts.has(dateKey(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

/** Last `days` days as [{ date: 'YYYY-MM-DD', count }], oldest first. */
export function reviewsByDay(reviews = [], days = 14) {
  const counts = countByDay(reviews)
  const n = clamp(Math.floor(Number(days) || 14), 1, 3650)
  const today = startOfDay(Date.now())

  const out = []
  for (let i = n - 1; i >= 0; i -= 1) {
    const ts = addDays(today, -i)
    out.push({ date: dateKey(ts), count: counts.get(dateKey(ts)) || 0 })
  }
  return out
}

/**
 * GitHub-style heatmap: an array of weeks, each with 7 day cells
 * { date, count, level } where level is 0..4.
 */
export function heatmap(reviews = [], weeks = 12) {
  const counts = countByDay(reviews)
  const n = clamp(Math.floor(Number(weeks) || 12), 1, 260)
  const today = startOfDay(Date.now())
  const start = addDays(startOfWeek(today), -(n - 1) * 7)

  // Fixed thresholds keep the scale stable as history grows.
  const level = (count) => {
    if (count <= 0) return 0
    if (count < 3) return 1
    if (count < 6) return 2
    if (count < 10) return 3
    return 4
  }

  const result = []
  for (let w = 0; w < n; w += 1) {
    const week = []
    for (let d = 0; d < 7; d += 1) {
      const ts = addDays(start, w * 7 + d)
      const count = counts.get(dateKey(ts)) || 0
      week.push({ date: dateKey(ts), count, level: level(count) })
    }
    result.push(week)
  }
  return result
}

/** Cards due per calendar day for the next `days` days (overdue => today). */
export function forecast(cards = [], days = 7) {
  const n = clamp(Math.floor(Number(days) || 7), 1, 3650)
  const today = startOfDay(Date.now())
  const counts = new Map()

  const list = Array.isArray(cards) ? cards : []
  for (const card of list) {
    const ts = toTimestamp(card?.sched?.due ?? card?.due)
    if (!Number.isFinite(ts)) continue
    const offset = dayDiff(ts, today)
    if (offset < 0 || offset >= n) continue // overdue folds into today
    const key = dateKey(addDays(today, offset))
    counts.set(key, (counts.get(key) || 0) + 1)
  }

  const out = []
  for (let i = 0; i < n; i += 1) {
    const ts = addDays(today, i)
    out.push({ date: dateKey(ts), count: counts.get(dateKey(ts)) || 0 })
  }
  return out
}

/** Break cards down by learning stage. Categories are mutually exclusive. */
export function mastery(cards = []) {
  const out = { new: 0, learning: 0, review: 0, mastered: 0, total: 0 }
  const list = Array.isArray(cards) ? cards : []

  for (const card of list) {
    if (!card) continue
    const s = card.sched || card
    const reps = Math.max(0, Number(s.reps) || 0)
    const interval = Math.max(0, Number(s.interval) || 0)
    const state = Number(s.state) || 0

    out.total += 1
    if (reps === 0) {
      out.new += 1
    } else if (interval >= 21) {
      out.mastered += 1
    } else if (state === 1 || state === 3) {
      out.learning += 1
    } else if (state === 2 || interval >= 1) {
      out.review += 1
    } else {
      out.new += 1
    }
  }
  return out
}

/** Rough seconds per review when the review record has no explicit duration. */
function estimateReviewSeconds(review) {
  const explicit = toTimestamp(review?.duration ?? review?.timeSpent ?? review?.seconds)
  if (Number.isFinite(explicit) && explicit >= 0) return explicit
  switch (Number(review?.rating)) {
    case 1: return 12 // Again: re-reading the answer
    case 2: return 10
    case 3: return 7
    case 4: return 5
    default: return 8
  }
}

/** Average rating plus a total-time estimate (in seconds and minutes). */
export function productivity(reviews = []) {
  const list = Array.isArray(reviews) ? reviews : []
  const ratings = list
    .map((r) => Number(r?.rating))
    .filter((n) => Number.isFinite(n) && n > 0)

  const averageRating = ratings.length
    ? round(ratings.reduce((a, b) => a + b, 0) / ratings.length, 2)
    : 0

  const totalTime = list.reduce((sum, r) => sum + estimateReviewSeconds(r), 0)

  return {
    count: list.length,
    averageRating,
    totalTime, // seconds
    totalTimeMinutes: round(totalTime / 60, 1),
    averageTime: list.length ? round(totalTime / list.length, 1) : 0,
  }
}
