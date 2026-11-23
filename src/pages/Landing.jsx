import { Link } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Check,
  ChevronRight,
  Code2,
  Command,
  FolderTree,
  GraduationCap,
  Layers,
  Lock,
  MousePointer2,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import Logo from '../components/Logo'

const navItems = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how' },
  { label: 'Why Lumina', href: '#why' },
]

const features = [
  {
    icon: Brain,
    title: 'FSRS that actually works',
    text: 'Stability, difficulty and retrievability modeled for every card. Four simple ratings, smarter intervals, less busywork.',
    color: 'from-violet-500/25 to-fuchsia-500/5 text-violet-300',
  },
  {
    icon: Layers,
    title: '3D study sessions',
    text: 'A focused flip experience with keyboard shortcuts, auto-advance and a calm, distraction-free rhythm.',
    color: 'from-cyan-400/25 to-blue-500/5 text-cyan-300',
  },
  {
    icon: FolderTree,
    title: 'Folders within folders',
    text: 'Build any hierarchy — subject → chapter → topic — and place decks exactly where they belong.',
    color: 'from-amber-400/25 to-orange-500/5 text-amber-300',
  },
  {
    icon: Code2,
    title: 'Cards that can express anything',
    text: 'Markdown, KaTeX, GFM tables, syntax-highlighted code, Mermaid diagrams and crisp inline SVG.',
    color: 'from-emerald-400/25 to-teal-500/5 text-emerald-300',
  },
  {
    icon: ShieldCheck,
    title: 'Your data, your folder',
    text: 'No account, no cloud lock-in. Everything is saved as plain files in a folder you choose on your own device.',
    color: 'from-rose-400/25 to-pink-500/5 text-rose-300',
  },
  {
    icon: Zap,
    title: 'Import in seconds',
    text: 'Bring cards from CSV, Anki TSV, Markdown, JSON or ZIP. One bundle can create dozens of decks at once.',
    color: 'from-indigo-400/25 to-violet-500/5 text-indigo-300',
  },
]

const steps = [
  {
    n: '01',
    icon: FolderTree,
    title: 'Choose a home',
    text: 'Pick a local folder. Lumina keeps your JSON and media there — portable, private and yours forever.',
  },
  {
    n: '02',
    icon: Sparkles,
    title: 'Build your library',
    text: 'Create decks inside nested folders, or import a whole bundle and let the structure appear automatically.',
  },
  {
    n: '03',
    icon: GraduationCap,
    title: 'Review and remember',
    text: 'Flip through due cards, rate your recall, and let the scheduler bring each idea back at the right moment.',
  },
]

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}

function SectionLabel({ children }) {
  return (
    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-violet-200">
      <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_12px_#a78bfa]" />
      {children}
    </div>
  )
}

function HeroVisual() {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), { stiffness: 140, damping: 18 })
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), { stiffness: 140, damping: 18 })

  const onMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    mx.set((event.clientX - rect.left) / rect.width - 0.5)
    my.set((event.clientY - rect.top) / rect.height - 0.5)
  }

  const onLeave = () => {
    mx.set(0)
    my.set(0)
  }

  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="landing-scene relative mx-auto h-[390px] w-full max-w-[560px] sm:h-[460px]"
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative h-full w-full"
      >
        {/* glow platform */}
        <div className="absolute bottom-6 left-1/2 h-20 w-[78%] -translate-x-1/2 rounded-[50%] bg-violet-600/30 blur-3xl" />

        {/* back cards */}
        <div className="absolute left-2 top-16 w-[82%] -rotate-[10deg] rounded-[24px] border border-white/10 bg-gradient-to-br from-cyan-500/20 to-blue-700/10 p-5 shadow-2xl backdrop-blur-xl landing-depth-far">
          <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-cyan-200/60">
            <FolderTree size={13} /> Computer Science
          </div>
          <div className="space-y-2">
            <div className="h-2.5 w-4/5 rounded-full bg-white/15" />
            <div className="h-2.5 w-3/5 rounded-full bg-white/10" />
          </div>
        </div>
        <div className="absolute right-0 top-8 w-[78%] rotate-[9deg] rounded-[24px] border border-white/10 bg-gradient-to-br from-fuchsia-500/20 to-violet-700/10 p-5 shadow-2xl backdrop-blur-xl landing-depth-mid">
          <div className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-fuchsia-200/60">
            <Brain size={13} /> Memory model
          </div>
          <div className="flex items-end gap-1.5">
            {[38, 55, 44, 72, 61, 88].map((h, i) => (
              <div key={i} className="w-5 rounded-t-md bg-gradient-to-t from-violet-600/50 to-fuchsia-300/70" style={{ height: h }} />
            ))}
          </div>
        </div>

        {/* front card */}
        <div className="absolute left-1/2 top-[104px] w-[88%] -translate-x-1/2 rounded-[26px] border border-white/15 bg-[#141421]/85 p-5 shadow-[0_40px_90px_-35px_rgba(124,58,237,.85)] backdrop-blur-2xl landing-depth-front sm:top-[118px] sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Logo className="h-9 w-9 rounded-xl" glow={false} />
              <div>
                <p className="font-display text-sm font-bold text-white">Lumina Cards</p>
                <p className="text-[10px] text-white/35">STEM / Mathematics</p>
              </div>
            </div>
            <span className="chip !border-violet-400/25 !bg-violet-500/10 !text-[10px] !text-violet-200">Due now</span>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/30">Question</p>
            <p className="mt-2 font-display text-base font-semibold leading-snug text-white sm:text-lg">
              What is the quadratic formula?
            </p>
            <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/30">Answer</p>
            <p className="mt-2 text-sm text-cyan-100/90">x = (−b ± √(b² − 4ac)) / 2a</p>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2">
            {[
              ['Again', 'bg-rose-500/15 text-rose-200'],
              ['Hard', 'bg-amber-500/15 text-amber-200'],
              ['Good', 'bg-violet-500/20 text-violet-100'],
              ['Easy', 'bg-cyan-500/15 text-cyan-200'],
            ].map(([label, color], i) => (
              <div key={label} className={`rounded-xl border border-white/5 py-2 text-center text-[10px] font-semibold ${color} ${i === 2 ? 'ring-1 ring-violet-400/40' : ''}`}>
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* floating chips */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-1 top-1/2 flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-200 shadow-xl backdrop-blur-xl sm:-left-6"
        >
          <span className="grid h-6 w-6 place-items-center rounded-lg bg-emerald-400/20"><Check size={13} /></span>
          Saved locally
        </motion.div>
        <motion.div
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-1 bottom-10 flex items-center gap-2 rounded-2xl border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-[11px] font-semibold text-violet-100 shadow-xl backdrop-blur-xl sm:-right-4"
        >
          <Star size={14} className="text-violet-300" /> 94% retention
        </motion.div>
      </motion.div>
    </div>
  )
}

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#08080d] text-white">
      {/* ambient background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="landing-grid absolute inset-0" />
        <div className="absolute -left-40 -top-48 h-[520px] w-[520px] rounded-full bg-violet-600/25 blur-[130px]" />
        <div className="absolute -right-40 top-10 h-[480px] w-[480px] rounded-full bg-cyan-500/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[420px] w-[420px] rounded-full bg-fuchsia-600/10 blur-[140px]" />
      </div>

      {/* navbar */}
      <header className="relative z-40 border-b border-white/5 backdrop-blur-xl">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center gap-4 px-5 sm:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <Logo className="h-11 w-11 rounded-2xl transition-transform duration-300 group-hover:scale-110" />
            <span className="hidden font-display text-lg font-bold tracking-tight sm:block">Lumina<span className="text-violet-400">.</span></span>
          </Link>

          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} className="rounded-lg px-3.5 py-2 text-sm text-white/55 transition hover:bg-white/5 hover:text-white">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 md:ml-4">
            <Link to="/app" className="hidden btn-ghost !py-2 !text-xs sm:inline-flex">
              Open app <ArrowUpRight size={14} />
            </Link>
            <Link to="/app" className="btn-primary !px-4 !py-2 !text-xs" data-get-started>
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:pb-28 lg:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10">
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.09 } } }} className="min-w-0">
            <motion.div variants={fadeUp}>
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/60 backdrop-blur">
                <Logo className="h-5 w-5 rounded-md" glow={false} />
                Local-first spaced repetition · FSRS engine
              </div>
            </motion.div>

            <motion.h1 variants={fadeUp} className="font-display text-[clamp(2.8rem,7vw,5.4rem)] font-extrabold leading-[1.02] tracking-[-.045em]">
              Remember everything.
              <span className="block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
                Beautifully.
              </span>
            </motion.h1>

            <motion.p variants={fadeUp} className="mt-6 max-w-xl text-base leading-relaxed text-white/55 sm:text-lg">
              Lumina Cards turns your notes into a premium study studio. Nested folders, rich Markdown cards,
              3D reviews and a scheduler that knows when you&apos;re about to forget — all saved to a folder you own.
            </motion.p>

            <motion.div variants={fadeUp} className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/app" className="btn-primary group !px-6 !py-3.5 !text-sm !shadow-[0_18px_50px_-18px_rgba(139,92,246,.95)]" data-get-started>
                Get started free
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <a href="#how" className="btn-ghost group !px-6 !py-3.5 !text-sm">
                <Play size={15} className="fill-current text-violet-300" />
                See how it works
              </a>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] font-medium text-white/35">
              {[
                { icon: Lock, text: 'No account required' },
                { icon: ShieldCheck, text: 'Nothing uploaded' },
                { icon: Command, text: 'Keyboard-first' },
              ].map(({ icon: Icon, text }) => (
                <span key={text} className="flex items-center gap-2"><Icon size={13} className="text-violet-300/70" /> {text}</span>
              ))}
            </motion.div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <HeroVisual />
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-16 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 border-y border-white/5 py-6 text-[11px] font-semibold uppercase tracking-[.18em] text-white/25">
          <span>Built for curious minds</span>
          <span className="hidden h-1 w-1 rounded-full bg-violet-400/60 sm:block" />
          <span>Students</span>
          <span className="hidden h-1 w-1 rounded-full bg-cyan-400/60 sm:block" />
          <span>Developers</span>
          <span className="hidden h-1 w-1 rounded-full bg-pink-400/60 sm:block" />
          <span>Lifelong learners</span>
        </motion.div>
      </section>

      {/* features */}
      <section id="features" className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <SectionLabel>Everything you need</SectionLabel>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
            A study tool that feels like the <span className="text-violet-300">future</span>.
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-white/50 sm:text-base">
            Every detail is designed to remove friction between you and what you&apos;re trying to remember.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.06, duration: 0.5 }}
                whileHover={{ y: -8 }}
                className="group landing-card relative overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl transition-colors hover:border-violet-400/30"
              >
                <div className={`mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${feature.color} shadow-lg`}>
                  <Icon size={21} />
                </div>
                <h3 className="font-display text-base font-bold text-white">{feature.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/45">{feature.text}</p>
                <span className="absolute right-5 top-5 font-display text-xs font-bold text-white/10 transition group-hover:text-violet-300/40">
                  0{i + 1}
                </span>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <SectionLabel>Three simple moves</SectionLabel>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">From blank slate to daily habit.</h2>
        </div>

        <div className="relative mt-16 grid gap-6 md:grid-cols-3">
          <div className="absolute left-16 right-16 top-9 hidden h-px bg-gradient-to-r from-violet-500/10 via-violet-400/50 to-cyan-400/10 md:block" />
          {steps.map((step, i) => {
            const Icon = step.icon
            return (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative text-center"
              >
                <div className="relative mx-auto mb-6 grid h-18 w-18 place-items-center rounded-[22px] border border-violet-400/20 bg-[#12121d] text-violet-200 shadow-[0_0_50px_-18px_rgba(139,92,246,.9)]" style={{ width: 72, height: 72 }}>
                  <Icon size={26} />
                  <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-[#08080d] text-[10px] font-bold text-white/50">{step.n}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-white/45">{step.text}</p>
              </motion.div>
            )
          })}
        </div>

        <div className="mt-16 flex justify-center">
          <Link to="/app" className="group inline-flex items-center gap-2 text-sm font-semibold text-violet-300 transition hover:text-violet-200">
            Open your library <ChevronRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* why */}
      <section id="why" className="relative z-10 mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
            <SectionLabel>Organized by design</SectionLabel>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
              Your knowledge has <span className="text-cyan-300">structure</span>.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/50 sm:text-base">
              Nest folders as deeply as you like, drop decks anywhere, and move them without losing a single card or review.
              The sidebar mirrors your real structure, so you always know where you are.
            </p>

            <div className="mt-8 space-y-3">
              {[
                'Unlimited folder → subfolder → deck nesting',
                'Full path labels everywhere, no cryptic IDs',
                'Recursive cleanup when you delete a folder',
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-white/65">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-300"><Check size={13} /></span>
                  {item}
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="relative">
            <div className="landing-scene rounded-[30px] border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.01] p-5 shadow-2xl backdrop-blur-2xl sm:p-7">
              <div className="mb-5 flex items-center gap-3 border-b border-white/5 pb-4">
                <Logo className="h-9 w-9 rounded-xl" glow={false} />
                <div>
                  <p className="font-display text-sm font-bold">Your library</p>
                  <p className="text-[10px] text-white/35">8 decks · 412 cards</p>
                </div>
                <span className="ml-auto chip !text-[10px]">Synced to disk</span>
              </div>

              <div className="space-y-2 font-mono text-xs">
                {[
                  { depth: 0, label: '▾ STEM', color: 'text-violet-300' },
                  { depth: 1, label: '▾ Biology', color: 'text-emerald-300' },
                  { depth: 2, label: '● Cell Structure', color: 'text-white/65', dot: '#34d399' },
                  { depth: 2, label: '● Genetics', color: 'text-white/65', dot: '#22d3ee' },
                  { depth: 1, label: '▾ Computer Science', color: 'text-cyan-300' },
                  { depth: 2, label: '● Algorithms', color: 'text-white/65', dot: '#8b5cf6' },
                  { depth: 0, label: '▾ Languages', color: 'text-amber-300' },
                  { depth: 1, label: '● Japanese Basics', color: 'text-white/65', dot: '#fb7185' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2 rounded-lg bg-white/[0.025] px-3 py-2" style={{ marginLeft: row.depth * 18 }}>
                    {row.dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: row.dot }} />}
                    <span className={row.color}>{row.label}</span>
                  </div>
                ))}
              </div>

              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -bottom-5 -left-3 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#141421]/90 px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-xl sm:-left-7"
              >
                <MousePointer2 size={14} className="text-violet-300" /> Drag decks anywhere
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* final cta */}
      <section className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-24 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="landing-card relative overflow-hidden rounded-[36px] border border-violet-400/20 bg-gradient-to-br from-violet-600/25 via-indigo-600/10 to-cyan-500/10 px-6 py-16 text-center backdrop-blur-2xl sm:px-12">
          <div className="pointer-events-none absolute inset-0 landing-grid opacity-40" />
          <Logo className="relative mx-auto mb-6 h-16 w-16 rounded-3xl" />
          <h2 className="relative font-display text-3xl font-bold tracking-tight sm:text-5xl">Your next breakthrough starts here.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/60 sm:text-base">
            Open Lumina, choose a folder, and make your first deck in under a minute.
          </p>
          <Link to="/app" className="btn-primary relative mt-8 !px-7 !py-3.5 !text-sm" data-get-started>
            Get started now <ArrowRight size={17} />
          </Link>
          <p className="relative mt-5 text-[11px] text-white/35">Free · Local-first · No sign-up</p>
        </motion.div>
      </section>

      {/* footer */}
      <footer className="relative z-10 border-t border-white/5">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-5 px-5 py-8 text-center sm:flex-row sm:px-8 sm:text-left">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9 rounded-xl" glow={false} />
            <div>
              <p className="font-display text-sm font-bold">Lumina Cards</p>
              <p className="text-[10px] text-white/30">A calmer, smarter way to remember.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-[11px] text-white/35">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#why" className="hover:text-white">Why Lumina</a>
            <Link to="/app" className="font-semibold text-violet-300 hover:text-violet-200">Launch app</Link>
          </div>
          <p className="text-[10px] text-white/20">© {new Date().getFullYear()} Lumina Cards</p>
        </div>
      </footer>
    </div>
  )
}
