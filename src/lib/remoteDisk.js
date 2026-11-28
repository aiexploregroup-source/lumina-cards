// Client for the local Vite bridge (used when the browser has no folder-picker API).

const api = async (route, options) => {
  const res = await fetch(`/api/local/${route}`, {
    headers: { 'Content-Type': 'application/json', 'X-Lumina-Local': '1' },
    ...options,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Local API error ${res.status}`)
  return body
}

export const apiStatus = () => api('status')
export const apiChoose = (folderPath) => api('choose', { method: 'POST', body: JSON.stringify({ path: folderPath }) })
export const apiSave = (state) => api('save', { method: 'POST', body: JSON.stringify(state) })
export const apiLoad = async () => (await api('load')).data
export const apiResetFolder = () => api('reset', { method: 'POST' })
