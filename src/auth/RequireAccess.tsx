import { Navigate, Outlet } from 'react-router-dom'
import { toast } from 'sonner'
import { PageSpinner } from '@/components/ui'
import { useAccess } from './access'

interface Props {
  permission: string | readonly string[]
  all?: boolean
  redirectTo?: string
}

/**
 * Route-level gate: waits for permissions to load, then renders the child routes or redirects.
 * A convenience only: the API enforces access regardless.
 */
export function RequireAccess({ permission, all, redirectTo = '/dashboard' }: Props) {
  const { can, canAll, ready } = useAccess()
  if (!ready) return <PageSpinner inline />

  const list = typeof permission === 'string' ? [permission] : permission
  if (!(all ? canAll(list) : can(list))) {
    toast.error("You don't have access to that area.")
    return <Navigate to={redirectTo} replace />
  }
  return <Outlet />
}
