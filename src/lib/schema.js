// Defensive normalisation for every collection that enters the app.
// Imported files, backups and disk manifests are untrusted input: they must
// never be able to crash a selector or escape a filesystem path on save.

export const LIMITS = {
  maxText: 200_000,
  maxTagLength: 80,
  maxTags: 40,
  maxAttachments: 40,
  maxNameLength: 200,
  maxCards: 20_000,
  maxDeckLimit: 999,
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/

export const newId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 24)
  return Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4)
}

const safeId = (value) => {
  const id = String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '')
  return SAFE_ID.test(id) ? id : newId()
}

const text = (value, max = LIMITS.maxText) => String(value ?? '').slice(0, max).trim()
const number = (value, fallback, min = -Infinity, max = Infinity) => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}
const bool = (value, fallback = false) => (typeof value === 'boolean' ? value : fallback)
const color = (value, fallback = '#8b5cf6') => (HEX_COLOR.test(String(value || '')) ? String(value) : fallback)
const idOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null
  return safeId(value)
}

const tags = (value) => (Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[;,|]/) : [])
  .map((t) => text(t, LIMITS.maxTagLength))
  .filter(Boolean)
  .slice(0, LIMITS.maxTags)

const attachments = (value) => (Array.isArray(value) ? value : [])
  .map((a) => text(a, LIMITS.maxText))
  .filter((a) => /^(data:|https?:\/\/|media\/)/.test(a))
  .slice(0, LIMITS.maxAttachments)

const deckLimits = (value) => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const out = {}
  for (const [rawId, rawValue] of Object.entries(source)) {
    const id = String(rawId).replace(/[^A-Za-z0-9_-]/g, '')
    if (!SAFE_ID.test(id) || rawValue == null || rawValue === '') continue
    const n = number(rawValue, null, 1, LIMITS.maxDeckLimit)
    if (n !== null) out[id] = Math.round(n)
  }
  return out
}

export const DEFAULT_SETTINGS = {
  dailyGoal: 20,
  deckLimits: {},
  theme: 'dark',
  showHints: true,
  autoAdvance: false,
  sidebarCollapsed: false,
  retention: 0.9,
}

export function normalizeSettings(value) {
  const s = value && typeof value === 'object' ? value : {}
  return {
    dailyGoal: number(s.dailyGoal, DEFAULT_SETTINGS.dailyGoal, 1, 500),
    deckLimits: deckLimits(s.deckLimits),
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : DEFAULT_SETTINGS.theme,
    showHints: bool(s.showHints, DEFAULT_SETTINGS.showHints),
    autoAdvance: bool(s.autoAdvance, DEFAULT_SETTINGS.autoAdvance),
    sidebarCollapsed: bool(s.sidebarCollapsed, DEFAULT_SETTINGS.sidebarCollapsed),
    retention: number(s.retention, DEFAULT_SETTINGS.retention, 0.5, 0.99),
  }
}

function normalizeSched(value, now) {
  const s = value && typeof value === 'object' ? value : {}
  return {
    stability: number(s.stability, 0, 0, 36500),
    difficulty: number(s.difficulty, 0, 0, 10),
    ease: number(s.ease, 2.5, 1.3, 3.5),
    interval: number(s.interval, 0, 0, 36500),
    reps: number(s.reps, 0, 0, 1_000_000),
    lapses: number(s.lapses, 0, 0, 1_000_000),
    due: number(s.due, now, 0, 4102444800000),
    last: s.last === null || s.last === undefined ? null : number(s.last, null, 0, 4102444800000),
    streak: number(s.streak, 0, 0, 1_000_000),
    state: number(s.state, 0, 0, 3),
    retention: number(s.retention, 0.9, 0.5, 0.99),
  }
}

function normalizeFolder(value) {
  const f = value && typeof value === 'object' ? value : {}
  return { id: safeId(f.id), name: text(f.name, LIMITS.maxNameLength) || 'Untitled folder', color: color(f.color), parentId: idOrNull(f.parentId), createdAt: number(f.createdAt, Date.now(), 0) }
}

function normalizeDeck(value) {
  const d = value && typeof value === 'object' ? value : {}
  return { id: safeId(d.id), name: text(d.name, LIMITS.maxNameLength) || 'Untitled deck', folderId: idOrNull(d.folderId), description: text(d.description), color: color(d.color), createdAt: number(d.createdAt, Date.now(), 0) }
}

function normalizeCard(value, now) {
  const c = value && typeof value === 'object' ? value : {}
  return {
    id: safeId(c.id),
    deckId: safeId(c.deckId),
    front: text(c.front ?? c.question),
    back: text(c.back ?? c.answer),
    tags: tags(c.tags),
    attachments: attachments(c.attachments),
    sched: normalizeSched(c.sched, now),
    createdAt: number(c.createdAt, now, 0),
  }
}

function normalizeReview(value) {
  const r = value && typeof value === 'object' ? value : {}
  return { id: safeId(r.id), cardId: safeId(r.cardId), rating: number(r.rating, 1, 1, 4), at: number(r.at, Date.now(), 0) }
}

const list = (value, mapper, max) => (Array.isArray(value) ? value : []).slice(0, max).map(mapper)

/** Return a safe, complete collection. Never throws on malformed input. */
export function normalizeCollection(data) {
  const source = data && typeof data === 'object' ? data : {}
  const now = Date.now()
  return {
    folders: list(source.folders, normalizeFolder, LIMITS.maxCards),
    decks: list(source.decks, normalizeDeck, LIMITS.maxCards),
    cards: list(source.cards, (c) => normalizeCard(c, now), LIMITS.maxCards).filter((c) => c.front && c.back && c.deckId),
    reviews: list(source.reviews, normalizeReview, LIMITS.maxCards * 4),
    settings: normalizeSettings(source.settings),
  }
}
