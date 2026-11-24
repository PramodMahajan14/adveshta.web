import { Fragment, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { useBreadcrumbStore } from '@/store/useBreadcrumbStore'

export interface Crumb {
  label: ReactNode
  to?: string
}

export interface PageHeaderProps {
  breadcrumb?: Crumb[]
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}

/** Home / Section / Current-page trail — shared by PageHeader and anywhere
 *  else (e.g. InfrastructureTab's own header, in fullscreen) that needs the
 *  same trail but PageHeader itself isn't visible. */
export function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  if (items.length === 0) return null
  return (
    <div className={cn('flex items-center gap-1.5 text-[12.5px] text-fg-subtle', className)}>
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="opacity-60">/</span>}
          {c.to ? (
            <Link to={c.to} className="hover:text-fg transition-colors">
              {c.label}
            </Link>
          ) : (
            <span className="text-fg-muted font-semibold">{c.label}</span>
          )}
        </Fragment>
      ))}
    </div>
  )
}

export function PageHeader({ breadcrumb, title, subtitle, actions, className }: PageHeaderProps) {
  const setCrumbs = useBreadcrumbStore((s) => s.setCrumbs)
  const clearCrumbs = useBreadcrumbStore((s) => s.clearCrumbs)

  // Publishes this page's trail for Topbar to show in place of its search
  // box — and clears it on unmount/navigation so a page with no breadcrumb
  // doesn't leave a stale one from whichever page rendered last.
  useEffect(() => {
    setCrumbs(breadcrumb ?? [])
    return () => clearCrumbs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breadcrumb, setCrumbs, clearCrumbs])

  return (
    <div className={cn('flex items-start justify-between gap-4 mb-5 flex-wrap', className)}>
      <div className="min-w-0">
        {title && <h1 className="text-[22px] font-bold tracking-[-.015em] m-0">{title}</h1>}
        {subtitle && <p className="text-fg-muted text-[13.3px] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  )
}
