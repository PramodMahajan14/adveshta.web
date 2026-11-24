import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { IconButton } from '@/components/ui/IconButton'
import { Switch } from '@/components/ui/Switch'
import { useBreadcrumbStore } from '@/store/useBreadcrumbStore'
import { useUiStore } from '@/store/useUiStore'
import { Breadcrumb } from './PageHeader'
import { NAV, crumbsForPath } from './nav'

export function Topbar() {
  const theme = useUiStore((s) => s.theme)
  const toggleTheme = useUiStore((s) => s.toggleTheme)
  const setMobileNav = useUiStore((s) => s.setMobileNav)
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)

  // A page's own trail (published via PageHeader) wins; otherwise derive one from the menu + URL.
  const { pathname } = useLocation()
  const published = useBreadcrumbStore((s) => s.crumbs)
  const crumbs = published.length > 0 ? published : crumbsForPath(NAV, pathname)

  return (
    <header className="h-topbar shrink-0 sticky top-0 z-30 flex items-center gap-3 px-5 border-b border-line bg-surface">
      <IconButton aria-label="Menu" icon={<Menu />} className="lg:hidden" onClick={() => setMobileNav(true)} />
      <IconButton
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        icon={collapsed ? <PanelLeftOpen className="text-fg-muted" /> : <PanelLeftClose className="text-fg-muted" />}
        className="max-lg:hidden -ml-2"
        onClick={toggleSidebar}
      />
      <Breadcrumb items={crumbs} className="min-w-0 flex-1 overflow-hidden whitespace-nowrap max-md:hidden" />
      <div className="ml-auto flex items-center gap-3">
        <Switch checked={theme === 'dark'} onChange={toggleTheme} aria-label="Toggle theme" knobIcon={theme === 'dark' ? <Moon /> : <Sun />} />
      </div>
    </header>
  )
}
