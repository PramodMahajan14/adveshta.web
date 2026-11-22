import { useAuth } from '@/auth/useAuth'
import { Spinner } from '@/components/ui'

export function DashboardPage() {
  const { user, workspace, roles, permissions, accessReady } = useAuth()

  return (
    <div>
      <h1 className="m-0 mb-1 text-[22px] font-bold tracking-tight">Hello, {user?.firstName ?? '…'}</h1>
      <p className="m-0 mb-6 text-[13.5px] text-fg-muted">You're working in <b>{workspace?.name}</b>.</p>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="m-0 mb-3 text-[14px] font-semibold">Your access in this workspace</h2>
        {!accessReady ? (
          <Spinner />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {roles.length === 0 && <span className="text-[13px] text-fg-muted">No roles assigned.</span>}
              {roles.map((r) => (
                <span key={r} className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[12px] font-semibold text-brand-700">{r}</span>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((p) => (
                <code key={p} className="rounded bg-sunken px-2 py-0.5 text-[11.5px] text-fg-muted">{p}</code>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
