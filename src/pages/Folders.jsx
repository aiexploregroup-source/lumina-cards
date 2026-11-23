import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Inbox,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import Modal from '../components/Modal'
import { useStore, uid } from '../store/useStore'
import { descendantsOf, folderLabel, folderOptions } from '../lib/folders'

const COLORS = ['#8b5cf6', '#22d3ee', '#f472b6', '#f59e0b', '#34d399', '#60a5fa', '#fb7185', '#a3e635']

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

export default function Folders() {
  const folders = useStore((s) => s.folders)
  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const addFolder = useStore((s) => s.addFolder)
  const updateFolder = useStore((s) => s.updateFolder)
  const deleteFolder = useStore((s) => s.deleteFolder)
  const updateDeck = useStore((s) => s.updateDeck)
  const addDeck = useStore((s) => s.addDeck)

  const [collapsed, setCollapsed] = useState(() => new Set())
  const [newOpen, setNewOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(COLORS[0])
  const [newParent, setNewParent] = useState('')
  const [newDeckOpen, setNewDeckOpen] = useState(false)
  const [newDeckName, setNewDeckName] = useState('')
  const [newDeckColor, setNewDeckColor] = useState(COLORS[0])
  const [newDeckFolder, setNewDeckFolder] = useState('')
  const [editing, setEditing] = useState(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState(COLORS[0])
  const [editParent, setEditParent] = useState('')
  const [deleting, setDeleting] = useState(null)

  const childFolders = useMemo(() => {
    const map = new Map()
    folders.forEach((folder) => {
      const key = folder.parentId || 'root'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(folder)
    })
    map.forEach((list) => list.sort((a, b) => String(a.name).localeCompare(String(b.name))))
    return map
  }, [folders])

  const selectableFolders = useMemo(() => folderOptions(folders), [folders])
  const pathOf = (folderId) => folderLabel(folderId, folders)

  const decksByFolder = useMemo(() => {
    const map = new Map()
    decks.forEach((deck) => {
      const key = deck.folderId || 'root'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(deck)
    })
    return map
  }, [decks])

  const rootFolders = childFolders.get('root') || []
  const validFolderIds = new Set(folders.map((f) => f.id))
  const unfiledDecks = [
    ...(decksByFolder.get('root') || []),
    ...decks.filter((deck) => deck.folderId && !validFolderIds.has(deck.folderId)),
  ]

  const toggleFolder = (id) =>
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const cardCountFor = (deckIds) => cards.filter((card) => deckIds.includes(card.deckId)).length

  const openEdit = (folder) => {
    setEditing(folder)
    setEditName(folder.name)
    setEditColor(folder.color || COLORS[0])
    setEditParent(validFolderIds.has(folder.parentId) ? folder.parentId : '')
  }

  const openNewFolder = (parentId = '') => {
    const parent = folders.find((f) => f.id === parentId)
    setNewName('')
    setNewColor(parent?.color || COLORS[0])
    setNewParent(parentId)
    setNewOpen(true)
  }

  const submitNew = (e) => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return toast.error('Give your folder a name first')
    addFolder(name, newColor, newParent || null)
    toast.success(`Folder “${name}” created`, { id: uid() })
    setNewName('')
    setNewColor(COLORS[0])
    setNewParent('')
    setNewOpen(false)
  }

  const openNewDeck = (folderId = '') => {
    setNewDeckName('')
    setNewDeckColor(COLORS[0])
    setNewDeckFolder(folderId)
    setNewDeckOpen(true)
  }

  const submitNewDeck = (e) => {
    e.preventDefault()
    const name = newDeckName.trim()
    if (!name) return toast.error('Give your deck a name first')
    addDeck({ name, description: '', color: newDeckColor, folderId: newDeckFolder || null })
    toast.success(`Deck “${name}” created`, { id: uid() })
    setNewDeckName('')
    setNewDeckFolder('')
    setNewDeckOpen(false)
  }

  const submitEdit = (e) => {
    e.preventDefault()
    if (!editing) return
    const name = editName.trim()
    if (!name) return toast.error('Give your folder a name first')
    updateFolder(editing.id, { name, color: editColor, parentId: editParent || null })
    toast.success('Folder updated', { id: uid() })
    setEditing(null)
  }

  const confirmDelete = () => {
    if (!deleting) return
    deleteFolder(deleting.id)
    toast.success(`“${deleting.name}” deleted`, { id: uid() })
    setDeleting(null)
  }

  const moveDeck = (deck, folderId) => {
    const target = folderId || null
    if (deck.folderId === target) return
    updateDeck(deck.id, { folderId: target })
    const destination = target ? pathOf(target) || 'a folder' : 'Unfiled'
    toast.success(`“${deck.name}” moved to ${destination || 'a folder'}`, { id: uid() })
  }

  const renderDeckRow = (deck) => {
    const selectValue = validFolderIds.has(deck.folderId) ? deck.folderId : ''
    const deckCards = cards.filter((card) => card.deckId === deck.id)
    const due = deckCards.filter((card) => card.sched.due <= Date.now()).length
    return (
      <div
        key={deck.id}
        className="group flex min-w-0 items-center gap-2 rounded-xl border border-transparent px-3 py-2 transition hover:border-white/10 hover:bg-white/[0.04]"
      >
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: deck.color }} />
        <Link
          to={`/deck/${deck.id}`}
          className="min-w-0 flex-1 truncate text-[13px] text-white/70 transition hover:text-white"
          title={deck.name}
        >
          {deck.name}
        </Link>
        <span className="hidden shrink-0 text-[11px] text-white/35 sm:inline">
          {deckCards.length} cards{due > 0 ? ` · ${due} due` : ''}
        </span>
        <select
          value={selectValue}
          onChange={(e) => moveDeck(deck, e.target.value)}
          title="Move deck to folder"
          aria-label={`Move ${deck.name} to folder`}
          className="max-w-[132px] shrink-0 rounded-lg border border-white/10 bg-ink-800 px-2 py-1 text-[11px] text-white/70 outline-none transition hover:border-white/20 focus:border-violet-500/60"
        >
          <option value="">Unfiled</option>
          {selectableFolders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.path}
            </option>
          ))}
        </select>
      </div>
    )
  }

  const renderFolder = (folder) => {
    const children = childFolders.get(folder.id) || []
    const folderDecks = decksByFolder.get(folder.id) || []
    const isOpen = !collapsed.has(folder.id)
    const family = descendantsOf(folder.id, folders)
    const deckIds = decks.filter((deck) => family.has(deck.folderId)).map((deck) => deck.id)
    const totalCards = cardCountFor(deckIds)
    const dueCards = cards.filter((card) => deckIds.includes(card.deckId) && card.sched.due <= Date.now()).length

    return (
      <div key={folder.id} className="min-w-0">
        <motion.div
          layout
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="group flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5 transition hover:border-violet-500/25 hover:bg-white/5"
        >
          <button
            type="button"
            onClick={() => toggleFolder(folder.id)}
            title={isOpen ? 'Collapse folder' : 'Expand folder'}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
          {isOpen ? (
            <FolderOpen size={17} className="shrink-0" style={{ color: folder.color }} />
          ) : (
            <Folder size={17} className="shrink-0" style={{ color: folder.color }} />
          )}
          <button type="button" onClick={() => toggleFolder(folder.id)} className="min-w-0 flex-1 text-left" title={pathOf(folder.id)}>
            <span className="block truncate text-sm font-semibold text-white/90">{folder.name}</span>
            <span className="block text-[10px] text-white/35">
              {deckIds.length} deck{deckIds.length === 1 ? '' : 's'} · {totalCards} cards
              {dueCards > 0 ? ` · ${dueCards} due` : ''}
            </span>
          </button>
          <div className="flex shrink-0 gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
            <button
              type="button"
              title="Add subfolder"
              onClick={() => openNewFolder(folder.id)}
              className="rounded-lg p-1.5 text-cyan-300/70 transition hover:bg-cyan-500/10 hover:text-cyan-200"
            >
              <FolderPlus size={13} />
            </button>
            <button
              type="button"
              title="Create deck here"
              onClick={() => openNewDeck(folder.id)}
              className="rounded-lg p-1.5 text-violet-300/70 transition hover:bg-violet-500/10 hover:text-violet-200"
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              title="Edit folder"
              onClick={() => openEdit(folder)}
              className="rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              title="Delete folder"
              onClick={() => setDeleting(folder)}
              className="rounded-lg p-1.5 text-white/40 transition hover:bg-rose-500/10 hover:text-rose-300"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </motion.div>

        {isOpen && (children.length > 0 || folderDecks.length > 0) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="ml-4 mt-1.5 space-y-1.5 border-l border-white/10 pl-3 sm:ml-6"
          >
            {children.map(renderFolder)}
            {folderDecks.map(renderDeckRow)}
          </motion.div>
        )}
        {isOpen && !children.length && !folderDecks.length && (
          <div className="ml-10 mt-1 flex items-center gap-2 text-[11px] italic text-white/25">
            Empty folder
            <button type="button" onClick={() => openNewFolder(folder.id)} className="text-cyan-300/70 not-italic hover:text-cyan-200">+ subfolder</button>
            <button type="button" onClick={() => openNewDeck(folder.id)} className="text-violet-300/70 not-italic hover:text-violet-200">+ deck</button>
          </div>
        )}
      </div>
    )
  }

  const excludedParents = editing ? descendantsOf(editing.id, folders) : new Set()

  const deleteImpact = deleting ? descendantsOf(deleting.id, folders) : new Set()
  const impactedDecks = deleting ? decks.filter((deck) => deleteImpact.has(deck.folderId)) : []
  const impactedCardCount = cardCountFor(impactedDecks.map((deck) => deck.id))
  const nestedCount = deleting ? Math.max(0, deleteImpact.size - 1) : 0

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            <Layers size={12} /> Library structure
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Folders</h1>
          <p className="mt-2 text-sm text-white/45">Keep your decks organized with nested folders and quick moves.</p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button type="button" className="btn-ghost" onClick={() => openNewDeck('')}>
            <Plus size={16} /> New Deck
          </button>
          <button type="button" className="btn-primary" onClick={() => openNewFolder('')}>
            <FolderPlus size={16} /> New Folder
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass rounded-xl p-4">
          <p className="font-display text-2xl font-bold text-white">{folders.filter((f) => !f.parentId).length}</p>
          <p className="mt-1 text-[11px] text-white/40">Root folders</p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="font-display text-2xl font-bold text-white">{folders.filter((f) => f.parentId).length}</p>
          <p className="mt-1 text-[11px] text-white/40">Subfolders</p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="font-display text-2xl font-bold text-white">{decks.length}</p>
          <p className="mt-1 text-[11px] text-white/40">Decks</p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="font-display text-2xl font-bold text-white">{cards.length}</p>
          <p className="mt-1 text-[11px] text-white/40">Cards</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Tree */}
        <section className="glass min-w-0 rounded-2xl p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">Folder tree</h2>
            <span className="text-[11px] text-white/35">Click a folder to expand or collapse</span>
          </div>
          {rootFolders.length ? (
            <div className="space-y-2">{rootFolders.map(renderFolder)}</div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/10 text-violet-300">
                <FolderPlus size={26} />
              </div>
              <h3 className="font-display text-lg font-bold text-white">No folders yet</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-white/45">
                Group related decks together so they're easy to find and study.
              </p>
              <button type="button" className="btn-primary mt-5" onClick={() => setNewOpen(true)}>
                <Plus size={15} /> Create a folder
              </button>
            </div>
          )}
        </section>

        {/* Side panels */}
        <aside className="space-y-4">
          <section className="glass rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500/15 text-amber-300">
                <Inbox size={16} />
              </div>
              <h2 className="font-display text-base font-semibold text-white">Unfiled</h2>
              <span className="chip ml-auto">{unfiledDecks.length}</span>
            </div>
            {unfiledDecks.length ? (
              <div className="-mx-2 space-y-1">{unfiledDecks.map(renderDeckRow)}</div>
            ) : (
              <p className="py-6 text-center text-xs text-white/40">Everything has a home. Nice work!</p>
            )}
            <p className="mt-3 border-t border-white/5 pt-3 text-[11px] leading-relaxed text-white/35">
              Use the dropdown on any deck to file it — or move it back here to unfile it.
            </p>
          </section>

          <section className="glass relative overflow-hidden rounded-2xl p-5">
            <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-violet-500/20 blur-3xl" />
            <h3 className="relative font-display text-sm font-semibold text-white">Organization tips</h3>
            <ul className="relative mt-3 space-y-2.5 text-[11px] leading-relaxed text-white/45">
              <li className="flex gap-2">
                <ChevronRight size={13} className="mt-0.5 shrink-0 text-violet-300" />
                Nest folders by subject, term, or course.
              </li>
              <li className="flex gap-2">
                <ChevronRight size={13} className="mt-0.5 shrink-0 text-cyan-300" />
                Move decks without losing their cards or progress.
              </li>
              <li className="flex gap-2">
                <ChevronRight size={13} className="mt-0.5 shrink-0 text-amber-300" />
                Deleting a folder removes its subfolders, decks and cards inside them.
              </li>
            </ul>
          </section>
        </aside>
      </div>

      {/* New folder */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Create a folder" width="max-w-lg">
        <form onSubmit={submitNew} className="space-y-5">
          <div>
            <label className="label">Folder name</label>
            <input
              autoFocus
              className="input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Spring Semester"
            />
          </div>
          <div>
            <label className="label">Color</label>
            <ColorPicker value={newColor} onChange={setNewColor} />
          </div>
          <div>
            <label className="label">Parent folder</label>
            <select className="input" value={newParent} onChange={(e) => setNewParent(e.target.value)}>
              <option value="">None — top level</option>
              {selectableFolders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.path}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setNewOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <FolderPlus size={15} /> Create folder
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit folder */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit folder" width="max-w-lg">
        <form onSubmit={submitEdit} className="space-y-5">
          <div>
            <label className="label">Folder name</label>
            <input className="input" value={editName} onChange={(e) => setEditName(e.target.value)} />
          </div>
          <div>
            <label className="label">Color</label>
            <ColorPicker value={editColor} onChange={setEditColor} />
          </div>
          <div>
            <label className="label">Parent folder</label>
            <select className="input" value={editParent} onChange={(e) => setEditParent(e.target.value)}>
              <option value="">None — top level</option>
              {selectableFolders
                .filter((folder) => !excludedParents.has(folder.id))
                .map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.path}
                  </option>
                ))}
            </select>
            <p className="mt-1.5 text-[11px] text-white/35">A folder can't be nested inside itself or its children.</p>
          </div>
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

      {/* New deck */}
      <Modal open={newDeckOpen} onClose={() => setNewDeckOpen(false)} title="Create a deck" width="max-w-lg">
        <form onSubmit={submitNewDeck} className="space-y-5">
          <div>
            <label className="label">Deck name</label>
            <input
              autoFocus
              className="input"
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              placeholder="e.g. Organic Chemistry"
            />
          </div>
          <div>
            <label className="label">Location</label>
            <select className="input" value={newDeckFolder} onChange={(e) => setNewDeckFolder(e.target.value)}>
              <option value="">Unfiled — top level</option>
              {selectableFolders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.path}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-white/35">Decks live inside the selected folder or subfolder.</p>
          </div>
          <div>
            <label className="label">Color</label>
            <ColorPicker value={newDeckColor} onChange={setNewDeckColor} />
          </div>
          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" className="btn-ghost" onClick={() => setNewDeckOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary"><Plus size={15} /> Create deck</button>
          </div>
        </form>
      </Modal>

      {/* Delete folder */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete folder?" width="max-w-md">
        {deleting && (
          <div className="space-y-5">
            <div className="flex gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-300" />
              <div className="space-y-1.5 text-sm leading-relaxed text-white/60">
                <p>
                  <span className="font-semibold text-white">{deleting.name}</span> will be deleted.
                </p>
                {nestedCount > 0 && (
                  <p>
                    It contains <span className="font-semibold text-white">{nestedCount} nested folder{nestedCount === 1 ? '' : 's'}</span>{' '}
                    that will also be removed.
                  </p>
                )}
                <p>
                  This removes <span className="font-semibold text-white">{impactedDecks.length} deck{impactedDecks.length === 1 ? '' : 's'}</span>{' '}
                  and <span className="font-semibold text-white">{impactedCardCount} cards</span> with their review history.
                  This cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDeleting(null)}>
                Cancel
              </button>
              <button type="button" className="btn-danger" onClick={confirmDelete}>
                <Trash2 size={15} /> Delete folder
              </button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  )
}
