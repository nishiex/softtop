import { useState, useMemo } from 'react'

const FILTERS = ['all', 'critical', 'warning', 'info']

export default function Issues({ allPages, onRowClick }) {
  const [filter, setFilter]     = useState('all')
  const [expanded, setExpanded] = useState(null)

  const issues = useMemo(() => [
    {
      severity: 'critical',
      title: 'Missing Meta Descriptions',
      description: 'These pages lack proper meta descriptions which hurts click-through rate and search visibility.',
      pages: allPages.slice(0, 5),
    },
    {
      severity: 'critical',
      title: 'Broken Internal Links',
      description: 'Links pointing to non-existent or redirected pages reduce crawlability and user experience.',
      pages: allPages.slice(5, 10),
    },
    {
      severity: 'warning',
      title: 'Slow Page Load (>3s)',
      description: 'Pages with load time above the recommended threshold hurt Core Web Vitals scores.',
      pages: allPages.slice(10, 15),
    },
    {
      severity: 'warning',
      title: 'Missing Image Alt Text',
      description: 'Images without alt attributes reduce accessibility and SEO ranking signals.',
      pages: allPages.slice(15, 20),
    },
    {
      severity: 'info',
      title: 'No Schema Markup',
      description: 'Structured data not implemented — missing rich snippet opportunities in search results.',
      pages: allPages.slice(20, 25),
    },
  ], [allPages])

  const filtered = filter === 'all' ? issues : issues.filter(i => i.severity === filter)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h2>Issues</h2>

      <div className="pill-group">
        {FILTERS.map(f => (
          <div
            key={f}
            className={`pill${filter === f ? ' active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All Issues' : f.charAt(0).toUpperCase() + f.slice(1)}
          </div>
        ))}
      </div>

      <div className="issue-cards">
        {filtered.map(issue => (
          <div
            key={issue.title}
            className="issue-card"
            onClick={() => setExpanded(prev => (prev === issue.title ? null : issue.title))}
          >
            <div className="issue-header">
              <div className={`issue-severity ${issue.severity}`}>
                {issue.severity.toUpperCase()}
              </div>
              <div className="issue-title">{issue.title}</div>
            </div>
            <div className="issue-desc">{issue.description}</div>
            <div className="issue-count">{issue.pages.length} affected pages</div>

            {expanded === issue.title && (
              <div className="issue-expanded">
                {issue.pages.length === 0 ? (
                  <div style={{ color: '#555', fontSize: 12 }}>No data yet — connect your site first.</div>
                ) : (
                  issue.pages.map(page => (
                    <div
                      key={page.url}
                      className="issue-url"
                      onClick={e => { e.stopPropagation(); onRowClick(page) }}
                    >
                      {page.url}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
