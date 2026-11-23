import { create } from 'zustand'
import { schedule, makeSched } from '../lib/scheduler'
import { descendantsOf } from '../lib/folders'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export { makeSched }

const DEFAULT_SETTINGS = { dailyGoal: 20, theme: 'dark', showHints: true, autoAdvance: false, sidebarCollapsed: false, retention: 0.9 }

// A fresh collection starts completely empty — no demo decks or sample cards.
const seed = () => ({
  folders: [],
  decks: [],
  cards: [],
  reviews: [],
  settings: { ...DEFAULT_SETTINGS },
})

export const useStore = create((set) => ({
  ...seed(),
  hydrated: false,
  setHydrated: () => set({ hydrated: true }),

  // Loaded from the user's chosen local folder (never from browser storage).
  hydrateFromDisk: (data) =>
    set({
      folders: Array.isArray(data.folders) ? data.folders : [],
      decks: Array.isArray(data.decks) ? data.decks : [],
      cards: Array.isArray(data.cards) ? data.cards : [],
      reviews: Array.isArray(data.reviews) ? data.reviews : [],
      settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
      hydrated: true,
    }),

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
          return {
            folders: s.folders.filter((f) => !doomed.has(f.id)),
            decks: s.decks.filter((d) => !decksToDelete.has(d.id)),
            cards: s.cards.filter((c) => !cardsToDelete.has(c.id)),
            reviews: s.reviews.filter((r) => !cardsToDelete.has(r.cardId)),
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
          return {
            decks: s.decks.filter((d) => d.id !== id),
            cards: s.cards.filter((c) => !cardsToDelete.has(c.id)),
            reviews: s.reviews.filter((r) => !cardsToDelete.has(r.cardId)),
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
          if (mode === 'replace') return { folders: data.folders || [], decks: data.decks || [], cards: data.cards || [], reviews: data.reviews || [] }
          const mergeById = (a, b) => {
            const map = new Map(a.map((x) => [x.id, x]))
            b.forEach((x) => map.set(x.id, x))
            return [...map.values()]
          }
          return {
            folders: mergeById(s.folders, data.folders || []),
            decks: mergeById(s.decks, data.decks || []),
            cards: mergeById(s.cards, data.cards || []),
            reviews: [...s.reviews, ...(data.reviews || [])],
          }
        }),
      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
  resetAll: () => set({ ...seed(), reviews: [] }),
}))

// ---------- Selectors ----------
export const selectDueCards = (s, deckId) =>
  s.cards.filter((c) => (!deckId || c.deckId === deckId) && c.sched.due <= Date.now())

export const selectDeckStats = (s, deckId) => {
  const cards = s.cards.filter((c) => c.deckId === deckId)
  const due = cards.filter((c) => c.sched.due <= Date.now()).length
  const learned = cards.filter((c) => c.sched.reps >= 2).length
  const mastered = cards.filter((c) => c.sched.interval >= 21).length
  return { total: cards.length, due, learned, mastered }
}
