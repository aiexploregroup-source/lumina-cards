import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, GraduationCap, FolderClosed, FolderOpen,
  ArrowLeftRight, Settings2, PanelLeftClose, PanelLeftOpen, Plus,
  ChevronDown, ChevronRight, HardDrive, Save, X, Filter, BarChart3,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import Logo from './Logo'
import { childFoldersOf, folderLabel } from '../lib/folders'
import { subscribeDisk, saveNow, changeFolder, getDiskStatus } from '../lib/diskController'
import toast from 'react-hot-toast'

const nav = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/study/all', label: 'Study', icon: GraduationCap },
  { to: '/filtered', label: 'Filtered study', icon: Filter },
  { to: '/stats', label: 'Stats & goals', icon: BarChart3 },
  { to: '/folders', label: 'Folders & Decks', icon: FolderClosed },
  { to: '/import-export', label: 'Import / Export', icon: ArrowLeftRight },
  { to: '/settings', label: 'Settings', icon: Settings2 },
]

export default function Sidebar() {
  const collapsed = useStore((s) => s.settings.sidebarCollapsed)
  const setSetting = useStore((s) => s.setSetting)
  const folders = useStore((s) => s.folders)
  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const addDeck = useStore((s) => s.addDeck)
  const [expanded, setExpanded] = useState({})
  const [mobileOpen, setMobileOpen] = useState(false)
  const [disk, setDisk] = useState(getDiskStatus)
  const browserMode = disk.mode === 'browser'
  useEffect(() => subscribeDisk(setDisk), [])
  const location = useLocation()
  const navigate = useNavigate()

  const due = cards.filter((c) => c.sched.due <= Date.now()).length

  const renderTreeFolder = (folder, depth = 0) => {
    const isOpen = expanded[folder.id] ?? true
    const childFolders = childFoldersOf(folder.id, folders)
    const childDecks = decks.filter((d) => d.folderId === folder.id)
    return (
      <div key={folder.id}>
        <button
          type="button"
          onClick={() => setExpanded((e) => ({ ...e, [folder.id]: !isOpen }))}
          title={folderLabel(folder.id, folders)}
          style={{ paddingLeft: 8 + depth * 12 }}
          className="flex w-full items-center gap-1.5 rounded-lg py-2 pr-2 text-left text-[13px] text-white/60 transition hover:bg-white/5 hover:text-white"
        >
          {isOpen ? <ChevronDown size={13} className="shrink-0" /> : <ChevronRight size={13} className="shrink-0" />}
          {isOpen ? <FolderOpen size={15} className="shrink-0" style={{ color: folder.color }} /> : <FolderClosed size={15} className="shrink-0" style={{ color: folder.color }} />}
          <span className="truncate">{folder.name}</span>
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              {childFolders.map((child) => renderTreeFolder(child, depth + 1))}
              {childDecks.map((d) => (
                <NavLink
                  key={d.id}
                  to={`/deck/${d.id}`}
                  onClick={() => setMobileOpen(false)}
                  style={{ paddingLeft: 28 + depth * 12 }}
                  className={({ isActive }) => `flex items-center gap-2 rounded-lg py-1.5 pr-2 text-xs transition ${
                    isActive || location.pathname === `/deck/${d.id}` ? 'bg-violet-500/10 text-violet-200' : 'text-white/45 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.color }} />
                  <span className="truncate">{d.name}</span>
                </NavLink>
              ))}
              {!childFolders.length && !childDecks.length && (
                <p style={{ paddingLeft: 30 + depth * 12 }} className="py-1 text-[11px] italic text-white/25">Empty</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  const toggle = () => setSetting('sidebarCollapsed', !collapsed)

  const content = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className={`flex items-center gap-3 px-4 py-5 ${collapsed ? 'justify-center' : ''}`}>
        <Logo className="h-10 w-10 rounded-xl" />
        {!collapsed && (
          <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
            <p className="font-display text-[17px] font-bold leading-tight tracking-tight text-white">Lumina</p>
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-400/80">Cards</p>
          </motion.div>
        )}
        <button onClick={() => setMobileOpen(false)} className="ml-auto rounded-lg p-1.5 text-white/50 hover:bg-white/10 lg:hidden">
          <X size={18} />
        </button>
      </div>

      {/* New deck */}
      <div className={`px-3 pb-3 ${collapsed ? 'flex justify-center' : ''}`}>
        <button
          title="New deck"
          onClick={() => { const id = addDeck({ name: 'Untitled Deck', description: '', color: '#8b5cf6', folderId: null }); setMobileOpen(false); navigate(`/deck/${id}`) }}
          className={collapsed ? 'grid h-10 w-10 place-items-center rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20' : 'btn-primary w-full'}
        >
          <Plus size={17} /> {!collapsed && 'New Deck'}
        </button>
      </div>

      {/* Nav */}
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-4">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-violet-500/15 text-white shadow-[inset_3px_0_0_0_#8b5cf6]'
                  : 'text-white/50 hover:bg-white/5 hover:text-white/90'
              }`
            }
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {!collapsed && to.startsWith('/study') && due > 0 && (
              <span className="ml-auto rounded-full bg-violet-500/25 px-2 py-0.5 text-[10px] font-bold text-violet-200">{due}</span>
            )}
          </NavLink>
        ))}

        {!collapsed && (
          <>
            <div className="flex items-center justify-between px-3 pb-1 pt-6">
              <span className="text-[10px] font-bold uppercase tracking-[.18em] text-white/30">Collections</span>
              <button title="Manage folders" onClick={() => navigate('/folders')} className="rounded-md p-1 text-white/30 hover:bg-white/10 hover:text-white">
                <Plus size={14} />
              </button>
            </div>
            {childFoldersOf(null, folders).map((folder) => renderTreeFolder(folder))}
            {decks.filter((d) => !d.folderId).length > 0 && (
              <div className="pt-2">
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[.18em] text-white/25">Unfiled</p>
                {decks.filter((d) => !d.folderId).map((d) => (
                  <NavLink key={d.id} to={`/deck/${d.id}`} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-white/45 hover:bg-white/5 hover:text-white">
                    <span className="h-2 w-2 rounded-full" style={{ background: d.color }} /> <span className="truncate">{d.name}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </>
        )}
      </nav>

      {/* Footer */}
      <div className={`border-t border-white/5 p-3 ${collapsed ? 'flex justify-center' : ''}`}>
        {collapsed ? (
          <button
            onClick={() => saveNow().then(() => toast.success(browserMode ? 'Saved in browser' : 'Saved to disk')).catch((e) => toast.error(e.message))}
            title={`Save now · ${disk.folderName || 'browser'}`}
            className="mb-3 grid h-10 w-10 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <HardDrive size={17} />
          </button>
        ) : (
          <div className="mb-3 rounded-xl border border-emerald-500/15 bg-gradient-to-br from-emerald-500/10 to-cyan-500/5 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <HardDrive size={14} className="text-emerald-300" /> {browserMode ? 'Saved in browser' : 'Saved locally'}
            </div>
            <p className="mt-1 truncate text-[11px] text-white/45" title={disk.folderName || ''}>
              {disk.folderName || (disk.sessionOnly ? 'Session only · not saved' : 'No folder')}
            </p>
            <div className="mt-2.5 flex gap-1.5">
              <button
                onClick={() => saveNow().then(() => toast.success(browserMode ? 'Saved in browser' : 'Saved to disk')).catch((e) => toast.error(e.message))}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <Save size={12} /> Save
              </button>
              {browserMode ? (
                <span className="flex-1 rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5 text-center text-[10px] font-semibold text-white/25">
                  Hosted
                </span>
              ) : (
                <button
                  onClick={() => {
                    const p = disk.mode === 'server' ? window.prompt('Full folder path on this device:', disk.folderName || '') : undefined
                    if (p === null) return
                    changeFolder(p).then((h) => toast.success(`Now using ${h.name}`)).catch((e) => toast.error(e.message || 'Cancelled'))
                  }}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  Change
                </button>
              )}
            </div>
          </div>
        )}
        <button onClick={toggle} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/40 transition hover:bg-white/5 hover:text-white">
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          {!collapsed && 'Collapse sidebar'}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* mobile trigger */}
      <button onClick={() => setMobileOpen(true)} className="fixed left-3 top-3 z-40 rounded-xl border border-white/10 bg-ink-850/80 p-2.5 text-white/70 backdrop-blur lg:hidden">
        <PanelLeftOpen size={18} />
      </button>

      {/* desktop */}
      <motion.aside animate={{ width: collapsed ? 76 : 256 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} className="glass sticky top-0 hidden h-[100dvh] shrink-0 overflow-hidden border-r-0 lg:block">
        <div className={collapsed ? 'w-[76px]' : 'w-64'}>{content}</div>
      </motion.aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden" />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} className="fixed inset-y-0 left-0 z-50 w-[268px] border-r border-white/10 bg-ink-900 lg:hidden">
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
