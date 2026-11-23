// Local-disk persistence for Lumina Cards.
// Cards, reviews and media live in a folder the user picks — never in localStorage.
// Only the opaque directory *handle* is kept in IndexedDB so it can be reopened.

const DB_NAME = 'lumina-local-folder'
const STORE = 'handles'
const KEY = 'data-directory'
const DATA_FILE = 'lumina-cards.json'
const MEDIA_DIR = 'media'

const openDb = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

async function withStore(mode, fn) {
  const db = await openDb()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = fn(tx.objectStore(STORE))
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  } finally {
    db.close()
  }
}

export const getSavedHandle = () => withStore('readonly', (s) => s.get(KEY))
export const saveHandle = (handle) => withStore('readwrite', (s) => s.put(handle, KEY))
export const clearHandle = () => withStore('readwrite', (s) => s.delete(KEY))

export const diskSupported = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window

/** Open the OS folder picker (must be called from a user gesture). */
export async function pickFolder() {
  if (!diskSupported()) throw new Error('This browser does not support local folder access. Use Chrome or Edge.')
  const handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'lumina-cards' })
  await saveHandle(handle)
  return handle
}

/** Ask for renewed read/write access after a reload (user gesture required). */
export async function restoreHandle(handle) {
  if (!handle) return false
  const opts = { mode: 'readwrite' }
  let permission = await handle.queryPermission(opts)
  if (permission === 'granted') return true
  if (permission === 'prompt') permission = await handle.requestPermission(opts)
  return permission === 'granted'
}

const extForMime = (mime = 'image/png') => {
  const sub = mime.split('/')[1]?.split(';')[0] || 'png'
  return ({ jpeg: 'jpg', svgxml: 'svg', 'x-icon': 'ico', 'mpeg': 'mp3', 'mp4': 'mp4', 'quicktime': 'mov', 'x-wav': 'wav' })[sub] || sub.replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'bin'
}

function dataUrlToBytes(url) {
  const match = url.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/)
  if (!match) return null
  const mime = match[1] || 'application/octet-stream'
  const bytes = match[2]
    ? Uint8Array.from(atob(match[3]), (c) => c.charCodeAt(0))
    : new TextEncoder().encode(decodeURIComponent(match[3]))
  return { mime, bytes }
}

async function writeFile(dir, name, data) {
  const fileHandle = await dir.getFileHandle(name, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(data)
  await writable.close()
}

async function readTextFile(dir, name) {
  try {
    return await (await dir.getFileHandle(name)).getFile().then((f) => f.text())
  } catch {
    return null
  }
}

const DATA_URL_RE = /data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+)?(;base64)?,([A-Za-z0-9+/=%;._~-]+)/g
const MEDIA_LINK_RE = /media\/([A-Za-z0-9._-]+)/g

/**
 * Save the whole collection to the chosen folder.
 * Media data URLs are written to `media/` and replaced with relative links.
 */
export async function saveToDisk(handle, state) {
  if (!handle) throw new Error('No folder selected')
  const mediaDir = await handle.getDirectoryHandle(MEDIA_DIR, { create: true })
  const manifest = {
    version: 1,
    savedAt: new Date().toISOString(),
    folders: state.folders,
    decks: state.decks,
    reviews: state.reviews,
    settings: state.settings,
    cards: [],
  }

  let mediaCount = 0
  for (const card of state.cards) {
    const rewrite = async (text = '') =>
      String(text).replace(DATA_URL_RE, (url, _mime = 'application/octet-stream', _b64, _payload) => {
        const parsed = dataUrlToBytes(url)
        if (!parsed) return url
        const name = `card-${card.id}-${mediaCount++}.${extForMime(parsed.mime)}`
        // Write asynchronously but collect names synchronously via a queue.
        writes.push(writeFile(mediaDir, name, parsed.bytes))
        return `media/${name}`
      })

    const writes = []
    const front = await rewrite(card.front)
    const back = await rewrite(card.back)
    await Promise.all(writes)
    manifest.cards.push({ ...card, front, back })
  }

  await writeFile(handle, DATA_FILE, JSON.stringify(manifest, null, 2))
  return { mediaCount, savedAt: manifest.savedAt }
}

/** Load the collection from the chosen folder and re-embed media as data URLs. */
export async function loadFromDisk(handle) {
  const raw = await readTextFile(handle, DATA_FILE)
  if (!raw) return null
  const data = JSON.parse(raw)
  if (!Array.isArray(data.cards)) throw new Error('Invalid Lumina data file')
  const mediaDir = await handle.getDirectoryHandle(MEDIA_DIR, { create: true })

  const rehydrate = async (text = '') => {
    const matches = [...String(text).matchAll(MEDIA_LINK_RE)]
    if (!matches.length) return String(text)
    const cache = new Map()
    let out = String(text)
    for (const [, name] of matches) {
      if (!cache.has(name)) {
        try {
          const file = await (await mediaDir.getFileHandle(name)).getFile()
          cache.set(name, await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = reject
            reader.readAsDataURL(file)
          }))
        } catch {
          cache.set(name, '')
        }
      }
      out = out.split(`media/${name}`).join(cache.get(name) || '')
    }
    return out
  }

  data.cards = await Promise.all(
    data.cards.map(async (c) => ({ ...c, front: await rehydrate(c.front), back: await rehydrate(c.back) }))
  )
  return data
}

export const folderLabel = (handle) => handle?.name || 'Unknown folder'

/** Remove orphaned media files that no card references anymore. */
export async function pruneMedia(handle, state) {
  const mediaDir = await handle.getDirectoryHandle(MEDIA_DIR, { create: true })
  const referenced = new Set()
  const scan = (text = '') => {
    for (const m of String(text).matchAll(MEDIA_LINK_RE)) referenced.add(m[1])
  }
  state.cards.forEach((c) => { scan(c.front); scan(c.back) })
  let removed = 0
  for await (const [name] of mediaDir.entries()) {
    if (!referenced.has(name)) {
      await mediaDir.removeEntry(name)
      removed++
    }
  }
  return removed
}
