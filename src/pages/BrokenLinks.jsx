import { useMemo, useState } from 'react'
import { exportCSV } from '../utils/helpers'

/* ── Animated broken chain SVG icon ── */
function BrokenChainIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" style={{ animation: 'pulse 2.5s ease-in-out infinite' }}>
      <style>{`@keyframes pulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.7; transform:scale(1.05); } }`}</style>
      {/* Left chain link */}
      <rect x="4" y="20" width="24" height="24" rx="8" stroke="#6ec1b9" strokeWidth="3" fill="none" />
      <rect x="12" y="26" width="8" height="4" rx="2" fill="#6ec1b9" opacity="0.4" />
      {/* Right chain link */}
      <rect x="36" y="20" width="24" height="24" rx="8" stroke="#e86060" strokeWidth="3" fill="none" strokeDasharray="4 3" />
      <rect x="44" y="26" width="8" height="4" rx="2" fill="#e86060" opacity="0.4" />
      {/* Break indicator */}
      <line x1="28" y1="28" x2="36" y2="36" stroke="#e86060" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="28" y1="36" x2="36" y2="28" stroke="#e86060" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/* ── Common issue type badges ── */
const ISSUE_TYPES = [
  { label: '404 Not Found',    color: '#e86060', bg: 'rgba(232,96,96,0.1)' },
  { label: 'Timeout',          color: '#f5a623', bg: 'rgba(245,166,35,0.1)' },
  { label: 'Redirect Loop',    color: '#a855f7', bg: 'rgba(168,85,247,0.1)' },
  { label: 'DNS Failure',      color: '#e86060', bg: 'rgba(232,96,96,0.1)' },
  { label: 'SSL Error',        color: '#f5a623', bg: 'rgba(245,166,35,0.1)' },
]

/* ── Styles ── */
const s = {
  card: {
    background: 'var(--card-bg)', border: '1px solid var(--border)',
    borderRadius: 12, padding: '24px', position: 'relative', overflow: 'hidden',
  },
  glowCard: {
    background: 'var(--card-bg)', borderRadius: 14, padding: '32px',
    position: 'relative', overflow: 'hidden',
    border: '1px solid transparent',
    backgroundClip: 'padding-box',
  },
  glowBorder: {
    position: 'absolute', inset: -1, borderRadius: 14, padding: 1,
    background: 'linear-gradient(135deg, #017b6f, #6ec1b9, #017b6f)',
    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    animation: 'glowRotate 4s linear infinite',
    pointerEvents: 'none',
  },
  stepNum: {
    width: 32, height: 32, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 14, fontWeight: 700, flexShrink: 0,
  },
}

export default function BrokenLinks({ allPages, onRowClick, checking, progress, results, onRunCheck }) {
  const [filter, setFilter] = useState('all')

  const filtered = useMemo(() => {
    if (!results) return []
    if (filter === 'all') return results
    return results.filter(r => r.linkStatus === filter)
  }, [results, filter])

  const okCount      = results?.filter(r => r.linkStatus === 'ok').length       ?? 0
  const brokenCount  = results?.filter(r => r.linkStatus === 'broken').length  ?? 0
  const errorCount   = results?.filter(r => r.linkStatus === 'error').length   ?? 0
  const warningCount = results?.filter(r => r.linkStatus === 'warning').length ?? 0
  const unknownCount = results?.filter(r => r.linkStatus === 'unknown').length ?? 0

  /* ── Pre-check state (no results yet, not currently checking) ── */
  const showPreCheck = !results && !checking

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h2>Broken Links</h2>

      {/* ════════════════════════════════════════════
          PRE-CHECK STATE — rich landing
          ════════════════════════════════════════════ */}
      {showPreCheck && (
        <>
          {/* Hero CTA card with animated glow border */}
          <div style={s.glowCard}>
            <div style={s.glowBorder} />
            <style>{`@keyframes glowRotate { 0% { filter: hue-rotate(0deg); } 100% { filter: hue-rotate(360deg); } }`}</style>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <BrokenChainIcon />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Scan Your Site for Broken Links</div>
                <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.6 }}>
                  Check every page on <strong style={{ color: '#6ec1b9' }}>softtop.tech</strong> for broken URLs,
                  failed responses, and unreachable pages. Fixing broken links improves SEO, user experience, and crawl efficiency.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20 }}>
              <button className="run-audit-btn" onClick={onRunCheck} disabled={!allPages.length}
                style={{ margin: 0, padding: '12px 32px', fontSize: 14 }}>
                Check Links
              </button>
              <div style={{ display: 'flex', gap: 20 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#6ec1b9' }}>{allPages.length}</div>
                  <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Total Pages</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#94a3b8' }}>~{Math.ceil(allPages.length * 0.13 / 60)}m</div>
                  <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Est. Time</div>
                </div>
              </div>
            </div>
          </div>

          {/* How it works — 3 steps */}
          <div style={s.card}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 }}>How it works</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              {[
                { num: '1', title: 'Scan Pages', desc: 'Collects all published pages and blog posts from WordPress', color: '#017b6f' },
                { num: '2', title: 'Check URLs', desc: 'Sends HEAD requests to verify each page is reachable and returns a valid response', color: '#6ec1b9' },
                { num: '3', title: 'Report Issues', desc: 'Flags broken, unreachable, or timed-out links with full details for fixing', color: '#e86060' },
              ].map(step => (
                <div key={step.num} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10 }}>
                  <div style={{ ...s.stepNum, background: step.color + '22', color: step.color, border: `1px solid ${step.color}44` }}>
                    {step.num}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{step.title}</div>
                  <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>{step.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Two-column: Why fix + Common issue types */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Why fix broken links */}
            <div style={s.card}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Why fix broken links?</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { icon: '🔍', title: 'Crawl Budget', desc: 'Googlebot wastes crawl budget on dead URLs instead of indexing your content' },
                  { icon: '📉', title: 'Link Equity Loss', desc: 'Backlinks pointing to broken pages lose all their ranking value' },
                  { icon: '👤', title: 'User Experience', desc: '404 pages frustrate visitors and increase bounce rate' },
                  { icon: '⚡', title: 'Site Authority', desc: 'Too many broken links signal poor maintenance to search engines' },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 18, lineHeight: 1, marginTop: 2 }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{item.title}</div>
                      <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Common issue types */}
            <div style={s.card}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Issues we detect</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {ISSUE_TYPES.map((issue, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: issue.bg, borderRadius: 8, padding: '10px 14px',
                    borderLeft: `3px solid ${issue.color}`,
                  }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{issue.label}</span>
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                      background: issue.bg, color: issue.color, border: `1px solid ${issue.color}33`,
                    }}>Detected</span>
                  </div>
                ))}
              </div>

              {/* Risk indicator */}
              <div style={{
                marginTop: 16, padding: '10px 14px', borderRadius: 8,
                background: 'rgba(245,166,35,0.08)', border: '1px solid rgba(245,166,35,0.2)',
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <span style={{ fontSize: 16 }}>&#9888;</span>
                <span style={{ fontSize: 11, color: '#f5a623', lineHeight: 1.5 }}>
                  <strong>{allPages.length} pages</strong> haven't been checked yet. Run a scan to identify issues.
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ════════════════════════════════════════════
          CHECKING STATE — progress bar
          ════════════════════════════════════════════ */}
      {checking && (
        <div style={s.card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              border: '3px solid var(--border)', borderTop: '3px solid #6ec1b9',
              animation: 'spin 0.8s linear infinite',
            }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Scanning softtop.tech…</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                Checked {Math.round((progress / 100) * allPages.length)} of {allPages.length} pages
              </div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: 28, fontWeight: 700, color: '#6ec1b9' }}>{progress}%</div>
          </div>
          <div className="progress-container" style={{ margin: 0 }}>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: progress + '%' }} />
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          RESULTS STATE
          ════════════════════════════════════════════ */}
      {results && !checking && (
        <>
          {/* Re-check button */}
          <button className="run-audit-btn" onClick={onRunCheck} disabled={checking || !allPages.length}>
            Re-check Links
          </button>

          {/* Summary cards */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[
              { label: 'Reachable', key: 'ok',      count: okCount,        color: '#6ec1b9' },
              { label: 'Broken',    key: 'broken',   count: brokenCount,    color: '#e86060' },
              { label: 'Error',     key: 'error',    count: errorCount,     color: '#f5a623' },
              { label: 'Warning',   key: 'warning',  count: warningCount,   color: '#e5a85a' },
              { label: 'All',       key: 'all',      count: results.length, color: '#aaa' },
            ].map(item => (
              <div key={item.key} onClick={() => setFilter(item.key)} style={{
                cursor: 'pointer', padding: '8px 16px', borderRadius: 8,
                background: filter === item.key ? 'rgba(1,123,111,0.12)' : 'var(--card-bg)',
                border: `1px solid ${filter === item.key ? item.color : 'var(--border)'}`,
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: item.color }}>{item.count}</span>
                <span style={{ fontSize: 12, color: '#888' }}>{item.label}</span>
              </div>
            ))}

            {/* Health bar */}
            <div style={{
              flex: 1, display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 16px', borderRadius: 8,
              background: 'var(--card-bg)', border: '1px solid var(--border)', minWidth: 180,
            }}>
              <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>Link Health</span>
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: 'var(--border)', overflow: 'hidden', display: 'flex' }}>
                <div style={{ width: `${(okCount / results.length) * 100}%`, background: '#6ec1b9', height: '100%' }} />
                <div style={{ width: `${(unknownCount / results.length) * 100}%`, background: '#8bafc4', height: '100%' }} />
                <div style={{ width: `${(errorCount / results.length) * 100}%`, background: '#e86060', height: '100%' }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#6ec1b9' }}>
                {Math.round((okCount / results.length) * 100)}%
              </span>
            </div>

            <button className="toolbar-btn" style={{ marginLeft: 'auto' }}
              onClick={() => exportCSV(filtered.map(r => ({
                url: r.url, title: r.title, status: r.linkStatus, fullUrl: r.fullUrl
              })), `broken-links-${new Date().toISOString().split('T')[0]}.csv`)}>
              Export CSV
            </button>
          </div>

          {/* Results table */}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>URL</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>HTTP</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: '#555', padding: 32 }}>No results</td></tr>
                ) : filtered.map(r => (
                  <tr key={r.url} onClick={() => onRowClick(r)} style={{ cursor: 'pointer' }}>
                    <td style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <a href={r.fullUrl} target="_blank" rel="noreferrer"
                        onClick={e => e.stopPropagation()}
                        style={{ color: '#6ec1b9', textDecoration: 'none' }}>
                        {r.url}
                      </a>
                    </td>
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.title}
                    </td>
                    <td>
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                        background: r.linkStatus === 'ok'      ? 'rgba(110,193,185,0.15)'
                                  : r.linkStatus === 'broken'  ? 'rgba(232,96,96,0.15)'
                                  : r.linkStatus === 'error'   ? 'rgba(245,166,35,0.15)'
                                  : r.linkStatus === 'warning' ? 'rgba(229,168,90,0.15)'
                                  : 'rgba(139,175,196,0.15)',
                        color:     r.linkStatus === 'ok'      ? '#6ec1b9'
                                 : r.linkStatus === 'broken'  ? '#e86060'
                                 : r.linkStatus === 'error'   ? '#f5a623'
                                 : r.linkStatus === 'warning' ? '#e5a85a'
                                 : '#8bafc4',
                      }}>
                        {r.linkStatus === 'ok' ? 'Reachable' : r.linkStatus === 'broken' ? 'Broken' : r.linkStatus === 'error' ? 'Error' : r.linkStatus === 'warning' ? 'Warning' : 'Unknown'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: r.statusCode === 200 ? '#6ec1b9' : r.statusCode === 404 ? '#e86060' : '#64748b', fontWeight: 600 }}>
                      {r.statusCode || '—'}
                    </td>
                    <td><span className={`badge badge-${r.type}`}>{r.type}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
