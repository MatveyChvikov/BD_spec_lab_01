const API_BASE = '/api'

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${p}`
}

/**
 * @param {Response} res
 * @returns {Promise<unknown>}
 */
export async function readJsonSafe(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { detail: text.slice(0, 200) }
  }
}

/** Normalize FastAPI error payloads */
export function parseApiError(data) {
  if (data == null) return 'Не удалось выполнить запрос'
  const d = data.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) {
    return d
      .map((x) => (typeof x === 'object' && x != null ? x.msg || x.message || JSON.stringify(x) : String(x)))
      .join(' · ')
  }
  if (typeof d === 'object') return JSON.stringify(d)
  return 'Неизвестная ошибка'
}
