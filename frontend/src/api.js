// API klientas: žetonų saugojimas, Authorization antraštė ir automatinis access žetono atnaujinimas per refresh žetoną.
export const BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '')

const K_ACCESS = 'inktrack.access'
const K_REFRESH = 'inktrack.refresh'
const K_USER = 'inktrack.user'

const store = {
  get(k) { try { return localStorage.getItem(k) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, v) } catch { /* privatus režimas */ } },
  del(k) { try { localStorage.removeItem(k) } catch { /* privatus režimas */ } },
}

export const tokens = {
  get access() { return store.get(K_ACCESS) },
  get refresh() { return store.get(K_REFRESH) },
  get user() { try { return JSON.parse(store.get(K_USER)) } catch { return null } },
  save(d) {
    store.set(K_ACCESS, d.access_token)
    store.set(K_REFRESH, d.refresh_token)
    if (d.user) store.set(K_USER, JSON.stringify(d.user))
  },
  saveUser(u) { store.set(K_USER, JSON.stringify(u)) },
  clear() { store.del(K_ACCESS); store.del(K_REFRESH); store.del(K_USER) },
}

export class ApiError extends Error {
  constructor(status, data) {
    super((data && data.message) || `Klaida ${status}`)
    this.status = status
    this.errors = (data && data.errors) || {}
  }
}

// Vienu metu vykdoma tik viena refresh užklausa (refresh žetonas vienkartinis – rotuojamas)
let refreshing = null
function refreshTokens() {
  const rt = tokens.refresh
  if (!rt) return Promise.reject(new ApiError(401, { message: 'Nėra refresh žetono' }))
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refresh_token: rt }),
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new ApiError(r.status, d)
        tokens.save(d)
        return d
      })
      .finally(() => { refreshing = null })
  }
  return refreshing
}

function sessionLost() {
  tokens.clear()
  window.dispatchEvent(new Event('inktrack:session-lost'))
}

async function request(method, path, { body, auth = true, retry = true } = {}) {
  const headers = { Accept: 'application/json' }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`

  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(typeof body === 'function' ? body() : body),
    })
  } catch {
    throw new ApiError(0, { message: 'Nepavyko prisijungti prie serverio. Patikrinkite ryšį.' })
  }

  // Access žetonas pasibaigė: bandome vieną kartą atnaujinti ir pakartoti užklausą
  if (res.status === 401 && auth && retry && tokens.refresh) {
    try {
      await refreshTokens()
    } catch {
      sessionLost()
      throw new ApiError(401, { message: 'Sesija pasibaigė. Prisijunkite iš naujo.' })
    }
    return request(method, path, { body, auth, retry: false })
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

export const api = {
  get: (p, o) => request('GET', p, o),
  post: (p, body, o) => request('POST', p, { ...o, body }),
  put: (p, body, o) => request('PUT', p, { ...o, body }),
  del: (p, o) => request('DELETE', p, o),
}

export function qs(params) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) q.set(k, v) })
  const s = q.toString()
  return s ? `?${s}` : ''
}

// JWT payload dekodavimas (tik rodymui; autorizaciją vykdo serveris)
export function decodeJwt(t) {
  try {
    const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(decodeURIComponent(escape(atob(p))))
  } catch { return null }
}
