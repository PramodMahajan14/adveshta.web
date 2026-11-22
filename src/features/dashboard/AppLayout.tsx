import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ChevronsUpDown, LogOut } from 'lucide-react'
import { Can } from '@/auth/Can'
import { PERMISSIONS } from '@/auth/permissions'
import { useAuth, type RouteState } from '@/auth/useAuth'
import { BRAND } from '@/config/brand'
import { cn } from '@/lib/cn'

const link = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-lg px-3 py-1.5 text-[13px] font-medium', isActive ? 'bg-brand-50 text-brand-700' : 'text-fg-muted hover:bg-sunken')

export function AppLayout() {
  const { user, workspace, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-line bg-surface px-5">
        <span className="flex items-center gap-2 text-[15px] font-bold">
          <img src={BRAND.logoMark} alt="" className="h-7 w-auto" draggable={false} />
          {BRAND.name}
        </span>

        <nav className="ml-4 flex gap-1">
          <NavLink to="/dashboard" className={link}>Dashboard</NavLink>
          <Can permission={PERMISSIONS.employee.view}>
            <NavLink to="/employees" className={link}>Employees</NavLink>
          </Can>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => navigate('/auth/select-workspace', { state: { switching: true } satisfies RouteState })}
            className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-sunken"
            title="Switch workspace"
          >
            {workspace?.name || '…'} <ChevronsUpDown className="size-3.5 text-fg-subtle" />
          </button>
          <span className="hidden text-[13px] text-fg-muted sm:block">{user?.name}</span>
          <button onClick={() => void logout()} className="rounded-lg p-2 text-fg-muted hover:bg-sunken" aria-label="Sign out" title="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-6">
        <Outlet />
      </main>
    </div>
  )
}
