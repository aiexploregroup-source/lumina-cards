import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Bell, Command, GraduationCap, ArrowLeftRight, Settings2, ChevronRight, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import Logo from './Logo'

export default function Topbar() {
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const navigate = useNavigate()
  const cards = useStore((s) => s.cards)
  const decks = useStore((s) => s.decks)
  const reviews = useStore((s) => s.reviews)
  const boxRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        boxRef.current?.focus()
      }
      if (e.key === 'Escape') { setFocus(false); setNotifOpen(false) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const results = query.trim()
    ? cards.filter((c) => (c.front + ' ' + c.back + ' ' + (c.tags || []).join(' ')).toLowerCase().includes(query.toLowerCase())).slice(0, 6)
    : []
  const due = cards.filter((c) => c.sched.due <= Date.now()).length
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
  const recent = reviews.slice(-3).reverse()

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/5 bg-ink-900/70 py-4 pl-14 pr-4 backdrop-blur-xl sm:pl-16 sm:pr-6 lg:pl-8 lg:pr-8">
      <div className="hidden min-w-0 sm:block">
        <p className="text-[11px] font-medium text-white/35">{today}</p>
        <p className="font-display text-sm font-semibold text-white/90">Welcome back 👋</p>
      </div>

      <div className="relative ml-auto w-full min-w-0 max-w-md">
        <div className={`flex items-center gap-2 rounded-xl border bg-white/5 px-3 py-2 transition ${focus ? 'border-violet-500/60 ring-2 ring-violet-500/15' : 'border-white/10'}`}>
          <Search size={16} className="shrink-0 text-white/35" />
          <input
            ref={boxRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setTimeout(() => setFocus(false), 160)}
            placeholder="Search cards, tags, decks…"
            className="w-full bg-transparent text-sm text-white placeholder-white/30 outline-none"
          />
          {query ? (
            <button onClick={() => setQuery('')} className="text-white/35 hover:text-white"><X size={14} /></button>
          ) : (
            <span className="hidden items-center gap-0.5 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/35 sm:flex"><Command size={10} /> K</span>
          )}
        </div>
        {focus && query.trim() && (
          <div className="glass absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl shadow-2xl">
            {results.length ? results.map((c) => {
              const deck = decks.find((d) => d.id === c.deckId)
              return (
                <button key={c.id} onMouseDown={() => { navigate(`/deck/${c.deckId}`); setQuery(''); setFocus(false) }} className="flex w-full items-center gap-3 border-b border-white/5 px-3 py-2.5 text-left transition hover:bg-white/5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: deck?.color || '#8b5cf6' }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-white/85">{c.front.replace(/[#*`$]/g, '').slice(0, 60)}</span>
                    <span className="block truncate text-[10px] text-white/35">{deck?.name} · {(c.tags || []).join(', ')}</span>
                  </span>
                  <ChevronRight size={14} className="text-white/25" />
                </button>
              )
            }) : <p className="px-3 py-4 text-center text-xs text-white/40">No matching cards</p>}
          </div>
        )}
      </div>

      <div className="relative hidden shrink-0 sm:block">
        <button onClick={() => setNotifOpen(!notifOpen)} className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white">
          <Bell size={17} />
          {due > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-violet-500 px-1 text-[9px] font-bold text-white">{due > 99 ? '99+' : due}</span>}
        </button>
        {notifOpen && (
          <div className="glass absolute right-0 top-12 z-50 w-72 rounded-xl p-3 shadow-2xl">
            <p className="mb-2 px-1 text-xs font-semibold text-white">Notifications</p>
            <div className="flex items-center gap-3 rounded-lg bg-violet-500/10 p-3 text-xs text-violet-200">
              <GraduationCap size={18} /> <span><b>{due} cards</b> are ready for review.</span>
            </div>
            {recent.map((r) => {
              const card = cards.find((c) => c.id === r.cardId)
              const deck = decks.find((d) => d.id === card?.deckId)
              return (
                <div key={r.id} className="mt-2 flex items-center gap-2 px-1 text-[11px] text-white/45">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="truncate">Reviewed in {deck?.name || 'a deck'}</span>
                  <span className="ml-auto shrink-0">{new Date(r.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )
            })}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => { navigate('/study/all'); setNotifOpen(false) }} className="btn-primary !py-2 !text-xs">Study now</button>
              <button onClick={() => { navigate('/settings'); setNotifOpen(false) }} className="btn-ghost !py-2 !text-xs"><Settings2 size={13} /> Settings</button>
            </div>
          </div>
        )}
      </div>

      <button onClick={() => navigate('/import-export')} title="Quick import/export" className="hidden h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white sm:grid">
        <ArrowLeftRight size={17} />
      </button>
      <button
        onClick={() => navigate('/app')}
        title="Back to overview"
        className="hidden shrink-0 rounded-xl transition hover:scale-105 sm:block"
      >
        <Logo className="h-9 w-9 rounded-xl" glow={false} />
      </button>
    </header>
  )
}
