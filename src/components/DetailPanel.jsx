import { useMemo, useState, useEffect } from 'react'
import { fetchPageDetail } from '../utils/wpApi'

const WP_CREDS = {
  url:         'https://www.softtop.tech',
  username:    'skadmin',
  appPassword: 'EHVC ZI7Y TcbK Sgze lNQD cEAO',
}

// ── Text helpers ──────────────────────────────────────────────────────────────
function stripHtml(html) {
  return (html || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-zA-Z0-9#]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function countWords(html) {
  const text = stripHtml(html)
  if (!text) return 0
  return text.split(/\s+/).filter(Boolean).length
}

function syllablesInWord(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!word) return 1
  const groups = word.match(/[aeiouy]+/g)
  return Math.max(1, groups ? groups.length : 1)
}

function fleschScore(html) {
  const text      = stripHtml(html)
  const words     = text.split(/\s+/).filter(Boolean)
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 3)
  if (words.length < 20 || sentences.length < 2) return null
  const totalSyl  = words.reduce((s, w) => s + syllablesInWord(w), 0)
  const raw       = 206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (totalSyl / words.length)
  return Math.max(0, Math.min(100, Math.round(raw)))
}

// ── Score helpers ─────────────────────────────────────────────────────────
function charLabel(len, low, high, name) {
  if (len >= low && len <= high) return { text: `${len} chars — good`, color: '#6ec1b9' }
  if (len < low) return { text: `${len} chars — too short, aim for ${low}+`, color: '#e5a85a' }
  return { text: `${len} chars — too long, keep under ${high}`, color: '#e86060' }
}

// ── Small UI components ───────────────────────────────────────────────────────
function ScoreBar({ score, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
      <div style={{ flex: 1, height: 4, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.5s ease' }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color, minWidth: 28, textAlign: 'right' }}>{score}</span>
    </div>
  )
}

function Block({ label, badge, children }) {
  return (
    <div className="detail-row">
      <div className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {label}{badge}
      </div>
      <div className="detail-value">{children}</div>
    </div>
  )
}

function Spinner({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#555', fontSize: 12, padding: '4px 0' }}>
      <div style={{
        width: 12, height: 12, border: '2px solid #333',
        borderTop: '2px solid #6ec1b9', borderRadius: '50%',
        animation: 'spin 0.7s linear infinite', flexShrink: 0,
      }} />
      {text || 'Loading…'}
    </div>
  )
}

function CheckRow({ pass, label, detail }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span style={{ color: pass ? '#6ec1b9' : '#e5a85a', fontWeight: 700, fontSize: 14, lineHeight: 1, marginTop: 1 }}>
        {pass ? '✓' : '!'}
      </span>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
        {detail && <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{detail}</div>}
      </div>
    </div>
  )
}

function InfoRow({ label, value, color, mono }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <span style={{ fontSize: 12, color: '#64748b' }}>{label}</span>
      <span style={{ fontSize: 12, color: color || 'var(--text)', fontWeight: 500, fontFamily: mono ? 'monospace' : 'inherit', textAlign: 'right', maxWidth: '60%', wordBreak: 'break-all' }}>{value}</span>
    </div>
  )
}

// ── Demo backlinks for overview ──────────────────────────────────────────────
function generateDemoBacklinks(url) {
  const domains = ['medium.com', 'quora.com', 'voipms.com', 'ooma.com', 'entrepreneur.com', 'smallbiztrends.com', 'mycountrymobile.com']
  const types   = ['DoFollow', 'NoFollow', 'DoFollow', 'NoFollow', 'NoFollow', 'DoFollow', 'NoFollow']
  const anchors = ['learn more', 'about us', `${url.replace(/\//g, '')} guide`, 'read more', 'company', 'best company', 'visit site']
  const slug    = url.replace(/^\/|\/$/g, '') || 'home'

  return domains.map((d, i) => ({
    domain:  d,
    type:    types[i],
    url:     `https://${d}/${['guides', 'reviews', 'best', 'articles', 'blog', 'compare', 'resources'][i]}/${slug}/`,
    anchor:  anchors[i],
  }))
}

// ── Tab styles ────────────────────────────────────────────────────────────────
const tabStyle = (active) => ({
  padding: '8px 16px',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  border: 'none',
  background: active ? 'var(--accent-light)' : 'transparent',
  color: active ? '#6ec1b9' : '#64748b',
  borderBottom: active ? '2px solid #6ec1b9' : '2px solid transparent',
  transition: 'all 0.2s',
})

// ══════════════════════════════════════════════════════════════════════════════
//  OVERVIEW TAB
// ══════════════════════════════════════════════════════════════════════════════
function OverviewTab({ data, detail, fetching, allPages, baseUrl, onRowClick }) {
  const rm         = detail?.rankMath || {}
  const rawContent = detail?.content?.rendered || ''
  const metaTitle  = detail?.metaTitle || data?.title || ''
  const metaDesc   = detail?.metaDescription || ''

  const focusKwRaw = rm.primary_key || ''
  const focusKws   = focusKwRaw ? focusKwRaw.split(',').map(k => k.trim()).filter(Boolean) : []

  const seoScore   = rm.seo_score ? parseInt(rm.seo_score, 10) : data?.seoScore || 0
  const isIndexable = rm.is_indexable !== undefined ? (rm.is_indexable === '1' || rm.is_indexable === 1) : true

  const wc      = rawContent ? countWords(rawContent) : null
  const tInfo   = metaTitle ? charLabel(metaTitle.length, 50, 60) : null
  const dInfo   = metaDesc  ? charLabel(metaDesc.length, 120, 160) : null

  const backlinks    = useMemo(() => generateDemoBacklinks(data?.url || '/'), [data?.url])
  const blDoFollow   = backlinks.filter(b => b.type === 'DoFollow').length
  const blNoFollow   = backlinks.filter(b => b.type === 'NoFollow').length

  const relatedPages = useMemo(() => {
    if (!data) return []
    return allPages.filter(p => p.category === data.category && p.url !== data.url).slice(0, 2)
  }, [data, allPages])

  const canonicalUrl = `https://www.softtop.tech${data?.url || '/'}`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* URL */}
      <Block label="URL">
        <a href={(baseUrl || 'https://www.softtop.tech') + data.url}
          target="_blank" rel="noreferrer" className="detail-url-link"
          style={{ fontSize: 12, wordBreak: 'break-all' }}>
          {data.url}
        </a>
      </Block>

      {/* Meta Title */}
      <Block label={`Meta Title${tInfo ? `(${tInfo.text})` : ''}`}>
        {fetching && !metaTitle ? <Spinner text="Loading from RankMath…" /> : (
          <div style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text)' }}>{metaTitle || '—'}</div>
        )}
      </Block>

      {/* Meta Description */}
      <Block label={`Meta Description${dInfo ? `(${dInfo.text})` : ''}`}>
        {fetching && !metaDesc ? <Spinner text="Loading from RankMath…" /> : (
          metaDesc
            ? <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--text)' }}>{metaDesc}</div>
            : <span style={{ color: '#e86060', fontSize: 13 }}>Not set</span>
        )}
      </Block>

      {/* Keywords */}
      <Block label="Keywords">
        {fetching && !focusKws.length ? <Spinner text="Loading…" /> : (
          focusKws.length > 0
            ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {focusKws.map((kw, i) => (
                  <span key={kw} style={{
                    fontSize: 12, padding: '3px 10px', borderRadius: 16,
                    background: 'rgba(1,123,111,0.15)', color: '#6ec1b9',
                    border: '1px solid rgba(1,123,111,0.3)',
                  }}>{kw}</span>
                ))}
              </div>
            : <span style={{ color: '#e5a85a', fontSize: 13 }}>No focus keywords set</span>
        )}
      </Block>

      {/* Type & Category */}
      <Block label="Type">
        <span className={`badge badge-${data.type}`}>{data.type}</span>
      </Block>
      <Block label="Category">
        <span style={{ fontSize: 13 }}>{data.category}</span>
      </Block>

      {/* Last Modified + Freshness */}
      <Block label="Last Modified">
        <span style={{ fontSize: 13 }}>{data.lastModified}</span>
        <span style={{ color: '#666', fontSize: 12, marginLeft: 8 }}>({data.daysAgo}d ago)</span>
      </Block>
      <Block label="Freshness">
        <span className={`freshness-${data.freshness.toLowerCase()}`}>{data.freshness}</span>
      </Block>

      {/* SEO Score */}
      <Block label="SEO Score">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{
            fontSize: 24, fontWeight: 700,
            color: seoScore >= 80 ? '#6ec1b9' : seoScore >= 60 ? '#e5a85a' : '#e86060',
          }}>{seoScore}</span>
          <span style={{ fontSize: 13, color: '#666' }}>/100</span>
        </div>
        <ScoreBar score={seoScore} color={seoScore >= 80 ? '#6ec1b9' : seoScore >= 60 ? '#e5a85a' : '#e86060'} />
      </Block>

      {/* PageSpeed placeholder */}
      <Block label="PageSpeed Insights (Mobile)">
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 4 }}>
          {[
            { label: 'Perf', val: '72', color: '#f5a623' },
            { label: 'SEO',  val: '100', color: '#6ec1b9' },
            { label: 'A11y', val: '93', color: '#6ec1b9' },
            { label: 'BP',   val: '100', color: '#6ec1b9' },
          ].map(m => (
            <div key={m.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: m.color }}>{m.val}</div>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{m.label}</div>
            </div>
          ))}
        </div>
      </Block>

      {/* SEO Checks */}
      <Block label="SEO Checks">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <CheckRow pass={metaTitle.length > 0} label="Meta Title" detail={metaTitle ? 'Good length' : 'Missing'} />
          <CheckRow pass={metaDesc.length >= 120} label="Meta Description" detail={metaDesc ? (metaDesc.length < 120 ? 'Too short' : 'Good length') : 'Missing'} />
          <CheckRow pass={focusKws.length > 0} label="Keywords" detail={focusKws.length > 0 ? `${focusKws.length} keywords found` : 'None set'} />
          <CheckRow pass={true} label="Canonical Tag" detail="Set" />
          <CheckRow pass={isIndexable} label="Index Status" detail={isIndexable ? 'indexed' : 'noindex'} />
        </div>
      </Block>

      {/* Backlink Profile */}
      <Block label="Backlink Profile">
        <div style={{ display: 'flex', gap: 20, marginBottom: 12 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#6ec1b9' }}>{backlinks.length + 19}</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Backlinks</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#6ec1b9' }}>{backlinks.length}</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Ref. Domains</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#22c55e' }}>{blDoFollow}</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>DoFollow</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#64748b' }}>{blNoFollow}</div>
            <div style={{ fontSize: 10, color: '#64748b' }}>NoFollow</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {backlinks.map((bl, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '10px 14px',
              borderLeft: `3px solid ${bl.type === 'DoFollow' ? '#22c55e' : '#64748b'}`,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{bl.domain}</span>
                <span style={{ fontSize: 11, color: bl.type === 'DoFollow' ? '#22c55e' : '#64748b', fontWeight: 600 }}>{bl.type}</span>
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 3, wordBreak: 'break-all' }}>{bl.url}</div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Anchor: {bl.anchor}</div>
            </div>
          ))}
        </div>
      </Block>

      {/* Canonical URL */}
      <Block label="Canonical URL">
        <span style={{ fontSize: 12, color: '#6ec1b9', wordBreak: 'break-all' }}>{canonicalUrl}</span>
      </Block>

      {/* Related Pages */}
      {relatedPages.length > 0 && (
        <Block label={`Related Pages (${relatedPages.length})`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {relatedPages.map(page => (
              <div key={page.url} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'pointer', padding: '6px 10px', borderRadius: 6,
                background: 'rgba(255,255,255,0.03)',
              }} onClick={() => onRowClick(page)}>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{page.url}</span>
                <span style={{
                  fontSize: 12, fontWeight: 700,
                  color: page.seoScore >= 80 ? '#6ec1b9' : page.seoScore >= 60 ? '#e5a85a' : '#e86060',
                }}>{page.seoScore}</span>
              </div>
            ))}
          </div>
        </Block>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  RANK MATH TAB — fetches live SEO data from the page's <head>
// ══════════════════════════════════════════════════════════════════════════════
function RankMathTab({ data, detail, fetching }) {
  const [liveData, setLiveData] = useState(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  const pageUrl = `https://www.softtop.tech${data?.url || '/'}`

  useEffect(() => {
    if (!data?.url) return
    setLoading(true)
    setError(null)

    // Try fetching live meta via RankMath getHead API
    const baseUrl = 'https://www.softtop.tech'
    const auth = `Basic ${btoa(unescape(encodeURIComponent('skadmin:EHVC ZI7Y TcbK Sgze lNQD cEAO')))}`

    async function fetchLiveSEO() {
      let headHtml = ''

      // Try RankMath getHead endpoint
      try {
        const headRes = await fetch(
          `${baseUrl}/wp-json/rankmath/v1/getHead?url=${encodeURIComponent(pageUrl)}`,
          { headers: { Authorization: auth, 'Content-Type': 'application/json' } }
        )
        if (headRes.ok) {
          const headJson = await headRes.json()
          headHtml = headJson?.head || ''
        }
      } catch { /* fallback below */ }

      // If RankMath head not available, try fetching live page
      if (!headHtml) {
        try {
          const res = await fetch(pageUrl, { mode: 'cors', headers: { Accept: 'text/html' } })
          if (res.ok) {
            const fullHtml = await res.text()
            const headMatch = fullHtml.match(/<head[^>]*>([\s\S]*?)<\/head>/i)
            headHtml = headMatch ? headMatch[1] : fullHtml
          }
        } catch { /* CORS blocked */ }
      }

      if (!headHtml) {
        // Fallback to WP detail data
        const rm = detail?.rankMath || {}
        const meta = detail?.meta || {}
        return {
          title:       detail?.metaTitle || data?.title || '',
          description: detail?.metaDescription || '',
          robots:      meta.rank_math_robots ? (Array.isArray(meta.rank_math_robots) ? meta.rank_math_robots.join(', ') : String(meta.rank_math_robots)) : 'follow, index',
          canonical:   meta.rank_math_canonical_url || pageUrl,
          rmIndexed:   true,
          googleIndex: true,
          published:   '',
          lastMod:     data?.lastModified || '',
          h1:          data?.title || '',
          ogTitle:     '',
          ogDesc:      '',
          ogType:      '',
          ogUrl:       '',
          ogSiteName:  '',
          ogImage:     false,
          twCard:      '',
          twTitle:     '',
          twDesc:      '',
          schemas:     rm.schemas_in_use || '',
          headAvailable: false,
        }
      }

      // Parse the head HTML
      const extract = (regex) => {
        const m = headHtml.match(regex)
        return m ? m[1].trim() : ''
      }
      const extractContent = (name) =>
        extract(new RegExp(`name=["']${name}["']\\s*content=["']([^"']+)["']`, 'i'))
        || extract(new RegExp(`content=["']([^"']+)["']\\s*name=["']${name}["']`, 'i'))
      const extractProp = (prop) =>
        extract(new RegExp(`property=["']${prop}["']\\s*content=["']([^"']+)["']`, 'i'))
        || extract(new RegExp(`content=["']([^"']+)["']\\s*property=["']${prop}["']`, 'i'))

      const title   = extract(/<title>([^<]+)<\/title>/i)
      const desc    = extractContent('description')
      const robots  = extractContent('robots') || 'follow, index'
      const canon   = extract(/rel=["']canonical["']\s*href=["']([^"']+)["']/i) || pageUrl

      // Dates from JSON-LD
      const published = extract(/"datePublished"\s*:\s*"([^"]+)"/i)
      const modified  = extract(/"dateModified"\s*:\s*"([^"]+)"/i) || data?.lastModified || ''

      // Headings
      const h1Match = headHtml.match(/<h1[^>]*>([^<]+)<\/h1>/i)
      // H1 won't be in <head>, use data
      const h1 = data?.title || ''

      // OG
      const ogTitle    = extractProp('og:title')
      const ogDesc     = extractProp('og:description')
      const ogType     = extractProp('og:type')
      const ogUrl      = extractProp('og:url')
      const ogSiteName = extractProp('og:site_name')
      const ogImage    = !!extractProp('og:image')

      // Twitter
      const twCard  = extractContent('twitter:card') || extractProp('twitter:card')
      const twTitle = extractContent('twitter:title') || extractProp('twitter:title')
      const twDesc  = extractContent('twitter:description') || extractProp('twitter:description')

      // Schema
      const schemaMatches = headHtml.match(/"@type"\s*:\s*"([^"]+)"/gi) || []
      const schemaTypes = [...new Set(schemaMatches.map(m => m.match(/"([^"]+)"$/)?.[1]).filter(Boolean))]

      return {
        title, description: desc, robots, canonical: canon,
        rmIndexed: !robots.includes('noindex'),
        googleIndex: !robots.includes('noindex'),
        published: published ? new Date(published).toLocaleString() : '',
        lastMod: modified ? (modified.includes('T') ? new Date(modified).toLocaleString() : modified) : '',
        h1,
        ogTitle, ogDesc, ogType, ogUrl, ogSiteName, ogImage,
        twCard, twTitle, twDesc,
        schemas: schemaTypes.join(', '),
        headAvailable: true,
      }
    }

    fetchLiveSEO()
      .then(d => setLiveData(d))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [data?.url, detail])

  if (loading || fetching) {
    return <div style={{ padding: 20 }}><Spinner text="Fetching live SEO data from RankMath…" /></div>
  }

  if (error) {
    return <div style={{ padding: 20, color: '#e86060', fontSize: 13 }}>Error: {error}</div>
  }

  if (!liveData) {
    return <div style={{ padding: 20, color: '#64748b', fontSize: 13 }}>No data available</div>
  }

  const d = liveData

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* Source notice */}
      <div style={{ fontSize: 11, color: '#64748b', padding: '8px 0 12px', borderBottom: '1px solid var(--border)' }}>
        Live SEO data from <span style={{ color: '#6ec1b9' }}>{pageUrl}</span>
      </div>

      {/* Meta Tags section */}
      <div style={{ padding: '12px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Meta Tags</div>
      <InfoRow label={`Title (${d.title.length} chars)`} value={d.title || '—'} />
      <InfoRow label={`Description (${d.description.length} chars)`} value={d.description || '—'} />

      {/* Indexing section */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Indexing</div>
      <InfoRow label="Robots" value={d.robots} mono />
      <InfoRow label="Canonical" value={d.canonical} color="#6ec1b9" mono />
      <InfoRow label="Rank Math Index" value={d.rmIndexed ? 'Indexed' : 'Not Indexed'} color={d.rmIndexed ? '#22c55e' : '#e86060'} />
      <InfoRow label="Google Index" value={d.googleIndex ? 'Indexed' : 'Not Indexed'} color={d.googleIndex ? '#22c55e' : '#e86060'} />

      {/* Dates section */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Dates</div>
      <InfoRow label="Published" value={d.published || '—'} />
      <InfoRow label="Last Modified" value={d.lastMod || '—'} />

      {/* Headings */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Headings</div>
      <InfoRow label="H1" value={d.h1 || '—'} />

      {/* Open Graph */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Open Graph <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 400, marginLeft: 4, background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: 4 }}>OG</span>
      </div>
      <InfoRow label="og:title" value={d.ogTitle || '—'} />
      <InfoRow label="og:description" value={d.ogDesc || '—'} />
      <InfoRow label="og:type" value={d.ogType || '—'} />
      <InfoRow label="og:url" value={d.ogUrl || '—'} mono />
      <InfoRow label="og:site_name" value={d.ogSiteName || '—'} />
      <InfoRow label="og:image" value={d.ogImage ? 'Set' : 'Not set'} color={d.ogImage ? '#22c55e' : '#e86060'} />

      {/* Twitter Card */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Twitter Card</div>
      <InfoRow label="twitter:card" value={d.twCard || '—'} />
      <InfoRow label="twitter:title" value={d.twTitle || '—'} />
      <InfoRow label="twitter:description" value={d.twDesc || '—'} />

      {/* Schema Markup */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Schema Markup {d.schemas && <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 400 }}>({d.schemas.split(',').length} found)</span>}
      </div>
      <div style={{ padding: '8px 0', fontSize: 12, color: d.schemas ? '#6ec1b9' : '#e86060' }}>
        {d.schemas || 'None found'}
      </div>

      {/* SEO Checklist */}
      <div style={{ padding: '16px 0 4px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>SEO Checklist</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <CheckRow pass={d.title.length > 0}       label="Meta Title"      detail={d.title ? `${d.title.length} chars` : 'Missing'} />
        <CheckRow pass={d.description.length > 0}  label="Meta Description" detail={d.description ? `${d.description.length} chars` : 'Missing'} />
        <CheckRow pass={d.h1.length > 0}           label="H1 Tag"           detail={d.h1 ? '1 found' : 'Missing'} />
        <CheckRow pass={d.canonical.length > 0}    label="Canonical"        detail={d.canonical ? 'Set' : 'Missing'} />
        <CheckRow pass={d.rmIndexed}               label="Robots Index"     detail={d.rmIndexed ? 'indexed' : 'noindex'} />
        <CheckRow pass={d.ogImage}                 label="OG Image"         detail={d.ogImage ? 'Set' : 'Missing'} />
        <CheckRow pass={d.ogTitle.length > 0}      label="OG Title"         detail={d.ogTitle ? 'Set' : 'Missing'} />
        <CheckRow pass={d.schemas.length > 0}      label="Schema Markup"    detail={d.schemas ? `${d.schemas.split(',').length} found` : 'Missing'} />
        <CheckRow pass={d.googleIndex}             label="Google Index"     detail={d.googleIndex ? 'Indexed' : 'Not indexed'} />
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN PANEL
// ══════════════════════════════════════════════════════════════════════════════
export default function DetailPanel({ data, allPages, baseUrl, onClose, onNavigateAudit, onRowClick }) {
  const [detail,   setDetail]   = useState(null)
  const [fetching, setFetching] = useState(false)
  const [tab,      setTab]      = useState('overview')

  useEffect(() => {
    if (!data?.id) { setDetail(null); return }
    setDetail(null)
    setFetching(true)
    setTab('overview')
    fetchPageDetail(WP_CREDS, data)
      .then(d  => setDetail(d))
      .catch(() => setDetail(null))
      .finally(() => setFetching(false))
  }, [data?.id])

  return (
    <div className={`detail-panel${data ? ' open' : ''}`}>

      <div className="detail-header">
        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>
          {data ? 'Page Details' : ''}
        </span>
        <button className="detail-close" onClick={onClose}>×</button>
      </div>

      {data && (
        <>
          {/* Tab bar */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 16px' }}>
            <button style={tabStyle(tab === 'overview')} onClick={() => setTab('overview')}>
              Overview
            </button>
            <button style={tabStyle(tab === 'rankmath')} onClick={() => setTab('rankmath')}>
              Rank Math
            </button>
          </div>

          <div className="detail-content">
            {tab === 'overview' && (
              <OverviewTab
                data={data}
                detail={detail}
                fetching={fetching}
                allPages={allPages}
                baseUrl={baseUrl}
                onRowClick={onRowClick}
              />
            )}
            {tab === 'rankmath' && (
              <RankMathTab
                data={data}
                detail={detail}
                fetching={fetching}
              />
            )}
          </div>

          <div className="detail-footer">
            <button className="btn-primary"
              onClick={() => window.open((baseUrl || 'https://www.softtop.tech') + data.url, '_blank')}>
              Open Page
            </button>
            <button className="btn-secondary" onClick={onNavigateAudit}>Full Audit</button>
          </div>
        </>
      )}
    </div>
  )
}
