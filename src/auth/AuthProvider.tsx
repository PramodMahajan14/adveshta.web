import { useEffect, useRef, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { registerAuthFailureHandler, registerWorkspaceRequiredHandler, refreshSession } from '@/lib/api/client'
import { SESSION_KEYS, session } from '@/lib/api/session'
import { authApi } from './authApi'
import { useAuthStore } from './store'
import { AuthStage, stageAtLeast, type Me } from './types'

export const meQueryKey = ['auth', 'me'] as const

export const toAuthUser = (me: Me) => ({
  id: me.userId,
  email: me.email,
  firstName: me.firstName,
  lastName: me.lastName,
  name: `${me.firstName} ${me.lastName}`.trim() || me.email,
  isRoot: me.isRoot,
})

/**
 * Owns every auth-session transition:
 *   1. wires the API client's failure hooks,
 *   2. restores the session on page load,
 *   3. hydrates user / workspace / permissions from `GET /auth/me` (the server's view, not the token's),
 *   4. keeps tabs in sync (logout in one tab logs out the others).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const { setBooting, setStage, setUser, setWorkspace, setAccess, startWorkspace, reset } = useAuthStore()
  const booted = useRef(false)

  // 1. API client hooks
  useEffect(() => {
    registerAuthFailureHandler(() => {
      session.clear()
      qc.clear()
      reset() // Guard sees UNAUTHENTICATED and redirects to /auth/login
    })
    registerWorkspaceRequiredHandler(() => {
      if (useAuthStore.getState().stage === AuthStage.TENANT_SCOPED) setStage(AuthStage.AUTHENTICATED)
    })
  }, [qc, reset, setStage])

  // 2. Boot: restore the session (once — StrictMode runs effects twice in dev)
  useEffect(() => {
    if (booted.current) return
    booted.current = true
    void (async () => {
      try {
        if (!session.hasSession()) throw new Error('no-session')
        if (session.isAccessExpired()) await refreshSession() // refresh keeps the workspace scope
        startWorkspace(session.getOrg())
        setStage(session.getOrg() ? AuthStage.TENANT_SCOPED : AuthStage.AUTHENTICATED)
      } catch {
        session.clear()
        reset()
      } finally {
        setBooting(false)
      }
    })()
  }, [reset, setBooting, setStage, startWorkspace])

  // 3. Hydrate from /me
  const stage = useAuthStore((s) => s.stage)
  const scopeId = useAuthStore((s) => s.scopeId)
  const meQ = useQuery({
    queryKey: [...meQueryKey, stage, scopeId],
    queryFn: authApi.me,
    enabled: stageAtLeast(stage, AuthStage.AUTHENTICATED),
    staleTime: 60_000,
  })
  useEffect(() => {
    const me = meQ.data
    if (!me) return
    setUser(toAuthUser(me))
    if (me.organizationId) {
      setWorkspace({ id: me.organizationId, name: me.organizationName ?? '' })
      setAccess(me.roles, me.permissions)
      session.setLastWorkspace(me.organizationId)
    } else if (useAuthStore.getState().stage === AuthStage.TENANT_SCOPED) {
      // The token claims a workspace the server no longer grants: fall back to the picker.
      setWorkspace(null)
      setStage(AuthStage.AUTHENTICATED)
    }
  }, [meQ.data, setUser, setWorkspace, setAccess, setStage])

  // 4. Cross-tab sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEYS.refresh && e.newValue === null) {
        qc.clear()
        reset() // signed out in another tab
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [qc, reset])

  return <>{children}</>
}
