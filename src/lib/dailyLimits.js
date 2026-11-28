// src/lib/dailyLimits.js
// Per-deck daily card counts and SRS-based queue ordering.
// Pure functions only: no store imports, no side effects, injectable `now`.

const dueAt = (card) => (Number.isFinite(card?.sched?.due) ? card.sched.due : 0)

/** Local midnight of the day containing `ts`. */
export function startOfLocalDay(ts) {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/**
 * Distinct cards reviewed today, grouped by deck.
 * Reviews for deleted or moved cards are ignored; rating a card twice counts once.
 */
export function reviewsTodayByDeck(reviews, cards, now = Date.now()) {
  const start = startOfLocalDay(now)
  const cardById = new Map((Array.isArray(cards) ? cards : []).map((c) => [c.id, c]))
  const seen = new Map()

  for (const review of Array.isArray(reviews) ? reviews : []) {
    const at = Number(review?.at)
    if (!Number.isFinite(at) || at < start) continue
    const card = cardById.get(review?.cardId)
    if (!card) continue
    let ids = seen.get(card.deckId)
    if (!ids) {
      ids = new Set()
      seen.set(card.deckId, ids)
    }
    ids.add(card.id)
  }

  const out = new Map()
  for (const [deckId, ids] of seen) out.set(deckId, ids.size)
  return out
}

/** Cards still allowed today for one deck. No valid limit means unlimited. */
export function remainingForDeck(limit, studiedToday = 0) {
  const n = Number(limit)
  if (!Number.isFinite(n) || n <= 0) return Infinity
  return Math.max(0, Math.floor(n) - (Number(studiedToday) || 0))
}

/**
 * SRS priority: most overdue first, then weaker / harder memories (more lapses,
 * lower stability), then older cards. Only the input order changes.
 */
export function srsPriority(cards) {
  return (Array.isArray(cards) ? cards : []).slice().sort((a, b) => {
    const da = dueAt(a)
    const db = dueAt(b)
    if (da !== db) return da - db
    const la = Number(a?.sched?.lapses) || 0
    const lb = Number(b?.sched?.lapses) || 0
    if (la !== lb) return lb - la
    const sa = Number(a?.sched?.stability) || 0
    const sb = Number(b?.sched?.stability) || 0
    if (sa !== sb) return sa - sb
    return (Number(a?.createdAt) || 0) - (Number(b?.createdAt) || 0)
  })
}

/**
 * Take at most the remaining daily allowance for each deck from an ordered
 * queue. Decks without a limit are left uncapped.
 */
export function applyDailyLimits(cards, limits = {}, studiedToday = new Map()) {
  const source = limits && typeof limits === 'object' && !Array.isArray(limits) ? limits : {}
  const left = new Map()
  const out = []

  for (const card of Array.isArray(cards) ? cards : []) {
    const id = card?.deckId
    const limit = Number(source[id])
    if (!Number.isFinite(limit) || limit <= 0) {
      out.push(card)
      continue
    }
    if (!left.has(id)) left.set(id, remainingForDeck(limit, studiedToday.get(id) || 0))
    const allowance = left.get(id)
    if (allowance > 0) {
      out.push(card)
      left.set(id, allowance - 1)
    }
  }
  return out
}
