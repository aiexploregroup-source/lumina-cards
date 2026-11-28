// Fallback persistence for static/hosted builds (GitHub Pages) in browsers
// without the File System Access API and without the local Vite disk bridge.
// It is intentionally a single JSON key so Import / Export remains portable.

const KEY = 'lumina-cards-browser-v1'

export const browserStorageSupported = () => {
  try {
    const probe = '__lumina_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function loadBrowserState() {
  if (!browserStorageSupported()) return null
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveBrowserState(state) {
  if (!browserStorageSupported()) throw new Error('Browser storage is unavailable.')
  const savedAt = new Date().toISOString()
  window.localStorage.setItem(KEY, JSON.stringify({ ...state, savedAt }))
  return { savedAt }
}

export function clearBrowserState() {
  if (!browserStorageSupported()) return
  window.localStorage.removeItem(KEY)
}
