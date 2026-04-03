export function dateToDaysAgo(dateStr, today = new Date()) {
  const d = new Date(dateStr)
  return Math.max(0, Math.floor((today - d) / 86400000))
}

export function calculateFreshness(daysAgo) {
  if (daysAgo < 30)  return 'Fresh'
  if (daysAgo < 90)  return 'Aging'
  return 'Stale'
}

export function detectPageType(relUrl) {
  if (relUrl.includes('/area-code') || relUrl.includes('/area-codes')) return 'area-code'
  if (relUrl.includes('/countr'))   return 'country'
  if (relUrl.includes('/blog') || relUrl.includes('/post')) return 'blog'
  return 'landing'
}

export function slugToCategory(slug) {
  if (!slug) return 'General'
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

export function estimateSeoScore(item, today = new Date()) {
  const daysAgo = dateToDaysAgo(item.modified || item.lastModified || '', today)
  return Math.max(30, Math.min(97, 88 - Math.floor(daysAgo / 18) + Math.floor(Math.random() * 10)))
}

export function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '—'
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

export function exportCSV(rows, filename) {
  if (!rows.length) return
  const keys = Object.keys(rows[0])
  const lines = [
    keys.join(','),
    ...rows.map(r =>
      keys.map(k => {
        const v = r[k]
        if (v === null || v === undefined) return ''
        const s = String(v)
        return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s
      }).join(',')
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
