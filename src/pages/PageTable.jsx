import { useState, useMemo } from 'react'
import Pagination from '../components/Pagination'
import { exportCSV } from '../utils/helpers'

const ROWS_PER_PAGE = 25

const TYPE_LABELS = {
  blog:        'Blog',
  landing:     'Landing',
  'area-code': 'Area Code',
  country:     'Country',
}

const SECTION_TITLES = {
  'all-pages':    'All Pages',
  'all-blogs':    'All Blogs',
  'blog-pages':   'Blog Pages',
  'landing-pages':'Landing Pages',
}

export default function PageTable({ allPages, typeFilter, section, onRowClick }) {
  const [page, setPage]           = useState(1)
  const [activeFilter, setActive] = useState('all')
  const [search, setSearch]       = useState('')

  const base = useMemo(
    () => (typeFilter ? allPages.filter(p => p.type === typeFilter) : allPages),
    [allPages, typeFilter]
  )

  const categories = useMemo(
    () => [...new Set(base.map(p => p.category))].sort(),
    [base]
  )

  const filtered = useMemo(() => {
    let rows = base
    if (activeFilter !== 'all') rows = rows.filter(p => p.category === activeFilter)
    if (search) {
      const q = search.toLowerCase()
      rows = rows.filter(p =>
        p.url.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      )
    }
    return rows
  }, [base, activeFilter, search])

  const totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE)
  const pageData   = filtered.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE)

  const handleSearch = val => { setSearch(val); setPage(1) }
  const handleFilter = val => { setActive(val); setPage(1) }
  const handleReset  = ()  => { setSearch(''); setActive('all'); setPage(1) }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <h2>{SECTION_TITLES[section]}</h2>

      <div className="toolbar">
        <button
          className="toolbar-btn"
          onClick={() => exportCSV(filtered, `${section}-${new Date().toISOString().split('T')[0]}.csv`)}
        >
          Export CSV
        </button>
        <button className="toolbar-btn" onClick={handleReset}>Reset</button>
        <span style={{ fontSize: 12, color: '#666', marginLeft: 'auto' }}>
          {filtered.length} pages
        </span>
      </div>

      <input
        type="text"
        className="search-box"
        placeholder="Search by URL or category…"
        value={search}
        onChange={e => handleSearch(e.target.value)}
      />

      <div className="pill-group">
        <div
          className={`pill${activeFilter === 'all' ? ' active' : ''}`}
          onClick={() => handleFilter('all')}
        >
          All
        </div>
        {categories.map(cat => (
          <div
            key={cat}
            className={`pill${activeFilter === cat ? ' active' : ''}`}
            onClick={() => handleFilter(cat)}
          >
            {cat}
          </div>
        ))}
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>URL</th>
              {!typeFilter && <th>Type</th>}
              <th>Category</th>
              <th>Last Modified</th>
              <th>Freshness</th>
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td
                  colSpan={typeFilter ? 4 : 5}
                  style={{ textAlign: 'center', color: '#555', padding: '32px' }}
                >
                  No pages found
                </td>
              </tr>
            ) : (
              pageData.map(p => (
                <tr key={p.id ?? p.url} onClick={() => onRowClick(p)}>
                  <td style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.url}
                  </td>
                  {!typeFilter && (
                    <td>
                      <span className={`badge badge-${p.type}`}>
                        {TYPE_LABELS[p.type] ?? p.type}
                      </span>
                    </td>
                  )}
                  <td>{p.category}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{p.lastModified}</td>
                  <td>
                    <span className={`freshness-${p.freshness.toLowerCase()}`}>{p.freshness}</span>
                  </td>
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
