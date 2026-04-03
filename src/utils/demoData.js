// ─── Demo data for Softtop.tech website analytics ────────────────────────────
// Page data shape: url, title, type, category, lastModified, daysAgo, freshness, seoScore

function ri(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min }

function isoDate(daysBack) {
  const d = new Date('2026-03-31')
  d.setDate(d.getDate() - daysBack)
  return d.toISOString().split('T')[0]
}

function freshness(daysAgo) {
  if (daysAgo < 30)  return 'Fresh'
  if (daysAgo < 90)  return 'Aging'
  return 'Stale'
}

function estimateSeoScore(daysAgo) {
  const base = ri(60, 97)
  return Math.max(30, base - Math.floor(daysAgo / 20))
}

// ── Softtop.tech blog posts (UCaaS / VoIP / Cloud topics) ──────────────────
const BLOG_PAGES = [
  { url: '/blog/what-is-ucaas-complete-guide',               title: 'What is UCaaS? A Complete Guide',                    category: 'UCaaS' },
  { url: '/blog/cloud-pbx-vs-traditional-pbx',               title: 'Cloud PBX vs Traditional PBX: Which is Better?',     category: 'Cloud PBX' },
  { url: '/blog/voip-benefits-for-business',                  title: 'Top 10 VoIP Benefits for Modern Businesses',         category: 'VoIP' },
  { url: '/blog/omnichannel-messaging-explained',             title: 'Omnichannel Messaging: The Future of Communication', category: 'Messaging' },
  { url: '/blog/cloud-contact-center-setup-guide',            title: 'How to Set Up a Cloud Contact Center in 2026',       category: 'Contact Center' },
  { url: '/blog/virtual-phone-numbers-business',              title: 'Virtual Phone Numbers: Everything You Need to Know', category: 'Virtual Numbers' },
  { url: '/blog/sip-trunking-beginners-guide',                title: 'SIP Trunking: A Beginner\'s Guide for Businesses',   category: 'VoIP' },
  { url: '/blog/intelligent-call-routing-best-practices',     title: 'Intelligent Call Routing Best Practices',            category: 'Contact Center' },
  { url: '/blog/voip-security-threats-solutions',             title: 'VoIP Security Threats and How to Prevent Them',      category: 'Security' },
  { url: '/blog/reduce-business-communication-costs',         title: '7 Ways to Reduce Business Communication Costs',      category: 'UCaaS' },
  { url: '/blog/crm-integration-voip-guide',                  title: 'Integrating VoIP with CRM: Step-by-Step Guide',      category: 'Integrations' },
  { url: '/blog/ai-powered-call-analytics',                   title: 'AI-Powered Call Analytics: Insights That Drive ROI', category: 'AI & Analytics' },
  { url: '/blog/remote-work-communication-tools',             title: 'Best Communication Tools for Remote Teams 2026',     category: 'UCaaS' },
  { url: '/blog/call-center-metrics-kpis',                    title: 'Essential Call Center KPIs Every Manager Must Track',category: 'Contact Center' },
  { url: '/blog/whatsapp-business-api-guide',                 title: 'WhatsApp Business API: Full Integration Guide',       category: 'Messaging' },
  { url: '/blog/global-sip-termination-guide',                title: 'Global SIP Termination: How It Works & Pricing',     category: 'VoIP' },
  { url: '/blog/ivr-design-best-practices',                   title: 'IVR Design Best Practices for Better CX',            category: 'Contact Center' },
  { url: '/blog/number-portability-guide',                    title: 'Number Portability: How to Move Your Business Number',category: 'Virtual Numbers' },
  { url: '/blog/ucaas-vs-ccaas-differences',                  title: 'UCaaS vs CCaaS: Key Differences Explained',          category: 'UCaaS' },
  { url: '/blog/two-factor-authentication-voip',              title: '2FA Over VoIP: Securing Your Business Comms',        category: 'Security' },
  { url: '/blog/5g-impact-business-communication',            title: 'How 5G is Transforming Business Communication',       category: 'Technology' },
  { url: '/blog/toll-free-numbers-guide',                     title: 'Toll-Free Numbers: Benefits & How to Get One',        category: 'Virtual Numbers' },
  { url: '/blog/call-recording-compliance',                   title: 'Call Recording Laws & Compliance Guide 2026',        category: 'Security' },
  { url: '/blog/microsoft-teams-direct-routing',              title: 'Microsoft Teams Direct Routing with SIP Trunk',      category: 'Integrations' },
  { url: '/blog/voip-bandwidth-requirements',                 title: 'VoIP Bandwidth Requirements: How to Calculate',      category: 'VoIP' },
]

// ── Softtop.tech landing/product pages ────────────────────────────────────
const LANDING_PAGES = [
  { url: '/products/cloud-pbx',                title: 'Cloud PBX',                     category: 'Products' },
  { url: '/products/virtual-numbers',          title: 'Virtual Phone Numbers',          category: 'Products' },
  { url: '/products/sip-trunking',             title: 'SIP Trunking',                   category: 'Products' },
  { url: '/products/cloud-contact-center',     title: 'Cloud Contact Center',           category: 'Products' },
  { url: '/products/omnichannel-messaging',    title: 'Omnichannel Messaging Platform', category: 'Products' },
  { url: '/products/voip-termination',         title: 'VoIP Termination',               category: 'Products' },
  { url: '/solutions/enterprise',              title: 'Enterprise Communication Suite', category: 'Solutions' },
  { url: '/solutions/call-center',             title: 'Call Center Solution',           category: 'Solutions' },
  { url: '/solutions/telecom-providers',       title: 'Telecom Provider Platform',      category: 'Solutions' },
  { url: '/solutions/remote-teams',            title: 'Remote Work Communication',      category: 'Solutions' },
  { url: '/solutions/healthcare',              title: 'Healthcare Communication',       category: 'Solutions' },
  { url: '/solutions/finance',                 title: 'Finance & Banking Comms',        category: 'Solutions' },
  { url: '/pricing/cloud-pbx',                 title: 'Cloud PBX Pricing',              category: 'Pricing' },
  { url: '/pricing/virtual-numbers',           title: 'Virtual Numbers Pricing',        category: 'Pricing' },
  { url: '/pricing/sip-trunking',              title: 'SIP Trunking Rates',             category: 'Pricing' },
  { url: '/',                                  title: 'Home — Softtop.tech',            category: 'Core' },
  { url: '/about',                             title: 'About Softtop.tech',             category: 'Core' },
  { url: '/contact',                           title: 'Contact Sales',                  category: 'Core' },
  { url: '/partners',                          title: 'Partner Program',                category: 'Core' },
  { url: '/resources/api-documentation',       title: 'API Documentation',              category: 'Resources' },
]

// ── Area code pages ────────────────────────────────────────────────────────
const AREA_CODES = [
  '212', '310', '415', '312', '214', '713', '404', '617', '305', '202',
  '503', '206', '512', '702', '480', '602', '615', '901', '918', '405',
]

// ── Country pages ──────────────────────────────────────────────────────────
const COUNTRIES = [
  'united-states', 'united-kingdom', 'india', 'australia', 'canada',
  'germany', 'france', 'singapore', 'uae', 'japan', 'brazil', 'netherlands',
]

export function generateAllCalls() {
  return generateFallbackData()
}

export function generateFallbackData() {
  const pages = []
  let id = 1

  // Blog pages
  BLOG_PAGES.forEach(p => {
    const daysBack = ri(1, 120)
    pages.push({
      id: id++,
      url:          p.url,
      title:        p.title,
      type:         'blog',
      category:     p.category,
      lastModified: isoDate(daysBack),
      daysAgo:      daysBack,
      freshness:    freshness(daysBack),
      seoScore:     estimateSeoScore(daysBack),
    })
  })

  // Landing pages
  LANDING_PAGES.forEach(p => {
    const daysBack = ri(1, 90)
    pages.push({
      id: id++,
      url:          p.url,
      title:        p.title,
      type:         'landing',
      category:     p.category,
      lastModified: isoDate(daysBack),
      daysAgo:      daysBack,
      freshness:    freshness(daysBack),
      seoScore:     estimateSeoScore(daysBack),
    })
  })

  // Area code pages
  AREA_CODES.forEach(code => {
    const daysBack = ri(15, 180)
    pages.push({
      id: id++,
      url:          `/area-codes/${code}`,
      title:        `${code} Area Code — Coverage & Numbers`,
      type:         'area-code',
      category:     'Area Codes',
      lastModified: isoDate(daysBack),
      daysAgo:      daysBack,
      freshness:    freshness(daysBack),
      seoScore:     estimateSeoScore(daysBack),
    })
  })

  // Country pages
  COUNTRIES.forEach(slug => {
    const daysBack = ri(20, 200)
    const name     = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    pages.push({
      id: id++,
      url:          `/countries/${slug}`,
      title:        `${name} — Virtual Phone Numbers & VoIP`,
      type:         'country',
      category:     'Countries',
      lastModified: isoDate(daysBack),
      daysAgo:      daysBack,
      freshness:    freshness(daysBack),
      seoScore:     estimateSeoScore(daysBack),
    })
  })

  return pages
}
