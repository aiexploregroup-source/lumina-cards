import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  ArrowRight,
  BookOpen,
  Clock3,
  Flame,
  Folder as FolderIcon,
  GraduationCap,
  Layers,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import MarkdownView from '../components/MarkdownView'
import Modal from '../components/Modal'
import { useStore, selectDeckStats, selectDueCards, uid } from '../store/useStore'
import { folderLabel, folderOptions } from '../lib/folders'

const COLORS = ['#8b5cf6', '#22d3ee', '#f472b6', '#f59e0b', '#34d399', '#60a5fa', '#fb7185', '#a3e635']

const RATINGS = {
  1: { label: 'Again', className: 'bg-rose-500/10 text-rose-300' },
  2: { label: 'Hard', className: 'bg-amber-500/10 text-amber-300' },
  3: { label: 'Good', className: 'bg-violet-500/10 text-violet-300' },
  4: { label: 'Easy', className: 'bg-cyan-500/10 text-cyan-300' },
  5: { label: 'Perfect', className: 'bg-emerald-500/10 text-emerald-300' },
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
}

const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.2, 0.7, 0.2, 1] } },
}

const startOfDay = (ts) => {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

const isToday = (ts) => startOfDay(ts) === startOfDay(Date.now())

const timeAgo = (ts) => {
  const seconds = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const computeStreak = (reviews) => {
  if (!reviews.length) return 0
  const days = new Set(reviews.map((r) => startOfDay(r.at)))
  const cursor = new Date()
  if (!days.has(startOfDay(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(startOfDay(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

const plainText = (value = '') =>
  String(value)
    .replace(/[`*_#>~|]/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function ColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLORS.map((color) => (
        <button
          key={color}
          type="button"
          title={color}
          onClick={() => onChange(color)}
          className={`h-8 w-8 rounded-full border-2 transition-all ${
            value === color ? 'scale-110 border-white' : 'border-transparent hover:scale-105'
          }`}
          style={{ background: color, boxShadow: value === color ? `0 0 0 3px ${color}55` : undefined }}
        />
      ))}
    </div>
  )
}

function DeckFields({ form, setForm, folders }) {
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const selectableFolders = folderOptions(folders)
  return (
    <div className="space-y-4">
      <div>
        <label className="label">Deck name</label>
        <input
          autoFocus
          className="input"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="e.g. Organic Chemistry"
        />
      </div>
      <div>
        <label className="label">
          Description <span className="normal-case tracking-normal text-white/25">(optional)</span>
        </label>
        <textarea
          className="input min-h-[88px] resize-y"
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="What will you learn from this deck?"
        />
      </div>
      <div>
        <label className="label">Folder</label>
        <select className="input" value={form.folderId} onChange={(e) => set('folderId', e.target.value)}>
          <option value="">Unfiled</option>
          {selectableFolders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.path}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Accent color</label>
        <ColorPicker value={form.color} onChange={(color) => set('color', color)} />
      </div>
    </div>
  )
}

function GoalRing({ progress }) {
  const radius = 38
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="lumina-goal-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="url(#lumina-goal-gradient)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - progress / 100) }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-display text-lg font-bold text-white">{progress}%</span>
      </div>
    </div>
  )
}

function DeckCard({ deck, stats = {}, preview, folderName, onOpen, onStudy, onEdit, onDelete }) {
  return (
    <motion.div
      variants={item}
      onClick={onOpen}
      className="glass card-hover group relative cursor-pointer overflow-hidden rounded-2xl p-5"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30"
        style={{ background: `linear-gradient(180deg, ${deck.color}66, transparent)` }}
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="h-3 w-3 shrink-0 rounded-full ring-4 ring-white/5"
              style={{ background: deck.color, boxShadow: `0 0 14px ${deck.color}aa` }}
            />
            <h3 className="truncate font-display text-base font-bold text-white">{deck.name}</h3>
          </div>
          {stats.due > 0 ? (
            <span className="chip shrink-0 !border-amber-400/25 !bg-amber-400/10 !text-amber-200">{stats.due} due</span>
          ) : (
            <span className="chip shrink-0 !border-emerald-400/20 !bg-emerald-400/10 !text-emerald-200">On track</span>
          )}
        </div>

        <p className="mt-1.5 line-clamp-1 text-xs text-white/40">{deck.description || 'No description yet'}</p>

        <div className="mt-4 rounded-xl border border-white/5 bg-black/20 p-3">
          <MarkdownView
            content={preview || '*No cards yet — add your first one.*'}
            className="line-clamp-2 text-[13px] text-white/55"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/40">
          <span className="inline-flex items-center gap-1">
            <FolderIcon size={12} /> {folderName}
          </span>
          <span className="inline-flex items-center gap-1">
            <Layers size={12} /> {stats.total || 0} cards
          </span>
          <span className="inline-flex items-center gap-1">
            <BookOpen size={12} /> {stats.learned || 0} learned
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-white/5 pt-4">
          <button
            type="button"
            className="btn-primary !px-3 !py-2 !text-xs"
            onClick={(e) => {
              e.stopPropagation()
              onStudy()
            }}
          >
            <Play size={13} /> Study
          </button>
          <button
            type="button"
            className="btn-ghost !px-3 !py-2 !text-xs"
            onClick={(e) => {
              e.stopPropagation()
              onEdit()
            }}
          >
            <Pencil size={13} /> Edit
          </button>
          <button
            type="button"
            title="Delete deck"
            aria-label={`Delete ${deck.name}`}
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="ml-auto rounded-lg p-2 text-white/35 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const folders = useStore((s) => s.folders)
  const reviews = useStore((s) => s.reviews)
  const dailyGoal = useStore((s) => s.settings.dailyGoal)
  const addDeck = useStore((s) => s.addDeck)
  const updateDeck = useStore((s) => s.updateDeck)
  const deleteDeck = useStore((s) => s.deleteDeck)

  const [newOpen, setNewOpen] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', folderId: '', color: COLORS[0] })
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', description: '', folderId: '', color: COLORS[0] })
  const [deleting, setDeleting] = useState(null)

  const dueCards = useMemo(() => selectDueCards({ cards }), [cards])
  const statsById = useMemo(
    () => Object.fromEntries(decks.map((deck) => [deck.id, selectDeckStats({ cards }, deck.id)])),
    [decks, cards],
  )
  const todayReviews = useMemo(() => reviews.filter((r) => isToday(r.at)).length, [reviews])
  const streak = useMemo(() => computeStreak(reviews), [reviews])
  const recent = useMemo(() => reviews.slice(-8).reverse(), [reviews])
  const topDecks = useMemo(
    () => [...decks].sort((a, b) => (statsById[b.id]?.due || 0) - (statsById[a.id]?.due || 0)).slice(0, 4),
    [decks, statsById],
  )

  const goal = Math.max(1, Number(dailyGoal) || 20)
  const progress = Math.min(100, Math.round((todayReviews / goal) * 100))
  const hour = new Date().getHours()
  const greeting = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 22 ? 'Good evening' : 'Good night'
  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  const folderName = (id) => folderLabel(id, folders) || 'Unfiled'

  const resetForm = () => setForm({ name: '', description: '', folderId: '', color: COLORS[0] })

  const submitNew = (e) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) return toast.error('Give your deck a name first')
    const id = addDeck({
      name,
      description: form.description.trim(),
      folderId: form.folderId || null,
      color: form.color,
    })
    toast.success(`Deck “${name}” created`, { id: uid() })
    resetForm()
    setNewOpen(false)
    navigate(`/deck/${id}`)
  }

  const openEdit = (deck) => {
    setEditing(deck)
    setEditForm({
      name: deck.name,
      description: deck.description || '',
      folderId: deck.folderId || '',
      color: deck.color || COLORS[0],
    })
  }

  const submitEdit = (e) => {
    e.preventDefault()
    if (!editing) return
    const name = editForm.name.trim()
    if (!name) return toast.error('Give your deck a name first')
    updateDeck(editing.id, {
      name,
      description: editForm.description.trim(),
      folderId: editForm.folderId || null,
      color: editForm.color,
    })
    toast.success('Deck updated', { id: uid() })
    setEditing(null)
  }

  const confirmDelete = () => {
    if (!deleting) return
    deleteDeck(deleting.id)
    toast.success(`“${deleting.name}” deleted`, { id: uid() })
    setDeleting(null)
  }

  const statCards = [
    {
      label: 'Total Cards',
      value: cards.length,
      hint: 'across all decks',
      icon: Layers,
      color: 'text-violet-300',
      glow: 'from-violet-500/30',
    },
    {
      label: 'Due Today',
      value: dueCards.length,
      hint: 'ready for review',
      icon: Clock3,
      color: 'text-amber-300',
      glow: 'from-amber-400/25',
    },
    {
      label: 'Decks',
      value: decks.length,
      hint: 'collections in your library',
      icon: BookOpen,
      color: 'text-cyan-300',
      glow: 'from-cyan-400/25',
    },
    {
      label: 'Day Streak',
      value: streak,
      hint: streak ? 'keep the momentum going' : 'start yours today',
      icon: Flame,
      color: 'text-rose-300',
      glow: 'from-rose-400/25',
    },
  ]

  return (
    <motion.div initial="hidden" animate="show" variants={container} className="space-y-8">
      {/* Greeting + quick actions */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <motion.div variants={item} className="min-w-0">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
            <Sparkles size={12} /> {todayLabel}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {greeting},{' '}
            <span className="bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">Learner</span>
          </h1>
          <p className="mt-2 text-sm text-white/45">A little progress every day compounds into mastery.</p>
        </motion.div>
        <motion.div variants={item} className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => setNewOpen(true)}>
            <Plus size={16} /> New Deck
          </button>
          <button type="button" className="btn-ghost" onClick={() => navigate('/study/all')}>
            <Play size={15} /> Study All
          </button>
          <button type="button" className="btn-ghost" onClick={() => navigate('/import-export')}>
            <Upload size={15} /> Import
          </button>
        </motion.div>
      </div>

      {/* Hero stats */}
      <motion.div variants={container} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((stat) => (
          <motion.div
            key={stat.label}
            variants={item}
            className="glass card-hover relative overflow-hidden rounded-2xl p-4 sm:p-5"
          >
            <div
              className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${stat.glow} to-transparent blur-2xl`}
            />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/40">{stat.label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">{stat.value}</p>
                <p className="mt-1 truncate text-[11px] text-white/35">{stat.hint}</p>
              </div>
              <div
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 ${stat.color}`}
              >
                <stat.icon size={19} />
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Daily goal + study overview */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,330px)_1fr]">
        <motion.section variants={item} className="glass rounded-2xl p-5">
          <div className="mb-5 flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/15 text-violet-300">
              <Zap size={16} />
            </div>
            <h2 className="font-display text-base font-semibold text-white">Daily goal</h2>
          </div>
          <div className="flex items-center gap-5">
            <GoalRing progress={progress} />
            <div className="min-w-0">
              <p className="font-display text-2xl font-bold text-white">
                {todayReviews} <span className="text-base font-medium text-white/35">/ {goal}</span>
              </p>
              <p className="mt-0.5 text-xs text-white/45">cards reviewed today</p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                />
              </div>
              <p className="mt-2 text-[11px] text-white/35">
                {progress >= 100 ? 'Goal complete — brilliant work!' : `${Math.max(0, goal - todayReviews)} to go today`}
              </p>
            </div>
          </div>
        </motion.section>

        <motion.section variants={item} className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-500/15 text-cyan-300">
                <GraduationCap size={16} />
              </div>
              <h2 className="font-display text-base font-semibold text-white">Study overview</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/study/all')}
              className="text-xs font-semibold text-violet-300 transition hover:text-violet-200"
            >
              Study all <ArrowRight size={13} className="inline" />
            </button>
          </div>
          {topDecks.length ? (
            <div className="space-y-2.5">
              {topDecks.map((deck) => {
                const stats = statsById[deck.id] || {}
                const pct = stats.total ? Math.round((stats.learned / stats.total) * 100) : 0
                return (
                  <div
                    key={deck.id}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: deck.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-white/90">{deck.name}</p>
                        <span className="shrink-0 text-[11px] text-white/40">
                          {stats.learned || 0}/{stats.total || 0} learned
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, background: deck.color }}
                        />
                      </div>
                    </div>
                    {stats.due > 0 && (
                      <span className="chip shrink-0 !border-amber-400/25 !bg-amber-400/10 !text-amber-200">
                        {stats.due} due
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/study/${deck.id}`)}
                      className="btn-ghost shrink-0 !px-3 !py-1.5 !text-xs"
                    >
                      Study
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-white/35">Create a deck to see your study overview.</p>
          )}
        </motion.section>
      </div>

      {/* Your decks */}
      <motion.section variants={item}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white">Your Decks</h2>
          <span className="text-xs text-white/40">{decks.length} total</span>
        </div>

        {decks.length === 0 ? (
          <div className="glass relative overflow-hidden rounded-2xl px-6 py-14 text-center">
            <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-80 -translate-x-1/2 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="relative mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-cyan-500/10 text-violet-300">
              <Sparkles size={30} />
            </div>
            <h3 className="font-display text-xl font-bold text-white">Your library is waiting</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/45">
              Create your first deck, then add cards or import a file to start building memory that lasts.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-primary" onClick={() => setNewOpen(true)}>
                <Plus size={16} /> Create your first deck
              </button>
              <button type="button" className="btn-ghost" onClick={() => navigate('/import-export')}>
                <Upload size={15} /> Import cards
              </button>
            </div>
          </div>
        ) : (
          <motion.div variants={container} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {decks.map((deck) => {
              const firstCard = cards.find((c) => c.deckId === deck.id)
              return (
                <DeckCard
                  key={deck.id}
                  deck={deck}
                  stats={statsById[deck.id] || {}}
                  preview={firstCard?.front}
                  folderName={folderName(deck.folderId)}
                  onOpen={() => navigate(`/deck/${deck.id}`)}
                  onStudy={() => navigate(`/study/${deck.id}`)}
                  onEdit={() => openEdit(deck)}
                  onDelete={() => setDeleting(deck)}
                />
              )
            })}
          </motion.div>
        )}
      </motion.section>

      {/* Recent activity */}
      <motion.section variants={item} className="glass rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock3 size={16} className="text-cyan-300" />
            <h2 className="font-display text-base font-semibold text-white">Recent activity</h2>
          </div>
          <span className="text-[11px] text-white/35">Last {recent.length} reviews</span>
        </div>
        {recent.length ? (
          <div className="divide-y divide-white/5">
            {recent.map((review) => {
              const rating = RATINGS[review.rating] || RATINGS[3]
              const card = cards.find((c) => c.id === review.cardId)
              const deck = decks.find((d) => d.id === card?.deckId)
              return (
                <div key={review.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${rating.className}`}>
                    {rating.label}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-white/75">{plainText(card?.front) || 'A reviewed card'}</p>
                    <p className="truncate text-[10px] text-white/35">{deck?.name || 'Unknown deck'}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-white/35">{timeAgo(review.at)}</span>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="py-8 text-center">
            <Clock3 size={24} className="mx-auto mb-2 text-white/20" />
            <p className="text-sm text-white/40">No reviews yet — your streak starts with one card.</p>
            <button
              type="button"
              onClick={() => navigate('/study/all')}
              className="btn-ghost mt-4 !py-2 !text-xs"
            >
              <Play size={13} /> Study now
            </button>
          </div>
        )}
      </motion.section>

      {/* New deck */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Create a new deck" width="max-w-lg">
        <form onSubmit={submitNew} className="space-y-5">
          <DeckFields form={form} setForm={setForm} folders={folders} />
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setNewOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Plus size={15} /> Create deck
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit deck */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit deck" width="max-w-lg">
        <form onSubmit={submitEdit} className="space-y-5">
          <DeckFields form={editForm} setForm={setEditForm} folders={folders} />
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete deck */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete deck?" width="max-w-md">
        {deleting && (
          <div className="space-y-5">
            <p className="text-sm leading-relaxed text-white/60">
              You're about to delete <span className="font-semibold text-white">{deleting.name}</span>. This also removes{' '}
              <span className="font-semibold text-white">{statsById[deleting.id]?.total || 0} cards</span> and their review
              history. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDeleting(null)}>
                Cancel
              </button>
              <button type="button" className="btn-danger" onClick={confirmDelete}>
                <Trash2 size={15} /> Delete deck
              </button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  )
}
