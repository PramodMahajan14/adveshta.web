import { Outlet } from 'react-router-dom'
import { BrandLogo, LotusMark } from '@/components/LotusMark'

export function AuthLayout() {
  return (
    <div className="grid min-h-[var(--app-vh)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col items-center justify-center gap-8 p-12 text-center lg:flex" style={{ background: 'var(--panel)' }}>
        <BrandLogo className="w-full max-w-[340px]" />
        <p className="m-0 max-w-sm text-[14px] leading-relaxed text-fg-muted">
          Every workspace is isolated: you only ever see the data of the workspace you sign in to.
        </p>
      </aside>

      <main className="flex flex-col items-center justify-center bg-surface px-6 py-12">
        <div className="w-full max-w-[400px]">
          {/* The side panel is hidden on small screens, so show the mark above the form there. */}
          <LotusMark className="mb-8 h-14 w-auto lg:hidden" />
          <Outlet />
        </div>
      </main>
    </div>
  )
}
