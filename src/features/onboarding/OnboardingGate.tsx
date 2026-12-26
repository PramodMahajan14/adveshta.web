import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/auth/store'
import { PageSpinner } from '@/components/auth-ui'
import { useOnboardingState } from './api'
import { loadDraft } from './storage'

/** Sends the owner of an organization that has not been set up to onboarding first. */
export function OnboardingGate() {
  const workspaceId = useAuthStore((s) => s.scopeId)
  const { data, isLoading } = useOnboardingState(workspaceId)

  if (isLoading) return <PageSpinner />
  // If the check itself fails, let the app open rather than locking the user out.
  if (workspaceId && data && !data.setupCompleted && data.canEdit && !loadDraft(workspaceId).skipped)
    return <Navigate to="/onboarding" replace />
  return <Outlet />
}
