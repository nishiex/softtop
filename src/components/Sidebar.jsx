const NAV_ITEMS = [
  { id: 'dashboard',      label: 'Dashboard',         icon: <DashIcon /> },
  { id: 'all-pages',      label: 'Pages',             icon: <PagesIcon /> },
  { id: 'all-blogs',      label: 'Blogs',             icon: <BlogIcon /> },
  { id: 'drafts-private', label: 'Drafts & Private',  icon: <DraftIcon /> },
  { id: 'seo-audit',      label: 'SEO Audit',         icon: <SeoIcon /> },
  { id: 'semrush',        label: 'SM Reports',        icon: <ReportIcon /> },
  { id: 'ahref',          label: 'HF Reports',        icon: <AhrefIcon /> },
  { id: 'issues',         label: 'Issues',            icon: <IssueIcon /> },
  { id: 'broken-links',   label: 'Broken Links',      icon: <LinkIcon /> },
  { id: 'index-status',   label: 'Index Status',      icon: <IndexIcon /> },
  { id: 'wp-settings',    label: 'Site Settings',     icon: <SettingsIcon /> },
]

function SofttopIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg-g" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#017b6f" />
          <stop offset="100%" stopColor="#014d45" />
        </linearGradient>
      </defs>
      {/* Teal rounded-square background */}
      <rect width="40" height="40" rx="11" fill="url(#bg-g)" />
      {/* White Γ-bracket: top horizontal bar */}
      <rect x="9" y="9" width="22" height="7" rx="3" fill="white" />
      {/* White Γ-bracket: left vertical bar */}
      <rect x="9" y="9" width="7" height="22" rx="3" fill="white" />
    </svg>
  )
}

export default function Sidebar({ currentPage, onNavigate, connectionStatus }) {
  return (
    <div className="sidebar">

      {/* ── Logo ── */}
      <div className="logo">
        <div style={{ flexShrink: 0, borderRadius: 11 }}>
          <SofttopIcon />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.3px', color: 'var(--text)' }}>
            SOFT<span style={{ color: 'var(--accent)' }}>TOP</span>
          </span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Analytics</span>
        </div>
      </div>

      {/* ── Section label ── */}
      <div className="sidebar-section-label">Navigation</div>

      {/* ── Nav items ── */}
      <div className="nav-items">
        {NAV_ITEMS.map(item => (
          <div
            key={item.id}
            className={`nav-item${currentPage === item.id ? ' active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {currentPage === item.id && <span className="nav-active-pip" />}
          </div>
        ))}
      </div>

      {/* ── Bottom status ── */}
      <div className="sidebar-bottom">
        <div className="connection-status">
          <div className={`status-dot${connectionStatus.state ? ' ' + connectionStatus.state : ''}`} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {connectionStatus.text}
          </span>
        </div>
        <button className="settings-btn" onClick={() => onNavigate('wp-settings')}>
          <SettingsIcon /> Configure API
        </button>
      </div>
    </div>
  )
}

/* ── Nav Icons ────────────────────────────────────────────────── */
function NavIcon({ children }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

function DashIcon()     { return <NavIcon><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></NavIcon> }
function PagesIcon()    { return <NavIcon><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></NavIcon> }
function BlogIcon()     { return <NavIcon><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></NavIcon> }
function DraftIcon()    { return <NavIcon><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></NavIcon> }
function SeoIcon()      { return <NavIcon><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></NavIcon> }
function ReportIcon()   { return <NavIcon><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></NavIcon> }
function AhrefIcon()    { return <NavIcon><circle cx="12" cy="5" r="2"/><line x1="12" y1="7" x2="12" y2="22"/><path d="M5 15s2.5 2 7 2 7-2 7-2"/></NavIcon> }
function IssueIcon()    { return <NavIcon><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></NavIcon> }
function LinkIcon()     { return <NavIcon><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></NavIcon> }
function IndexIcon()    { return <NavIcon><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></NavIcon> }
function SettingsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  )
}
