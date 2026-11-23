import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Download,
  Folder as FolderIcon,
  GraduationCap,
  Layers,
  LayoutGrid,
  List,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react'
import MarkdownView from '../components/MarkdownView'
import CardEditor from '../components/CardEditor'
import Modal from '../components/Modal'
import { useStore, selectDeckStats, selectDueCards, uid } from '../store/useStore'
import { folderLabel, folderOptions } from '../lib/folders'
import { formatInterval } from '../lib/scheduler'

const COLORS = ['#8b5cf6', '#22d3ee', '#f472b6', '#f59e0b', '#34d399', '#60a5fa', '#fb7185', '#a3e635']

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
}

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.2, 0.7, 0.2, 1] } },
}

const parseTags = (value = '') =>
  [...new Set(String(value).split(',').map((tag) => tag.trim()).filter(Boolean))]

const dueInfo = (due) => {
  const diff = Number(due) - Date.now()
  if (!Number.isFinite(diff)) return { label: 'New', className: 'text-white/45' }
  if (diff <= 0) {
    return diff < -86400000
      ? { label: 'Overdue', className: 'text-rose-300 !border-rose-400/25 !bg-rose-500/10' }
      : { label: 'Due now', className: 'text-amber-200 !border-amber-400/25 !bg-amber-500/10' }
  }
  if (diff < 86400000) {
    return {
      label: `Due in ${formatInterval(diff / 86400000)}`,
      className: 'text-cyan-200 !border-cyan-400/20 !bg-cyan-500/10',
    }
  }
  const days = Math.ceil(diff / 86400000)
  return {
    label: days === 1 ? 'Due tomorrow' : `Due in ${days}d`,
    className: 'text-cyan-200 !border-cyan-400/20 !bg-cyan-500/10',
  }
}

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

function CardFormFields({ front, setFront, back, setBack, tags, setTags }) {
  return (
    <div className="space-y-4">
      <CardEditor
        label="Front"
        value={front}
        onChange={setFront}
        minHeight={200}
        placeholder="What do you want to remember? Markdown, LaTeX and emoji welcome 🎉"
      />
      <CardEditor
        label="Back"
        value={back}
        onChange={setBack}
        minHeight={220}
        placeholder="The answer or explanation — add :rocket: or 📚 to make it memorable"
      />
      <div>
        <label className="label">Tags</label>
        <input
          className="input"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="math, algebra, chapter-1"
        />
        <p className="mt-1.5 text-[11px] text-white/35">Separate multiple tags with commas.</p>
      </div>
    </div>
  )
}

function CardTile({ card, deckColor, view, selected, onToggle, onEdit, onDelete, onReset, onTag }) {
  const due = dueInfo(card.sched?.due)
  const interval = card.sched?.interval ? formatInterval(card.sched.interval) : 'New card'

  return (
    <motion.div
      variants={cardVariants}
      layout
      onClick={onEdit}
      className="glass card-hover group relative cursor-pointer overflow-hidden rounded-2xl p-4"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-20"
        style={{ background: `linear-gradient(180deg, ${deckColor}, transparent)` }}
      />
      <div className="relative flex items-center gap-2">
        <input
          type="checkbox"
          checked={selected}
          onClick={(e) => e.stopPropagation()}
          onChange={onToggle}
          aria-label={`Select card ${card.id}`}
          className="h-4 w-4 shrink-0 cursor-pointer rounded border-white/20 bg-white/5 accent-violet-500"
        />
        <span className={`chip !py-0.5 ${due.className}`}>
          <Clock3 size={11} /> {due.label}
        </span>
        <span className="chip !py-0.5">
          <CalendarClock size={11} /> {interval}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            title="Reset progress"
            onClick={(e) => {
              e.stopPropagation()
              onReset()
            }}
            className="rounded-lg p-1.5 text-white/35 transition hover:bg-white/10 hover:text-cyan-300"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            title="Edit card"
            onClick={(e) => {
              e.stopPropagation()
              onEdit()
            }}
            className="rounded-lg p-1.5 text-white/35 transition hover:bg-white/10 hover:text-white"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            title="Delete card"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="rounded-lg p-1.5 text-white/35 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div
        className={`relative mt-3 grid gap-3 ${
          view === 'grid' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        <div className="min-w-0 rounded-xl border border-white/5 bg-black/20 p-3">
          <p className="mb-1 text-[9px] font-bold uppercase tracking-widest text-violet-300/80">Front</p>
          <MarkdownView content={card.front} className="line-clamp-4 text-[13px]" />
        </div>
        <div className="min-w-0 rounded-xl border border-white/5 bg-black/20 p-3">
          <p className="mb-1 text-[9px] font-bold uppercase tracking-widest text-cyan-300/80">Back</p>
          <div className="max-h-20 overflow-hidden transition-all duration-300 group-hover:max-h-56">
            <MarkdownView content={card.back} className="line-clamp-4 text-[13px] text-white/60 group-hover:text-white/85" />
          </div>
        </div>
      </div>

      <div className="relative mt-3 flex flex-wrap items-center gap-1.5">
        {card.tags?.length ? (
          card.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onTag(tag)
              }}
              className="chip transition hover:border-violet-500/40 hover:text-violet-200"
              title={`Filter by ${tag}`}
            >
              <Tag size={10} /> {tag}
            </button>
          ))
        ) : (
          <span className="text-[11px] italic text-white/25">No tags</span>
        )}
      </div>
    </motion.div>
  )
}

export default function DeckPage() {
  const { deckId } = useParams()
  const navigate = useNavigate()

  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const folders = useStore((s) => s.folders)
  const addCard = useStore((s) => s.addCard)
  const updateCard = useStore((s) => s.updateCard)
  const deleteCard = useStore((s) => s.deleteCard)
  const moveCard = useStore((s) => s.moveCard)
  const resetCard = useStore((s) => s.resetCard)
  const updateDeck = useStore((s) => s.updateDeck)
  const deleteDeck = useStore((s) => s.deleteDeck)

  const [search, setSearch] = useState('')
  const [activeTag, setActiveTag] = useState(null)
  const [sortBy, setSortBy] = useState('newest')
  const [view, setView] = useState('grid')
  const [selected, setSelected] = useState(() => new Set())
  const [bulkTarget, setBulkTarget] = useState('')

  const [showAdd, setShowAdd] = useState(false)
  const [newFront, setNewFront] = useState('')
  const [newBack, setNewBack] = useState('')
  const [newTags, setNewTags] = useState('')

  const [editingCard, setEditingCard] = useState(null)
  const [editFront, setEditFront] = useState('')
  const [editBack, setEditBack] = useState('')
  const [editTags, setEditTags] = useState('')

  const [showDeckEdit, setShowDeckEdit] = useState(false)
  const [deckForm, setDeckForm] = useState({ name: '', description: '', folderId: '', color: COLORS[0] })
  const [deleteCardTarget, setDeleteCardTarget] = useState(null)
  const [showDeleteDeck, setShowDeleteDeck] = useState(false)
  const [showBulkDelete, setShowBulkDelete] = useState(false)

  const stats = useMemo(() => selectDeckStats({ cards }, deckId), [cards, deckId])
  const dueCount = useMemo(() => selectDueCards({ cards }, deckId).length, [cards, deckId])
  const deck = decks.find((d) => d.id === deckId)
  const deckCards = useMemo(() => cards.filter((c) => c.deckId === deckId), [cards, deckId])
  const tags = useMemo(
    () => [...new Set(deckCards.flatMap((c) => c.tags || []))].sort((a, b) => a.localeCompare(b)),
    [deckCards],
  )

  const visibleCards = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = deckCards.filter((card) => {
      const matchesQuery =
        !query || `${card.front} ${card.back} ${(card.tags || []).join(' ')}`.toLowerCase().includes(query)
      const matchesTag = !activeTag || (card.tags || []).includes(activeTag)
      return matchesQuery && matchesTag
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAt - b.createdAt
      if (sortBy === 'due') return a.sched.due - b.sched.due
      return b.createdAt - a.createdAt
    })
  }, [deckCards, search, activeTag, sortBy])

  const folderName = folderLabel(deck?.folderId, folders) || 'Unfiled'
  const selectableFolders = folderOptions(folders)

  const toggleSelected = (id) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const openCardEdit = (card) => {
    setEditingCard(card)
    setEditFront(card.front)
    setEditBack(card.back)
    setEditTags((card.tags || []).join(', '))
  }

  const submitNewCard = (e) => {
    e.preventDefault()
    if (!newFront.trim() || !newBack.trim()) return toast.error('Both front and back are required')
    addCard({
      deckId,
      front: newFront.trim(),
      back: newBack.trim(),
      tags: parseTags(newTags),
      attachments: [],
    })
    toast.success('Card added', { id: uid() })
    setNewFront('')
    setNewBack('')
    setNewTags('')
    setShowAdd(false)
  }

  const submitCardEdit = (e) => {
    e.preventDefault()
    if (!editingCard) return
    if (!editFront.trim() || !editBack.trim()) return toast.error('Both front and back are required')
    updateCard(editingCard.id, {
      front: editFront.trim(),
      back: editBack.trim(),
      tags: parseTags(editTags),
    })
    toast.success('Card updated', { id: uid() })
    setEditingCard(null)
  }

  const openDeckEdit = () => {
    setDeckForm({
      name: deck.name,
      description: deck.description || '',
      folderId: folders.some((f) => f.id === deck.folderId) ? deck.folderId : '',
      color: deck.color || COLORS[0],
    })
    setShowDeckEdit(true)
  }

  const submitDeckEdit = (e) => {
    e.preventDefault()
    const name = deckForm.name.trim()
    if (!name) return toast.error('Give your deck a name first')
    updateDeck(deckId, {
      name,
      description: deckForm.description.trim(),
      folderId: deckForm.folderId || null,
      color: deckForm.color,
    })
    toast.success('Deck updated', { id: uid() })
    setShowDeckEdit(false)
  }

  const confirmDeleteDeck = () => {
    deleteDeck(deckId)
    toast.success('Deck deleted', { id: uid() })
    navigate('/app')
  }

  const confirmDeleteCard = () => {
    if (!deleteCardTarget) return
    deleteCard(deleteCardTarget.id)
    setSelected((current) => {
      const next = new Set(current)
      next.delete(deleteCardTarget.id)
      return next
    })
    toast.success('Card deleted', { id: uid() })
    setDeleteCardTarget(null)
  }

  const moveSelected = () => {
    if (!bulkTarget || !selected.size) return
    selected.forEach((id) => moveCard(id, bulkTarget))
    toast.success(`${selected.size} card${selected.size === 1 ? '' : 's'} moved`, { id: uid() })
    setSelected(new Set())
    setBulkTarget('')
  }

  const confirmBulkDelete = () => {
    const count = selected.size
    selected.forEach((id) => deleteCard(id))
    setSelected(new Set())
    setShowBulkDelete(false)
    toast.success(`${count} card${count === 1 ? '' : 's'} deleted`, { id: uid() })
  }

  if (!deck) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid min-h-[65vh] place-items-center text-center"
      >
        <div>
          <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-white/5 text-white/30">
            <BookOpen size={30} />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Deck not found</h1>
          <p className="mt-2 text-sm text-white/45">It may have been deleted, or the link might be incorrect.</p>
          <Link to="/app" className="btn-primary mt-6">
            <ArrowLeft size={15} /> Back to overview
          </Link>
        </div>
      </motion.div>
    )
  }

  const statChips = [
    { label: 'Total', value: stats.total, icon: Layers, color: 'text-violet-300' },
    { label: 'Due', value: stats.due, icon: Clock3, color: 'text-amber-300' },
    { label: 'Learned', value: stats.learned, icon: GraduationCap, color: 'text-cyan-300' },
    { label: 'Mastered', value: stats.mastered, icon: CheckCircle2, color: 'text-emerald-300' },
  ]

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-white/45 transition hover:text-white"
      >
        <ArrowLeft size={14} /> All decks
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span
              className="h-4 w-4 shrink-0 rounded-full ring-4 ring-white/5"
              style={{ background: deck.color, boxShadow: `0 0 20px ${deck.color}` }}
            />
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">{deck.name}</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-white/45">{deck.description || 'No description yet.'}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/40">
            <span className="chip">
              <FolderIcon size={12} /> {folderName}
            </span>
            <span className="chip">
              <CalendarClock size={12} /> Created {new Date(deck.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate(`/study/${deckId}`)}
          >
            <Play size={15} /> Study{dueCount > 0 ? ` (${dueCount})` : ''}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Add Card
          </button>
          <button type="button" className="btn-ghost" onClick={openDeckEdit}>
            <Pencil size={14} /> Edit Deck
          </button>
          <button type="button" className="btn-ghost" onClick={() => navigate('/import-export')}>
            <Download size={14} /> Export
          </button>
          <button type="button" className="btn-danger" onClick={() => setShowDeleteDeck(true)}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statChips.map((stat) => (
          <div key={stat.label} className="glass flex items-center gap-3 rounded-xl p-3.5">
            <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 ${stat.color}`}>
              <stat.icon size={17} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xl font-bold leading-none text-white">{stat.value}</p>
              <p className="mt-1 text-[11px] text-white/40">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="glass rounded-2xl p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
            <input
              className="input !pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fronts, backs, tags…"
            />
          </div>
          <select
            className="input w-full !py-2 text-xs sm:w-auto"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort cards"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="due">Due date</option>
          </select>
          <div className="flex gap-1 self-start rounded-xl border border-white/10 bg-white/5 p-1 sm:self-auto">
            <button
              type="button"
              title="Grid view"
              onClick={() => setView('grid')}
              className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                view === 'grid' ? 'bg-violet-500/25 text-violet-200' : 'text-white/40 hover:text-white'
              }`}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              title="List view"
              onClick={() => setView('list')}
              className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                view === 'list' ? 'bg-violet-500/25 text-violet-200' : 'text-white/40 hover:text-white'
              }`}
            >
              <List size={15} />
            </button>
          </div>
        </div>
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3">
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className={`chip transition ${!activeTag ? '!border-violet-500/40 !bg-violet-500/15 !text-violet-200' : 'hover:text-white'}`}
            >
              All
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                className={`chip transition ${
                  activeTag === tag ? '!border-violet-500/40 !bg-violet-500/15 !text-violet-200' : 'hover:text-white'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass flex flex-wrap items-center gap-2 rounded-xl border-violet-500/30 p-3"
        >
          <span className="text-xs font-semibold text-violet-200">
            {selected.size} selected
          </span>
          <select
            className="input w-auto !py-1.5 !text-xs"
            value={bulkTarget}
            onChange={(e) => setBulkTarget(e.target.value)}
            aria-label="Move selected cards to deck"
          >
            <option value="">Move to deck…</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <button type="button" className="btn-ghost !py-1.5 !text-xs" disabled={!bulkTarget} onClick={moveSelected}>
            Move
          </button>
          <button type="button" className="btn-danger !py-1.5 !text-xs" onClick={() => setShowBulkDelete(true)}>
            Delete selected
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto text-xs text-white/40 transition hover:text-white"
          >
            Clear selection
          </button>
        </motion.div>
      )}

      {/* Cards */}
      {visibleCards.length ? (
        <motion.div
          key={`${view}-${activeTag}-${sortBy}`}
          variants={listVariants}
          initial="hidden"
          animate="show"
          className={view === 'grid' ? 'grid gap-4 xl:grid-cols-2' : 'space-y-3'}
        >
          {visibleCards.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              deckColor={deck.color}
              view={view}
              selected={selected.has(card.id)}
              onToggle={() => toggleSelected(card.id)}
              onEdit={() => openCardEdit(card)}
              onDelete={() => setDeleteCardTarget(card)}
              onReset={() => {
                resetCard(card.id)
                toast.success('Card progress reset', { id: uid() })
              }}
              onTag={(tag) => setActiveTag(activeTag === tag ? null : tag)}
            />
          ))}
        </motion.div>
      ) : (
        <div className="glass rounded-2xl px-6 py-14 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/5 text-white/30">
            {deckCards.length ? <Search size={26} /> : <Sparkles size={26} />}
          </div>
          <h3 className="font-display text-lg font-bold text-white">
            {deckCards.length ? 'No cards match your filters' : 'This deck is empty'}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-white/45">
            {deckCards.length
              ? 'Try another search term or clear the active tag filter.'
              : 'Add your first card to begin building this deck.'}
          </p>
          <button
            type="button"
            className="btn-primary mt-5"
            onClick={() => {
              if (deckCards.length) {
                setSearch('')
                setActiveTag(null)
              } else setShowAdd(true)
            }}
          >
            {deckCards.length ? 'Clear filters' : <><Plus size={15} /> Add Card</>}
          </button>
        </div>
      )}

      {/* Add card */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={`Add a card to ${deck.name}`} width="max-w-2xl">
        <form onSubmit={submitNewCard} className="space-y-5">
          <CardFormFields
            front={newFront}
            setFront={setNewFront}
            back={newBack}
            setBack={setNewBack}
            tags={newTags}
            setTags={setNewTags}
          />
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Plus size={15} /> Add card
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit card */}
      <Modal open={!!editingCard} onClose={() => setEditingCard(null)} title="Edit card" width="max-w-2xl">
        <form onSubmit={submitCardEdit} className="space-y-5">
          <CardFormFields
            front={editFront}
            setFront={setEditFront}
            back={editBack}
            setBack={setEditBack}
            tags={editTags}
            setTags={setEditTags}
          />
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setEditingCard(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit deck */}
      <Modal open={showDeckEdit} onClose={() => setShowDeckEdit(false)} title="Edit deck" width="max-w-lg">
        <form onSubmit={submitDeckEdit} className="space-y-5">
          <div>
            <label className="label">Deck name</label>
            <input className="input" value={deckForm.name} onChange={(e) => setDeckForm({ ...deckForm, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input min-h-[88px] resize-y"
              value={deckForm.description}
              onChange={(e) => setDeckForm({ ...deckForm, description: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Folder</label>
            <select
              className="input"
              value={deckForm.folderId}
              onChange={(e) => setDeckForm({ ...deckForm, folderId: e.target.value })}
            >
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
            <ColorPicker value={deckForm.color} onChange={(color) => setDeckForm({ ...deckForm, color })} />
          </div>
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setShowDeckEdit(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete card */}
      <Modal open={!!deleteCardTarget} onClose={() => setDeleteCardTarget(null)} title="Delete card?" width="max-w-md">
        {deleteCardTarget && (
          <div className="space-y-5">
            <div className="flex gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-300" />
              <p className="text-sm leading-relaxed text-white/60">
                This card and its review history will be permanently removed.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDeleteCardTarget(null)}>
                Cancel
              </button>
              <button type="button" className="btn-danger" onClick={confirmDeleteCard}>
                <Trash2 size={15} /> Delete card
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete deck */}
      <Modal open={showDeleteDeck} onClose={() => setShowDeleteDeck(false)} title="Delete this deck?" width="max-w-md">
        <div className="space-y-5">
          <div className="flex gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-300" />
            <p className="text-sm leading-relaxed text-white/60">
              <span className="font-semibold text-white">{deck.name}</span> and all{' '}
              <span className="font-semibold text-white">{stats.total} cards</span> inside it will be deleted. This cannot
              be undone.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setShowDeleteDeck(false)}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={confirmDeleteDeck}>
              <Trash2 size={15} /> Delete deck
            </button>
          </div>
        </div>
      </Modal>

      {/* Bulk delete */}
      <Modal open={showBulkDelete} onClose={() => setShowBulkDelete(false)} title="Delete selected cards?" width="max-w-md">
        <div className="space-y-5">
          <div className="flex gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-300" />
            <p className="text-sm leading-relaxed text-white/60">
              {selected.size} card{selected.size === 1 ? '' : 's'} and their review history will be permanently removed.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setShowBulkDelete(false)}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={confirmBulkDelete}>
              <Trash2 size={15} /> Delete {selected.size} card{selected.size === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
