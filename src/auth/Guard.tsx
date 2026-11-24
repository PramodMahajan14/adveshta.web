import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageSpinner } from '@/components/auth-ui'
import { useAuthStore } from './store'
import { AuthStage, stageAtLeast, type AuthStageType } from './types'

interface GuardProps {
  minStage?: AuthStageType
  /** Bounce already-signed-in users away (used on login / register). */
  redirectIfAuthenticated?: boolean
}

export function Guard({ minStage = AuthStage.TENANT_SCOPED, redirectIfAuthenticated = false }: GuardProps) {
  const stage = useAuthStore((s) => s.stage)
  const booting = useAuthStore((s) => s.booting)
  const location = useLocation()

  if (booting) return <PageSpinner />

  if (redirectIfAuthenticated) {
    if (stageAtLeast(stage, AuthStage.AUTHENTICATED)) {
      return <Navigate to={stageAtLeast(stage, AuthStage.TENANT_SCOPED) ? '/dashboard' : '/auth/select-workspace'} replace />
    }
    return <Outlet />
  }

  if (!stageAtLeast(stage, minStage)) {
    // Signed in but no workspace yet (e.g. a bookmark): pick one instead of logging in again.
    if (minStage === AuthStage.TENANT_SCOPED && stageAtLeast(stage, AuthStage.AUTHENTICATED)) {
      return <Navigate to="/auth/select-workspace" replace state={{ from: location }} />
    }
    return <Navigate to="/auth/login" replace state={{ from: location }} />
  }
  return <Outlet />
}
