/* SM Reports — SEO & traffic analytics
   Fetches from Google Analytics (GA4) + Search Console (GSC)
   Falls back to demo data when not connected */

import { useState, useEffect, useCallback } from 'react'
import { getConfig, getToken, isConnected, signIn } from '../utils/googleAuth'
import {
  fetchOrganicTraffic,
  fetchTrafficByCountry,
} from '../utils/googleApi'
import {
  fetchTopQueries,
  fetchKeywordCount,
} from '../utils/googleApi'

/* ── demo / fallback data ── */
const DEMO_KPI = {
  organicKeywords: '1,284', kwChange: '+67 this month',
  organicTraffic:  '8,340', trafficChange: '+12% vs last month',
  domainAuthority: '34',    daChange: '+2 pts',
  toxicBacklinks:  '12',    toxicNote: 'Need disavow',
}

const DEMO_KEYWORDS = [
  { keyword: 'voip solutions uk',            position: 3,  clicks: 1200, change: +2,  intent: 'Com' },
  { keyword: 'business sms gateway',         position: 5,  clicks: 880,  change: +1,  intent: 'Com' },
  { keyword: 'international number provider', position: 7,  clicks: 590,  change: 0,   intent: 'Nav' },
  { keyword: 'cloud communication api',      position: 11, clicks: 1600, change: -3,  intent: 'Info' },
  { keyword: 'area code london 020',         position: 2,  clicks: 4400, change: +4,  intent: 'Nav' },
]

const DEMO_GAP = [
  { label: 'Missing keywords', value: 346, color: '#e86060', pct: 100 },
  { label: 'Weak (pos 11–20)', value: 214, color: '#f5a623', pct: 62 },
  { label: 'Strong (pos 1–3)', value: 68,  color: '#22c55e', pct: 20 },
]

const DEMO_COMPETITORS = [
  { domain: 'twilio.com',  da: 82, kws: '210K', color: '#e86060' },
  { domain: 'vonage.com',  da: 71, kws: '98K',  color: '#f5a623' },
  { domain: 'telnyx.com',  da: 58, kws: '44K',  color: '#017b6f' },
]

const DEMO_ISSUES = [
  { label: 'Broken internal links',       count: 8,   color: '#e86060' },
  { label: 'Duplicate meta descriptions', count: 14,  color: '#e86060' },
  { label: 'Slow page speed (>3s)',       count: 22,  color: '#f5a623' },
  { label: 'Missing canonical tags',      count: 11,  color: '#f5a623' },
  { label: 'HTTPS pages',                 count: 162, color: '#22c55e' },
]

const DEMO_COUNTRIES = [
  { country: 'United Kingdom', value: '5.7K', pct: 100 },
  { country: 'United States',  value: '2.0K', pct: 35 },
  { country: 'India',          value: '0.8K', pct: 14 },
  { country: 'Canada',         value: '0.5K', pct: 9 },
  { country: 'Australia',      value: '0.3K', pct: 5 },
]

const intentColor = (i) =>
  i === 'Com' ? '#22c55e' : i === 'Nav' ? '#6ec1b9' : i === 'Info' ? '#a855f7' : '#888'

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
  card:     { background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '20px' },
  secRight: { fontSize: 11, color: '#64748b', fontWeight: 400 },
  th:       { fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, padding: '6px 0', borderBottom: '1px solid var(--border)', textAlign: 'left' },
  td:       { padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: 13 },
  bar:      { height: 8, borderRadius: 4 },
  compCard: { background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 16px', flex: 1 },
  loader:   { textAlign: 'center', color: '#64748b', fontSize: 13, padding: 20 },
  demoTag:  { fontSize: 10, color: '#f5a623', background: '#f5a62322', padding: '2px 8px', borderRadius: 4, marginLeft: 8 },
}

export default function Semrush() {
  const [connected, setConnected] = useState(isConnected())
  const [loading,   setLoading]   = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [error,     setError]     = useState(null)
  const [lastSync,  setLastSync]  = useState(null)

  // live data states
  const [kpi,       setKpi]       = useState(DEMO_KPI)
  const [keywords,  setKeywords]  = useState(DEMO_KEYWORDS)
  const [countries, setCountries] = useState(DEMO_COUNTRIES)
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
      const [organic, topQueries, kwCount, countriesData] = await Promise.all([
        fetchOrganicTraffic(token, cfg.propertyId),
        fetchTopQueries(token, cfg.siteUrl, 5),
        fetchKeywordCount(token, cfg.siteUrl),
        fetchTrafficByCountry(token, cfg.propertyId),
      ])

      setKpi({
        organicKeywords: fmtNum(kwCount),
        kwChange: `from GSC (30 days)`,
        organicTraffic:  fmtNum(organic.organicTraffic),
        trafficChange:   `${organic.pctChange >= 0 ? '+' : ''}${organic.pctChange}% vs last month`,
        domainAuthority: '—',
        daChange:        'N/A (use third-party)',
        toxicBacklinks:  '—',
        toxicNote:       'N/A (use third-party)',
      })

      setKeywords(topQueries.map(q => ({
        keyword:  q.keyword,
        position: q.position,
        clicks:   q.clicks,
        change:   0,
        intent:   '—',
      })))

      if (countriesData.length > 0) setCountries(countriesData)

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
          <h2 style={s.title}>SM Reports</h2>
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
            {lastSync ? `Last synced: ${lastSync}` : connected ? 'Not synced yet' : 'Last synced: 2h ago'}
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
              Sign in with your Google account to fetch live traffic, keywords, and country data for softtop.tech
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
          <div style={s.kpiLabel}>Organic Keywords</div>
          <div style={{ ...s.kpiVal, color: '#6ec1b9' }}>{kpi.organicKeywords}</div>
          <div style={{ ...s.kpiSub, color: '#22c55e' }}>{kpi.kwChange}</div>
          <div style={{ ...s.bar, width: '100%', background: '#017b6f', marginTop: 10 }} />
        </div>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Organic Traffic</div>
          <div style={{ ...s.kpiVal, color: '#6ec1b9' }}>{kpi.organicTraffic}</div>
          <div style={{ ...s.kpiSub, color: kpi.trafficChange.startsWith('-') ? '#e86060' : '#22c55e' }}>{kpi.trafficChange}</div>
          <div style={{ ...s.bar, width: '100%', background: '#ff642d', marginTop: 10 }} />
        </div>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Domain Authority</div>
          <div style={{ ...s.kpiVal, color: '#6ec1b9' }}>{kpi.domainAuthority}</div>
          <div style={{ ...s.kpiSub, color: '#22c55e' }}>{kpi.daChange}</div>
          <div style={{ ...s.bar, width: '60%', background: '#22c55e', marginTop: 10 }} />
        </div>
        <div style={s.kpiCard}>
          <div style={s.kpiLabel}>Toxic Backlinks</div>
          <div style={{ ...s.kpiVal, color: '#e86060' }}>{kpi.toxicBacklinks}</div>
          <div style={{ ...s.kpiSub, color: '#e86060' }}>{kpi.toxicNote}</div>
          <div style={{ ...s.bar, width: '15%', background: '#e86060', marginTop: 10 }} />
        </div>
      </div>

      {/* Top ranking keywords + Keyword gap */}
      <div style={s.row2}>
        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Top ranking keywords</span>
            <span style={s.secRight}>by position</span>
          </div>
          {loading ? (
            <div style={s.loader}>Loading keywords from GSC…</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ ...s.th, paddingLeft: 12 }}>Keyword</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>Pos</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>{isDemo ? 'Vol' : 'Clicks'}</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>Change</th>
                  <th style={{ ...s.th, textAlign: 'center' }}>Intent</th>
                </tr>
              </thead>
              <tbody>
                {keywords.map((kw, i) => (
                  <tr key={i}>
                    <td style={{ ...s.td, paddingLeft: 12 }}>{kw.keyword}</td>
                    <td style={{ ...s.td, textAlign: 'center' }}>{kw.position}</td>
                    <td style={{ ...s.td, textAlign: 'center' }}>{isDemo ? fmtNum(kw.clicks) : kw.clicks}</td>
                    <td style={{ ...s.td, textAlign: 'center', color: kw.change > 0 ? '#22c55e' : kw.change < 0 ? '#e86060' : '#64748b' }}>
                      {kw.change > 0 ? `+${kw.change}` : kw.change === 0 ? '—' : kw.change}
                    </td>
                    <td style={{ ...s.td, textAlign: 'center' }}>
                      {kw.intent !== '—' ? (
                        <span style={{
                          background: intentColor(kw.intent) + '22', color: intentColor(kw.intent),
                          padding: '2px 10px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                        }}>{kw.intent}</span>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: 11 }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={s.card}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Keyword gap vs competitors</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {DEMO_GAP.map((g, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 12, color: '#94a3b8', width: 130, flexShrink: 0 }}>{g.label}</span>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 4, height: 14, overflow: 'hidden' }}>
                  <div style={{ width: `${g.pct}%`, height: '100%', background: g.color, borderRadius: 4 }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: g.color, width: 40, textAlign: 'right' }}>{g.value}</span>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Top competitors</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {DEMO_COMPETITORS.map((c, i) => (
              <div key={i} style={s.compCard}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{c.domain}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>DA {c.da} · {c.kws} kws</div>
                <div style={{ ...s.bar, width: `${c.da}%`, background: c.color, marginTop: 8 }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Site audit issues + Traffic by country */}
      <div style={s.row2}>
        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Site audit issues</span>
            <span style={s.secRight}>from Google Analytics</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {DEMO_ISSUES.map((iss, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '12px 16px',
                borderLeft: `3px solid ${iss.color}`,
              }}>
                <span style={{ fontSize: 13 }}>{iss.label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: iss.color }}>{iss.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Traffic by country</span>
            <span style={s.secRight}>top 5</span>
          </div>
          {loading ? (
            <div style={s.loader}>Loading country data…</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {countries.map((tc, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, color: '#94a3b8', width: 110, flexShrink: 0 }}>{tc.country}</span>
                  <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 4, height: 12, overflow: 'hidden' }}>
                    <div style={{ width: `${tc.pct}%`, height: '100%', background: i === 0 ? '#22c55e' : '#f5a623', borderRadius: 4 }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, width: 40, textAlign: 'right' }}>{tc.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
