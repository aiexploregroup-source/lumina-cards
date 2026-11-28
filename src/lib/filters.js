// src/lib/filters.js
// Pure helpers for custom/filtered study sessions.

import { srsPriority } from './dailyLimits'

/** Learning stage, consistent with stats.mastery(). */
export function stageOf(card) {
  const s = card?.sched || {}
  const reps = Number(s.reps) || 0
  const interval = Number(s.interval) || 0
  const state = Number(s.state) || 0
  if (reps === 0) return 'new'
  if (interval >= 21) return 'mastered'
  if (state === 1 || state === 3) return 'learning'
  if (state === 2 || interval >= 1) return 'review'
  return 'new'
}

const shuffle = (list) => {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Build a custom study queue. Filters combine with AND; multiple tags match ANY.
 * `dueOnly` excludes cards whose SRS due date is in the future.
 */
export function filterCards(cards = [], filters = {}, now = Date.now()) {
  const {
    deckId = '',
    tags = [],
    stage = 'all',
    dueOnly = true,
    limit = 0,
    sort = 'srs',
  } = filters || {}

  const needles = (Array.isArray(tags) ? tags : String(tags || '').split(/[;,|]/))
    .map((t) => String(t).trim().toLowerCase())
    .filter(Boolean)

  let out = (Array.isArray(cards) ? cards : []).filter((card) => {
    if (deckId && card?.deckId !== deckId) return false

    if (needles.length) {
      const cardTags = (Array.isArray(card?.tags) ? card.tags : []).map((t) => String(t).toLowerCase())
      if (!needles.some((n) => cardTags.some((t) => t.includes(n)))) return false
    }

    if (stage !== 'all' && stageOf(card) !== stage) return false

    if (dueOnly) {
      const due = Number(card?.sched?.due)
      if (!Number.isFinite(due) || due > now) return false
    }

    return true
  })

  if (sort === 'due') {
    out = out.slice().sort((a, b) => Number(a?.sched?.due) - Number(b?.sched?.due))
  } else if (sort === 'random') {
    out = shuffle(out)
  } else {
    out = srsPriority(out)
  }

  const n = Number(limit)
  if (Number.isFinite(n) && n > 0) out = out.slice(0, Math.floor(n))
  return out
}
