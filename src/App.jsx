import { useState, useEffect, useCallback, useRef } from 'react'
import Sidebar        from './components/Sidebar'
import LoaderOverlay  from './components/LoaderOverlay'
import DetailPanel    from './components/DetailPanel'
import Dashboard      from './pages/Dashboard'
import PageTable      from './pages/PageTable'
import DraftsPrivate  from './pages/DraftsPrivate'
import SEOAudit       from './pages/SEOAudit'
import Semrush        from './pages/Semrush'
import Ahref          from './pages/Ahref'
import Issues         from './pages/Issues'
import BrokenLinks    from './pages/BrokenLinks'
import IndexStatus    from './pages/IndexStatus'
import Settings       from './pages/Settings'
import { generateFallbackData } from './utils/demoData'
import { fetchWordPressData, fetchDraftsAndPrivate } from './utils/wpApi'

const PAGE_LABELS = {
  'dashboard':      'Dashboard',
  'all-pages':      'Pages',
  'all-blogs':      'Blogs',
  'drafts-private': 'Drafts & Private',
  'seo-audit':      'SEO Audit',
  'semrush':        'SM Reports',
  'ahref':          'HF Reports',
  'issues':         'Issues',
  'broken-links':   'Broken Links',
  'index-status':   'Index Status',
  'wp-settings':    'Site Settings',
}

const WP_CREDS = {
  url:         'https://www.softtop.tech',
  username:    'skadmin',
  appPassword: 'EHVC ZI7Y TcbK Sgze lNQD cEAO',
}

export default function App() {
  const [currentPage,      setCurrentPage]      = useState('dashboard')
  const [credentials,      setCredentials]      = useState(null)
  const [allPages,         setAllPages]         = useState([])
  const [draftPages,       setDraftPages]       = useState([])
  const [loading,          setLoading]          = useState(false)
  const [loaderText,       setLoaderText]       = useState('')
  const [detailData,       setDetailData]       = useState(null)
  const [fetchError,       setFetchError]       = useState(null)
  const [connectionStatus, setConnectionStatus] = useState({ state: '', text: 'Not connected' })
  const [darkMode,         setDarkMode]         = useState(false)

  // Sync dark-mode class on <body> so CSS variables propagate everywhere
  useEffect(() => {
    document.body.classList.toggle('dark-mode', darkMode)
    return () => document.body.classList.remove('dark-mode')
  }, [darkMode])

  // ── Broken Links — persistent state (survives tab switches) ──
  const [blChecking,  setBlChecking]  = useState(false)
  const [blProgress,  setBlProgress]  = useState(0)
  const [blResults,   setBlResults]   = useState(null)
  const blAbortRef = useRef(false)

  const runBrokenLinkCheck = useCallback(async (pages) => {
    if (!pages.length || blChecking) return
    blAbortRef.current = false
    setBlChecking(true)
    setBlProgress(0)
    setBlResults(null)

    const baseUrl = 'https://www.softtop.tech'
    const auth    = `Basic ${btoa(unescape(encodeURIComponent('skadmin:EHVC ZI7Y TcbK Sgze lNQD cEAO')))}`
    const checked = []
    let   done    = 0
    const total   = pages.length

    for (const page of pages) {
      if (blAbortRef.current) break
      const fullUrl = baseUrl + page.url
      let status = 'unknown'
      let statusCode = null

      try {
        // Method 1: Try fetching via WP REST API to verify the post/page exists
        const endpoint = page.wpPostType === 'post' ? 'posts' : 'pages'
        const apiUrl = `${baseUrl}/wp-json/wp/v2/${endpoint}/${page.id}?_fields=id,status`
        const res = await fetch(apiUrl, {
          headers: { Authorization: auth, 'Content-Type': 'application/json' },
        })
        statusCode = res.status

        if (res.ok) {
          const data = await res.json()
          status = data.status === 'publish' ? 'ok' : 'warning'
        } else if (res.status === 404) {
          status = 'broken'
        } else if (res.status === 401 || res.status === 403) {
          status = 'error'
        } else {
          status = 'broken'
        }
      } catch {
        // Method 2: Fallback — try a direct fetch with cors
        try {
          const res2 = await fetch(fullUrl, { method: 'HEAD', mode: 'cors', redirect: 'follow' })
          statusCode = res2.status
          status = res2.ok ? 'ok' : 'broken'
        } catch {
          // Method 3: no-cors as last resort (opaque = reachable at least)
          try {
            const res3 = await fetch(fullUrl, { method: 'HEAD', mode: 'no-cors' })
            status = res3.type === 'opaque' ? 'ok' : 'error'
            statusCode = res3.type === 'opaque' ? 200 : null
          } catch {
            status = 'error'
          }
        }
      }

      checked.push({ ...page, linkStatus: status, statusCode, fullUrl })
      done++
      setBlProgress(Math.round((done / total) * 100))
      await new Promise(r => setTimeout(r, 30))
    }

    setBlResults(checked)
    setBlChecking(false)
  }, [blChecking])

  const loadData = useCallback(async (creds) => {
    setLoading(true)
    setFetchError(null)

    try {
      setLoaderText('Connecting to WordPress…')
      const [pages, drafts] = await Promise.all([
        fetchWordPressData(creds, (msg) => setLoaderText(msg)),
        fetchDraftsAndPrivate(creds).catch(() => []),
      ])
      setLoaderText(`Loaded ${pages.length} pages from your site`)
      await new Promise(r => setTimeout(r, 300))
      setAllPages(pages)
      setDraftPages(drafts)
    } catch (err) {
      console.error('API error:', err)
      setFetchError(`Could not fetch live data: ${err.message} — showing demo data instead.`)
      setAllPages(generateFallbackData())
      setDraftPages([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Auto-connect on mount
  useEffect(() => {
    setCredentials(WP_CREDS)
    setConnectionStatus({ state: 'connected', text: 'Connected: ' + WP_CREDS.username })
    loadData(WP_CREDS)
  }, [loadData])

  const handleConnect = useCallback(() => {
    setCredentials(WP_CREDS)
    setConnectionStatus({ state: 'connected', text: 'Connected: ' + WP_CREDS.username })
    setAllPages([])
    setDraftPages([])
    setCurrentPage('dashboard')
    loadData(WP_CREDS)
  }, [loadData])

  const handleDisconnect = useCallback(() => {
    setCredentials(null)
    setAllPages([])
    setDraftPages([])
    setConnectionStatus({ state: '', text: 'Not connected' })
  }, [])

  const handleNavigate = useCallback((page) => {
    setDetailData(null)
    setCurrentPage(page)
  }, [])

  const handleNavigateAudit = useCallback(() => {
    setDetailData(null)
    setCurrentPage('seo-audit')
  }, [])

  return (
    <div className={`container${darkMode ? ' dark-mode' : ''}`}>
      <LoaderOverlay visible={loading} text={loaderText} />

      <Sidebar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        connectionStatus={connectionStatus}
      />

      <div className="main-content">
        {/* ── Topbar ── */}
        <div className="topbar">
          <div className="topbar-breadcrumb">
            <span className="topbar-site">softtop.tech</span>
            <span className="topbar-sep">›</span>
            <span className="topbar-page">{PAGE_LABELS[currentPage] || currentPage}</span>
          </div>

          <div className="topbar-right">
            {/* Dark / Light toggle */}
            <div className="topbar-icon-btn" title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'} onClick={() => setDarkMode(d => !d)}>
              {darkMode ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </div>

            {/* Bell */}
            <div className="topbar-icon-btn" title="Notifications">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
            </div>

            {/* Refresh */}
            <button className="topbar-refresh-btn" onClick={handleConnect} title="Refresh data">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"/>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <div className="content-area">
          {fetchError && <div className="fetch-error">{fetchError}</div>}

          {currentPage === 'dashboard' && (
            <Dashboard allPages={allPages} onNavigate={handleNavigate} />
          )}

          {currentPage === 'all-pages' && (
            <PageTable allPages={allPages} typeFilter="landing" section="all-pages" onRowClick={setDetailData} />
          )}

          {currentPage === 'all-blogs' && (
            <PageTable allPages={allPages} typeFilter="blog" section="all-blogs" onRowClick={setDetailData} />
          )}

          {currentPage === 'drafts-private' && (
            <DraftsPrivate draftPages={draftPages} onRowClick={setDetailData} />
          )}

          {currentPage === 'seo-audit' && (
            <SEOAudit allPages={allPages} onRowClick={setDetailData} />
          )}

          {currentPage === 'semrush' && (
            <Semrush />
          )}

          {currentPage === 'ahref' && (
            <Ahref />
          )}

          {currentPage === 'issues' && (
            <Issues allPages={allPages} onRowClick={setDetailData} />
          )}

          {currentPage === 'broken-links' && (
            <BrokenLinks
              allPages={allPages}
              onRowClick={setDetailData}
              checking={blChecking}
              progress={blProgress}
              results={blResults}
              onRunCheck={() => runBrokenLinkCheck(allPages)}
            />
          )}

          {currentPage === 'index-status' && (
            <IndexStatus allPages={allPages} onRowClick={setDetailData} />
          )}

          {currentPage === 'wp-settings' && (
            <Settings
              credentials={credentials}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
            />
          )}
        </div>
      </div>

      <DetailPanel
        data={detailData}
        allPages={allPages}
        baseUrl={credentials?.url || 'https://www.softtop.tech'}
        onClose={() => setDetailData(null)}
        onNavigateAudit={handleNavigateAudit}
        onRowClick={setDetailData}
      />
    </div>
  )
}
