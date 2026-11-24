import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { ConfirmHost } from '@/components/overlays/ConfirmHost'
import { WindowHost } from '@/components/overlays/WindowHost'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout() {
  // pam-grid keeps one persistent `.pam-tooltip` and only hides it on mouseleave; a click that opens a
  // dropdown or window loses that event and the tooltip sticks, so force-hide it on press/scroll/Escape.
  useEffect(() => {
    const hide = () => document.querySelectorAll<HTMLElement>('.pam-tooltip').forEach((el) => { el.style.opacity = '0' })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    window.addEventListener('pointerdown', hide, true)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', hide, true)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])

  return (
    <div className="flex h-[var(--app-vh)] overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar />
        {/* Single scroll container: html/body never scroll, so there is no second scrollbar. */}
        <main className="flex-1 w-full mx-auto overflow-y-auto px-[26px] pt-[22px] pb-[60px] max-lg:px-3.5 max-lg:pt-4 max-lg:pb-10 max-sm:px-2 max-sm:pt-3">
          <Outlet />
        </main>
      </div>
      <WindowHost />
      <ConfirmHost />
    </div>
  )
}
