import { useState, useMemo } from 'react'
import { exportCSV } from '../utils/helpers'
import Pagination from '../components/Pagination'

const ROWS_PER_PAGE = 25

function inferIndexability(page) {
  const url = page.url.toLowerCase()
  // Common patterns for non-indexed pages
  if (url.includes('?') || url.includes('#'))           return { status: 'noindex', reason: 'Query string in URL' }
  if (url.includes('/tag/') || url.includes('/tags/'))  return { status: 'noindex', reason: 'Tag archive' }
  if (url.includes('/author/'))                         return { status: 'noindex', reason: 'Author archive' }
  if (url.includes('/page/'))                           return { status: 'noindex', reason: 'Paginated archive' }
  if (url.includes('/feed') || url.includes('/rss'))    return { status: 'noindex', reason: 'Feed URL' }
  if (url.includes('/wp-') || url.includes('/admin'))   return { status: 'noindex', reason: 'WP system URL' }
  if (page.freshness === 'Stale' && page.seoScore < 55) return { status: 'warning', reason: 'Stale content, low SEO score' }
  if (page.seoScore < 45)                               return { status: 'warning', reason: 'Very low SEO score' }
  return { status: 'indexed', reason: 'Likely indexed' }
}

export default function IndexStatus({ allPages, onRowClick }) {
  const [page,   setPage]   = useState(1)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  const enriched = useMemo(
    () => allPages.map(p => ({ ...p, ...inferIndexability(p) })),
    [allPages]
  )

  const indexed  = enriched.filter(p => p.status === 'indexed').length
  const noindex  = enriched.filter(p => p.status === 'noindex').length
  const warning  = enriched.filter(p => p.status === 'warning').length

  const filtered = useMemo(() => {
    let rows = enriched
    if (filter !== 'all') rows = rows.filter(p => p.status === filter)
    if (search) {
      const q = search.toLowerCase()
      rows = rows.filter(p => p.url.toLowerCase().includes(q) || p.title.toLowerCase().includes(q))
    }
    return rows
  }, [enriched, filter, search])

  const totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE)
  const pageData   = filtered.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h2>Index Status</h2>
      <p style={{ color: '#666', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
        Estimated indexability of your pages based on URL patterns and SEO signals.
        For definitive index status, connect Google Search Console.
      </p>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {[
          { key: 'indexed', label: 'Likely Indexed',  count: indexed, color: '#6ec1b9' },
          { key: 'warning', label: 'May Have Issues', count: warning, color: '#e5a85a' },
          { key: 'noindex', label: 'Likely NoIndex',  count: noindex, color: '#e86060' },
          { key: 'all',     label: 'All Pages',       count: enriched.length, color: '#8bafc4' },
        ].map(s => (
          <div key={s.key} onClick={() => { setFilter(s.key); setPage(1) }} style={{
            cursor: 'pointer', padding: '8px 16px', borderRadius: 8,
            background: filter === s.key ? 'rgba(1,123,111,0.12)' : 'var(--card-bg)',
            border: `1px solid ${filter === s.key ? s.color : 'var(--border)'}`,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.count}</span>
            <span style={{ fontSize: 12, color: '#888' }}>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="toolbar">
        <button className="toolbar-btn"
          onClick={() => exportCSV(filtered.map(p => ({
            url: p.url, title: p.title, type: p.type,
            index_status: p.status, reason: p.reason,
            seo_score: p.seoScore, freshness: p.freshness,
            last_crawled: p.lastModified || '',
          })), `index-status-${new Date().toISOString().split('T')[0]}.csv`)}>
          Export CSV
        </button>
        <button className="toolbar-btn" onClick={() => { setSearch(''); setFilter('all'); setPage(1) }}>Reset</button>
        <span style={{ fontSize: 12, color: '#666', marginLeft: 'auto' }}>{filtered.length} pages</span>
      </div>

      <input
        type="text"
        className="search-box"
        placeholder="Search by URL or title…"
        value={search}
        onChange={e => { setSearch(e.target.value); setPage(1) }}
      />

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>URL</th>
              <th>Title</th>
              <th>Index Status</th>
              <th>Reason</th>
              <th>SEO Score</th>
              <th>Freshness</th>
              <th>Last Crawled</th>
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: '#555', padding: 32 }}>
                  {allPages.length === 0 ? 'No data — connect your WordPress site first.' : 'No results.'}
                </td>
              </tr>
            ) : pageData.map(p => (
              <tr key={p.id ?? p.url} onClick={() => onRowClick(p)} style={{ cursor: 'pointer' }}>
                <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.url}
                </td>
                <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.title}
                </td>
                <td>
                  <span style={{
                    fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                    background: p.status === 'indexed' ? 'rgba(110,193,185,0.15)'
                              : p.status === 'warning' ? 'rgba(229,168,90,0.15)'
                              : 'rgba(232,96,96,0.15)',
                    color:     p.status === 'indexed' ? '#6ec1b9'
                             : p.status === 'warning' ? '#e5a85a'
                             : '#e86060',
                  }}>
                    {p.status === 'indexed' ? 'Indexed' : p.status === 'warning' ? 'Warning' : 'NoIndex'}
                  </span>
                </td>
                <td style={{ fontSize: 12, color: '#777' }}>{p.reason}</td>
                <td style={{ color: p.seoScore >= 80 ? '#6ec1b9' : p.seoScore >= 65 ? '#e5a85a' : '#e86060', fontWeight: 600 }}>
                  {p.seoScore}
                </td>
                <td>
                  <span className={`freshness-${p.freshness.toLowerCase()}`}>{p.freshness}</span>
                </td>
                <td style={{ fontSize: 12, color: '#777' }}>
                  {p.lastModified || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
