import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Code2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Info,
  Plus,
  RotateCcw,
  UploadCloud,
  X,
} from 'lucide-react'
import Modal from '../components/Modal'
import { useStore, uid } from '../store/useStore'
import { parseFile, parseMarkdownCards, parseMarkdownDecks, cardsToStore } from '../lib/importers'
import { ensureFolderPath, folderOptions } from '../lib/folders'
import { exportMarkdown, exportCsv, exportAnki, exportJson } from '../lib/exporters'
import { formatBytes } from '../lib/media'

const ACCEPT = '.csv,.tsv,.md,.markdown,.txt,.json,.zip,.apkg'

function SectionHeader({ icon: Icon, title, subtitle, accent = 'violet' }) {
  const palette = accent === 'cyan'
    ? 'from-cyan-400/20 to-transparent text-cyan-300'
    : 'from-violet-500/20 to-transparent text-violet-300'
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br ${palette}`}>
        <Icon size={19} />
      </div>
      <div>
        <h2 className="font-display text-lg font-bold text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-white/45">{subtitle}</p>}
      </div>
    </div>
  )
}

export default function ImportExport() {
  const folders = useStore((s) => s.folders)
  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const reviews = useStore((s) => s.reviews)
  const settings = useStore((s) => s.settings)
  const addDeck = useStore((s) => s.addDeck)
  const importData = useStore((s) => s.importData)

  // ---- Import state ----
  const fileRef = useRef(null)
  const [file, setFile] = useState(null)
  const [sourceLabel, setSourceLabel] = useState('')
  const [parsed, setParsed] = useState([])
  const [decksToImport, setDecksToImport] = useState([])
  const [parsing, setParsing] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [pasted, setPasted] = useState('')
  const [targetDeck, setTargetDeck] = useState(() => decks[0]?.id || '__new__')
  const [newDeckName, setNewDeckName] = useState('')
  const [newDeckFolder, setNewDeckFolder] = useState('')
  const [mode, setMode] = useState('merge')

  const selectableFolders = useMemo(() => folderOptions(folders), [folders])

  // ---- Export state ----
  const [exportTarget, setExportTarget] = useState(() => decks[0]?.id || '__all__')
  const restoreRef = useRef(null)
  const [pendingBackup, setPendingBackup] = useState(null)

  const previewCards = decksToImport.length ? decksToImport.flatMap((d) => d.cards) : parsed

  const storageUsed = useMemo(
    () => formatBytes(new Blob([JSON.stringify({ folders, decks, cards, reviews, settings })]).size),
    [folders, decks, cards, reviews, settings],
  )

  const clearSelection = () => {
    setFile(null)
    setSourceLabel('')
    setParsed([])
    setDecksToImport([])
  }

  const handleFile = async (picked) => {
    if (!picked) return
    setFile(picked)
    setSourceLabel(picked.name)
    setParsed([])
    setDecksToImport([])

    if (/\.apkg$/i.test(picked.name)) {
      toast('Anki .apkg packages are SQLite databases. Export as CSV / Anki TSV / Markdown from Anki instead — those import perfectly here.', {
        icon: 'ℹ️',
        duration: 6500,
      })
      return
    }

    setParsing(true)
    try {
      const result = await parseFile(picked)
      const list = result.cards || []
      const bundled = result.decks || []
      setParsed(list)
      setDecksToImport(bundled)
      if (bundled.length) {
        const total = bundled.reduce((n, d) => n + d.cards.length, 0)
        toast.success(`Found ${bundled.length} decks · ${total} cards in ${picked.name}`, { icon: '📚' })
      } else if (list.length) toast.success(`Found ${list.length} card${list.length === 1 ? '' : 's'} in ${picked.name}`)
      else toast.error('No cards found in that file. Check the format or try a Markdown / CSV file.')
    } catch (error) {
      console.error(error)
      toast.error('Could not read that file. Try an unencrypted CSV, Markdown, JSON or ZIP file.')
    } finally {
      setParsing(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const picked = e.dataTransfer?.files?.[0]
    if (picked) handleFile(picked)
  }

  const parsePasted = () => {
    if (!pasted.trim()) {
      toast.error('Paste some card text first')
      return
    }
    const bundled = parseMarkdownDecks(pasted)
    const result = bundled.length ? [] : parseMarkdownCards(pasted)
    if (!bundled.length && !result.length) {
      toast.error('Could not find cards. Try "Question :: Answer" lines or ## headings with an answer below.')
      return
    }
    clearSelection()
    setSourceLabel('Pasted text')
    setParsed(result)
    setDecksToImport(bundled)
    toast.success(bundled.length
      ? `Found ${bundled.length} decks · ${bundled.reduce((n, d) => n + d.cards.length, 0)} cards`
      : `Found ${result.length} card${result.length === 1 ? '' : 's'}`)
  }

  const doImport = () => {
    if (decksToImport.length) {
      let created = 0
      let imported = 0
      useStore.setState((s) => {
        let workingFolders = [...s.folders]
        const decks = [...s.decks]
        const cards = [...s.cards]
        for (const bundle of decksToImport) {
          const { folderId, folders: nextFolders } = ensureFolderPath(
            bundle.folder,
            workingFolders,
            bundle.color || '#8b5cf6',
          )
          workingFolders = nextFolders
          const deck = {
            id: uid(),
            name: bundle.name,
            description: bundle.description || 'Imported from Markdown deck bundle',
            color: bundle.color || '#8b5cf6',
            folderId,
            createdAt: Date.now(),
          }
          decks.push(deck)
          const newCards = cardsToStore(bundle.cards, deck.id)
          cards.push(...newCards)
          imported += newCards.length
          created++
        }
        return { folders: workingFolders, decks, cards }
      })
      toast.success(`Created ${created} deck${created === 1 ? '' : 's'} with ${imported} card${imported === 1 ? '' : 's'}`, { icon: '🎉', duration: 2600 })
      clearSelection()
      setPasted('')
      return
    }
    if (!parsed.length) return
    let deckId = targetDeck
    if (targetDeck === '__new__') {
      const name = newDeckName.trim()
      if (!name) {
        toast.error('Name the new deck first')
        return
      }
      deckId = addDeck({
        name,
        description: 'Imported cards',
        color: '#8b5cf6',
        folderId: newDeckFolder || null,
      })
    }
    const newCards = cardsToStore(parsed, deckId)
    if (!newCards.length) {
      toast.error('No valid cards to import')
      return
    }
    useStore.setState((s) => ({ cards: [...s.cards, ...newCards] }))
    toast.success(`Imported ${newCards.length} card${newCards.length === 1 ? '' : 's'}`, {
      icon: '🎉',
      duration: 2200,
    })
    clearSelection()
    setPasted('')
  }

  // ---- Export helpers ----
  const downloadBackup = () => {
    exportJson({ folders, decks, cards, reviews, settings }, `lumina-backup-${new Date().toISOString().slice(0, 10)}.json`)
    toast.success('Full backup downloaded')
  }

  const handleExport = (kind) => {
    if (exportTarget === '__all__' && kind !== 'json') {
      toast('Pick a specific deck to export cards in that format')
      return
    }
    if (kind === 'json') {
      if (exportTarget === '__all__') {
        downloadBackup()
      } else {
        const deck = decks.find((d) => d.id === exportTarget)
        const own = cards.filter((c) => c.deckId === exportTarget)
        exportJson({ deck, cards: own }, `${deck?.name || 'deck'}-cards.json`)
        toast.success('Deck JSON downloaded')
      }
      return
    }
    const deck = decks.find((d) => d.id === exportTarget)
    if (!deck) {
      toast.error('That deck no longer exists')
      return
    }
    const own = cards.filter((c) => c.deckId === exportTarget)
    if (!own.length) {
      toast.error('That deck has no cards to export')
      return
    }
    if (kind === 'md') exportMarkdown(deck, own)
    if (kind === 'csv') exportCsv(deck, own)
    if (kind === 'anki') exportAnki(deck, own)
    toast.success(`Exported ${own.length} cards`)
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
    importData(pendingBackup, mode)
    toast.success(`Backup restored (${mode} mode)`)
    setPendingBackup(null)
  }

  const FORMATS = [
    { id: 'md', label: 'Markdown', desc: 'Readable .md', icon: FileText, color: 'text-violet-300' },
    { id: 'csv', label: 'CSV', desc: 'Excel / Sheets', icon: FileSpreadsheet, color: 'text-emerald-300' },
    { id: 'anki', label: 'Anki TSV', desc: 'Basic note type', icon: Code2, color: 'text-cyan-300' },
    { id: 'json', label: 'JSON', desc: 'Deck data', icon: Database, color: 'text-amber-300' },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-300/80">Your data, your way</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Import &amp; Export</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/50">
          Bring cards in from almost anywhere, and take your collection with you whenever you like.
          Everything stays portable and human-readable.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* ================= IMPORT ================= */}
        <section className="glass rounded-[24px] p-5 sm:p-7">
          <SectionHeader icon={UploadCloud} title="Import cards" subtitle="Drop a file, or paste card text below" />

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click() }}
            className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-9 text-center transition-all ${
              dragOver
                ? 'border-violet-400 bg-violet-500/10 scale-[1.01]'
                : 'border-white/15 bg-white/[0.02] hover:border-violet-500/50 hover:bg-violet-500/[0.05]'
            }`}
          >
            <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/25 bg-violet-500/10 text-violet-200">
              <UploadCloud size={23} />
            </div>
            <p className="text-sm font-semibold text-white/85">Drop your file here or click to browse</p>
            <p className="mt-1 text-xs text-white/40">CSV · TSV · Markdown · TXT · JSON · ZIP · Anki .txt</p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {['CSV', 'TSV', 'MD', 'JSON', 'ZIP'].map((f) => <span key={f} className="chip !py-0.5 !text-[10px]">{f}</span>)}
            </div>
          </div>

          <AnimatePresence>
            {file && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
                  <FileText size={17} className="shrink-0 text-violet-300" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white/85">{sourceLabel}</p>
                    <p className="text-[11px] text-white/40">
                      {/\.apkg$/i.test(file.name)
                        ? 'Anki package — not readable in-browser'
                        : parsing ? 'Parsing…'
                          : decksToImport.length
                            ? `${decksToImport.length} deck${decksToImport.length === 1 ? '' : 's'} · ${decksToImport.reduce((n, d) => n + d.cards.length, 0)} cards found`
                            : `${parsed.length} card${parsed.length === 1 ? '' : 's'} found`}
                    </p>
                  </div>
                  <button type="button" onClick={clearSelection} className="rounded-lg p-1.5 text-white/40 hover:bg-white/10 hover:text-white" aria-label="Clear file">
                    <X size={16} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {decksToImport.length > 0 && (
            <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-3">
              <p className="text-xs font-semibold text-emerald-200">Multi-deck bundle detected</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/50">
                These decks, folders and subfolders will be created automatically — no target deck needed.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {decksToImport.map((d, i) => (
                  <span key={i} className="chip !py-0.5 !text-[10px]">
                    {d.name} · {d.cards.length}{d.folder ? ` · ${d.folder}` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {previewCards.length > 0 && (
            <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
              <div className="border-b border-white/10 bg-white/[0.03] px-3.5 py-2 text-[10px] font-bold uppercase tracking-widest text-white/40">
                Preview · first {Math.min(5, previewCards.length)} of {previewCards.length}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-xs">
                  <thead className="text-[10px] uppercase tracking-wider text-white/35">
                    <tr>
                      <th className="px-3.5 py-2 font-semibold">#</th>
                      <th className="px-3.5 py-2 font-semibold">Front</th>
                      <th className="px-3.5 py-2 font-semibold">Back</th>
                      <th className="px-3.5 py-2 font-semibold">Tags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-white/70">
                    {previewCards.slice(0, 5).map((c, i) => (
                      <tr key={i} className="hover:bg-white/[0.03]">
                        <td className="px-3.5 py-2.5 text-white/30">{i + 1}</td>
                        <td className="max-w-[200px] px-3.5 py-2.5"><span className="block truncate" title={c.front}>{c.front}</span></td>
                        <td className="max-w-[200px] px-3.5 py-2.5"><span className="block truncate" title={c.back}>{c.back}</span></td>
                        <td className="px-3.5 py-2.5">
                          <div className="flex gap-1">
                            {(c.tags || []).slice(0, 2).map((t) => <span key={t} className="chip !px-1.5 !py-0.5 !text-[9px]">{t}</span>)}
                            {!c.tags?.length && <span className="text-white/25">—</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Paste markdown */}
          <div className="mt-6">
            <label className="label" htmlFor="paste-markdown">Or paste Markdown cards</label>
            <textarea
              id="paste-markdown"
              className="input min-h-[104px] resize-y font-mono text-xs leading-relaxed"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder={'Q: What is photosynthesis?\nA: The process plants use to turn light into energy.\n\n## Another question\nThe answer goes here.'}
            />
            <button type="button" onClick={parsePasted} className="btn-ghost mt-2 !py-2 text-xs">
              <ClipboardPaste size={14} /> Parse pasted text
            </button>
          </div>

          {/* Destination + mode */}
          <div className={`mt-6 grid gap-4 sm:grid-cols-3 ${decksToImport.length ? 'pointer-events-none opacity-40' : ''}`}>
            <div>
              <label className="label" htmlFor="import-deck">Target deck</label>
              <select id="import-deck" className="input" value={targetDeck} onChange={(e) => setTargetDeck(e.target.value)}>
                {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                <option value="__new__">+ Create new deck</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="new-deck-name">New deck name</label>
              <input
                id="new-deck-name"
                className="input"
                value={newDeckName}
                disabled={targetDeck !== '__new__'}
                onChange={(e) => setNewDeckName(e.target.value)}
                placeholder={targetDeck === '__new__' ? 'e.g. Biology' : 'Choose “Create new deck”'}
              />
            </div>
            <div>
              <label className="label" htmlFor="new-deck-folder">New deck folder</label>
              <select
                id="new-deck-folder"
                className="input"
                value={newDeckFolder}
                disabled={targetDeck !== '__new__'}
                onChange={(e) => setNewDeckFolder(e.target.value)}
              >
                <option value="">Unfiled</option>
                {selectableFolders.map((folder) => (
                  <option key={folder.id} value={folder.id}>{folder.path}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5">
            <span className="label">Import mode</span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'merge', label: 'Merge', hint: 'Keep existing data' },
                { id: 'replace', label: 'Replace', hint: 'For full backups' },
              ].map((option) => (
                <label
                  key={option.id}
                  className={`flex flex-1 cursor-pointer items-start gap-2 rounded-xl border px-3 py-2.5 text-xs transition ${
                    mode === option.id ? 'border-violet-500/50 bg-violet-500/10 text-white' : 'border-white/10 bg-white/[0.02] text-white/60 hover:bg-white/[0.05]'
                  }`}
                >
                  <input type="radio" name="import-mode" className="sr-only" checked={mode === option.id} onChange={() => setMode(option.id)} />
                  <span className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${mode === option.id ? 'border-violet-400 bg-violet-500' : 'border-white/25'}`}>
                    {mode === option.id && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </span>
                  <span>
                    <span className="block font-semibold">{option.label}</span>
                    <span className="block text-[10px] text-white/40">{option.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/35">
              <Info size={12} className="mt-0.5 shrink-0" />
              Imported cards are always appended to the chosen deck. “Replace” applies when restoring a full JSON backup.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary mt-6 w-full"
            disabled={decksToImport.length ? false : (!parsed.length || (targetDeck === '__new__' && !newDeckName.trim()))}
            onClick={doImport}
          >
            <Plus size={16} />
            {decksToImport.length
              ? `Create ${decksToImport.length} deck${decksToImport.length === 1 ? '' : 's'} · ${decksToImport.reduce((n, d) => n + d.cards.length, 0)} cards`
              : `Import ${parsed.length || ''} card${parsed.length === 1 ? '' : 's'}`}
            <ArrowRight size={15} />
          </button>

          <p className="mt-3 text-center text-[11px] text-white/30">
            Markdown + LaTeX, Mermaid diagrams, inline SVG, <code className="text-violet-300"># Deck: Name</code> bundles, CSV headers (Front, Back, Tags), Anki TSV and ZIP archives are supported.
          </p>
        </section>

        {/* ================= EXPORT ================= */}
        <section className="glass rounded-[24px] p-5 sm:p-7">
          <SectionHeader icon={Download} title="Export cards" subtitle="Take your cards anywhere" accent="cyan" />

          <label className="label" htmlFor="export-deck">Export from</label>
          <select id="export-deck" className="input" value={exportTarget} onChange={(e) => setExportTarget(e.target.value)}>
            <option value="__all__">All data (full collection)</option>
            {decks.map((d) => <option key={d.id} value={d.id}>{d.name} · {cards.filter((c) => c.deckId === d.id).length} cards</option>)}
          </select>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
            {FORMATS.map((fmt) => {
              const Icon = fmt.icon
              const disabled = exportTarget === '__all__' && fmt.id !== 'json'
              return (
                <button
                  key={fmt.id}
                  type="button"
                  disabled={disabled}
                  title={disabled ? 'Select a deck for card exports' : `Export ${fmt.label}`}
                  onClick={() => handleExport(fmt.id)}
                  className="card-hover group flex flex-col items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Icon size={20} className={fmt.color} />
                  <span>
                    <span className="block text-sm font-semibold text-white/90">{fmt.label}</span>
                    <span className="block text-[11px] text-white/40">{fmt.desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
          {exportTarget === '__all__' && (
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/35">
              <Info size={12} className="mt-0.5 shrink-0" />
              Card formats need a single deck. Select one above, or choose JSON for the complete collection.
            </p>
          )}

          {/* Full backup */}
          <div className="mt-7 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/[0.10] to-transparent p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-violet-200">
                <Database size={19} />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-white">Full backup</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/50">
                  A single JSON file with your folders, decks, cards, review history and settings.
                  Perfect for moving devices or keeping a safe copy.
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] text-white/45"><HardDrive size={13} /> {storageUsed} used</span>
              <button type="button" className="btn-primary !py-2 text-xs" onClick={downloadBackup}>
                <Download size={14} /> Download backup
              </button>
            </div>
          </div>

          {/* Restore */}
          <div className="mt-6">
            <span className="label">Restore from backup</span>
            <input ref={restoreRef} type="file" accept=".json,application/json" className="hidden" onChange={onRestoreFile} />
            <button type="button" className="btn-ghost w-full" onClick={() => restoreRef.current?.click()}>
              <RotateCcw size={15} /> Choose a Lumina JSON backup
            </button>
            <p className="mt-2 text-[11px] text-white/35">
              Current mode: <span className="font-semibold text-white/60">{mode === 'merge' ? 'Merge' : 'Replace'}</span>.
              Merge combines by ID; replace overwrites your current collection.
            </p>
          </div>

          <div className="mt-7 flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-[11px] leading-relaxed text-white/45">
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-300/80" />
            <span>
              <span className="font-semibold text-white/65">About .apkg files:</span> Anki packages are SQLite databases
              that browsers can’t read directly. In Anki, use <em>File → Export → Cards in Plain Text</em> or export
              the deck as CSV, then import that file here. Media can be embedded by pasting images into card editor fields.
            </span>
          </div>

          <div className="mt-5 flex items-center gap-2 text-[11px] text-emerald-300/60">
            <CheckCircle2 size={14} /> Your data never leaves this browser.
          </div>
        </section>
      </div>

      <Modal
        open={Boolean(pendingBackup)}
        onClose={() => setPendingBackup(null)}
        title="Restore this backup?"
        width="max-w-md"
      >
        <div className="text-sm leading-relaxed text-white/60">
          <p>
            {mode === 'replace'
              ? 'Replace will overwrite your current folders, decks, cards and reviews with the backup contents. This cannot be undone.'
              : 'Merge will add cards, decks and folders from the backup, keeping anything already here.'}
          </p>
          <p className="mt-2 text-xs text-white/40">
            Cards in the backup: {pendingBackup?.cards?.length ?? 0} · Decks: {pendingBackup?.decks?.length ?? 0}
          </p>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => setPendingBackup(null)}>Cancel</button>
          <button type="button" className={mode === 'replace' ? 'btn-danger' : 'btn-primary'} onClick={confirmRestore}>
            <Check size={15} /> {mode === 'replace' ? 'Replace my data' : 'Merge backup'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
