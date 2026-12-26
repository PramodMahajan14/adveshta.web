import type { ReactNode } from 'react'
import { Inbox, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from './Button'
import { Card, CardHeader } from './Card'
import { EmptyState } from './EmptyState'
import { Skeleton } from './Skeleton'

export interface Column { label: string; right?: boolean; className?: string }

/** The list style every screen shares: card header, toolbar, borderless table, states and footer. */
export function TableCard({ title, subtitle, actions, toolbar, columns, loading, error, onRetry, empty, emptyText, footer, children }: {
  title: string; subtitle?: ReactNode; actions?: ReactNode; toolbar?: ReactNode; columns: Column[]
  loading?: boolean; error?: boolean; onRetry?: () => void; empty?: boolean; emptyText?: string; footer?: ReactNode
  /** The table rows. */
  children?: ReactNode
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title={title} subtitle={subtitle} actions={actions} />
      {toolbar && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4 max-sm:px-4">{toolbar}</div>}
      {error ? (
        <EmptyState icon={<TriangleAlert />} title="Could not be loaded" description="Check that the API is running and up to date."
          action={onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>} />
      ) : loading ? (
        <div className="flex flex-col gap-2 px-6 py-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : empty ? (
        <EmptyState icon={<Inbox />} title={emptyText ?? 'Nothing here yet'} />
      ) : (
        <div className="overflow-x-auto px-6 py-5 max-sm:px-4">
          <table className="w-full border-collapse text-[12.8px]">
            <thead className="bg-sunken">
              <tr className="text-left text-[11px] uppercase tracking-[.04em] text-fg-subtle">
                {columns.map((c) => <th key={c.label} className={cn('whitespace-nowrap px-4 py-3 font-bold', c.right && 'text-right', c.className)}>{c.label}</th>)}
              </tr>
            </thead>
            <tbody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:border-t [&_tr]:border-line">{children}</tbody>
          </table>
        </div>
      )}
      {footer}
    </Card>
  )
}
