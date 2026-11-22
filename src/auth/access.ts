import { useMemo } from 'react'
import { useAuthStore } from './store'

type OneOrMany = string | readonly string[]
const asList = (v: OneOrMany): readonly string[] => (typeof v === 'string' ? [v] : v)

/**
 * The one place the UI asks "may the current user do X?". This only decides what to *show*;
 * the API enforces every permission regardless (a hidden button is not a security control).
 */
export function useAccess() {
  const permissions = useAuthStore((s) => s.permissions)
  const loaded = useAuthStore((s) => s.accessLoaded)

  return useMemo(() => {
    const set = new Set(permissions)
    return {
      /** Holds at least one of the given permission(s). */
      can: (perm: OneOrMany) => asList(perm).some((p) => set.has(p)),
      /** Holds every one of the given permissions. */
      canAll: (perms: readonly string[]) => perms.every((p) => set.has(p)),
      ready: loaded,
    }
  }, [permissions, loaded])
}

export function usePermission(perm: OneOrMany, opts?: { all?: boolean }) {
  const { can, canAll } = useAccess()
  return opts?.all ? canAll(asList(perm)) : can(perm)
}
