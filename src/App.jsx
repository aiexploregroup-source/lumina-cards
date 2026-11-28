import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import FolderGate from './components/FolderGate'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Logo from './components/Logo'
import { getDiskStatus, subscribeDisk } from './lib/diskController'

const Landing = lazy(() => import('./pages/Landing'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const DeckPage = lazy(() => import('./pages/DeckPage'))
const Study = lazy(() => import('./pages/Study'))
const Folders = lazy(() => import('./pages/Folders'))
const Filtered = lazy(() => import('./pages/Filtered'))
const Stats = lazy(() => import('./pages/Stats'))
const ImportExport = lazy(() => import('./pages/ImportExport'))
const Settings = lazy(() => import('./pages/Settings'))

function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="h-9 w-9 rounded-xl border-2 border-violet-500/25 border-t-violet-400" />
        <p className="text-xs font-medium text-white/35">Loading your decks…</p>
      </div>
    </div>
  )
}

function StorageNote() {
  const [disk, setDisk] = useState(getDiskStatus)
  useEffect(() => subscribeDisk(setDisk), [])

  if (disk.mode === 'browser') return <>Saved in this browser</>
  if (disk.mode === 'memory') return <>Session only — nothing is saved</>
  return <>Saved to your chosen local folder</>
}

function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center text-center">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Logo className="mx-auto mb-5 h-16 w-16 rounded-2xl" />
        <h1 className="font-display text-3xl font-bold text-white">Page not found</h1>
        <p className="mt-2 text-sm text-white/45">This corner of the deck doesn&apos;t exist yet.</p>
        <Link to="/app" className="btn-primary mt-6"><ArrowLeft size={16} /> Back to overview</Link>
      </motion.div>
    </div>
  )
}

function AppShell() {
  return (
    <FolderGate>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/app" element={<Dashboard />} />
                <Route path="/dashboard" element={<Navigate to="/app" replace />} />
                <Route path="/deck/:deckId" element={<DeckPage />} />
                <Route path="/study" element={<Study />} />
                <Route path="/study/:deckId" element={<Study />} />
                <Route path="/folders" element={<Folders />} />
                <Route path="/filtered" element={<Filtered />} />
                <Route path="/stats" element={<Stats />} />
                <Route path="/import-export" element={<ImportExport />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/404" element={<NotFound />} />
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Routes>
            </Suspense>
          </main>
          <footer className="flex flex-wrap items-center justify-center gap-2 border-t border-white/5 px-6 py-4 text-center text-[11px] text-white/25">
            <Logo className="h-5 w-5 rounded-md" glow={false} />
            Lumina Cards · FSRS-powered spaced repetition · <StorageNote />
          </footer>
        </div>
      </div>
    </FolderGate>
  )
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/*" element={<AppShell />} />
      </Routes>
    </Suspense>
  )
}
