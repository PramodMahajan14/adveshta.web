import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRightLeft, ChevronRight } from 'lucide-react'
import { useAuth, type RouteState } from '@/auth/useAuth'
import { BRAND } from '@/config/brand'
import { Avatar } from '@/components/ui/Avatar'
import { DropdownMenu, MenuDivider, MenuItem } from '@/components/ui/DropdownMenu'
import { cn } from '@/lib/cn'
import { useUiStore } from '@/store/useUiStore'
import { NAV, activeKeysForPath } from './nav'

export function Sidebar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, workspace, logout } = useAuth()
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const mobileOpen = useUiStore((s) => s.mobileNavOpen)
  const setMobileNav = useUiStore((s) => s.setMobileNav)

  const { itemKey: activeItem } = activeKeysForPath(NAV, pathname)
  const [openGroup, setOpenGroup] = useState<string | null>(activeItem ?? null)
  useEffect(() => { if (activeItem) setOpenGroup(activeItem) }, [activeItem])

  const name = user?.name ?? 'Account'
  const switchWorkspace = () => navigate('/auth/select-workspace', { state: { switching: true } satisfies RouteState })

  const linkClass = (isActive: boolean) =>
    cn(
      'flex items-center gap-[11px] px-2.5 py-2 rounded-sm text-[13.3px] font-medium mb-1.5 transition-colors',
      collapsed && 'justify-center px-0',
      isActive ? 'bg-brand-50 text-brand-600' : 'text-fg-muted hover:bg-sunken hover:text-fg',
    )

  return (
    <>
      <div className={cn('fixed inset-0 z-50 bg-scrim lg:hidden transition-opacity', mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none')} onClick={() => setMobileNav(false)} />
      <aside
        className={cn(
          'bg-surface border-r border-line flex flex-col shrink-0 sticky top-0 h-[var(--app-vh)] z-50 transition-[width,transform] duration-200',
          collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
          'max-lg:fixed max-lg:left-0 max-lg:top-0 max-lg:shadow-lg',
          mobileOpen ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full',
        )}
      >
        <div className={cn('h-topbar flex items-center gap-2.5 border-b border-line shrink-0', collapsed ? 'justify-center px-2' : 'px-4')}>
          <img src={BRAND.logoMark} alt="" className="h-8 w-auto shrink-0" draggable={false} />
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <b className="block truncate text-[14.5px]">{BRAND.name}</b>
              <small className="block truncate text-[11px] text-fg-subtle">{workspace?.name ?? 'Workspace'}</small>
            </span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pt-3 pb-5">
          {NAV.map((group, gi) => (
            <div key={gi} className="mb-1">
              {group.label && !collapsed && (
                <div className="text-[10.5px] font-bold uppercase tracking-[.08em] text-fg-subtle px-2.5 pt-3.5 pb-1.5 whitespace-nowrap">{group.label}</div>
              )}
              {group.items.map((item) => {
                if (item.children && collapsed) {
                  return (
                    <DropdownMenu
                      key={item.key} anchorClassName="block w-full" align="start"
                      trigger={<button type="button" title={item.label} aria-label={item.label} className={cn(linkClass(item.key === activeItem), 'w-full')}><item.icon className="size-[18px] shrink-0 opacity-85" /></button>}
                    >
                      {item.children.map((leaf) => (
                        <MenuItem key={leaf.key} className={cn(pathname.startsWith(leaf.to) && 'text-brand-600')} onClick={() => { navigate(leaf.to); setMobileNav(false) }}>{leaf.label}</MenuItem>
                      ))}
                    </DropdownMenu>
                  )
                }
                if (item.children) {
                  const isOpen = openGroup === item.key
                  return (
                    <div key={item.key}>
                      <button type="button" onClick={() => setOpenGroup(isOpen ? null : item.key)} className={cn(linkClass(item.key === activeItem), 'w-full')}>
                        <item.icon className="size-[18px] shrink-0 opacity-85" />
                        <span className="flex-1 text-left truncate">{item.label}</span>
                        <ChevronRight className={cn('size-3.5 opacity-60 transition-transform', isOpen && 'rotate-90')} />
                      </button>
                      <div className={cn('overflow-hidden transition-[max-height] duration-200 pl-[29px]', isOpen ? 'max-h-[600px]' : 'max-h-0')}>
                        {item.children.map((leaf) => (
                          <NavLink key={leaf.key} to={leaf.to} onClick={() => setMobileNav(false)}
                            className={({ isActive }) => cn('block px-2.5 py-[7px] rounded-sm text-[12.8px] font-medium mb-1 transition-colors', isActive ? 'bg-brand-50 text-brand-600' : 'text-fg-muted hover:bg-sunken hover:text-fg')}>
                            <span className="truncate">{leaf.label}</span>
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  )
                }
                return (
                  <NavLink key={item.key} to={item.to || '#'} onClick={() => setMobileNav(false)} className={({ isActive }) => linkClass(isActive)}>
                    <item.icon className="size-[18px] shrink-0 opacity-85" />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3 shrink-0 overflow-visible">
          <DropdownMenu
            anchorClassName="block w-full" align="start"
            trigger={
              <button className={cn('w-full flex items-center gap-2.5 px-2 py-2 rounded-sm cursor-pointer hover:bg-sunken transition-colors', collapsed && 'justify-center px-0')}>
                <Avatar name={name} size="sm" />
                {!collapsed && (
                  <>
                    <span className="flex-1 leading-tight text-left truncate"><b className="block text-[12.7px] truncate">{name}</b></span>
                    <ChevronRight className="size-3.5 text-fg-subtle shrink-0" />
                  </>
                )}
              </button>
            }
          >
            <MenuItem icon={<ArrowRightLeft />} onClick={switchWorkspace}>Switch workspace</MenuItem>
            <MenuDivider />
            <MenuItem danger onClick={() => void logout()}>Log out</MenuItem>
          </DropdownMenu>
        </div>
      </aside>
    </>
  )
}
