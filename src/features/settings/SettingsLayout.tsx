import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { SETTINGS_SECTIONS } from './sections'

export function SettingsLayout() {
  return (
    <>
      <h1 className="m-0 mb-3 text-[20px] font-bold tracking-[-.015em]">Settings</h1>
      <nav aria-label="Settings" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {SETTINGS_SECTIONS.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={`/settings/${path}`}
            className={({ isActive }) =>
              cn(
                '-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-[12.8px] font-semibold',
                isActive ? 'border-brand-500 text-brand-600' : 'border-transparent text-fg-muted hover:text-fg',
              )
            }
          >
            <Icon className="size-3.5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
