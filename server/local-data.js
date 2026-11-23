// Local disk bridge for environments without the File System Access API
// (e.g. the in-app preview browser). Runs inside Vite on the same machine.

import fs from 'node:fs/promises'
import path from 'node:path'

const POINTER = path.resolve(process.cwd(), '.lumina-local-path')
const DATA_FILE = 'lumina-cards.json'
const MEDIA_DIR = 'media'
const DATA_URL_RE = /data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+)?(;base64)?,([A-Za-z0-9+/=%;._~-]+)/g
const MEDIA_LINK_RE = /media\/([A-Za-z0-9._-]+)/g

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
  if (typeof input !== 'string' || !input.trim()) throw new Error('Enter a full folder path.')
  const target = path.isAbsolute(input.trim()) ? input.trim() : path.resolve(process.cwd(), input.trim())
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

async function readBody(req, limit = 250 * 1024 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('Payload too large — try smaller media files.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export async function saveData(state) {
  const folder = await getFolder()
  if (!folder) throw new Error('No local folder configured.')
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
    const rewrite = (text = '') => String(text).replace(DATA_URL_RE, (url) => {
      const match = url.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/)
      if (!match) return url
      const mime = match[1] || 'application/octet-stream'
      const bytes = match[2]
        ? Buffer.from(match[3], 'base64')
        : Buffer.from(decodeURIComponent(match[3]), 'utf8')
      const name = `card-${card.id}-${mediaCount++}.${extForMime(mime)}`
      writes.push(fs.writeFile(path.join(mediaDir, name), bytes))
      return `media/${name}`
    })
    const writes = []
    manifest.cards.push({ ...card, front: rewrite(card.front), back: rewrite(card.back) })
    await Promise.all(writes)
  }

  await fs.writeFile(path.join(folder, DATA_FILE), JSON.stringify(manifest, null, 2), 'utf8')
  return { savedAt: manifest.savedAt, folder, mediaCount }
}

export async function loadData() {
  const folder = await getFolder()
  if (!folder) return null
  let raw
  try { raw = await fs.readFile(path.join(folder, DATA_FILE), 'utf8') } catch { return null }
  const data = JSON.parse(raw)
  if (!Array.isArray(data.cards)) throw new Error('Invalid lumina-cards.json')
  const mediaDir = path.join(folder, MEDIA_DIR)
  const cache = new Map()

  const rehydrate = async (text = '') => {
    let out = String(text)
    for (const [, name] of out.matchAll(MEDIA_LINK_RE)) {
      if (!cache.has(name)) {
        try {
          const bytes = await fs.readFile(path.join(mediaDir, name))
          const mime = MIME_BY_EXT[path.extname(name).slice(1).toLowerCase()] || 'application/octet-stream'
          cache.set(name, `data:${mime};base64,${bytes.toString('base64')}`)
        } catch { cache.set(name, '') }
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
  res.end(JSON.stringify(payload))
}

export function localDataPlugin() {
  const middleware = (req, res, next) => {
    ;(async () => {
      if (!req.url?.startsWith('/api/local/')) return next()
      const url = new URL(req.url, 'http://localhost')
      const route = url.pathname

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
    })().catch((e) => send(res, 400, { error: e.message || String(e) }))
  }

  return {
    name: 'lumina-local-data',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}
