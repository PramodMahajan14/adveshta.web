import type { ReactNode } from 'react'
import { usePermission } from './access'

interface CanProps {
  /** Permission key(s). Holding ANY grants; `all` requires every one. */
  permission: string | readonly string[]
  all?: boolean
  children: ReactNode
  fallback?: ReactNode
}

/** Renders children only when the session holds the permission(s). */
export function Can({ permission, all, children, fallback = null }: CanProps) {
  return <>{usePermission(permission, { all }) ? children : fallback}</>
}
