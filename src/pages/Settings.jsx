import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Activity,
  BookOpen,
  CalendarDays,
  Check,
  Database,
  Download,
  Gauge,
  FolderOpen,
  HardDrive,
  Info,
  Keyboard,
  Lock,
  Moon,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import Modal from '../components/Modal'
import Logo from '../components/Logo'
import { useStore } from '../store/useStore'
import { exportJson } from '../lib/exporters'
import { formatBytes } from '../lib/media'
import { subscribeDisk, saveNow, changeFolder, getDiskStatus } from '../lib/diskController'
import { diskSupported } from '../lib/disk'

const ACCENTS = [
  { name: 'Violet', color: '#8b5cf6' },
  { name: 'Cyan', color: '#22d3ee' },
  { name: 'Emerald', color: '#34d399' },
  { name: 'Amber', color: '#fbbf24' },
  { name: 'Rose', color: '#fb7185' },
]

function Toggle({ checked, onChange, label, description, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3.5">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white/55">
            <Icon size={16} />
          </div>
        )}
        <div>
          <p className="text-sm font-semibold text-white/85">{label}</p>
          {description && <p className="mt-0.5 text-[11px] leading-relaxed text-white/40">{description}</p>}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-violet-400/60 bg-violet-500' : 'border-white/10 bg-white/10'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
          style={{ height: 18, width: 18 }}
        />
      </button>
    </div>
  )
}

function Panel({ icon: Icon, title, subtitle, children, delay = 0, accent = 'text-violet-300' }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="glass rounded-[24px] p-5 sm:p-7"
    >
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
          {Icon && <Icon size={19} className={accent} />}
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-white/45">{subtitle}</p>}
        </div>
      </div>
      {children}
    </motion.section>
  )
}

export default function Settings() {
  const folders = useStore((s) => s.folders)
  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const reviews = useStore((s) => s.reviews)
  const settings = useStore((s) => s.settings)
  const setSetting = useStore((s) => s.setSetting)
  const resetAll = useStore((s) => s.resetAll)
  const importData = useStore((s) => s.importData)

  const [accent, setAccent] = useState('#8b5cf6')
  const [reduceMotion, setReduceMotion] = useState(false)
  const [goalDraft, setGoalDraft] = useState(String(settings.dailyGoal ?? 20))
  const [limitDeckId, setLimitDeckId] = useState('')
  const [limitDraft, setLimitDraft] = useState('')
  const [resetStep, setResetStep] = useState(0)
  const [resetText, setResetText] = useState('')
  const restoreRef = useRef(null)
  const [pendingBackup, setPendingBackup] = useState(null)
  const [disk, setDisk] = useState(getDiskStatus)
  useEffect(() => subscribeDisk(setDisk), [])

  const retention = Number(settings.retention ?? 0.9)
  const storageUsed = useMemo(
    () => formatBytes(new Blob([JSON.stringify({ folders, decks, cards, reviews, settings })]).size),
    [folders, decks, cards, reviews, settings],
  )

  const commitGoal = () => {
    const value = Math.min(999, Math.max(1, Number(goalDraft) || 20))
    setGoalDraft(String(value))
    if (value !== settings.dailyGoal) {
      setSetting('dailyGoal', value)
      toast.success(`Daily goal set to ${value} cards`)
    }
  }

  const changeRetention = (value) => {
    setSetting('retention', value)
    toast(`Desired retention: ${Math.round(value * 100)}%`, { id: 'retention-toast', duration: 900, icon: '🎯' })
  }

  const chooseLimitDeck = (id) => {
    setLimitDeckId(id)
    const current = settings.deckLimits?.[id]
    setLimitDraft(current == null ? '' : String(current))
  }

  const commitDeckLimit = () => {
    if (!limitDeckId) return
    const limits = { ...(settings.deckLimits || {}) }
    const raw = String(limitDraft).trim()
    if (!raw) {
      delete limits[limitDeckId]
      setSetting('deckLimits', limits)
      toast.success(`Daily limit cleared for ${decks.find((d) => d.id === limitDeckId)?.name || 'deck'}`)
      return
    }
    const value = Math.min(999, Math.max(1, Math.round(Number(raw) || 1)))
    setLimitDraft(String(value))
    if (limits[limitDeckId] === value) return
    limits[limitDeckId] = value
    setSetting('deckLimits', limits)
    toast.success(`Daily limit set to ${value} cards`)
  }

  const clearDeckLimit = (id) => {
    const limits = { ...(settings.deckLimits || {}) }
    delete limits[id]
    setSetting('deckLimits', limits)
    if (limitDeckId === id) setLimitDraft('')
    toast.success('Daily limit cleared')
  }

  const toggle = (key, label) => {
    setSetting(key, !settings[key])
    toast.success(`${label} ${!settings[key] ? 'enabled' : 'disabled'}`, { duration: 1400 })
  }

  const downloadBackup = () => {
    exportJson({ folders, decks, cards, reviews, settings }, `lumina-backup-${new Date().toISOString().slice(0, 10)}.json`)
    toast.success('Backup downloaded')
  }

  const onRestoreFile = async (e) => {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    try {
      const data = JSON.parse(await picked.text())
      if (!data || typeof data !== 'object' || (!Array.isArray(data.cards) && !Array.isArray(data.decks))) {
        throw new Error('Not a backup')
      }
      setPendingBackup(data)
    } catch {
      toast.error('That file is not a valid Lumina backup')
    }
  }

  const confirmRestore = () => {
    importData(pendingBackup, 'merge')
    toast.success('Backup merged into your collection')
    setPendingBackup(null)
  }

  const clearReviews = () => {
    useStore.setState({ reviews: [] })
    toast.success('Review history cleared — card schedules were kept')
  }

  const doReset = () => {
    resetAll()
    setResetStep(0)
    setResetText('')
    toast.success('Everything has been reset to a fresh start')
  }

  const closeReset = () => {
    setResetStep(0)
    setResetText('')
  }

  const shortcuts = [
    { keys: ['Space', 'Enter'], action: 'Flip card / rate Good' },
    { keys: ['1', '2', '3', '4'], action: 'Again / Hard / Good / Easy' },
    { keys: ['←'], action: 'Flip back to the question' },
    { keys: ['Esc'], action: 'Close dialogs' },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-300/80">Make it yours</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Settings</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/50">
          Fine-tune your study rhythm, manage your data, and peek under the hood of the scheduler.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* Appearance */}
          <Panel icon={Palette} title="Appearance" subtitle="How Lumina looks to you" delay={0.02}>
            <span className="label">Theme</span>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 rounded-xl border border-violet-500/50 bg-violet-500/10 px-4 py-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/20 text-violet-200"><Moon size={18} /></div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Dark</p>
                  <p className="text-[10px] text-violet-200/60">Active</p>
                </div>
                <Check size={16} className="text-violet-300" />
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 opacity-50" title="Coming soon">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-white/50"><Sun size={18} /></div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white/70">Light</p>
                  <p className="text-[10px] text-white/35">Coming soon</p>
                </div>
                <Lock size={13} className="text-white/30" />
              </div>
            </div>

            <div className="mt-6">
              <span className="label">Accent color <span className="normal-case tracking-normal text-white/30">(preview only)</span></span>
              <div className="flex flex-wrap gap-2.5">
                {ACCENTS.map((a) => (
                  <button
                    key={a.color}
                    type="button"
                    title={a.name}
                    onClick={() => { setAccent(a.color); toast(`Accent preview: ${a.name}`, { duration: 1200 }) }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition hover:scale-110 ${accent === a.color ? 'border-white/80' : 'border-transparent'}`}
                    style={{ backgroundColor: a.color }}
                  >
                    {accent === a.color && <Check size={15} className="text-ink-950" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <Toggle
                checked={reduceMotion}
                onChange={() => { setReduceMotion(!reduceMotion); toast.success(`Reduced motion ${!reduceMotion ? 'on' : 'off'}`, { duration: 1300 }) }}
                label="Reduce motion"
                description="Minimise card and page animations (preview preference)"
                icon={Sparkles}
              />
            </div>
          </Panel>

          {/* Study */}
          <Panel icon={SlidersHorizontal} title="Study" subtitle="Your daily rhythm and review flow" delay={0.08}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="daily-goal">Daily goal</label>
                <div className="relative">
                  <input
                    id="daily-goal"
                    type="number"
                    min="1"
                    max="999"
                    className="input pr-20"
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    onBlur={commitGoal}
                    onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/35">cards / day</span>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="retention">Desired retention · {Math.round(retention * 100)}%</label>
                <input
                  id="retention"
                  type="range"
                  min="0.8"
                  max="0.97"
                  step="0.01"
                  value={retention}
                  onChange={(e) => changeRetention(Number(e.target.value))}
                  className="mt-3 w-full accent-violet-500"
                />
                <div className="mt-1 flex justify-between text-[10px] text-white/30"><span>80% · faster</span><span>97% · thorough</span></div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200">
                  <CalendarDays size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">Per-deck daily card count</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/45">
                    Choose a deck and set how many SRS-priority cards to study each day. Leave the count blank for unlimited.
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="deck-limit-deck">Deck</label>
                      <select
                        id="deck-limit-deck"
                        className="input"
                        value={limitDeckId}
                        onChange={(e) => chooseLimitDeck(e.target.value)}
                      >
                        <option value="">Choose a deck…</option>
                        {decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label" htmlFor="deck-limit-count">Cards / day</label>
                      <div className="relative">
                        <input
                          id="deck-limit-count"
                          type="number"
                          min="1"
                          max="999"
                          className="input pr-20 disabled:opacity-50"
                          placeholder="Unlimited"
                          disabled={!limitDeckId}
                          value={limitDraft}
                          onChange={(e) => setLimitDraft(e.target.value)}
                          onBlur={commitDeckLimit}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/35">cards / day</span>
                      </div>
                    </div>
                  </div>
                  {Object.keys(settings.deckLimits || {}).length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Object.entries(settings.deckLimits).map(([id, value]) => {
                        const deck = decks.find((d) => d.id === id)
                        return (
                          <span key={id} className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/20 bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-100">
                            {deck?.name || id} · {value}
                            <button
                              type="button"
                              aria-label={`Clear ${deck?.name || id} daily limit`}
                              className="text-violet-200/60 transition hover:text-white"
                              onClick={() => clearDeckLimit(id)}
                            >
                              ×
                            </button>
                          </span>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <Toggle
                checked={Boolean(settings.showHints)}
                onChange={() => toggle('showHints', 'Keyboard hints')}
                label="Keyboard hints"
                description="Show shortcut reminders under the study card"
                icon={Keyboard}
              />
              <Toggle
                checked={Boolean(settings.autoAdvance)}
                onChange={() => toggle('autoAdvance', 'Auto advance')}
                label="Auto advance"
                description="Move to the next card automatically after rating"
                icon={Zap}
              />
            </div>
          </Panel>

          {/* Scheduler info */}
          <Panel icon={Activity} title="Scheduler" subtitle="The science behind your reviews" delay={0.14} accent="text-cyan-300">
            <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-violet-500/[0.08] via-transparent to-cyan-500/[0.06] p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold text-white">FSRS-inspired engine</p>
                  <p className="mt-1 text-xs text-white/45">
                    Each answer updates how well you know a card — and when you’ll see it next.
                  </p>
                </div>
                <div className="relative h-16 w-16 shrink-0 rounded-full p-1.5" style={{ background: `conic-gradient(#8b5cf6 ${Math.round(retention * 100)}%, rgba(255,255,255,.08) 0)` }}>
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#101019]">
                    <span className="text-sm font-bold text-white">{Math.round(retention * 100)}%</span>
                    <span className="text-[8px] uppercase tracking-wide text-white/40">target</span>
                  </div>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <Activity size={16} className="mb-2 text-violet-300" />
                  <p className="text-xs font-semibold text-white/85">Stability</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">How long a memory lasts before it starts to fade.</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <Gauge size={16} className="mb-2 text-cyan-300" />
                  <p className="text-xs font-semibold text-white/85">Difficulty</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">How hard the card is for you relative to the rest.</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                  <Target size={16} className="mb-2 text-emerald-300" />
                  <p className="text-xs font-semibold text-white/85">Retention</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">The chance you’ll recall it when it comes back.</p>
                </div>
              </div>
              <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/35">
                <Info size={13} className="mt-0.5 shrink-0" />
                Adjust desired retention above: higher means fewer forgets but more reviews.
              </p>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          {/* Storage */}
          <Panel
            icon={HardDrive}
            title={disk.mode === 'browser' ? 'Browser storage' : 'Local folder'}
            subtitle={disk.mode === 'browser' ? 'Your cards are saved in this browser' : 'Your cards live in a folder you chose'}
            delay={0.04}
            accent="text-emerald-300"
          >
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
                  <FolderOpen size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{disk.mode === 'browser' ? 'Current storage' : 'Current folder'}</p>
                  <p className="mt-0.5 truncate text-xs text-emerald-100/70" title={disk.folderName || ''}>
                    {disk.folderName || (disk.sessionOnly ? 'Session only — nothing is saved' : 'Not connected')}
                  </p>
                  <p className="mt-1 text-[11px] text-white/35">
                    {disk.lastSaved ? `Last saved ${new Date(disk.lastSaved).toLocaleString()}` : 'Autosaves after every change'}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => saveNow().then(() => toast.success(disk.mode === 'browser' ? 'Saved in this browser' : 'Saved to your folder')).catch((e) => toast.error(e.message))}
                className="btn-ghost justify-start"
              >
                <Save size={15} className="text-emerald-300" /> Save now
              </button>
              {disk.mode === 'browser' && (
                <div className="btn-ghost !cursor-default justify-start opacity-70">
                  <FolderOpen size={15} className="text-violet-300" /> Hosted browser storage
                </div>
              )}
              {disk.mode !== 'browser' ? (
                <button
                  type="button"
                  onClick={() => {
                    const p = disk.mode === 'server' ? window.prompt('Full folder path on this device:', disk.folderName || '') : undefined
                    if (p === null) return
                    changeFolder(p).then((h) => toast.success(`Now using ${h.name}`)).catch((e) => toast.error(e.message || 'Cancelled'))
                  }}
                  className="btn-ghost justify-start"
                >
                  <FolderOpen size={15} className="text-violet-300" /> Change folder
                </button>
              ) : diskSupported() ? (
                <button
                  type="button"
                  onClick={() => changeFolder().then((h) => toast.success(`Now using ${h.name}`)).catch((e) => toast.error(e.message || 'Cancelled'))}
                  className="btn-ghost justify-start"
                >
                  <FolderOpen size={15} className="text-violet-300" /> Use device folder
                </button>
              ) : null}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-white/35">
              {disk.mode === 'browser' ? (
                <>This hosted build saves to your browser. Use <b className="text-violet-300">Import / Export</b> for portable backups; the localhost app can still save to a real folder on disk.</>
              ) : (
                <>Nothing is written to browser storage. Media is saved as real files inside a <code className="text-violet-300">media/</code> subfolder next to <code className="text-violet-300">lumina-cards.json</code>.</>
              )}
            </p>
          </Panel>

          {/* Data */}
          <Panel icon={Database} title="Data & backups" subtitle="Portable exports and collection resets" delay={0.06}>
            <div className="mb-5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs">
              <span className="text-white/45">Storage used</span>
              <span className="font-semibold text-white/80">{storageUsed}</span>
            </div>

            <div className="space-y-2.5">
              <button type="button" onClick={downloadBackup} className="btn-ghost w-full justify-start">
                <Download size={16} className="text-violet-300" /> Export full backup
              </button>
              <button type="button" onClick={() => restoreRef.current?.click()} className="btn-ghost w-full justify-start">
                <Upload size={16} className="text-cyan-300" /> Import backup (merge)
              </button>
              <input ref={restoreRef} type="file" accept=".json,application/json" className="hidden" onChange={onRestoreFile} />
              <button type="button" onClick={clearReviews} className="btn-ghost w-full justify-start">
                <RotateCcw size={16} className="text-amber-300" /> Clear review history only
              </button>
              <p className="px-1 text-[11px] leading-relaxed text-white/35">
                Clearing history keeps your card schedules intact. Useful if you want fresh statistics.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-rose-500/20 bg-rose-500/[0.05] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-300"><Trash2 size={17} /></div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white/85">Reset all data</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                    Removes every folder, deck, card and review, then restores the starter collection.
                  </p>
                  <button type="button" className="btn-danger mt-3 !py-2 text-xs" onClick={() => setResetStep(1)}>
                    <Trash2 size={14} /> Reset everything
                  </button>
                </div>
              </div>
            </div>
          </Panel>

          {/* About */}
          <Panel icon={BookOpen} title="About Lumina Cards" subtitle="Version 1.0.0" delay={0.12} accent="text-emerald-300">
            <div className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <Logo className="h-12 w-12 rounded-2xl" />
              <div>
                <p className="font-display text-base font-bold text-white">Lumina Cards</p>
                <p className="text-xs text-white/45">A calmer, smarter way to remember.</p>
              </div>
              <span className="chip ml-auto !border-emerald-400/20 !text-emerald-300/80">v1.0.0</span>
            </div>

            <div className="mt-5">
              <span className="label">Keyboard shortcuts</span>
              <div className="space-y-2">
                {shortcuts.map((s) => (
                  <div key={s.action} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs">
                    <span className="text-white/55">{s.action}</span>
                    <span className="flex items-center gap-1">
                      {s.keys.map((k) => (
                        <kbd key={k} className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/70">{k}</kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {['Documentation', 'Shortcuts guide', 'Community'].map((label) => (
                <button
                  key={label}
                  type="button"
                  disabled
                  title="Coming soon"
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-2 text-[11px] text-white/30"
                >
                  <Lock size={11} /> {label}
                </button>
              ))}
            </div>

            <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-white/30">
              <ShieldCheck size={13} /> Private by design · no account, no tracking
            </p>
          </Panel>
        </div>
      </div>

      {/* Restore confirm */}
      <Modal open={Boolean(pendingBackup)} onClose={() => setPendingBackup(null)} title="Merge this backup?" width="max-w-lg">
        <p className="text-sm leading-relaxed text-white/60">
          Cards, decks and folders from the backup will be merged into your collection. Existing items with the same
          ID will be updated, and your current data will not be deleted.
        </p>
        <p className="mt-2 text-xs text-white/40">
          Cards: {pendingBackup?.cards?.length ?? 0} · Decks: {pendingBackup?.decks?.length ?? 0} · Reviews: {pendingBackup?.reviews?.length ?? 0}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPendingBackup(null)}>Cancel</button>
          <button type="button" className="btn-primary" onClick={confirmRestore}><Check size={15} /> Merge backup</button>
        </div>
      </Modal>

      {/* Double-confirm reset */}
      <Modal open={resetStep > 0} onClose={closeReset} title={resetStep === 1 ? 'Reset all data?' : 'Last chance'} width="max-w-lg">
        {resetStep === 1 ? (
          <>
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.07] p-4">
              <Info size={18} className="mt-0.5 shrink-0 text-rose-300" />
              <p className="text-sm leading-relaxed text-white/65">
                This will permanently delete <span className="font-semibold text-white">{cards.length} cards</span>,{' '}
                <span className="font-semibold text-white">{decks.length} decks</span>,{' '}
                <span className="font-semibold text-white">{folders.length} folders</span> and{' '}
                <span className="font-semibold text-white">{reviews.length} reviews</span>. Export a backup first if you’re unsure.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={closeReset}>Keep my data</button>
              <button type="button" className="btn-danger" onClick={() => setResetStep(2)}>Continue</button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-white/60">
              Type <span className="font-mono font-bold text-rose-300">RESET</span> below to confirm. There is no undo.
            </p>
            <input
              className="input mt-4 font-mono tracking-widest"
              value={resetText}
              autoFocus
              onChange={(e) => setResetText(e.target.value)}
              placeholder="RESET"
            />
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={closeReset}>Cancel</button>
              <button type="button" className="btn-danger" disabled={resetText !== 'RESET'} onClick={doReset}>
                <Trash2 size={15} /> Delete everything
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
