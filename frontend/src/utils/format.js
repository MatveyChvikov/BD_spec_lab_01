/** @param {string|number} value */
export function formatMoney(value) {
  const n = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(n)) return '—'
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

/** @param {string} iso */
export function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d)
  } catch {
    return iso
  }
}

/** Short order id for display (first 8 hex without hyphen ambiguity) */
export function shortOrderId(id) {
  if (!id || typeof id !== 'string') return '—'
  return id.replace(/-/g, '').slice(0, 8)
}
