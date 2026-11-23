import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  FolderOpen, HardDrive, ShieldCheck, Image as ImageIcon, FileJson,
  ArrowRight, RefreshCw, AlertTriangle, Check,
} from 'lucide-react'
import Logo from './Logo'
import {
  initDisk, chooseFolder, reconnectFolder, continueWithoutFolder,
  loadIntoStore, startAutoSave,
} from '../lib/diskController'
import { diskSupported } from '../lib/disk'

function SetupCard({ title, subtitle, icon: Icon, children, footer }) {
  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="glass w-full max-w-xl overflow-hidden rounded-[28px] shadow-2xl"
      >
        <div className="border-b border-white/5 bg-gradient-to-br from-violet-500/15 to-cyan-500/5 p-7">
          <div className="mb-5 flex items-center gap-3">
            <Logo className="h-11 w-11 rounded-2xl" />
            <div>
              <p className="font-display text-lg font-bold text-white">Lumina Cards</p>
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-violet-400">Local-first flashcards</p>
            </div>
          </div>
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-violet-400/25 bg-violet-500/10 text-violet-200">
            <Icon size={26} />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/50">{subtitle}</p>
        </div>
        <div className="p-7">{children}</div>
        {footer && <div className="border-t border-white/5 bg-white/[0.02] px-7 py-4">{footer}</div>}
      </motion.div>
    </div>
  )
}

const rows = [
  { icon: FileJson, text: 'Decks, cards, tags and review history in lumina-cards.json' },
  { icon: ImageIcon, text: 'Images, audio and video as real files in a media/ folder' },
  { icon: ShieldCheck, text: 'Nothing is uploaded or stored in browser storage' },
]

export default function FolderGate({ children }) {
  const [status, setStatus] = useState('checking')
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [folderPath, setFolderPath] = useState('')
  const usesPicker = diskSupported()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const result = await initDisk()
        if (cancelled) return
        if (result.state === 'ready') {
          await loadIntoStore()
          startAutoSave()
          if (!cancelled) setStatus('ready')
        } else if (result.state === 'needs-permission') {
          setSaved(result.saved)
          setStatus('needs-permission')
        } else {
          setStatus(result.state)
        }
      } catch (e) {
        if (!cancelled) { setError(e.message || String(e)); setStatus('needs-folder') }
      }
    })()
    return () => { cancelled = true }
  }, [])

  const handleChoose = async () => {
    setBusy(true); setError('')
    try {
      await chooseFolder(folderPath.trim() || undefined)
      await loadIntoStore()
      startAutoSave()
      setStatus('ready')
    } catch (e) {
      setError(e.name === 'AbortError' ? 'Folder selection was cancelled.' : (e.message || String(e)))
    } finally { setBusy(false) }
  }

  const handleReconnect = async () => {
    setBusy(true); setError('')
    try {
      await reconnectFolder(saved)
      await loadIntoStore()
      startAutoSave()
      setStatus('ready')
    } catch (e) {
      setError(e.message || String(e))
    } finally { setBusy(false) }
  }

  const handleMemoryOnly = () => {
    continueWithoutFolder()
    setStatus('ready')
  }

  if (status === 'ready') return children

  if (status === 'checking') {
    return (
      <div className="grid min-h-screen place-items-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }} className="h-10 w-10 rounded-xl border-2 border-violet-500/30 border-t-violet-400" />
      </div>
    )
  }

  if (status === 'needs-permission') {
    return (
      <SetupCard
        title="Reconnect your data folder"
        subtitle={`Your browser needs permission again to open “${saved?.name || 'your folder'}”. This happens after every restart — your cards stay on disk.`}
        icon={RefreshCw}
        footer={<p className="text-center text-[11px] text-white/30">Choose a different folder instead? <button onClick={handleChoose} className="font-semibold text-violet-300 hover:text-violet-200">Browse…</button></p>}
      >
        {error && <p className="mb-4 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">{error}</p>}
        <button onClick={handleReconnect} disabled={busy} className="btn-primary w-full">
          {busy ? 'Connecting…' : <><RefreshCw size={16} /> Open “{saved?.name}”</>}
        </button>
      </SetupCard>
    )
  }

  if (status === 'unsupported') {
    return (
      <SetupCard
        title="Local folder access isn't available here"
        subtitle="This browser can't open a folder directly. Use Chrome or Edge on desktop for full local storage, or continue for this session only (nothing will be saved)."
        icon={AlertTriangle}
      >
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-100/80">
          For permanent storage, open this project in <b>Chrome</b> or <b>Edge</b> at localhost — then you can pick any folder on your device.
        </div>
        <button onClick={handleMemoryOnly} className="btn-ghost mt-5 w-full">Continue without saving</button>
      </SetupCard>
    )
  }

  return (
    <SetupCard
      title="Choose where your cards live"
      subtitle="Pick any folder on your device. Lumina saves everything there as plain files you own — close the app, move the folder, come back, and pick up exactly where you left off."
      icon={FolderOpen}
      footer={<p className="text-center text-[11px] text-white/30">You can change this folder any time in Settings.</p>}
    >
      {error && <p className="mb-4 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">{error}</p>}
      <div className="mb-5">
        <label className="label" htmlFor="lumina-folder-path">
          {usesPicker ? 'Or enter a folder path directly' : 'Full folder path on this device'}
        </label>
        <input
          id="lumina-folder-path"
          className="input font-mono text-xs"
          value={folderPath}
          onChange={(e) => setFolderPath(e.target.value)}
          placeholder="C:\Users\You\Documents\Lumina Cards"
          spellCheck={false}
        />
        <p className="mt-1.5 text-[11px] leading-relaxed text-white/35">
          Recommended in the in-app preview. The folder is created automatically if it doesn't exist.
        </p>
      </div>
      <div className="space-y-2.5">
        {rows.map(({ icon: Icon, text }) => (
          <div key={text} className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
            <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-500/15 text-violet-300"><Icon size={15} /></div>
            <p className="text-xs leading-relaxed text-white/60">{text}</p>
            <Check size={14} className="ml-auto mt-1 shrink-0 text-emerald-400/70" />
          </div>
        ))}
      </div>
      <button onClick={handleChoose} disabled={busy} className="btn-primary mt-6 w-full !py-3">
        {busy ? 'Preparing folder…' : usesPicker
          ? <><HardDrive size={17} /> Choose device folder <ArrowRight size={16} /></>
          : <><HardDrive size={17} /> Use this folder <ArrowRight size={16} /></>}
      </button>
      <button onClick={handleMemoryOnly} className="mt-3 w-full py-2 text-[11px] text-white/35 transition hover:text-white/60">
        Skip — use this session only (no saving)
      </button>
    </SetupCard>
  )
}
