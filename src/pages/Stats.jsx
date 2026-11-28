import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Activity, BarChart3, BookOpen, CalendarDays, Clock3, Flame, Layers, Star, Target, TrendingUp,
} from 'lucide-react'
import { useStore, selectRemainingByDeck } from '../store/useStore'
import { startOfLocalDay } from '../lib/dailyLimits'
import { forecast, heatmap, mastery, productivity, reviewsByDay, streakDays } from '../lib/stats'

const HEAT_COLORS = [
  'bg-white/[0.04]', 'bg-violet-500/25', 'bg-violet-500/45', 'bg-violet-500/70', 'bg-violet-400',
]

function StatCard({ icon: Icon, label, value, hint, accent }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-white/35">{label}</p>
          <p className="font-display mt-2 text-2xl font-bold text-white">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-white/40">{hint}</p>}
        </div>
        <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${accent || 'bg-violet-500/15 text-violet-300'}`}>
          <Icon size={17} />
        </div>
      </div>
    </motion.div>
  )
}

export default function Stats() {
  const cards = useStore((s) => s.cards)
  const decks = useStore((s) => s.decks)
  const reviews = useStore((s) => s.reviews)
  const settings = useStore((s) => s.settings)

  const today = startOfLocalDay(Date.now())
  const todayReviews = useMemo(() => reviews.filter((r) => Number(r.at) >= today).length, [reviews, today])
  const streak = useMemo(() => streakDays(reviews), [reviews])
  const work = useMemo(() => productivity(reviews), [reviews])
  const daily = useMemo(() => reviewsByDay(reviews, 14), [reviews])
  const weeks = useMemo(() => heatmap(reviews, 12), [reviews])
  const upcoming = useMemo(() => forecast(cards, 7), [cards])
  const levels = useMemo(() => mastery(cards), [cards])

  const goal = Number(settings.dailyGoal) || 20
  const goalProgress = Math.min(100, Math.round((todayReviews / goal) * 100))
  const maxDay = Math.max(1, ...daily.map((d) => d.count))
  const maxForecast = Math.max(1, ...upcoming.map((d) => d.count))

  const perDeck = useMemo(() => selectRemainingByDeck({ cards, decks, reviews, settings }, decks.map((d) => d.id)), [cards, decks, reviews, settings])
  const deckRows = useMemo(() => decks.map((d) => {
    const deckCards = cards.filter((c) => c.deckId === d.id)
    const due = deckCards.filter((c) => Number(c.sched?.due) <= Date.now()).length
    return { ...d, total: deckCards.length, due, left: perDeck[d.id] || 0 }
  }), [decks, cards, perDeck])

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-violet-400">
          <BarChart3 size={13} /> Progress
        </div>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Stats & goals</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/50">
          A clear view of your consistency, memory strength, and what’s coming next.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CalendarDays} label="Reviewed today" value={todayReviews} hint={`Goal ${goal}`} />
        <StatCard icon={Flame} label="Day streak" value={`${streak}d`} hint="Keep it going" accent="bg-orange-500/15 text-orange-300" />
        <StatCard icon={Star} label="Average rating" value={work.averageRating || '—'} hint={`${work.count} total reviews`} accent="bg-cyan-500/15 text-cyan-300" />
        <StatCard icon={Clock3} label="Time studied" value={`${work.totalTimeMinutes}m`} hint={`~${work.averageTime}s per card`} accent="bg-emerald-500/15 text-emerald-300" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,330px)_1fr]">
        <section className="glass rounded-2xl p-5">
          <div className="mb-5 flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/15 text-violet-300"><Target size={16} /></div>
            <h2 className="font-display text-base font-semibold text-white">Daily goal</h2>
          </div>
          <div className="flex items-center gap-5">
            <div
              className="grid h-24 w-24 shrink-0 place-items-center rounded-full p-1"
              style={{ background: `conic-gradient(#8b5cf6 ${goalProgress}%, rgba(255,255,255,.08) 0)` }}
            >
              <div className="grid h-full w-full place-items-center rounded-full bg-[#101019]">
                <span className="font-display text-xl font-bold text-white">{goalProgress}%</span>
              </div>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-white">{todayReviews}<span className="text-base font-medium text-white/35"> / {goal}</span></p>
              <p className="mt-1 text-xs text-white/45">cards reviewed today</p>
              <p className="mt-3 text-[11px] text-white/35">
                {goalProgress >= 100 ? 'Goal complete — brilliant work!' : `${goal - todayReviews} to go today`}
              </p>
            </div>
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">Activity · last 14 days</h2>
            <span className="flex items-center gap-1.5 text-[11px] text-white/40"><TrendingUp size={13} /> {reviews.length} reviews logged</span>
          </div>
          <div className="flex h-32 items-end gap-1.5">
            {daily.map((day) => (
              <div key={day.date} className="group flex h-full flex-1 flex-col justify-end" title={`${day.date}: ${day.count} reviews`}>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-violet-600/70 to-violet-400 transition-all group-hover:from-violet-500 group-hover:to-violet-300"
                  style={{ height: `${Math.max(3, (day.count / maxDay) * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-white/25"><span>{daily[0]?.date}</span><span>Today</span></div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="glass rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-white">Study heatmap</h2>
          <p className="mt-1 text-xs text-white/40">Last 12 weeks · darker means more reviews</p>
          <div className="mt-5 flex gap-1 overflow-x-auto pb-1">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.count} reviews`}
                    className={`h-3.5 w-3.5 rounded-[4px] ${HEAT_COLORS[day.level]}`}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-end gap-1 text-[10px] text-white/30">
            Less {HEAT_COLORS.map((c) => <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />)} More
          </div>
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-white">Upcoming reviews</h2>
          <p className="mt-1 text-xs text-white/40">Next 7 days, according to your scheduler</p>
          <div className="mt-5 flex h-32 items-end gap-2">
            {upcoming.map((day) => (
              <div key={day.date} className="group flex h-full flex-1 flex-col items-center justify-end" title={`${day.date}: ${day.count} cards`}>
                <span className="mb-1 text-[10px] text-white/35">{day.count || ''}</span>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-cyan-600/60 to-cyan-400"
                  style={{ height: `${Math.max(3, (day.count / maxForecast) * 100)}%` }}
                />
                <span className="mt-1.5 text-[10px] text-white/30">{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-500/15 text-cyan-300"><Activity size={16} /></div>
            <h2 className="font-display text-base font-semibold text-white">Memory stages</h2>
          </div>
          {[
            { key: 'new', label: 'New', color: 'bg-white/25' },
            { key: 'learning', label: 'Learning', color: 'bg-amber-400' },
            { key: 'review', label: 'Review', color: 'bg-violet-400' },
            { key: 'mastered', label: 'Mastered', color: 'bg-emerald-400' },
          ].map((row) => (
            <div key={row.key} className="mb-3 last:mb-0">
              <div className="mb-1 flex justify-between text-xs"><span className="text-white/60">{row.label}</span><span className="text-white/35">{levels[row.key]}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className={`h-full rounded-full ${row.color}`} style={{ width: `${levels.total ? (levels[row.key] / levels.total) * 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </section>

        <section className="glass rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300"><BookOpen size={16} /></div>
            <h2 className="font-display text-base font-semibold text-white">Deck breakdown</h2>
          </div>
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wider text-white/30">
                <tr><th className="pb-2">Deck</th><th className="pb-2 text-right">Total</th><th className="pb-2 text-right">Due</th><th className="pb-2 text-right">Left today</th></tr>
              </thead>
              <tbody>
                {deckRows.map((row) => (
                  <tr key={row.id} className="border-t border-white/[0.06]">
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-2 text-white/75">
                        <span className="h-2 w-2 rounded-full" style={{ background: row.color }} />{row.name}
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-white/50">{row.total}</td>
                    <td className="py-2.5 text-right text-white/50">{row.due}</td>
                    <td className="py-2.5 text-right font-semibold text-violet-200">{row.left}</td>
                  </tr>
                ))}
                {!deckRows.length && <tr><td colSpan={4} className="py-6 text-center text-white/35">No decks yet</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[10px] text-white/25"><Layers size={11} /> “Left today” respects per-deck daily counts.</p>
        </section>
      </div>
    </motion.div>
  )
}
