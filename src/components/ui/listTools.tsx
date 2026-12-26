import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Input } from '@/components/forms/controls'
import { cn } from '@/lib/cn'
import { Button } from './Button'
import { IconButton } from './IconButton'

/** Filter pills, search box and pager shared by the card and table screens. */
export function Pills<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="group" className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn('rounded-full border px-3 py-1.5 text-[12.5px] font-semibold', value === o.value ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-line-strong bg-surface text-fg-muted hover:bg-sunken')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
      <Input aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="w-56 pl-8" />
    </div>
  )
}

export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-[12.5px] text-fg-muted">
      <span>Page {page} of {totalPages}</span>
      <Button size="sm" variant="secondary" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft /></Button>
      <Button size="sm" variant="secondary" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)}><ChevronRight /></Button>
    </div>
  )
}

export function TableFooter({ page, pageSize, total, totalPages, onPage, onPageSize }: {
  page: number; pageSize: number; total: number; totalPages: number; onPage: (p: number) => void; onPageSize: (n: number) => void
}) {
  if (!total) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-3.5 text-[12.5px] text-fg-muted max-sm:px-4">
      <div className="flex items-center gap-4">
        <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
        <label className="flex items-center gap-1.5">
          Rows
          <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} className="rounded-sm border border-line-strong bg-surface px-1.5 py-1">
            {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div className="[&>div]:mt-0"><Pager page={page} totalPages={totalPages} onChange={onPage} /></div>
    </div>
  )
}

/** The arrow that opens a table row. */
export function RowToggle({ expanded, label, onClick }: { expanded: boolean; label: string; onClick: () => void }) {
  return (
    <IconButton type="button" size="sm" aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} details of ${label}`}
      icon={<ChevronRight className={cn('size-4 transition-transform', expanded && 'rotate-90')} />} onClick={onClick} />
  )
}
