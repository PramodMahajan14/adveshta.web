import { useNavigate, type Location } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { session } from '@/lib/api/session'
import { authApi } from './authApi'
import { useAccess } from './access'
import { useAuthStore } from './store'
import { AuthStage, type LoginPayload, type RegisterPayload } from './types'

export interface RouteState {
  from?: Location
  /** Opened from "Switch workspace": show the picker instead of auto-entering. */
  switching?: boolean
  email?: string
  notice?: string
}

/** Consumer-facing auth API: read state from here, run actions from here. */
export function useAuth() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const store = useAuthStore()
  const access = useAccess()

  const login = async (payload: LoginPayload, from?: Location) => {
    const tokens = await authApi.login(payload)
    session.setTokens(tokens, payload.remember ?? true)
    qc.clear()
    store.setStage(AuthStage.AUTHENTICATED)
    navigate('/auth/select-workspace', { replace: true, state: { from } satisfies RouteState })
  }

  const register = async (payload: RegisterPayload) => {
    await authApi.register(payload)
    navigate('/auth/login', {
      replace: true,
      state: { email: payload.email, notice: 'Workspace created. Sign in to continue.' } satisfies RouteState,
    })
  }

  const selectWorkspace = async (workspaceId: string, from?: Location) => {
    const tokens = await authApi.selectWorkspace(workspaceId)
    // Drop every cached query BEFORE flipping the stage so nothing leaks across the workspace boundary.
    qc.clear()
    store.startWorkspace(workspaceId)
    session.setTokens(tokens)
    session.setLastWorkspace(workspaceId)
    store.setStage(AuthStage.TENANT_SCOPED)
    navigate(from?.pathname && !from.pathname.startsWith('/auth') ? from.pathname : '/dashboard', { replace: true })
  }

  const logout = async () => {
    if (session.hasSession()) {
      try {
        await authApi.logout()
      } catch {
        /* best effort: clear client state regardless */
      }
    }
    session.clear()
    qc.clear()
    store.reset()
    navigate('/auth/login', { replace: true })
  }

  return {
    stage: store.stage,
    booting: store.booting,
    user: store.user,
    workspace: store.workspace,
    roles: store.roles,
    permissions: store.permissions,
    can: access.can,
    canAll: access.canAll,
    accessReady: access.ready,
    login,
    register,
    selectWorkspace,
    logout,
  }
}
