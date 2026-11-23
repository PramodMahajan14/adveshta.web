import { create } from 'zustand'
import { AuthStage, type AuthStageType, type AuthUser, type Workspace } from './types'

interface AuthState {
  stage: AuthStageType
  /** True while the initial session restore is running (guards render a spinner, not a redirect). */
  booting: boolean
  user: AuthUser | null
  workspace: Workspace | null
  /** Workspace id the current token is scoped to; keys the /me query so a workspace switch refetches. */
  scopeId: string | null

  setBooting: (v: boolean) => void
  setStage: (s: AuthStageType) => void
  setUser: (u: AuthUser | null) => void
  setWorkspace: (w: Workspace | null) => void
  /** Begin using a (new) workspace. */
  startWorkspace: (id: string | null) => void
  reset: () => void
}

const initial = {
  stage: AuthStage.UNAUTHENTICATED as AuthStageType,
  user: null,
  workspace: null,
  scopeId: null as string | null,
}

export const useAuthStore = create<AuthState>((set) => ({
  ...initial,
  booting: true,
  setBooting: (booting) => set({ booting }),
  setStage: (stage) => set({ stage }),
  setUser: (user) => set({ user }),
  setWorkspace: (workspace) => set({ workspace }),
  startWorkspace: (scopeId) => set({ scopeId, workspace: null }),
  reset: () => set({ ...initial }),
}))
