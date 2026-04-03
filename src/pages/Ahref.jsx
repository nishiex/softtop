/* HF Reports — backlink & link analytics
   Fetches from Google Analytics (GA4) + Search Console (GSC)
   Falls back to demo data when not connected */

import { useState, useEffect, useRef, useCallback } from 'react'
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
import { getConfig, getToken, isConnected, signIn } from '../utils/googleAuth'
import {
  fetchTopPages,
  fetchMonthlyTraffic,
  fetchTrafficSources,
} from '../utils/googleApi'
import {
  fetchLinkingSites,
  fetchExternalLinks,
  fetchTopPagesByClicks,
  fetchMonthlyClicks,
} from '../utils/googleApi'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

/* ── demo / fallback data ── */
const DEMO_KPI = {
  domainRating:    '34',  drChange: '+1 this month',
  referringDomains: '218', rdChange: '+14 new',
  totalBacklinks:  '4,821', blChange: '+203 this month',
  brokenBacklinks: '37',   brNote: 'Need 301 redirects',
}

const DEMO_BACKLINKS = [
  { domain: 'techradar.com',  dr: 88, links: 3, type: 'Dofollow' },
  { domain: 'g2.com',         dr: 91, links: 1, type: 'Dofollow' },
  { domain: 'capterra.com',   dr: 85, links: 2, type: 'Dofollow' },
  { domain: 'getapp.com',     dr: 74, links: 4, type: 'Nofollow' },
  { domain: 'trustpilot.com', dr: 92, links: 1, type: 'Nofollow' },
]

const DEMO_CHART = {
  labels:  ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
  gained:  [22, 35, 40, 65, 88, 203],
  lost:    [8, 12, 6, 10, 18, 30],
}

const DEMO_TOP_PAGES = [
  { path: '/voice-solutions',       links: 341 },
  { path: '/sms-api',               links: 218 },
  { path: '/international-numbers', links: 167 },
  { path: '/area-code-020',         links: 94 },
  { path: '/blog/voip-guide',       links: 61 },
]

const DEMO_ANCHOR = [
  { label: 'Brand name',           pct: 38, color: '#017b6f' },
  { label: 'Exact match KW',       pct: 22, color: '#22b8cf' },
  { label: 'Naked URL',            pct: 16, color: '#22b8cf' },
  { label: 'Generic (click here)', pct: 12, color: '#017b6f' },
  { label: 'Other',                pct: 12, color: '#64748b' },
]

const DEMO_LOST = [
  { label: 'Lost (domain down)', count: 8,      color: '#e86060' },
  { label: 'Link removed',       count: 14,     color: '#e86060' },
  { label: 'Nofollow added',     count: 6,      color: '#f5a623' },
  { label: 'Gained this month',  count: '+203', color: '#22c55e' },
]

function fmtNum(n) {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K'
  return String(n)
}

/* ── styles ── */
const s = {
  page:     { display: 'flex', flexDirection: 'column', gap: 20 },
  header:   { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  headerL:  { display: 'flex', alignItems: 'center', gap: 10 },
  badge:    (on) => ({ background: on ? '#22c55e' : '#64748b', color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20 }),
  synced:   { fontSize: 11, color: '#64748b', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 10px' },
  title:    { margin: 0, fontSize: 18, fontWeight: 700 },
  kpiRow:   { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 },
  kpiCard:  { background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '18px 20px' },
  kpiLabel: { fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 },
  kpiVal:   { fontSize: 28, fontWeight: 800, lineHeight: 1.1 },
  kpiSub:   { fontSize: 11, marginTop: 6 },
  row2:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  row3:     { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 },
  card:     { background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '20px' },
  secRight: { fontSize: 11, color: '#64748b', fontWeight: 400 },
  th:       { fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, padding: '6px 0', borderBottom: '1px solid var(--border)', textAlign: 'left' },
  td:       { padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: 13 },
  bar:      { height: 8, borderRadius: 4 },
  loader:   { textAlign: 'center', color: '#64748b', fontSize: 13, padding: 20 },
  demoTag:  { fontSize: 10, color: '#f5a623', background: '#f5a62322', padding: '2px 8px', borderRadius: 4, marginLeft: 8 },
}

/* ── Chart component ── */
function LinkChart({ chartData }) {
  const ref = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    if (chartRef.current) chartRef.current.destroy()

    chartRef.current = new Chart(ref.current, {
      type: 'bar',
      data: {
        labels: chartData.labels,
        datasets: [
          { label: 'Gained', data: chartData.gained, backgroundColor: '#22b8cf', borderRadius: 4, barPercentage: 0.6 },
          { label: 'Lost',   data: chartData.lost,   backgroundColor: '#e86060', borderRadius: 4, barPercentage: 0.6 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', align: 'end', labels: { color: '#94a3b8', boxWidth: 12, font: { size: 11 } } },
          tooltip: { backgroundColor: '#1e293b', titleColor: '#e2e8f0', bodyColor: '#e2e8f0' },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b', font: { size: 11 } }, beginAtZero: true },
        },
      },
    })

    return () => { if (chartRef.current) chartRef.current.destroy() }
  }, [chartData])

  return <canvas ref={ref} />
}

export default function Ahref() {
  const [connected, setConnected] = useState(isConnected())
  const [loading,   setLoading]   = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [error,     setError]     = useState(null)
  const [lastSync,  setLastSync]  = useState(null)

  // live data states
  const [kpi,       setKpi]       = useState(DEMO_KPI)
  const [backlinks, setBacklinks] = useState(DEMO_BACKLINKS)
  const [chartData, setChartData] = useState(DEMO_CHART)
  const [topPages,  setTopPages]  = useState(DEMO_TOP_PAGES)
  const [sources,   setSources]   = useState(DEMO_ANCHOR)
  const [isDemo,    setIsDemo]    = useState(true)

  const loadData = useCallback(async () => {
    const token = getToken()
    const cfg   = getConfig()
    if (!token || !cfg.propertyId || !cfg.siteUrl) {
      setIsDemo(true)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [linkingSites, topPagesData, monthlyData, trafficSources] = await Promise.all([
        fetchLinkingSites(token, cfg.siteUrl),
        fetchTopPagesByClicks(token, cfg.siteUrl),
        fetchMonthlyClicks(token, cfg.siteUrl),
        fetchTrafficSources(token, cfg.propertyId),
      ])

      // KPI from linking sites
      const totalLinks = linkingSites.reduce((sum, ls) => sum + ls.count, 0)
      setKpi({
        domainRating:    '—',
        drChange:        'N/A (use third-party)',
        referringDomains: String(linkingSites.length > 0 ? linkingSites.length : '—'),
        rdChange:        'from GSC',
        totalBacklinks:  totalLinks > 0 ? fmtNum(totalLinks) : '—',
        blChange:        'from GSC links',
        brokenBacklinks: '—',
        brNote:          'N/A (use third-party)',
      })

      // Linking sites as backlinks table
      if (linkingSites.length > 0) {
        setBacklinks(linkingSites.map(ls => ({
          domain: ls.domain.replace(/^https?:\/\//, '').replace(/\/$/, ''),
          dr:     '—',
          links:  ls.count,
          type:   'External',
        })))
      }

      // Monthly chart
      if (monthlyData.length > 0) {
        setChartData({
          labels: monthlyData.map(m => m.label),
          gained: monthlyData.map(m => m.clicks),
          lost:   monthlyData.map(m => Math.round(m.impressions / 100)),
        })
      }

      // Top pages
      if (topPagesData.length > 0) {
        setTopPages(topPagesData.map(p => ({
          path:  p.path,
          links: p.clicks,
        })))
      }

      // Traffic sources as distribution
      if (trafficSources.length > 0) {
        const colors = ['#017b6f', '#22b8cf', '#22b8cf', '#017b6f', '#64748b']
        setSources(trafficSources.map((ts, i) => ({
          label: ts.source,
          pct:   ts.pct,
          color: colors[i] || '#64748b',
        })))
      }

      setIsDemo(false)
      setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    } catch (err) {
      setError(err.message)
      setIsDemo(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleConnect = async () => {
    setAuthLoading(true)
    setError(null)
    try {
      await signIn()
      setConnected(true)
      loadData()
    } catch (err) {
      setError(`Google sign-in failed: ${err.message}`)
    } finally {
      setAuthLoading(false)
    }
  }

  useEffect(() => {
    const c = isConnected()
    setConnected(c)
    if (c) loadData()
  }, [loadData])

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerL}>
          <h2 style={s.title}>HF Reports</h2>
          <span style={s.badge(connected)}>
            {connected ? 'Connected' : 'Demo Mode'}
          </span>
          {isDemo && <span style={s.demoTag}>DEMO DATA</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {connected && (
            <button onClick={loadData} disabled={loading}
              style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 12px', color: '#6ec1b9', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
              {loading ? 'Syncing…' : 'Refresh'}
            </button>
          )}
          <span style={s.synced}>
            {lastSync ? `Last synced: ${lastSync}` : connected ? 'Not synced yet' : 'Last synced: 4h ago'}
          </span>
        </div>
      </div>

      {!connected && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(1,123,111,0.15), rgba(110,193,185,0.1))',
          border: '1px solid #017b6f', borderRadius: 10, padding: '20px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Connect Google Analytics & Search Console</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              Sign in with your Google account to fetch live backlink, page, and traffic data for softtop.tech
            </div>
          </div>
          <button onClick={handleConnect} disabled={authLoading}
            style={{
              background: '#017b6f', color: '#fff', border: 'none', borderRadius: 8,
              padding: '10px 24px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
              opacity: authLoading ? 0.6 : 1, whiteSpace: 'nowrap',
            }}>
            {authLoading ? 'Connecting…' : 'Connect Google'}
          </button>
        </div>
      )}

      {error && (
        <div style={{ background: '#e8606022', border: '1px solid #e86060', borderRadius: 8, padding: '10px 16px', fontSize: 12, color: '#e86060' }}>
          {error} — showing demo data instead.
        </div>
      )}

      {/* KPI cards */}
      <div style={s.kpiRow}>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Domain Rating</div>
          <div style={{ ...s.kpiVal, color: '#6ec1b9' }}>{kpi.domainRating}</div>
          <div style={{ ...s.kpiSub, color: '#22c55e' }}>{kpi.drChange}</div>
          <div style={{ ...s.bar, width: '60%', background: '#017b6f', marginTop: 10 }} />
        </div>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Referring Domains</div>
          <div style={{ ...s.kpiVal, color: '#6ec1b9' }}>{kpi.referringDomains}</div>
          <div style={{ ...s.kpiSub, color: '#22c55e' }}>{kpi.rdChange}</div>
          <div style={{ ...s.bar, width: '45%', background: '#3b82f6', marginTop: 10 }} />
        </div>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Total Backlinks</div>
          <div style={{ ...s.kpiVal, color: '#22b8cf' }}>{kpi.totalBacklinks}</div>
          <div style={{ ...s.kpiSub, color: '#22c55e' }}>{kpi.blChange}</div>
          <div style={{ ...s.bar, width: '80%', background: '#22b8cf', marginTop: 10 }} />
        </div>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Broken Backlinks</div>
          <div style={{ ...s.kpiVal, color: '#e86060' }}>{kpi.brokenBacklinks}</div>
          <div style={{ ...s.kpiSub, color: '#e86060' }}>{kpi.brNote}</div>
          <div style={{ ...s.bar, width: '20%', background: '#e86060', marginTop: 10 }} />
        </div>
      </div>

      {/* Top backlinks + Link growth chart */}
      <div style={s.row2}>
        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{isDemo ? 'Top backlinks' : 'Top linking sites'}</span>
            <span style={s.secRight}>{isDemo ? 'by DR' : 'from GSC'}</span>
          </div>
          {loading ? (
            <div style={s.loader}>Loading link data from GSC…</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ ...s.th, paddingLeft: 12 }}>Referring Domain</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>{isDemo ? 'DR' : '#'}</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>Links</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>Type</th>
                </tr>
              </thead>
              <tbody>
                {backlinks.map((bl, i) => (
                  <tr key={i}>
                    <td style={{ ...s.td, paddingLeft: 12 }}>{bl.domain}</td>
                    <td style={{ ...s.td, textAlign: 'center' }}>
                      {bl.dr !== '—' ? (
                        <span style={{
                          background: '#22c55e', color: '#fff', fontWeight: 700,
                          fontSize: 11, padding: '2px 8px', borderRadius: 4,
                        }}>{bl.dr}</span>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: 11 }}>{i + 1}</span>
                      )}
                    </td>
                    <td style={{ ...s.td, textAlign: 'center' }}>{bl.links}</td>
                    <td style={{ ...s.td, textAlign: 'center', color: bl.type === 'Dofollow' ? '#22c55e' : '#64748b' }}>{bl.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={s.card}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>
            {isDemo ? 'Link growth by month' : 'Clicks & impressions by month'}
          </div>
          <div style={{ height: 280 }}>
            <LinkChart chartData={chartData} />
          </div>
        </div>
      </div>

      {/* Top pages, Source distribution, Lost backlinks */}
      <div style={s.row3}>
        <div style={s.card}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>
            {isDemo ? 'Top pages by backlinks' : 'Top pages by clicks'}
          </div>
          {loading ? (
            <div style={s.loader}>Loading…</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {topPages.map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span style={{ color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{p.path}</span>
                  <span style={{ fontWeight: 600, color: '#64748b' }}>{p.links} {isDemo ? 'links' : 'clicks'}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={s.card}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>
            {isDemo ? 'Anchor text distribution' : 'Traffic source distribution'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {sources.map((a, i) => {
              const maxPct = sources[0]?.pct || 1
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, color: '#94a3b8', width: 120, flexShrink: 0 }}>{a.label}</span>
                  <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 4, height: 12, overflow: 'hidden' }}>
                    <div style={{ width: `${(a.pct / maxPct) * 100}%`, height: '100%', background: a.color, borderRadius: 4 }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, width: 30, textAlign: 'right' }}>{a.pct}%</span>
                </div>
              )
            })}
          </div>
        </div>

        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Lost backlinks</span>
            <span style={s.secRight}>last 30d</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {DEMO_LOST.map((l, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '12px 16px',
                borderLeft: `3px solid ${l.color}`,
              }}>
                <span style={{ fontSize: 13 }}>{l.label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: l.color }}>{l.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
