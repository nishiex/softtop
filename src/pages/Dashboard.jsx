import { useEffect, useRef, useMemo } from 'react'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

const TICK   = '#96a2ae'
const GRID   = 'rgba(0,0,0,0.05)'

const scoreColor = (s) => s >= 80 ? '#017b6f' : s >= 65 ? '#d97706' : '#dc2626'

export default function Dashboard({ allPages, onNavigate }) {
  const trendGroupRef = useRef(null)
  const freshnessRef  = useRef(null)
  const seoDonutRef   = useRef(null)
  const updatesRef    = useRef(null)
  const sparkRef      = useRef(null)
  const charts        = useRef({})

  const blogCount    = allPages.filter(p => p.type === 'blog').length
  const landingCount = allPages.filter(p => p.type === 'landing').length
  const totalCount   = allPages.length
  const avgScore     = totalCount
    ? Math.round(allPages.reduce((s, p) => s + p.seoScore, 0) / totalCount)
    : 0
  const staleCount   = allPages.filter(p => p.freshness === 'Stale').length
  const freshCount   = allPages.filter(p => p.freshness === 'Fresh').length
  const freshPct     = totalCount ? Math.round((freshCount / totalCount) * 100) : 0

  const scoreDistrib = useMemo(() => [
    { label: 'Excellent', range: '90–100', count: allPages.filter(p => p.seoScore >= 90).length,                            color: '#017b6f' },
    { label: 'Good',      range: '75–89',  count: allPages.filter(p => p.seoScore >= 75 && p.seoScore < 90).length,         color: '#6ec1b9' },
    { label: 'Fair',      range: '60–74',  count: allPages.filter(p => p.seoScore >= 60 && p.seoScore < 75).length,         color: '#d97706' },
    { label: 'Poor',      range: '< 60',   count: allPages.filter(p => p.seoScore < 60).length,                             color: '#dc2626' },
  ], [allPages])

  const topPerformance = useMemo(() =>
    [...allPages].sort((a, b) => b.seoScore - a.seoScore).slice(0, 5),
    [allPages]
  )

  const monthData = useMemo(() => {
    const today = new Date()
    const labels = [], blogs = [], landings = [], totals = []
    for (let i = 5; i >= 0; i--) {
      const d    = new Date(today.getFullYear(), today.getMonth() - i, 1)
      const mStr = d.toISOString().slice(0, 7)
      labels.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }))
      blogs.push(allPages.filter(p => p.type === 'blog'    && p.lastModified?.startsWith(mStr)).length)
      landings.push(allPages.filter(p => p.type === 'landing' && p.lastModified?.startsWith(mStr)).length)
      totals.push(allPages.filter(p => p.lastModified?.startsWith(mStr)).length)
    }
    return { labels, blogs, landings, totals }
  }, [allPages])

  useEffect(() => {
    Object.values(charts.current).forEach(c => c.destroy())
    charts.current = {}
    if (!allPages.length) return

    // 1. Grouped bar — Blog vs Landing by month
    if (trendGroupRef.current) {
      charts.current.trendGroup = new Chart(trendGroupRef.current, {
        type: 'bar',
        data: {
          labels: monthData.labels,
          datasets: [
            {
              label: 'Blog Posts',
              data: monthData.blogs,
              backgroundColor: 'rgba(1,123,111,0.8)',
              hoverBackgroundColor: '#017b6f',
              borderRadius: 6,
              borderSkipped: false,
              barPercentage: 0.55,
              categoryPercentage: 0.72,
            },
            {
              label: 'Landing Pages',
              data: monthData.landings,
              backgroundColor: 'rgba(110,193,185,0.7)',
              hoverBackgroundColor: '#6ec1b9',
              borderRadius: 6,
              borderSkipped: false,
              barPercentage: 0.55,
              categoryPercentage: 0.72,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: TICK, font: { size: 11 }, boxWidth: 10, padding: 14, usePointStyle: true },
            },
          },
          scales: {
            x: { ticks: { color: TICK, font: { size: 11 } }, grid: { display: false }, border: { display: false } },
            y: { ticks: { color: TICK, font: { size: 11 }, stepSize: 1 }, grid: { color: GRID }, border: { display: false }, beginAtZero: true },
          },
        },
      })
    }

    // 2. Freshness doughnut (inside combo card)
    if (freshnessRef.current) {
      const fc = [
        allPages.filter(p => p.freshness === 'Fresh').length,
        allPages.filter(p => p.freshness === 'Aging').length,
        allPages.filter(p => p.freshness === 'Stale').length,
      ]
      charts.current.freshness = new Chart(freshnessRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Fresh', 'Aging', 'Stale'],
          datasets: [{
            data: fc,
            backgroundColor: ['#017b6f', '#d97706', '#dc2626'],
            borderColor: '#fff',
            borderWidth: 3,
            hoverOffset: 5,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '70%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: TICK, font: { size: 10 }, boxWidth: 8, padding: 10, usePointStyle: true },
            },
          },
        },
      })
    }

    // 3. SEO score breakdown doughnut (side card)
    if (seoDonutRef.current) {
      charts.current.seoDonut = new Chart(seoDonutRef.current, {
        type: 'doughnut',
        data: {
          labels: scoreDistrib.map(s => s.label),
          datasets: [{
            data: scoreDistrib.map(s => s.count),
            backgroundColor: scoreDistrib.map(s => s.color),
            borderColor: '#fff',
            borderWidth: 3,
            hoverOffset: 5,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: TICK, font: { size: 10 }, boxWidth: 8, padding: 10, usePointStyle: true },
            },
          },
        },
      })
    }

    // 4. Updates by month — line
    if (updatesRef.current) {
      charts.current.updates = new Chart(updatesRef.current, {
        type: 'line',
        data: {
          labels: monthData.labels,
          datasets: [{
            label: 'Pages Updated',
            data: monthData.totals,
            borderColor: '#d97706',
            backgroundColor: (ctx) => {
              const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 180)
              g.addColorStop(0, 'rgba(217,119,6,0.18)')
              g.addColorStop(1, 'rgba(217,119,6,0.0)')
              return g
            },
            tension: 0.45,
            fill: true,
            pointBackgroundColor: '#fff',
            pointBorderColor: '#d97706',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: TICK, font: { size: 11 } }, grid: { display: false }, border: { display: false } },
            y: { ticks: { color: TICK, font: { size: 11 } }, grid: { color: GRID }, border: { display: false }, beginAtZero: true },
          },
        },
      })
    }

    // 5. Sparkline (highlight card)
    if (sparkRef.current) {
      charts.current.spark = new Chart(sparkRef.current, {
        type: 'line',
        data: {
          labels: monthData.labels,
          datasets: [{
            data: monthData.totals,
            borderColor: 'rgba(255,255,255,0.8)',
            backgroundColor: 'rgba(255,255,255,0.1)',
            tension: 0.5,
            fill: true,
            pointRadius: 0,
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
        },
      })
    }

    return () => { Object.values(charts.current).forEach(c => c.destroy()) }
  }, [allPages, monthData, scoreDistrib])

  return (
    <div className="dash-root">

      {/* ── Page Header ── */}
      <div className="dash-header">
        <div>
          <h1 className="dash-title">Dashboard</h1>
          <p className="dash-subtitle">Site overview — softtop.tech</p>
        </div>
        <div className="dash-header-meta">
          <span className="dash-live-dot" />
          <span className="dash-live-label">Live data</span>
        </div>
      </div>

      {/* ── Row 1: KPI stat cards ── */}
      <div className="kpi-row">
        <StatCard
          icon={<BlogIcon />}
          iconBg="rgba(1,123,111,0.1)"
          iconColor="#017b6f"
          value={blogCount}
          label="Blog Pages"
          sub="Published posts"
          onClick={() => onNavigate('all-blogs')}
        />
        <StatCard
          icon={<PagesIcon />}
          iconBg="rgba(14,165,233,0.1)"
          iconColor="#0ea5e9"
          value={landingCount}
          label="Landing Pages"
          sub="Product & solution pages"
          onClick={() => onNavigate('all-pages')}
        />
        <StatCard
          icon={<SeoIcon />}
          iconBg="rgba(217,119,6,0.1)"
          iconColor="#d97706"
          value={avgScore}
          label="Avg. SEO Score"
          sub="Across all pages"
          valueColor={scoreColor(avgScore)}
          onClick={() => onNavigate('seo-audit')}
        />
        <StatCard
          icon={<StaleIcon />}
          iconBg="rgba(220,38,38,0.1)"
          iconColor="#dc2626"
          value={staleCount}
          label="Stale Pages"
          sub="Need updating"
          valueColor="#dc2626"
          onClick={() => onNavigate('issues')}
        />
      </div>

      {/* ── Row 2: Combo trend card + SEO doughnut card ── */}
      <div className="dash-row2">

        {/* Wide combo card: bar chart + freshness doughnut */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <div className="dash-card-title">Blog vs Landing Pages Trend</div>
              <div className="dash-card-subtitle">Monthly update activity</div>
            </div>
            <div className="dash-card-filter">
              Show by months
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          </div>

          {allPages.length === 0 ? <EmptyState /> : (
            <div className="combo-card-inner">
              <div className="chart-wrap-tall">
                <canvas ref={trendGroupRef} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 10, textAlign: 'center' }}>
                  Content Freshness
                </div>
                <div className="donut-center-wrap">
                  <div className="chart-wrap-donut">
                    <canvas ref={freshnessRef} />
                  </div>
                  <div className="donut-stat">
                    <span className="donut-stat-num">{freshPct}%</span>
                    <span className="donut-stat-label">Fresh</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Side SEO score doughnut */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <div className="dash-card-title">Pages by SEO Score</div>
              <div className="dash-card-subtitle">Quality distribution</div>
            </div>
          </div>
          {allPages.length === 0 ? <EmptyState /> : (
            <>
              <div className="donut-center-wrap" style={{ marginBottom: 8 }}>
                <div style={{ position: 'relative', height: 200, width: '100%', minWidth: 0 }}>
                  <canvas ref={seoDonutRef} />
                </div>
                <div className="donut-stat">
                  <span className="donut-stat-num" style={{ color: scoreColor(avgScore) }}>{avgScore}</span>
                  <span className="donut-stat-label">Avg</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Row 3: Updates line + Score list + Highlight card ── */}
      <div className="dash-row3">

        {/* Updates by month — line chart */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <div className="dash-card-title">Updates by Month</div>
              <div className="dash-card-subtitle">Total pages modified</div>
            </div>
            <div className="dash-card-filter">
              Today
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          </div>
          <div className="chart-wrap">
            {allPages.length === 0 ? <EmptyState /> : <canvas ref={updatesRef} />}
          </div>
        </div>

        {/* Pages by SEO score distribution list */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <div className="dash-card-title">Pages by Division</div>
              <div className="dash-card-subtitle">SEO quality buckets</div>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </div>
          <div className="score-dist-list">
            <div className="score-dist-header">
              <span>Division</span>
              <span>Pg.</span>
            </div>
            {scoreDistrib.map(row => (
              <div key={row.label} className="score-dist-row">
                <div className="score-dist-icon" style={{ background: row.color + '18' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={row.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                  </svg>
                </div>
                <div className="score-dist-info">
                  <span className="score-dist-label">{row.label}</span>
                  <span className="score-dist-range">{row.range}</span>
                </div>
                <span className="score-dist-count" style={{ color: row.color }}>{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Highlight card — teal gradient */}
        <div className="highlight-card">
          <div className="highlight-top">
            <div className="highlight-value">{totalCount.toLocaleString()}</div>
            <div className="highlight-label">Total Pages Tracked</div>
            <div className="highlight-sub">softtop.tech content</div>
          </div>
          <div className="highlight-spark">
            <canvas ref={sparkRef} />
          </div>
          <div className="highlight-footer">
            <div className="highlight-stat">
              <span className="highlight-stat-num">{blogCount}</span>
              <span className="highlight-stat-lbl">Blogs</span>
            </div>
            <div className="highlight-divider" />
            <div className="highlight-stat">
              <span className="highlight-stat-num">{landingCount}</span>
              <span className="highlight-stat-lbl">Landing</span>
            </div>
            <div className="highlight-divider" />
            <div className="highlight-stat">
              <span className="highlight-stat-num">{staleCount}</span>
              <span className="highlight-stat-lbl">Stale</span>
            </div>
          </div>
        </div>

      </div>

      {/* ── Top Performance Pages ── */}
      <div className="dash-card">
        <div className="dash-card-header">
          <div>
            <div className="dash-card-title">Top Performance Pages</div>
            <div className="dash-card-subtitle">Ranked by SEO score</div>
          </div>
        </div>
        {allPages.length === 0 ? <EmptyState /> : (
          <div className="top-perf-list">
            {topPerformance.map((p, i) => (
              <div key={p.url} className="top-perf-item">
                <span className="top-perf-rank">{i + 1}</span>
                <div className="top-perf-info">
                  <div className="top-perf-title">{p.title}</div>
                  <div className="top-perf-url">{p.url}</div>
                </div>
                <div className="top-perf-right">
                  <div className="top-perf-bar-track">
                    <div className="top-perf-bar-fill" style={{ width: `${p.seoScore}%`, background: scoreColor(p.seoScore) }} />
                  </div>
                  <span className="top-perf-score" style={{ color: scoreColor(p.seoScore) }}>{p.seoScore}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

/* ── Stat Card ───────────────────────────────────────────────── */
function StatCard({ icon, iconBg, iconColor, value, label, sub, valueColor, onClick }) {
  return (
    <div className="stat-card" onClick={onClick}>
      <div className="stat-card-dots">···</div>
      <div className="stat-card-body">
        <div className="stat-icon-wrap" style={{ background: iconBg }}>
          <span style={{ color: iconColor, display: 'flex' }}>{icon}</span>
        </div>
        <div className="stat-info">
          <div className="stat-value" style={{ color: valueColor || 'var(--text)' }}>{value}</div>
          <div className="stat-label">{label}</div>
          <div className="stat-sub">{sub}</div>
        </div>
      </div>
    </div>
  )
}

function EmptyState() {
  return <div className="empty-msg">Loading pages from your site…</div>
}

/* ── Icons ──────────────────────────────────────────────────── */
function BlogIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  )
}

function PagesIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  )
}

function SeoIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
      <polyline points="17 6 23 6 23 12"/>
    </svg>
  )
}

function StaleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  )
}
