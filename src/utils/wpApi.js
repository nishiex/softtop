import { dateToDaysAgo, calculateFreshness, detectPageType, estimateSeoScore } from './helpers'

// Encode credentials to Base64 safely (handles special characters)
function makeAuth(username, password) {
  try {
    return `Basic ${btoa(unescape(encodeURIComponent(`${username}:${password}`)))}`
  } catch {
    return `Basic ${btoa(`${username}:${password}`)}`
  }
}

async function wpGet(baseUrl, path, params = {}, auth = null) {
  const qs = new URLSearchParams({ per_page: 100, ...params }).toString()
  const headers = { 'Content-Type': 'application/json' }
  if (auth) headers['Authorization'] = auth

  let res
  try {
    res = await fetch(`${baseUrl}/wp-json/wp/v2/${path}?${qs}`, { headers })
  } catch (err) {
    if (err.message?.includes('Failed to fetch') || err.name === 'TypeError') {
      throw new Error(
        'Network error — could not reach the site. ' +
        'This is usually a CORS issue. Ask your hosting provider to allow ' +
        'cross-origin requests, or install a CORS plugin (e.g. "CORS by BracketSpace") on WordPress.'
      )
    }
    throw err
  }

  if (!res.ok) {
    if (res.status === 401) throw new Error('Invalid credentials — check your username and application password.')
    if (res.status === 403) throw new Error('Access denied — this WordPress user may not have REST API permission.')
    if (res.status === 404) throw new Error('WordPress REST API not found. Verify the Site URL and that REST API is enabled.')
    throw new Error(`Server responded with HTTP ${res.status}.`)
  }

  const totalPages = parseInt(res.headers.get('X-WP-TotalPages') || '1', 10)
  return { data: await res.json(), totalPages }
}

// Paginate through all items for a given WP endpoint
async function fetchAll(baseUrl, path, auth) {
  const FIELDS = 'id,link,title,modified,categories,slug,type'
  const items = []
  const first = await wpGet(baseUrl, path, { per_page: 100, page: 1, _fields: FIELDS }, auth)
  items.push(...first.data)
  const maxPages = Math.min(first.totalPages, 10) // cap at 1000 items
  for (let p = 2; p <= maxPages; p++) {
    const { data } = await wpGet(baseUrl, path, { per_page: 100, page: p, _fields: FIELDS }, auth)
    items.push(...data)
  }
  return items
}

// Verify credentials — returns the WP user object on success
export async function testConnection(creds) {
  const auth = makeAuth(creds.username, creds.appPassword)
  let res
  try {
    res = await fetch(`${creds.url}/wp-json/wp/v2/users/me`, {
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error(
        'Cannot reach the site. Check the URL, or allow cross-origin requests on your WordPress server.'
      )
    }
    throw err
  }

  if (!res.ok) {
    if (res.status === 401) throw new Error('Wrong username or application password.')
    if (res.status === 403) throw new Error('User does not have REST API access.')
    if (res.status === 404) throw new Error('REST API not found — check your site URL.')
    throw new Error(`Server returned HTTP ${res.status}.`)
  }

  return res.json()
}

// Fetch all published posts and pages from WordPress and transform to dashboard shape
export async function fetchWordPressData(creds, onProgress) {
  const auth    = makeAuth(creds.username, creds.appPassword)
  const baseUrl = creds.url.replace(/\/$/, '')
  const today   = new Date()

  onProgress?.('Loading categories…')
  const { data: rawCats } = await wpGet(baseUrl, 'categories', { per_page: 100, _fields: 'id,name' }, auth)

  // Category id → name map
  const catMap = {}
  rawCats.forEach(c => { catMap[c.id] = c.name })

  onProgress?.('Loading blog posts…')
  const rawPosts = await fetchAll(baseUrl, 'posts', auth)

  onProgress?.('Loading pages…')
  const rawPages = await fetchAll(baseUrl, 'pages', auth)

  onProgress?.(`Processing ${rawPosts.length + rawPages.length} items…`)

  function transform(item) {
    const relUrl   = item.link.replace(baseUrl, '').replace(/\/$/, '') || '/'
    const urlType  = detectPageType(relUrl)
    // URL-based type takes priority over WP post type
    const type     = urlType !== 'landing'
      ? urlType
      : (item.type === 'post' ? 'blog' : 'landing')

    const category     = item.categories?.length ? (catMap[item.categories[0]] || 'General') : 'General'
    const lastModified = item.modified ? item.modified.split('T')[0] : ''
    const daysAgo      = dateToDaysAgo(lastModified, today)

    return {
      id:           item.id,
      wpPostType:   item.type,   // 'post' or 'page' — used for detail fetch
      url:          relUrl,
      title:        item.title?.rendered
                      ? item.title.rendered.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))
                      : (item.slug || relUrl),
      type,
      category,
      lastModified,
      daysAgo,
      freshness:  calculateFreshness(daysAgo),
      seoScore:   estimateSeoScore({ modified: lastModified }, today),
    }
  }

  return [...rawPosts.map(transform), ...rawPages.map(transform)]
}

// Fetch full detail for a single post/page — content + RankMath analytics
export async function fetchPageDetail(creds, item) {
  const auth     = makeAuth(creds.username, creds.appPassword)
  const baseUrl  = creds.url.replace(/\/$/, '')
  const fields   = 'id,title,content,excerpt,modified,meta,yoast_head_json'
  const endpoint = item.wpPostType === 'post' ? 'posts' : 'pages'

  // 1. Fetch WP post/page content
  let wpData
  try {
    const { data } = await wpGet(baseUrl, `${endpoint}/${item.id}`, { _fields: fields }, auth)
    wpData = data
  } catch {
    try {
      const fallback = endpoint === 'posts' ? 'pages' : 'posts'
      const { data } = await wpGet(baseUrl, `${fallback}/${item.id}`, { _fields: fields }, auth)
      wpData = data
    } catch {
      wpData = {}
    }
  }

  // 2. Fetch RankMath analytics data (focus keyword + real SEO score)
  let rankMath = null
  try {
    const rmRes = await fetch(
      `${baseUrl}/wp-json/rankmath/v1/an/post/${item.id}`,
      { headers: { Authorization: auth, 'Content-Type': 'application/json' } }
    )
    if (rmRes.ok) rankMath = await rmRes.json()
  } catch { /* RankMath not available */ }

  // 3. Get meta description + meta title from multiple sources (in priority order)
  let metaDescription = ''
  let metaTitle       = ''

  // Source A: RankMath post meta from WP REST API (most reliable, no CORS issues)
  const meta = wpData?.meta || {}
  console.log('[DEBUG] WP meta fields:', JSON.stringify(meta, null, 2))
  console.log('[DEBUG] RankMath analytics:', JSON.stringify(rankMath, null, 2))
  if (meta.rank_math_description) metaDescription = meta.rank_math_description
  if (meta.rank_math_title)       metaTitle       = meta.rank_math_title

  // Source B: Yoast head JSON (if Yoast is used instead of RankMath)
  if (!metaDescription && wpData?.yoast_head_json) {
    metaDescription = wpData.yoast_head_json.description || ''
    if (!metaTitle) metaTitle = wpData.yoast_head_json.title || ''
  }

  // Source C: RankMath getHead endpoint (returns full <head> HTML for the URL)
  if (!metaDescription) {
    try {
      const headUrl = `${baseUrl}/wp-json/rankmath/v1/getHead?url=${encodeURIComponent(baseUrl + (item.url === '/' ? '' : item.url))}`
      const headRes = await fetch(headUrl, {
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
      })
      if (headRes.ok) {
        const headJson = await headRes.json()
        const headHtml = headJson?.head || ''
        const descMatch = headHtml.match(/name=["']description["']\s*content=["']([^"']+)["']/i)
                       || headHtml.match(/content=["']([^"']+)["']\s*name=["']description["']/i)
        const titleMatch = headHtml.match(/<title>([^<]+)<\/title>/i)
        if (descMatch?.[1]) metaDescription = descMatch[1]
        if (!metaTitle && titleMatch?.[1]) metaTitle = titleMatch[1].replace(/\s*[\|–\-]\s*.*$/, '').trim()
      }
    } catch { /* RankMath getHead not available */ }
  }

  // Source D: Fetch live page HTML (may fail due to CORS)
  if (!metaDescription) {
    try {
      const pageUrl = baseUrl + (item.url === '/' ? '' : item.url)
      const res     = await fetch(pageUrl, {
        mode: 'cors',
        headers: { Accept: 'text/html' },
      })
      if (res.ok) {
        const html     = await res.text()
        const descMatch = html.match(/name=["']description["']\s*content=["']([^"']+)["']/i)
                       || html.match(/content=["']([^"']+)["']\s*name=["']description["']/i)
        const titleMatch = html.match(/<title>([^<]+)<\/title>/i)
        const ogDescMatch = html.match(/property=["']og:description["']\s*content=["']([^"']+)["']/i)
                         || html.match(/content=["']([^"']+)["']\s*property=["']og:description["']/i)
        if (!metaDescription) metaDescription = descMatch?.[1] || ogDescMatch?.[1] || ''
        if (!metaTitle && titleMatch?.[1]) metaTitle = titleMatch[1].replace(/\s*[\|–\-]\s*.*$/, '').trim()
      }
    } catch { /* CORS blocked */ }
  }

  // Source E: Fall back to WP excerpt as last resort for description
  if (!metaDescription && wpData?.excerpt?.rendered) {
    const stripped = wpData.excerpt.rendered.replace(/<[^>]+>/g, '').trim()
    if (stripped.length > 20) metaDescription = stripped.slice(0, 160)
  }

  // Clean up WordPress excerpt artifacts and decode HTML entities
  metaDescription = metaDescription
    .replace(/\[&hellip;]/g, '…')
    .replace(/\[…]/g, '…')
    .replace(/\[&#8230;]/g, '…')
    .replace(/&hellip;/g, '…')
    .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,c)=>String.fromCharCode(c))
  metaTitle       = metaTitle.replace(/&amp;/g,'&').replace(/&#(\d+);/g,(_,c)=>String.fromCharCode(c))

  return {
    ...wpData,
    rankMath,
    metaDescription,
    metaTitle: metaTitle || wpData?.title?.rendered?.replace(/&#(\d+);/g,(_,c)=>String.fromCharCode(c)) || '',
  }
}

// Fetch drafts and private posts/pages
export async function fetchDraftsAndPrivate(creds) {
  const auth    = makeAuth(creds.username, creds.appPassword)
  const baseUrl = creds.url.replace(/\/$/, '')
  const today   = new Date()
  const FIELDS  = 'id,link,title,modified,slug,type,status'

  const statuses = ['draft', 'private', 'pending']
  const items    = []

  for (const status of statuses) {
    try {
      const { data: posts } = await wpGet(baseUrl, 'posts', { per_page: 100, status, _fields: FIELDS }, auth)
      const { data: pages } = await wpGet(baseUrl, 'pages', { per_page: 100, status, _fields: FIELDS }, auth)
      items.push(...posts, ...pages)
    } catch {
      // some statuses may return 403 — skip silently
    }
  }

  return items.map(item => {
    const relUrl       = item.link?.replace(baseUrl, '').replace(/\/$/, '') || `/${item.slug}`
    const lastModified = item.modified ? item.modified.split('T')[0] : ''
    const daysAgo      = dateToDaysAgo(lastModified, today)
    return {
      id:           item.id,
      url:          relUrl,
      title:        item.title?.rendered
                      ? item.title.rendered.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))
                      : (item.slug || relUrl),
      type:         item.type === 'post' ? 'blog' : 'landing',
      status:       item.status,
      category:     'General',
      lastModified,
      daysAgo,
      freshness:    calculateFreshness(daysAgo),
      seoScore:     estimateSeoScore({ modified: lastModified }, today),
    }
  })
}
