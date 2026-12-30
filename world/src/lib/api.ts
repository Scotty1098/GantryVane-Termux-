export type AccountUser = {
  id: string
  email: string
  displayName: string
  role: 'owner' | 'member'
  orgId: string
  orgRole: 'owner' | 'org_admin' | 'employee'
  accountType: 'company_admin' | 'employee'
  status: 'active' | 'pending' | 'suspended'
  orgStatus: 'approved' | 'pending' | 'suspended' | ''
  orgName: string
}

export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: string }

export const SESSION_EVENT = 'gv-session'
const TOKEN_KEY = 'gv_session_token'

const API_BASE = String(import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')

export function apiUrl(path: string): string {
  if (!API_BASE) return path
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

export function sessionToken(): string {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) }
  const token = sessionToken()
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

let cachedUser: AccountUser | null = null

export function currentUser(): AccountUser | null {
  return cachedUser
}

function remember(user: AccountUser | null): void {
  const same = cachedUser?.id === user?.id && cachedUser?.status === user?.status && cachedUser?.orgStatus === user?.orgStatus && cachedUser?.displayName === user?.displayName
  cachedUser = user
  if (!same) window.dispatchEvent(new Event(SESSION_EVENT))
}

function mapGantryUser(user: { id?: number | string; email?: string; role?: string } | null | undefined): AccountUser | null {
  if (!user || user.id == null || !user.email) return null
  return {
    id: String(user.id),
    email: user.email,
    displayName: user.email.split('@')[0] || 'GANTRY user',
    role: user.role === 'founder' ? 'owner' : 'member',
    orgId: 'gantry-personal',
    orgRole: 'employee',
    accountType: 'employee',
    status: 'active',
    orgStatus: 'approved',
    orgName: 'GANTRY Personal AI',
  }
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  try {
    const method = options.method || 'GET'
    const isAuthLogin = path === '/api/auth/login' && method === 'POST'
    const isAuthSignup = path === '/api/auth/signup' && method === 'POST'
    const requestPath = isAuthSignup ? '/api/auth/register' : path
    const body = options.body as { email?: string; password?: string } | undefined

    const response = await fetch(apiUrl(requestPath), {
      method: isAuthSignup ? 'POST' : method,
      credentials: 'include',
      headers: authHeaders(options.body === undefined ? undefined : { 'content-type': 'application/json' }),
      body: options.body === undefined ? undefined : JSON.stringify(
        isAuthLogin || isAuthSignup
          ? { email: body?.email, password: body?.password }
          : options.body
      ),
    })
    const data = await response.json().catch(() => ({})) as T & {
      error?: string
      token?: string
      user?: { id?: number | string; email?: string; role?: string } | AccountUser | null
      success?: boolean
    }
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      sessionStorage.setItem('gv_signin_notice', 'Please sign in again')
      window.location.href = '/#login-gantry'
      return { ok: false, status: 401, error: 'Please sign in again' }
    }
    if (!response.ok) return { ok: false, status: response.status, error: data.error || 'Request failed.' }

    if ((isAuthLogin || isAuthSignup) && data.token) {
      localStorage.setItem(TOKEN_KEY, data.token)
      if ((data as { refreshToken?: string }).refreshToken) {
        localStorage.setItem('gv_refresh_token', (data as { refreshToken?: string }).refreshToken || '')
      }
      const mapped = mapGantryUser(data.user as { id?: number | string; email?: string; role?: string })
      remember(mapped)
      return { ok: true, status: response.status, data: { ...(data as object), user: mapped } as T }
    }

    if (path === '/api/auth/me' && method === 'GET') {
      const mapped = mapGantryUser(data.user as { id?: number | string; email?: string; role?: string })
      remember(mapped)
      return { ok: true, status: response.status, data: { user: mapped } as T }
    }

    return { ok: true, status: response.status, data }
  } catch {
    return { ok: false, status: 0, error: 'The server is not reachable. Local guest mode still works in this browser.' }
  }
}

export async function refreshSession(): Promise<AccountUser | null> {
  if (!sessionToken()) {
    remember(null)
    return null
  }
  const result = await api<{ user: AccountUser | null }>('/api/auth/me')
  remember(result.ok ? result.data.user : null)
  return cachedUser
}

export async function signOut(): Promise<void> {
  await api('/api/auth/logout', { method: 'POST', body: {} })
  localStorage.removeItem(TOKEN_KEY)
  remember(null)
}

export function setSessionUser(user: AccountUser | null): void {
  remember(user)
}

const PUBLIC_EMAIL_DOMAINS = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'aol.com', 'mail.com', 'live.com'])

export function publicEmailProblem(email: string): string {
  const domain = email.trim().toLowerCase().split('@')[1] ?? ''
  if (PUBLIC_EMAIL_DOMAINS.has(domain)) return 'Personal free-email addresses cannot create or join an organization account. Use a work email or an invite code.'
  return ''
}

export function passwordStrength(password: string): { label: string; score: number } {
  if (!password) return { label: 'Enter a password', score: 0 }
  if (password.length < 8) return { label: 'Too short', score: 1 }
  let score = 2
  if (password.length >= 15) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1
  if (score >= 5) return { label: 'Strong', score }
  if (score >= 3) return { label: 'Fair', score }
  return { label: 'Usable', score }
}
