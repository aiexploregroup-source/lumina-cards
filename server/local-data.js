// Local disk bridge for environments without the File System Access API
// (e.g. the in-app preview browser). Runs inside Vite on the same machine.

import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const POINTER = path.resolve(process.cwd(), '.lumina-local-path')
const DATA_FILE = 'lumina-cards.json'
const MEDIA_DIR = 'media'
const MAX_BODY_BYTES = 32 * 1024 * 1024
const REQUEST_HEADER = 'x-lumina-local'
const ALLOWED_ROOTS = (process.env.LUMINA_DATA_ROOTS || '')
  .split(path.delimiter)
  .map((p) => p.trim())
  .filter(Boolean)
  .map((p) => path.resolve(p))
const DATA_URL_RE = /data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+)?(;base64)?,([A-Za-z0-9+/=%;._~-]+)/g
const MEDIA_LINK_RE = /media\/([A-Za-z0-9._-]+)/g

class LocalDataError extends Error {
  constructor(message) {
    super(message)
    this.name = 'LocalDataError'
  }
}

const inside = (parent, child) => {
  const relative = path.relative(parent, child)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

const MIME_BY_EXT = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', wav: 'audio/wav',
  ogg: 'audio/ogg', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm',
  mov: 'video/quicktime',
}

export async function getFolder() {
  try {
    const value = (await fs.readFile(POINTER, 'utf8')).trim()
    return value || null
  } catch { return null }
}

export async function setFolder(input) {
  if (typeof input !== 'string' || !input.trim()) throw new LocalDataError('Enter a full folder path.')
  if (input.includes('\0')) throw new LocalDataError('Invalid folder path.')
  const target = path.resolve(process.cwd(), input.trim())
  if (ALLOWED_ROOTS.length && !ALLOWED_ROOTS.some((root) => inside(root, target))) {
    throw new LocalDataError('That folder is outside the allowed data roots.')
  }
  await fs.mkdir(target, { recursive: true })
  await fs.writeFile(POINTER, target, 'utf8')
  return target
}

export async function clearFolder() {
  await fs.rm(POINTER, { force: true })
}

function extForMime(mime = 'image/png') {
  const sub = mime.split('/')[1]?.split(';')[0] || 'png'
  const map = { jpeg: 'jpg', svgxml: 'svg', 'x-icon': 'ico', mpeg: 'mp3', quicktime: 'mov', 'x-wav': 'wav' }
  return map[sub] || sub.replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'bin'
}

async function readBody(req) {
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new LocalDataError('Payload too large.')
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new LocalDataError('Payload too large.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new LocalDataError('Invalid JSON payload.')
  }
}

export async function saveData(state) {
  const folder = await getFolder()
  if (!folder) throw new LocalDataError('No local folder configured.')
  const mediaDir = path.join(folder, MEDIA_DIR)
  await fs.mkdir(mediaDir, { recursive: true })

  const manifest = {
    version: 1,
    savedAt: new Date().toISOString(),
    folders: state.folders || [],
    decks: state.decks || [],
    reviews: state.reviews || [],
    settings: state.settings || {},
    cards: [],
  }

  let mediaCount = 0
  for (const card of state.cards || []) {
    const writes = []
    const rewrite = (text = '') => String(text).replace(DATA_URL_RE, (url) => {
      const match = url.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/)
      if (!match) return url
      const mime = match[1] || 'application/octet-stream'
      const bytes = match[2]
        ? Buffer.from(match[3], 'base64')
        : Buffer.from(decodeURIComponent(match[3]), 'utf8')
      // Never derive filesystem names from user-controlled card IDs.
      const name = `media-${randomUUID()}.${extForMime(mime)}`
      const target = path.resolve(mediaDir, name)
      if (!inside(mediaDir, target)) throw new LocalDataError('Invalid media path.')
      writes.push(fs.writeFile(target, bytes))
      return `media/${name}`
    })
    manifest.cards.push({ ...card, front: rewrite(card.front), back: rewrite(card.back) })
    await Promise.all(writes)
    mediaCount += writes.length
  }

  const dataPath = path.resolve(folder, DATA_FILE)
  if (!inside(folder, dataPath)) throw new LocalDataError('Invalid data path.')
  await fs.writeFile(dataPath, JSON.stringify(manifest, null, 2), 'utf8')
  return { savedAt: manifest.savedAt, folder, mediaCount }
}

export async function loadData() {
  const folder = await getFolder()
  if (!folder) return null
  const dataPath = path.resolve(folder, DATA_FILE)
  const mediaDir = path.resolve(folder, MEDIA_DIR)
  if (!inside(folder, dataPath) || !inside(folder, mediaDir)) throw new LocalDataError('Invalid data path.')
  let raw
  try { raw = await fs.readFile(dataPath, 'utf8') } catch { return null }
  let data
  try { data = JSON.parse(raw) } catch { throw new LocalDataError('Invalid lumina-cards.json') }
  if (!Array.isArray(data.cards)) throw new LocalDataError('Invalid lumina-cards.json')
  const cache = new Map()

  const rehydrate = async (text = '') => {
    let out = String(text)
    for (const [, name] of out.matchAll(MEDIA_LINK_RE)) {
      if (!cache.has(name)) {
        const target = path.resolve(mediaDir, name)
        const safeName = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/.test(name) && !name.includes('..') && inside(mediaDir, target)
        if (!safeName) {
          cache.set(name, '')
        } else {
          try {
            const bytes = await fs.readFile(target)
            const mime = MIME_BY_EXT[path.extname(name).slice(1).toLowerCase()] || 'application/octet-stream'
            cache.set(name, `data:${mime};base64,${bytes.toString('base64')}`)
          } catch { cache.set(name, '') }
        }
      }
      out = out.split(`media/${name}`).join(cache.get(name) || '')
    }
    return out
  }

  data.cards = await Promise.all(data.cards.map(async (c) => ({
    ...c, front: await rehydrate(c.front), back: await rehydrate(c.back),
  })))
  return data
}

function send(res, code, payload) {
  res.statusCode = code
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

function isSameOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return true // non-browser clients on localhost
  const host = req.headers.host
  try {
    const parsed = new URL(origin)
    return parsed.host === host && (parsed.protocol === 'http:' || parsed.protocol === 'https:')
  } catch {
    return false
  }
}

export function localDataPlugin() {
  const middleware = (req, res, next) => {
    ;(async () => {
      if (!req.url?.startsWith('/api/local/')) return next()
      if (req.method === 'OPTIONS') return send(res, 403, { error: 'Preflight requests are not allowed.' })
      if (!isSameOrigin(req) || req.headers[REQUEST_HEADER] !== '1') {
        return send(res, 403, { error: 'Local API access denied.' })
      }
      const url = new URL(req.url, 'http://localhost')
      const route = url.pathname

      if (req.method === 'POST' && !String(req.headers['content-type'] || '').includes('application/json')) {
        return send(res, 415, { error: 'Content-Type must be application/json.' })
      }

      if (route === '/api/local/status' && req.method === 'GET') {
        return send(res, 200, { supported: true, folder: await getFolder() })
      }
      if (route === '/api/local/choose' && req.method === 'POST') {
        const body = await readBody(req)
        return send(res, 200, { folder: await setFolder(body.path) })
      }
      if (route === '/api/local/save' && req.method === 'POST') {
        return send(res, 200, await saveData(await readBody(req)))
      }
      if (route === '/api/local/load' && req.method === 'GET') {
        return send(res, 200, { data: await loadData() })
      }
      if (route === '/api/local/reset' && req.method === 'POST') {
        await clearFolder()
        return send(res, 200, { ok: true })
      }
      return send(res, 404, { error: 'Unknown local API route' })
    })().catch((e) => {
      if (!(e instanceof LocalDataError)) console.error('[lumina] local API error', e)
      send(res, 400, { error: e instanceof LocalDataError ? e.message : 'Local data request failed.' })
    })
  }

  return {
    name: 'lumina-local-data',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}
