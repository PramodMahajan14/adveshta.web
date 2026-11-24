import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'
import { ArrowRight, LogOut, Search } from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/auth/authApi'
import { useAuth, type RouteState } from '@/auth/useAuth'
import type { Workspace } from '@/auth/types'
import { getErrorMessage } from '@/lib/api/errors'
import { session } from '@/lib/api/session'
import { cn } from '@/lib/cn'
import { Button, Spinner } from '@/components/auth-ui'

export function SelectWorkspacePage() {
  const { selectWorkspace, logout, user } = useAuth()
  const { from, switching } = (useLocation().state as RouteState | null) ?? {}
  const { data: workspaces = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['auth', 'workspaces'],
    queryFn: authApi.workspaces,
  })

  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [autoResolving, setAutoResolving] = useState(!switching)
  const autoRan = useRef(false)
  const lastUsed = session.getLastWorkspace()

  const enter = async (ws: Workspace) => {
    if (busyId) return
    setBusyId(ws.id)
    try {
      await selectWorkspace(ws.id, from)
    } catch (err) {
      toast.error(getErrorMessage(err))
      setBusyId(null)
      setAutoResolving(false)
    }
  }

  // Auto-entry (skipped when the user came from "Switch workspace"):
  // exactly one workspace → enter it; otherwise re-enter the last one used, if still available.
  useEffect(() => {
    if (autoRan.current || isLoading) return
    if (isError || switching) return setAutoResolving(false)
    autoRan.current = true
    const target = workspaces.length === 1 ? workspaces[0] : workspaces.find((w) => w.id === lastUsed)
    if (target) void enter(target)
    else setAutoResolving(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isError, workspaces])

  const ordered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...workspaces]
      .sort((a, b) => (a.id === lastUsed ? -1 : b.id === lastUsed ? 1 : a.name.localeCompare(b.name)))
      .filter((w) => !q || w.name.toLowerCase().includes(q))
  }, [workspaces, lastUsed, query])

  useEffect(() => setActive(0), [query])

  // ↑ / ↓ / Enter
  useEffect(() => {
    if (autoResolving) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') (e.preventDefault(), setActive((i) => Math.min(ordered.length - 1, i + 1)))
      else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((i) => Math.max(0, i - 1)))
      else if (e.key === 'Enter' && ordered[active]) void enter(ordered[active])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoResolving, ordered, active, busyId])

  if (isLoading || autoResolving) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
        <Spinner className="size-7" />
        <p className="text-[13px] text-fg-muted">{workspaces.length === 1 ? 'Setting up your workspace…' : 'Getting your workspaces…'}</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-[13px] text-fg-muted">We couldn't load your workspaces.</p>
        <Button variant="ghost" onClick={() => refetch()}>Try again</Button>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[.14em] text-brand-600">Step 2 of 2</div>
      <h2 className="m-0 mb-1.5 text-[22px] font-bold tracking-tight">Choose a workspace</h2>
      <p className="m-0 mb-5 text-[13.3px] text-fg-muted">
        {user ? `Signed in as ${user.email}. ` : ''}Pick where you want to work.
      </p>

      {workspaces.length > 5 && (
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search workspaces"
            className="h-10 w-full rounded-lg border border-line pl-[38px] pr-3 text-[13.5px] outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
          />
        </div>
      )}

      <ul className="m-0 list-none overflow-hidden rounded-xl border border-line p-0">
        {ordered.map((ws, i) => (
          <li key={ws.id} className={cn(i > 0 && 'border-t border-line')}>
            <button
              onClick={() => void enter(ws)}
              onMouseEnter={() => setActive(i)}
              disabled={busyId !== null}
              className={cn(
                'flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors disabled:opacity-60',
                i === active ? 'bg-brand-50' : 'bg-surface',
              )}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-[13px] font-bold text-brand-700">
                {ws.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{ws.name}</span>
                {ws.id === lastUsed && <span className="text-[11.5px] text-fg-subtle">Last used</span>}
              </span>
              {busyId === ws.id ? <Spinner className="size-4" /> : <ArrowRight className="size-4 text-fg-subtle" />}
            </button>
          </li>
        ))}
        {ordered.length === 0 && (
          <li className="p-6 text-center text-[13px] text-fg-muted">
            {workspaces.length === 0 ? 'No workspaces are linked to your account.' : 'No workspaces match your search.'}
          </li>
        )}
      </ul>

      <button onClick={() => void logout()} className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-fg-muted hover:text-fg">
        <LogOut className="size-3.5" /> Sign out
      </button>
    </div>
  )
}
