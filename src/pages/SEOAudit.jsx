import { useState, useMemo } from 'react'

const METRICS = [
  { key: 'titleTags',      label: 'Title Tags' },
  { key: 'metaDesc',       label: 'Meta Descriptions' },
  { key: 'h1Tags',         label: 'H1 Tags' },
  { key: 'imageAlt',       label: 'Image Alt Text' },
  { key: 'internalLinks',  label: 'Internal Links' },
  { key: 'pageSpeed',      label: 'Page Speed' },
  { key: 'mobileFriendly', label: 'Mobile Friendly' },
  { key: 'schemaMarkup',   label: 'Schema Markup' },
]

const DEMO_METRICS = {
  titleTags: 59, metaDesc: 90, h1Tags: 66, imageAlt: 93,
  internalLinks: 61, pageSpeed: 79, mobileFriendly: 87, schemaMarkup: 81,
}

const DEMO_VITALS = [
  { label: 'LCP', value: '1.2s',  pct: 95, good: true },
  { label: 'CLS', value: '0.18',  pct: 60, good: false },
  { label: 'FID', value: '62ms',  pct: 90, good: true },
  { label: 'INP', value: '88ms',  pct: 88, good: true },
]

const scoreColor = (s) => s >= 80 ? '#017b6f' : s >= 65 ? '#d97706' : '#dc2626'

function CircleGauge({ score }) {
  const r = 40
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  const color = scoreColor(score)
  return (
    <svg width="108" height="108" viewBox="0 0 108 108">
      <circle cx="54" cy="54" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
      <circle
        cx="54" cy="54" r={r} fill="none"
        stroke={color} strokeWidth="9"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 54 54)"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
      <text x="54" y="50" textAnchor="middle" fontSize="20" fontWeight="800" fill={color}>{score}</text>
      <text x="54" y="64" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--text-muted)" letterSpacing="1">SCORE</text>
    </svg>
  )
}

export default function SEOAudit({ allPages, onRowClick }) {
  const [running,  setRunning]  = useState(false)
  const [progress, setProgress] = useState(0)
  const [metrics,  setMetrics]  = useState(DEMO_METRICS)
  const [lastRun,  setLastRun]  = useState(null)

  const overallScore = useMemo(
    () => Math.round(Object.values(metrics).reduce((a, b) => a + b, 0) / METRICS.length),
    [metrics]
  )

  const critical = useMemo(() => allPages.filter(p => p.seoScore < 60).length, [allPages])
  const warnings = useMemo(() => allPages.filter(p => p.seoScore >= 60 && p.seoScore < 75).length, [allPages])
  const passed   = useMemo(() => allPages.filter(p => p.seoScore >= 75).length, [allPages])

  const topIssues = useMemo(() => {
    const stale = allPages.filter(p => p.freshness === 'Stale').length
    return [
      { label: 'Missing title tags',     count: 8,           unit: 'pages', color: '#dc2626' },
      { label: 'Broken internal links',  count: 7,           unit: 'links', color: '#dc2626' },
      { label: 'Missing H1 tags',        count: 5,           unit: 'pages', color: '#d97706' },
      { label: 'Images without alt text', count: stale || 11, unit: 'images', color: '#d97706' },
    ]
  }, [allPages])

  const runAudit = () => {
    setRunning(true)
    setProgress(0)
    let p = 0
    const interval = setInterval(() => {
      p += Math.random() * 20
      if (p >= 100) {
        p = 100
        clearInterval(interval)
        setTimeout(() => {
          const newMetrics = {}
          METRICS.forEach(m => { newMetrics[m.key] = Math.floor(Math.random() * 40) + 55 })
          setMetrics(newMetrics)
          setLastRun(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
          setRunning(false)
        }, 300)
      }
      setProgress(Math.min(Math.floor(p), 100))
    }, 200)
  }

  return (
    <div className="seo-audit-page">

      {/* ── Header ── */}
      <div className="seo-audit-header">
        <div>
          <h2 className="seo-audit-title">SEO Audit</h2>
          <div className="seo-audit-sub">
            softtop.tech &nbsp;·&nbsp;
            {lastRun ? `Last run: Today, ${lastRun}` : 'No audit run yet — click Re-run Audit'}
          </div>
        </div>
        <button className="run-audit-btn" onClick={runAudit} disabled={running}>
          {running ? `Auditing… ${progress}%` : 'Re-run Audit'}
        </button>
      </div>

      {/* ── Progress bar ── */}
      {running && (
        <div className="seo-progress-wrap">
          <div className="seo-progress-bar">
            <div className="seo-progress-fill" style={{ width: progress + '%' }} />
          </div>
        </div>
      )}

      {/* ── Overall Site Health ── */}
      <div className="dash-card seo-health-card">
        <CircleGauge score={overallScore} />
        <div className="seo-health-info">
          <div className="seo-health-label">Overall Site Health</div>
          <div className="seo-health-badges">
            <span className="seo-badge seo-badge-crit">{critical} Critical</span>
            <span className="seo-badge seo-badge-warn">{warnings} Warnings</span>
            <span className="seo-badge seo-badge-pass">{passed} Passed</span>
          </div>
        </div>
      </div>

      {/* ── Metric cards 4×2 ── */}
      <div className="seo-metric-grid">
        {METRICS.map(m => {
          const sc = metrics[m.key]
          return (
            <div key={m.key} className="seo-metric-card">
              <div className="seo-metric-label">{m.label.toUpperCase()}</div>
              <div className="seo-metric-score" style={{ color: scoreColor(sc) }}>{sc}</div>
              <div className="seo-metric-bar-track">
                <div className="seo-metric-bar-fill" style={{ width: `${sc}%`, background: scoreColor(sc) }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Bottom: Top Issues + Core Web Vitals ── */}
      <div className="seo-bottom-row">
        <div className="dash-card">
          <div className="dash-card-header" style={{ marginBottom: 14 }}>
            <div className="dash-card-title">Top Issues</div>
          </div>
          <div className="seo-issues-list">
            {topIssues.map((iss, i) => (
              <div key={i} className="seo-issue-row" style={{ borderLeftColor: iss.color }}>
                <span className="seo-issue-label">{iss.label}</span>
                <span className="seo-issue-count" style={{ color: iss.color }}>{iss.count} {iss.unit}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header" style={{ marginBottom: 14 }}>
            <div className="dash-card-title">Core Web Vitals</div>
          </div>
          <div className="seo-vitals-list">
            {DEMO_VITALS.map((v, i) => (
              <div key={i} className="seo-vital-row">
                <span className="seo-vital-label">{v.label}</span>
                <span className="seo-vital-value" style={{ color: v.good ? '#017b6f' : '#d97706' }}>{v.value}</span>
                <div className="seo-vital-track">
                  <div className="seo-vital-fill" style={{ width: `${v.pct}%`, background: v.good ? '#017b6f' : '#d97706' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  )
}
