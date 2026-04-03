/**
 * Google Analytics 4 Data API  +  Search Console API
 * Uses gapi.client.request to avoid CORS issues.
 */

import { ensureGapi } from './googleAuth'

/* ── helper: all API calls go through gapi.client ── */

async function apiRequest(token, { path, method = 'GET', body }) {
  await ensureGapi(token)

  const params = { path, method }
  if (body) params.body = body

  const res = await window.gapi.client.request(params)

  if (res.status >= 400) {
    const msg = res.result?.error?.message || `HTTP ${res.status}`
    throw new Error(msg)
  }
  return res.result
}

/* ═══════════════════════════════════════════════
   GA4 DATA API  (v1beta)
   ═══════════════════════════════════════════════ */

async function ga4(token, propertyId, body) {
  return apiRequest(token, {
    path: `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    method: 'POST',
    body,
  })
}

/** Organic sessions current vs previous 30 days */
export async function fetchOrganicTraffic(token, propertyId) {
  const [current, previous] = await Promise.all([
    ga4(token, propertyId, {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: [{ name: 'sessions' }],
    }),
    ga4(token, propertyId, {
      dateRanges: [{ startDate: '60daysAgo', endDate: '31daysAgo' }],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: [{ name: 'sessions' }],
    }),
  ])

  const sumOrganic = (report) => {
    let total = 0
    for (const row of report.rows || []) {
      if (row.dimensionValues[0].value.toLowerCase().includes('organic'))
        total += Number(row.metricValues[0].value)
    }
    return total
  }

  const curr = sumOrganic(current)
  const prev = sumOrganic(previous)
  const pctChange = prev > 0 ? Math.round(((curr - prev) / prev) * 100) : 0

  return { organicTraffic: curr, previousOrganic: prev, pctChange }
}

/** Traffic by country — top 5 */
export async function fetchTrafficByCountry(token, propertyId) {
  const report = await ga4(token, propertyId, {
    dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'country' }],
    metrics: [{ name: 'sessions' }],
    orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    limit: 5,
  })

  const rows = (report.rows || []).map(r => ({
    country:  r.dimensionValues[0].value,
    sessions: Number(r.metricValues[0].value),
  }))

  const max = rows[0]?.sessions || 1
  return rows.map(r => ({
    country: r.country,
    value:   r.sessions >= 1000 ? (r.sessions / 1000).toFixed(1) + 'K' : String(r.sessions),
    pct:     Math.round((r.sessions / max) * 100),
    raw:     r.sessions,
  }))
}

/** Top pages by sessions */
export async function fetchTopPages(token, propertyId) {
  const report = await ga4(token, propertyId, {
    dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'pagePath' }],
    metrics: [{ name: 'sessions' }],
    orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    limit: 5,
  })

  return (report.rows || []).map(r => ({
    path:     r.dimensionValues[0].value,
    sessions: Number(r.metricValues[0].value),
  }))
}

/** Traffic by source — top 5 */
export async function fetchTrafficSources(token, propertyId) {
  const report = await ga4(token, propertyId, {
    dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'sessionSource' }],
    metrics: [{ name: 'sessions' }],
    orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    limit: 5,
  })

  const total = (report.rows || []).reduce((s, r) => s + Number(r.metricValues[0].value), 0) || 1
  return (report.rows || []).map(r => ({
    source:   r.dimensionValues[0].value,
    sessions: Number(r.metricValues[0].value),
    pct:      Math.round((Number(r.metricValues[0].value) / total) * 100),
  }))
}

/** Sessions by month (last 6 months) */
export async function fetchMonthlyTraffic(token, propertyId) {
  const report = await ga4(token, propertyId, {
    dateRanges: [{ startDate: '180daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'yearMonth' }],
    metrics: [{ name: 'sessions' }, { name: 'newUsers' }],
    orderBys: [{ dimension: { dimensionName: 'yearMonth' } }],
  })

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return (report.rows || []).map(r => {
    const ym = r.dimensionValues[0].value
    const monthIdx = Number(ym.slice(4)) - 1
    return {
      label:    months[monthIdx] || ym,
      sessions: Number(r.metricValues[0].value),
      newUsers: Number(r.metricValues[1].value),
    }
  })
}


/* ═══════════════════════════════════════════════
   SEARCH CONSOLE API  (v1)
   ═══════════════════════════════════════════════ */

function dateFmt(d) { return d.toISOString().slice(0, 10) }
function gscDates() {
  const today = new Date()
  const end   = new Date(today); end.setDate(end.getDate() - 3) // GSC 3-day delay
  const start = new Date(end);   start.setDate(start.getDate() - 30)
  return { startDate: dateFmt(start), endDate: dateFmt(end) }
}

async function gscQuery(token, siteUrl, body) {
  return apiRequest(token, {
    path: `https://searchconsole.googleapis.com/v1/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    method: 'POST',
    body,
  })
}

/** Top queries — keywords with position, clicks, impressions */
export async function fetchTopQueries(token, siteUrl, rowLimit = 5) {
  const { startDate, endDate } = gscDates()
  const data = await gscQuery(token, siteUrl, {
    startDate, endDate,
    dimensions: ['query'],
    rowLimit,
    type: 'web',
  })

  return (data.rows || []).map(r => ({
    keyword:     r.keys[0],
    clicks:      r.clicks,
    impressions: r.impressions,
    ctr:         (r.ctr * 100).toFixed(1),
    position:    Math.round(r.position),
  }))
}

/** Total unique queries count (organic keywords proxy) */
export async function fetchKeywordCount(token, siteUrl) {
  const { startDate, endDate } = gscDates()
  const data = await gscQuery(token, siteUrl, {
    startDate, endDate,
    dimensions: ['query'],
    rowLimit: 25000,
    type: 'web',
  })
  return (data.rows || []).length
}

/** Top pages by clicks */
export async function fetchTopPagesByClicks(token, siteUrl) {
  const { startDate, endDate } = gscDates()
  const data = await gscQuery(token, siteUrl, {
    startDate, endDate,
    dimensions: ['page'],
    rowLimit: 5,
    type: 'web',
  })

  return (data.rows || []).map(r => {
    const full = r.keys[0]
    const path = full.replace(/^https?:\/\/[^/]+/, '') || '/'
    return { path, clicks: r.clicks, impressions: r.impressions }
  })
}

/** Monthly clicks trend (last 6 months) */
export async function fetchMonthlyClicks(token, siteUrl) {
  const today = new Date()
  const end   = new Date(today); end.setDate(end.getDate() - 3)
  const start = new Date(end);   start.setMonth(start.getMonth() - 6)

  const data = await gscQuery(token, siteUrl, {
    startDate: dateFmt(start),
    endDate:   dateFmt(end),
    dimensions: ['date'],
    rowLimit: 25000,
    type: 'web',
  })

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const buckets = {}

  for (const row of data.rows || []) {
    const date = row.keys[0]
    const key  = date.slice(0, 7)
    if (!buckets[key]) buckets[key] = { clicks: 0, impressions: 0 }
    buckets[key].clicks      += row.clicks
    buckets[key].impressions += row.impressions
  }

  return Object.keys(buckets).sort().map(key => {
    const monthIdx = Number(key.slice(5)) - 1
    return {
      label:       months[monthIdx],
      clicks:      buckets[key].clicks,
      impressions: buckets[key].impressions,
    }
  })
}

/** Top linking sites */
export async function fetchLinkingSites(token, siteUrl) {
  try {
    const data = await apiRequest(token, {
      path: `https://searchconsole.googleapis.com/v1/sites/${encodeURIComponent(siteUrl)}/links/external/topLinkingSites`,
    })
    return (data.items || []).slice(0, 5).map(item => ({
      domain: item.siteUrl || '',
      count:  item.count || 0,
    }))
  } catch {
    return []
  }
}

/** Top externally linked pages */
export async function fetchExternalLinks(token, siteUrl) {
  try {
    const data = await apiRequest(token, {
      path: `https://searchconsole.googleapis.com/v1/sites/${encodeURIComponent(siteUrl)}/links/external/top`,
    })
    return (data.items || []).slice(0, 5).map(item => ({
      url:   item.siteUrl || item.url || '',
      count: item.count || 0,
    }))
  } catch {
    return []
  }
}
