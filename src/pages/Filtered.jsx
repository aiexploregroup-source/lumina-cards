import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarClock, Filter, Layers, Play, Tag } from 'lucide-react'
import { useStore } from '../store/useStore'
import { filterCards } from '../lib/filters'
import { setCustomQueue } from '../lib/customSession'

const STAGES = [
  { value: 'all', label: 'Any stage' },
  { value: 'new', label: 'New' },
  { value: 'learning', label: 'Learning' },
  { value: 'review', label: 'Review' },
  { value: 'mastered', label: 'Mastered' },
]

const SORTS = [
  { value: 'srs', label: 'SRS priority' },
  { value: 'due', label: 'Oldest due' },
  { value: 'random', label: 'Random' },
]

export default function Filtered() {
  const cards = useStore((s) => s.cards)
  const decks = useStore((s) => s.decks)
  const navigate = useNavigate()

  const [deckId, setDeckId] = useState('')
  const [tagText, setTagText] = useState('')
  const [stage, setStage] = useState('all')
  const [dueOnly, setDueOnly] = useState(true)
  const [sort, setSort] = useState('srs')
  const [limit, setLimit] = useState('20')

  const filters = useMemo(() => ({
    deckId,
    tags: tagText.split(/[;,|]/).map((t) => t.trim()).filter(Boolean),
    stage,
    dueOnly,
    sort,
    limit,
  }), [deckId, tagText, stage, dueOnly, sort, limit])
  const preview = useMemo(() => filterCards(cards, filters), [cards, filters])
  const deckName = deckId ? decks.find((d) => d.id === deckId)?.name : 'All decks'

  const start = () => {
    if (!preview.length) return
    setCustomQueue(preview)
    navigate('/study/custom')
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-violet-400">
          <Filter size={13} /> Custom study
        </div>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Filtered study</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/50">
          Build a one-off study session from any deck, tag, or learning stage. Cards are ordered by your scheduler.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_1fr]">
        <section className="glass h-fit rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-white">Filters</h2>
          <div className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="filter-deck">Deck</label>
              <select id="filter-deck" className="input" value={deckId} onChange={(e) => setDeckId(e.target.value)}>
                <option value="">All decks</option>
                {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="filter-tags">Tags · any match</label>
              <div className="relative">
                <Tag size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  id="filter-tags"
                  className="input pl-9"
                  placeholder="amines, organic"
                  value={tagText}
                  onChange={(e) => setTagText(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="filter-stage">Learning stage</label>
                <select id="filter-stage" className="input" value={stage} onChange={(e) => setStage(e.target.value)}>
                  {STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="filter-sort">Order</label>
                <select id="filter-sort" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="filter-limit">Card count</label>
              <input
                id="filter-limit"
                type="number"
                min="1"
                max="999"
                className="input"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <span className="flex items-center gap-2 text-xs text-white/70">
                <CalendarClock size={14} className="text-violet-300" /> Due cards only
              </span>
              <input type="checkbox" className="accent-violet-500" checked={dueOnly} onChange={(e) => setDueOnly(e.target.checked)} />
            </label>
            <button type="button" className="btn-primary w-full" disabled={!preview.length} onClick={start}>
              {preview.length ? <><Play size={16} /> Study {preview.length} cards</> : 'No cards match'}
            </button>
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Preview</h2>
              <p className="mt-0.5 text-xs text-white/45">{preview.length} cards from {deckName}</p>
            </div>
            <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-200">
              {sort === 'random' ? 'Shuffled' : sort === 'due' ? 'By due date' : 'By SRS priority'}
            </span>
          </div>
          {preview.length ? (
            <ol className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {preview.slice(0, 60).map((card, index) => (
                <li key={card.id} className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <span className="mt-0.5 font-mono text-[11px] text-white/25">{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm text-white/80">{card.front.replace(/[#*`>]/g, '').slice(0, 120)}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {card.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="rounded-full bg-white/5 px-1.5 py-0.5 text-[10px] text-white/40">#{tag}</span>
                      ))}
                      <span className="text-[10px] text-white/25">due {new Date(card.sched.due).toLocaleDateString()}</span>
                    </div>
                  </div>
                </li>
              ))}
              {preview.length > 60 && <li className="py-2 text-center text-xs text-white/35">+{preview.length - 60} more cards</li>}
            </ol>
          ) : (
            <div className="grid place-items-center py-16 text-center">
              <Layers size={28} className="text-white/20" />
              <p className="mt-3 text-sm text-white/45">No cards match these filters.</p>
              <p className="mt-1 text-xs text-white/30">Try clearing tags or including all stages.</p>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  )
}
