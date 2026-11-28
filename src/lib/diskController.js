// Coordinates folder selection, permission, load and autosave between the UI and storage backend.
// Backends: File System Access API (Chrome/Edge) or the local Vite disk bridge (in-app preview).

import { useStore } from '../store/useStore'
import {
  diskSupported, getSavedHandle, pickFolder, restoreHandle,
  saveToDisk, loadFromDisk, folderLabel,
} from './disk'
import { apiStatus, apiChoose, apiSave, apiLoad } from './remoteDisk'
import { browserStorageSupported, loadBrowserState, saveBrowserState } from './browserStorage'

let handle = null
let mode = 'memory' // 'fsapi' | 'server' | 'browser' | 'memory'
let folderName = null
let lastSaved = null
let sessionOnly = false
let saveTimer = null
let unsub = null
const listeners = new Set()

// Static hosts (e.g. GitHub Pages) have no Vite bridge. Avoid probing it and
// use browser persistence immediately instead of blocking on a 404.
const isHostedBuild = import.meta.env.BASE_URL !== '/'

const emit = () => listeners.forEach((cb) => cb(getDiskStatus()))

export const getDiskStatus = () => ({
  supported: diskSupported(),
  mode,
  folderName: mode === 'fsapi' && handle ? folderLabel(handle) : folderName,
  lastSaved,
  sessionOnly,
  connected: mode !== 'memory',
})

export function subscribeDisk(cb) {
  listeners.add(cb)
  cb(getDiskStatus())
  return () => listeners.delete(cb)
}

const persistedSlice = (s) => ({
  folders: s.folders, decks: s.decks, cards: s.cards, reviews: s.reviews, settings: s.settings,
})

/** Called once at startup. Tells the UI which setup screen to show. */
export async function initDisk() {
  const hasPicker = diskSupported()
  if (hasPicker) {
    const saved = await getSavedHandle().catch(() => null)
    if (saved) {
      const granted = await saved.queryPermission({ mode: 'readwrite' }).catch(() => 'denied')
      if (granted === 'granted') {
        mode = 'fsapi'; handle = saved; emit()
        return { state: 'ready' }
      }
      return { state: 'needs-permission', saved }
    }
  }

  // Static hosting (e.g. GitHub Pages) has no Node bridge. Start in browser
  // storage so the app is immediately usable; device folders remain optional
  // from Settings on browsers that support the File System Access API.
  if (isHostedBuild) {
    if (browserStorageSupported()) {
      mode = 'browser'
      folderName = 'This browser'
      emit()
      return { state: 'ready' }
    }
    if (hasPicker) {
      mode = 'memory'
      return { state: 'needs-folder' }
    }
    mode = 'memory'
    return { state: 'unsupported' }
  }

  // No usable folder handle — fall back to the local Node bridge.
  try {
    const status = await apiStatus()
    if (!status.supported) throw new Error('unsupported')
    mode = 'server'
    if (status.folder) {
      folderName = status.folder
      emit()
      return { state: 'ready' }
    }
    return { state: 'needs-folder' }
  } catch {
    if (browserStorageSupported()) {
      mode = 'browser'
      folderName = 'This browser'
      emit()
      return { state: 'ready' }
    }
    if (hasPicker) {
      mode = 'memory'
      return { state: 'needs-folder' }
    }
    mode = 'memory'
    return { state: 'unsupported' }
  }
}

/** @param {string} [folderPath] required in server mode */
export async function chooseFolder(folderPath) {
  if (folderPath?.trim()) {
    // An explicit path always uses the local bridge (works in embedded browsers).
    const result = await apiChoose(folderPath.trim())
    mode = 'server'
    folderName = result.folder
    handle = null
  } else if (diskSupported()) {
    handle = await pickFolder()
    mode = 'fsapi'
    folderName = folderLabel(handle)
  } else {
    throw new Error('Enter a full folder path.')
  }
  sessionOnly = false
  emit()
  return folderName
}

export async function reconnectFolder(saved) {
  const ok = await restoreHandle(saved)
  if (!ok) throw new Error('Folder access was denied. Please choose the folder again.')
  mode = 'fsapi'
  handle = saved
  sessionOnly = false
  emit()
}

export function continueWithoutFolder() {
  mode = 'memory'
  sessionOnly = true
  useStore.getState().setHydrated()
  emit()
}

export async function saveNow() {
  let result = null
  if (mode === 'fsapi' && handle) result = await saveToDisk(handle, persistedSlice(useStore.getState()))
  else if (mode === 'server') result = await apiSave(persistedSlice(useStore.getState()))
  else if (mode === 'browser') result = saveBrowserState(persistedSlice(useStore.getState()))
  else return null
  lastSaved = result?.savedAt || new Date().toISOString()
  emit()
  return result
}

/** Load from the chosen folder, or create the initial data file there. */
export async function loadIntoStore() {
  if (mode === 'memory') return
  const data = mode === 'fsapi'
    ? await loadFromDisk(handle)
    : mode === 'server'
      ? await apiLoad()
      : loadBrowserState()
  if (data) useStore.getState().hydrateFromDisk(data)
  else {
    useStore.getState().setHydrated()
    await saveNow()
  }
}

export async function changeFolder(folderPath) {
  const name = await chooseFolder(folderPath)
  await loadIntoStore()
  return { name }
}

/** Debounced autosave whenever collection data changes. */
export function startAutoSave() {
  if (unsub || mode === 'memory') return
  unsub = useStore.subscribe((state, prev) => {
    if (!state.hydrated || mode === 'memory') return
    if (
      state.folders === prev.folders && state.decks === prev.decks &&
      state.cards === prev.cards && state.reviews === prev.reviews &&
      state.settings === prev.settings
    ) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => { saveNow().catch((e) => console.error('Autosave failed', e)) }, 900)
  })
}

export function stopAutoSave() {
  if (unsub) { unsub(); unsub = null }
  clearTimeout(saveTimer)
}
