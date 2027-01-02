import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '@/config/env'
import type { ApiEnvelope, AuthTokens } from '@/auth/types'
import { session } from './session'

export const api = axios.create({ baseURL: env.apiUrl, headers: { 'Content-Type': 'application/json' } })
/** No interceptors: used for the refresh call itself so it can never recurse. */
const bare = axios.create({ baseURL: env.apiUrl, headers: { 'Content-Type': 'application/json' } })

/* ── Hooks the AuthProvider wires up (avoids a circular import with the auth store) ────────────── */
let onAuthFailure: () => void = () => { }
let onWorkspaceRequired: () => void = () => { }
export const registerAuthFailureHandler = (fn: () => void) => (onAuthFailure = fn)
export const registerWorkspaceRequiredHandler = (fn: () => void) => (onWorkspaceRequired = fn)

/** Endpoints where a 401 means "bad credentials / dead token", not "access token expired". */
const NO_REFRESH = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh']

/* ── Refresh (single-flight, cross-tab safe) ─────────────────────────────────────────────────── */
/**
 * The API rotates refresh tokens and treats a replayed one as theft (it revokes every session).
 * So a refresh token must never be spent twice:
 *   • within a tab, concurrent callers share one in-flight request;
 *   • across tabs (shared localStorage), a Web Lock serialises refreshes and the second tab
 *     adopts the token the first one already obtained instead of refreshing again.
 */
let inflight: Promise<string> | null = null

export function refreshSession(staleAccessToken: string | null = null): Promise<string> {
  inflight ??= withRefreshLock(() => doRefresh(staleAccessToken)).finally(() => {
    inflight = null
  })
  return inflight
}

async function doRefresh(staleAccessToken: string | null): Promise<string> {
  const current = session.getAccessToken()
  if (current && current !== staleAccessToken && !session.isAccessExpired()) return current // another tab did it

  const refreshToken = session.getRefreshToken()
  if (!refreshToken) throw new Error('no-session')

  const res = await bare.post<ApiEnvelope<AuthTokens>>('/api/auth/refresh', { refreshToken })
  session.setTokens(res.data.data)
  return res.data.data.accessToken
}

function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request('adveshta-token-refresh', fn) : fn()
}

/* ── Interceptors ────────────────────────────────────────────────────────────────────────────── */
api.interceptors.request.use((config) => {
  const token = session.getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

type Retryable = InternalAxiosRequestConfig & { _retried?: boolean }

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<{ errors?: unknown }>) => {
    const config = error.config as Retryable | undefined
    const status = error.response?.status

    if (status === 401 && config && !config._retried && !NO_REFRESH.some((p) => config.url?.startsWith(p))) {
      if (!session.hasSession()) {
        onAuthFailure()
        return Promise.reject(error)
      }
      config._retried = true
      const staleToken = (config.headers.Authorization as string | undefined)?.replace(/^Bearer /, '') ?? null
      try {
        const fresh = await refreshSession(staleToken)
        config.headers.Authorization = `Bearer ${fresh}`
        return api(config) // retry exactly once with the new token
      } catch {
        onAuthFailure() // refresh itself failed → the session is over
        return Promise.reject(error)
      }
    }

    // User-level token hit a workspace-scoped endpoint: send them to pick a workspace.
    if (status === 403 && JSON.stringify(error.response?.data?.errors ?? '').includes('workspace_required')) {
      onWorkspaceRequired()
    }
    return Promise.reject(error)
  },
)

/** Unwraps the ApiResponse envelope. */
export const unwrap = <T>(res: { data: ApiEnvelope<T> }): T => res.data.data
