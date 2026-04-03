import { useState, useMemo } from 'react'
import { exportCSV } from '../utils/helpers'
import Pagination from '../components/Pagination'

const ROWS_PER_PAGE = 25

export default function DraftsPrivate({ draftPages, onRowClick }) {
  const [page,   setPage]   = useState(1)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let rows = draftPages
    if (filter !== 'all') rows = rows.filter(p => p.status === filter)
    if (search) {
      const q = search.toLowerCase()
      rows = rows.filter(p => p.url.toLowerCase().includes(q) || p.title.toLowerCase().includes(q))
    }
    return rows
  }, [draftPages, filter, search])

  const totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE)
  const pageData   = filtered.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE)

  const draftCount   = draftPages.filter(p => p.status === 'draft').length
  const privateCount = draftPages.filter(p => p.status === 'private').length
  const pendingCount = draftPages.filter(p => p.status === 'pending').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h2>Drafts &amp; Private</h2>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <StatPill label="Drafts"  value={draftCount}   color="#e5a85a" onClick={() => { setFilter('draft');   setPage(1) }} active={filter === 'draft'} />
        <StatPill label="Private" value={privateCount} color="#a855f7" onClick={() => { setFilter('private'); setPage(1) }} active={filter === 'private'} />
        <StatPill label="Pending" value={pendingCount} color="#8bafc4" onClick={() => { setFilter('pending'); setPage(1) }} active={filter === 'pending'} />
        <StatPill label="All"     value={draftPages.length} color="#6ec1b9" onClick={() => { setFilter('all'); setPage(1) }} active={filter === 'all'} />
      </div>

      <div className="toolbar">
        <button className="toolbar-btn" onClick={() => exportCSV(filtered, `drafts-${new Date().toISOString().split('T')[0]}.csv`)}>
          Export CSV
        </button>
        <button className="toolbar-btn" onClick={() => { setSearch(''); setFilter('all'); setPage(1) }}>Reset</button>
        <span style={{ fontSize: 12, color: '#666', marginLeft: 'auto' }}>{filtered.length} items</span>
      </div>

      <input
        type="text"
        className="search-box"
        placeholder="Search by title or URL…"
        value={search}
        onChange={e => { setSearch(e.target.value); setPage(1) }}
      />

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>URL</th>
              <th>Status</th>
              <th>Type</th>
              <th>Last Modified</th>
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#555', padding: '32px' }}>
                  {draftPages.length === 0 ? 'No drafts or private pages found on your site.' : 'No results match your filter.'}
                </td>
              </tr>
            ) : (
              pageData.map(p => (
                <tr key={p.id ?? p.url} onClick={() => onRowClick(p)} style={{ cursor: 'pointer' }}>
                  <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.title || '—'}
                  </td>
                  <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#666', fontSize: 12 }}>
                    {p.url}
                  </td>
                  <td>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                      background: p.status === 'draft'   ? 'rgba(229,168,90,0.15)'
                               : p.status === 'private'  ? 'rgba(168,85,247,0.15)'
                               : 'rgba(139,175,196,0.15)',
                      color:     p.status === 'draft'   ? '#e5a85a'
                               : p.status === 'private'  ? '#a855f7'
                               : '#8bafc4',
                    }}>
                      {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${p.type}`}>{p.type}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{p.lastModified || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}

function StatPill({ label, value, color, onClick, active }) {
  return (
    <div
      onClick={onClick}
      style={{
        cursor: 'pointer',
        padding: '8px 16px',
        borderRadius: 8,
        background: active ? `rgba(${hexToRgb(color)},0.18)` : 'var(--card-bg)',
        border: `1px solid ${active ? color : 'var(--border)'}`,
        display: 'flex', alignItems: 'center', gap: 8,
        transition: 'all 0.15s',
      }}
    >
      <span style={{ fontSize: 18, fontWeight: 700, color }}>{value}</span>
      <span style={{ fontSize: 12, color: '#888' }}>{label}</span>
    </div>
  )
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16)
  const g = parseInt(hex.slice(3,5),16)
  const b = parseInt(hex.slice(5,7),16)
  return `${r},${g},${b}`
}
