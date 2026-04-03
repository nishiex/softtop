/**
 * Google OAuth2 via GIS + gapi.client for API calls
 * Uses gapi.client to avoid CORS issues with GA4 & GSC APIs
 */

const SCOPES = [
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/webmasters.readonly',
].join(' ')

/* ── Hardcoded Google credentials ── */
const GOOGLE_CREDS = {
  clientId:   '128038927066-f4puck3l6gcsc4bb1co59t1e3ge7bmei.apps.googleusercontent.com',
  propertyId: '452132263',
  siteUrl:    'https://www.softtop.tech',
}

const STORAGE_KEYS = {
  token:      'google_access_token',
  tokenExp:   'google_token_expiry',
}

/* ── helpers ── */

export function getConfig() {
  return { ...GOOGLE_CREDS }
}

export function saveConfig() {}

export function getToken() {
  const token  = localStorage.getItem(STORAGE_KEYS.token)
  const expiry = Number(localStorage.getItem(STORAGE_KEYS.tokenExp) || 0)
  if (token && Date.now() < expiry) return token
  localStorage.removeItem(STORAGE_KEYS.token)
  localStorage.removeItem(STORAGE_KEYS.tokenExp)
  return null
}

export function isConnected() {
  return !!getToken()
}

export function disconnect() {
  localStorage.removeItem(STORAGE_KEYS.token)
  localStorage.removeItem(STORAGE_KEYS.tokenExp)
}

/* ── Load GIS script ── */

let gisLoaded = false

function loadGisScript() {
  return new Promise((resolve, reject) => {
    if (gisLoaded || window.google?.accounts?.oauth2) {
      gisLoaded = true
      return resolve()
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => { gisLoaded = true; resolve() }
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'))
    document.head.appendChild(script)
  })
}

/* ── Load gapi client ── */

let gapiLoaded = false

function loadGapiScript() {
  return new Promise((resolve, reject) => {
    if (gapiLoaded || (window.gapi && window.gapi.client)) {
      gapiLoaded = true
      return resolve()
    }
    const script = document.createElement('script')
    script.src = 'https://apis.google.com/js/api.js'
    script.async = true
    script.defer = true
    script.onload = () => {
      window.gapi.load('client', {
        callback: () => { gapiLoaded = true; resolve() },
        onerror: () => reject(new Error('Failed to load gapi.client')),
      })
    }
    script.onerror = () => reject(new Error('Failed to load gapi script'))
    document.head.appendChild(script)
  })
}

/** Ensure gapi.client is loaded and has the token set */
export async function ensureGapi(token) {
  await loadGapiScript()
  window.gapi.client.setToken({ access_token: token })
}

/* ── OAuth2 sign-in ── */

export async function signIn() {
  await Promise.all([loadGisScript(), loadGapiScript()])

  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CREDS.clientId,
      scope: SCOPES,
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error))
          return
        }
        const token  = response.access_token
        const expiry = Date.now() + (response.expires_in * 1000)
        localStorage.setItem(STORAGE_KEYS.token,    token)
        localStorage.setItem(STORAGE_KEYS.tokenExp, String(expiry))
        // Set token on gapi client
        window.gapi.client.setToken({ access_token: token })
        resolve(token)
      },
      error_callback: (err) => {
        reject(new Error(err.message || 'OAuth sign-in cancelled'))
      },
    })

    client.requestAccessToken()
  })
}
