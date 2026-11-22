import type { AuthTokens } from '@/auth/types'

/**
 * Token persistence. The API returns refresh tokens in the response body (not an httpOnly cookie),
 * so they live in web storage:
 *   remember = true  → localStorage   (survives browser restart, shared across tabs)
 *   remember = false → sessionStorage (this tab only)
 * XSS caveat: any script on the page can read these. Keep the app free of unsanitised HTML, and
 * keep access tokens short-lived (API: Jwt:ExpiresInMinutes).
 */
const K = {
  access: 'adv.access',
  accessExp: 'adv.accessExp',
  refresh: 'adv.refresh',
  org: 'adv.org',
  remember: 'adv.remember',
  lastWorkspace: 'adv.lastWorkspace',
} as const

const safe = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn()
  } catch {
    return fallback
  }
}

const remembered = () => safe(() => localStorage.getItem(K.remember) !== '0', true)
const target = (): Storage => (remembered() ? localStorage : sessionStorage)
const read = (key: string) => safe(() => localStorage.getItem(key) ?? sessionStorage.getItem(key), null)

function clearTokenKeys() {
  safe(() => {
    for (const s of [localStorage, sessionStorage]) {
      for (const k of [K.access, K.accessExp, K.refresh, K.org]) s.removeItem(k)
    }
  }, undefined)
}

export const session = {
  getAccessToken: () => read(K.access),
  getRefreshToken: () => read(K.refresh),
  getOrg: () => read(K.org),
  hasSession: () => !!read(K.refresh),

  /** True when there is no access token, or it expires within `skewMs`. */
  isAccessExpired(skewMs = 15_000) {
    const exp = read(K.accessExp)
    if (!read(K.access) || !exp) return true
    return new Date(exp).getTime() - skewMs <= Date.now()
  },

  /** Persist a token pair. Pass `remember` on login; omit it (refresh / select-workspace) to keep the current mode. */
  setTokens(tokens: AuthTokens, remember?: boolean) {
    safe(() => {
      if (remember !== undefined) localStorage.setItem(K.remember, remember ? '1' : '0')
      clearTokenKeys()
      const s = target()
      s.setItem(K.access, tokens.accessToken)
      s.setItem(K.accessExp, tokens.accessTokenExpiresAt)
      s.setItem(K.refresh, tokens.refreshToken)
      if (tokens.organizationId) s.setItem(K.org, tokens.organizationId)
    }, undefined)
  },

  /** Last workspace the user opened (used for auto-entry on the next login). */
  getLastWorkspace: () => safe(() => localStorage.getItem(K.lastWorkspace), null),
  setLastWorkspace: (id: string) => safe(() => localStorage.setItem(K.lastWorkspace, id), undefined),

  clear: clearTokenKeys,
}

export const SESSION_KEYS = K
