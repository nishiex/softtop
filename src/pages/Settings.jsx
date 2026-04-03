import { useState } from 'react'
import { testConnection } from '../utils/wpApi'
import { getConfig, signIn, isConnected, disconnect } from '../utils/googleAuth'

const WP_CREDS = {
  url:         'https://www.softtop.tech',
  username:    'skadmin',
  appPassword: 'EHVC ZI7Y TcbK Sgze lNQD cEAO',
}

export default function Settings({ credentials, onConnect }) {
  const [testing,  setTesting]  = useState(false)
  const [result,   setResult]   = useState(null)

  // Google state
  const cfg = getConfig()
  const [gConnected, setGConnected] = useState(isConnected())
  const [gLoading,   setGLoading]   = useState(false)
  const [gResult,    setGResult]    = useState(null)

  const handleReconnect = async () => {
    setTesting(true)
    setResult({ type: 'info', message: 'Testing connection to softtop.tech…' })
    try {
      const user = await testConnection(WP_CREDS)
      setResult({ type: 'success', message: `Connected as "${user.name || WP_CREDS.username}"! Reloading site data…` })
      onConnect()
    } catch (err) {
      setResult({ type: 'error', message: err.message })
    } finally {
      setTesting(false)
    }
  }

  const handleGoogleConnect = async () => {
    setGLoading(true)
    setGResult({ type: 'info', message: 'Opening Google sign-in…' })
    try {
      await signIn()
      setGConnected(true)
      setGResult({ type: 'success', message: 'Google Analytics & Search Console connected! SM Reports and HF Reports will now show live data.' })
    } catch (err) {
      setGResult({ type: 'error', message: `Google sign-in failed: ${err.message}` })
    } finally {
      setGLoading(false)
    }
  }

  const handleGoogleDisconnect = () => {
    disconnect()
    setGConnected(false)
    setGResult({ type: 'info', message: 'Disconnected. Reports will show demo data.' })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2>Site Settings</h2>
        <p style={{ color: '#666', fontSize: 13, marginTop: 8, lineHeight: 1.6 }}>
          Connected to <strong style={{ color: '#6ec1b9' }}>softtop.tech</strong> using a hardcoded application password.
          Data is fetched live from the WordPress REST API on every load.
        </p>
      </div>

      <div className="settings-form">
        <div className="settings-section-title">Site Connection</div>

        <div className="form-group">
          <label className="form-label">WordPress Site URL</label>
          <input type="url" className="form-input" value={WP_CREDS.url} readOnly
            style={{ opacity: 0.6, cursor: 'not-allowed' }} />
        </div>

        <div className="form-group">
          <label className="form-label">Username</label>
          <input type="text" className="form-input" value={WP_CREDS.username} readOnly
            style={{ opacity: 0.6, cursor: 'not-allowed' }} />
        </div>

        <div className="form-group">
          <label className="form-label">Application Password</label>
          <input type="password" className="form-input" value={WP_CREDS.appPassword} readOnly
            style={{ opacity: 0.6, cursor: 'not-allowed' }} />
          <span className="form-hint">Credentials are hardcoded — contact your developer to update them.</span>
        </div>

        <div className="form-actions">
          <button className="btn-connect" onClick={handleReconnect} disabled={testing}>
            {testing ? 'Testing…' : 'Re-test & Reload'}
          </button>
        </div>

        {result && (
          <div className={`connect-result ${result.type}`}>{result.message}</div>
        )}
      </div>

      {/* ── Google Analytics / GSC Section ── */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24 }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          Google Analytics & Search Console
          {gConnected && (
            <span style={{ background: '#22c55e', color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20 }}>Connected</span>
          )}
        </h2>
        <p style={{ color: '#666', fontSize: 13, marginTop: 8, lineHeight: 1.6 }}>
          Hardcoded credentials for <strong style={{ color: '#6ec1b9' }}>softtop.tech</strong>.
          Click Connect to authorize your Google account and fetch live data for SM Reports and HF Reports.
        </p>
      </div>

      <div className="settings-form">
        <div className="settings-section-title">Google API Configuration</div>

        <div className="form-group">
          <label className="form-label">OAuth Client ID</label>
          <input type="text" className="form-input" value={cfg.clientId} readOnly
            style={{ opacity: 0.6, cursor: 'not-allowed' }} />
        </div>

        <div className="form-group">
          <label className="form-label">GA4 Property ID</label>
          <input type="text" className="form-input" value={cfg.propertyId} readOnly
            style={{ opacity: 0.6, cursor: 'not-allowed' }} />
        </div>

        <div className="form-group">
          <label className="form-label">GSC Site URL</label>
          <input type="text" className="form-input" value={cfg.siteUrl} readOnly
            style={{ opacity: 0.6, cursor: 'not-allowed' }} />
          <span className="form-hint">Credentials are hardcoded — contact your developer to update them.</span>
        </div>

        <div className="form-actions" style={{ display: 'flex', gap: 10 }}>
          <button className="btn-connect" onClick={handleGoogleConnect} disabled={gLoading}>
            {gLoading ? 'Connecting…' : gConnected ? 'Re-connect Google' : 'Connect Google Account'}
          </button>
          {gConnected && (
            <button className="btn-connect" onClick={handleGoogleDisconnect}
              style={{ background: 'transparent', border: '1px solid #e86060', color: '#e86060' }}>
              Disconnect
            </button>
          )}
        </div>

        {gResult && (
          <div className={`connect-result ${gResult.type}`}>{gResult.message}</div>
        )}
      </div>
    </div>
  )
}
