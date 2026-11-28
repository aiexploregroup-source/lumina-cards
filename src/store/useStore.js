import { create } from 'zustand'
import { schedule, makeSched } from '../lib/scheduler'
import { descendantsOf } from '../lib/folders'
import { applyDailyLimits, remainingForDeck, reviewsTodayByDeck, srsPriority } from '../lib/dailyLimits'
import { normalizeCollection, normalizeSettings, DEFAULT_SETTINGS, newId } from '../lib/schema'

export const uid = newId

export { makeSched }

// A fresh collection starts completely empty — no demo decks or sample cards.
const seed = () => ({
  folders: [],
  decks: [],
  cards: [],
  reviews: [],
  settings: { ...DEFAULT_SETTINGS, deckLimits: { ...DEFAULT_SETTINGS.deckLimits } },
})

export const useStore = create((set) => ({
  ...seed(),
  hydrated: false,
  setHydrated: () => set({ hydrated: true }),

  // Loaded from the user's chosen local folder (never from browser storage).
  hydrateFromDisk: (data) =>
    set({ ...normalizeCollection(data), hydrated: true }),

      // ---------- Folders ----------
      addFolder: (name, color = '#8b5cf6', parentId = null) =>
        set((s) => ({ folders: [...s.folders, { id: uid(), name, color, parentId, createdAt: Date.now() }] })),
      updateFolder: (id, patch) =>
        set((s) => {
          // A folder cannot become its own descendant.
          if (patch.parentId && descendantsOf(id, s.folders).has(patch.parentId)) return {}
          return { folders: s.folders.map((f) => (f.id === id ? { ...f, ...patch } : f)) }
        }),
      deleteFolder: (id) =>
        set((s) => {
          const doomed = descendantsOf(id, s.folders)
          const decksToDelete = new Set(s.decks.filter((d) => doomed.has(d.folderId)).map((d) => d.id))
          const cardsToDelete = new Set(s.cards.filter((c) => decksToDelete.has(c.deckId)).map((c) => c.id))
          const deckLimits = { ...s.settings.deckLimits }
          decksToDelete.forEach((deckId) => delete deckLimits[deckId])
          return {
            folders: s.folders.filter((f) => !doomed.has(f.id)),
            decks: s.decks.filter((d) => !decksToDelete.has(d.id)),
            cards: s.cards.filter((c) => !cardsToDelete.has(c.id)),
            reviews: s.reviews.filter((r) => !cardsToDelete.has(r.cardId)),
            settings: { ...s.settings, deckLimits },
          }
        }),

      // ---------- Decks ----------
      addDeck: ({ name, folderId = null, description = '', color = '#8b5cf6' }) => {
        const id = uid()
        set((s) => ({ decks: [...s.decks, { id, name, folderId, description, color, createdAt: Date.now() }] }))
        return id
      },
      updateDeck: (id, patch) => set((s) => ({ decks: s.decks.map((d) => (d.id === id ? { ...d, ...patch } : d)) })),
      deleteDeck: (id) =>
        set((s) => {
          const cardsToDelete = new Set(s.cards.filter((c) => c.deckId === id).map((c) => c.id))
          const deckLimits = { ...s.settings.deckLimits }
          delete deckLimits[id]
          return {
            decks: s.decks.filter((d) => d.id !== id),
            cards: s.cards.filter((c) => !cardsToDelete.has(c.id)),
            reviews: s.reviews.filter((r) => !cardsToDelete.has(r.cardId)),
            settings: { ...s.settings, deckLimits },
          }
        }),

      // ---------- Cards ----------
      addCard: ({ deckId, front, back, tags = [], attachments = [] }) => {
        const card = { id: uid(), deckId, front, back, tags, attachments, sched: makeSched(), createdAt: Date.now() }
        set((s) => ({ cards: [...s.cards, card] }))
        return card.id
      },
      updateCard: (id, patch) => set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      deleteCard: (id) => set((s) => ({ cards: s.cards.filter((c) => c.id !== id) })),
      moveCard: (id, deckId) => set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, deckId } : c)) })),
      resetCard: (id) => set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, sched: makeSched() } : c)) })),

      // FSRS-4.5 inspired scheduler — computes memory stability & difficulty.
      reviewCard: (id, rating) =>
        set((s) => {
          const now = Date.now()
          return {
            cards: s.cards.map((c) =>
              c.id === id
                ? { ...c, sched: schedule(c.sched || makeSched(now), rating, now, { desiredRetention: s.settings.retention ?? 0.9 }) }
                : c
            ),
            reviews: [...s.reviews, { id: uid(), cardId: id, rating, at: now }],
          }
        }),

      // ---------- Bulk import / settings ----------
      importData: (data, mode = 'merge') =>
        set((s) => {
          const incoming = normalizeCollection(data)
          if (mode === 'replace') return incoming
          const mergeById = (a, b) => {
            const map = new Map(a.map((x) => [x.id, x]))
            b.forEach((x) => map.set(x.id, x))
            return [...map.values()]
          }
          return {
            folders: mergeById(s.folders, incoming.folders),
            decks: mergeById(s.decks, incoming.decks),
            cards: mergeById(s.cards, incoming.cards),
            reviews: [...s.reviews, ...incoming.reviews],
          }
        }),
      setSetting: (key, value) => set((s) => ({ settings: normalizeSettings({ ...s.settings, [key]: value }) })),
  resetAll: () => set({ ...seed(), reviews: [] }),
}))

// ---------- Selectors ----------
const dueAt = (card) => (Number.isFinite(card?.sched?.due) ? card.sched.due : 0)

export const selectDueCards = (s, deckId, now = Date.now()) =>
  s.cards.filter((c) => (!deckId || c.deckId === deckId) && dueAt(c) <= now)

export const selectDeckStats = (s, deckId) => {
  const cards = s.cards.filter((c) => c.deckId === deckId)
  const due = cards.filter((c) => dueAt(c) <= Date.now()).length
  const learned = cards.filter((c) => Number(c?.sched?.reps) >= 2).length
  const mastered = cards.filter((c) => Number(c?.sched?.interval) >= 21).length
  return { total: cards.length, due, learned, mastered }
}

/**
 * Due cards ordered by SRS priority and capped by each deck's daily count.
 * Pass `bypassLimit: true` for an explicit "study all" action.
 */
export const selectStudyQueue = (s, deckId, options = {}) => {
  const cards = s.cards || []
  const now = options.now ?? Date.now()
  const ordered = srsPriority(selectDueCards({ cards }, deckId, now))
  if (options.bypassLimit) return ordered
  const studied = reviewsTodayByDeck(s.reviews, cards, now)
  return applyDailyLimits(ordered, s.settings?.deckLimits || {}, studied)
}

/** Cards still available today, per deck, capped by that deck's daily count. */
export const selectRemainingByDeck = (s, deckIds = [], options = {}) => {
  const cards = s.cards || []
  const now = options.now ?? Date.now()
  const studied = reviewsTodayByDeck(s.reviews, cards, now)
  const limits = s.settings?.deckLimits || {}
  const out = {}
  for (const id of deckIds) {
    const due = selectDueCards({ cards }, id, now).length
    out[id] = Math.min(due, remainingForDeck(limits[id], studied.get(id) || 0))
  }
  return out
}

/** Total cards still available today in a deck, or across all decks. */
export const selectRemainingToday = (s, deckId, options = {}) => {
  const ids = deckId
    ? [deckId]
    : (s.decks || []).map((d) => d.id)
  const byDeck = selectRemainingByDeck(s, ids, options)
  return ids.reduce((sum, id) => sum + (byDeck[id] || 0), 0)
}
