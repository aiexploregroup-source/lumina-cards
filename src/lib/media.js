// Media helpers — convert user files into embedded data URLs so cards stay portable.

export const MAX_MEDIA_BYTES = 12 * 1024 * 1024
const MAX_SVG_CHARS = 500_000
const ALLOWED_MEDIA = /^(image\/(png|jpeg|gif|webp|svg\+xml)|audio\/(mpeg|mp4|wav|ogg|webm|x-wav)|video\/(mp4|webm|quicktime))$/

function assertMediaFile(file) {
  if (!file) throw new Error('No file selected.')
  if (file.size > MAX_MEDIA_BYTES) throw new Error(`Media files must be under ${Math.round(MAX_MEDIA_BYTES / 1024 / 1024)} MB.`)
  if (!ALLOWED_MEDIA.test(file.type) && !isSvg(file)) throw new Error('Unsupported media type. Use images, audio or video.')
}

export const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    assertMediaFile(file)
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

export const compressImage = (file, maxWidth = 1400, quality = 0.82) =>
  new Promise(async (resolve, reject) => {
    try {
      const raw = await fileToDataUrl(file)
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width)
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = () => resolve(raw)
      img.src = raw
    } catch (e) {
      reject(e)
    }
  })

export const isImage = (f) => /^image\//.test(f.type)
export const isSvg = (f) => f?.type === 'image/svg+xml' || /\.svg$/i.test(f?.name || '')
export const isAudio = (f) => /^audio\//.test(f.type)
export const isVideo = (f) => /^video\//.test(f.type)

export async function fileToMarkdown(file) {
  assertMediaFile(file)
  const name = file.name.replace(/[\[\]]/g, '')
  if (isSvg(file)) {
    // Keep SVG vector data intact. MarkdownView sanitizes inline SVG before it
    // reaches the DOM, so scripts and event handlers are stripped automatically.
    const svg = (await file.text())
      .replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .slice(0, MAX_SVG_CHARS)
      .trim()
    if (!/^<svg[\s>]/i.test(svg)) throw new Error('That SVG file is not valid.')
    return `\n\n${svg}\n\n`
  }
  if (isImage(file)) {
    const src = await compressImage(file)
    return `![${name}](${src})`
  }
  const src = await fileToDataUrl(file)
  if (isAudio(file)) return `\n<audio controls src="${src}"></audio>\n`
  if (isVideo(file)) return `\n<video controls src="${src}"></video>\n`
  return `[${name}](${src})`
}

export function downloadText(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const formatBytes = (n) =>
  n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : n > 1e3 ? `${(n / 1e3).toFixed(0)} KB` : `${n} B`
