import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Popover } from '@/components/ui/Popover'
import { SearchInput } from '@/components/ui/SearchInput'
import { Checkbox } from './controls'
import type { SelectOption } from './Select'

export interface MultiSelectProps {
  options: SelectOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  /** `field` = a form input (chips underneath); `filter` = a compact toolbar button with a count badge. */
  variant?: 'field' | 'filter'
  /** Button label in the `filter` variant, e.g. "Bucket". */
  label?: ReactNode
  icon?: ReactNode
  searchable?: boolean
  disabled?: boolean
  invalid?: boolean
  className?: string
  emptyText?: string
  /** Options are being fetched: spinner in the trigger, "Loading…" instead of the empty text. */
  loading?: boolean
  /** Server-side search: called with the typed query (caller debounces + refetches `options`). Skips the local
   *  filter and keeps the search box visible regardless of how many options are loaded. */
  onSearch?: (query: string) => void
}

/**
 * Multi-select with a searchable checkbox list in a popover. One component for both a form field
 * (`variant="field"`, selected items show as removable chips) and a toolbar filter (`variant="filter"`).
 * Replaces marco.pms.web's SelectField `isCheckbox` mode.
 */
export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  variant = 'field',
  label,
  icon,
  searchable = true,
  disabled,
  invalid,
  className,
  emptyText = 'No options',
  loading,
  onSearch,
}: MultiSelectProps) {
  const [query, setQuery] = useState('')
  const selected = useMemo(() => new Set(value), [value])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q && !onSearch ? options.filter((o) => o.label.toLowerCase().includes(q)) : options
  }, [options, query, onSearch])
  // Under server search `options` is replaced per query, so remember labels of everything seen to keep chips named.
  const labels = useRef(new Map<string, string>())
  options.forEach((o) => labels.current.set(o.value, o.label))
  const search = (q: string) => {
    setQuery(q)
    onSearch?.(q)
  }

  const toggle = (v: string) => onChange(selected.has(v) ? value.filter((x) => x !== v) : [...value, v])
  const labelOf = (v: string) => labels.current.get(v) ?? v

  const trigger =
    variant === 'filter' ? (
      <button
        type="button"
        disabled={disabled}
        className={cn(
          'inline-flex h-[38px] items-center gap-2 rounded-md border px-3 text-[13px] font-semibold transition-colors disabled:opacity-60',
          value.length ? 'border-brand-300 bg-brand-50 text-brand-600' : 'border-line-strong bg-surface text-fg hover:bg-sunken',
        )}
      >
        {icon}
        {label ?? placeholder}
        {value.length > 0 && (
          <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-500 px-1 text-[10.5px] font-bold text-fg-on-brand">
            {value.length}
          </span>
        )}
        {loading ? <Loader2 className="size-3.5 animate-spin opacity-60" /> : <ChevronDown className="size-3.5 opacity-60" />}
      </button>
    ) : (
      <button
        type="button"
        disabled={disabled}
        className={cn(
          'flex h-[38px] w-full items-center gap-2 rounded-sm border bg-surface px-3 text-left text-[13.3px] transition-colors disabled:opacity-60',
          invalid ? 'border-danger' : 'border-line-strong hover:border-brand-300',
        )}
      >
        <span className={cn('flex-1 truncate', value.length === 0 && 'text-fg-subtle')}>
          {value.length === 0 ? (loading ? 'Loading…' : placeholder) : `${value.length} selected`}
        </span>
        {loading && <Loader2 className="size-3.5 shrink-0 animate-spin text-fg-subtle" aria-label="Loading options" />}
        <ChevronDown className="size-4 shrink-0 text-fg-subtle" />
      </button>
    )

  return (
    <div className={cn(variant === 'field' && 'w-full', className)}>
      <Popover align="start" className="w-[280px] p-0" trigger={trigger} anchorClassName={variant === 'field' ? 'relative block w-full' : undefined}>
        {searchable && (onSearch || options.length > 6) && (
          <div className="border-b border-line p-2">
            <SearchInput
              autoFocus
              placeholder="Search…"
              value={query}
              onChange={(e) => search(e.target.value)}
              onClear={() => search('')}
              containerClassName="w-full"
            />
          </div>
        )}
        <div className="max-h-[260px] overflow-y-auto p-1.5">
          {shown.length === 0 ? (
            <p className="flex items-center justify-center gap-2 px-2 py-3 text-[12.5px] text-fg-subtle">
              {loading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Loading…
                </>
              ) : (
                emptyText
              )}
            </p>
          ) : (
            shown.map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-[13px] hover:bg-sunken"
              >
                <Checkbox checked={selected.has(o.value)} onChange={() => toggle(o.value)} />
                <span className="flex-1 truncate">{o.label}</span>
                {selected.has(o.value) && <Check className="size-3.5 text-brand-500" />}
              </label>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-line px-3 py-2 text-[12px]">
          <span className="text-fg-subtle">
            {onSearch ? `${value.length} selected` : `${value.length} of ${options.length} selected`}
          </span>
          <button
            type="button"
            disabled={value.length === 0}
            onClick={() => onChange([])}
            className="font-semibold text-brand-600 hover:underline disabled:text-fg-subtle disabled:no-underline"
          >
            Clear
          </button>
        </div>
      </Popover>

      {variant === 'field' && value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-sunken px-2.5 py-1 text-[12px]">
              {labelOf(v)}
              <button type="button" aria-label={`Remove ${labelOf(v)}`} onClick={() => toggle(v)} className="text-fg-subtle hover:text-danger">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
