import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Keyboard,
  Layers,
  LogOut,
  Pencil,
  RotateCcw,
  SkipForward,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react'
import MarkdownView from '../components/MarkdownView'
import CardEditor from '../components/CardEditor'
import Modal from '../components/Modal'
import { useStore, selectDueCards, selectDeckStats, selectStudyQueue, selectRemainingToday } from '../store/useStore'
import { getCustomQueue } from '../lib/customSession'

const RATINGS = [
  {
    value: 1,
    key: 'again',
    label: 'Again',
    interval: '1m',
    icon: RotateCcw,
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 hover:border-rose-400/60',
  },
  {
    value: 2,
    key: 'hard',
    label: 'Hard',
    interval: '10m',
    icon: Clock,
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 hover:border-amber-400/60',
  },
  {
    value: 3,
    key: 'good',
    label: 'Good',
    interval: '1d',
    icon: Check,
    className: 'border-violet-500/40 bg-violet-500/15 text-violet-100 hover:bg-violet-500/25 hover:border-violet-400/70',
  },
  {
    value: 4,
    key: 'easy',
    label: 'Easy',
    interval: '4d',
    icon: Sparkles,
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 hover:border-emerald-400/60',
  },
]

const emptyStats = () => ({ again: 0, hard: 0, good: 0, easy: 0 })

const newSession = (queue) => ({
  queue,
  index: 0,
  flipped: false,
  showAnswer: false,
  stats: emptyStats(),
  startTime: Date.now(),
  started: queue.length > 0,
})

const formatDuration = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s}s`
  return `${s}s`
}

const formatCountdown = (ms) => {
  if (!ms || ms <= 0) return 'right now'
  const total = Math.floor(ms / 1000)
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s}s`
  return `${s}s`
}

function Kbd({ children }) {
  return (
    <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white/70">
      {children}
    </kbd>
  )
}

export default function Study() {
  const { deckId } = useParams()
  const navigate = useNavigate()

  const cards = useStore((s) => s.cards)
  const decks = useStore((s) => s.decks)
  const reviews = useStore((s) => s.reviews)
  const settings = useStore((s) => s.settings)
  const hydrated = useStore((s) => s.hydrated)
  const reviewCard = useStore((s) => s.reviewCard)
  const updateCard = useStore((s) => s.updateCard)
  const resetCard = useStore((s) => s.resetCard)

  const isCustom = deckId === 'custom'
  const scopeId = !deckId || deckId === 'all' || isCustom ? undefined : deckId

  const rawDue = useMemo(
    () => (isCustom ? getCustomQueue() : selectDueCards({ cards }, scopeId)),
    [isCustom, cards, scopeId],
  )
  const dueCards = useMemo(
    () => (isCustom ? getCustomQueue() : selectStudyQueue({ cards, reviews, settings }, scopeId)),
    [isCustom, cards, reviews, settings, scopeId],
  )
  const remainingToday = useMemo(
    () => (isCustom ? dueCards.length : selectRemainingToday({ cards, decks, reviews, settings }, scopeId)),
    [isCustom, dueCards.length, cards, decks, reviews, settings, scopeId],
  )
  const limitReached = !isCustom && remainingToday === 0 && rawDue.length > 0
  const deckCards = useMemo(
    () => (isCustom ? dueCards : cards.filter((c) => !scopeId || c.deckId === scopeId)),
    [isCustom, dueCards, cards, scopeId],
  )
  const deck = decks.find((d) => d.id === deckId)
  const deckName = isCustom ? 'Filtered study' : scopeId ? deck?.name || 'Deck' : 'All decks'
  const deckStats = useMemo(() => {
    if (isCustom) {
      return {
        total: dueCards.length,
        due: dueCards.length,
        learned: dueCards.filter((c) => (c.sched?.reps || 0) >= 2).length,
        mastered: dueCards.filter((c) => (c.sched?.interval || 0) >= 21).length,
      }
    }
    if (scopeId) return selectDeckStats({ cards }, scopeId)
    const learned = cards.filter((c) => (c.sched?.reps || 0) >= 2).length
    const mastered = cards.filter((c) => (c.sched?.interval || 0) >= 21).length
    return { total: cards.length, due: rawDue.length, learned, mastered }
  }, [isCustom, dueCards, cards, scopeId, rawDue.length])

  const [session, setSession] = useState(() => newSession(dueCards))
  const [now, setNow] = useState(() => Date.now())
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ front: '', back: '' })
  const [confirmReset, setConfirmReset] = useState(false)
  const [ratingPending, setRatingPending] = useState(false)
  const advanceRef = useRef(null)

  // A new deck (or freshly hydrated persisted data) starts a fresh session.
  useEffect(() => {
    if (advanceRef.current) clearTimeout(advanceRef.current)
    advanceRef.current = null
    const state = useStore.getState()
    const due = isCustom
      ? getCustomQueue()
      : selectStudyQueue(state, !deckId || deckId === 'all' ? undefined : deckId)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(newSession(due))
    setEditing(false)
    setConfirmReset(false)
    setRatingPending(false)
  }, [deckId, hydrated, settings, isCustom])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => () => {
    if (advanceRef.current) clearTimeout(advanceRef.current)
  }, [])

  const current = session.queue[session.index] || null
  const caughtUp = session.queue.length === 0 && !session.started
  const done = session.started && session.index >= session.queue.length
  const studied = session.stats.again + session.stats.hard + session.stats.good + session.stats.easy
  const accuracy = studied
    ? Math.round(((session.stats.good + session.stats.easy) / studied) * 100)
    : 100
  const progress = session.queue.length
    ? Math.min(100, ((Math.min(session.index + 1, session.queue.length)) / session.queue.length) * 100)
    : 0

  const nextDue = useMemo(() => {
    const future = deckCards
      .map((c) => Number(c.sched?.due) || 0)
      .filter((d) => d > now)
    return future.length ? Math.min(...future) : null
  }, [deckCards, now])

  const startSession = useCallback((queue) => {
    if (advanceRef.current) clearTimeout(advanceRef.current)
    advanceRef.current = null
    setRatingPending(false)
    setSession(newSession(queue))
    if (queue.length) toast.success(`Session started · ${queue.length} cards`, { duration: 1800 })
  }, [])

  const flip = useCallback(() => {
    setSession((s) => (s && !s.flipped ? { ...s, flipped: true, showAnswer: true } : s))
  }, [])

  const unflip = useCallback(() => {
    setSession((s) => (s && s.flipped ? { ...s, flipped: false, showAnswer: false } : s))
  }, [])

  const rate = useCallback((rating) => {
    if (!current || done || advanceRef.current) return
    const meta = RATINGS.find((r) => r.value === rating) || RATINGS[2]
    reviewCard(current.id, rating)
    setSession((s) => ({
      ...s,
      stats: { ...s.stats, [meta.key]: s.stats[meta.key] + 1 },
      flipped: false,
      showAnswer: false,
    }))
    toast(`${meta.label} · next in ${meta.interval}`, {
      icon: meta.value === 1 ? '🔁' : meta.value === 4 ? '✨' : '⚡',
      duration: 1100,
    })
    const advance = () => {
      advanceRef.current = null
      setRatingPending(false)
      setSession((s) => (s ? { ...s, index: s.index + 1 } : s))
    }
    if (settings.autoAdvance) {
      setRatingPending(true)
      advanceRef.current = setTimeout(advance, 450)
    } else {
      advance()
    }
  }, [current, done, reviewCard, settings.autoAdvance])

  const skip = useCallback(() => {
    if (!current || done || advanceRef.current) return
    setSession((s) => ({ ...s, index: s.index + 1, flipped: false, showAnswer: false }))
    toast('Skipped for now', { icon: '⏭️', duration: 1100 })
  }, [current, done])

  useEffect(() => {
    const onKey = (e) => {
      if (editing || confirmReset) return
      const target = e.target
      if (
        target &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
      ) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault()
        if (done) return
        if (!current) {
          if (deckCards.length) startSession(deckCards)
          return
        }
        if (!session.flipped) flip()
        else rate(3)
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        if (current && session.flipped && !advanceRef.current) {
          e.preventDefault()
          rate(Number(e.key))
        }
      } else if (e.key === 'ArrowLeft') {
        if (current && session.flipped) {
          e.preventDefault()
          unflip()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, done, session.flipped, editing, confirmReset, deckCards, startSession, flip, rate, unflip])

  const exit = () => navigate(scopeId ? `/deck/${scopeId}` : '/')

  const openEdit = () => {
    if (!current) return
    setDraft({ front: current.front || '', back: current.back || '' })
    setEditing(true)
  }

  const saveEdit = () => {
    if (!current) return
    if (!draft.front.trim() || !draft.back.trim()) {
      toast.error('Both sides of the card need content')
      return
    }
    updateCard(current.id, { front: draft.front, back: draft.back })
    setSession((s) => ({
      ...s,
      queue: s.queue.map((c) => (c.id === current.id ? { ...c, front: draft.front, back: draft.back } : c)),
    }))
    setEditing(false)
    toast.success('Card updated')
  }

  const doResetCard = () => {
    if (!current) return
    resetCard(current.id)
    setConfirmReset(false)
    setSession((s) => ({ ...s, index: s.index + 1, flipped: false, showAnswer: false }))
    toast.success('Card schedule reset — it is due again now')
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      {/* Toolbar */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={exit} className="btn-ghost !px-3 !py-2.5" title="Leave session">
            <ArrowLeft size={17} />
          </button>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-300/80">Study session</p>
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">{deckName}</h1>
          </div>
        </div>

        {session.started && !caughtUp && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={openEdit} className="btn-ghost !px-3 !py-2 text-xs" disabled={!current}>
              <Pencil size={14} /> <span className="hidden sm:inline">Edit card</span>
            </button>
            <button type="button" onClick={skip} className="btn-ghost !px-3 !py-2 text-xs" disabled={!current}>
              <SkipForward size={14} /> <span className="hidden sm:inline">Skip</span>
            </button>
            <button type="button" onClick={() => setConfirmReset(true)} className="btn-ghost !px-3 !py-2 text-xs" disabled={!current}>
              <RotateCcw size={14} /> <span className="hidden sm:inline">Reset</span>
            </button>
            <button type="button" onClick={exit} className="btn-ghost !px-3 !py-2 text-xs !text-rose-300/80">
              <LogOut size={14} /> <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        )}
      </div>

      {/* Progress */}
      {session.started && (
        <div className="glass mb-8 rounded-2xl px-4 py-3.5">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-semibold text-white/80">
              <Layers size={14} className="text-violet-300" />
              Card <span className="text-white">{Math.min(session.index + 1, session.queue.length)}</span>
              <span className="text-white/35">/</span>
              <span className="text-white">{session.queue.length}</span>
            </div>
            <div className="flex items-center gap-4 text-white/50">
              <span className="hidden items-center gap-1.5 md:flex"><CalendarClock size={13} /> {remainingToday} left today</span>
              <span className="hidden items-center gap-1.5 sm:flex"><Timer size={13} /> {formatDuration(now - session.startTime)}</span>
              <span className="flex items-center gap-1.5"><Zap size={13} className="text-violet-300" /> {accuracy}% accuracy</span>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400"
              initial={false}
              animate={{ width: `${done ? 100 : progress}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ---------- All caught up ---------- */}
        {caughtUp && (
          <motion.div
            key="caught-up"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="mx-auto max-w-2xl"
          >
            <div className="glass relative overflow-hidden rounded-[28px] px-6 py-14 text-center sm:px-12">
              <div className="pointer-events-none absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
              <div className="relative">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 shadow-[0_0_50px_-15px_rgba(52,211,153,.7)]">
                  <CheckCircle2 size={40} strokeWidth={1.6} />
                </div>
                <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {limitReached ? 'Daily limit reached' : 'All caught up!'}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/55">
                  {limitReached ? (
                    <>
                      You’ve finished today’s card count for <span className="font-semibold text-white/80">{deckName}</span>.
                      Come back tomorrow, or study the remaining cards anyway.
                    </>
                  ) : (
                    <>
                      Every card in <span className="font-semibold text-white/80">{deckName}</span> is done for now.
                      Your memory is getting stronger — come back when the next cards are due.
                    </>
                  )}
                </p>

                <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="mb-1 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/40">
                    <CalendarClock size={14} /> Next review
                  </div>
                  <p className="font-display text-lg font-bold text-white">
                    {nextDue ? `in ${formatCountdown(nextDue - now)}` : 'No cards scheduled'}
                  </p>
                  {nextDue && (
                    <p className="mt-1 text-xs text-white/40">
                      {new Date(nextDue).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-5 text-center text-xs text-white/45">
                  <div><p className="font-display text-lg font-bold text-white">{deckStats.total}</p>total cards</div>
                  <div><p className="font-display text-lg font-bold text-white">{deckStats.learned}</p>learning</div>
                  <div><p className="font-display text-lg font-bold text-white">{deckStats.mastered}</p>mastered</div>
                </div>

                <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                  {deckCards.length > 0 && (
                    <button type="button" className="btn-primary" onClick={() => startSession(deckCards)}>
                      <RotateCcw size={16} /> Study all anyway <span className="text-white/60">· ignores today’s limit ({deckCards.length})</span>
                    </button>
                  )}
                  <button type="button" className="btn-ghost" onClick={() => navigate('/app')}>
                    <ArrowLeft size={16} /> Back to decks
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ---------- Session complete ---------- */}
        {session.started && done && (
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-2xl"
          >
            <div className="glass relative overflow-hidden rounded-[28px] px-6 py-12 text-center sm:px-12">
              <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/25 blur-3xl" />
              <div className="relative">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15 text-violet-200">
                  <Trophy size={30} strokeWidth={1.7} />
                </div>
                <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">Session complete</h2>
                <p className="mt-2 text-sm text-white/50">Nice work. Every review makes the memory a little stronger.</p>

                <div className="mx-auto mt-8 h-32 w-32 rounded-full p-1" style={{ background: `conic-gradient(#8b5cf6 ${accuracy}%, rgba(255,255,255,.08) 0)` }}>
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#101019]">
                    <span className="font-display text-3xl font-bold text-white">{accuracy}%</span>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">accuracy</span>
                  </div>
                </div>

                <div className="mx-auto mt-7 flex max-w-sm flex-wrap justify-center gap-3">
                  <div className="glass flex-1 rounded-xl px-4 py-3 text-left">
                    <p className="font-display text-xl font-bold text-white">{studied}</p>
                    <p className="text-[11px] text-white/45">cards studied</p>
                  </div>
                  <div className="glass flex-1 rounded-xl px-4 py-3 text-left">
                    <p className="font-display text-xl font-bold text-white">{formatDuration(now - session.startTime)}</p>
                    <p className="text-[11px] text-white/45">time elapsed</p>
                  </div>
                </div>

                <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-2 sm:grid-cols-4">
                  {RATINGS.map((r) => (
                    <div key={r.key} className={`rounded-xl border px-2 py-2.5 ${r.className}`}>
                      <p className="font-display text-lg font-bold">{session.stats[r.key]}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider opacity-80">{r.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                  <button type="button" className="btn-primary" onClick={() => startSession(session.queue)}>
                    <RotateCcw size={16} /> Study again
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => navigate('/app')}>
                    <ArrowLeft size={16} /> Back to decks
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ---------- Active card ---------- */}
        {session.started && !done && current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.985 }}
            transition={{ duration: 0.28 }}
          >
            <div className="flip-scene w-full">
              <div
                className={`flip-inner w-full ${session.flipped ? 'flipped' : ''}`}
                style={{ minHeight: 420 }}
              >
                {/* Front */}
                <div className="flip-face glass absolute inset-0 flex min-h-[420px] flex-col rounded-[28px] border-white/10 p-5 shadow-2xl sm:p-9">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="chip !text-violet-200/80">
                      <Layers size={12} /> {deckName}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(current.tags || []).slice(0, 3).map((tag) => (
                        <span key={tag} className="chip">#{tag}</span>
                      ))}
                      <span className="chip !border-white/5 !text-white/35">
                        {(current.sched?.reps || 0) === 0 ? 'New' : current.sched?.interval >= 21 ? 'Mastered' : 'Learning'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 items-center justify-center px-1 py-8 sm:px-8">
                    <MarkdownView
                      content={current.front}
                      className="max-w-3xl text-center text-base leading-relaxed sm:text-left sm:text-xl"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-5">
                    <p className="hidden text-xs text-white/35 sm:block">Think about it, then reveal the answer.</p>
                    <button type="button" onClick={flip} className="btn-primary w-full sm:ml-auto sm:w-auto">
                      Show Answer <ArrowRight size={16} />
                    </button>
                  </div>
                </div>

                {/* Back */}
                <div className="flip-face flip-back glass flex min-h-[420px] flex-col rounded-[28px] border-white/10 p-5 shadow-2xl sm:p-9">
                  <div className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
                    <span>Answer</span>
                    <span className="h-px flex-1 bg-gradient-to-r from-white/15 to-transparent" />
                  </div>

                  <div className="flex-1 pb-4">
                    <MarkdownView content={current.back} className="text-sm sm:text-base" />
                  </div>

                  {session.showAnswer && (
                    <div className="sticky bottom-0 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-4 sm:grid-cols-4">
                      {RATINGS.map((r) => {
                        const Icon = r.icon
                        return (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => rate(r.value)}
                            disabled={ratingPending}
                            className={`flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-xs font-bold transition-all active:scale-[.97] disabled:opacity-40 ${r.className}`}
                          >
                            <span className="flex items-center gap-1.5">
                              <Icon size={14} /> {r.label}
                            </span>
                            <span className="text-[10px] font-medium opacity-60">~{r.interval}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keyboard hints */}
      {session.started && !done && settings.showHints && (
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-white/40">
          <span className="flex items-center gap-1.5"><Keyboard size={13} /> Shortcuts</span>
          <span className="flex items-center gap-1.5"><Kbd>Space</Kbd> {session.flipped ? 'rate Good' : 'flip card'}</span>
          <span className="flex items-center gap-1.5"><Kbd>1</Kbd><Kbd>2</Kbd><Kbd>3</Kbd><Kbd>4</Kbd> rate</span>
          <span className="flex items-center gap-1.5"><Kbd>←</Kbd> flip back</span>
        </div>
      )}

      {/* Edit card modal */}
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit card" width="max-w-2xl">
        <div className="space-y-4">
          <CardEditor
            label="Front"
            value={draft.front}
            onChange={(v) => setDraft((d) => ({ ...d, front: v }))}
            minHeight={180}
            placeholder="Question or prompt — Markdown, LaTeX and 🎉 emoji supported"
          />
          <CardEditor
            label="Back"
            value={draft.back}
            onChange={(v) => setDraft((d) => ({ ...d, back: v }))}
            minHeight={220}
            placeholder="Answer: add :rocket: shortcodes or paste images/audio/video"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={saveEdit}><Check size={16} /> Save card</button>
          </div>
        </div>
      </Modal>

      {/* Reset card confirm */}
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset this card?" width="max-w-md">
        <p className="text-sm leading-relaxed text-white/60">
          This clears the card’s scheduling history (interval, ease, lapses) and makes it due again immediately.
          The card content stays untouched.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
          <button type="button" className="btn-danger" onClick={doResetCard}><RotateCcw size={15} /> Reset card</button>
        </div>
      </Modal>
    </div>
  )
}
