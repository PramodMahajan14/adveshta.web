import { useAuth } from '@/auth/useAuth'

export function DashboardPage() {
  const { user, workspace } = useAuth()

  return (
    <div>
      <h1 className="m-0 mb-1 text-[22px] font-bold tracking-tight">Hello, {user?.firstName ?? '…'}</h1>
      <p className="m-0 mb-6 text-[13.5px] text-fg-muted">You're working in <b>{workspace?.name}</b>.</p>
    </div>
  )
}
