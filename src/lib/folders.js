// Folder hierarchy helpers used by the store, UI, importer and validator.
// A folder path is a human-readable string such as `Science/Biology/Cells`.

const PATH_SEPARATOR = /[/>\\|›]+/
const makeId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function splitFolderPath(value = '') {
  if (Array.isArray(value)) return value.map((part) => String(part).trim()).filter(Boolean)
  return String(value || '')
    .split(PATH_SEPARATOR)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function descendantsOf(id, folders = []) {
  const found = new Set()
  if (!id) return found
  const children = new Map()
  folders.forEach((folder) => {
    const key = folder.parentId || null
    if (!children.has(key)) children.set(key, [])
    children.get(key).push(folder.id)
  })
  const stack = [id]
  while (stack.length) {
    const current = stack.pop()
    if (found.has(current)) continue
    found.add(current)
    ;(children.get(current) || []).forEach((child) => stack.push(child))
  }
  return found
}

export function folderPath(folderId, folders = []) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]))
  const path = []
  const seen = new Set()
  let current = byId.get(folderId)
  while (current && !seen.has(current.id)) {
    path.unshift(current)
    seen.add(current.id)
    current = current.parentId ? byId.get(current.parentId) : null
  }
  return path
}

export function folderLabel(folderId, folders = [], separator = ' / ') {
  return folderPath(folderId, folders).map((folder) => folder.name).join(separator)
}

export function folderDepth(folderId, folders = []) {
  return Math.max(0, folderPath(folderId, folders).length - 1)
}

export function childFoldersOf(parentId, folders = []) {
  const key = parentId || null
  return folders
    .filter((folder) => (folder.parentId || null) === key)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)))
}

export function folderOptions(folders = []) {
  const options = []
  const seen = new Set()
  const walk = (parentId, depth) => {
    for (const folder of childFoldersOf(parentId, folders)) {
      if (seen.has(folder.id)) continue
      seen.add(folder.id)
      options.push({
        id: folder.id,
        name: folder.name,
        depth,
        path: folderLabel(folder.id, folders),
        label: `${'— '.repeat(depth)}${folder.name}`,
      })
      walk(folder.id, depth + 1)
    }
  }
  walk(null, 0)
  // Include orphaned folders (broken parentId) so they remain manageable.
  folders.forEach((folder) => {
    if (!seen.has(folder.id)) {
      options.push({ id: folder.id, name: folder.name, depth: 0, path: folder.name, label: folder.name })
      seen.add(folder.id)
    }
  })
  return options
}

export function ensureFolderPath(pathValue, folders = [], color = '#8b5cf6') {
  const segments = splitFolderPath(pathValue)
  const next = [...folders]
  if (!segments.length) return { folderId: null, folders: next }

  let parentId = null
  for (const name of segments) {
    const key = name.toLowerCase()
    let folder = next.find(
      (item) => (item.parentId || null) === parentId && String(item.name).trim().toLowerCase() === key,
    )
    if (!folder) {
      folder = { id: makeId(), name, color, parentId, createdAt: Date.now() }
      next.push(folder)
    }
    parentId = folder.id
  }
  return { folderId: parentId, folders: next }
}

export function countFolderPaths(values = []) {
  const nodes = new Set()
  values.forEach((value) => {
    const segments = splitFolderPath(value)
    segments.forEach((_, index) => nodes.add(segments.slice(0, index + 1).join('/').toLowerCase()))
  })
  return nodes.size
}
