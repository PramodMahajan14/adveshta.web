import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useAnchoredPosition } from '@/lib/hooks/useAnchoredPosition'
import { viewportSize } from '@/lib/zoom'
import { useOnClickOutside } from '@/lib/hooks/useOnClickOutside'
import { Portal } from '@/components/ui/Portal'

export interface SelectOption {
  value: string
  label: string
  hint?: string
  disabled?: boolean
}

export interface SelectProps {
  options: SelectOption[]
  value: string | null
  onChange: (value: string | null) => void
  placeholder?: string
  searchable?: boolean
  clearable?: boolean
  disabled?: boolean
  /** Options are being fetched. Shows a spinner in the trigger (keeping any
   *  selected label visible) and "Loading…" instead of "No options". */
  loading?: boolean
  invalid?: boolean
  id?: string
  className?: string
  /** Called as the user types when `searchable` — for server-side option loading. */
  onSearch?: (query: string) => void
  /** `options` are already searched by the API, so don't filter them again here. Implied by `onSearch`. */
  onApi?: boolean
  /** Compact variant for dense rows (e.g. a per-row role picker in a list). Defaults to the standard 38px field height. */
  size?: 'sm' | 'md'
}

/**
 * Accessible custom select — replaces the native `<select>` with a branded
 * popover, type-ahead search and keyboard navigation. Ported/rebuilt from
 * marco.pms.web SearchableDropdown, trimmed to what forms need.
 */
export function Select({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  searchable = false,
  clearable = false,
  disabled,
  loading,
  invalid,
  id,
  className,
  onSearch,
  onApi = false,
  size = 'md',
}: SelectProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const pos = useAnchoredPosition(rootRef, open, 260)

  useOnClickOutside([rootRef, popRef], () => setOpen(false), open)

  // An API search replaces `options`, so the picked one may drop out of the list — remember it to keep its label.
  const seen = useRef(new Map<string, SelectOption>())
  options.forEach((o) => seen.current.set(o.value, o))
  const dynamic = onApi || !!onSearch
  const selected = options.find((o) => o.value === value) ?? (dynamic && value ? seen.current.get(value) : null) ?? null

  const filtered = useMemo(() => {
    if (!searchable || !query || dynamic) return options
    const q = query.toLowerCase()
    return options.filter((o) => o.label.toLowerCase().includes(q))
  }, [options, query, searchable, dynamic])

  useEffect(() => {
    if (open) {
      setQuery('')
      // A server-side search keeps its own copy of the term; reset it too, or the list
      // stays filtered by whatever was typed last time.
      onSearch?.('')
      setActiveIndex(Math.max(0, filtered.findIndex((o) => o.value === value)))
      if (searchable) requestAnimationFrame(() => searchRef.current?.focus())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    listRef.current?.querySelectorAll('li')[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const commit = (opt: SelectOption) => {
    if (opt.disabled) return
    onChange(opt.value)
    setOpen(false)
    onSearch?.('')
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ')) {
      e.preventDefault()
      setOpen(true)
      return
    }
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const opt = filtered[activeIndex]
      if (opt) commit(opt)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        id={fieldId}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={onKeyDown}
        className={cn(
          'w-full flex items-center gap-2 rounded-sm border bg-surface text-left outline-none transition-[border-color,box-shadow]',
          size === 'sm' ? 'h-[28px] px-2 text-[12px] gap-1' : 'h-[38px] px-3 text-[13.3px]',
          invalid ? 'border-danger' : 'border-line-strong',
          'focus:border-brand-400 focus:shadow-[0_0_0_3px_var(--brand-50)] disabled:opacity-60 disabled:cursor-not-allowed',
        )}
      >
        <span className={cn('flex-1 truncate', !selected && 'text-fg-subtle')}>
          {selected?.label ?? (loading ? 'Loading…' : placeholder)}
        </span>
        {loading && (
          <Loader2
            className={cn(size === 'sm' ? 'size-3' : 'size-3.5', 'shrink-0 animate-spin text-fg-subtle')}
            aria-label="Loading options"
          />
        )}
        {clearable && selected && !disabled && (
          <X
            className="size-3.5 text-fg-subtle hover:text-fg shrink-0 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation()
              onChange(null)
              onSearch?.('')
            }}
          />
        )}
        <ChevronDown
          className={cn(
            size === 'sm' ? 'size-3.5' : 'size-4',
            'text-fg-subtle shrink-0 transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && pos && (
        <Portal>
          <div
            ref={popRef}
            className="fixed z-[500] rounded-md border border-line bg-surface shadow-lg p-1.5"
            style={{
              top: pos.above ? undefined : pos.top + 6,
              bottom: pos.above ? viewportSize().height - pos.top + 6 : undefined,
              left: Math.min(pos.left, viewportSize().width - Math.max(pos.width, 180) - 8),
              // A compact trigger (e.g. a per-row role picker) shouldn't force
              // a cramped popup — floor it at 180. A wide trigger (e.g. a
              // full-width Designation field) should get a popup exactly as
              // wide as itself, not clamped down to a fixed cap.
              width: Math.max(pos.width, 180),
            }}
          >
            {searchable && (
              <div className="flex items-center gap-2 px-2 py-1.5 mb-1 border-b border-line text-fg-subtle">
                {loading ? <Loader2 className="size-3.5 shrink-0 animate-spin" /> : <Search className="size-3.5 shrink-0" />}
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setActiveIndex(0)
                    onSearch?.(e.target.value)
                  }}
                  onKeyDown={onKeyDown}
                  placeholder="Search…"
                  className="w-full bg-transparent outline-none text-[12.8px] text-fg placeholder:text-fg-subtle"
                />
              </div>
            )}
            <ul ref={listRef} role="listbox" className="max-h-[220px] overflow-y-auto">
              {filtered.length === 0 ? (
                <li className="flex items-center justify-center gap-2 px-2.5 py-3 text-[12.5px] text-fg-subtle">
                  {loading ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" /> Loading…
                    </>
                  ) : (
                    'No options'
                  )}
                </li>
              ) : (
                filtered.map((opt, i) => (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={opt.value === value}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => commit(opt)}
                    className={cn(
                      'flex items-center gap-2 px-2.5 py-2 rounded-[7px] text-[12.8px] cursor-pointer',
                      opt.disabled && 'opacity-40 cursor-not-allowed',
                      i === activeIndex && !opt.disabled && 'bg-sunken',
                      opt.value === value && 'text-brand-600 font-semibold',
                    )}
                  >
                    <span className="flex-1 truncate">
                      {opt.label}
                      {opt.hint && <span className="text-fg-subtle font-normal"> · {opt.hint}</span>}
                    </span>
                    {opt.value === value && <Check className="size-3.5 shrink-0" />}
                  </li>
                ))
              )}
            </ul>
          </div>
        </Portal>
      )}
    </div>
  )
}
